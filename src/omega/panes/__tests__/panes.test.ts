// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: panes.test.ts
// Description: Checks the age groups and the saved pane settings.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { describe, expect, it } from 'vitest';
import { getAgeGroup } from '../age-group';
import { parsePaneSettings } from '../settings';

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 29);

describe('getAgeGroup', () => {
  it.each([
    [-HOUR, 'hour'],
    [0, 'hour'],
    [HOUR, 'day'],
    [24 * HOUR, 'week'],
    [8 * 24 * HOUR, 'month'],
    [40 * 24 * HOUR, 'year'],
    [400 * 24 * HOUR, 'older'],
  ])('puts an age of %d ms in "%s"', (age, group) => {
    expect(getAgeGroup(NOW - age, NOW)).toBe(group);
  });

  it('has no group for unknown times', () => {
    expect(getAgeGroup(0, NOW)).toBeUndefined();
    expect(getAgeGroup(Number.NaN, NOW)).toBeUndefined();
  });
});

describe('parsePaneSettings', () => {
  it('uses defaults for missing and broken values, and limits the preview', () => {
    const defaults = {
      stacked: false,
      preview: false,
      previewShare: 38,
      ageBadges: true,
    };

    expect(parsePaneSettings(null)).toEqual(defaults);
    expect(parsePaneSettings({
      stacked: 1,
      previewShare: '50',
    })).toEqual(defaults);
    expect(parsePaneSettings({ previewShare: 100 }).previewShare).toBe(75);
  });
});
