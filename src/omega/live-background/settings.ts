// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: settings.ts
// Description: Settings of the live background: defaults, color presets and checks for saved values.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.2.0

import { SHADER_EFFECTS } from './effects';

/** `media` plays the user's own image, GIF, WebP or video instead of a shader. */
export const LIVE_BACKGROUND_EFFECTS = [...SHADER_EFFECTS, 'media'] as const;
export type LiveBackgroundEffect = (typeof LIVE_BACKGROUND_EFFECTS)[number];

export type LiveBackgroundColors = [string, string, string];

export type LiveBackgroundSettings = {
  enabled: boolean;
  effect: LiveBackgroundEffect;
  colors: LiveBackgroundColors;
  /** The numbers below are percentages, except softness (pixels) and maxFps. */
  speed: number;
  intensity: number;
  panelOpacity: number;
  softness: number;
  quality: number;
  maxFps: number;
  reactToMouse: boolean;
  reactToNavigation: boolean;
  reactToFiles: boolean;
  /** Saving power is always opt-in. */
  pauseWhenIdle: boolean;
  /** Draws the home page banner live instead of showing a picture. */
  liveBanner: boolean;
  mediaId: string;
  mediaIndex: number;
};

export const LIVE_BACKGROUND_LIMITS = {
  speed: {
    min: 0,
    max: 300,
    step: 5,
  },
  intensity: {
    min: 10,
    max: 150,
    step: 5,
  },
  panelOpacity: {
    min: 0,
    max: 100,
    step: 1,
  },
  softness: {
    min: 0,
    max: 60,
    step: 1,
  },
  quality: {
    min: 25,
    max: 100,
    step: 5,
  },
  maxFps: {
    min: 15,
    max: 144,
    step: 1,
  },
} as const;
export type LiveBackgroundNumber = keyof typeof LIVE_BACKGROUND_LIMITS;

export const LIVE_BACKGROUND_PRESETS: Array<{
  id: string;
  colors: LiveBackgroundColors;
}> = [
  {
    id: 'borealis',
    colors: ['#19f5a5', '#1fa2ff', '#a855f7'],
  },
  {
    id: 'omega',
    colors: ['#3b82f6', '#8b5cf6', '#ec4899'],
  },
  {
    id: 'sunset',
    colors: ['#ff5f6d', '#ff9a3c', '#ffd86b'],
  },
  {
    id: 'ocean',
    colors: ['#0ea5e9', '#14b8a6', '#6ee7f9'],
  },
  {
    id: 'terminal',
    colors: ['#00ff66', '#00c853', '#b2ff59'],
  },
  {
    id: 'candy',
    colors: ['#ff4ecd', '#ffb86b', '#7cf5ff'],
  },
  {
    id: 'ember',
    colors: ['#ff3d00', '#ff9100', '#7f0000'],
  },
];

export function createDefaultLiveBackground(): LiveBackgroundSettings {
  return {
    enabled: true,
    effect: 'aurora',
    colors: [...LIVE_BACKGROUND_PRESETS[0].colors],
    speed: 100,
    intensity: 90,
    panelOpacity: 45,
    softness: 0,
    quality: 60,
    maxFps: 60,
    reactToMouse: true,
    reactToNavigation: true,
    reactToFiles: true,
    pauseWhenIdle: false,
    liveBanner: true,
    mediaId: 'Starry Sky by Andreas.mp4',
    mediaIndex: 0,
  };
}

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

/** Builds valid settings from whatever was saved. Anything missing or wrong gets its default. */
export function parseLiveBackground(saved: unknown): LiveBackgroundSettings {
  const settings = createDefaultLiveBackground();

  if (typeof saved !== 'object' || saved === null) {
    return settings;
  }

  const values = saved as Partial<Record<keyof LiveBackgroundSettings, unknown>>;

  for (const key of ['enabled', 'reactToMouse', 'reactToNavigation', 'reactToFiles', 'pauseWhenIdle', 'liveBanner'] as const) {
    if (typeof values[key] === 'boolean') {
      settings[key] = values[key];
    }
  }

  for (const key of Object.keys(LIVE_BACKGROUND_LIMITS) as LiveBackgroundNumber[]) {
    const value = values[key];

    if (typeof value === 'number' && Number.isFinite(value)) {
      const { min, max } = LIVE_BACKGROUND_LIMITS[key];
      settings[key] = Math.min(max, Math.max(min, value));
    }
  }

  if (LIVE_BACKGROUND_EFFECTS.includes(values.effect as LiveBackgroundEffect)) {
    settings.effect = values.effect as LiveBackgroundEffect;
  }

  if (Array.isArray(values.colors) && values.colors.length === 3 && values.colors.every(isHexColor)) {
    settings.colors = [...values.colors] as LiveBackgroundColors;
  }

  if (typeof values.mediaId === 'string') {
    settings.mediaId = values.mediaId;
  }

  if (typeof values.mediaIndex === 'number') {
    settings.mediaIndex = values.mediaIndex;
  }

  return settings;
}

/** `#ff8000` to the 0 to 1 numbers that shaders use. */
export function hexToRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}
