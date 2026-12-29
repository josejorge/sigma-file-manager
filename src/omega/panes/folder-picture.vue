<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: folder-picture.vue
Description: Shows a folder's own picture or video (folder.jpg, folder.mp4…) behind its pane.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { convertFileSrc } from '@tauri-apps/api/core';
import type { DirEntry } from '@/types/dir-entry';
import { findFolderPicture } from './folder-picture';
import { usePanesStore } from './store';

const props = defineProps<{
  /** Everything in the open folder, hidden files too. Undefined while it loads. */
  entries: DirEntry[] | undefined;
}>();

const store = usePanesStore();
/** Stays the same while the next folder loads, so one picture fades into the other. */
const shownEntries = shallowRef<DirEntry[]>([]);

watch(() => props.entries, (newEntries) => {
  if (newEntries) {
    shownEntries.value = newEntries;
  }
}, { immediate: true });

const picture = computed(() => {
  const found = store.isLoaded && store.settings.folderPictures ? findFolderPicture(shownEntries.value) : null;

  return found && {
    ...found,
    // The time makes a replaced file show up at once.
    url: `${convertFileSrc(found.path)}?v=${found.modifiedTime}`,
  };
});
</script>

<template>
  <Transition name="folder-picture">
    <div
      v-if="picture"
      :key="picture.url"
      class="folder-picture"
      :style="{ '--folder-picture-strength': store.settings.folderPictureStrength / 100 }"
    >
      <video
        v-if="picture.isVideo"
        :src="picture.url"
        autoplay
        loop
        muted
        playsinline
      />
      <img
        v-else
        :src="picture.url"
        alt=""
      >
    </div>
  </Transition>
</template>

<style scoped>
.folder-picture {
  position: absolute;
  z-index: -1;
  overflow: hidden;
  inset: 0;
  opacity: var(--folder-picture-strength);
  pointer-events: none;
}

.folder-picture img,
.folder-picture video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* Keeps names readable on bright pictures. */
.folder-picture::after {
  position: absolute;
  background: linear-gradient(hsl(var(--background) / 25%), hsl(var(--background) / 55%));
  content: "";
  inset: 0;
}

.folder-picture-enter-active,
.folder-picture-leave-active {
  transition: opacity calc(var(--motion-layout) * 2.5) var(--motion-ease), transform calc(var(--motion-layout) * 2.5) var(--motion-ease);
}

.folder-picture-enter-from,
.folder-picture-leave-to {
  opacity: 0;
}

.folder-picture-enter-from {
  transform: scale(1.06);
}
</style>
