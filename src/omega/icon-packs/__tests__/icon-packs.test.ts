// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: icon-packs.test.ts
// Description: Automatic check of every icon, so that new ones can be added in batches.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.1.0

import { describe, expect, it } from 'vitest';
import { getGlyphParts, GLYPH_MOTIONS, GLYPHS, GRID_SIZE } from '../glyphs';
import type { GlyphName } from '../glyphs';
import { checkPack, getPathPoints } from '../check-pack';
import { FILE_KINDS, FOLDER_KINDS, resolveIconKind } from '../kinds';
import { getPackIcon } from '../pack-icon';
import { getIconPack, getIconPackThemeId, getPackFile, ICON_PACKS } from '../packs';
import { parseIconPackSettings } from '../store';

describe('every drawing', () => {
  it.each(Object.keys(GLYPHS) as GlyphName[])('%s is valid, stays on its grid and moves', (name) => {
    const parts = getGlyphParts(name);

    for (const part of parts) {
      for (const [x, y] of getPathPoints(part.d)) {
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

it.each(ICON_PACKS)('has no problems in the pack %s', (pack) => {
  expect(pack).toMatch(/^[a-z][a-z-]{1,19}$/);
  expect(checkPack(getPackFile(pack))).toEqual([]);
});

it('refuses what could break the page or never rests', () => {
  const pack = getPackFile('candy');
  const problems = checkPack({
    ...pack,
    script: 'x',
    colors: {
      ...pack.colors,
      face: { base: 'red; } body { display: none' },
    },
    glyphs: {
      pen: [{
        d: 'M0 0h9',
        motion: 'swing',
        step: -1,
        origin: [40, 2],
      }],
      text: [{ d: 'M0 0L30 5"><script>' }, { d: 'M0 0h30' }],
    },
    motion: {
      frames: {
        drop: [{
          at: 40,
          y: 3,
        }],
      },
    },
  }).join('\n');

  for (const problem of ['unknown "script"', 'colors.face.base', 'text[0].d', 'leaves its 24 x 24 grid', 'does not move', 'must be at rest', 'pen[0].step', 'pen[0].origin']) {
    expect(problems).toContain(problem);
  }
});
