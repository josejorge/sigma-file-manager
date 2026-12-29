<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: pane-preview.vue
Description: Adds a preview of the selected item to a pane, below the list or beside it in wide panes.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useElementSize } from '@vueuse/core';
import { useFileBrowserContext } from '@/modules/navigator/components/file-browser/composables/use-file-browser-context';
import { formatBytes } from '@/modules/navigator/components/file-browser/utils';
import InfoPanelPreview from '@/modules/navigator/components/info-panel/info-panel-preview.vue';
import { clampPreviewShare } from './settings';
import { usePanesStore } from './store';

/** Below this, a preview beside the list would leave too little of the list. */
const MIN_WIDTH_BESIDE = 720;
/** Panes that are this much wider than high have more room at the side. */
const WIDE_PANE_RATIO = 1.5;

const props = defineProps<{
  /** False for search results and file dialogs. */
  enabled: boolean;
}>();

const { t } = useI18n();
const ctx = useFileBrowserContext();
const store = usePanesStore();

const rootRef = ref<HTMLElement | null>(null);
const isResizing = ref(false);
const { width, height } = useElementSize(rootRef);

const isShown = computed(() => props.enabled && store.isLoaded && store.settings.preview);
const isBeside = computed(() => width.value >= MIN_WIDTH_BESIDE && width.value > height.value * WIDE_PANE_RATIO);

/**
 * Selecting in one pane clears the selection of the other. Each pane keeps showing its last file,
 * so two files can be compared, until that file is no longer in the folder shown.
 */
const lastPath = ref<string | null>(null);
const entry = computed(() => (
  ctx.selectedEntries.value.at(-1)
  ?? ctx.entries.value.find(({ path }) => path === lastPath.value)
  ?? null
));

watch(() => ctx.selectedEntries.value.at(-1)?.path, (path) => {
  if (path) {
    lastPath.value = path;
  }
}, { immediate: true });

function startResize(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement;
  const area = rootRef.value?.getBoundingClientRect();

  if (!area) {
    return;
  }

  const { right, bottom } = area;

  function resize(moveEvent: PointerEvent) {
    const share = isBeside.value
      ? (right - moveEvent.clientX) / width.value
      : (bottom - moveEvent.clientY) / height.value;
    store.update({ previewShare: clampPreviewShare(share * 100) });
  }

  function stop() {
    isResizing.value = false;
    handle.removeEventListener('pointermove', resize);
    handle.removeEventListener('lostpointercapture', stop);
  }

  isResizing.value = true;
  handle.setPointerCapture(event.pointerId);
  handle.addEventListener('pointermove', resize);
  handle.addEventListener('lostpointercapture', stop);
}
</script>

<template>
  <div
    ref="rootRef"
    class="pane-preview"
    :class="{
      'pane-preview--beside': isBeside,
      'pane-preview--resizing': isResizing,
    }"
    :style="{ '--pane-preview-share': `${store.settings.previewShare}%` }"
  >
    <div class="pane-preview__content">
      <slot />
    </div>
    <Transition name="pane-preview-slide">
      <aside
        v-if="isShown"
        class="pane-preview__panel"
      >
        <div
          class="pane-preview__resizer"
          :title="t('omega.panes.resizePreview')"
          @pointerdown.prevent="startResize"
        />
        <div class="pane-preview__media">
          <Transition name="pane-preview-swap">
            <InfoPanelPreview
              :key="entry?.path ?? ''"
              class="pane-preview__item"
              :selected-entry="entry"
            />
          </Transition>
        </div>
        <footer class="pane-preview__caption">
          <template v-if="entry">
            <span
              class="pane-preview__name"
              :title="entry.name"
            >{{ entry.name }}</span>
            <span v-if="entry.is_file">{{ formatBytes(entry.size) }}</span>
          </template>
          <template v-else>
            {{ t('omega.panes.previewHint') }}
          </template>
        </footer>
      </aside>
    </Transition>
  </div>
</template>

<style scoped>
.pane-preview {
  display: flex;
  overflow: hidden;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.pane-preview--beside {
  flex-direction: row;
}

.pane-preview__content {
  display: flex;
  overflow: hidden;
  min-width: 0;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.pane-preview__panel {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 0 0 var(--pane-preview-share);
  flex-direction: column;
  padding: 8px;
  border-top: 1px solid hsl(var(--border) / 60%);
  gap: 6px;
}

.pane-preview--beside > .pane-preview__panel {
  border-top: none;
  border-left: 1px solid hsl(var(--border) / 60%);
}

.pane-preview__media {
  position: relative;
  overflow: hidden;
  min-height: 0;
  flex: 1;
  border-radius: var(--radius-sm);
}

/* A preview that shows a PDF would swallow the pointer while resizing. */
.pane-preview--resizing .pane-preview__media {
  pointer-events: none;
}

.pane-preview__item {
  position: absolute;
  inset: 0;
}

/* A pane can be very narrow or flat, so always show the whole picture. */
.pane-preview__item :deep(.info-panel-preview__image),
.pane-preview__item :deep(.info-panel-preview__video) {
  object-fit: contain;
}

.pane-preview__item :deep(.info-panel-preview__media-fit-toggle) {
  display: none;
}

.pane-preview__caption {
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  color: hsl(var(--muted-foreground));
  font-size: 12px;
  gap: 12px;
  white-space: nowrap;
}

.pane-preview__name {
  overflow: hidden;
  color: hsl(var(--foreground));
  text-overflow: ellipsis;
}

.pane-preview__resizer {
  position: absolute;
  z-index: 6;
  top: -4px;
  right: 0;
  left: 0;
  height: 8px;
  cursor: row-resize;
  touch-action: none;
}

.pane-preview--beside .pane-preview__resizer {
  width: 8px;
  height: auto;
  cursor: col-resize;
  inset: 0 auto 0 -4px;
}

.pane-preview__resizer::after {
  position: absolute;
  background-color: hsl(var(--primary));
  content: "";
  inset: 3px 0;
  opacity: 0;
  transition: opacity var(--motion-standard) var(--motion-ease);
}

.pane-preview--beside .pane-preview__resizer::after {
  inset: 0 3px;
}

.pane-preview__resizer:hover::after,
.pane-preview--resizing .pane-preview__resizer::after {
  opacity: 0.6;
}

.pane-preview-slide-enter-active,
.pane-preview-slide-leave-active {
  transition: flex-basis var(--motion-layout) var(--motion-ease), opacity var(--motion-layout) var(--motion-ease);
}

.pane-preview-slide-enter-from,
.pane-preview-slide-leave-to {
  flex-basis: 0;
  opacity: 0;
}

.pane-preview-swap-enter-active,
.pane-preview-swap-leave-active {
  transition: transform var(--motion-layout) var(--motion-ease), opacity var(--motion-layout) var(--motion-ease);
}

.pane-preview-swap-enter-from {
  opacity: 0;
  transform: scale(0.96);
}

.pane-preview-swap-leave-to {
  opacity: 0;
}
</style>
