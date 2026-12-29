// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: entry-changes.ts
// Description: Tells what happened to the files of a folder: moved, new, gone, or only shown again.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import type { DirEntry } from '@/types/dir-entry';

export type Box = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;
export type ListedEntry = Pick<DirEntry, 'path' | 'size' | 'modified_time' | 'is_dir'>;

export type EntryChange
  = | {
    kind: 'moved' | 'renamed';
    path: string;
    from: Box;
  }
  /** New in the folder, or only in view: after filtering or sorting. */
  | {
    kind: 'added' | 'shown';
    path: string;
  }
  | {
    kind: 'removed';
    path: string;
  };

/** A folder that loses one item and gets the same one under another path: that is a new name. */
function findRename(gone: ListedEntry[], added: ListedEntry[]) {
  const [before, ...othersBefore] = gone;
  const [after, ...othersAfter] = added;

  return before && after && othersBefore.length === 0 && othersAfter.length === 0
    && before.is_dir === after.is_dir
    && before.size === after.size
    && before.modified_time === after.modified_time
    ? {
        from: before.path,
        to: after.path,
      }
    : null;
}

/** The boxes are of the items in view, the lists are of everything in the folder. */
export function getEntryChanges(
  before: {
    boxes: Map<string, Box>;
    entries: ListedEntry[];
  },
  after: {
    boxes: Map<string, Box>;
    entries: ListedEntry[];
  },
): EntryChange[] {
  const oldPaths = new Set(before.entries.map(({ path }) => path));
  const newPaths = new Set(after.entries.map(({ path }) => path));
  const rename = findRename(
    before.entries.filter(({ path }) => !newPaths.has(path)),
    after.entries.filter(({ path }) => !oldPaths.has(path)),
  );
  const changes: EntryChange[] = [];

  for (const [path, box] of after.boxes) {
    const isRenamed = path === rename?.to;
    const from = before.boxes.get(isRenamed ? rename.from : path);

    if (!from) {
      changes.push({
        kind: oldPaths.has(path) || isRenamed ? 'shown' : 'added',
        path,
      });
    }
    else if (isRenamed || Math.abs(from.left - box.left) >= 1 || Math.abs(from.top - box.top) >= 1) {
      changes.push({
        kind: isRenamed ? 'renamed' : 'moved',
        path,
        from,
      });
    }
  }

  for (const path of before.boxes.keys()) {
    if (!newPaths.has(path) && path !== rename?.from) {
      changes.push({
        kind: 'removed',
        path,
      });
    }
  }

  return changes;
}
