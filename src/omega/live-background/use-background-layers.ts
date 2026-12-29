// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: use-background-layers.ts
// Description: Keeps the old background under the new one until that has faded in.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { onScopeDispose, ref, shallowRef, watch } from 'vue';
import { motion } from '@/utils/motion';
import type { LiveBackgroundEffect } from './settings';

export interface BackgroundLayer {
  id: number;
  effect: LiveBackgroundEffect;
  /** False for the first one, which comes in with the whole background. */
  fadesIn: boolean;
  /** Nothing is shown before, so there is never an empty picture. */
  isReady: boolean;
}

export interface LayerMedia {
  url: string;
  type: 'image' | 'video';
}

export const LAYER_FADE_MS = 1800;
/** Someone who clicks through the effects quickly must not start a dozen of them. */
const MAX_LAYERS = 3;
/** A slow video starts without waiting any longer for its first picture. */
const MAX_WAIT_MS = 4000;

/**
 * `getEffect` is null while there is no background. `waitForMedia` ends when the media can be shown,
 * so nothing fades to an empty picture.
 */
export function useBackgroundLayers(
  getEffect: () => LiveBackgroundEffect | null,
  getMedia: () => LayerMedia,
  waitForMedia: (media: LayerMedia) => Promise<unknown>,
) {
  const layers = ref<BackgroundLayer[]>([]);
  /** Stays while the media fades out, although nothing is selected any more. */
  const media = shallowRef<LayerMedia>(getMedia());
  let lastId = 0;
  let cleanup: ReturnType<typeof setTimeout> | undefined;
  let request = 0;

  function show(effect: LiveBackgroundEffect) {
    lastId += 1;
    clearTimeout(cleanup);
    layers.value = [...layers.value, {
      id: lastId,
      effect,
      fadesIn: layers.value.length > 0,
      isReady: false,
    }].slice(-MAX_LAYERS);

    // Media is only added after it was loaded.
    if (effect === 'media') {
      markReady(lastId);
    }
  }

  function markReady(id: number) {
    const layer = layers.value.find(other => other.id === id);

    if (!layer) {
      return;
    }

    layer.isReady = true;

    // Those below are covered when the fade is over.
    if (layer === layers.value.at(-1)) {
      clearTimeout(cleanup);
      cleanup = setTimeout(() => {
        layers.value = layers.value.slice(-1);
      }, motion.value.layout === 0 ? 0 : LAYER_FADE_MS);
    }
  }

  watch([getEffect, () => getMedia().url], async ([effect]) => {
    request += 1;
    const ownRequest = request;
    const top = layers.value.at(-1);

    if (!effect) {
      clearTimeout(cleanup);
      layers.value = [];
      return;
    }

    if (effect === 'media') {
      const newMedia = getMedia();

      if (!newMedia.url) {
        return;
      }

      if (top && top.effect !== 'media') {
        await Promise.race([
          waitForMedia(newMedia),
          new Promise(resolve => setTimeout(resolve, MAX_WAIT_MS)),
        ]);
      }

      // Something else was chosen meanwhile.
      if (ownRequest !== request) {
        return;
      }

      media.value = newMedia;
    }

    if (top?.effect !== effect) {
      show(effect);
    }
  }, { immediate: true });

  onScopeDispose(() => clearTimeout(cleanup));

  return {
    layers,
    media,
    markReady,
  };
}
