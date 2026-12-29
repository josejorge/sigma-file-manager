// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Store of the file views.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';
import type { DirEntry } from '@/types/dir-entry';
import { getRowLook } from './row-layout';
import { parseFileViewSettings } from './settings';

export const useFileViewsStore = defineStore('omegaFileViews', () => {
  const section = useSettingsSection('fileViews', parseFileViewSettings);

  /** How a row of the main list looks. */
  function getListRowLook(entry: DirEntry) {
    const { list, thumbnailSize } = section.settings.value;

    return getRowLook(entry, section.isLoaded.value ? list : 'standard', thumbnailSize);
  }

  return {
    ...section,
    getListRowLook,
  };
});
