// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: thumbnails.ts
// Description: Loads thumbnails for rows, a few at a time, and remembers them.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { shallowRef } from 'vue';
import type { ShallowRef } from 'vue';
import { convertFileSrc, invoke } from '@tauri-apps/api/core';
import { FILE_EXTENSIONS } from '@/constants';
import type { DirEntry } from '@/types/dir-entry';
import { isInsideArchive } from '@/utils/archive-paths';
import { createBatchedLookup } from './batch';

const MAX_LOADING = 4;
const MAX_REMEMBERED = 3000;
/** Sizes in steps, so a small change of the size doesn't make all thumbnails again. */
const SIZE_STEP = 64;

type ThumbnailSource = Pick<DirEntry, 'path' | 'modified_time' | 'size' | 'is_online_only'> & { ext: string | null };

type ThumbnailRequest = {
  source: ThumbnailSource;
  maxDimension: number;
  result: ShallowRef<string | null>;
  /** Rows that still show this. Scrolled past means nobody waits for it anymore. */
  users: number;
  state: 'waiting' | 'loading' | 'done' | 'skipped';
};

const requests = new Map<string, ThumbnailRequest>();
const waiting: ThumbnailRequest[] = [];
const handlers = new Map<string, Promise<boolean>>();
let loadingCount = 0;

function hasWindowsThumbnail(extension: string): Promise<boolean> {
  let handler = handlers.get(extension);

  if (!handler) {
    handler = invoke<boolean>('has_shell_thumbnail_handler', { extension }).catch(() => false);
    handlers.set(extension, handler);
  }

  return handler;
}

async function load({ source, maxDimension }: ThumbnailRequest): Promise<string | null> {
  const extension = source.ext?.toLowerCase() ?? '';

  if (extension === 'svg') {
    return source.is_online_only ? null : convertFileSrc(source.path);
  }

  // Windows asks the cloud for a small picture. Our own way would download the whole file.
  const isOwnFormat = FILE_EXTENSIONS.IMAGE.includes(extension) && !source.is_online_only;

  if (!isOwnFormat && !await hasWindowsThumbnail(extension)) {
    return null;
  }

  const path = await invoke<string>(isOwnFormat ? 'generate_image_thumbnail' : 'generate_shell_thumbnail', {
    path: source.path,
    modifiedTime: source.modified_time,
    size: source.size,
    maxDimension,
  });

  return convertFileSrc(path);
}

function loadNext() {
  while (loadingCount < MAX_LOADING) {
    // The newest first: that is what the user is looking at now.
    const request = waiting.pop();

    if (!request) {
      return;
    }

    if (request.users === 0) {
      request.state = 'skipped';
      continue;
    }

    request.state = 'loading';
    loadingCount += 1;
    load(request)
      .then((url) => {
        request.result.value = url;
      })
      // Damaged files and unknown formats keep their icon.
      .catch(() => {})
      .finally(() => {
        request.state = 'done';
        loadingCount -= 1;
        loadNext();
      });
  }
}

/** The thumbnail appears in `result` once it is ready. Call `release` when the row goes away. */
export function requestThumbnail(source: ThumbnailSource, size: number) {
  const maxDimension = Math.ceil(size * window.devicePixelRatio / SIZE_STEP) * SIZE_STEP;
  const key = `${source.path}|${source.modified_time}|${source.size}|${maxDimension}`;
  let request = requests.get(key);

  if (!request || request.state === 'skipped') {
    request = {
      source,
      maxDimension,
      result: shallowRef(null),
      users: 0,
      state: 'waiting',
    };
    requests.set(key, request);
    waiting.push(request);

    if (requests.size > MAX_REMEMBERED) {
      requests.delete(requests.keys().next().value!);
    }
  }

  const used = request;
  used.users += 1;
  loadNext();

  return {
    result: used.result,
    release: () => {
      used.users -= 1;
    },
  };
}

export function canHaveThumbnail(entry: DirEntry): boolean {
  return entry.is_file && !!entry.ext && !isInsideArchive(entry.path);
}

type FolderCover = {
  path: string;
  modified_time: number;
  size: number;
};

const lookUpCover = createBatchedLookup<FolderCover>(paths => invoke('omega_folder_covers', { paths }));

/** The picture that a folder brings along, such as its folder.jpg. */
export function lookUpFolderCover(entry: DirEntry) {
  // The time makes the folder be asked again after something in it was added or removed.
  return lookUpCover(entry.path, entry.modified_time);
}
