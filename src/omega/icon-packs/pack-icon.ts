// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: pack-icon.ts
// Description: Draws the icons of the animated packs.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.2.0

import { defineComponent, h, useId } from 'vue';
import type { Component } from 'vue';
import { getGlyphParts } from './glyphs';
import type { GlyphPart } from './glyphs';
import { resolveIconKind } from './kinds';
import type { IconTarget, ResolvedIcon } from './kinds';
import { getColorCss, getPackCss } from './pack-css';
import { DEFAULT_PLACEMENT, DEFAULT_SHAPES, isGradient, SHAPE_GRID_SIZE } from './pack-format';
import type { Gradient, PackFile } from './pack-format';
import { GRID_SIZE } from './glyphs';
import { getPackFile } from './packs';
import type { IconPack } from './packs';
import './icon-packs.css';

const FULL_TURN = 360;

function getHue({ kind }: ResolvedIcon, { tone }: PackFile) {
  const hues = tone?.hues;

  if (kind.hue === null) {
    return tone?.usesAccent === false && hues ? hues[0] : null;
  }

  const wanted = kind.hue;

  /** Around the color wheel, so 350 and 10 are close. */
  function getDistance(hue: number) {
    const distance = Math.abs(hue - wanted) % FULL_TURN;
    return Math.min(distance, FULL_TURN - distance);
  }

  return hues ? hues.reduce((best, hue) => (getDistance(hue) < getDistance(best) ? hue : best)) : wanted;
}

function drawGradient(id: string, { angle, stops }: Gradient) {
  const middle = SHAPE_GRID_SIZE / 2;
  const x = Math.cos(angle * Math.PI / 180) * middle;
  const y = Math.sin(angle * Math.PI / 180) * middle;

  return h('linearGradient', {
    id,
    // Relative to the icon instead of the part, because a straight line has no height to fill.
    gradientUnits: 'userSpaceOnUse',
    x1: middle - x,
    y1: middle - y,
    x2: middle + x,
    y2: middle + y,
  }, stops.map((stop, index) => h('stop', {
    offset: index / (stops.length - 1),
    style: { 'stop-color': getColorCss(stop) },
  })));
}

function createIcon(packId: IconPack, pack: PackFile, icon: ResolvedIcon) {
  const hue = getHue(icon, pack);
  const shapes = {
    ...DEFAULT_SHAPES,
    ...pack.shapes,
  };
  const placement = {
    ...DEFAULT_PLACEMENT,
    ...pack.placement,
  };
  const gradients = Object.entries(pack.colors).flatMap(([name, color]) => (
    isGradient(color)
      ? [{
          name,
          color,
        }]
      : []
  ));
  const glyph = icon.kind.glyph && (pack.glyphs?.[icon.kind.glyph] ?? getGlyphParts(icon.kind.glyph));

  function draw(uid: string, size: number | undefined) {
    function getPaint(name: string) {
      if (name === 'none') {
        return name;
      }

      return gradients.some(gradient => gradient.name === name) ? `url(#${uid}-${name})` : `var(--paint-${name})`;
    }

    function drawParts(parts: GlyphPart[], stroke: string, lineName: string) {
      return parts.map((part, index) => h('path', {
        'd': part.d,
        'data-move': part.motion,
        // Makes every line 1 long, so that all are drawn at the same speed.
        'pathLength': part.motion === 'draw' ? 1 : undefined,
        'style': {
          '--omega-part': part.step ?? index,
          // Points of the grid only count from its corner in this box.
          'transform-box': part.origin && 'view-box',
          'transform-origin': part.origin?.map(value => `${value}px`).join(' '),
          'fill': getPaint(part.fill ?? (part.isFilled ? stroke : 'none')),
          'stroke': getPaint(part.stroke ?? stroke),
          'stroke-width': part.line ?? `var(--line-${lineName})`,
          // Not `opacity`, which movements change.
          'fill-opacity': part.opacity,
          'stroke-opacity': part.opacity,
        },
      }));
    }

    function drawGlyph({ x, y, size: glyphSize }: typeof placement.page) {
      return glyph && h('g', {
        transform: `translate(${x} ${y}) scale(${glyphSize / GRID_SIZE})`,
      }, drawParts(glyph, 'mark', 'glyph'));
    }

    return h('svg', {
      'viewBox': `0 0 ${SHAPE_GRID_SIZE} ${SHAPE_GRID_SIZE}`,
      'width': size,
      'height': size,
      'aria-hidden': true,
      'class': ['omega-pack-icon', `omega-pack-icon--${packId}`],
      'style': hue === null ? undefined : { '--color': `oklch(var(--tone) ${hue})` },
      'data-omega-icon': icon.id,
    }, [
      gradients.length > 0 && h('defs', gradients.map(({ name, color }) => drawGradient(`${uid}-${name}`, color))),
      ...icon.isFolder
        ? [
            ...drawParts(shapes.folderBack, 'edge', 'shape'),
            h('g', { 'data-move': 'open' }, [
              ...drawParts(shapes.folderFront, 'edge', 'shape'),
              drawGlyph(placement.folder),
            ]),
          ]
        : [
            ...drawParts(shapes.page, 'edge', 'shape'),
            drawGlyph(placement.page),
          ],
    ]);
  }

  return defineComponent({
    name: 'PackIcon',
    props: {
      size: {
        type: Number,
        default: undefined,
      },
    },
    setup(props) {
      // Gradients are found by id, and the same icon can be on the page many times.
      const uid = `omega-icon-${useId()}`;
      return () => draw(uid, props.size);
    },
  });
}

/** By the content of the pack, because the user can change a pack and read it again. */
const icons = new WeakMap<PackFile, Map<string, Component>>();
const styles = new Map<IconPack, {
  pack: PackFile;
  element: HTMLStyleElement;
}>();

/** Adds the styles of a pack when it is first used, and again after it was changed. */
function addPackStyle(packId: IconPack, pack: PackFile) {
  if (styles.get(packId)?.pack === pack || typeof document === 'undefined') {
    return;
  }

  const element = styles.get(packId)?.element ?? document.createElement('style');
  element.dataset.omegaIconPack = packId;
  element.textContent = getPackCss(packId, pack);
  document.head.append(element);
  styles.set(packId, {
    pack,
    element,
  });
}

/** Always returns the same component for the same icon, so that Vue keeps it while a list scrolls. */
export function getPackIcon(packId: IconPack, target: IconTarget) {
  const pack = getPackFile(packId);
  const icon = resolveIconKind(target);
  const key = `${packId}/${icon.isFolder}/${icon.id}`;
  const ownIcons = icons.get(pack) ?? new Map<string, Component>();
  let component = ownIcons.get(key);
  icons.set(pack, ownIcons);
  addPackStyle(packId, pack);

  if (!component) {
    component = createIcon(packId, pack, icon);
    ownIcons.set(key, component);
  }

  return component;
}
