// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: request-media-details.ts
// Description: Asks for the media details of rows, together instead of one by one.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { useMediaDetailsStore } from '@/stores/runtime/media-details';
import type { DirEntry } from '@/types/dir-entry';
import { canHaveMediaDetails } from '@/utils/media-details';

const COLLECT_MS = 60;
let waiting = new Set<DirEntry>();

export function requestMediaDetails(entry: DirEntry) {
  if (!canHaveMediaDetails(entry)) {
    return;
  }

  if (waiting.size === 0) {
    setTimeout(() => {
      const entries = [...waiting];
      waiting = new Set();
      useMediaDetailsStore().requestDetails(entries, { isBackground: false });
    }, COLLECT_MS);
  }

  waiting.add(entry);
}

/** For rows that were scrolled past before anything was asked. */
export function skipMediaDetails(entry: DirEntry) {
  waiting.delete(entry);
}
