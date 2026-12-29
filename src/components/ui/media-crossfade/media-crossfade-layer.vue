<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

File: media-crossfade-layer.vue
Description: Loads one image, video or Lottie animation, and tells when it can be shown.
Author: Aleksey Hoffman
Contributor: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-05-18
Last edit date: 2026-12-29
Version: 1.1.0
-->

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { isLottie } from '@/omega/background-media/lottie';
import LottieMedia from '@/omega/background-media/lottie-media.vue';
import { useStillImage } from '@/omega/background-media/use-still-image';

const props = defineProps<{
  src: string;
  type: 'image' | 'video';
  mediaClass?: string;
  mediaStyle?: CSSProperties;
  paused?: boolean;
}>();

const emit = defineEmits<{
  ready: [];
  error: [];
}>();

const videoRef = ref<HTMLVideoElement | null>(null);
const imageRef = ref<HTMLImageElement | null>(null);
const stillRef = ref<HTMLCanvasElement | null>(null);
const { isStill, updateStill } = useStillImage(imageRef, stillRef, () => props.paused);

watch([() => props.paused, videoRef], ([paused, video]) => {
  if (!video) {
    return;
  }

  if (paused) {
    video.pause();
  }
  else {
    void video.play().catch(() => {});
  }
});

async function handleImageLoad(event: Event) {
  // Decoding ahead keeps a large image from stalling the first frames of the transition.
  await (event.target as HTMLImageElement).decode().catch(() => {});
  updateStill();
  emit('ready');
}

function handleVideoLoad(event: Event) {
  // With an unknown picture format but a known sound format, a video loads fine and stays black.
  if ((event.target as HTMLVideoElement).videoWidth === 0) {
    emit('error');
    return;
  }

  emit('ready');
}

onBeforeUnmount(() => {
  const video = videoRef.value;

  if (video) {
    // Without this the browser keeps the file and the decoder open until garbage collection.
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
});
</script>

<template>
  <LottieMedia
    v-if="isLottie(src)"
    :src="src"
    :class="mediaClass"
    :style="mediaStyle"
    :paused="paused"
    @ready="emit('ready')"
    @error="emit('error')"
  />
  <template v-else-if="type === 'image'">
    <img
      v-show="!isStill"
      ref="imageRef"
      :src="src"
      :class="mediaClass"
      :style="mediaStyle"
      alt=""
      @load="handleImageLoad"
      @error="emit('error')"
    >
    <canvas
      v-show="isStill"
      ref="stillRef"
      :class="mediaClass"
      :style="mediaStyle"
    />
  </template>
  <video
    v-else
    ref="videoRef"
    :src="src"
    :class="mediaClass"
    :style="mediaStyle"
    preload="auto"
    loop
    muted
    playsinline
    @loadeddata="handleVideoLoad"
    @error="emit('error')"
  />
</template>
