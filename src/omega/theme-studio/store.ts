// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Store of the Theme studio: the current look, saved looks and looks of folders.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { useLiveBackgroundStore } from '@/omega/live-background/store';
import { useSettingsSection } from '@/omega/settings-section';
import { useUserStatsStore } from '@/stores/storage/user-stats';
import { arePathsEquivalent, createMovedPathResolver } from '@/utils/file-operation-paths';
import { BUILTIN_LOOKS, createDefaultLook, parseThemeStudio, pickLookBackground } from './settings';
import type { SavedLook, ThemeLook } from './settings';

export const useThemeStudioStore = defineStore('omegaThemeStudio', () => {
  const { settings, isLoaded, update } = useSettingsSection('themeStudio', parseThemeStudio);
  const liveBackgroundStore = useLiveBackgroundStore();
  const allLooks = computed(() => [...BUILTIN_LOOKS, ...settings.value.savedLooks]);
  /** Set by apply-theme.ts while the open folder has its own look. */
  const folderLook = ref<SavedLook | null>(null);
  const shownLook = computed(() => folderLook.value?.look ?? settings.value.look);
  const accent = computed(() => (
    shownLook.value.accentSource === 'background' ? liveBackgroundStore.colors[0] : shownLook.value.accent
  ));

  function changeLook(changes: Partial<ThemeLook>) {
    update({
      look: {
        ...settings.value.look,
        ...changes,
      },
    });
  }

  function useLook({ look, background }: SavedLook) {
    update({ look: { ...look } });
    liveBackgroundStore.update({
      ...background,
      colors: [...background.colors],
    });
  }

  function saveLook(name: string) {
    update({
      savedLooks: [...settings.value.savedLooks, {
        id: crypto.randomUUID(),
        name,
        look: { ...settings.value.look },
        background: pickLookBackground(liveBackgroundStore.settings),
      }],
    });
  }

  function removeLook(id: string) {
    update({
      savedLooks: settings.value.savedLooks.filter(look => look.id !== id),
      folderLooks: settings.value.folderLooks.filter(({ lookId }) => lookId !== id),
    });
  }

  /** Null gives the folder the normal look again. */
  function setFolderLook(path: string, lookId: string | null) {
    const others = settings.value.folderLooks.filter(folder => !arePathsEquivalent(folder.path, path));
    update({
      folderLooks: lookId
        ? [...others, {
            path,
            lookId,
          }]
        : others,
    });
  }

  function reset() {
    update({ look: createDefaultLook() });
  }

  // Looks follow their folder, the same way as sidebar groups do. See sidebar-groups/store.ts.
  useUserStatsStore().$onAction(({ name, args }) => {
    if (name === 'handlePathsMoved' && settings.value.folderLooks.length > 0) {
      const resolvePath = createMovedPathResolver(args[0]);
      update({
        folderLooks: settings.value.folderLooks.map(folder => ({
          ...folder,
          path: resolvePath(folder.path) ?? folder.path,
        })),
      });
    }
  }, true);

  return {
    settings,
    isLoaded,
    allLooks,
    folderLook,
    shownLook,
    accent,
    update,
    changeLook,
    useLook,
    saveLook,
    removeLook,
    setFolderLook,
    reset,
  };
});
