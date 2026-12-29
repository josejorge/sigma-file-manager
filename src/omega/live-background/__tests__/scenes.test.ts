// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: scenes.test.ts
// Description: Checks the playlist, the parts of the day and what happens when the user changes the background meanwhile.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { createPinia, setActivePinia } from 'pinia';
import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';
import { liveBackgroundMessages } from '../messages';
import {
  createDefaultScenes, DAY_PARTS, getDayPart, getNextIndex, mixColors, parseScenes, SCHEDULES,
} from '../scenes';
import { useScenesStore } from '../scenes-store';
import { useLiveBackgroundStore } from '../store';

vi.mock('@/stores/storage/user-paths', () => ({ useUserPathsStore: () => ({ customPaths: {} }) }));

describe('scene settings', () => {
  it('uses the defaults for anything that is missing or wrong', () => {
    expect(parseScenes(undefined)).toEqual(createDefaultScenes());
    expect(parseScenes({
      schedule: 'never',
      minutes: 'soon',
      dayStarts: {
        morning: 30,
        day: 9.5,
      },
      dayScenes: 4,
    })).toEqual(createDefaultScenes());
  });

  it('keeps an empty playlist, and repairs what is in one', () => {
    expect(parseScenes({ playlist: [] }).playlist).toEqual([]);
    expect(parseScenes({
      playlist: [{
        effect: 'silk',
        speed: 9000,
        enabled: false,
      }],
    }).playlist).toEqual([{
      ...createDefaultScenes().playlist[0],
      effect: 'silk',
      speed: 300,
    }]);
  });

  it('has a name for every schedule and part of the day', () => {
    expect(Object.keys(liveBackgroundMessages.schedules)).toEqual([...SCHEDULES]);
    expect(Object.keys(liveBackgroundMessages.dayParts)).toEqual([...DAY_PARTS]);
  });
});

it.each([[0, 'night'], [5, 'night'], [6, 'morning'], [17, 'day'], [18, 'evening'], [23, 'night']])(
  'knows the part of the day at %i',
  (hour, part) => expect(getDayPart(hour, createDefaultScenes().dayStarts)).toBe(part),
);

it('never repeats a background when shuffling', () => {
  expect([0, 0.5, 0.99].map(random => getNextIndex(1, 4, true, random))).toEqual([2, 3, 0]);
  expect(getNextIndex(3, 4, false, 0.5)).toBe(0);
  expect(getNextIndex(0, 1, true, 0.5)).toBe(0);
});

it('mixes colors', () => {
  expect(mixColors(['#000000', '#ff0000', '#0a0b0c'], ['#ffffff', '#0000ff', '#0a0b0c'], 0.5))
    .toEqual(['#808080', '#800080', '#0a0b0c']);
});

describe('scenes store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setActivePinia(createPinia());
  });

  it('goes to the next one when the time is over', () => {
    const scenes = useScenesStore();
    const background = useLiveBackgroundStore();
    scenes.update({
      schedule: 'playlist',
      minutes: 2,
    });
    vi.setSystemTime(0);
    scenes.start(new Date());
    expect(background.shown.effect).toBe('aurora');

    vi.setSystemTime(119_000);
    scenes.check(new Date());
    expect(scenes.playlistIndex).toBe(0);

    vi.setSystemTime(120_000);
    scenes.check(new Date());
    expect(background.shown.effect).toBe('silk');
    // The user's own background is not touched.
    expect(background.settings.effect).toBe('aurora');
  });

  it('starts changes from what is on screen', () => {
    const scenes = useScenesStore();
    const background = useLiveBackgroundStore();
    scenes.showFromPlaylist(2);
    background.update({ speed: 40 });

    expect(background.shown).toMatchObject({
      effect: 'nebula',
      speed: 40,
    });
    scenes.addToPlaylist();
    expect(scenes.settings.playlist.at(-1)).toMatchObject({
      effect: 'nebula',
      speed: 40,
    });
  });

  it('keeps the scene when something else changes', () => {
    const background = useLiveBackgroundStore();
    useScenesStore().showFromPlaylist(1);
    background.update({ panelOpacity: 20 });

    expect(background.shown.effect).toBe('silk');
    expect(background.settings.effect).toBe('aurora');
  });

  it('stays on the same one when an earlier one is removed', () => {
    const scenes = useScenesStore();
    const background = useLiveBackgroundStore();
    scenes.showFromPlaylist(2);
    scenes.removeFromPlaylist(0);
    expect(scenes.playlistIndex).toBe(1);

    scenes.removeFromPlaylist(1);
    expect(background.shown.effect).toBe('waves');
    scenes.removeFromPlaylist(1);
    scenes.removeFromPlaylist(0);
    expect(background.shown.effect).toBe('aurora');
  });
});
