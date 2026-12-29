<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

File: lottie-media.vue
Description: Plays a Lottie animation that fills its box. Drawn in a worker, so the app stays smooth.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { DotLottieWorker } from '@lottiefiles/dotlottie-web';
import { getLottieLibrary } from './lottie';

const props = defineProps<{
  src: string;
  paused?: boolean;
}>();

const emit = defineEmits<{
  ready: [];
  error: [];
}>();

/** All animations share one worker, instead of starting one each. */
const WORKER_ID = 'omega-lottie';

const canvasRef = ref<HTMLCanvasElement | null>(null);
let player: DotLottieWorker | null = null;
let isClosed = false;

function applyPause() {
  void (props.paused ? player?.pause() : player?.play());
}

onMounted(async () => {
  try {
    const { DotLottieWorker: Player } = await getLottieLibrary();

    if (isClosed || !canvasRef.value) {
      return;
    }

    player = new Player({
      canvas: canvasRef.value,
      src: props.src,
      autoplay: true,
      loop: true,
      workerId: WORKER_ID,
      layout: {
        fit: 'cover',
        align: [0.5, 0.5],
      },
      renderConfig: {
        autoResize: true,
        // Backgrounds are behind blur or darkening, so more pixels would only cost power.
        devicePixelRatio: 1,
        freezeOnOffscreen: true,
      },
    });
    player.addEventListener('load', () => {
      applyPause();
      emit('ready');
    });
    player.addEventListener('loadError', () => emit('error'));
  }
  catch (error) {
    console.error('The Lottie player could not start:', error);
    emit('error');
  }
});

watch(() => props.paused, applyPause);

onBeforeUnmount(() => {
  isClosed = true;
  void player?.destroy();
});
</script>

<template>
  <canvas ref="canvasRef" />
</template>
