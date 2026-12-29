<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: live-background.vue
Description: Animated layer behind the whole app: a shader, or the user's own image or video.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 2.0.0
-->

<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue';
import { MediaCrossfade } from '@/components/ui/media-crossfade';
import { useBackgroundMedia } from '@/modules/home/composables/use-background-media';
import { useDisplayMedia } from '@/modules/home/composables/use-display-media';
import { readMediaPalette } from '@/omega/theme-studio/media-palette';
import { useAppStateStore } from '@/stores/runtime/app-state';
import { createLiveBackgroundMediaTarget } from './media-target';
import ShaderCanvas from './shader-canvas.vue';
import { useLiveBackgroundStore } from './store';
import './glass.css';

const store = useLiveBackgroundStore();
const appStateStore = useAppStateStore();

const settings = computed(() => store.shown);
const isEnabled = computed(() => store.isLoaded && settings.value.enabled);
/** Null while the user's own media plays. */
const shaderEffect = computed(() => (settings.value.effect === 'media' ? null : settings.value.effect));
const isPaused = computed(() => settings.value.pauseWhenIdle && appStateStore.isUserIdle);

const mediaTarget = createLiveBackgroundMediaTarget();
const { resolveMediaSelection } = useBackgroundMedia(mediaTarget);
const { displayUrl, displayType, markMediaUnusable } = useDisplayMedia(() => {
  return isEnabled.value && !shaderEffect.value
    ? resolveMediaSelection(mediaTarget.getSelection(), mediaTarget.selectionOptions)?.item ?? null
    : null;
});

// Lets the accent color follow the user's own picture or video.
watch([displayUrl, displayType], async ([url, type]) => {
  const colors = url ? await readMediaPalette(url, type === 'video') : undefined;

  // Another picture may have been chosen meanwhile.
  if (url === displayUrl.value) {
    store.mediaColors = colors ?? null;
  }
}, { immediate: true });

// glass.css makes the panels see-through while these are set.
watch([isEnabled, () => settings.value.panelOpacity], ([enabled, panelOpacity]) => {
  const root = document.documentElement;
  root.toggleAttribute('data-omega-glass', enabled);
  root.style.setProperty('--omega-panel-opacity', `${panelOpacity}%`);
}, { immediate: true });

onBeforeUnmount(() => {
  document.documentElement.removeAttribute('data-omega-glass');
});
</script>

<template>
  <Transition name="live-background">
    <div
      v-if="isEnabled"
      class="live-background"
      :style="{ '--live-background-softness': `${settings.softness}px` }"
      aria-hidden="true"
    >
      <ShaderCanvas
        v-if="shaderEffect"
        :effect="shaderEffect"
        :paused="isPaused"
      />
      <MediaCrossfade
        v-else
        :src="displayUrl"
        :type="displayType"
        media-class="live-background__media"
        :paused="isPaused"
        @error="markMediaUnusable"
      />
    </div>
  </Transition>
</template>

<style>
.live-background {
  position: fixed;
  z-index: -1;
  overflow: hidden;
  inset: 0;
  pointer-events: none;
}

.live-background .shader-canvas,
.live-background__media {
  display: block;
  width: 100%;
  height: 100%;
  filter: blur(var(--live-background-softness));
  object-fit: cover;
}

.live-background-enter-active,
.live-background-leave-active {
  transition: opacity 900ms ease;
}

.live-background-enter-from,
.live-background-leave-to {
  opacity: 0;
}
</style>
