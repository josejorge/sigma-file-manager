<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: omega-logo.vue
Description: The Omega logo in the colors of the current look. It draws itself when it appears and glows under the mouse.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { computed, useId } from 'vue';
import { useLiveBackgroundStore } from '@/omega/live-background/store';
import { useThemeStudioStore } from '@/omega/theme-studio/store';

const gradientId = useId();
const themeStudioStore = useThemeStudioStore();
const liveBackgroundStore = useLiveBackgroundStore();
const colors = computed(() => [themeStudioStore.accent, liveBackgroundStore.colors[1], liveBackgroundStore.colors[2]]);
</script>

<template>
  <!-- Same shape as omega-icon.svg. -->
  <svg
    class="omega-logo"
    viewBox="180 170 664 704"
    aria-hidden="true"
  >
    <linearGradient
      :id="gradientId"
      gradientUnits="userSpaceOnUse"
      x1="240"
      y1="200"
      x2="790"
      y2="820"
    >
      <stop
        v-for="(color, index) in colors"
        :key="index"
        :offset="index / (colors.length - 1)"
        :stop-color="color"
      />
    </linearGradient>
    <path
      d="M250 794H400V724A260 260 0 1 1 624 724V794H774"
      pathLength="1"
      :stroke="`url(#${gradientId})`"
    />
  </svg>
</template>

<style scoped>
.omega-logo {
  overflow: visible;
  filter: drop-shadow(0 0 0 hsl(var(--primary)));
  transition: filter var(--motion-layout) var(--motion-ease), transform var(--motion-layout) var(--motion-ease);
}

.omega-logo:hover {
  filter: drop-shadow(0 0 8px hsl(var(--primary)));
  transform: scale(1.14);
}

.omega-logo path {
  animation: omega-logo-draw calc(var(--motion-layout) * 5) var(--motion-ease) backwards;
  fill: none;
  stroke-dasharray: 1;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 100;
}

.omega-logo stop {
  transition: stop-color var(--motion-layout) var(--motion-ease);
}

@keyframes omega-logo-draw {
  from {
    opacity: 0;
    stroke-dashoffset: 1;
  }
}
</style>
