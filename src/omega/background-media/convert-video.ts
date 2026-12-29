// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: convert-video.ts
// Description: Converts videos that cannot be played, and keeps track of how far each one is.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { reactive } from 'vue';
import { Channel, invoke } from '@tauri-apps/api/core';
import { platform } from '@tauri-apps/plugin-os';
import { BACKGROUND_VIDEO_EXTENSIONS } from '@/omega/media-formats';
import { getPathOrUrlExtension } from '@/utils/remote-file';

/** Percentages by path, while a video is being converted. */
export const conversions = reactive(new Map<string, number>());

/** The converter belongs to Windows. */
export function canConvert(path: string): boolean {
  return platform() === 'windows'
    && BACKGROUND_VIDEO_EXTENSIONS.includes(getPathOrUrlExtension(path).toLowerCase());
}

/** The path of the new MP4 file next to the video, or null when it is being converted already. */
export async function convertVideo(path: string): Promise<string | null> {
  if (conversions.has(path)) {
    return null;
  }

  conversions.set(path, 0);
  const onProgress = new Channel<number>();

  onProgress.onmessage = (percent) => {
    if (conversions.has(path)) {
      conversions.set(path, Math.round(percent));
    }
  };

  try {
    return await invoke<string>('omega_convert_video', {
      path,
      onProgress,
    });
  }
  finally {
    conversions.delete(path);
  }
}

/** The key of the text that explains a failed conversion, or null when the error speaks for itself. */
export function getConversionErrorKey(error: unknown): string | null {
  return String(error) === 'no-codec' ? 'omega.backgroundMedia.noCodec' : null;
}
