<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: icon-pack-options.vue
Description: Shows all icons of the chosen animated pack, and when they move. For the settings page.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import { FILE_KINDS, FOLDER_KINDS } from './kinds';
import { getPackIcon } from './pack-icon';
import { getIconPack } from './packs';
import type { IconPack } from './packs';
import { PLAY_MODES, useIconPacksStore } from './store';

const ICON_SIZE = 44;

const { t } = useI18n();
const store = useIconPacksStore();
const userSettingsStore = useUserSettingsStore();
const folderPack = computed(() => getIconPack(userSettingsStore.userSettings.navigator.folderIconTheme));
const filePack = computed(() => getIconPack(userSettingsStore.userSettings.navigator.fileIconTheme));

function getIcons(pack: IconPack | null, kinds: Record<string, { matches: string[] }>, isDirectory: boolean) {
  return pack
    ? Object.entries(kinds).map(([id, { matches }]) => ({
        id: `${isDirectory}/${id}`,
        label: matches[0] ?? id,
        component: getPackIcon(pack, {
          name: matches[0] ?? '',
          extension: matches[0] ?? null,
          isDirectory,
        }),
      }))
    : [];
}

const icons = computed(() => [
  ...getIcons(folderPack.value, FOLDER_KINDS, true),
  ...getIcons(filePack.value, FILE_KINDS, false),
]);
</script>

<template>
  <template v-if="icons.length > 0">
    <div class="icon-pack-options__row">
      <span>{{ t('omega.iconPacks.play') }}</span>
      <span
        role="radiogroup"
        class="icon-pack-options__modes"
        :aria-label="t('omega.iconPacks.play')"
      >
        <Button
          v-for="mode in PLAY_MODES"
          :key="mode"
          size="sm"
          role="radio"
          :variant="store.settings.play === mode ? 'default' : 'outline'"
          :aria-checked="store.settings.play === mode"
          @click="store.update({ play: mode })"
        >
          {{ t(`omega.iconPacks.modes.${mode}`) }}
        </Button>
      </span>
    </div>
    <div
      class="icon-pack-options__gallery"
      :aria-label="t('omega.iconPacks.preview')"
    >
      <span
        v-for="icon in icons"
        :key="icon.id"
        class="omega-icon-demo"
      >
        <component
          :is="icon.component"
          :size="ICON_SIZE"
        />
        <small>{{ icon.label }}</small>
      </span>
    </div>
  </template>
</template>

<style scoped>
.icon-pack-options__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  gap: 16px;
}

.icon-pack-options__modes {
  display: flex;
  gap: 6px;
}

.icon-pack-options__gallery {
  display: grid;
  padding: 12px 0;
  gap: 6px;
  grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
}

.omega-icon-demo {
  display: flex;
  overflow: hidden;
  flex-direction: column;
  align-items: center;
  padding: 10px 4px 6px;
  border-radius: var(--radius-md);
  gap: 6px;
}

.omega-icon-demo:hover {
  background-color: hsl(var(--foreground) / 7%);
}

.omega-icon-demo small {
  overflow: hidden;
  max-width: 100%;
  color: hsl(var(--muted-foreground));
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
