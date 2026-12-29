// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: current-motion.ts
// Description: The motion of the current look, for animations made by scripts.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.0.0

import { useThemeStudioStore } from '@/omega/theme-studio/store';
import { motion } from '@/utils/motion';
import { getEasing, getKeyframes } from './keyframes';
import { getActionMotion, getPackOf } from './motion-packs';
import { DEFAULT_FLIGHT } from './pack-format';
import type { Action, MotionGroup } from './pack-format';

export type CurrentMotion = NonNullable<ReturnType<typeof getCurrentMotion>>;

/** How a group of things moves in the shown look. Null when nothing should move: animations or the Theme studio are off. */
export function getCurrentMotion(group: MotionGroup) {
  const store = useThemeStudioStore();

  if (!store.isLoaded || !store.settings.enabled || motion.value.layout === 0) {
    return null;
  }

  const look = store.shownLook;
  const { ease, time, flight } = getPackOf(look, group);

  /** Nothing when the look has no movement for this action. */
  function play(element: Element | null | undefined, action: Action, {
    isMirrored = false,
    isStacked = false,
    index = 0,
  } = {}) {
    const actionMotion = getActionMotion(look, action);

    if (!element || !actionMotion) {
      return undefined;
    }

    const { move } = actionMotion;

    return element.animate(getKeyframes(action, move, actionMotion.ease, {
      isMirrored,
      isStacked,
    }), {
      delay: index * motion.value.stagger * time * (move.stagger ?? 1),
      duration: motion.value.layout * actionMotion.time,
      fill: 'backwards',
    });
  }

  return {
    /** For things that go from one place to another. */
    easing: getEasing(ease),
    duration: motion.value.layout * time,
    stagger: motion.value.stagger * time,
    flight: flight ?? DEFAULT_FLIGHT,
    play,
  };
}
