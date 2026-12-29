<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: sidebar-groups.vue
Description: The user's own groups in the Quick access list: open, sort, color, rename and remove them.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import {
  ChevronRightIcon, FolderPlusIcon, GripVerticalIcon, PencilIcon, PlusIcon, Trash2Icon, XIcon,
} from '@lucide/vue';
import { SortableList } from '@/components/sortable-list';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import QuickAccessEntry from '@/modules/nav-sidebar/components/quick-access-entry.vue';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import { arePathsEquivalent } from '@/utils/file-operation-paths';
import { openNavigatorNavigablePath } from '@/utils/open-navigator-directory';
import type { GroupItem, SidebarGroup } from './groups';
import { useSidebarGroupsStore } from './store';

const emit = defineEmits<{
  'drag-start': [];
  'drag-end': [];
}>();

const { t } = useI18n();
const router = useRouter();
const workspacesStore = useWorkspacesStore();
const store = useSidebarGroupsStore();
const rootRef = ref<HTMLElement | null>(null);
const renamingId = ref<string | null>(null);
/** The group whose remove button was clicked once. */
const removingId = ref<string | null>(null);

function getGroupKey(group: SidebarGroup) {
  return group.id;
}

function getItemKey(item: GroupItem) {
  return item.path;
}

function isCurrentFolder(item: GroupItem) {
  const currentPath = workspacesStore.currentTab?.path;

  return !item.isFile && !!currentPath && arePathsEquivalent(item.path, currentPath);
}

async function startRename(id: string) {
  renamingId.value = id;
  await nextTick();
  rootRef.value?.querySelector<HTMLInputElement>('.sidebar-groups__name-input')?.select();
}

function finishRename(group: SidebarGroup, event: Event) {
  const name = (event.target as HTMLInputElement).value.trim();

  // Escape has already ended it, and removing the input then triggers this once more.
  if (renamingId.value === group.id && name && name !== group.name) {
    store.changeGroup(group.id, old => ({
      ...old,
      name,
    }));
  }

  renamingId.value = null;
}

function createGroup() {
  store.addGroup(t('omega.sidebarGroups.newGroup'));
  void startRename(store.groups[store.groups.length - 1].id);
}

function toggleOpen(group: SidebarGroup) {
  store.changeGroup(group.id, old => ({
    ...old,
    isOpen: !old.isOpen,
  }));
}

function setColor(group: SidebarGroup, event: Event) {
  const color = (event.target as HTMLInputElement).value;
  store.changeGroup(group.id, old => ({
    ...old,
    color,
  }));
}

function setItems(group: SidebarGroup, items: GroupItem[]) {
  store.changeGroup(group.id, old => ({
    ...old,
    items,
  }));
}

function addCurrentFolder(group: SidebarGroup) {
  const path = workspacesStore.currentTab?.path;

  if (path) {
    store.toggleGroupItems(group.id, [{
      path,
      isFile: false,
    }]);
  }
}

function remove(group: SidebarGroup) {
  if (group.items.length === 0 || removingId.value === group.id) {
    store.removeGroup(group.id);
    removingId.value = null;
  }
  else {
    removingId.value = group.id;
  }
}
</script>

<template>
  <div
    ref="rootRef"
    class="sidebar-groups"
  >
    <SortableList
      :items="store.groups"
      :get-key="getGroupKey"
      handle-selector=".sidebar-groups__grip"
      @set="store.setGroups"
      @drag-start="emit('drag-start')"
      @drag-end="emit('drag-end')"
    >
      <template #item="{ item: group }">
        <Collapsible
          :open="group.isOpen"
          class="sidebar-groups__group"
          :style="{ '--group-color': group.color }"
          @mouseleave="removingId = null"
        >
          <div class="sidebar-groups__header">
            <button
              type="button"
              class="sidebar-groups__grip"
              aria-hidden="true"
              tabindex="-1"
            >
              <GripVerticalIcon :size="14" />
            </button>
            <label
              class="sidebar-groups__color"
              :title="t('omega.sidebarGroups.color')"
            >
              <input
                type="color"
                :value="group.color"
                @input="setColor(group, $event)"
              >
            </label>
            <input
              v-if="renamingId === group.id"
              class="sidebar-groups__name-input"
              :value="group.name"
              @blur="finishRename(group, $event)"
              @keydown.stop
              @keydown.enter="finishRename(group, $event)"
              @keydown.escape="renamingId = null"
            >
            <button
              v-else
              type="button"
              class="sidebar-groups__toggle"
              :aria-expanded="group.isOpen"
              @click="toggleOpen(group)"
              @dblclick="startRename(group.id)"
            >
              <span class="sidebar-groups__name">{{ group.name }}</span>
              <span class="sidebar-groups__count">{{ group.items.length }}</span>
              <ChevronRightIcon
                class="sidebar-groups__chevron"
                :size="14"
              />
            </button>
            <div class="sidebar-groups__actions">
              <button
                type="button"
                :title="t('omega.sidebarGroups.addCurrentFolder')"
                @click="addCurrentFolder(group)"
              >
                <FolderPlusIcon :size="13" />
              </button>
              <button
                type="button"
                :title="t('omega.sidebarGroups.rename')"
                @click="startRename(group.id)"
              >
                <PencilIcon :size="13" />
              </button>
              <button
                type="button"
                :class="{ 'sidebar-groups__remove--armed': removingId === group.id }"
                :title="removingId === group.id ? t('omega.sidebarGroups.confirmRemove') : t('omega.sidebarGroups.remove')"
                @click="remove(group)"
              >
                <Trash2Icon :size="13" />
              </button>
            </div>
          </div>
          <CollapsibleContent class="sidebar-groups__content">
            <p
              v-if="group.items.length === 0"
              class="sidebar-groups__empty"
            >
              {{ t('omega.sidebarGroups.empty') }}
            </p>
            <SortableList
              v-else
              :items="group.items"
              :get-key="getItemKey"
              @set="setItems(group, $event)"
              @drag-start="emit('drag-start')"
              @drag-end="emit('drag-end')"
            >
              <template #item="{ item }">
                <div class="sidebar-groups__item">
                  <QuickAccessEntry
                    :path="item.path"
                    :is-file="item.isFile"
                    :is-current-directory-context="isCurrentFolder(item)"
                    @open="openNavigatorNavigablePath(router, item.path, item.isFile)"
                  />
                  <button
                    type="button"
                    class="sidebar-groups__remove-item"
                    :title="t('omega.sidebarGroups.removeItem')"
                    @pointerdown.stop
                    @click="store.toggleGroupItems(group.id, [item])"
                  >
                    <XIcon :size="12" />
                  </button>
                </div>
              </template>
            </SortableList>
          </CollapsibleContent>
        </Collapsible>
      </template>
    </SortableList>
    <button
      type="button"
      class="sidebar-groups__new"
      @click="createGroup"
    >
      <PlusIcon :size="14" />
      {{ t('omega.sidebarGroups.newGroup') }}
    </button>
  </div>
