// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Store of the live background settings, saved in omega-settings.json.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import { LazyStore } from '@tauri-apps/plugin-store';
import { useUserPathsStore } from '@/stores/storage/user-paths';
import { createDefaultLiveBackground, parseLiveBackground } from './settings';
import type { LiveBackgroundSettings } from './settings';

/** Own file, so Sigma's settings and their version upgrades stay as they are. */
const SETTINGS_FILE_NAME = 'omega-settings.json';
const SETTINGS_KEY = 'liveBackground';
/** Sliders change many times per second. */
const SAVE_DELAY_MS = 300;

export const useLiveBackgroundStore = defineStore('omegaLiveBackground', () => {
  const userPathsStore = useUserPathsStore();
  const settings = ref<LiveBackgroundSettings>(createDefaultLiveBackground());
  /** False until the saved settings are read, so the defaults never flash on screen. */
  const isLoaded = ref(false);
  let storage: LazyStore | null = null;

  async function load(userDataDir: string) {
    try {
      storage = new LazyStore(`${userDataDir}/${SETTINGS_FILE_NAME}`, {
        defaults: {},
        autoSave: SAVE_DELAY_MS,
      });
      settings.value = parseLiveBackground(await storage.get(SETTINGS_KEY));
    }
    catch (error) {
      console.error('Failed to load the live background settings:', error);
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

  function update(changes: Partial<LiveBackgroundSettings>) {
    settings.value = {
      ...settings.value,
      ...changes,
    };
    storage?.set(SETTINGS_KEY, settings.value).catch((error: unknown) => {
      console.error('Failed to save the live background settings:', error);
    });
  }

  function reset() {
    update(createDefaultLiveBackground());
  }

  return {
    settings,
    isLoaded,
    update,
    reset,
  };
});
