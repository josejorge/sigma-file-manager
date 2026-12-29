// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: lottie.ts
// Description: Loads the Lottie player when it is first needed, and reads single pictures for the colors of the app.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import type { DotLottie } from '@lottiefiles/dotlottie-web';
import { LOTTIE_EXTENSIONS } from '@/omega/media-formats';

/**
 * Works for paths and for the addresses that the window uses for them, where slashes are encoded.
 * Only a question mark after the name starts a parameter: paths of a portable copy begin with `//?/`.
 */
export function isLottie(pathOrUrl: string): boolean {
  const extension = pathOrUrl.replace(/[?#][^/\\]*$/, '').split('.').pop()?.toLowerCase() ?? '';
  return LOTTIE_EXTENSIONS.includes(extension);
}

let library: ReturnType<typeof loadLibrary> | undefined;

async function loadLibrary() {
  const [module, { default: wasmUrl }] = await Promise.all([
    import('@lottiefiles/dotlottie-web'),
    import('@lottiefiles/dotlottie-web/dotlottie-player.simd.wasm?url'),
  ]);
  // Comes with the app. The player would download it otherwise. The worker needs the full address.
  const url = new URL(wasmUrl, window.location.href).href;
  module.DotLottie.setWasmUrl(url);
  module.DotLottieWorker.setWasmUrl(url);

  return module;
}

export function getLottieLibrary() {
  library ??= loadLibrary();
  return library;
}

/** The picture in the middle of the animation, because many begin empty. */
export async function drawLottieStill(url: string, size: number): Promise<HTMLCanvasElement> {
  const { DotLottie: Player } = await getLottieLibrary();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  let player: DotLottie | undefined;

  try {
    await new Promise<void>((resolve, reject) => {
      player = new Player({
        canvas,
        src: url,
        autoplay: false,
        renderConfig: { autoResize: false },
      });
      player.addEventListener('loadError', event => reject(event.error));
      player.addEventListener('load', () => {
        player!.addEventListener('render', () => resolve());
        player!.setFrame(player!.totalFrames / 2);
      });
    });

    // The player clears its canvas when it ends.
    const copy = document.createElement('canvas');
    copy.width = size;
    copy.height = size;
    copy.getContext('2d')?.drawImage(canvas, 0, 0);
    return copy;
  }
  finally {
    player?.destroy();
  }
}
