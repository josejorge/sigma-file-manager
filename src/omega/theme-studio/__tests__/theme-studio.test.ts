// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: theme-studio.test.ts
// Description: Checks the Theme studio's colors, saved looks and looks of folders.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { describe, expect, it } from 'vitest';
import {
  getAccentVariables, hexToHsl, hslToHex, pickPalette, tintSurface,
} from '../colors';
import { BUILTIN_LOOKS, findFolderLook, parseThemeStudio } from '../settings';

function pixelsOf(...colors: Array<[number, number, number, number]>) {
  return new Uint8ClampedArray(colors.flatMap(([red, green, blue, count]) => (
    Array.from({ length: count }, () => [red, green, blue, 255]).flat()
  )));
}

describe('colors', () => {
  it.each(['#ff0000', '#00ff00', '#0000ff', '#3b82f6', '#808080', '#ffffff', '#000000'])('converts %s and back', (hex) => {
    expect(hslToHex(hexToHsl(hex))).toBe(hex);
  });

  it('tints surfaces and keeps their transparency', () => {
    expect(tintSurface('225 10% 16% / 60%', 300, 0, 0)).toBe('225 10% 16% / 60%');
    expect(tintSurface('225 10% 16% / 60%', 300, 100, 4)).toBe('300 46% 20% / 60%');
    expect(tintSurface('225deg 10% 2%', 300, 0, -10)).toBe('225 10% 0%');
    expect(tintSurface('#ffffff', 300, 50, 0)).toBeUndefined();
  });

  it('keeps accents readable, even black and white ones', () => {
    expect(getAccentVariables('#000000', true)['--primary']).toBe('0 0% 58%');
    expect(getAccentVariables('#ffffff', false)['--primary']).toBe('0 0% 42%');
  });

  it('finds the strongest colors of a picture', () => {
    const palette = pickPalette(pixelsOf([10, 10, 10, 500], [220, 40, 40, 60], [40, 60, 220, 30]))!;

    expect(hexToHsl(palette[0])[0]).toBeCloseTo(7.5, -1);
    expect(hexToHsl(palette[1])[0]).toBeCloseTo(232, -1);
    expect(palette[2]).toBe(palette[1]);
  });

  it('finds no colors in a gray picture', () => {
    expect(pickPalette(pixelsOf([0, 0, 0, 50], [128, 128, 128, 50], [255, 255, 255, 50]))).toBeUndefined();
  });
});

describe('parseThemeStudio', () => {
  it('uses defaults for missing and broken values', () => {
    const defaults = parseThemeStudio(undefined);

    expect(defaults.enabled).toBe(true);
    expect(parseThemeStudio({
      look: {
        accent: 'red;}',
        tint: '9',
        folderTransition: 'explode',
      },
      savedLooks: [null, { id: 1 }],
      folderLooks: 'x',
    })).toEqual(defaults);
  });

  it('keeps saved looks and limits their numbers', () => {
    const { savedLooks: [look] } = parseThemeStudio({
      savedLooks: [{
        ...BUILTIN_LOOKS[2],
        name: 'Mine',
        look: {
          ...BUILTIN_LOOKS[2].look,
          radius: 999,
        },
      }],
    });

    expect(look.look.radius).toBe(20);
    expect(look.background).toEqual(BUILTIN_LOOKS[2].background);
  });
});

it('gives a folder the look of the closest folder above it', () => {
  const folderLooks = [
    {
      path: 'C:/work',
      lookId: 'a',
    },
    {
      path: 'C:/work/games',
      lookId: 'b',
    },
  ];

  expect(findFolderLook(folderLooks, 'C:/work/games/x')?.lookId).toBe('b');
  expect(findFolderLook(folderLooks, 'c:/Work/other')?.lookId).toBe('a');
  expect(findFolderLook(folderLooks, 'C:/working')).toBeUndefined();
});
