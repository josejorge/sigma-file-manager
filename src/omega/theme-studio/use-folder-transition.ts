// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: use-folder-transition.ts
// Description: Animates the file list when another folder opens. Going up plays the other way around.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { ref, watch } from 'vue';
import type { Ref } from 'vue';
import { useFileBrowserContext } from '@/modules/navigator/components/file-browser/composables/use-file-browser-context';
import { isUnderAnyPath } from '@/omega/sidebar-groups/groups';
import { motion, motionEase } from '@/utils/motion';
import type { FolderTransition } from './settings';
import { useThemeStudioStore } from './store';

/** Whole panes move further than buttons, so they get more time. */
const DURATION_FACTOR = 1.6;

/** The first frame. `direction` is 1 when going deeper and -1 when going up. */
const FIRST_FRAMES: Record<Exclude<FolderTransition, 'none'>, (direction: number) => Keyframe> = {
  fade: () => ({ opacity: 0 }),
  slide: direction => ({
    opacity: 0,
    transform: `translateX(${direction * 64}px)`,
  }),
  zoom: direction => ({
    opacity: 0,
    transform: `scale(${1 - direction * 0.07})`,
  }),
  flip: direction => ({
    opacity: 0,
    transform: `perspective(1200px) rotateY(${direction * 24}deg) translateX(${direction * 40}px)`,
  }),
  dream: direction => ({
    filter: 'blur(16px)',
    opacity: 0,
    transform: `scale(${1 + direction * 0.04})`,
  }),
};

export function useFolderTransition(elementRef: Ref<HTMLElement | null>) {
  const { currentPath, entries } = useFileBrowserContext();
  const store = useThemeStudioStore();
  const pendingDirection = ref(0);

  watch([currentPath, entries], ([path], [oldPath]) => {
    if (path !== oldPath && oldPath) {
      pendingDirection.value = isUnderAnyPath(oldPath, [path]) ? -1 : 1;
    }
  }, { flush: 'sync' });

  // Waits for the new files, so the old ones don't fly in once more.
  watch(entries, () => {
    const direction = pendingDirection.value;
    const { folderTransition } = store.shownLook;
    const duration = motion.value.layout * DURATION_FACTOR;
    pendingDirection.value = 0;

    if (direction === 0 || duration === 0 || !store.settings.enabled || folderTransition === 'none') {
      return;
    }

    elementRef.value?.animate([FIRST_FRAMES[folderTransition](direction), {}], {
      duration,
      easing: motionEase,
    });
  }, { flush: 'post' });
}
