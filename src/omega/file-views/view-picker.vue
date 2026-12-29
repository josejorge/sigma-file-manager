<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: view-picker.vue
Description: Chooses the view of the file rows and of the columns, with a small drawing of each.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Slider } from '@/components/ui/slider';
import { COLUMN_VIEWS, LIST_VIEWS, THUMBNAIL_SIZE_LIMITS } from './settings';
import { useFileViewsStore } from './store';

const { t } = useI18n();
const store = useFileViewsStore();
const GROUPS = [
  {
    key: 'list',
    views: LIST_VIEWS,
  },
  {
    key: 'columns',
    views: COLUMN_VIEWS,
  },
] as const;
const DRAWN_ROWS = 3;
</script>

<template>
  <div
    v-for="group in GROUPS"
    :key="group.key"
    class="navigator-options-popover__row"
  >
    <span class="navigator-options-popover__label">{{ t(`omega.fileViews.${group.key}`) }}</span>
    <span
      class="view-picker"
      role="radiogroup"
      :aria-label="t(`omega.fileViews.${group.key}`)"
    >
      <button
        v-for="view in group.views"
        :key="view"
        type="button"
        role="radio"
        :aria-checked="store.settings[group.key] === view"
        :aria-label="t(`omega.fileViews.views.${view}`)"
        :title="t(`omega.fileViews.views.${view}`)"
        :class="`view-picker__${view}`"
        @click="store.update({ [group.key]: view })"
      >
        <i
          v-for="row in DRAWN_ROWS"
          :key="row"
        />
      </button>
    </span>
  </div>
  <div class="navigator-options-popover__row">
    <span class="navigator-options-popover__label">
      {{ t('omega.fileViews.thumbnailSize', { n: store.settings.thumbnailSize }) }}
    </span>
    <Slider
      class="view-picker__slider"
      :model-value="[store.settings.thumbnailSize]"
      v-bind="THUMBNAIL_SIZE_LIMITS"
      @update:model-value="$event && store.update({ thumbnailSize: $event[0] })"
    />
  </div>
</template>

<style scoped>
.view-picker {
  display: flex;
  gap: 3px;
}

.view-picker button {
  display: flex;
  width: 27px;
  height: 26px;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
  padding: 0 5px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  gap: 2px;
  opacity: 0.6;
  transition: background-color var(--motion-quick) var(--motion-ease), opacity var(--motion-quick) var(--motion-ease);
}

.view-picker button:hover {
  background-color: hsl(var(--foreground) / 9%);
  opacity: 1;
}

.view-picker button:focus-visible {
  outline: 2px solid hsl(var(--ring));
}

.view-picker button[aria-checked="true"] {
  background-color: hsl(var(--primary) / 24%);
  box-shadow: inset 0 0 0 1px hsl(var(--primary) / 60%);
  opacity: 1;
}

/* Each drawing is made of three bars. The left part of a bar stands for the picture. */
.view-picker i {
  height: 2px;
  border-radius: 1px;
  background-color: hsl(var(--foreground));
}

.view-picker__standard i {
  background: linear-gradient(90deg, hsl(var(--primary)) 3px, transparent 3px 5px, hsl(var(--foreground)) 5px);
}

.view-picker__details i:nth-child(even) {
  width: 65%;
  opacity: 0.5;
}

.view-picker__thumbnails i {
  height: 5px;
  background: linear-gradient(90deg, hsl(var(--primary)) 6px, transparent 6px 8px, hsl(var(--foreground) / 75%) 8px);
}

.view-picker__adaptive i:first-child {
  height: 8px;
  background: linear-gradient(90deg, hsl(var(--primary)) 9px, transparent 9px 11px, hsl(var(--foreground) / 75%) 11px);
}

.view-picker .view-picker__grid {
  flex-flow: row wrap;
  align-content: center;
}

.view-picker__grid i {
  width: 7px;
  height: 7px;
  background-color: hsl(var(--primary));
}

.view-picker__slider {
  width: 110px;
  flex-shrink: 0;
}
</style>
