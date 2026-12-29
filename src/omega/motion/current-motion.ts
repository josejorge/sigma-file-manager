// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: current-motion.ts
// Description: The motion of the current look, for animations made by scripts.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { useThemeStudioStore } from '@/omega/theme-studio/store';
import { motion } from '@/utils/motion';
import { MOTION_STYLES } from './styles';

/** Null when nothing should move: animations or the Theme studio are off. */
export function getCurrentMotion() {
  const store = useThemeStudioStore();

  if (!store.isLoaded || !store.settings.enabled || motion.value.layout === 0) {
    return null;
  }

  const { easing, factor } = MOTION_STYLES[store.shownLook.motionStyle];

  return {
    easing,
    duration: motion.value.layout * factor,
    stagger: motion.value.stagger * factor,
    fileEntrance: store.shownLook.fileEntrance,
  };
}
