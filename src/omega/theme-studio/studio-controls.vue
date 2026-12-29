<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: studio-controls.vue
Description: The controls of the Theme studio, for the settings page and the studio panel.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 2.1.0
-->

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { CheckIcon, PipetteIcon, XIcon } from '@lucide/vue';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { useLiveBackgroundStore } from '@/omega/live-background/store';
import { arePathsEquivalent } from '@/utils/file-operation-paths';
import { getMotionPack, MOTION_PACKS } from '@/omega/motion/motion-packs';
import { getPathDisplayName } from '@/utils/normalize-path';
import OwnPacks from '@/omega/own-packs/own-packs.vue';
import MotionPackCard from './motion-pack-card.vue';
import { findFolderLook, LOOK_CHOICES, LOOK_LIMITS } from './settings';
import type { LookNumber, SavedLook } from './settings';
import { useThemeStudioStore } from './store';

const props = defineProps<{
  /** The open folder, which can get its own look. Left out on the settings page. */
  folderPath?: string;
}>();

const LOOK_NUMBERS = Object.keys(LOOK_LIMITS) as LookNumber[];
const BUTTON_CHOICES = ['folderTransition', 'fileEntrance', 'hoverEffect'] as const;
/** Parts of the app that can move like another pack. */
const PACK_CHOICES = ['panesMotion', 'windowsMotion', 'filesMotion'] as const;

const { t } = useI18n();
const store = useThemeStudioStore();
const liveBackgroundStore = useLiveBackgroundStore();
const newLookName = ref('');

const activeFolder = computed(() => (
  props.folderPath ? findFolderLook(store.settings.folderLooks, props.folderPath) : undefined
));
const isInherited = computed(() => (
  !!activeFolder.value && !arePathsEquivalent(activeFolder.value.path, props.folderPath ?? '')
));

function getName(look: SavedLook) {
  return look.name || t(`omega.themeStudio.looks.${look.id}`);
}

function getCardStyle({ look, background }: SavedLook) {
  const [first, second, third] = background.colors;
  const accent = look.accentSource === 'custom' ? look.accent : first;

  return {
    '--look-background': `linear-gradient(130deg, ${first}, ${second}, ${third})`,
    '--look-accent': accent,
    '--look-radius': `${look.radius / 2}px`,
    '--look-glow': `${look.glow / 8}px`,
  };
}

function isCurrent({ look, background }: SavedLook) {
  const current = liveBackgroundStore.current;

  return JSON.stringify(look) === JSON.stringify(store.settings.look)
    && background.effect === current.effect
    && background.colors.join() === current.colors.join();
}

/** A new pack is used for everything. Mixing starts from there. */
function usePack(pack: string) {
  store.changeLook({
    motionStyle: pack,
    folderTransition: 'pack',
    fileEntrance: 'pack',
    panesMotion: 'pack',
    windowsMotion: 'pack',
    filesMotion: 'pack',
  });
}

function save() {
  const name = newLookName.value.trim();

  if (name) {
    store.saveLook(name);
    newLookName.value = '';
  }
}
</script>

