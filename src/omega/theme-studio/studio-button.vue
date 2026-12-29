<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: studio-button.vue
Description: Window toolbar button that opens the Theme studio next to the files.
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import StudioControls from './studio-controls.vue';
import { useThemeStudioStore } from './store';

const { t } = useI18n();
const store = useThemeStudioStore();
const workspacesStore = useWorkspacesStore();
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        class="studio-button"
        :title="t('omega.themeStudio.title')"
        :aria-label="t('omega.themeStudio.title')"
      >
        <PaletteIcon
          :size="16"
          class="navigator-toolbar-actions__icon"
        />
      </Button>
    </PopoverTrigger>
    <PopoverContent
      align="end"
      :side-offset="10"
      class="studio-button__panel"
    >
      <header class="studio-button__header">
        <strong>{{ t('omega.themeStudio.title') }}</strong>
        <Button
          v-if="store.settings.enabled && !store.folderLook"
          variant="ghost"
          size="icon"
          :title="t('omega.themeStudio.resetToDefaults')"
          @click="store.reset"
        >
          <RotateCcwIcon :size="14" />
        </Button>
        <Switch
          :model-value="store.settings.enabled"
          :aria-label="t('omega.themeStudio.title')"
          @update:model-value="store.update({ enabled: $event })"
        />
      </header>
      <StudioControls
        v-if="store.settings.enabled"
        :folder-path="workspacesStore.currentTab?.path"
      />
    </PopoverContent>
  </Popover>
</template>

<style>
.sigma-ui-popover-content.studio-button__panel {
  overflow: hidden auto;
  width: 392px;
  max-height: calc(100vh - 80px);
  scrollbar-width: thin;
}

.studio-button__header {
  display: flex;
  height: 28px;
  align-items: center;
  font-size: 14px;
  gap: 8px;
  margin-block-end: 14px;
}

.studio-button__header strong {
  flex: 1;
}

.studio-button__header .sigma-ui-button {
  width: 28px;
  height: 28px;
}

.studio-button:hover .navigator-toolbar-actions__icon,
.studio-button[data-state="open"] .navigator-toolbar-actions__icon {
  stroke: hsl(var(--primary));
}
</style>
