// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: settings.ts
// Description: Looks of the Theme studio: what they hold, the built-in ones, and checks for saved values.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.3.0

import { LIVE_BACKGROUND_PRESETS, parseLiveBackground } from '@/omega/live-background/settings';
import type { LiveBackgroundColors, LiveBackgroundSettings } from '@/omega/live-background/settings';
import { MOTION_PACKS } from '@/omega/motion/motion-packs';
import { FILE_ENTRANCES, FOLDER_TRANSITIONS, HOVER_EFFECTS } from '@/omega/motion/styles';
import type { FileEntrance, FolderTransition, HoverEffect } from '@/omega/motion/styles';
import { isUnderAnyPath } from '@/omega/sidebar-groups/groups';

export type ThemeLook = {
  /** `background` follows the colors of the live background, also of pictures and videos. */
  accentSource: 'background' | 'custom';
  accent: string;
  /** How much of the accent the panels take on, in percent. */
  tint: number;
  /** Makes panels lighter or darker, in percent points. */
  brightness: number;
  /** Pixels. */
  radius: number;
  blur: number;
  /** Percentages. */
  glow: number;
  animationSpeed: number;
  /** The motion pack for everything. The next ones can choose something else for a part of it. */
  motionStyle: string;
  folderTransition: FolderTransition;
  fileEntrance: FileEntrance;
  /** The name of a pack, or `pack` for the one above. */
  panesMotion: string;
  windowsMotion: string;
  filesMotion: string;
  hoverEffect: HoverEffect;
};

/** Packs of the user are added after this file was loaded, so the lists are made when they are read. */
function getPartPacks() {
  return ['pack', ...MOTION_PACKS];
}

/** The parts of a look that are picked from a list, in the order the studio shows them. */
export const LOOK_CHOICES = {
  motionStyle: MOTION_PACKS,
  folderTransition: FOLDER_TRANSITIONS,
  fileEntrance: FILE_ENTRANCES,
  get panesMotion() {
    return getPartPacks();
  },
  get windowsMotion() {
    return getPartPacks();
  },
  get filesMotion() {
    return getPartPacks();
  },
  hoverEffect: HOVER_EFFECTS,
} as const;
export type LookChoice = keyof typeof LOOK_CHOICES;

export const LOOK_LIMITS = {
  tint: {
    min: 0,
    max: 100,
    step: 1,
  },
  brightness: {
    min: -12,
    max: 12,
    step: 1,
  },
  radius: {
    min: 0,
    max: 20,
    step: 1,
  },
  blur: {
    min: 0,
    max: 60,
    step: 1,
  },
  glow: {
    min: 0,
    max: 100,
    step: 1,
  },
  animationSpeed: {
    min: 25,
    max: 300,
    step: 5,
  },
} as const;
export type LookNumber = keyof typeof LOOK_LIMITS;

/** The parts of the live background that belong to a look. The rest is about the computer. */
const LOOK_BACKGROUND_KEYS = [
  'enabled', 'effect', 'colors', 'speed', 'intensity', 'panelOpacity', 'softness', 'mediaId', 'mediaIndex',
] as const satisfies ReadonlyArray<keyof LiveBackgroundSettings>;
export type LookBackground = Pick<LiveBackgroundSettings, (typeof LOOK_BACKGROUND_KEYS)[number]>;

export type SavedLook = {
  id: string;
  /** Empty for the built-in looks, whose names are translated. */
  name: string;
  look: ThemeLook;
  background: LookBackground;
};

export type FolderLook = {
  path: string;
  lookId: string;
};

export type ThemeStudioSettings = {
  enabled: boolean;
  look: ThemeLook;
  savedLooks: SavedLook[];
  /** Looks that a folder and everything in it uses. */
  folderLooks: FolderLook[];
};

export function createDefaultLook(): ThemeLook {
  return {
    accentSource: 'background',
    accent: '#3b82f6',
    tint: 25,
    brightness: 0,
    radius: 8,
    blur: 32,
    glow: 45,
    animationSpeed: 100,
    folderTransition: 'zoom',
    motionStyle: 'snappy',
    fileEntrance: 'cascade',
    panesMotion: 'pack',
    windowsMotion: 'pack',
    filesMotion: 'pack',
    hoverEffect: 'spotlight',
  };
}

export function pickLookBackground(settings: LiveBackgroundSettings): LookBackground {
  return Object.fromEntries(LOOK_BACKGROUND_KEYS.map(key => [key, settings[key]])) as LookBackground;
}

function createBuiltinLook(
  id: string,
  colors: LiveBackgroundColors,
  background: Partial<LookBackground>,
  look: Partial<ThemeLook>,
): SavedLook {
  return {
    id,
    name: '',
    look: {
      ...createDefaultLook(),
      ...look,
    },
    background: {
      ...pickLookBackground(parseLiveBackground(undefined)),
      ...background,
      colors,
    },
  };
}

