// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: settings.ts
// Description: Settings of the Miller columns: defaults, limits and checks for saved values.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

export type MillerSettings = {
  /** Shows the parent folders as columns. */
  columns: boolean;
  /** Shows what is inside the selected folder. */
  peek: boolean;
  columnWidth: number;
};

export const COLUMN_WIDTH_LIMITS = {
  min: 140,
  max: 480,
} as const;

export function clampColumnWidth(width: number): number {
  return Math.round(Math.min(COLUMN_WIDTH_LIMITS.max, Math.max(COLUMN_WIDTH_LIMITS.min, width)));
}

/** Builds valid settings from whatever was saved. Anything missing or wrong gets its default. */
export function parseMillerSettings(saved: unknown): MillerSettings {
  const values = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>;
  const { columns, peek, columnWidth } = values;

  return {
    columns: typeof columns === 'boolean' ? columns : true,
    peek: typeof peek === 'boolean' ? peek : true,
    columnWidth: typeof columnWidth === 'number' && Number.isFinite(columnWidth)
      ? clampColumnWidth(columnWidth)
      : 180,
  };
}
