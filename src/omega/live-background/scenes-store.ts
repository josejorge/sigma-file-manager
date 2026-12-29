// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: scenes-store.ts
// Description: Store of the backgrounds that take turns, and which one of them is on.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { ref } from 'vue';
import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';
import {
  DAY_PARTS, getDayPart, getNextIndex, parseScenes, pickScene,
} from './scenes';
import type { BackgroundScene, DayPart } from './scenes';
import { useLiveBackgroundStore } from './store';

const MS_PER_MINUTE = 60_000;

export const useScenesStore = defineStore('omegaBackgroundScenes', () => {
  const section = useSettingsSection('backgroundScenes', parseScenes);
  const liveBackgroundStore = useLiveBackgroundStore();
  const playlistIndex = ref(0);
  const dayPart = ref<DayPart>(DAY_PARTS[0]);
  let shownAt = 0;

  function show(scene: BackgroundScene | undefined) {
    liveBackgroundStore.showScene(scene ? pickScene(scene) : null);
  }

  function showFromPlaylist(index: number) {
    playlistIndex.value = index;
    shownAt = Date.now();
    show(section.settings.value.playlist[index]);
  }

  function showNext() {
    const { playlist, shuffle } = section.settings.value;
    showFromPlaylist(getNextIndex(playlistIndex.value, playlist.length, shuffle, Math.random()));
  }

  function showDayPart(now: Date) {
    dayPart.value = getDayPart(now.getHours(), section.settings.value.dayStarts);
    show(section.settings.value.dayScenes[dayPart.value]);
  }

  /** Shows a part of the day before its time, until the next one starts. */
  function previewDayPart(part: DayPart) {
    show(section.settings.value.dayScenes[part]);
  }

  /** The schedule was just turned on or off, or loaded. */
  function start(now: Date) {
    const { schedule, playlist, minutes } = section.settings.value;

    if (schedule === 'playlist') {
      // Depends on the clock, so short visits don't always see the first one.
      const turn = Math.floor(now.getTime() / (minutes * MS_PER_MINUTE));
      showFromPlaylist(playlist.length > 0 ? turn % playlist.length : 0);
    }
    else if (schedule === 'dayTime') {
      showDayPart(now);
    }
    else {
      show(undefined);
    }
  }

  /** Call every few seconds. */
  function check(now: Date) {
    const { schedule, playlist, minutes, dayStarts } = section.settings.value;

    if (schedule === 'playlist' && playlist.length > 1 && now.getTime() - shownAt >= minutes * MS_PER_MINUTE) {
      showNext();
    }
    else if (schedule === 'dayTime' && getDayPart(now.getHours(), dayStarts) !== dayPart.value) {
      showDayPart(now);
    }
  }

  function addToPlaylist() {
    const playlist = [...section.settings.value.playlist, pickScene(liveBackgroundStore.current)];
    section.update({ playlist });
    showFromPlaylist(playlist.length - 1);
  }

  function removeFromPlaylist(index: number) {
    const playlist = section.settings.value.playlist.filter((_scene, other) => other !== index);
    section.update({ playlist });

    if (index === playlistIndex.value) {
      showFromPlaylist(index % Math.max(1, playlist.length));
    }
    else if (index < playlistIndex.value) {
      playlistIndex.value -= 1;
    }
  }

  function setDayScene(part: DayPart) {
    section.update({
      dayScenes: {
        ...section.settings.value.dayScenes,
        [part]: pickScene(liveBackgroundStore.current),
      },
    });
    showDayPart(new Date());
  }

  function setDayStart(part: DayPart, hour: number) {
    section.update({
      dayStarts: {
        ...section.settings.value.dayStarts,
        [part]: hour,
      },
    });
    check(new Date());
  }

  return {
    ...section,
    playlistIndex,
    dayPart,
    showFromPlaylist,
    showNext,
    previewDayPart,
    start,
    check,
    addToPlaylist,
    removeFromPlaylist,
    setDayScene,
    setDayStart,
  };
});
