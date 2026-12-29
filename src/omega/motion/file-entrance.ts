// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: file-entrance.ts
// Description: Brings the files of a folder in one after another.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { getCurrentMotion } from './current-motion';
import type { FileEntrance } from './styles';

/** Later items come in together with this one. Nobody wants to wait for the last file. */
const MAX_STEPS = 22;

const FIRST_FRAMES: Record<Exclude<FileEntrance, 'none'>, Keyframe> = {
  cascade: {
    opacity: 0,
    transform: 'translateY(18px)',
  },
  slide: {
    opacity: 0,
    transform: 'translateX(-36px)',
  },
  pop: {
    opacity: 0,
    transform: 'scale(0.82)',
  },
  unfold: {
    opacity: 0,
    transform: 'perspective(500px) rotateX(-75deg)',
  },
};

/** Call after the items are in the page. Only those in view move. */
export function playFileEntrance(container: HTMLElement | null | undefined, itemSelector: string) {
  const current = getCurrentMotion();

  if (!container || !current || current.fileEntrance === 'none') {
    return;
  }

  const firstFrame = FIRST_FRAMES[current.fileEntrance];
  const { bottom } = container.getBoundingClientRect();
  // Read all positions before anything starts to move, so the page is measured only once.
  const items = [...container.querySelectorAll<HTMLElement>(itemSelector)]
    .filter(item => item.getBoundingClientRect().top < bottom);

  items.forEach((item, index) => {
    item.animate([firstFrame, {}], {
      delay: Math.min(index, MAX_STEPS) * current.stagger,
      duration: current.duration,
      easing: current.easing,
      fill: 'backwards',
    });
  });
}
