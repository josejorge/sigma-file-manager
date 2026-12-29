<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: miller-column.vue
Description: One column: a folder's items, which can be opened, selected and dragged, with a highlight on the path.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 3.0.0
-->

<script setup lang="ts">
import {
  computed, nextTick, ref, toRef, watch,
} from 'vue';
import { useI18n } from 'vue-i18n';
import { ChevronRightIcon } from '@lucide/vue';
import { useElementSize, watchDebounced } from '@vueuse/core';
import { ContextMenu, ContextMenuTrigger } from '@/components/ui/context-menu';
import { useFileBrowserContext } from '@/modules/navigator/components/file-browser/composables/use-file-browser-context';
import { useFileBrowserDrag } from '@/modules/navigator/components/file-browser/composables/use-file-browser-drag';
import FileBrowserContextMenu from '@/modules/navigator/components/file-browser/file-browser-context-menu.vue';
import FileBrowserEntryIcon from '@/modules/navigator/components/file-browser/file-browser-entry-icon.vue';
import { createBackgroundContextMenuState } from '@/modules/navigator/components/file-browser/utils/file-browser-background-context-menu';
import { formatShortAge } from '@/omega/file-views/details';
import EntryDetails from '@/omega/file-views/entry-details.vue';
import EntryVisual from '@/omega/file-views/entry-visual.vue';
import { getItemsInView, layoutColumn } from '@/omega/file-views/row-layout';
import { useFileViewsStore } from '@/omega/file-views/store';
import { playFileEntrance } from '@/omega/motion/file-entrance';
import { getAgeGroup } from '@/omega/panes/age-group';
import { useClipboardStore } from '@/stores/runtime/clipboard';
import { useItemCountsStore } from '@/stores/runtime/item-counts';
import type { DirEntry } from '@/types/dir-entry';
import { normalizePathForComparison } from '@/utils/file-operation-paths';
import { getPathDisplayName } from '@/utils/normalize-path';
import { getClickedSelection } from './column-selection';
import { useFolderEntries } from './use-folder-entries';

/** Drawn above and below what is in view, so quick scrolling shows no gaps. */
const EXTRA_HEIGHT = 280;
const COUNT_DELAY_MS = 150;
const ICON_SIZE = 18;

const props = defineProps<{
  path: string;
  /** The item of this column that leads to the current folder. */
  activePath?: string;
}>();

const emit = defineEmits<{
  open: [entry: DirEntry];
}>();

const { t, locale } = useI18n();
const fileViewsStore = useFileViewsStore();
const itemCountsStore = useItemCountsStore();
const clipboardStore = useClipboardStore();
/** The pane around this column. They share one selection, so its menus, shortcuts and dialogs work here too. */
const ctx = useFileBrowserContext();
const { entries, isLoaded, hasError } = useFolderEntries(props.path);

const columnRef = ref<HTMLElement | null>(null);
const listRef = ref<HTMLElement | null>(null);
const scrollTop = ref(0);
const { width: listWidth, height: listHeight } = useElementSize(listRef);

const view = computed(() => fileViewsStore.settings.columns);
const layout = computed(() => layoutColumn(
  entries.value, view.value, fileViewsStore.settings.thumbnailSize, listWidth.value,
));
const visibleRows = computed(() => (
  getItemsInView(layout.value, scrollTop.value, listHeight.value, EXTRA_HEIGHT).map(item => ({
    ...item,
    entry: item.look.hasDetails ? itemCountsStore.mergeEntry(item.entry) : item.entry,
    style: {
      top: `${item.top}px`,
      left: `${item.left}%`,
      width: `${item.width}%`,
      height: `${item.height}px`,
    },
  }))
));

// The second line of a folder says how many items it has.
watchDebounced(
  () => visibleRows.value.filter(row => row.look.hasDetails && row.entry.is_dir).map(row => row.entry.path),
  (paths, oldPaths) => {
    if (paths.length > 0 && paths.join('|') !== oldPaths?.join('|')) {
      void itemCountsStore.requestItemCountsBatch(paths);
    }
  },
  {
    debounce: COUNT_DELAY_MS,
    immediate: true,
  },
);

