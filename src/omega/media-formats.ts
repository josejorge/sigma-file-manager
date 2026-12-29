// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: media-formats.ts
// Description: The file formats that can be used as a background, in one place.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.1.0

export const BACKGROUND_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'apng', 'gif', 'webp', 'avif', 'svg'];

/** Whether avi, mkv and mov files play depends on the codecs inside them. */
export const BACKGROUND_VIDEO_EXTENSIONS = ['mp4', 'm4v', 'webm', 'ogg', 'ogv', 'mov', 'avi', 'mkv'];

/** Lottie animations, alone or packed with their pictures. */
export const LOTTIE_EXTENSIONS = ['json', 'lottie'];

export const BACKGROUND_EXTENSIONS = [
  ...BACKGROUND_IMAGE_EXTENSIONS,
  ...LOTTIE_EXTENSIONS,
  ...BACKGROUND_VIDEO_EXTENSIONS,
];
