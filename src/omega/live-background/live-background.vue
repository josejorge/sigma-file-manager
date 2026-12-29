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
Version: 1.0.0
-->

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useEventListener, useMutationObserver } from '@vueuse/core';
import { MediaCrossfade } from '@/components/ui/media-crossfade';
import { useBackgroundMedia } from '@/modules/home/composables/use-background-media';
import { useDisplayMedia } from '@/modules/home/composables/use-display-media';
import { useAppStateStore } from '@/stores/runtime/app-state';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import { createLiveBackgroundMediaTarget } from './media-target';
import { createRenderer } from './renderer';
import type { Renderer, RendererOptions } from './renderer';
import { useLiveBackgroundStore } from './store';
import './glass.css';

const store = useLiveBackgroundStore();
const appStateStore = useAppStateStore();
const workspacesStore = useWorkspacesStore();
const route = useRoute();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const isDark = ref(document.documentElement.classList.contains('dark'));
let renderer: Renderer | null = null;

const settings = computed(() => store.settings);
const isEnabled = computed(() => store.isLoaded && settings.value.enabled);
const isMedia = computed(() => settings.value.effect === 'media');
const isPaused = computed(() => settings.value.pauseWhenIdle && appStateStore.isUserIdle);

const mediaTarget = createLiveBackgroundMediaTarget();
const { resolveMediaSelection } = useBackgroundMedia(mediaTarget);
const { displayUrl, displayType, markMediaUnusable } = useDisplayMedia(() => {
  return isEnabled.value && isMedia.value
    ? resolveMediaSelection(mediaTarget.getSelection(), mediaTarget.selectionOptions)?.item ?? null
    : null;
});

const rendererOptions = computed((): RendererOptions | null => {
  const { effect } = settings.value;

  return effect === 'media'
    ? null
    : {
        effect,
        colors: settings.value.colors,
        speed: settings.value.speed,
        intensity: settings.value.intensity,
        quality: settings.value.quality,
        maxFps: settings.value.maxFps,
        isDark: isDark.value,
      };
});

function destroyRenderer() {
  renderer?.destroy();
  renderer = null;
}

// The canvas only exists while a shader effect is on.
watch(canvasRef, (canvas) => {
  destroyRenderer();

  if (!canvas || !rendererOptions.value) {
    return;
  }

  try {
    renderer = createRenderer(canvas, rendererOptions.value);
    renderer.setPlaying(!isPaused.value);
  }
  catch (error) {
    console.error('The live background could not start:', error);
  }
});

watch(rendererOptions, (options) => {
  if (options) {
    renderer?.setOptions(options);
  }
});

watch(isPaused, paused => renderer?.setPlaying(!paused));

watch([() => route.fullPath, () => workspacesStore.currentTab?.path], () => {
  if (settings.value.reactToNavigation) {
    renderer?.startPulse();
  }
});

useEventListener(window, 'pointermove', (event) => {
  if (settings.value.reactToMouse) {
    renderer?.setMouse(event.clientX / window.innerWidth, 1 - event.clientY / window.innerHeight);
  }
}, { passive: true });

useMutationObserver(document.documentElement, () => {
  isDark.value = document.documentElement.classList.contains('dark');
}, { attributeFilter: ['class'] });

// glass.css makes the panels see-through while these are set.
watch([isEnabled, () => settings.value.panelOpacity], ([enabled, panelOpacity]) => {
  const root = document.documentElement;
  root.toggleAttribute('data-omega-glass', enabled);
  root.style.setProperty('--omega-panel-opacity', `${panelOpacity}%`);
}, { immediate: true });

onBeforeUnmount(() => {
  destroyRenderer();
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
      <MediaCrossfade
        v-if="isMedia"
        :src="displayUrl"
        :type="displayType"
        media-class="live-background__media"
        :paused="isPaused"
        @error="markMediaUnusable"
      />
      <canvas
        v-else
        ref="canvasRef"
        class="live-background__canvas"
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

.live-background__canvas,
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
