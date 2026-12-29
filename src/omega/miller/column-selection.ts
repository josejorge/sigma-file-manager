// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: column-selection.ts
// Description: What is selected after a click with Ctrl or Shift in a column.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import {
  applyRangeSelection,
  getEntriesInInclusiveRange,
} from '@/modules/navigator/components/file-browser/utils/file-browser-range-selection';
import type { DirEntry } from '@/types/dir-entry';
import { normalizePathForComparison } from '@/utils/file-operation-paths';

/** Ignores upper and lower case everywhere: the comparison of paths does so for folders, but not for drives. */
function isInside(entry: DirEntry, folder: DirEntry) {
  const folderPath = normalizePathForComparison(folder.path).toLowerCase().replace(/\/$/, '');
  return normalizePathForComparison(entry.path).toLowerCase().startsWith(`${folderPath}/`);
}

/**
 * Ctrl keeps what is selected in other folders, so files can be gathered from several columns. A
 * folder and something inside it are never selected together: deleting would take the whole folder.
 */
export function getClickedSelection(options: {
  selected: DirEntry[];
  /** Everything in the column that was clicked. */
  entries: DirEntry[];
  entry: DirEntry;
  /** Only for a range. */
  rangeStart?: DirEntry;
  isToggle: boolean;
}): DirEntry[] {
  const { entries, entry, rangeStart, isToggle } = options;
  const selected = options.selected.filter(item => !isInside(entry, item) && !isInside(item, entry));
  const range = rangeStart ? getEntriesInInclusiveRange(entries, rangeStart, entry) : [];

  if (range.length > 0) {
    return applyRangeSelection(selected, range, isToggle);
  }

  if (!isToggle) {
    return [entry];
  }

  const others = selected.filter(item => item.path !== entry.path);
  return others.length < selected.length ? others : [...selected, entry];
}
