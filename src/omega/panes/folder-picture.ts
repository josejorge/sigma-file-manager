// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: folder-picture.ts
// Description: Finds the picture or video that a folder brings along as its own background.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import type { DirEntry } from '@/types/dir-entry';

const VIDEO_EXTENSIONS = ['mp4', 'webm', 'm4v', 'ogv'];
/** Moving pictures win when a folder has more than one. */
const EXTENSIONS = [...VIDEO_EXTENSIONS, 'gif', 'apng', 'webp', 'avif', 'jpg', 'jpeg', 'png'];

type PictureEntry = Pick<DirEntry, 'name' | 'path' | 'is_file' | 'is_online_only' | 'modified_time'>;

export type FolderPicture = {
  path: string;
  isVideo: boolean;
  modifiedTime: number;
};

/** Looks for `folder.jpg`, `folder.mp4` and so on. Give it all entries: the file is often hidden. */
export function findFolderPicture(entries: PictureEntry[]): FolderPicture | null {
  let best: FolderPicture | null = null;
  let bestRank = EXTENSIONS.length;

  for (const entry of entries) {
    const [, extension] = /^folder\.(\w+)$/i.exec(entry.name) ?? [];
    const rank = extension ? EXTENSIONS.indexOf(extension.toLowerCase()) : -1;

    // Showing a file that is only in the cloud would download it.
    if (rank >= 0 && rank < bestRank && entry.is_file && !entry.is_online_only) {
      bestRank = rank;
      best = {
        path: entry.path,
        isVideo: rank < VIDEO_EXTENSIONS.length,
        modifiedTime: entry.modified_time,
      };
    }
  }

  return best;
}
