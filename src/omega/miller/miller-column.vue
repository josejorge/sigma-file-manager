<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: miller-column.vue
Description: One column: a folder's items, with a highlight that slides to the item on the current path.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import {
  computed, nextTick, onBeforeUnmount, onMounted, ref, watch,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { ChevronRightIcon } from '@lucide/vue';
import { useElementSize } from '@vueuse/core';
import { registerDropContainer, unregisterDropContainer } from '@/composables/use-drop-target-registry';
import FileBrowserEntryIcon from '@/modules/navigator/components/file-browser/file-browser-entry-icon.vue';
import type { DirEntry } from '@/types/dir-entry';
import { normalizePathForComparison } from '@/utils/file-operation-paths';
import { getPathDisplayName } from '@/utils/normalize-path';
import { getRowWindow } from './column-paths';
import { useFolderEntries } from './use-folder-entries';

/** Must match the row height in the styles below. */
const ROW_HEIGHT = 32;
const EXTRA_ROWS = 8;
const ICON_SIZE = 18;

const props = defineProps<{
  path: string;
  /** The item of this column that leads to the current folder. */
  activePath?: string;
}>();

const emit = defineEmits<{
  open: [entry: DirEntry];
}>();

const { t } = useI18n();
const { entries, isLoaded, hasError } = useFolderEntries(props.path);

const columnRef = ref<HTMLElement | null>(null);
const listRef = ref<HTMLElement | null>(null);
const scrollTop = ref(0);
const { height: listHeight } = useElementSize(listRef);

const rowWindow = computed(() => getRowWindow(
  scrollTop.value, listHeight.value, ROW_HEIGHT, entries.value.length, EXTRA_ROWS,
));
const visibleRows = computed(() => {
  const { start, end } = rowWindow.value;

  return entries.value.slice(start, end).map((entry, offset) => ({
    entry,
    top: (start + offset) * ROW_HEIGHT,
  }));
});
const activeIndex = computed(() => {
  if (!props.activePath) {
    return -1;
  }

  const activePath = normalizePathForComparison(props.activePath);

  return entries.value.findIndex(entry => normalizePathForComparison(entry.path) === activePath);
});

/** Keeps the highlighted item in view, but doesn't move the list when it already is. */
async function revealActiveItem() {
  await nextTick();
  const list = listRef.value;

  if (!list || activeIndex.value < 0) {
    return;
  }

  const top = activeIndex.value * ROW_HEIGHT;

  if (top < list.scrollTop || top + ROW_HEIGHT > list.scrollTop + list.clientHeight) {
    list.scrollTop = top - (list.clientHeight - ROW_HEIGHT) / 2;
  }
}

watch([activeIndex, isLoaded], revealActiveItem, { immediate: true });

// Lets the user drop files on the folders in this column.
let dropContainerId: number | null = null;

onMounted(() => {
  dropContainerId = registerDropContainer({
    componentRef: columnRef,
    entriesContainerRef: listRef,
  });
});

onBeforeUnmount(() => {
  if (dropContainerId !== null) {
    unregisterDropContainer(dropContainerId);
  }
});
</script>

<template>
  <section
    ref="columnRef"
    class="miller-column"
    :aria-label="getPathDisplayName(props.path, t)"
  >
    <header
      class="miller-column__header"
      :title="props.path"
    >
      {{ getPathDisplayName(props.path, t) }}
    </header>
    <div
      ref="listRef"
      class="miller-column__list"
      @scroll.passive="scrollTop = ($event.target as HTMLElement).scrollTop"
    >
      <p
        v-if="isLoaded && entries.length === 0"
        class="miller-column__note"
      >
        {{ hasError ? t('omega.miller.unreadable') : t('omega.miller.empty') }}
      </p>
      <div
        class="miller-column__rows"
        :style="{ height: `${entries.length * ROW_HEIGHT}px` }"
      >
        <span
          v-if="activeIndex >= 0"
          class="miller-column__highlight"
          :style="{ transform: `translateY(${activeIndex * ROW_HEIGHT}px)` }"
        />
        <button
          v-for="row in visibleRows"
          :key="row.entry.path"
          type="button"
          class="miller-column__row"
          :class="{ 'miller-column__row--hidden-item': row.entry.is_hidden }"
          :style="{ transform: `translateY(${row.top}px)` }"
          :title="row.entry.name"
          :aria-current="row.top === activeIndex * ROW_HEIGHT || undefined"
          :data-entry-path="row.entry.path"
          :data-drop-target="row.entry.is_dir || undefined"
          @click="emit('open', row.entry)"
        >
          <FileBrowserEntryIcon
            class="miller-column__icon"
            :entry="row.entry"
            :size="ICON_SIZE"
          />
          <span class="miller-column__name">{{ row.entry.name }}</span>
          <ChevronRightIcon
            v-if="row.entry.is_dir"
            class="miller-column__chevron"
            :size="14"
          />
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.miller-column {
  display: flex;
  width: var(--miller-column-width);
  min-height: 0;
  flex-direction: column;
  flex-shrink: 0;
  border-right: 1px solid hsl(var(--border) / 60%);
}

.miller-column__header {
  overflow: hidden;
  flex-shrink: 0;
  padding: 10px 14px;
  color: hsl(var(--muted-foreground));
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.miller-column__list {
  overflow: hidden auto;
  min-height: 0;
  flex: 1;
  padding: 0 6px;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
}

.miller-column__rows {
  position: relative;
}

.miller-column__highlight,
.miller-column__row {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 32px;
  border-radius: var(--radius-sm);
}

/* The path glows in the colors of the live background and slides to its new place. */
.miller-column__highlight {
  background: linear-gradient(90deg, color-mix(in srgb, var(--miller-color-a) 18%, transparent), color-mix(in srgb, var(--miller-color-b) 42%, transparent));
  box-shadow: inset 2px 0 0 var(--miller-color-a), 0 0 18px -6px var(--miller-color-b);
  transition: transform var(--motion-layout) var(--motion-ease);
}

.miller-column__row {
  display: flex;
  align-items: center;
  padding: 0 6px 0 10px;
  color: hsl(var(--foreground));
  font-size: 13px;
  gap: 8px;
  outline: none;
  text-align: left;
}

.miller-column__row:hover {
  background-color: hsl(var(--foreground) / 7%);
}

.miller-column__row:focus-visible {
  box-shadow: inset 0 0 0 2px hsl(var(--ring) / 60%);
}

.miller-column__row[data-drag-over] {
  background-color: color-mix(in srgb, var(--miller-color-b) 40%, transparent);
  box-shadow: inset 0 0 0 1px var(--miller-color-b);
}

.miller-column__row--hidden-item {
  opacity: 0.6;
}

.miller-column__icon {
  flex-shrink: 0;
}

.miller-column__name {
  overflow: hidden;
  min-width: 0;
  flex: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.miller-column__chevron {
  flex-shrink: 0;
  opacity: 0.35;
  transition: transform var(--motion-quick) var(--motion-ease), opacity var(--motion-quick) var(--motion-ease);
}

.miller-column__row:hover .miller-column__chevron,
.miller-column__row[aria-current] .miller-column__chevron {
  opacity: 1;
  transform: translateX(2px);
}

.miller-column__note {
  padding: 12px 10px;
  color: hsl(var(--muted-foreground));
  font-size: 13px;
}
</style>
