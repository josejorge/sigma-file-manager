// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
//
// File: module-load-recovery.constants.ts
// Description: Constants for recovering from a failed module load. Mirrored in public/startup-recovery.js.
// Author: Aleksey Hoffman
// Contributor: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-06-19
// Last edit date: 2026-12-29
// Version: 1.0.0

export const MODULE_LOAD_RECOVERY_STORAGE_KEY = 'sigma-file-manager:module-load-recovery-at';
export const MODULE_LOAD_RECOVERY_WINDOW_MS = 30000;
export const MODULE_LOAD_RECOVERY_RELOAD_DELAY_MS = 1500;
export const MODULE_LOAD_RECOVERY_MESSAGE = 'Failed to load Omega Explorer. Please restart the app.';
