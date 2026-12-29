// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: store.ts
// Description: Store of the Miller columns settings.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { defineStore } from 'pinia';
import { useSettingsSection } from '@/omega/settings-section';
import { parseMillerSettings } from './settings';

export const useMillerStore = defineStore('omegaMiller', () => {
  return useSettingsSection('millerColumns', parseMillerSettings);
});
