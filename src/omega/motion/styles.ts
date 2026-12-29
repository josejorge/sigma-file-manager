// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: styles.ts
// Description: The kinds of motion a look can choose from.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.0.0

import type { Move } from './pack-format';

/** Choices for one thing alone, next to those of the motion packs. */
export const FOLDER_MOVES = {
  fade: {
    frames: [{
      at: 0,
      opacity: 0,
    }],
  },
  slide: {
    frames: [{
      at: 0,
      opacity: 0,
      x: 64,
    }],
  },
  zoom: {
    frames: [{
      at: 0,
      opacity: 0,
      scale: 0.93,
    }],
  },
  flip: {
    frames: [{
      at: 0,
      opacity: 0,
      tiltY: 24,
      x: 40,
    }],
  },
  dream: {
    frames: [{
      at: 0,
      opacity: 0,
      blur: 16,
      scale: 1.04,
    }],
  },
} satisfies Record<string, Move>;

/** How the files of a folder come in. */
export const FILE_MOVES = {
  cascade: {
    frames: [{
      at: 0,
      opacity: 0,
      y: 18,
    }],
  },
  slide: {
    frames: [{
      at: 0,
      opacity: 0,
      x: -36,
    }],
  },
  pop: {
    frames: [{
      at: 0,
      opacity: 0,
      scale: 0.82,
    }],
  },
  unfold: {
    frames: [{
      at: 0,
      opacity: 0,
      tiltX: -75,
    }],
  },
} satisfies Record<string, Move>;

/** `pack` uses the movement of the motion pack. */
export const FOLDER_TRANSITIONS = ['pack', 'none', 'fade', 'slide', 'zoom', 'flip', 'dream'] as const;
export type FolderTransition = (typeof FOLDER_TRANSITIONS)[number];
export const FILE_ENTRANCES = ['pack', 'none', 'cascade', 'slide', 'pop', 'unfold'] as const;
export type FileEntrance = (typeof FILE_ENTRANCES)[number];

export const HOVER_EFFECTS = ['none', 'spotlight', 'lift', 'tilt', 'shine'] as const;
export type HoverEffect = (typeof HOVER_EFFECTS)[number];
