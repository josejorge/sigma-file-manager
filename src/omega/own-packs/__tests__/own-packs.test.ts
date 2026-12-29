// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: own-packs.test.ts
// Description: Checks that good packs of the user are used, and that the others are explained.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest';
import { invoke } from '@tauri-apps/api/core';
import { getPackIcon } from '@/omega/icon-packs/pack-icon';
import { getIconPack, getIconPackThemeId, getPackFile, ICON_PACKS } from '@/omega/icon-packs/packs';
import { getMotionPack, MOTION_PACKS } from '@/omega/motion/motion-packs';
import { LOOK_CHOICES } from '@/omega/theme-studio/settings';
import { loadOwnPacks, ownPacks } from '../own-packs';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }));

const iconPack = getPackFile(ICON_PACKS[0]);
const motionPack = getMotionPack('calm');
const builtInIcons = [...ICON_PACKS];
const builtInMotion = [...MOTION_PACKS];
const TARGET = {
  name: 'music',
  extension: null,
  isDirectory: true,
};

function useFiles(files: [kind: string, id: string, content: unknown][]) {
  vi.mocked(invoke).mockResolvedValue(files.map(([kind, id, content]) => ({
    kind,
    id,
    content: typeof content === 'object' && content ? JSON.stringify(content) : content,
  })));
  return loadOwnPacks();
}

function getProblems(id: string) {
  return ownPacks.value.find(pack => pack.id === id)?.problems;
}

describe('own packs', () => {
  beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(async () => {
    await useFiles([]);
    vi.restoreAllMocks();
  });

  it('adds good packs after the built-in ones, and removes them again', async () => {
    await useFiles([['icons', 'my-icons', iconPack], ['motion', 'my-motion', motionPack]]);

    expect(ICON_PACKS).toEqual([...builtInIcons, 'my-icons']);
    expect(getIconPack(getIconPackThemeId('my-icons'))).toBe('my-icons');
    expect(LOOK_CHOICES.motionStyle).toContain('my-motion');
    expect(LOOK_CHOICES.panesMotion).toEqual(['pack', ...builtInMotion, 'my-motion']);

    await useFiles([]);
    expect(ICON_PACKS).toEqual(builtInIcons);
    expect(getIconPack(getIconPackThemeId('my-icons'))).toBeNull();
    expect(getMotionPack('my-motion')).toBe(getMotionPack('calm'));
  });

  it('draws the icons again after a pack was changed, and otherwise keeps them', async () => {
    await useFiles([['icons', 'mine', iconPack]]);
    const first = getPackIcon('mine', TARGET);
    expect(getPackIcon('mine', TARGET)).toBe(first);

    await useFiles([['icons', 'mine', {
      ...iconPack,
      name: 'Changed',
    }]]);
    expect(getPackIcon('mine', TARGET)).not.toBe(first);
    expect(document.querySelectorAll('[data-omega-icon-pack="mine"]')).toHaveLength(1);
  });

  it('explains files that can not be used, and uses the rest', async () => {
    await useFiles([
      ['icons', 'broken', '{ "name": '],
      ['icons', 'empty', '{}'],
      ['icons', 'Bad Name', iconPack],
      ['icons', 'huge', null],
      ['icons', builtInIcons[0], iconPack],
      ['motion', 'empty-motion', '[]'],
      ['icons', 'good', `\uFEFF${JSON.stringify(iconPack)}`],
    ]);

    for (const id of ['broken', 'empty', 'Bad Name', 'huge', builtInIcons[0], 'empty-motion']) {
      expect(getProblems(id), id).not.toEqual([]);
    }

    expect(getProblems('good')).toEqual([]);
    expect(ICON_PACKS).toEqual([...builtInIcons, 'good']);
    expect(MOTION_PACKS).toEqual(builtInMotion);
  });

  it('starts without own packs when the folder can not be read', async () => {
    vi.mocked(invoke).mockRejectedValue('denied');
    await expect(loadOwnPacks()).resolves.toBeUndefined();
    expect(ICON_PACKS).toEqual(builtInIcons);
  });
});