function presetColors(id: string): LiveBackgroundColors {
  return LIVE_BACKGROUND_PRESETS.find(preset => preset.id === id)!.colors;
}

export const BUILTIN_LOOKS: SavedLook[] = [
  createBuiltinLook('omega', presetColors('omega'), { effect: 'silk' }, {
    tint: 35,
    glow: 60,
  }),
  createBuiltinLook('borealis', presetColors('borealis'), { effect: 'aurora' }, {
    folderTransition: 'slide',
    fileEntrance: 'slide',
  }),
  createBuiltinLook('synthwave', ['#ff2e97', '#8b5cf6', '#00e5ff'], { effect: 'waves' }, {
    tint: 55,
    radius: 4,
    glow: 100,
    folderTransition: 'flip',
    motionStyle: 'bouncy',
    fileEntrance: 'unfold',
    hoverEffect: 'tilt',
  }),
  createBuiltinLook('deepSea', presetColors('ocean'), {
    effect: 'nebula',
    speed: 60,
  }, {
    tint: 60,
    brightness: -3,
    radius: 14,
    animationSpeed: 70,
    folderTransition: 'dream',
    motionStyle: 'calm',
  }),
  createBuiltinLook('terminal', presetColors('terminal'), { effect: 'matrix' }, {
    tint: 20,
    brightness: -7,
    radius: 0,
    blur: 12,
    glow: 70,
    animationSpeed: 160,
    folderTransition: 'fade',
    fileEntrance: 'slide',
  }),
  createBuiltinLook('ember', presetColors('ember'), { effect: 'silk' }, {
    tint: 40,
    glow: 75,
    motionStyle: 'bouncy',
    fileEntrance: 'pop',
    hoverEffect: 'lift',
  }),
  createBuiltinLook('arctic', ['#7cc4ff', '#bfe9ff', '#e6f7ff'], {
    effect: 'particles',
    panelOpacity: 60,
  }, {
    tint: 30,
    brightness: 3,
    radius: 16,
    glow: 25,
    motionStyle: 'calm',
    hoverEffect: 'shine',
  }),
  createBuiltinLook('mono', ['#9aa3b2', '#d5dae3', '#5b6270'], {
    effect: 'particles',
    speed: 50,
  }, {
    tint: 0,
    glow: 10,
    folderTransition: 'fade',
    motionStyle: 'calm',
    fileEntrance: 'none',
    hoverEffect: 'none',
  }),
];

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {};
}

function parseLook(saved: unknown): ThemeLook {
  const look = createDefaultLook();
  const values = asRecord(saved);

  if (values.accentSource === 'custom') {
    look.accentSource = 'custom';
  }

  if (typeof values.accent === 'string' && /^#[0-9a-f]{6}$/i.test(values.accent)) {
    look.accent = values.accent;
  }

  for (const [key, choices] of Object.entries(LOOK_CHOICES)) {
    if ((choices as readonly unknown[]).includes(values[key])) {
      Object.assign(look, { [key]: values[key] });
    }
  }

  for (const key of Object.keys(LOOK_LIMITS) as LookNumber[]) {
    const value = values[key];

    if (typeof value === 'number' && Number.isFinite(value)) {
      look[key] = Math.min(LOOK_LIMITS[key].max, Math.max(LOOK_LIMITS[key].min, value));
    }
  }

  return look;
}

/** Builds valid settings from whatever was saved. Anything missing or wrong gets its default. */
export function parseThemeStudio(saved: unknown): ThemeStudioSettings {
  const values = asRecord(saved);
  const savedLooks = Array.isArray(values.savedLooks) ? values.savedLooks.map(asRecord) : [];
  const folderLooks = Array.isArray(values.folderLooks) ? values.folderLooks.map(asRecord) : [];

  return {
    enabled: values.enabled !== false,
    look: parseLook(values.look),
    savedLooks: savedLooks.flatMap(({ id, name, look, background }) => (
      typeof id === 'string' && typeof name === 'string'
        ? [{
            id,
            name,
            look: parseLook(look),
            background: pickLookBackground(parseLiveBackground(background)),
          }]
        : []
    )),
    folderLooks: folderLooks.flatMap(({ path, lookId }) => (
      typeof path === 'string' && typeof lookId === 'string'
        ? [{
            path,
            lookId,
          }]
        : []
    )),
  };
}

/** The entry for this folder or the closest folder above it that has one. */
export function findFolderLook(folderLooks: FolderLook[], path: string): FolderLook | undefined {
  return folderLooks
    .filter(folderLook => isUnderAnyPath(path, [folderLook.path]))
    .sort((left, right) => right.path.length - left.path.length)[0];
}
