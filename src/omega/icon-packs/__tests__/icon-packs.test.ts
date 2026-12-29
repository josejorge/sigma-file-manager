// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: icon-packs.test.ts
// Description: Automatic check of every icon, so that new ones can be added in batches.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { describe, expect, it } from 'vitest';
import { getGlyphParts, GLYPH_MOTIONS, GLYPHS, GRID_SIZE } from '../glyphs';
import type { GlyphName } from '../glyphs';
import { FILE_KINDS, FOLDER_KINDS, resolveIconKind } from '../kinds';
import { getPackIcon } from '../pack-icon';
import { getIconPack, getIconPackThemeId } from '../packs';
import { parseIconPackSettings } from '../store';

/** How many numbers each path command takes. */
const NUMBER_COUNTS: Record<string, number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  A: 7,
  Z: 0,
};

/** The points of a path, including the ones that only pull on a curve. Throws when it is not valid. */
function getPoints(d: string) {
  const points: [number, number][] = [];
  let x = 0;
  let y = 0;
  let start: [number, number] = [0, 0];

  if (!/^M[-\d.\sa-zA-Z]+$/.test(d)) {
    throw new Error(`Not a path: ${d}`);
  }

  for (const [, command, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const kind = command.toUpperCase();
    const isRelative = command !== kind;
    const numbers = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const count = NUMBER_COUNTS[kind];

    if (count === undefined || (count === 0 ? numbers.length > 0 : numbers.length === 0 || numbers.length % count > 0)) {
      throw new Error(`Wrong command ${command}${rest} in ${d}`);
    }

    if (kind === 'Z') {
      [x, y] = start;
    }

    for (let index = 0; index < numbers.length; index += count) {
      const step = numbers.slice(index, index + count);
      const [baseX, baseY] = isRelative ? [x, y] : [0, 0];

      if (kind === 'H') {
        x = baseX + step[0];
        points.push([x, y]);
      }
      else if (kind === 'V') {
        y = baseY + step[0];
        points.push([x, y]);
      }
      else {
        const pairs = kind === 'A' ? step.slice(5) : step;

        for (let pair = 0; pair < pairs.length; pair += 2) {
          x = baseX + pairs[pair];
          y = baseY + pairs[pair + 1];
          points.push([x, y]);
        }
      }

      if (kind === 'M' && index === 0) {
        start = [x, y];
      }
    }
  }

  return points;
}

describe('every drawing', () => {
  it.each(Object.keys(GLYPHS) as GlyphName[])('%s is valid, stays on its grid and moves', (name) => {
    const parts = getGlyphParts(name);

    for (const part of parts) {
      for (const [x, y] of getPoints(part.d)) {
        expect(Math.min(x, y), part.d).toBeGreaterThanOrEqual(0);
        expect(Math.max(x, y), part.d).toBeLessThanOrEqual(GRID_SIZE);
      }
    }

    const motions = parts.flatMap(part => part.motion ?? []);
    expect(motions.length).toBeGreaterThan(0);
    expect(motions.every(motion => GLYPH_MOTIONS.includes(motion))).toBe(true);
  });

  it('is used by at least one icon', () => {
    const used = new Set([...Object.values(FILE_KINDS), ...Object.values(FOLDER_KINDS)].map(({ glyph }) => glyph));
    expect(Object.keys(GLYPHS).filter(name => !used.has(name as GlyphName))).toEqual([]);
  });
});

it.each([['files', FILE_KINDS], ['folders', FOLDER_KINDS]])('gives no name to two icons: %s', (_name, kinds) => {
  const matches = Object.values(kinds).flatMap(kind => kind.matches);
  expect(matches.filter((match, index) => matches.indexOf(match) !== index)).toEqual([]);
});

it('finds icons by extension and folder name', () => {
  function find(name: string, extension: string | null, isDirectory: boolean) {
    return resolveIconKind({
      name,
      extension,
      isDirectory,
    }).id;
  }

  expect(find('Report.PDF', 'PDF', false)).toBe('pdf');
  expect(find('unknown', null, false)).toBe('file');
  expect(find('Program Files', null, true)).toBe('programs');
  expect(find('My things', null, true)).toBe('folder');
});

it('creates each icon once', () => {
  const target = {
    name: 'a.txt',
    extension: 'txt',
    isDirectory: false,
  };
  expect(getPackIcon('neon', target)).toBe(getPackIcon('neon', {
    ...target,
    name: 'b.md',
    extension: 'md',
  }));
  expect(getPackIcon('neon', target)).not.toBe(getPackIcon('candy', target));
});

it('reads saved values', () => {
  expect(getIconPack(getIconPackThemeId('glass'))).toBe('glass');
  expect(getIconPack('builtin:system')).toBeNull();
  expect(parseIconPackSettings({ play: 'always' })).toEqual({ play: 'always' });
  expect(parseIconPackSettings({ play: 'sometimes' })).toEqual({ play: 'hover' });
});
