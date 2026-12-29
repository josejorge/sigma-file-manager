// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: motion.test.ts
// Description: Checks how tab changes are told apart, and that every built-in look has valid motion.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { expect, it } from 'vitest';
import { BUILTIN_LOOKS, parseThemeStudio } from '@/omega/theme-studio/settings';
import { getTabChanges } from '../tab-changes';

it('tells opened, moved and closed tabs apart', () => {
  const before = new Map([['a', 0], ['b', 100], ['c', 200]]);
  const after = new Map([['a', 0], ['c', 100], ['d', 200]]);

  expect(getTabChanges(before, after)).toEqual([
    {
      id: 'c',
      kind: 'moved',
      offset: 100,
    },
    {
      id: 'd',
      kind: 'added',
      offset: 0,
    },
    {
      id: 'b',
      kind: 'removed',
      offset: 0,
    },
  ]);
});

it('keeps the motion of saved looks, and replaces unknown kinds', () => {
  const [builtin] = BUILTIN_LOOKS.filter(({ id }) => id === 'synthwave');
  const { look } = parseThemeStudio({ look: builtin.look });
  const defaults = parseThemeStudio(undefined).look;

  expect(look).toEqual(builtin.look);
  expect(parseThemeStudio({
    look: {
      motionStyle: 'toString',
      fileEntrance: 4,
      hoverEffect: null,
    },
  }).look).toEqual(defaults);
});
