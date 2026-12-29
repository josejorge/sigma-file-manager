// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Keeps the Open with commands in the settings file, so they follow a portable copy and are exported.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { watch } from 'vue';
import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';
import { parseOpenWithCommands } from './commands';

/** Where Sigma keeps them: in the WebView, which neither moves with a drive letter nor is exported. */
const OLD_STORAGE_KEY = 'sigma-custom-open-commands';

function readOldCommands() {
  try {
    return parseOpenWithCommands({ commands: JSON.parse(localStorage.getItem(OLD_STORAGE_KEY) ?? '[]') }).commands;
  }
  catch {
    return [];
  }
}

export const useOpenWithStore = defineStore('omegaOpenWith', () => {
  const section = useSettingsSection('openWith', parseOpenWithCommands);

  watch(section.isLoaded, () => {
    const oldCommands = readOldCommands();

    // The old copy stays, in case the settings can't be saved.
    if (section.settings.value.commands.length === 0 && oldCommands.length > 0) {
      section.update({ commands: oldCommands });
    }
  }, { once: true });

  return section;
});
