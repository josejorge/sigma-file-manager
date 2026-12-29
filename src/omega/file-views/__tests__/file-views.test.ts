// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: file-views.test.ts
// Description: Checks row sizes, column layouts, details, ages and saved views.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { describe, expect, it, vi } from 'vitest';
import { createBatchedLookup } from '../batch';
import { formatShortAge, getDetailParts } from '../details';
import { getItemsInView, getRowLook, layoutColumn } from '../row-layout';
import { parseFileViewSettings } from '../settings';

const photo = {
  is_dir: false,
  ext: 'JPG',
};
const text = {
  is_dir: false,
  ext: 'txt',
};
const folder = {
  is_dir: true,
  ext: null,
};

describe('getRowLook', () => {
  it('gives every view its own height, because the list redraws rows by it', () => {
    const heights = (['compact', 'standard', 'details', 'thumbnails'] as const)
      .map(view => getRowLook(photo, view, 40).height);

    expect(new Set(heights).size).toBe(4);
  });

  it('makes only pictures and videos large in the adaptive view', () => {
    expect(getRowLook(photo, 'adaptive', 60).thumbnail).toBe(60);
    expect(getRowLook(text, 'adaptive', 60).thumbnail).toBe(0);
    expect(getRowLook(folder, 'adaptive', 60).thumbnail).toBe(0);
  });
});

describe('layoutColumn', () => {
  it('stacks rows of different heights', () => {
    const { items, height } = layoutColumn([folder, photo, text], 'adaptive', 60, 200);

    expect(items.map(({ top }) => top)).toEqual([0, 32, 106]);
    expect(height).toBe(138);
  });

  it('fills the width with tiles, and has at least one per row', () => {
    const { items } = layoutColumn([photo, photo, photo], 'grid', 50, 180);

    expect(items.map(({ left, width }) => [left, width])).toEqual([[0, 50], [50, 50], [0, 50]]);
    expect(items[2].top).toBeGreaterThan(items[1].top);
    expect(layoutColumn([photo], 'grid', 50, 0).items[0].width).toBe(100);
  });

  it('draws only what is in view', () => {
    const layout = layoutColumn(Array.from({ length: 5000 }, () => text), 'standard', 50, 200);
    const shown = getItemsInView(layout, 3200, 320, 64);

    expect(shown[0].top).toBe(3136);
    expect(shown.at(-1)!.top).toBe(3552);
    expect(getItemsInView(layoutColumn([], 'standard', 50, 200), 0, 320, 64)).toEqual([]);
  });
});

describe('getDetailParts', () => {
  const options = {
    media: null,
    program: null,
    withSize: false,
    locale: 'en',
    translate: (key: string, values?: Record<string, unknown>) => `${key} ${values?.count ?? ''}`,
  };

  it('shows items for folders, versions for programs and the type for the rest', () => {
    expect(getDetailParts({
      ...options,
      entry: {
        ...folder,
        size: 0,
        item_count: 3,
      },
    })).toEqual(['common.itemCount 3']);
    expect(getDetailParts({
      ...options,
      entry: {
        is_dir: false,
        ext: 'exe',
        size: 5,
        item_count: null,
      },
      program: {
        version: '0.38.0.0',
        product: null,
      },
    })).toEqual(['0.38.0.0']);
    expect(getDetailParts({
      ...options,
      entry: {
        ...text,
        size: 5,
        item_count: null,
      },
    })).toEqual(['TXT']);
  });
});

it('formats short ages', () => {
  const now = Date.UTC(2026, 11, 29);
  const day = 24 * 60 * 60 * 1000;

  expect(formatShortAge(now - 5 * day, 'en', now)).toBe('5 days');
  expect(formatShortAge(now - 800 * day, 'en', now)).toBe('2 yrs');
  expect(formatShortAge(now + day, 'en', now)).toBe('1 min');
  expect(formatShortAge(0, 'en', now)).toBe('');
});

it('asks for many rows at once, and once per version', async () => {
  vi.useFakeTimers();
  const ask = vi.fn(async (keys: string[]) => keys.map(key => (key === 'none' ? null : key.toUpperCase())));
  const lookUp = createBatchedLookup<string>(ask);
  const [first, none] = [lookUp('a', 1), lookUp('none', 1)];
  expect(lookUp('a', 1)).toBe(first);
  await vi.runAllTimersAsync();
  lookUp('a', 2);
  await vi.runAllTimersAsync();
  vi.useRealTimers();

  expect(ask.mock.calls).toEqual([[['a', 'none']], [['a']]]);
  expect([first.value, none.value]).toEqual(['A', null]);
});

it('uses defaults for missing and broken settings', () => {
  const defaults = {
    list: 'thumbnails',
    columns: 'details',
    thumbnailSize: 52,
  };

  expect(parseFileViewSettings(undefined)).toEqual(defaults);
  expect(parseFileViewSettings({
    list: 'grid',
    columns: 3,
    thumbnailSize: '9',
  })).toEqual(defaults);
  expect(parseFileViewSettings({ thumbnailSize: 999 }).thumbnailSize).toBe(112);
});
