// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Store of the live background settings.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.1.0

import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';
import { parseLiveBackground } from './settings';
import type { LiveBackgroundColors, LiveBackgroundSettings } from './settings';

export const useLiveBackgroundStore = defineStore('omegaLiveBackground', () => {
  const section = useSettingsSection('liveBackground', parseLiveBackground);
  /** Look of the open folder, from the Theme studio. The user's own settings stay as they are. */
  const override = ref<Partial<LiveBackgroundSettings> | null>(null);
  /** What is on screen now. */
  const shown = computed(() => ({
    ...section.settings.value,
    ...override.value,
  }));
  /** Main colors of the picture or video that plays, once they are known. */
  const mediaColors = ref<LiveBackgroundColors | null>(null);
  const colors = computed(() => (
    shown.value.effect === 'media' ? mediaColors.value ?? shown.value.colors : shown.value.colors
  ));

  return {
    ...section,
    override,
    shown,
    mediaColors,
    colors,
  };
});