const activeIndex = computed(() => {
  if (!props.activePath) {
    return -1;
  }

  const activePath = normalizePathForComparison(props.activePath);

  return entries.value.findIndex(entry => normalizePathForComparison(entry.path) === activePath);
});

const activeItem = computed(() => layout.value.items[activeIndex.value]);

/** Keeps the highlighted item in view, but doesn't move the list when it already is. */
async function revealActiveItem() {
  await nextTick();
  const list = listRef.value;

  if (!list || !activeItem.value) {
    return;
  }

  const { top, height } = activeItem.value;

  if (top < list.scrollTop || top + height > list.scrollTop + list.clientHeight) {
    list.scrollTop = top - (list.clientHeight - height) / 2;
  }
}

watch([activeIndex, isLoaded, view], revealActiveItem, { immediate: true });

watch(isLoaded, async () => {
  await nextTick();
  playFileEntrance(listRef.value, '.miller-column__row');
});

/** Files can be dragged out of this column, and dropped on its folders or its empty space. */
const {
  isDragging,
  isCrossPaneTarget: isDropTarget,
  handleDragMouseDown,
} = useFileBrowserDrag({
  selectedEntries: ctx.selectedEntries,
  currentPath: toRef(props, 'path'),
  componentRef: columnRef,
  entriesContainerRef: listRef,
  isEntrySelected: ctx.isEntrySelected,
  replaceSelection: entry => ctx.setSelection([entry]),
  onDrop: ctx.dropEntries,
  fallbackDropHandler: ctx.dropEntries,
});

const cutPaths = computed(() => new Set(
  clipboardStore.clipboardType === 'move' ? clipboardStore.clipboardItems.map(item => item.path) : [],
));

/** Where a range starts: the item that was selected last by hand. */
let rangeStart: DirEntry | undefined;
let wasDragged = false;

watch(isDragging, (isActive) => {
  wasDragged ||= isActive;
});

function pressRow(entry: DirEntry, event: MouseEvent) {
  wasDragged = false;
  handleDragMouseDown(entry, event);
}

/** A click opens. With Ctrl or Shift it selects. */
function clickRow(entry: DirEntry, event: MouseEvent) {
  // Dropped where it was picked up.
  if (wasDragged) {
    return;
  }

  const isToggle = event.ctrlKey || event.metaKey;

  if (!isToggle && !event.shiftKey) {
    emit('open', entry);
    return;
  }

  ctx.setSelection(getClickedSelection({
    selected: ctx.selectedEntries.value,
    entries: entries.value,
    entry,
    rangeStart: event.shiftKey ? rangeStart : undefined,
    isToggle,
  }));

  if (!event.shiftKey || !rangeStart) {
    rangeStart = entry;
  }
}

/** On an item, the menu is about the selection. On empty space, it is about the folder of this column. */
function prepareMenu(event: MouseEvent) {
  const path = (event.target as Element).closest('[data-entry-path]')?.getAttribute('data-entry-path');
  const entry = entries.value.find(item => item.path === path);

  if (entry) {
    rangeStart = entry;
    ctx.handleEntryContextMenu(entry);
  }
  else {
    ctx.contextMenu.value = createBackgroundContextMenuState(props.path);
  }
}
</script>

