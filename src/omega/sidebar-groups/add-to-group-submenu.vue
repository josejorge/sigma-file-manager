<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: add-to-group-submenu.vue
Description: Item menu entry that puts the selected items in a sidebar group, or takes them out.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { CheckIcon, FolderHeartIcon } from '@lucide/vue';
import { ContextMenuSub } from 'reka-ui';
import { ContextMenuItem, ContextMenuSubContent, ContextMenuSubTrigger } from '@/components/ui/context-menu';
import type { DirEntry } from '@/types/dir-entry';
import { hasItem } from './groups';
import type { SidebarGroup } from './groups';
import { useSidebarGroupsStore } from './store';

const props = defineProps<{
  selectedEntries: DirEntry[];
}>();

const { t } = useI18n();
const store = useSidebarGroupsStore();
const newName = ref('');
const items = computed(() => props.selectedEntries.map(entry => ({
  path: entry.path,
  isFile: entry.is_file,
})));

function hasAllItems(group: SidebarGroup) {
  return items.value.every(item => hasItem(group, item.path));
}

function createGroup() {
  const name = newName.value.trim();

  if (name) {
    store.addGroup(name, items.value);
    newName.value = '';
  }
}
</script>

<template>
  <ContextMenuSub>
    <ContextMenuSubTrigger>
      <FolderHeartIcon :size="16" />
      <span>{{ t('omega.sidebarGroups.addToGroup') }}</span>
    </ContextMenuSubTrigger>
    <ContextMenuSubContent>
      <ContextMenuItem
        v-for="group in store.groups"
        :key="group.id"
        @select="store.toggleGroupItems(group.id, items)"
      >
        <span
          class="add-to-group-submenu__dot"
          :style="{ '--group-color': group.color }"
        />
        <span>{{ group.name }}</span>
        <CheckIcon
          v-if="hasAllItems(group)"
          class="add-to-group-submenu__check"
          :size="14"
        />
      </ContextMenuItem>
      <!-- Without stop, the menu takes the typed letters to jump between its entries. -->
      <input
        v-model="newName"
        class="add-to-group-submenu__input"
        :placeholder="t('omega.sidebarGroups.newGroupName')"
        @keydown.stop
        @keydown.enter.prevent="createGroup"
      >
    </ContextMenuSubContent>
  </ContextMenuSub>
</template>

<style scoped>
.add-to-group-submenu__dot {
  width: 10px;
  height: 10px;
  flex-shrink: 0;
  border-radius: 50%;
  background-color: var(--group-color);
  box-shadow: 0 0 8px -1px var(--group-color);
  margin-inline: 3px;
}

.add-to-group-submenu__check {
  margin-inline-start: auto;
}

.add-to-group-submenu__input {
  width: 100%;
  min-width: 180px;
  height: 32px;
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius-sm);
  background-color: hsl(var(--foreground) / 5%);
  color: hsl(var(--foreground));
  font-size: 13px;
  margin-block-start: 4px;
  outline: none;
  padding-inline: 10px;
}

.add-to-group-submenu__input:focus {
  border-color: hsl(var(--ring) / 60%);
}
</style>
