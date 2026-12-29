// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
//
// File: motion.ts
// Description: Animation timings of the app, for CSS and scripts.
// Author: Aleksey Hoffman
// Contributor: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-17
// Last edit date: 2026-12-29
// Version: 1.0.0

import { shallowRef } from 'vue';
import type { AnimationMode } from '@/types/user-settings';

const timings = {
  none: {
    quick: 0,
    standard: 0,
    layout: 0,
    stagger: 0,
  },
  short: {
    quick: 80,
    standard: 120,
    layout: 160,
    stagger: 8,
  },
  long: {
    quick: 120,
    standard: 180,
    layout: 240,
    stagger: 12,
  },
};

// One set of timings per window for CSS, Web Animations and scripted layout changes.
export const motion = shallowRef(timings.none);
export const motionCurve = {
  x1: 0.16,
  y1: 1,
  x2: 0.3,
  y2: 1,
};
export const motionEase = `cubic-bezier(${motionCurve.x1}, ${motionCurve.y1}, ${motionCurve.x2}, ${motionCurve.y2})`;

export function normalizeAnimationMode(value: unknown): AnimationMode {
  return value === 'short' || value === 'long' ? value : 'none';
}

let currentMode: AnimationMode = 'none';
/** Set by Omega's Theme studio. 2 is twice as fast. */
let speed = 1;

export function setMotionSpeed(newSpeed: number) {
  if (newSpeed !== speed) {
    speed = newSpeed;
    applyMotion(currentMode);
  }
}

export function applyMotion(mode: AnimationMode) {
  currentMode = mode;
  const { quick, standard, layout, stagger } = timings[mode];
  motion.value = {
    quick: Math.round(quick / speed),
    standard: Math.round(standard / speed),
    layout: Math.round(layout / speed),
    stagger: Math.round(stagger / speed),
  };

  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  root.dataset.animations = mode;
  root.style.setProperty('--motion-ease', motionEase);

  for (const [name, milliseconds] of Object.entries(motion.value)) {
    root.style.setProperty(`--motion-${name}`, `${milliseconds}ms`);
  }
}
