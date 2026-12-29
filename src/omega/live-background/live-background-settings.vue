<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: live-background-settings.vue
Description: Settings section of the live background: effect, colors, sliders and switches.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.1.0
-->

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { ImageIcon, RotateCcwIcon, WandSparklesIcon } from '@lucide/vue';
import BackgroundManagerDialog from '@/components/ui/background-manager/background-manager-dialog.vue';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { SettingsItem } from '@/modules/settings';
import { createLiveBackgroundMediaTarget } from './media-target';
import {
  LIVE_BACKGROUND_EFFECTS,
  LIVE_BACKGROUND_LIMITS,
  LIVE_BACKGROUND_PRESETS,
} from './settings';
import type { LiveBackgroundColors, LiveBackgroundNumber } from './settings';
import { useLiveBackgroundStore } from './store';

/** These only make sense for the drawn effects, not for the user's own media. */
const SHADER_NUMBERS: LiveBackgroundNumber[] = ['speed', 'intensity', 'quality', 'maxFps'];
const SHARED_NUMBERS: LiveBackgroundNumber[] = ['panelOpacity', 'softness'];
const SHADER_SWITCHES = ['reactToMouse', 'reactToNavigation'] as const;

const { t } = useI18n();
const store = useLiveBackgroundStore();
const mediaTarget = createLiveBackgroundMediaTarget();
const isMediaManagerOpen = ref(false);

const isMedia = computed(() => store.settings.effect === 'media');
const numbers = computed(() => (isMedia.value ? SHARED_NUMBERS : [...SHARED_NUMBERS, ...SHADER_NUMBERS]));
const switches = computed(() => (isMedia.value
  ? ['pauseWhenIdle'] as const
  : [...SHADER_SWITCHES, 'pauseWhenIdle'] as const));

function getGradient(colors: LiveBackgroundColors) {
  return `linear-gradient(120deg, ${colors.join(', ')})`;
}

function isActivePreset(colors: LiveBackgroundColors) {
  return colors.every((color, index) => color === store.settings.colors[index]);
}

function setColor(index: number, event: Event) {
  const colors = [...store.settings.colors] as LiveBackgroundColors;
  colors[index] = (event.target as HTMLInputElement).value;
  store.update({ colors });
}
</script>

<template>
  <SettingsItem
    :title="t('omega.liveBackground.title')"
    :icon="WandSparklesIcon"
  >
    <div class="live-background-settings__header">
      <Tooltip v-if="store.settings.enabled">
        <TooltipTrigger as-child>
          <Button
            variant="outline"
            size="icon"
            @click="store.reset"
          >
            <RotateCcwIcon :size="16" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{{ t('omega.liveBackground.resetToDefaults') }}</TooltipContent>
      </Tooltip>
      <Switch
        :model-value="store.settings.enabled"
        :aria-label="t('omega.liveBackground.title')"
        @update:model-value="store.update({ enabled: $event })"
      />
    </div>

    <template
      v-if="store.settings.enabled"
      #nested
    >
      <div class="live-background-settings">
        <div
          class="live-background-settings__effects"
          role="radiogroup"
          :aria-label="t('omega.liveBackground.effect')"
        >
          <button
            v-for="effect in LIVE_BACKGROUND_EFFECTS"
            :key="effect"
            type="button"
            role="radio"
            class="live-background-settings__effect"
            :class="`live-background-settings__effect--${effect}`"
            :aria-checked="store.settings.effect === effect"
            :style="{
              '--color-a': store.settings.colors[0],
              '--color-b': store.settings.colors[1],
              '--color-c': store.settings.colors[2],
            }"
            @click="store.update({ effect })"
          >
            <span class="live-background-settings__effect-name">
              {{ t(`omega.liveBackground.effects.${effect}`) }}
            </span>
          </button>
        </div>

        <div
          v-if="isMedia"
          class="live-background-settings__row"
        >
          <span>{{ t('omega.liveBackground.effects.media') }}</span>
          <Button
            variant="outline"
            @click="isMediaManagerOpen = true"
          >
            <ImageIcon :size="18" />
            {{ t('omega.liveBackground.chooseMedia') }}
          </Button>
        </div>

        <div
          v-else
          class="live-background-settings__row"
        >
          <span>{{ t('omega.liveBackground.colors') }}</span>
          <div class="live-background-settings__colors">
            <button
              v-for="preset in LIVE_BACKGROUND_PRESETS"
              :key="preset.id"
              type="button"
              class="live-background-settings__preset"
              :aria-pressed="isActivePreset(preset.colors)"
              :aria-label="t(`omega.liveBackground.presets.${preset.id}`)"
              :title="t(`omega.liveBackground.presets.${preset.id}`)"
              :style="{ background: getGradient(preset.colors) }"
              @click="store.update({ colors: [...preset.colors] })"
            />
            <input
              v-for="(color, index) in store.settings.colors"
              :key="index"
              type="color"
              class="live-background-settings__color"
              :value="color"
              :aria-label="t('omega.liveBackground.color', { n: index + 1 })"
              @input="setColor(index, $event)"
            >
          </div>
        </div>

        <div
          v-for="name in numbers"
          :key="name"
          class="live-background-settings__row"
        >
          <span>{{ t(`omega.liveBackground.numbers.${name}`, { n: store.settings[name] }) }}</span>
          <Slider
            class="live-background-settings__slider"
            :model-value="[store.settings[name]]"
            :min="LIVE_BACKGROUND_LIMITS[name].min"
            :max="LIVE_BACKGROUND_LIMITS[name].max"
            :step="LIVE_BACKGROUND_LIMITS[name].step"
            @update:model-value="$event && store.update({ [name]: $event[0] })"
          />
        </div>

        <div
          v-for="name in switches"
          :key="name"
          class="live-background-settings__row"
        >
          <span>{{ t(`omega.liveBackground.${name}`) }}</span>
          <Switch
            :model-value="store.settings[name]"
            :aria-label="t(`omega.liveBackground.${name}`)"
            @update:model-value="store.update({ [name]: $event })"
          />
        </div>
      </div>

      <BackgroundManagerDialog
        v-if="isMediaManagerOpen"
        v-model:open="isMediaManagerOpen"
        :target="mediaTarget"
      />
    </template>
  </SettingsItem>
