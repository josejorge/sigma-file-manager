<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: effect-card.vue
Description: Small animated sketch of an effect in its colors, to choose it.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import type { LiveBackgroundColors, LiveBackgroundEffect } from './settings';

const props = defineProps<{
  effect: LiveBackgroundEffect;
  colors: LiveBackgroundColors;
  label: string;
  isChosen: boolean;
}>();
</script>

<template>
  <button
    type="button"
    role="radio"
    class="effect-card"
    :class="`effect-card--${props.effect}`"
    :aria-checked="props.isChosen"
    :style="{
      '--color-a': props.colors[0],
      '--color-b': props.colors[1],
      '--color-c': props.colors[2],
    }"
  >
    <span class="effect-card-name">{{ props.label }}</span>
  </button>
</template>

<style scoped>
.effect-card {
  position: relative;
  overflow: hidden;
  width: 100%;
  height: 84px;
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius);
  animation: live-background-card-drift 9s ease-in-out infinite alternate;
  background-color: #060812;
  background-size: 200% 200%;
  transition: transform var(--motion-standard) var(--motion-ease), box-shadow var(--motion-standard) var(--motion-ease);
}

.effect-card:hover {
  transform: translateY(-2px) scale(1.02);
}

.effect-card[aria-checked="true"] {
  box-shadow: 0 0 0 2px var(--color-b), 0 6px 24px -6px var(--color-b);
}

.effect-card:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--ring));
}

.effect-card--aurora {
  background-image: linear-gradient(100deg, transparent 10%, var(--color-a) 32%, transparent 45%, var(--color-b) 62%, transparent 74%, var(--color-c) 90%);
}

.effect-card--nebula {
  background-image:
    radial-gradient(circle at 25% 30%, var(--color-a), transparent 38%),
    radial-gradient(circle at 70% 65%, var(--color-b), transparent 42%),
    radial-gradient(circle at 85% 15%, var(--color-c), transparent 30%);
}

.effect-card--particles {
  background-image:
    radial-gradient(circle, var(--color-a) 1.5px, transparent 3px),
    radial-gradient(circle, var(--color-b) 2px, transparent 4px),
    radial-gradient(circle, var(--color-c) 1px, transparent 2px);
  background-size: 31px 29px, 47px 43px, 19px 23px;
}

.effect-card--waves {
  background-image: repeating-radial-gradient(ellipse at 50% 160%, transparent 0 9px, var(--color-a) 10px, transparent 12px 20px, var(--color-c) 21px, transparent 23px);
}

.effect-card--matrix {
  background-image:
    repeating-linear-gradient(0deg, #060812 0 3px, transparent 3px 7px),
    repeating-linear-gradient(90deg, #060812 0 5px, var(--color-a) 5px 8px, #060812 8px 14px, var(--color-b) 14px 17px);
  background-size: auto;
}

.effect-card--silk {
  background-image: repeating-linear-gradient(115deg, var(--color-a) 0, #060812 22px, var(--color-b) 44px, #060812 62px, var(--color-c) 84px, var(--color-a) 106px);
}

.effect-card--media {
  background-image: linear-gradient(135deg, var(--color-a), var(--color-b), var(--color-c));
}

.effect-card-name {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  overflow: hidden;
  padding: 1rem 0.625rem 0.375rem;
  background: linear-gradient(transparent, rgb(0 0 0 / 75%));
  color: #ffffff;
  font-weight: 600;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@keyframes live-background-card-drift {
  from { background-position: 0% 0%; }

  to { background-position: 100% 60%; }
}

@media (prefers-reduced-motion: reduce) {
  .effect-card {
    animation: none;
  }
}
</style>
