// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: styles.ts
// Description: The kinds of motion a look can choose from.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

/** How things move. `factor` stretches the normal time, because a bounce needs longer to read. */
export const MOTION_STYLES = {
  calm: {
    easing: 'cubic-bezier(0.33, 0, 0.15, 1)',
    factor: 1.9,
  },
  snappy: {
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    factor: 1.25,
  },
  // A spring that goes past its target and settles.
  bouncy: {
    easing: 'linear(0, 0.23 8%, 0.68 19%, 0.98 29%, 1.1 38%, 1.11 44%, 1.05 56%, 0.99 68%, 0.98 77%, 1)',
    factor: 2.3,
  },
} as const;
export type MotionStyle = keyof typeof MOTION_STYLES;
export const MOTION_STYLE_IDS = Object.keys(MOTION_STYLES) as MotionStyle[];

/** How the files of a folder come in. */
export const FILE_ENTRANCES = ['none', 'cascade', 'slide', 'pop', 'unfold'] as const;
export type FileEntrance = (typeof FILE_ENTRANCES)[number];

export const HOVER_EFFECTS = ['none', 'spotlight', 'lift', 'tilt', 'shine'] as const;
export type HoverEffect = (typeof HOVER_EFFECTS)[number];