</template>

<style scoped>
.live-background-settings__header {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.live-background-settings {
  display: flex;
  width: 100%;
  flex-direction: column;
  font-size: 0.875rem;
  gap: 1rem;
}

.live-background-settings__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.live-background-settings__slider {
  width: 200px;
}

.live-background-settings__effects {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
}

/* Each card is a small animated sketch of its effect, in the current colors. */
.live-background-settings__effect {
  position: relative;
  overflow: hidden;
  height: 84px;
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius);
  animation: live-background-card-drift 9s ease-in-out infinite alternate;
  background-color: #060812;
  background-size: 200% 200%;
  transition: transform var(--motion-standard) var(--motion-ease), box-shadow var(--motion-standard) var(--motion-ease);
}

.live-background-settings__effect:hover {
  transform: translateY(-2px) scale(1.02);
}

.live-background-settings__effect[aria-checked="true"] {
  box-shadow: 0 0 0 2px var(--color-b), 0 6px 24px -6px var(--color-b);
}

.live-background-settings__effect:focus-visible,
.live-background-settings__preset:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--ring));
}

.live-background-settings__effect--aurora {
  background-image: linear-gradient(100deg, transparent 10%, var(--color-a) 32%, transparent 45%, var(--color-b) 62%, transparent 74%, var(--color-c) 90%);
}

.live-background-settings__effect--nebula {
  background-image:
    radial-gradient(circle at 25% 30%, var(--color-a), transparent 38%),
    radial-gradient(circle at 70% 65%, var(--color-b), transparent 42%),
    radial-gradient(circle at 85% 15%, var(--color-c), transparent 30%);
}

.live-background-settings__effect--particles {
  background-image:
    radial-gradient(circle, var(--color-a) 1.5px, transparent 3px),
    radial-gradient(circle, var(--color-b) 2px, transparent 4px),
    radial-gradient(circle, var(--color-c) 1px, transparent 2px);
  background-size: 31px 29px, 47px 43px, 19px 23px;
}

.live-background-settings__effect--waves {
  background-image: repeating-radial-gradient(ellipse at 50% 160%, transparent 0 9px, var(--color-a) 10px, transparent 12px 20px, var(--color-c) 21px, transparent 23px);
}

.live-background-settings__effect--matrix {
  background-image:
    repeating-linear-gradient(0deg, #060812 0 3px, transparent 3px 7px),
    repeating-linear-gradient(90deg, #060812 0 5px, var(--color-a) 5px 8px, #060812 8px 14px, var(--color-b) 14px 17px);
  background-size: auto;
}

.live-background-settings__effect--silk {
  background-image: repeating-linear-gradient(115deg, var(--color-a) 0, #060812 22px, var(--color-b) 44px, #060812 62px, var(--color-c) 84px, var(--color-a) 106px);
}

.live-background-settings__effect--media {
  background-image: linear-gradient(135deg, var(--color-a), var(--color-b), var(--color-c));
}

.live-background-settings__effect-name {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  padding: 1rem 0.625rem 0.375rem;
  background: linear-gradient(transparent, rgb(0 0 0 / 75%));
  color: #ffffff;
  font-weight: 600;
  text-align: left;
}

.live-background-settings__colors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.live-background-settings__preset,
.live-background-settings__color {
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  border: 1px solid hsl(var(--foreground) / 20%);
  border-radius: 9999px;
  cursor: pointer;
}

.live-background-settings__color {
  overflow: hidden;
  border-radius: var(--radius-sm);
}

.live-background-settings__color::-webkit-color-swatch-wrapper {
  padding: 0;
}

.live-background-settings__color::-webkit-color-swatch {
  border: none;
}

.live-background-settings__preset[aria-pressed="true"] {
  box-shadow: 0 0 0 2px hsl(var(--background)), 0 0 0 4px hsl(var(--foreground));
}

@keyframes live-background-card-drift {
  from { background-position: 0% 0%; }

  to { background-position: 100% 60%; }
}

@media (prefers-reduced-motion: reduce) {
  .live-background-settings__effect {
    animation: none;
  }
}
</style>
