// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: use-still-image.ts
// Description: Pauses animated pictures (GIF, WebP, APNG and AVIF), which browsers have no command for.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { ref, watch } from 'vue';
import type { Ref } from 'vue';

/**
 * While paused, a canvas with the current picture takes the place of the image. The browser doesn't
 * animate an image that is not displayed, so this also saves the power.
 */
export function useStillImage(
  image: Ref<HTMLImageElement | null>,
  canvas: Ref<HTMLCanvasElement | null>,
  isPaused: () => boolean | undefined,
) {
  const isStill = ref(false);

  function update() {
    const source = image.value;
    const target = canvas.value;

    if (!isPaused() || !source?.complete || !source.naturalWidth || !target) {
      isStill.value = false;
      return;
    }

    if (!isStill.value) {
      target.width = source.naturalWidth;
      target.height = source.naturalHeight;
      target.getContext('2d')?.drawImage(source, 0, 0);
      isStill.value = true;
    }
  }

  watch(isPaused, update, { flush: 'post' });

  return {
    isStill,
    /** Call it after the image was loaded, because it may be paused already. */
    updateStill: update,
  };
}
