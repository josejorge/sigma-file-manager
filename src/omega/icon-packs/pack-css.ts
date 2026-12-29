// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: pack-css.ts
// Description: Turns the colors, lines and movements of an icon pack into CSS.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { BASE_COLORS, DEFAULT_LINE, DEFAULT_TONE, isGradient } from './pack-format';
import type { FlatColor, Frame, PackFile } from './pack-format';

function getBase(name: string) {
  return Object.hasOwn(BASE_COLORS, name) ? BASE_COLORS[name as keyof typeof BASE_COLORS] : name;
}

export function getColorCss({ base, mix, amount = 0, alpha = 100 }: FlatColor) {
  const color = mix ? `color-mix(in oklab, ${getBase(base)}, ${getBase(mix)} ${amount}%)` : getBase(base);

  return alpha < 100 ? `color-mix(in srgb, ${color} ${alpha}%, transparent)` : color;
}

function getFrameCss({ at, x = 0, y = 0, rotate = 0, tilt = 0, scaleX = 1, scaleY = 1, opacity = 1 }: Frame, isLast: boolean) {
  const tiltCss = tilt ? `perspective(90px) rotateX(${tilt}deg) ` : '';

  return `${at}%${isLast ? ', 100%' : ''} {
    transform: ${tiltCss}translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${scaleX}, ${scaleY});
    opacity: ${opacity};
  }`;
}

/** The pack must have passed checkPack, because its values go into the page as they are. */
export function getPackCss(id: string, pack: PackFile) {
  const line = {
    ...DEFAULT_LINE,
    ...pack.line,
  };
  const tone = {
    ...DEFAULT_TONE,
    ...pack.tone,
  };
  const { speed = 1, steps = 0, frames = {} } = pack.motion ?? {};
  const rules = [
    `--tone: ${tone.lightness}% ${tone.chroma}`,
    `--line-shape: ${line.shape}`,
    `--line-glyph: ${line.glyph}`,
    `--pack-speed: ${speed}`,
    `stroke-linecap: ${line.cap}`,
    `stroke-linejoin: ${line.join}`,
    // Gradients are drawn inside each icon instead, see pack-icon.ts.
    ...Object.entries(pack.colors).flatMap(([name, color]) => (
      isGradient(color) ? [] : `--paint-${name}: ${getColorCss(color)}`
    )),
    ...Object.keys(frames).map(move => `--own-${move}: omega-icon-${id}-${move}`),
  ];

  if (steps > 0) {
    rules.push(`--pack-ease: steps(${steps}, jump-none)`);
  }

  if (line.isCrisp) {
    rules.push('shape-rendering: crispEdges');
  }

  if (pack.glow) {
    rules.push(`filter: drop-shadow(0 0 ${pack.glow}px color-mix(in srgb, var(--color) 65%, transparent))`);
  }

  return [
    `.omega-pack-icon--${id} {\n  ${rules.join(';\n  ')};\n}`,
    ...Object.entries(frames).map(([move, list]) => (
      `@keyframes omega-icon-${id}-${move} {\n  ${list.map((frame, index) => getFrameCss(frame, index === list.length - 1)).join('\n  ')}\n}`
    )),
  ].join('\n\n');
}
