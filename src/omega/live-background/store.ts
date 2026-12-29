// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Store of the live background settings.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 3.0.0

import { computed, ref, watch } from 'vue';
import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';
import { motion } from '@/utils/motion';
import { mixColors, SCENE_KEYS } from './scenes';
import type { BackgroundScene } from './scenes';
import { parseLiveBackground } from './settings';
import type { LiveBackgroundColors, LiveBackgroundSettings } from './settings';
import { LAYER_FADE_MS } from './use-background-layers';

/** Each one restyles the whole window, so not on every frame. */
const BLEND_STEPS = 14;

export const useLiveBackgroundStore = defineStore('omegaLiveBackground', () => {
  const section = useSettingsSection('liveBackground', parseLiveBackground);
  /** The one whose turn it is, see scenes-store.ts. */
  const scene = ref<BackgroundScene | null>(null);
  /** What is on screen in folders without a look of their own. */
  const current = computed(() => ({
    ...section.settings.value,
    ...scene.value,
  }));
  /** Look of the open folder, from the Theme studio. The user's own settings stay as they are. */
  const override = ref<Partial<LiveBackgroundSettings> | null>(null);
  /** What is on screen now. */
  const shown = computed(() => ({
    ...current.value,
    ...override.value,
  }));
  /** Main colors of the picture or video that plays, once they are known. */
  const mediaColors = ref<LiveBackgroundColors | null>(null);
  /** On the way from one background to the next. */
  const blendedColors = ref<LiveBackgroundColors | null>(null);
  const targetColors = computed(() => (
    shown.value.effect === 'media' ? mediaColors.value ?? shown.value.colors : shown.value.colors
  ));

  const colors = computed(() => blendedColors.value ?? targetColors.value);
  let blendTimer: ReturnType<typeof setInterval> | undefined;

  function stopBlending() {
    clearInterval(blendTimer);
    blendedColors.value = null;
  }

  /** The accent color of the app follows these, so they change as slowly as the background. */
  function blendColorsFrom(start: LiveBackgroundColors) {
    stopBlending();

    if (motion.value.layout === 0) {
      return;
    }

    let step = 0;
    blendedColors.value = start;
    blendTimer = setInterval(() => {
      step += 1;

      if (step >= BLEND_STEPS) {
        stopBlending();
        return;
      }

      blendedColors.value = mixColors(start, targetColors.value, step / BLEND_STEPS);
    }, LAYER_FADE_MS / BLEND_STEPS);
  }

  /** Null goes back to the user's own background. */
  function showScene(newScene: BackgroundScene | null) {
    const start = colors.value;
    scene.value = newScene;

    if (override.value) {
      stopBlending();
    }
    else {
      blendColorsFrom(start);
    }
  }

  // A folder with its own look fades with the whole window, see apply-theme.ts.
  watch(override, stopBlending, { flush: 'sync' });

  /** Changes always start from what is on screen, and stay there until it is the next one's turn. */
  function update(changes: Partial<LiveBackgroundSettings>) {
    const shownScene = scene.value;

    if (shownScene && SCENE_KEYS.some(key => key in changes)) {
      stopBlending();
      scene.value = null;
      section.update({
        ...shownScene,
        ...changes,
      });
      return;
    }

    section.update(changes);
  }

  function reset() {
    scene.value = null;
    section.reset();
  }

  return {
    ...section,
    update,
    reset,
    current,
    showScene,
    override,
    shown,
    mediaColors,
    colors,
  };
});
