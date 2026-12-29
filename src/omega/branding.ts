// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: branding.ts
// Description: Single source of truth for the Omega Explorer product name in the frontend.
//   Also rebrands Sigma's translations while they load, so the upstream locale files stay
//   untouched and never cause merge conflicts.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

/** Product name shown everywhere in the UI. Keep in step with `productName` in tauri.conf.json. */
export const APP_NAME = 'Omega Explorer';

/** Name used by the upstream project, as it appears inside the translated messages. */
export const UPSTREAM_APP_NAME = 'Sigma File Manager';

/**
 * Whether the app may look for new versions by itself. Off, because the built-in updater
 * downloads the official Sigma releases, which would replace this app with the original.
 * The backend has its own guard: IN_APP_UPDATES_ENABLED in src-tauri/src/app_updater.rs.
 */
export const IN_APP_UPDATES_ENABLED: boolean = false;

/**
 * Message keys that really talk about Sigma: who maintains the official extensions, and which
 * Sigma version an extension needs. Renaming those would make them wrong.
 */
const UPSTREAM_ONLY_MESSAGE_KEYS = new Set([
  'officialTooltip',
  'engineAppWarning',
  'requiresSigmaFileManager',
]);

/** Walks a message tree and returns a renamed copy. The input is never modified. */
function rebrandNode(node: unknown): unknown {
  if (typeof node === 'string') {
    return node.replaceAll(UPSTREAM_APP_NAME, APP_NAME);
  }

  if (Array.isArray(node)) {
    return node.map(rebrandNode);
  }

  if (node !== null && typeof node === 'object') {
    return Object.fromEntries(
      Object.entries(node).map(([key, value]) => [
        key,
        UPSTREAM_ONLY_MESSAGE_KEYS.has(key) ? value : rebrandNode(value),
      ]),
    );
  }

  return node;
}

/** Returns a locale's messages with the upstream product name replaced by ours. */
export function rebrandMessages<Messages extends { app: { name: string } }>(messages: Messages): Messages {
  const rebranded = rebrandNode(messages) as Messages;

  return {
    ...rebranded,
    // Set explicitly: some locales (Hindi, Urdu) translate the name, so replacing text misses it.
    app: {
      ...rebranded.app,
      name: APP_NAME,
    },
  };
}
