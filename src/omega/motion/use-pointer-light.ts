// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: use-pointer-light.ts
// Description: Tells the item under the mouse where the mouse is, for the spotlight and tilt effects.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { useEventListener } from '@vueuse/core';
import { useThemeStudioStore } from '@/omega/theme-studio/store';
import type { HoverEffect } from './styles';

/** The same items as in motion.css. */
const HOVER_ITEMS = [
  '.file-browser-list-view__entry',
  '.file-browser-grid-card',
  '.miller-column__row',
  '.drive-card',
  '.user-directory-card',
].join(',');
const EFFECTS_WITH_POSITION: HoverEffect[] = ['spotlight', 'tilt'];

/** Call once, in the main window. */
export function usePointerLight() {
  const store = useThemeStudioStore();
  let frame = 0;

  useEventListener(window, 'pointermove', (event) => {
    if (frame || !store.settings.enabled || !EFFECTS_WITH_POSITION.includes(store.shownLook.hoverEffect)) {
      return;
    }

    // Mice can send many more events than the screen shows frames.
    frame = requestAnimationFrame(() => {
      frame = 0;
      const item = event.target instanceof Element ? event.target.closest<HTMLElement>(HOVER_ITEMS) : null;

      if (item) {
        const { left, top, width, height } = item.getBoundingClientRect();
        item.style.setProperty('--omega-x', ((event.clientX - left) / width).toFixed(3));
        item.style.setProperty('--omega-y', ((event.clientY - top) / height).toFixed(3));
      }
    });
  }, { passive: true });
}
