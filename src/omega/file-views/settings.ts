// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: settings.ts
// Description: The file views (rows with thumbnails, details and so on), and checks for saved values.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

/** The main list has its own grid, so only the columns use `grid`. */
export const COLUMN_VIEWS = ['compact', 'standard', 'details', 'thumbnails', 'adaptive', 'grid'] as const;
export const LIST_VIEWS = ['compact', 'standard', 'details', 'thumbnails', 'adaptive'] as const;
export type FileView = (typeof COLUMN_VIEWS)[number];
export type ListView = (typeof LIST_VIEWS)[number];

export type FileViewSettings = {
  /** Rows of the main list. */
  list: ListView;
  /** Items in the parent columns and the peek column. */
  columns: FileView;
  /** Pixels. */
  thumbnailSize: number;
};

export const THUMBNAIL_SIZE_LIMITS = {
  min: 40,
  max: 112,
  step: 4,
} as const;

/** Builds valid settings from whatever was saved. Anything missing or wrong gets its default. */
export function parseFileViewSettings(saved: unknown): FileViewSettings {
  const values = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>;
  const { list, columns, thumbnailSize } = values;

  return {
    list: LIST_VIEWS.includes(list as ListView) ? list as ListView : 'thumbnails',
    columns: COLUMN_VIEWS.includes(columns as FileView) ? columns as FileView : 'details',
    thumbnailSize: typeof thumbnailSize === 'number' && Number.isFinite(thumbnailSize)
      ? Math.min(THUMBNAIL_SIZE_LIMITS.max, Math.max(THUMBNAIL_SIZE_LIMITS.min, thumbnailSize))
      : 52,
  };
}
