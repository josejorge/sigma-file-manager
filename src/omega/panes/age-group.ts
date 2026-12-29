// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: age-group.ts
// Description: Sorts modification times into the age groups that the badges color.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** From new to old. An item gets the first group whose age it hasn't passed. */
const AGE_GROUPS = [
  ['hour', HOUR_MS],
  ['day', DAY_MS],
  ['week', 7 * DAY_MS],
  ['month', 30 * DAY_MS],
  ['year', 365 * DAY_MS],
] as const;

export type AgeGroup = typeof AGE_GROUPS[number][0] | 'older';

/** Undefined when the time is not known. Times in the future count as new. */
export function getAgeGroup(timeMs: number, nowMs = Date.now()): AgeGroup | undefined {
  if (!(timeMs > 0)) {
    return undefined;
  }

  return AGE_GROUPS.find(([, limit]) => nowMs - timeMs < limit)?.[0] ?? 'older';
}
