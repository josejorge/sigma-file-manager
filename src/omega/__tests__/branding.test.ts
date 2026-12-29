// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: branding.test.ts
// Description: Checks that every locale shows the Omega Explorer name, that messages about Sigma
//   itself are kept, and that the native config agrees with the frontend name.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { describe, expect, it } from 'vitest';
import { messages } from '@/localization/all-messages';
import { englishMessages } from '@/localization/data';
import { APP_NAME, UPSTREAM_APP_NAME, rebrandMessages } from '@/omega/branding';
import tauriConfig from '../../../src-tauri/tauri.conf.json';

/** Lists the dotted path of every message that still contains the upstream name. */
function findUpstreamNamePaths(node: unknown, path: string[] = []): string[] {
  if (typeof node === 'string') {
    return node.includes(UPSTREAM_APP_NAME) ? [path.join('.')] : [];
  }

  if (node === null || typeof node !== 'object') {
    return [];
  }

  return Object.entries(node).flatMap(([key, value]) => findUpstreamNamePaths(value, [...path, key]));
}

describe('Omega branding', () => {
  it.each(Object.entries(messages))('renames the app in the "%s" locale', (_locale, localeMessages) => {
    const rebranded = rebrandMessages(localeMessages);

    expect(rebranded.app.name).toBe(APP_NAME);

    // Only the messages about Sigma itself may keep its name.
    const remainingKeys = findUpstreamNamePaths(rebranded).map(path => path.split('.').at(-1));
    expect([...remainingKeys].sort()).toEqual(['engineAppWarning', 'officialTooltip', 'requiresSigmaFileManager']);
  });

  it('does not modify the messages it is given', () => {
    rebrandMessages(messages.en);
    expect(messages.en.app.name).toBe(UPSTREAM_APP_NAME);
  });

  it('is applied to the messages the app loads', () => {
    expect(englishMessages.app.name).toBe(APP_NAME);
  });

  it('matches the native product name and window titles', () => {
    expect(tauriConfig.productName).toBe(APP_NAME);
    expect(tauriConfig.app.windows.every(window => window.title.startsWith(APP_NAME))).toBe(true);
  });
});
