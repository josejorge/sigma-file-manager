// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: groups.test.ts
// Description: Checks sidebar groups: reading saved ones, changing items and following files.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { describe, expect, it } from 'vitest';
import { createMovedPathResolver } from '@/utils/file-operation-paths';
import {
  GROUP_COLORS, isUnderAnyPath, parseSidebarGroups, remapItems, toggleItems,
} from '../groups';
import type { GroupItem, SidebarGroup } from '../groups';

function folder(path: string): GroupItem {
  return {
    path,
    isFile: false,
  };
}

function groupOf(...paths: string[]): SidebarGroup {
  return {
    id: 'a',
    name: 'Work',
    color: '#112233',
    isOpen: true,
    items: paths.map(folder),
  };
}

function pathsOf(group: SidebarGroup) {
  return group.items.map(item => item.path);
}

describe('parseSidebarGroups', () => {
  it('keeps good groups as they are', () => {
    const saved = { groups: [groupOf('C:/a')] };

    expect(parseSidebarGroups(saved)).toEqual(saved);
  });

  it('drops broken groups and items, and repairs colors', () => {
    expect(parseSidebarGroups(undefined)).toEqual({ groups: [] });
    expect(parseSidebarGroups({
      groups: [null, { id: 'x' }, {
        id: 'b',
        name: 'B',
        color: 'red; }',
        items: [null, { path: '' }, { path: 'C:/b' }],
      }],
    })).toEqual({
      groups: [{
        id: 'b',
        name: 'B',
        color: GROUP_COLORS[2],
        isOpen: true,
        items: [folder('C:/b')],
      }],
    });
  });
});

describe('toggleItems', () => {
  it('adds what is missing, then removes all', () => {
    const items = [folder('C:/a'), folder('C:/b')];
    const added = toggleItems(groupOf('C:/a', 'C:/z'), items);

    expect(pathsOf(added)).toEqual(['C:/a', 'C:/z', 'C:/b']);
    expect(pathsOf(toggleItems(added, items))).toEqual(['C:/z']);
  });
});

it('follows renamed folders, also for items inside them', () => {
  const resolvePath = createMovedPathResolver([{
    from: 'C:/old',
    to: 'C:/new',
  }]);

  expect(pathsOf(remapItems(groupOf('C:/old', 'C:/old/x', 'C:/older'), resolvePath)))
    .toEqual(['C:/new', 'C:/new/x', 'C:/older']);
});

it('knows which items a deleted folder takes with it', () => {
  expect(isUnderAnyPath('C:/a/b', ['C:/a'])).toBe(true);
  expect(isUnderAnyPath('C:/ab', ['C:/a'])).toBe(false);
});
