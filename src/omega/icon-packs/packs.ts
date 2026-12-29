// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: packs.ts
// Description: The animated icon packs. A pack is a style in icon-packs.css, all packs share the same icons.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

export const ICON_PACKS = ['neon', 'candy', 'glass'] as const;
export type IconPack = (typeof ICON_PACKS)[number];

const THEME_ID_PREFIX = 'builtin:omega-';

/** The value saved in Sigma's icon theme settings. */
export function getIconPackThemeId(pack: IconPack) {
  return `${THEME_ID_PREFIX}${pack}`;
}

/** Null for Sigma's own themes and those of extensions. */
export function getIconPack(themeId: string): IconPack | null {
  return ICON_PACKS.find(pack => getIconPackThemeId(pack) === themeId) ?? null;
}
