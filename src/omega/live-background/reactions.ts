// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: reactions.ts
// Description: Rings that run through the live background when something happens to files.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { shallowRef } from 'vue';
import { motion } from '@/utils/motion';

/**
 * - `arrive`: copied or moved files, a ring that grows from their folder.
 * - `trash`: a ring that closes around the files.
 * - `erase`: deleted forever, a strong shock wave.
 * - `fail`: something went wrong, a red ring.
 */
export type ReactionKind = 'arrive' | 'trash' | 'erase' | 'fail';

export interface Reaction {
  kind: ReactionKind;
  /** Pixels in the window. */
  x: number;
  y: number;
}

interface ReactionStyle {
  /** How far it bends the background. Below 0, the ring closes instead of growing. */
  force: number;
  /** Null uses the first color of the background. */
  color: string | null;
}

export const REACTION_STYLES: Record<ReactionKind, ReactionStyle> = {
  arrive: {
    force: 1,
    color: null,
  },
  trash: {
    force: -1,
    color: '#ff9a3c',
  },
  erase: {
    force: 2.2,
    color: '#ff3b5c',
  },
  fail: {
    force: 0.6,
    color: '#ff2020',
  },
};

export const REACTION_SECONDS = 1.7;
/** Many small jobs in a row must not make the background flicker. */
const MIN_GAP_MS = 400;

export const lastReaction = shallowRef<Reaction | null>(null);
let reactedAt = -MIN_GAP_MS;

/** Without a box it starts in the middle of the window. */
export function react(kind: ReactionKind, box?: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'> | null) {
  const now = performance.now();

  if (motion.value.layout === 0 || now - reactedAt < MIN_GAP_MS) {
    return;
  }

  reactedAt = now;
  lastReaction.value = {
    kind,
    x: box ? box.left + box.width / 2 : window.innerWidth / 2,
    y: box ? box.top + box.height / 2 : window.innerHeight / 2,
  };
}