</template>

<style scoped>
.sidebar-groups {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sidebar-groups :deep(.sortable-list__items) {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* A soft glow in the group's color, stronger while the mouse is on it. */
.sidebar-groups__group {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: linear-gradient(100deg, color-mix(in srgb, var(--group-color) 16%, transparent), transparent 75%);
  box-shadow: inset 2px 0 0 var(--group-color);
}

.sidebar-groups__header {
  display: flex;
  height: 34px;
  align-items: center;
  gap: 4px;
  padding-inline: 6px;
}

.sidebar-groups__header:hover {
  background: linear-gradient(100deg, color-mix(in srgb, var(--group-color) 22%, transparent), transparent);
}

.sidebar-groups__grip {
  display: flex;
  flex-shrink: 0;
  color: hsl(var(--muted-foreground));
  cursor: grab;
  opacity: 0.5;
  touch-action: none;
}

.sidebar-groups__color {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  border-radius: 50%;
  background-color: var(--group-color);
  box-shadow: 0 0 10px -1px var(--group-color);
  cursor: pointer;
  transition: transform var(--motion-quick) var(--motion-ease);
}

.sidebar-groups__color:hover {
  transform: scale(1.3);
}

.sidebar-groups__color input {
  width: 100%;
  height: 100%;
  cursor: pointer;
  opacity: 0;
}

.sidebar-groups__toggle {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  cursor: pointer;
  gap: 6px;
  padding-block: 6px;
  padding-inline: 4px;
  text-align: start;
}

.sidebar-groups__name {
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar-groups__name-input {
  min-width: 0;
  flex: 1;
  border-radius: var(--radius-sm);
  background-color: hsl(var(--foreground) / 8%);
  color: hsl(var(--foreground));
  font-size: 13px;
  outline: 1px solid var(--group-color);
  padding-block: 3px;
  padding-inline: 6px;
}

.sidebar-groups__count {
  color: hsl(var(--muted-foreground));
  font-size: 11px;
}

.sidebar-groups__chevron {
  flex-shrink: 0;
  color: hsl(var(--muted-foreground));
  margin-inline-start: auto;
  transition: transform var(--motion-standard) var(--motion-ease);
}

.sidebar-groups__toggle[aria-expanded="true"] .sidebar-groups__chevron {
  transform: rotate(90deg);
}

/* Takes no room until needed, so long names stay readable. */
.sidebar-groups__actions {
  display: none;
  flex-shrink: 0;
}

.sidebar-groups__header:hover .sidebar-groups__actions,
.sidebar-groups__header:focus-within .sidebar-groups__actions {
  display: flex;
}

.sidebar-groups__actions button,
.sidebar-groups__remove-item {
  display: flex;
  width: 22px;
  height: 22px;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  color: hsl(var(--muted-foreground));
  cursor: pointer;
}

.sidebar-groups__actions button:hover,
.sidebar-groups__remove-item:hover {
  background-color: hsl(var(--foreground) / 10%);
  color: hsl(var(--foreground));
}

.sidebar-groups__actions .sidebar-groups__remove--armed,
.sidebar-groups__actions .sidebar-groups__remove--armed:hover {
  background-color: hsl(var(--destructive));
  color: hsl(var(--destructive-foreground));
}

.sidebar-groups__content {
  padding-inline: 10px 4px;
}

.sidebar-groups__empty {
  color: hsl(var(--muted-foreground));
  font-size: 12px;
  padding-block: 4px 10px;
  padding-inline: 8px;
}

.sidebar-groups__item {
  position: relative;
}

.sidebar-groups__remove-item {
  position: absolute;
  top: 50%;
  inset-inline-end: 4px;
  opacity: 0;
  transform: translateY(-50%);
}

.sidebar-groups__item:hover .sidebar-groups__remove-item,
.sidebar-groups__remove-item:focus-visible {
  opacity: 1;
}

.sidebar-groups__new {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 7px;
  border: 1px dashed hsl(var(--border));
  border-radius: var(--radius-sm);
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  font-size: 12px;
  gap: 6px;
  transition: color var(--motion-quick) var(--motion-ease), border-color var(--motion-quick) var(--motion-ease);
}

.sidebar-groups__new:hover {
  border-color: hsl(var(--primary) / 60%);
  color: hsl(var(--foreground));
}
</style>
