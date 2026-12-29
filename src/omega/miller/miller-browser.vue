<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: miller-browser.vue
Description: Puts parent columns before the current folder and a peek column after it.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.2.0
-->

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { refDebounced, useElementSize } from '@vueuse/core';
import { useFileBrowserContext } from '@/modules/navigator/components/file-browser/composables/use-file-browser-context';
import { useLiveBackgroundStore } from '@/omega/live-background/store';
import FolderPicture from '@/omega/panes/folder-picture.vue';
import { useEntryMotion } from '@/omega/motion/use-entry-motion';
import { useFolderTransition } from '@/omega/theme-studio/use-folder-transition';
import type { DirEntry } from '@/types/dir-entry';
import { arePathsEquivalent } from '@/utils/file-operation-paths';
import { getParentPath } from '@/utils/normalize-path';
import { fitColumns, getColumnPaths } from './column-paths';
import MillerColumn from './miller-column.vue';
import { clampColumnWidth } from './settings';
import { useMillerStore } from './store';

/** The current folder always keeps this much room. Narrow panes show fewer columns. */
const MIN_CONTENT_WIDTH = 340;
/** Long enough to double-click a folder before the peek column takes some of its room. */
const PEEK_DELAY_MS = 280;
/** Columns move when a folder opens. The rest of a double-click must not hit what moved there. */
const IGNORE_CLICKS_MS = 400;

const props = defineProps<{
  /** False for search results and file dialogs, which show only the current list. */
  enabled: boolean;
  /** Everything in the open folder, hidden files too. */
  allEntries: DirEntry[] | undefined;
}>();

const emit = defineEmits<{
  /** A file in another folder: go there and select it. */
  reveal: [folder: string, path: string];
}>();

const { t } = useI18n();
const ctx = useFileBrowserContext();
const store = useMillerStore();
const liveBackgroundStore = useLiveBackgroundStore();

const rootRef = ref<HTMLElement | null>(null);
const currentRef = ref<HTMLElement | null>(null);
const columnsRef = ref<HTMLElement | null>(null);
const { width: totalWidth } = useElementSize(rootRef);

const isReady = computed(() => props.enabled && store.isLoaded);
const columnPaths = computed(() => (
  isReady.value && store.settings.columns ? getColumnPaths(ctx.currentPath.value) : []
));
const spareWidth = computed(() => totalWidth.value - MIN_CONTENT_WIDTH);
/**
 * Room that the parent columns leave for the peek column, even while it is closed. Otherwise the
 * list would move sideways on every selection, and clicks would land on something else.
 */
const peekWidth = computed(() => (
  isReady.value && store.settings.peek && spareWidth.value >= store.settings.columnWidth * 2
    ? store.settings.columnWidth
    : 0
));

/** What the peek column shows now. */
const shownPeek = ref<string | null>(null);

function isInFolder(entry: DirEntry, folder: string) {
  return arePathsEquivalent(getParentPath(entry.path) ?? '', folder);
}

const selectedFolder = computed(() => {
  const selected = ctx.selectedEntries.value;
  const [entry] = selected;
  const shown = shownPeek.value;

  if (peekWidth.value <= 0 || !entry) {
    return null;
  }

  // Selecting something inside the peek column must not close it.
  if (shown && selected.every(item => isInFolder(item, shown))) {
    return shown;
  }

  // Folders that are selected in a parent column are not part of the open folder.
  return selected.length === 1 && entry.is_dir && !entry.trash_metadata
    && ctx.entries.value.some(item => item.path === entry.path)
    ? entry.path
    : null;
});
const settledFolder = refDebounced(selectedFolder, PEEK_DELAY_MS);
/** Hides at once, but waits before it shows another folder. */
const peekPath = computed(() => (
  selectedFolder.value === settledFolder.value ? selectedFolder.value : null
));

watch(peekPath, (path) => {
  shownPeek.value = path;
}, { flush: 'sync' });

const columnFit = computed(() => fitColumns(
  spareWidth.value - peekWidth.value, store.settings.columnWidth, columnPaths.value.length,
));
const columnsWidth = computed(() => columnFit.value.count * columnFit.value.width);

const colorStyle = computed(() => ({
  '--miller-column-width': `${store.settings.columnWidth}px`,
  '--miller-color-a': liveBackgroundStore.colors[0],
  '--miller-color-b': liveBackgroundStore.colors[1],
}));

useFolderTransition(currentRef);
useEntryMotion(currentRef, () => props.allEntries);

let lastMovedAt = 0;

watch(ctx.currentPath, () => {
  lastMovedAt = performance.now();
});

