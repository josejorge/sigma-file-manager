// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: flight-targets.ts
// Description: Finds where a folder can be seen, so that files can fly to it.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import type { Ref } from 'vue';
import { arePathsEquivalent } from '@/utils/file-operation-paths';
import type { Box } from './entry-changes';

const ENTRY_SELECTOR = '[data-entry-path]';
const RECYCLE_BIN_SELECTOR = '.nav-sidebar :is(.lucide-trash, .lucide-trash-2)';

interface OpenFolder {
  path: Readonly<Ref<string>>;
  elementRef: Readonly<Ref<HTMLElement | null>>;
}

/** The folder of every pane on the page. */
const openFolders = new Set<OpenFolder>();

/** Returns the function that takes it back. */
export function addOpenFolder(folder: OpenFolder) {
  openFolders.add(folder);

  return () => openFolders.delete(folder);
}

export function getCenter({ left, top, width, height }: Box) {
  return {
    x: left + width / 2,
    y: top + height / 2,
  };
}

function isInWindow(box: Box) {
  const { x, y } = getCenter(box);

  return box.width > 0 && box.height > 0 && x > 0 && y > 0 && x < window.innerWidth && y < window.innerHeight;
}

/** The folder as an item, whichever is closest, or else the pane that has it open. */
export function findFolderBox(path: string, from?: Box): Box | null {
  const start = from
    ? getCenter(from)
    : {
        x: 0,
        y: 0,
      };
  const [closest] = [...document.querySelectorAll<HTMLElement>(ENTRY_SELECTOR)]
    .filter(element => arePathsEquivalent(element.dataset.entryPath ?? '', path))
    .map(element => element.getBoundingClientRect())
    .filter(isInWindow)
    .map((box) => {
      const { x, y } = getCenter(box);

      return {
        box,
        distance: Math.hypot(x - start.x, y - start.y),
      };
    })
    .sort((first, second) => first.distance - second.distance);

  if (closest) {
    return closest.box;
  }

  const pane = [...openFolders].find(folder => arePathsEquivalent(folder.path.value, path));
  const box = pane?.elementRef.value?.getBoundingClientRect();

  return box && isInWindow(box) ? box : null;
}

export function findRecycleBinBox(): Box | null {
  const box = document.querySelector(RECYCLE_BIN_SELECTOR)?.getBoundingClientRect();

  return box && isInWindow(box) ? box : null;
}
