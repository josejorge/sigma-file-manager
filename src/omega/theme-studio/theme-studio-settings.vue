<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: theme-studio-settings.vue
Description: The Theme studio on the settings page.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { PaletteIcon, RotateCcwIcon } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { SettingsItem } from '@/modules/settings';
import StudioControls from './studio-controls.vue';
import { useThemeStudioStore } from './store';

const { t } = useI18n();
const store = useThemeStudioStore();
</script>

<template>
  <SettingsItem
    :title="t('omega.themeStudio.title')"
    :icon="PaletteIcon"
  >
    <div class="theme-studio-settings__header">
      <Button
        v-if="store.settings.enabled"
        variant="outline"
        size="icon"
        :title="t('omega.themeStudio.resetToDefaults')"
        @click="store.reset"
      >
        <RotateCcwIcon :size="16" />
      </Button>
      <Switch
        :model-value="store.settings.enabled"
        :aria-label="t('omega.themeStudio.title')"
        @update:model-value="store.update({ enabled: $event })"
      />
    </div>
    <template
      v-if="store.settings.enabled"
      #nested
    >
      <StudioControls />
    </template>
  </SettingsItem>
</template>

<style scoped>
.theme-studio-settings__header {
  display: flex;
  align-items: center;
  gap: 1rem;
}
</style>
