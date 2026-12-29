// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: use-folder-transition.ts
// Description: Animates the file list when another folder opens. Going up plays the other way around.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.2.0

import { nextTick, ref, watch } from 'vue';
import type { Ref } from 'vue';
import { useFileBrowserContext } from '@/modules/navigator/components/file-browser/composables/use-file-browser-context';
import { getCurrentMotion } from '@/omega/motion/current-motion';
import { playFileEntrance } from '@/omega/motion/file-entrance';
import { isUnderAnyPath } from '@/omega/sidebar-groups/groups';

const ITEM_SELECTOR = '.file-browser-list-view__virtual-row, .file-browser-grid-card';

export function useFolderTransition(elementRef: Ref<HTMLElement | null>) {
  const { currentPath, entries } = useFileBrowserContext();
  /** 1 when going deeper and -1 when going up. */
  const pendingDirection = ref(0);
  /** The files of this folder have not come in yet. True at first, for a new tab. */
  const isEntrancePending = ref(true);

  watch([currentPath, entries], ([path], [oldPath]) => {
    if (path !== oldPath && oldPath) {
      pendingDirection.value = isUnderAnyPath(oldPath, [path]) ? -1 : 1;
      isEntrancePending.value = true;
    }
  }, { flush: 'sync' });

  // Waits for the new files, so the old ones don't fly in once more.
  watch([entries, elementRef], async ([newEntries, element]) => {
    const direction = pendingDirection.value;
    pendingDirection.value = 0;

    if (direction !== 0) {
      getCurrentMotion('folder')?.play(element, 'folder', { isMirrored: direction < 0 });
    }

    if (isEntrancePending.value && element && newEntries.length > 0) {
      isEntrancePending.value = false;
      // The list measures itself first and then draws its rows.
      await nextTick();
      playFileEntrance(element, ITEM_SELECTOR);
    }
  }, { flush: 'post' });
}
