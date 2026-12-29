<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: shader-canvas.vue
Description: Canvas that plays a shader effect in the live background's colors.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import {
  computed, onBeforeUnmount, onMounted, ref, watch,
} from 'vue';
import { useRoute } from 'vue-router';
import { useEventListener, useMutationObserver } from '@vueuse/core';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import type { ShaderEffect } from './effects';
import { createRenderer } from './renderer';
import type { Renderer, RendererOptions } from './renderer';
import { useLiveBackgroundStore } from './store';

const props = defineProps<{
  effect: ShaderEffect;
  paused?: boolean;
}>();

const store = useLiveBackgroundStore();
const workspacesStore = useWorkspacesStore();
const route = useRoute();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const isDark = ref(document.documentElement.classList.contains('dark'));
let renderer: Renderer | null = null;

const options = computed((): RendererOptions => ({
  effect: props.effect,
  colors: store.settings.colors,
  speed: store.settings.speed,
  intensity: store.settings.intensity,
  quality: store.settings.quality,
  maxFps: store.settings.maxFps,
  isDark: isDark.value,
}));

onMounted(() => {
  if (!canvasRef.value) {
    return;
  }

  try {
    renderer = createRenderer(canvasRef.value, options.value);
    renderer.setPlaying(!props.paused);
  }
  catch (error) {
    console.error('The shader effect could not start:', error);
  }
});

watch(options, newOptions => renderer?.setOptions(newOptions));
watch(() => props.paused, paused => renderer?.setPlaying(!paused));

watch([() => route.fullPath, () => workspacesStore.currentTab?.path], () => {
  if (store.settings.reactToNavigation) {
    renderer?.startPulse();
  }
});

useEventListener(window, 'pointermove', (event) => {
  if (!renderer || !canvasRef.value || !store.settings.reactToMouse) {
    return;
  }

  const bounds = canvasRef.value.getBoundingClientRect();
  renderer.setMouse(
    (event.clientX - bounds.left) / bounds.width,
    1 - (event.clientY - bounds.top) / bounds.height,
  );
}, { passive: true });

useMutationObserver(document.documentElement, () => {
  isDark.value = document.documentElement.classList.contains('dark');
}, { attributeFilter: ['class'] });

onBeforeUnmount(() => {
  renderer?.destroy();
  renderer = null;
});
</script>

<template>
  <canvas
    ref="canvasRef"
    class="shader-canvas"
  />
</template>

<style>
.shader-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
