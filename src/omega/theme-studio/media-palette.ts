// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: media-palette.ts
// Description: Reads the main colors of a background picture or video.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.1.0

import { drawLottieStill, isLottie } from '@/omega/background-media/lottie';
import { pickPalette } from './colors';

/** Small on purpose: the main colors survive, and it takes no noticeable time. */
const SAMPLE_SIZE = 48;
/** Many videos start with a black frame. */
const VIDEO_SAMPLE_SECONDS = 1;

async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  // Without this the browser doesn't let us read the pixels.
  image.crossOrigin = 'anonymous';
  image.src = url;
  await image.decode();

  return image;
}

function loadVideoFrame(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'auto';

    video.onloadedmetadata = () => {
      video.currentTime = Math.min(VIDEO_SAMPLE_SECONDS, video.duration / 2 || 0);
    };

    video.onseeked = () => resolve(video);
    video.onerror = () => reject(video.error);
    video.src = url;
  });
}

function loadMedia(url: string, isVideo: boolean) {
  if (isLottie(url)) {
    return drawLottieStill(url, SAMPLE_SIZE);
  }

  return isVideo ? loadVideoFrame(url) : loadImage(url);
}

/** Undefined when the picture can't be read or has hardly any color. */
export async function readMediaPalette(url: string, isVideo: boolean): Promise<[string, string, string] | undefined> {
  try {
    const media = await loadMedia(url, isVideo);
    const canvas = new OffscreenCanvas(SAMPLE_SIZE, SAMPLE_SIZE);
    const context = canvas.getContext('2d');
    context?.drawImage(media, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);

    if (media instanceof HTMLVideoElement) {
      // Frees the decoder, which some computers have only a few of.
      media.removeAttribute('src');
      media.load();
    }

    return context ? pickPalette(context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data) : undefined;
  }
  catch (error) {
    console.warn('The colors of the background could not be read:', error);
    return undefined;
  }
}
