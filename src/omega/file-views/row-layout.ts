// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: row-layout.ts
// Description: Sizes of rows and tiles in each file view, and where they go in a column.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { FILE_EXTENSIONS } from '@/constants';
import type { DirEntry } from '@/types/dir-entry';
import type { FileView } from './settings';

/** Room above and below a thumbnail together. */
const THUMBNAIL_ROW_PADDING = 14;
const TILE_WIDTH_PER_THUMBNAIL = 1.7;
const TILE_NAME_HEIGHT = 30;
const TILE_GAP = 6;

export type RowLook = {
  /** Undefined keeps the normal height. */
  height: number | undefined;
  /** Size of the picture. 0 means a normal small icon. */
  thumbnail: number;
  /** A second line with details, and the age stripe. */
  hasDetails: boolean;
};

type LayoutEntry = Pick<DirEntry, 'is_dir' | 'ext'>;

function isPictureOrVideo({ is_dir: isDir, ext }: LayoutEntry): boolean {
  const extension = ext?.toLowerCase() ?? '';

  return !isDir && (FILE_EXTENSIONS.IMAGE.includes(extension) || FILE_EXTENSIONS.VIDEO.includes(extension));
}

export function getRowLook(entry: LayoutEntry, view: FileView, thumbnailSize: number): RowLook {
  const isBig = view === 'thumbnails' || (view === 'adaptive' && isPictureOrVideo(entry));

  if (isBig) {
    return {
      height: thumbnailSize + THUMBNAIL_ROW_PADDING,
      thumbnail: thumbnailSize,
      hasDetails: true,
    };
  }

  if (view === 'details') {
    return {
      height: 50,
      thumbnail: 0,
      hasDetails: true,
    };
  }

  return {
    height: view === 'compact' ? 30 : undefined,
    thumbnail: 0,
    hasDetails: false,
  };
}

/** Undefined height in a column. Columns are denser than the main list. */
const COLUMN_ROW_HEIGHT = 32;

export type PlacedEntry<Entry> = {
  entry: Entry;
  look: RowLook;
  top: number;
  /** Percent of the column's width. */
  left: number;
  width: number;
  height: number;
};

export type ColumnLayout<Entry> = {
  items: Array<PlacedEntry<Entry>>;
  height: number;
};

export function layoutColumn<Entry extends LayoutEntry>(
  entries: Entry[],
  view: FileView,
  thumbnailSize: number,
  columnWidth: number,
): ColumnLayout<Entry> {
  if (view === 'grid') {
    const perRow = Math.max(1, Math.floor(columnWidth / (thumbnailSize * TILE_WIDTH_PER_THUMBNAIL)));
    const tileHeight = thumbnailSize + THUMBNAIL_ROW_PADDING + TILE_NAME_HEIGHT;

    return {
      items: entries.map((entry, index) => ({
        entry,
        look: {
          height: tileHeight,
          thumbnail: thumbnailSize,
          hasDetails: false,
        },
        top: Math.floor(index / perRow) * (tileHeight + TILE_GAP),
        left: index % perRow / perRow * 100,
        width: 100 / perRow,
        height: tileHeight,
      })),
      height: Math.ceil(entries.length / perRow) * (tileHeight + TILE_GAP),
    };
  }

  let top = 0;
  const items = entries.map((entry) => {
    const look = getRowLook(entry, view, thumbnailSize);
    const height = look.height ?? COLUMN_ROW_HEIGHT;
    const item = {
      entry,
      look,
      top,
      left: 0,
      width: 100,
      height,
    };
    top += height;

    return item;
  });

  return {
    items,
    height: top,
  };
}

/** The items to draw. Folders can have thousands, so only those in view exist. */
export function getItemsInView<Entry>(
  { items }: ColumnLayout<Entry>,
  scrollTop: number,
  viewportHeight: number,
  extraHeight: number,
): Array<PlacedEntry<Entry>> {
  const from = scrollTop - extraHeight;
  const to = scrollTop + viewportHeight + extraHeight;

  /** The first item for which the test holds. Items are sorted from top to bottom. */
  function findIndex(test: (item: PlacedEntry<Entry>) => boolean) {
    let low = 0;
    let high = items.length;

    while (low < high) {
      const middle = (low + high) >> 1;

      if (test(items[middle])) {
        high = middle;
      }
      else {
        low = middle + 1;
      }
    }

    return low;
  }

  return items.slice(findIndex(item => item.top + item.height > from), findIndex(item => item.top >= to));
}
