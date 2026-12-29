<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: scene-settings.vue
Description: Backgrounds that take turns: the playlist and the parts of the day.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { PlusIcon, SkipForwardIcon, XIcon } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import EffectCard from './effect-card.vue';
import { DAY_PARTS, PLAYLIST_MINUTES, SCHEDULES } from './scenes';
import type { BackgroundScene, DayPart } from './scenes';
import { useScenesStore } from './scenes-store';

const HOURS = Array.from({ length: 24 }, (_item, hour) => hour);

const { t, locale } = useI18n();
const store = useScenesStore();
/** 18:00 or 6 PM, as usual in the language of the app. */
const hourFormat = computed(() => new Intl.DateTimeFormat(locale.value, {
  hour: 'numeric',
  minute: '2-digit',
}));

function getHourName(hour: number) {
  return hourFormat.value.format(new Date(2000, 0, 1, hour));
}

/** Own pictures and videos show their name. */
function getSceneName({ effect, mediaId }: BackgroundScene) {
  return effect === 'media'
    ? mediaId.replace(/^\w+:/, '')
    : t(`omega.liveBackground.effects.${effect}`);
}

function setStart(part: DayPart, event: Event) {
  store.setDayStart(part, Number((event.target as HTMLSelectElement).value));
}
</script>

<template>
  <section class="scene-settings">
    <div class="scene-settings__row">
      <span>{{ t('omega.liveBackground.schedule') }}</span>
      <div
        class="scene-settings__schedules"
        role="radiogroup"
        :aria-label="t('omega.liveBackground.schedule')"
      >
        <button
          v-for="schedule in SCHEDULES"
          :key="schedule"
          type="button"
          role="radio"
          :aria-checked="store.settings.schedule === schedule"
          @click="store.update({ schedule })"
        >
          {{ t(`omega.liveBackground.schedules.${schedule}`) }}
        </button>
      </div>
    </div>

    <small v-if="store.settings.schedule !== 'off'">{{ t('omega.liveBackground.scheduleHint') }}</small>

    <template v-if="store.settings.schedule === 'playlist'">
      <div class="scene-settings__cards">
        <div
          v-for="(scene, index) in store.settings.playlist"
          :key="index"
          class="scene-settings__slot"
        >
          <EffectCard
            :effect="scene.effect"
            :colors="scene.colors"
            :label="getSceneName(scene)"
            :is-chosen="store.playlistIndex === index"
            @click="store.showFromPlaylist(index)"
          />
          <button
            type="button"
            class="scene-settings__remove"
            :aria-label="t('omega.liveBackground.removeScene')"
            :title="t('omega.liveBackground.removeScene')"
            @click="store.removeFromPlaylist(index)"
          >
            <XIcon :size="12" />
          </button>
        </div>
        <button
          type="button"
          class="scene-settings__add"
          @click="store.addToPlaylist"
        >
          <PlusIcon :size="18" />
          {{ t('omega.liveBackground.addScene') }}
        </button>
      </div>
      <div class="scene-settings__row">
        <span>{{ t('omega.liveBackground.playlistMinutes', { n: store.settings.minutes }) }}</span>
        <Slider
          class="scene-settings__slider"
          :model-value="[store.settings.minutes]"
          :min="PLAYLIST_MINUTES.min"
          :max="PLAYLIST_MINUTES.max"
          :step="PLAYLIST_MINUTES.step"
          @update:model-value="$event && store.update({ minutes: $event[0] })"
        />
      </div>
      <div class="scene-settings__row">
        <span>{{ t('omega.liveBackground.shuffle') }}</span>
        <div class="scene-settings__actions">
          <Button
            variant="outline"
            size="sm"
            :disabled="store.settings.playlist.length < 2"
            @click="store.showNext"
          >
            <SkipForwardIcon :size="16" />
            {{ t('omega.liveBackground.showNext') }}
          </Button>
          <Switch
            :model-value="store.settings.shuffle"
            :aria-label="t('omega.liveBackground.shuffle')"
            @update:model-value="store.update({ shuffle: $event })"
          />
        </div>
      </div>
    </template>

    <div
      v-else-if="store.settings.schedule === 'dayTime'"
      class="scene-settings__cards"
    >
      <div
        v-for="part in DAY_PARTS"
        :key="part"
        class="scene-settings__part"
      >
        <div class="scene-settings__row">
          <strong>{{ t(`omega.liveBackground.dayParts.${part}`) }}</strong>
          <select
            :value="store.settings.dayStarts[part]"
            :aria-label="t('omega.liveBackground.dayStart', { part: t(`omega.liveBackground.dayParts.${part}`) })"
            @change="setStart(part, $event)"
          >
            <option
              v-for="hour in HOURS"
              :key="hour"
              :value="hour"
            >
              {{ getHourName(hour) }}
            </option>
          </select>
        </div>
        <EffectCard
          :effect="store.settings.dayScenes[part].effect"
          :colors="store.settings.dayScenes[part].colors"
          :label="getSceneName(store.settings.dayScenes[part])"
          :is-chosen="store.dayPart === part"
          @click="store.previewDayPart(part)"
        />
        <Button
          variant="outline"
          size="sm"
          @click="store.setDayScene(part)"
        >
          {{ t('omega.liveBackground.saveScene') }}
        </Button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.scene-settings {
  display: flex;
  flex-direction: column;
  padding-top: 1rem;
  border-top: 1px solid hsl(var(--border));
  gap: 1rem;
}

.scene-settings small {
  color: hsl(var(--muted-foreground));
}

.scene-settings__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}

.scene-settings__schedules,
.scene-settings__actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.scene-settings__schedules {
  gap: 0.375rem;
}

.scene-settings__schedules button {
  border: 1px solid hsl(var(--border));
  border-radius: 999px;
  cursor: pointer;
  padding-block: 4px;
  padding-inline: 11px;
  transition: background-color var(--motion-quick) var(--motion-ease);
}

.scene-settings__schedules button:hover {
  background-color: hsl(var(--foreground) / 8%);
}

.scene-settings__schedules button[aria-checked="true"] {
  border-color: hsl(var(--primary));
  background-color: hsl(var(--primary) / 22%);
}

.scene-settings__slider {
  width: 200px;
}

.scene-settings__cards {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
}

.scene-settings__slot {
  position: relative;
}

.scene-settings__part {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.5rem;
}

.scene-settings__part .scene-settings__row {
  flex-wrap: nowrap;
  gap: 0.25rem;
}

.scene-settings__part select {
  min-width: 0;
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius-sm);
  background-color: hsl(var(--background-2));
  color: hsl(var(--foreground));
  font-size: 0.75rem;
}

.scene-settings__add {
  display: flex;
  height: 84px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px dashed hsl(var(--foreground) / 30%);
  border-radius: var(--radius);
  cursor: pointer;
  gap: 0.375rem;
}

.scene-settings__add:hover {
  border-color: hsl(var(--primary));
  color: hsl(var(--primary));
}

.scene-settings__remove {
  position: absolute;
  top: 5px;
  display: flex;
  width: 20px;
  height: 20px;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background-color: rgb(0 0 0 / 55%);
  color: #ffffff;
  cursor: pointer;
  inset-inline-end: 5px;
  opacity: 0;
}

.scene-settings__slot:hover .scene-settings__remove,
.scene-settings__remove:focus-visible {
  opacity: 1;
}
</style>