<template>
  <section
    ref="columnRef"
    class="miller-column"
    :class="[`miller-column--${view}`, { 'miller-column--drop-target': isDropTarget }]"
    :aria-label="getPathDisplayName(props.path, t)"
  >
    <header
      class="miller-column__header"
      :title="props.path"
    >
      {{ getPathDisplayName(props.path, t) }}
    </header>
    <ContextMenu>
      <ContextMenuTrigger as-child>
        <div
          ref="listRef"
          class="miller-column__list"
          @contextmenu="prepareMenu"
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
            :style="{ height: `${layout.height}px` }"
          >
            <span
              v-if="activeItem"
              class="miller-column__highlight"
              :style="{
                transform: `translateY(${activeItem.top}px)`,
                left: `${activeItem.left}%`,
                width: `${activeItem.width}%`,
                height: `${activeItem.height}px`,
              }"
            />
            <button
              v-for="row in visibleRows"
              :key="row.entry.path"
              type="button"
              class="miller-column__row"
              :class="{
                'miller-column__row--hidden-item': row.entry.is_hidden,
                'miller-column__row--selected': ctx.isEntrySelected(row.entry),
                'miller-column__row--cut': cutPaths.has(row.entry.path),
              }"
              :style="row.style"
              :title="row.entry.name"
              :aria-current="row.entry.path === activeItem?.entry.path || undefined"
              :data-entry-path="row.entry.path"
              :data-drop-target="row.entry.is_dir || undefined"
              @mousedown="pressRow(row.entry, $event)"
              @dragstart.prevent
              @click="clickRow(row.entry, $event)"
            >
              <EntryVisual
                v-if="row.look.hasDetails || row.look.thumbnail > 0"
                :entry="row.entry"
                :size="row.look.thumbnail"
                :hide-stripe="!row.look.hasDetails"
              />
              <FileBrowserEntryIcon
                v-else
                class="miller-column__icon"
                :entry="row.entry"
                :size="ICON_SIZE"
              />
              <span
                v-if="row.look.hasDetails"
                class="miller-column__lines"
              >
                <span class="miller-column__name">{{ row.entry.name }}</span>
                <EntryDetails
                  :entry="row.entry"
                  with-age-and-size
                />
              </span>
              <span
                v-else
                class="miller-column__name"
              >{{ row.entry.name }}</span>
              <span
                v-if="view === 'standard'"
                class="omega-details__age"
                :data-omega-age="getAgeGroup(row.entry.modified_time)"
              >{{ formatShortAge(row.entry.modified_time, locale) }}</span>
              <ChevronRightIcon
                v-if="row.entry.is_dir && view !== 'grid'"
                class="miller-column__chevron"
                :size="14"
              />
            </button>
          </div>
        </div>
      </ContextMenuTrigger>
      <FileBrowserContextMenu
        v-if="ctx.contextMenu.value.selectedEntries.length > 0"
        :folder="props.path"
      />
    </ContextMenu>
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

/* The menu around the list would otherwise take away its box, and with it the scrolling. */
.miller-column .miller-column__list {
  display: block;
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
  border-radius: var(--radius-sm);
}

/* The path glows in the colors of the live background and slides to its new place. */
.miller-column__highlight {
  background: linear-gradient(90deg, color-mix(in srgb, var(--miller-color-a) 18%, transparent), color-mix(in srgb, var(--miller-color-b) 42%, transparent));
  box-shadow: inset 2px 0 0 var(--miller-color-a), 0 0 18px -6px var(--miller-color-b);
  transition: transform var(--motion-layout) var(--motion-ease), left var(--motion-layout) var(--motion-ease);
}

.miller-column__lines {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.miller-column__lines .miller-column__name {
  flex: none;
}

.miller-column--grid .miller-column__row {
  flex-direction: column;
  justify-content: center;
  padding: 4px;
  gap: 5px;
}

.miller-column--grid .miller-column__name {
  width: 100%;
  flex: none;
  font-size: 12px;
  text-align: center;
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
  user-select: none;
}

.miller-column__row:hover {
  background-color: hsl(var(--foreground) / 7%);
}

.miller-column__row--selected,
.miller-column__row--selected:hover {
  background-color: hsl(var(--primary) / 20%);
  box-shadow: inset 0 0 0 1px hsl(var(--primary) / 45%);
}

.miller-column__row--cut {
  opacity: 0.5;
}

/* Files dropped here go to the folder of this column. */
.miller-column--drop-target .miller-column__list {
  border-radius: var(--radius-sm);
  background-color: color-mix(in srgb, var(--miller-color-b) 14%, transparent);
  box-shadow: inset 0 0 0 1px var(--miller-color-b);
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
