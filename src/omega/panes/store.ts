// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Store of the pane settings. Also switches the age badge styles on and off.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { watchEffect } from 'vue';
import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';
import { parsePaneSettings } from './settings';

export const usePanesStore = defineStore('omegaPanes', () => {
  const section = useSettingsSection('panes', parsePaneSettings);

  // An attribute instead of a setting that every date cell reads: a folder can have thousands.
  watchEffect(() => {
    document.documentElement.toggleAttribute('data-omega-age-badges', section.settings.value.ageBadges);
  });

  return section;
});
