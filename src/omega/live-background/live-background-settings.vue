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
Version: 2.0.0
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
import EffectCard from './effect-card.vue';
import { createLiveBackgroundMediaTarget } from './media-target';
import SceneSettings from './scene-settings.vue';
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

const isMedia = computed(() => store.current.effect === 'media');
const numbers = computed(() => (isMedia.value ? SHARED_NUMBERS : [...SHARED_NUMBERS, ...SHADER_NUMBERS]));
const switches = computed(() => (isMedia.value
  ? ['reactToFiles', 'pauseWhenIdle'] as const
  : [...SHADER_SWITCHES, 'reactToFiles', 'pauseWhenIdle'] as const));

function getGradient(colors: LiveBackgroundColors) {
  return `linear-gradient(120deg, ${colors.join(', ')})`;
}

function isActivePreset(colors: LiveBackgroundColors) {
  return colors.every((color, index) => color === store.current.colors[index]);
}

function setColor(index: number, event: Event) {
  const colors = [...store.current.colors] as LiveBackgroundColors;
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
          <EffectCard
            v-for="effect in LIVE_BACKGROUND_EFFECTS"
            :key="effect"
            :effect="effect"
            :colors="store.current.colors"
            :label="t(`omega.liveBackground.effects.${effect}`)"
            :is-chosen="store.current.effect === effect"
            @click="store.update({ effect })"
          />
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
              v-for="(color, index) in store.current.colors"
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
          <span>{{ t(`omega.liveBackground.numbers.${name}`, { n: store.current[name] }) }}</span>
          <Slider
            class="live-background-settings__slider"
            :model-value="[store.current[name]]"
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
            :model-value="store.current[name]"
            :aria-label="t(`omega.liveBackground.${name}`)"
            @update:model-value="store.update({ [name]: $event })"
          />
        </div>

        <SceneSettings />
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

.live-background-settings__preset:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--ring));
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
</style>
