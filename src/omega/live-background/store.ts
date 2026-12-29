// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Store of the live background settings.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.0.0

import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';
import { parseLiveBackground } from './settings';

export const useLiveBackgroundStore = defineStore('omegaLiveBackground', () => {
  return useSettingsSection('liveBackground', parseLiveBackground);
});