<template>
  <div class="studio-controls">
    <label
      v-if="props.folderPath"
      class="studio-controls__row"
    >
      <span>
        {{ t('omega.themeStudio.folderLook') }}
        <small>{{ t('omega.themeStudio.folderLookHint') }}</small>
      </span>
      <select
        class="studio-controls__select"
        :value="isInherited ? '' : activeFolder?.lookId ?? ''"
        @change="store.setFolderLook(props.folderPath, ($event.target as HTMLSelectElement).value || null)"
      >
        <option value="">
          {{ t('omega.themeStudio.normalLook') }}
        </option>
        <option
          v-for="look in store.allLooks"
          :key="look.id"
          :value="look.id"
        >
          {{ getName(look) }}
        </option>
      </select>
    </label>

    <p
      v-if="store.folderLook"
      class="studio-controls__note"
    >
      {{ isInherited
        ? t('omega.themeStudio.inheritedLookActive', { folder: getPathDisplayName(activeFolder!.path, t) })
        : t('omega.themeStudio.folderLookActive', { name: getName(store.folderLook) }) }}
    </p>

    <template v-else>
      <div
        class="studio-controls__looks"
        role="group"
        :aria-label="t('omega.themeStudio.lookList')"
      >
        <div
          v-for="look in store.allLooks"
          :key="look.id"
          class="studio-controls__look-slot"
        >
          <button
            type="button"
            class="studio-controls__look"
            :aria-pressed="isCurrent(look)"
            :style="getCardStyle(look)"
            @click="store.useLook(look)"
          >
            <!-- A tiny window in this look. -->
            <span class="studio-controls__look-window">
              <span /><span /><span />
            </span>
            <span class="studio-controls__look-name">{{ getName(look) }}</span>
          </button>
          <button
            v-if="look.name"
            type="button"
            class="studio-controls__look-remove"
            :title="t('omega.themeStudio.removeLook')"
            @click="store.removeLook(look.id)"
          >
            <XIcon :size="12" />
          </button>
        </div>
      </div>

      <form
        class="studio-controls__save"
        @submit.prevent="save"
      >
        <input
          v-model="newLookName"
          :placeholder="t('omega.themeStudio.saveLook')"
          @keydown.stop
        >
        <button
          type="submit"
          :disabled="!newLookName.trim()"
          :title="t('omega.themeStudio.save')"
        >
          <CheckIcon :size="15" />
        </button>
      </form>

      <div class="studio-controls__row">
        <span>{{ t('omega.themeStudio.accent') }}</span>
        <span class="studio-controls__accent">
          <label>
            <PipetteIcon :size="14" />
            {{ t('omega.themeStudio.accentFromBackground') }}
            <Switch
              :model-value="store.settings.look.accentSource === 'background'"
              @update:model-value="store.changeLook({
                accentSource: $event ? 'background' : 'custom',
                accent: store.accent,
              })"
            />
          </label>
          <input
            type="color"
            :value="store.accent"
            :aria-label="t('omega.themeStudio.accent')"
            @input="store.changeLook({
              accentSource: 'custom',
              accent: ($event.target as HTMLInputElement).value,
            })"
          >
        </span>
      </div>

      <div
        v-for="name in LOOK_NUMBERS"
        :key="name"
        class="studio-controls__row"
      >
        <span>{{ t(`omega.themeStudio.numbers.${name}`, { n: store.settings.look[name] }) }}</span>
        <Slider
          class="studio-controls__slider"
          :model-value="[store.settings.look[name]]"
          :min="LOOK_LIMITS[name].min"
          :max="LOOK_LIMITS[name].max"
          :step="LOOK_LIMITS[name].step"
          @update:model-value="$event && store.changeLook({ [name]: $event[0] })"
        />
      </div>

      <div class="studio-controls__packs">
        <span>{{ t('omega.themeStudio.choices.motionStyle') }}</span>
        <div
          role="radiogroup"
          :aria-label="t('omega.themeStudio.choices.motionStyle')"
        >
          <MotionPackCard
            v-for="pack in MOTION_PACKS"
            :key="pack"
            :pack="pack"
            :is-chosen="store.settings.look.motionStyle === pack"
            @choose="usePack(pack)"
          />
        </div>
      </div>

      <OwnPacks kind="motion" />

      <label
        v-for="choice in PACK_CHOICES"
        :key="choice"
        class="studio-controls__row"
      >
        <span>{{ t(`omega.themeStudio.choices.${choice}`) }}</span>
        <select
          class="studio-controls__select"
          :value="store.settings.look[choice]"
          @change="store.changeLook({ [choice]: ($event.target as HTMLSelectElement).value })"
        >
          <option value="pack">
            {{ t('omega.themeStudio.options.pack') }}
          </option>
          <option
            v-for="pack in MOTION_PACKS"
            :key="pack"
            :value="pack"
          >
            {{ getMotionPack(pack).name }}
          </option>
        </select>
      </label>

      <div
        v-for="choice in BUTTON_CHOICES"
        :key="choice"
        class="studio-controls__choices"
      >
        <span>{{ t(`omega.themeStudio.choices.${choice}`) }}</span>
        <div
          role="radiogroup"
          :aria-label="t(`omega.themeStudio.choices.${choice}`)"
        >
          <button
            v-for="option in LOOK_CHOICES[choice]"
            :key="option"
            type="button"
            role="radio"
            :aria-checked="store.settings.look[choice] === option"
            @click="store.changeLook({ [choice]: option })"
          >
            {{ t(`omega.themeStudio.options.${option}`) }}
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.studio-controls {
  display: flex;
  width: 100%;
  flex-direction: column;
  font-size: 13px;
  gap: 14px;
}

