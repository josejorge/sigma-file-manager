// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: miller.test.ts
// Description: Checks which folders get a column, which rows are drawn, and the saved settings.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { describe, expect, it } from 'vitest';
import { fitColumns, getColumnPaths, getRowWindow } from '../column-paths';
import { parseMillerSettings } from '../settings';

describe('getColumnPaths', () => {
  it('lists the parents from the drive down', () => {
    expect(getColumnPaths('C:/Users/me/Photos')).toEqual(['C:/', 'C:/Users', 'C:/Users/me']);
    expect(getColumnPaths('/home/me')).toEqual(['/', '/home']);
  });

  it.each(['', 'C:/', '/', 'sfm://locations', 'sfm://recycle-bin'])('has no columns for "%s"', (path) => {
    expect(getColumnPaths(path)).toEqual([]);
  });

  it('leaves out the server of a network folder', () => {
    expect(getColumnPaths('//server/share/a/b')).toEqual(['//server/share', '//server/share/a']);
  });
});

describe('fitColumns', () => {
  it.each([
    [900, 3, 3, 200],
    [500, 5, 2, 200],
    [150, 5, 1, 150],
    [90, 5, 0, 200],
    [-50, 5, 0, 200],
    [150, 0, 0, 200],
  ])('with %d px for %d columns shows %d of %d px', (available, columnCount, count, width) => {
    expect(fitColumns(available, 200, columnCount)).toEqual({
      count,
      width,
    });
  });
});

describe('getRowWindow', () => {
  it('draws the visible rows and some extra', () => {
    expect(getRowWindow(3200, 320, 32, 5000, 5)).toEqual({
      start: 95,
      end: 115,
    });
  });

  it('stays inside short lists', () => {
    expect(getRowWindow(0, 600, 32, 3, 5)).toEqual({
      start: 0,
      end: 3,
    });
    // The list became shorter while it was scrolled down.
    expect(getRowWindow(9000, 600, 32, 3, 5)).toEqual({
      start: 3,
      end: 3,
    });
  });
});

describe('parseMillerSettings', () => {
  it('uses defaults for missing and broken values', () => {
    const defaults = {
      columns: true,
      peek: true,
      columnWidth: 180,
    };

    expect(parseMillerSettings(undefined)).toEqual(defaults);
    expect(parseMillerSettings({
      columns: 'no',
      columnWidth: Number.NaN,
    })).toEqual(defaults);
  });

  it('keeps valid values and limits the width', () => {
    expect(parseMillerSettings({
      columns: false,
      peek: false,
      columnWidth: 9999,
    })).toEqual({
      columns: false,
      peek: false,
      columnWidth: 480,
    });
  });
});
