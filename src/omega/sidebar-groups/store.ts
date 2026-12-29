// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Store of the user's sidebar groups. Follows items that are renamed, moved, deleted or restored.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { computed } from 'vue';
import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';
import { useUserStatsStore } from '@/stores/storage/user-stats';
import { createMovedPathResolver } from '@/utils/file-operation-paths';
import {
  GROUP_COLORS, hasItem, isUnderAnyPath, parseSidebarGroups, remapItems, toggleItems,
} from './groups';
import type { GroupItem, SidebarGroup } from './groups';

export const useSidebarGroupsStore = defineStore('omegaSidebarGroups', () => {
  const { settings, isLoaded, update } = useSettingsSection('sidebarGroups', parseSidebarGroups);
  const groups = computed(() => settings.value.groups);
  /** Items that went with deleted files, for when the user undoes that. */
  const deletedItems = new Map<string, GroupItem[]>();

  function setGroups(newGroups: SidebarGroup[]) {
    update({ groups: newGroups });
  }

  function changeGroup(id: string, change: (group: SidebarGroup) => SidebarGroup) {
    setGroups(groups.value.map(group => (group.id === id ? change(group) : group)));
  }

  function addGroup(name: string, items: GroupItem[] = []) {
    setGroups([...groups.value, {
      id: crypto.randomUUID(),
      name,
      color: GROUP_COLORS[groups.value.length % GROUP_COLORS.length],
      isOpen: true,
      items,
    }]);
  }

  function removeGroup(id: string) {
    setGroups(groups.value.filter(group => group.id !== id));
  }

  function toggleGroupItems(id: string, items: GroupItem[]) {
    changeGroup(id, group => toggleItems(group, items));
  }

  function forgetDeleted(paths: string[]) {
    setGroups(groups.value.map((group) => {
      const deleted = group.items.filter(item => isUnderAnyPath(item.path, paths));

      if (deleted.length > 0) {
        deletedItems.set(group.id, [...deletedItems.get(group.id) ?? [], ...deleted]);
      }

      return {
        ...group,
        items: group.items.filter(item => !deleted.includes(item)),
      };
    }));
  }

  function bringBack(paths: string[]) {
    setGroups(groups.value.map((group) => {
      const restored = (deletedItems.get(group.id) ?? [])
        .filter(item => isUnderAnyPath(item.path, paths) && !hasItem(group, item.path));

      return {
        ...group,
        items: [...group.items, ...restored],
      };
    }));
  }

  // Sigma tells its favorites about every change. Listening there keeps its own code unchanged.
  // The true keeps it going after the component that first used this store is gone.
  useUserStatsStore().$onAction(({ name, args }) => {
    if (groups.value.length === 0) {
      return;
    }

    if (name === 'handlePathsMoved') {
      const resolvePath = createMovedPathResolver(args[0]);
      setGroups(groups.value.map(group => remapItems(group, resolvePath)));
    }
    else if (name === 'handlePathsDeleted') {
      forgetDeleted(args[0]);
    }
    else if (name === 'restoreItems') {
      bringBack(args[1]);
    }
  }, true);

  return {
    settings,
    isLoaded,
    groups,
    setGroups,
    changeGroup,
    addGroup,
    removeGroup,
    toggleGroupItems,
  };
});
