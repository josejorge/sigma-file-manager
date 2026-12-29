<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: live-background.vue
Description: Animated layers behind the whole app: shaders, or the user's own images and videos.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 3.0.0
-->

<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue';
import { useIntervalFn } from '@vueuse/core';
import { MediaCrossfade } from '@/components/ui/media-crossfade';
import { useBackgroundMedia } from '@/modules/home/composables/use-background-media';
import { useDisplayMedia } from '@/modules/home/composables/use-display-media';
import { readMediaPalette } from '@/omega/theme-studio/media-palette';
import { useAppStateStore } from '@/stores/runtime/app-state';
import { motion } from '@/utils/motion';
import { createLiveBackgroundMediaTarget } from './media-target';
import { lastReaction, REACTION_SECONDS, REACTION_STYLES } from './reactions';
import { useScenesStore } from './scenes-store';
import ShaderCanvas from './shader-canvas.vue';
import { useLiveBackgroundStore } from './store';
import { LAYER_FADE_MS, useBackgroundLayers } from './use-background-layers';
import type { LayerMedia } from './use-background-layers';
import './glass.css';

/** How often to look whether it is another background's turn. */
const SCHEDULE_CHECK_MS = 5000;

const store = useLiveBackgroundStore();
const scenesStore = useScenesStore();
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

/** The last colors that were read. Showing a layer and coloring the app both wait for them. */
let palette: {
  url: string;
  colors: ReturnType<typeof readMediaPalette>;
} | null = null;

function readPalette({ url, type }: LayerMedia) {
  if (palette?.url !== url) {
    palette = {
      url,
      colors: readMediaPalette(url, type === 'video'),
    };
  }

  return palette.colors;
}

const { layers, media, markReady } = useBackgroundLayers(
  () => (isEnabled.value ? settings.value.effect : null),
  () => ({
    url: displayUrl.value,
    type: displayType.value,
  }),
  readPalette,
);

// Lets the accent color follow the user's own picture or video.
watch([displayUrl, displayType], async ([url, type]) => {
  const colors = url
    ? await readPalette({
        url,
        type,
      })
    : undefined;

  // Another picture may have been chosen meanwhile.
  if (url === displayUrl.value) {
    store.mediaColors = colors ?? null;
  }
}, { immediate: true });

watch(
  [() => store.isLoaded && scenesStore.isLoaded, () => scenesStore.settings.schedule],
  ([isLoaded]) => {
    if (isLoaded) {
      scenesStore.start(new Date());
    }
  },
  { immediate: true },
);
useIntervalFn(() => scenesStore.check(new Date()), SCHEDULE_CHECK_MS);

/** Pictures and videos can't bend like the drawn effects, so they get a ring on top. */
const mediaRing = computed(() => {
  const reaction = lastReaction.value;

  if (!reaction || !settings.value.reactToFiles || isPaused.value) {
    return null;
  }

  const { force, color } = REACTION_STYLES[reaction.kind];

  return {
    reaction,
    isClosing: force < 0,
    style: {
      left: `${reaction.x}px`,
      top: `${reaction.y}px`,
      animationDuration: `${REACTION_SECONDS}s`,
      color: color ?? store.colors[0],
    },
  };
});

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
      :style="{
        '--live-background-softness': `${settings.softness}px`,
        '--live-background-fade': `${motion.layout === 0 ? 0 : LAYER_FADE_MS}ms`,
      }"
      aria-hidden="true"
    >
      <div
        v-for="layer in layers"
        :key="layer.id"
        class="live-background__layer"
        :class="{
          'live-background__layer--waiting': !layer.isReady,
          'live-background__layer--fading': layer.fadesIn && layer.isReady,
        }"
      >
        <MediaCrossfade
          v-if="layer.effect === 'media'"
          :src="media.url"
          :type="media.type"
          media-class="live-background__media"
          :paused="isPaused"
          @error="markMediaUnusable"
        />
        <ShaderCanvas
          v-else
          :effect="layer.effect"
          :paused="isPaused"
          @ready="markReady(layer.id)"
        />
      </div>
      <span
        v-if="settings.effect === 'media' && mediaRing"
        :key="`${mediaRing.reaction.x}-${mediaRing.reaction.y}-${mediaRing.reaction.kind}`"
        class="live-background__ring"
        :class="{ 'live-background__ring--closing': mediaRing.isClosing }"
        :style="mediaRing.style"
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

.live-background__layer {
  position: absolute;
  inset: 0;
}

.live-background__layer--waiting {
  opacity: 0;
}

.live-background__layer--fading {
  animation: live-background-layer-in var(--live-background-fade) ease-in-out;
}

@keyframes live-background-layer-in {
  from { opacity: 0; }
}

.live-background__ring {
  position: absolute;
  width: 200vmax;
  height: 200vmax;
  border-radius: 50%;
  margin: -100vmax;
  animation: live-background-ring ease-out both;
  background: radial-gradient(closest-side, transparent 62%, currentcolor 84%, transparent);
  opacity: 0;
}

.live-background__ring--closing {
  animation-direction: reverse;
}

@keyframes live-background-ring {
  0% {
    opacity: 0;
    transform: scale(0);
  }

  25% { opacity: 0.7; }

  100% {
    opacity: 0;
    transform: scale(1);
  }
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
