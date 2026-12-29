// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: groups.ts
// Description: The user's own sidebar groups: what they hold and how they change. Every change returns new groups.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { arePathsEquivalent, normalizePathForComparison } from '@/utils/file-operation-paths';
import type { PathResolver } from '@/utils/file-operation-paths';
import { isSameOrDescendantPath } from '@/utils/normalize-path';

export type GroupItem = {
  path: string;
  isFile: boolean;
};

export type SidebarGroup = {
  id: string;
  name: string;
  color: string;
  isOpen: boolean;
  items: GroupItem[];
};

export type SidebarGroups = {
  groups: SidebarGroup[];
};

/** New groups take the next color, so neighbors differ. */
export const GROUP_COLORS = ['#45a5f5', '#3fcf8e', '#ff9f43', '#ff5d73', '#b57bff', '#e8c547'];

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function parseItem(saved: unknown): GroupItem[] {
  const item = saved as Partial<GroupItem> | null;

  return typeof item?.path === 'string' && item.path
    ? [{
        path: item.path,
        isFile: item.isFile === true,
      }]
    : [];
}

/** Builds valid groups from whatever was saved. Broken groups and items are left out. */
export function parseSidebarGroups(saved: unknown): SidebarGroups {
  const groups = (saved as Partial<SidebarGroups> | null | undefined)?.groups;

  return {
    groups: (Array.isArray(groups) ? groups as Array<Partial<SidebarGroup> | null> : []).flatMap((group, index) => (
      typeof group?.id === 'string' && typeof group.name === 'string'
        ? [{
            id: group.id,
            name: group.name,
            color: HEX_COLOR.test(group.color ?? '') ? group.color! : GROUP_COLORS[index % GROUP_COLORS.length],
            isOpen: group.isOpen !== false,
            items: Array.isArray(group.items) ? group.items.flatMap(parseItem) : [],
          }]
        : []
    )),
  };
}

export function hasItem(group: SidebarGroup, path: string): boolean {
  return group.items.some(item => arePathsEquivalent(item.path, path));
}

/** Takes the items out when the group has all of them, and otherwise adds the missing ones. */
export function toggleItems(group: SidebarGroup, items: GroupItem[]): SidebarGroup {
  const hasAll = items.every(item => hasItem(group, item.path));

  return {
    ...group,
    items: hasAll
      ? group.items.filter(item => !items.some(other => arePathsEquivalent(item.path, other.path)))
      : [...group.items, ...items.filter(item => !hasItem(group, item.path))],
  };
}

/** Follows renamed and moved items. */
export function remapItems(group: SidebarGroup, resolvePath: PathResolver): SidebarGroup {
  return {
    ...group,
    items: group.items.map(item => ({
      ...item,
      path: resolvePath(item.path) ?? item.path,
    })),
  };
}

export function isUnderAnyPath(path: string, folders: string[]): boolean {
  const comparablePath = normalizePathForComparison(path);

  return folders.some(folder => isSameOrDescendantPath(comparablePath, normalizePathForComparison(folder)));
}
