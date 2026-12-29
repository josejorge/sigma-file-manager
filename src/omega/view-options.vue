<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: view-options.vue
Description: Omega's switches in the navigator's view menu.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.1.1
-->

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  CalendarClockIcon, Columns3Icon, ImageIcon, PanelBottomOpenIcon, PanelRightOpenIcon,
} from '@lucide/vue';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import ViewPicker from './file-views/view-picker.vue';
import { useMillerStore } from './miller/store';
import { FOLDER_PICTURE_LIMITS } from './panes/settings';
import { usePanesStore } from './panes/store';

const { t } = useI18n();
const miller = useMillerStore();
const panes = usePanesStore();

const options = computed(() => [
  {
    label: t('omega.miller.columns'),
    icon: Columns3Icon,
    isOn: miller.settings.columns,
    set: (columns: boolean) => miller.update({ columns }),
  },
  {
    label: t('omega.miller.peek'),
    icon: PanelRightOpenIcon,
    isOn: miller.settings.peek,
    set: (peek: boolean) => miller.update({ peek }),
  },
  {
    label: t('omega.panes.preview'),
    icon: PanelBottomOpenIcon,
    isOn: panes.settings.preview,
    set: (preview: boolean) => panes.update({ preview }),
  },
  {
    label: t('omega.panes.ageBadges'),
    icon: CalendarClockIcon,
    isOn: panes.settings.ageBadges,
    set: (ageBadges: boolean) => panes.update({ ageBadges }),
  },
  {
    label: t('omega.panes.folderPictures'),
    icon: ImageIcon,
    isOn: panes.settings.folderPictures,
    set: (folderPictures: boolean) => panes.update({ folderPictures }),
  },
]);
</script>

<template>
  <ViewPicker />
  <!-- The class names belong to the menu, so these rows look like the others. -->
  <label
    v-for="option in options"
    :key="option.label"
    class="navigator-options-popover__row"
  >
    <span class="navigator-options-popover__label">
      <component
        :is="option.icon"
        :size="16"
        class="navigator-options-popover__label-icon"
      />
      {{ option.label }}
    </span>
    <Switch
      class="navigator-options-popover__switch"
      :model-value="option.isOn"
      @update:model-value="option.set"
    />
  </label>
  <div
    v-if="panes.settings.folderPictures"
    class="navigator-options-popover__row"
  >
    <span class="navigator-options-popover__label">
      {{ t('omega.panes.folderPictureStrength', { n: panes.settings.folderPictureStrength }) }}
    </span>
    <Slider
      class="view-options__slider"
      :model-value="[panes.settings.folderPictureStrength]"
      :min="FOLDER_PICTURE_LIMITS.min"
      :max="FOLDER_PICTURE_LIMITS.max"
      @update:model-value="$event && panes.update({ folderPictureStrength: $event[0] })"
    />
  </div>
</template>

<style scoped>
.view-options__slider {
  width: 110px;
  flex-shrink: 0;
}
</style>
