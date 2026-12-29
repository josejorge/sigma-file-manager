// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: packs.ts
// Description: All animated icon packs: every file in the packs folder is one.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.1.0

import { shallowReactive } from 'vue';
import type { PackFile } from './pack-format';

/** The name of the file without its ending. */
export type IconPack = string;

const THEME_ID_PREFIX = 'builtin:omega-';

const files = import.meta.glob<PackFile>('./packs/*.json', {
  eager: true,
  import: 'default',
});

/** The built-in ones are checked by the tests, so the app doesn't check them again. */
const packs = shallowReactive(new Map(Object.entries(files).map(([path, pack]) => [
  path.replace(/^.*\/|\.json$/g, ''),
  pack,
])));
const builtIn = [...packs.keys()];

/** The built-in ones first. */
export const ICON_PACKS: IconPack[] = shallowReactive([...builtIn]);

/** Replaces the packs of the user, which must be checked already. Returns the names that are taken. */
export function setOwnIconPacks(own: Map<IconPack, PackFile>): IconPack[] {
  const added = [...own.keys()].filter(pack => !builtIn.includes(pack));

  for (const old of ICON_PACKS.slice(builtIn.length)) {
    if (!added.includes(old)) {
      packs.delete(old);
    }
  }

  added.forEach(pack => packs.set(pack, own.get(pack)!));
  ICON_PACKS.splice(builtIn.length, Infinity, ...added);
  return [...own.keys()].filter(pack => builtIn.includes(pack));
}

export function getPackFile(pack: IconPack): PackFile {
  return packs.get(pack)!;
}

/** The value saved in Sigma's icon theme settings. */
export function getIconPackThemeId(pack: IconPack) {
  return `${THEME_ID_PREFIX}${pack}`;
}

/** Null for Sigma's own themes and those of extensions. */
export function getIconPack(themeId: string): IconPack | null {
  return ICON_PACKS.find(pack => getIconPackThemeId(pack) === themeId) ?? null;
}
