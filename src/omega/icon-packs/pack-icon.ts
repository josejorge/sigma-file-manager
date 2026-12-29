// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: pack-icon.ts
// Description: Draws the icons of the animated packs. Used wherever the app shows an icon.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { h } from 'vue';
import type { FunctionalComponent } from 'vue';
import { getGlyphParts } from './glyphs';
import { resolveIconKind } from './kinds';
import type { IconTarget, ResolvedIcon } from './kinds';
import type { IconPack } from './packs';
import './icon-packs.css';

type IconProps = { size?: number };

const VIEW_BOX = '0 0 48 48';
const PAGE = 'M13 3h16l11 11v27a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z';
const PAGE_CORNER = 'M29 3v8a3 3 0 0 0 3 3h8z';
const FOLDER_BACK = 'M4 12a4 4 0 0 1 4-4h9l5 5h18a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z';
const FOLDER_FRONT = 'M4 21a3 3 0 0 1 3-3h34a3 3 0 0 1 3 3v16a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z';
/** Where the 24 x 24 drawing goes on the page and on the front of the folder. */
const PAGE_GLYPH = 'translate(14.500 19) scale(.83)';
const FOLDER_GLYPH = 'translate(15 20.500) scale(.75)';

function drawGlyph({ kind }: ResolvedIcon, transform: string) {
  if (!kind.glyph) {
    return null;
  }

  return h('g', { transform }, getGlyphParts(kind.glyph).map((part, index) => h('path', {
    d: part.d,
    class: [
      'omega-pack-icon__glyph',
      part.isFilled && 'omega-pack-icon__glyph--filled',
      part.motion && `omega-pack-icon__glyph--${part.motion}`,
    ],
    // Makes every line 1 long, so that all are drawn at the same speed.
    pathLength: part.motion === 'draw' ? 1 : undefined,
    style: { '--omega-part': index },
  })));
}

function createIcon(pack: IconPack, icon: ResolvedIcon) {
  const packIcon: FunctionalComponent<IconProps> = ({ size }) => h('svg', {
    'viewBox': VIEW_BOX,
    'width': size,
    'height': size,
    'aria-hidden': true,
    'class': ['omega-pack-icon', `omega-pack-icon--${pack}`],
    'style': icon.kind.hue === null ? undefined : { '--omega-icon-color': `oklch(72% 0.17 ${icon.kind.hue})` },
    'data-omega-icon': icon.id,
  }, icon.isFolder
    ? [
        h('path', {
          class: 'omega-pack-icon__back',
          d: FOLDER_BACK,
        }),
        h('g', { class: 'omega-pack-icon__front' }, [
          h('path', {
            class: 'omega-pack-icon__face',
            d: FOLDER_FRONT,
          }),
          drawGlyph(icon, FOLDER_GLYPH),
        ]),
      ]
    : [
        h('path', {
          class: 'omega-pack-icon__face',
          d: PAGE,
        }),
        h('path', {
          class: 'omega-pack-icon__corner',
          d: PAGE_CORNER,
        }),
        drawGlyph(icon, PAGE_GLYPH),
      ]);

  packIcon.props = { size: Number };
  return packIcon;
}

const icons = new Map<string, FunctionalComponent<IconProps>>();

/** Always returns the same component for the same icon, so that Vue keeps it while a list scrolls. */
export function getPackIcon(pack: IconPack, target: IconTarget) {
  const icon = resolveIconKind(target);
  const key = `${pack}/${icon.isFolder}/${icon.id}`;
  let component = icons.get(key);

  if (!component) {
    component = createIcon(pack, icon);
    icons.set(key, component);
  }

  return component;
}
