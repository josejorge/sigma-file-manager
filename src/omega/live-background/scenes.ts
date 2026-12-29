// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: scenes.ts
// Description: Backgrounds that take turns: a playlist, or one for each part of the day.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { LIVE_BACKGROUND_PRESETS, parseLiveBackground } from './settings';
import type { LiveBackgroundColors, LiveBackgroundSettings } from './settings';

/** What makes one background different from another. The rest stays the same for all of them. */
export const SCENE_KEYS = [
  'effect', 'colors', 'speed', 'intensity', 'mediaId', 'mediaIndex',
] as const satisfies ReadonlyArray<keyof LiveBackgroundSettings>;
export type BackgroundScene = Pick<LiveBackgroundSettings, (typeof SCENE_KEYS)[number]>;

export const SCHEDULES = ['off', 'playlist', 'dayTime'] as const;
export type Schedule = (typeof SCHEDULES)[number];

export const DAY_PARTS = ['morning', 'day', 'evening', 'night'] as const;
export type DayPart = (typeof DAY_PARTS)[number];

export const PLAYLIST_MINUTES = {
  min: 1,
  max: 120,
  step: 1,
};
const LAST_HOUR = 23;

export type SceneSettings = {
  schedule: Schedule;
  playlist: BackgroundScene[];
  /** How long each background of the playlist stays. */
  minutes: number;
  shuffle: boolean;
  dayScenes: Record<DayPart, BackgroundScene>;
  /** The hour at which each part of the day starts, from 0 to 23. */
  dayStarts: Record<DayPart, number>;
};

export function pickScene(settings: BackgroundScene): BackgroundScene {
  const { effect, colors, speed, intensity, mediaId, mediaIndex } = settings;

  return {
    effect,
    colors: [...colors],
    speed,
    intensity,
    mediaId,
    mediaIndex,
  };
}

function createScene(effect: BackgroundScene['effect'], preset: string, speed = 100): BackgroundScene {
  return pickScene({
    ...parseLiveBackground(undefined),
    effect,
    colors: LIVE_BACKGROUND_PRESETS.find(({ id }) => id === preset)!.colors,
    speed,
  });
}

export function createDefaultScenes(): SceneSettings {
  return {
    schedule: 'off',
    playlist: [
      createScene('aurora', 'borealis'),
      createScene('silk', 'omega'),
      createScene('nebula', 'ocean'),
      createScene('waves', 'candy'),
    ],
    minutes: 15,
    shuffle: false,
    dayScenes: {
      morning: createScene('silk', 'sunset', 60),
      day: createScene('waves', 'ocean'),
      evening: createScene('nebula', 'ember'),
      night: createScene('aurora', 'borealis', 60),
    },
    dayStarts: {
      morning: 6,
      day: 10,
      evening: 18,
      night: 22,
    },
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {};
}

/** Builds valid settings from whatever was saved. Anything missing or wrong gets its default. */
export function parseScenes(saved: unknown): SceneSettings {
  const settings = createDefaultScenes();
  const { schedule, playlist, minutes, shuffle, dayScenes, dayStarts } = asRecord(saved);

  if (SCHEDULES.includes(schedule as Schedule)) {
    settings.schedule = schedule as Schedule;
  }

  if (Array.isArray(playlist)) {
    settings.playlist = playlist.map(scene => pickScene(parseLiveBackground(scene)));
  }

  if (typeof minutes === 'number' && Number.isFinite(minutes)) {
    settings.minutes = Math.min(PLAYLIST_MINUTES.max, Math.max(PLAYLIST_MINUTES.min, minutes));
  }

  settings.shuffle = shuffle === true;

  for (const part of DAY_PARTS) {
    const scene = asRecord(dayScenes)[part];
    const start = asRecord(dayStarts)[part];

    if (scene) {
      settings.dayScenes[part] = pickScene(parseLiveBackground(scene));
    }

    if (Number.isInteger(start) && (start as number) >= 0 && (start as number) <= LAST_HOUR) {
      settings.dayStarts[part] = start as number;
    }
  }

  return settings;
}

/** The part that started last. Before the first start of the day, that is the last one of yesterday. */
export function getDayPart(hour: number, starts: Record<DayPart, number>): DayPart {
  const latestFirst = [...DAY_PARTS].sort((left, right) => starts[right] - starts[left]);

  return latestFirst.find(part => starts[part] <= hour) ?? latestFirst[0];
}

/** `random` is from 0 to 1. Shuffling never shows the same one twice in a row. */
export function getNextIndex(index: number, count: number, shuffle: boolean, random: number): number {
  if (count < 2) {
    return 0;
  }

  const steps = shuffle ? 1 + Math.floor(random * (count - 1)) : 1;

  return (index + steps) % count;
}

function mixColor(from: string, to: string, amount: number): string {
  const start = Number.parseInt(from.slice(1), 16);
  const end = Number.parseInt(to.slice(1), 16);
  const mixed = [16, 8, 0].reduce((result, shift) => {
    const first = (start >> shift) & 255;
    const second = (end >> shift) & 255;

    return result + (Math.round(first + (second - first) * amount) << shift);
  }, 0);

  return `#${mixed.toString(16).padStart(6, '0')}`;
}

export function mixColors(from: LiveBackgroundColors, to: LiveBackgroundColors, amount: number) {
  return from.map((color, index) => mixColor(color, to[index], amount)) as LiveBackgroundColors;
}