.studio-controls__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.studio-controls__row small {
  display: block;
  color: hsl(var(--muted-foreground));
  font-size: 11px;
}

.studio-controls__slider {
  width: 160px;
  flex-shrink: 0;
}

.studio-controls__note {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background-color: hsl(var(--primary) / 14%);
  line-height: 1.45;
}

.studio-controls__select,
.studio-controls__save {
  height: 32px;
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius-sm);
  background-color: hsl(var(--background-2));
  color: hsl(var(--foreground));
}

.studio-controls__select {
  max-width: 150px;
  padding-inline: 8px;
}

.studio-controls__looks {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
}

.studio-controls__look-slot {
  position: relative;
}

.studio-controls__look {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: stretch;
  cursor: pointer;
  gap: 5px;
}

.studio-controls__look-window {
  display: flex;
  overflow: hidden;
  height: 52px;
  flex-direction: column;
  justify-content: center;
  border: 1px solid hsl(var(--foreground) / 14%);
  border-radius: 8px;
  background: linear-gradient(rgb(8 10 18 / 45%), rgb(8 10 18 / 45%)), var(--look-background);
  gap: 5px;
  padding-inline: 9px;
  transition: transform var(--motion-standard) var(--motion-ease), box-shadow var(--motion-standard) var(--motion-ease);
}

.studio-controls__look-window span {
  width: 60%;
  height: 6px;
  border-radius: var(--look-radius);
  background-color: rgb(255 255 255 / 30%);
}

.studio-controls__look-window span:nth-child(2) {
  width: 100%;
  background-color: var(--look-accent);
  box-shadow: 0 0 var(--look-glow) var(--look-accent);
}

.studio-controls__look-window span:nth-child(3) {
  width: 78%;
}

.studio-controls__look:hover .studio-controls__look-window {
  box-shadow: 0 8px 20px -8px var(--look-accent);
  transform: translateY(-2px);
}

.studio-controls__look:focus-visible .studio-controls__look-window {
  outline: 2px solid hsl(var(--ring));
}

.studio-controls__look[aria-pressed="true"] .studio-controls__look-window {
  box-shadow: 0 0 0 2px var(--look-accent), 0 0 16px -2px var(--look-accent);
}

.studio-controls__look-name {
  overflow: hidden;
  font-size: 12px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.studio-controls__look-remove {
  position: absolute;
  top: 4px;
  display: flex;
  width: 18px;
  height: 18px;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background-color: rgb(0 0 0 / 55%);
  color: #ffffff;
  cursor: pointer;
  inset-inline-end: 4px;
  opacity: 0;
}

.studio-controls__look-slot:hover .studio-controls__look-remove,
.studio-controls__look-remove:focus-visible {
  opacity: 1;
}

.studio-controls__save {
  display: flex;
  align-items: center;
  padding-inline: 10px 4px;
}

.studio-controls__save input {
  min-width: 0;
  flex: 1;
  outline: none;
}

.studio-controls__save button {
  display: flex;
  width: 24px;
  height: 24px;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  color: hsl(var(--primary));
  cursor: pointer;
}

.studio-controls__save button:disabled {
  cursor: default;
  opacity: 0.3;
}

.studio-controls__accent,
.studio-controls__accent label {
  display: flex;
  align-items: center;
  gap: 8px;
}

.studio-controls__accent input {
  width: 26px;
  height: 26px;
  cursor: pointer;
}

.studio-controls__accent input::-webkit-color-swatch-wrapper {
  padding: 0;
}

.studio-controls__accent input::-webkit-color-swatch {
  border: 1px solid hsl(var(--foreground) / 20%);
  border-radius: 50%;
}

.studio-controls__packs {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.studio-controls__packs > div {
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
}

.studio-controls__choices {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.studio-controls__choices div {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.studio-controls__choices button {
  border: 1px solid hsl(var(--border));
  border-radius: 999px;
  cursor: pointer;
  padding-block: 4px;
  padding-inline: 11px;
  transition: background-color var(--motion-quick) var(--motion-ease);
}

.studio-controls__choices button:hover {
  background-color: hsl(var(--foreground) / 8%);
}

.studio-controls__choices button[aria-checked="true"] {
  border-color: hsl(var(--primary));
  background-color: hsl(var(--primary) / 22%);
}
</style>
