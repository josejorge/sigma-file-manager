<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: motion-pack-card.vue
Description: A motion pack to choose. Its tiny window moves the way the pack does.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { ref } from 'vue';
import { getKeyframes } from '@/omega/motion/keyframes';
import { getMotionPack } from '@/omega/motion/motion-packs';
import { DEFAULT_MOVES } from '@/omega/motion/pack-format';
import type { Action } from '@/omega/motion/pack-format';
import { motion } from '@/utils/motion';

const props = defineProps<{
  pack: string;
  isChosen: boolean;
}>();

const emit = defineEmits<{
  choose: [];
}>();

const FILE_COUNT = 4;

const { name, description, ease, time, moves } = getMotionPack(props.pack);
const sceneRef = ref<HTMLElement | null>(null);

/** Shows how a folder opens, how its files come in, and how a menu does. */
function play() {
  const { layout, stagger } = motion.value;

  function move(action: Action, selector: string, delay: number) {
    const { [action]: own } = moves ?? {};
    const actionMove = own ?? DEFAULT_MOVES[action];

    sceneRef.value?.querySelectorAll(selector).forEach((element, index) => {
      element.getAnimations().forEach(animation => animation.cancel());
      element.animate(getKeyframes(action, actionMove, ease), {
        delay: delay + index * stagger * time * (actionMove.stagger ?? 1),
        duration: layout * time * (actionMove.time ?? 1),
        fill: 'backwards',
      });
    });
  }

  if (layout > 0) {
    move('folder', '.motion-pack-card__list', 0);
    move('file', '.motion-pack-card__file', 0);
    move('menu', '.motion-pack-card__menu', layout * time);
  }
}

function choose() {
  emit('choose');
  play();
}
</script>

<template>
  <button
    type="button"
    role="radio"
    class="motion-pack-card"
    :aria-checked="props.isChosen"
    :title="description"
    @pointerenter="play"
    @click="choose"
  >
    <span
      ref="sceneRef"
      class="motion-pack-card__scene"
    >
      <span class="motion-pack-card__list">
        <span
          v-for="index in FILE_COUNT"
          :key="index"
          class="motion-pack-card__file"
        />
      </span>
      <span class="motion-pack-card__menu" />
    </span>
    <span class="motion-pack-card__name">{{ name }}</span>
  </button>
</template>

<style scoped>
.motion-pack-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: stretch;
  cursor: pointer;
  gap: 5px;
  outline: none;
}

.motion-pack-card__scene {
  position: relative;
  display: block;
  overflow: hidden;
  height: 210px;
  border: 4px solid hsl(var(--foreground) / 14%);
  border-radius: 32px;
  background-color: hsl(var(--background-2));
  transition: box-shadow var(--motion-standard) var(--motion-ease);

  /* The movements are made for the size of the app, so this is a large window that is shown small. */
  zoom: 0.25;
}

.motion-pack-card__list {
  display: flex;
  height: 100%;
  flex-direction: column;
  justify-content: center;
  gap: 16px;
  padding-inline: 32px;
}

.motion-pack-card__file {
  height: 24px;
  border-radius: 12px;
  background-color: hsl(var(--foreground) / 26%);
}

.motion-pack-card__file:nth-child(2) {
  background-color: hsl(var(--primary));
}

.motion-pack-card__menu {
  position: absolute;
  right: 24px;
  bottom: 20px;
  width: 42%;
  height: 100px;
  border-radius: 20px;
  background-color: hsl(var(--popover));
  box-shadow: 0 0 0 4px hsl(var(--foreground) / 16%), 0 24px 48px -12px rgb(0 0 0 / 60%);
  transform-origin: top left;
}

.motion-pack-card__name {
  overflow: hidden;
  font-size: 12px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.motion-pack-card:hover .motion-pack-card__scene {
  box-shadow: 0 0 0 4px hsl(var(--primary) / 60%);
}

.motion-pack-card:focus-visible .motion-pack-card__scene {
  box-shadow: 0 0 0 8px hsl(var(--ring));
}

.motion-pack-card[aria-checked="true"] .motion-pack-card__scene {
  box-shadow: 0 0 0 8px hsl(var(--primary)), 0 0 64px -8px hsl(var(--primary));
}
</style>
