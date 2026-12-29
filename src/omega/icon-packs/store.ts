// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: When the animated icons move, saved with Omega's settings.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { watchEffect } from 'vue';
import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';

export const PLAY_MODES = ['hover', 'always', 'off'] as const;
export type PlayMode = (typeof PLAY_MODES)[number];

export function parseIconPackSettings(saved: unknown): { play: PlayMode } {
  const play = (saved as { play?: unknown } | null | undefined)?.play;

  return { play: PLAY_MODES.find(mode => mode === play) ?? 'hover' };
}

export const useIconPacksStore = defineStore('omegaIconPacks', () => useSettingsSection('iconPacks', parseIconPackSettings));

/** Tells icon-packs.css when to play. Call once per window. */
export function useIconPlayMode() {
  const store = useIconPacksStore();

  watchEffect(() => {
    document.documentElement.dataset.omegaIcons = store.settings.play;
  });
}
