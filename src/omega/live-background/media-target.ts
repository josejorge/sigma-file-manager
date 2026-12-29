// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: media-target.ts
// Description: Connects the live background to Sigma's background picker.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { backgroundMedia, DEFAULT_BACKGROUND_FILE_NAME } from '@/data/background-media';
import type { BackgroundMediaTarget } from '@/modules/home/composables/use-background-media';
import { useLiveBackgroundStore } from './store';

export function createLiveBackgroundMediaTarget(): BackgroundMediaTarget {
  const store = useLiveBackgroundStore();

  return {
    id: 'omega-live-background',
    getSelection: () => ({
      mediaId: store.settings.mediaId,
      index: store.settings.mediaIndex,
    }),
    applySelection: selection => store.update({
      mediaId: selection.mediaId,
      mediaIndex: selection.index,
    }),
    selectionOptions: {
      defaultMediaId: DEFAULT_BACKGROUND_FILE_NAME,
      resolveMediaIdFromIndex: index => backgroundMedia[index]?.fileName ?? null,
    },
  };
}