function openEntry(entry: DirEntry) {
  if (performance.now() - lastMovedAt < IGNORE_CLICKS_MS) {
    return;
  }

  if (entry.is_dir) {
    void ctx.navigateToPath(entry.path);
    return;
  }

  const folder = getParentPath(entry.path);

  if (folder) {
    emit('reveal', folder, entry.path);
  }
}

// The closest parents matter most, so those stay in view when not all columns fit.
watch([columnPaths, columnsWidth], async () => {
  await nextTick();
  columnsRef.value?.scrollTo({
    left: columnsRef.value.scrollWidth,
    behavior: 'smooth',
  });
}, { immediate: true });

function startResize(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement;
  const startX = event.clientX;
  const startWidth = store.settings.columnWidth;

  function resize(moveEvent: PointerEvent) {
    store.update({ columnWidth: clampColumnWidth(startWidth + moveEvent.clientX - startX) });
  }

  function stop() {
    handle.removeEventListener('pointermove', resize);
    handle.removeEventListener('lostpointercapture', stop);
  }

  handle.setPointerCapture(event.pointerId);
  handle.addEventListener('pointermove', resize);
  handle.addEventListener('lostpointercapture', stop);
}
</script>

<template>
  <div
    ref="rootRef"
    class="miller-browser"
    :style="colorStyle"
  >
    <FolderPicture
      v-if="props.enabled"
      :entries="props.allEntries"
    />
    <div
      v-if="columnPaths.length > 0 && columnsWidth > 0"
      class="miller-browser__parents"
      :style="{
        '--miller-column-width': `${columnFit.width}px`,
        'width': `${columnsWidth}px`,
      }"
    >
      <div
        ref="columnsRef"
        class="miller-browser__columns"
      >
        <TransitionGroup name="miller-slide">
          <MillerColumn
            v-for="(path, index) in columnPaths"
            :key="path"
            :path="path"
            :active-path="columnPaths[index + 1] ?? ctx.currentPath.value"
            @open="openEntry"
          />
        </TransitionGroup>
      </div>
      <div
        class="miller-browser__resizer"
        :title="t('omega.miller.resize')"
        @pointerdown.prevent="startResize"
      />
    </div>

    <div
      ref="currentRef"
      class="miller-browser__current"
    >
      <slot />
    </div>

    <Transition name="miller-peek">
      <div
        v-if="peekPath"
        class="miller-browser__peek"
      >
        <MillerColumn
          :key="peekPath"
          :path="peekPath"
          @open="openEntry"
        />
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.miller-browser {
  position: relative;

  /* Keeps the folder picture above the pane but below the files. */
  z-index: 0;
  display: flex;
  overflow: hidden;
  min-height: 0;
  flex: 1;
}

.miller-browser__parents {
  position: relative;
  display: flex;
  min-height: 0;
  flex-shrink: 0;
  transition: width var(--motion-layout) var(--motion-ease);
}

.miller-browser__columns {
  position: relative;
  display: flex;
  overflow: auto hidden;
  width: 100%;
  min-height: 0;
  scrollbar-width: thin;
}

.miller-browser__resizer {
  position: absolute;
  z-index: 6;
  top: 0;
  right: -3px;
  bottom: 0;
  width: 7px;
  cursor: col-resize;
  touch-action: none;
}

.miller-browser__resizer::after {
  position: absolute;
  background: linear-gradient(transparent, var(--miller-color-b), transparent);
  content: "";
  inset: 0 3px;
  opacity: 0;
  transition: opacity var(--motion-standard) var(--motion-ease);
}

.miller-browser__resizer:hover::after,
.miller-browser__resizer:active::after {
  opacity: 1;
}

.miller-browser__current {
  display: flex;
  overflow: hidden;
  min-width: 0;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.miller-browser__peek {
  display: flex;
  overflow: hidden;
  width: var(--miller-column-width);
  min-height: 0;
  flex-shrink: 0;
  border-left: 1px solid hsl(var(--border) / 60%);
}

.miller-slide-enter-active,
.miller-slide-leave-active,
.miller-slide-move {
  transition: transform calc(var(--motion-layout) * 1.5) var(--motion-ease), opacity calc(var(--motion-layout) * 1.5) var(--motion-ease);
}

.miller-slide-enter-from,
.miller-slide-leave-to {
  opacity: 0;
  transform: translateX(60px);
}

.miller-slide-leave-active {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
}

.miller-peek-enter-active,
.miller-peek-leave-active {
  transition: width var(--motion-layout) var(--motion-ease), opacity var(--motion-layout) var(--motion-ease);
}

.miller-peek-enter-from,
.miller-peek-leave-to {
  width: 0;
  opacity: 0;
}
</style>
