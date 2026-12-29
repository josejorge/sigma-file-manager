<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: miller-options.vue
Description: Switches for the Miller columns, shown in the navigator's view menu.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Columns3Icon, PanelRightOpenIcon } from '@lucide/vue';
import { Switch } from '@/components/ui/switch';
import { useMillerStore } from './store';

const OPTIONS = [
  {
    key: 'columns',
    icon: Columns3Icon,
  },
  {
    key: 'peek',
    icon: PanelRightOpenIcon,
  },
] as const;

const { t } = useI18n();
const store = useMillerStore();
</script>

<template>
  <!-- The class names belong to the menu, so these rows look like the others. -->
  <label
    v-for="option in OPTIONS"
    :key="option.key"
    class="navigator-options-popover__row"
  >
    <span class="navigator-options-popover__label">
      <component
        :is="option.icon"
        :size="16"
        class="navigator-options-popover__label-icon"
      />
      {{ t(`omega.miller.${option.key}`) }}
    </span>
    <Switch
      class="navigator-options-popover__switch"
      :model-value="store.settings[option.key]"
      @update:model-value="store.update({ [option.key]: $event })"
    />
  </label>
</template>
