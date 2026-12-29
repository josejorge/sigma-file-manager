// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: details.ts
// Description: The second line of a rich row: size, dimensions, camera, program version and so on.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { invoke } from '@tauri-apps/api/core';
import type { DirEntry } from '@/types/dir-entry';
import type { MediaDetails } from '@/types/media-details';
import { formatBytes } from '@/modules/navigator/components/file-browser/utils';
import { getMediaDetailRows } from '@/utils/media-details';
import { createBatchedLookup } from './batch';

export type ProgramDetails = {
  version: string | null;
  product: string | null;
};

type Translate = (key: string, values?: Record<string, unknown>) => string;

const PROGRAM_EXTENSIONS = new Set(['exe', 'dll', 'scr', 'cpl', 'ocx', 'sys']);

const lookUpProgram = createBatchedLookup<ProgramDetails>(paths => invoke('omega_program_details', { paths }));

/** Null for files that are not programs. */
export function lookUpProgramDetails(entry: DirEntry) {
  return entry.is_file && PROGRAM_EXTENSIONS.has(entry.ext?.toLowerCase() ?? '')
    ? lookUpProgram(entry.path, entry.modified_time)
    : null;
}

export function getDetailParts(options: {
  entry: Pick<DirEntry, 'is_dir' | 'item_count' | 'size' | 'ext'>;
  media: MediaDetails | null | undefined;
  program: ProgramDetails | null | undefined;
  /** Columns have no size next to the name, so it goes into this line. */
  withSize: boolean;
  locale: string;
  translate: Translate;
}): string[] {
  const { entry, media, program, withSize, locale, translate } = options;

  if (entry.is_dir) {
    return entry.item_count === null ? [] : [translate('common.itemCount', { count: entry.item_count })];
  }

  const parts = [
    ...program ? [program.version, program.product] : [],
    ...media ? getMediaDetailRows(media, locale, translate).flatMap(row => ('parts' in row ? row.parts : [])) : [],
  ];

  if (parts.length === 0) {
    parts.push(entry.ext?.toUpperCase() ?? null);
  }

  if (withSize) {
    parts.unshift(formatBytes(entry.size));
  }

  return parts.filter(part => part !== null);
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** From large to small. The largest unit that fits at least once is used. */
const AGE_UNITS = [
  ['year', 365 * DAY_MS],
  ['month', 30 * DAY_MS],
  ['week', 7 * DAY_MS],
  ['day', DAY_MS],
  ['hour', HOUR_MS],
  ['minute', MINUTE_MS],
] as const;

const ageFormats = new Map<string, Intl.NumberFormat>();

/** A short age, such as "5 days". Empty when the time is not known. */
export function formatShortAge(timeMs: number, locale: string, nowMs = Date.now()): string {
  if (!(timeMs > 0)) {
    return '';
  }

  const age = Math.max(MINUTE_MS, nowMs - timeMs);
  const [unit, length] = AGE_UNITS.find(([, unitLength]) => age >= unitLength)!;
  const formatKey = `${locale}|${unit}`;
  let format = ageFormats.get(formatKey);

  if (!format) {
    format = new Intl.NumberFormat(locale, {
      style: 'unit',
      unit,
      unitDisplay: 'short',
    });
    ageFormats.set(formatKey, format);
  }

  return format.format(Math.floor(age / length));
}
