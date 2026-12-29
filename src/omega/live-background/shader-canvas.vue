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
Version: 1.1.0
-->

<script setup lang="ts">
import {
  computed, onBeforeUnmount, onMounted, ref, watch,
} from 'vue';
import { useRoute } from 'vue-router';
import { useEventListener, useMutationObserver } from '@vueuse/core';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import type { ShaderEffect } from './effects';
import { lastReaction, REACTION_STYLES } from './reactions';
import { createRenderer } from './renderer';
import type { Renderer, RendererOptions } from './renderer';
import { useLiveBackgroundStore } from './store';

const props = defineProps<{
  effect: ShaderEffect;
  paused?: boolean;
}>();

const emit = defineEmits<{
  /** The effect is on screen, or can't be. */
  ready: [];
}>();

const store = useLiveBackgroundStore();
const workspacesStore = useWorkspacesStore();
const route = useRoute();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const isDark = ref(document.documentElement.classList.contains('dark'));
let renderer: Renderer | null = null;

const options = computed((): RendererOptions => ({
  effect: props.effect,
  colors: store.shown.colors,
  speed: store.shown.speed,
  intensity: store.shown.intensity,
  quality: store.shown.quality,
  maxFps: store.shown.maxFps,
  isDark: isDark.value,
}));

onMounted(() => {
  if (!canvasRef.value) {
    return;
  }

  try {
    renderer = createRenderer(canvasRef.value, options.value, () => emit('ready'));
    renderer.setPlaying(!props.paused);
  }
  catch (error) {
    console.error('The shader effect could not start:', error);
    emit('ready');
  }
});

watch(options, newOptions => renderer?.setOptions(newOptions));
watch(() => props.paused, paused => renderer?.setPlaying(!paused));

watch([() => route.fullPath, () => workspacesStore.currentTab?.path], () => {
  if (store.shown.reactToNavigation) {
    renderer?.startPulse();
  }
});

/** Pixels in the window to 0 to 1 from the bottom left of the canvas. */
function toCanvas(x: number, y: number): [number, number] {
  const bounds = canvasRef.value!.getBoundingClientRect();

  return [(x - bounds.left) / bounds.width, 1 - (y - bounds.top) / bounds.height];
}

useEventListener(window, 'pointermove', (event) => {
  if (renderer && canvasRef.value && store.shown.reactToMouse) {
    renderer.setMouse(...toCanvas(event.clientX, event.clientY));
  }
}, { passive: true });

watch(lastReaction, (reaction) => {
  if (reaction && renderer && canvasRef.value && store.shown.reactToFiles) {
    const { force, color } = REACTION_STYLES[reaction.kind];
    renderer.startRipple(...toCanvas(reaction.x, reaction.y), force, color ?? store.colors[0]);
  }
});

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
