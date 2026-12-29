// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: column-paths.ts
// Description: Works out which folders get a column, and which rows of a long column are visible.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { getParentPath } from '@/utils/normalize-path';
import { normalizePathForComparison } from '@/utils/file-operation-paths';
import { isVirtualLocationPath } from '@/utils/virtual-path-constants';

/** The folders above this one, from the drive down. Empty for places that are not real folders. */
export function getColumnPaths(currentPath: string): string[] {
  const paths: string[] = [];

  if (!currentPath || isVirtualLocationPath(currentPath)) {
    return paths;
  }

  let child = currentPath;
  let parent = getParentPath(child);

  // The top folder of a drive can be its own parent.
  while (parent && normalizePathForComparison(parent) !== normalizePathForComparison(child)) {
    paths.unshift(parent);
    child = parent;
    parent = getParentPath(child);
  }

  // `//server` alone is not a folder that can be listed.
  return paths.filter(path => !/^\/\/[^/]+$/.test(path));
}

/** How many whole columns fit. A single one may shrink to half its width, but not more. */
export function fitColumns(available: number, columnWidth: number, columnCount: number) {
  const count = Math.min(columnCount, Math.floor(available / columnWidth));

  if (count > 0 || columnCount === 0 || available < columnWidth / 2) {
    return {
      count: Math.max(0, count),
      width: columnWidth,
    };
  }

  return {
    count: 1,
    width: available,
  };
}

export type RowWindow = {
  start: number;
  end: number;
};

/** The rows to draw. Folders can have thousands of items, so only the visible ones exist. */
export function getRowWindow(
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  rowCount: number,
  extraRows: number,
): RowWindow {
  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - extraRows);
  const end = Math.min(rowCount, Math.ceil((scrollTop + viewportHeight) / rowHeight) + extraRows);

  return {
    start: Math.min(start, end),
    end,
  };
}
