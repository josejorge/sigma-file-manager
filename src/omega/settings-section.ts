// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: settings-section.ts
// Description: One saved section of omega-settings.json, for the stores of Omega's own features.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { ref, watch } from 'vue';
import type { Ref } from 'vue';
import { LazyStore } from '@tauri-apps/plugin-store';
import { useUserPathsStore } from '@/stores/storage/user-paths';

/** Own file, so Sigma's settings and their version upgrades stay as they are. */
const SETTINGS_FILE_NAME = 'omega-settings.json';
/** Sliders change many times per second. */
const SAVE_DELAY_MS = 300;

/** Call inside a store. `parse` must return valid settings for anything, including `undefined`. */
export function useSettingsSection<Settings extends object>(
  key: string,
  parse: (saved: unknown) => Settings,
) {
  const userPathsStore = useUserPathsStore();
  const settings = ref(parse(undefined)) as Ref<Settings>;
  /** False until the saved settings are read, so the defaults never flash on screen. */
  const isLoaded = ref(false);
  let storage: LazyStore | null = null;

  async function load(userDataDir: string) {
    try {
      storage = new LazyStore(`${userDataDir}/${SETTINGS_FILE_NAME}`, {
        defaults: {},
        autoSave: SAVE_DELAY_MS,
      });
      settings.value = parse(await storage.get(key));
    }
    catch (error) {
      console.error(`Failed to load the settings of ${key}:`, error);
    }
    finally {
      isLoaded.value = true;
    }
  }

  const stopWaiting = watch(() => userPathsStore.customPaths.appUserDataDir, (userDataDir) => {
    if (userDataDir) {
      queueMicrotask(() => stopWaiting());
      void load(userDataDir);
    }
  }, { immediate: true });

  function update(changes: Partial<Settings>) {
    settings.value = {
      ...settings.value,
      ...changes,
    };
    storage?.set(key, settings.value).catch((error: unknown) => {
      console.error(`Failed to save the settings of ${key}:`, error);
    });
  }

  function reset() {
    update(parse(undefined));
  }

  return {
    settings,
    isLoaded,
    update,
    reset,
  };
}
