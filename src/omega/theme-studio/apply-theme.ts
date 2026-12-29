// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: apply-theme.ts
// Description: Applies the look of the Theme studio to the whole window, and switches looks between folders.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.2.0

import { computed, nextTick, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useMutationObserver } from '@vueuse/core';
import { useLiveBackgroundStore } from '@/omega/live-background/store';
import { getMotionCss } from '@/omega/motion/motion-packs';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import { motion, setMotionSpeed } from '@/utils/motion';
import { getAccentVariables, hexToHsl, tintSurface } from './colors';
import { findFolderLook } from './settings';
import { useThemeStudioStore } from './store';
import './theme-studio.css';
import '@/omega/motion/motion.css';

const SURFACE_VARIABLES = [
  '--background', '--background-2', '--background-3', '--window-toolbar', '--muted',
  '--popover', '--card', '--border', '--input', '--secondary',
];

/** Changing the whole window needs more time than moving one part of it. */
const LOOK_FADE_FACTOR = 2.2;

/** Call once, in the main window. */
export function useThemeStudio() {
  const store = useThemeStudioStore();
  const liveBackgroundStore = useLiveBackgroundStore();
  const userSettingsStore = useUserSettingsStore();
  const workspacesStore = useWorkspacesStore();
  const route = useRoute();
  const root = document.documentElement;
  const styleSheet = new CSSStyleSheet();
  const motionStyleSheet = new CSSStyleSheet();
  document.adoptedStyleSheets.push(styleSheet, motionStyleSheet);

  /** Tints the colors of the chosen theme, so light, dark and extension themes all work. */
  function applyLook() {
    styleSheet.replaceSync('');
    const isOn = store.isLoaded && store.settings.enabled;
    root.toggleAttribute('data-omega-theme', isOn);
    setMotionSpeed(isOn ? store.shownLook.animationSpeed / 100 : 1);

    if (!isOn) {
      return;
    }

    const { tint, brightness, radius, blur, glow } = store.shownLook;
    const [accentHue] = hexToHsl(store.accent);
    // Read while our own rules are gone, so this gives the colors of the theme itself.
    const themeStyle = getComputedStyle(root);
    const variables: Record<string, string | undefined> = {
      ...getAccentVariables(store.accent, root.classList.contains('dark')),
      ...Object.fromEntries(SURFACE_VARIABLES.map(name => [
        name, tintSurface(themeStyle.getPropertyValue(name), accentHue, tint, brightness),
      ])),
      '--radius': `${radius}px`,
      '--backdrop-filter-blur': `${blur}px`,
      '--omega-glow': String(glow / 100),
    };
    const rules = Object.entries(variables)
      .filter(([, value]) => value)
      // Extension themes write their colors on the element itself, which only this beats.
      .map(([name, value]) => `${name}: ${value} !important;`);
    styleSheet.replaceSync(`:root { ${rules.join(' ')} }`);
  }

  /** For motion.css. Nothing moves while the app's animations are off, not even under the mouse. */
  function applyMotionStyle() {
    const isMoving = store.isLoaded && store.settings.enabled && motion.value.layout > 0;
    const { hoverEffect } = store.shownLook;
    root.toggleAttribute('data-omega-motion', isMoving);

    if (isMoving && hoverEffect !== 'none') {
      root.dataset.omegaHover = hoverEffect;
    }
    else {
      delete root.dataset.omegaHover;
    }
  }

  // Only when it changes, so moving a slider doesn't start the movements of open menus again.
  const motionCss = computed(() => getMotionCss(store.shownLook));
  watch(motionCss, css => motionStyleSheet.replaceSync(css), { immediate: true });

  watch(
    [() => store.isLoaded, () => store.settings.enabled, () => store.shownLook, motion],
    applyMotionStyle,
    { immediate: true },
  );

  watch(
    [() => store.isLoaded, () => store.settings.enabled, () => store.shownLook, () => store.accent],
    applyLook,
    {
      immediate: true,
      flush: 'sync',
    },
  );
  // The theme itself changed. Extension themes set their colors just after the setting changes.
  watch(() => userSettingsStore.userSettings.theme, () => nextTick(applyLook));
  useMutationObserver(root, applyLook, { attributeFilter: ['class'] });

  const wantedFolderLook = computed(() => {
    const path = route.name === 'navigator' ? workspacesStore.currentTab?.path : undefined;
    const folder = path && store.settings.enabled ? findFolderLook(store.settings.folderLooks, path) : undefined;

    return store.allLooks.find(({ id }) => id === folder?.lookId) ?? null;
  });

  watch(wantedFolderLook, (look) => {
    async function show() {
      store.folderLook = look;
      liveBackgroundStore.override = look?.background ?? null;
      await nextTick();
    }

    if (motion.value.layout === 0) {
      void show();
      return;
    }

    // Fades the whole window from one look to the other. main.css turns the browser's own fade off.
    document.startViewTransition(show).ready
      .then(() => root.animate({ opacity: [0, 1] }, {
        duration: motion.value.layout * LOOK_FADE_FACTOR,
        easing: 'ease-in-out',
        pseudoElement: '::view-transition-new(root)',
      }))
      // Another transition started before this one was ready. The new look is shown anyway.
      .catch(() => undefined);
  });
}
