// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: pack-format.ts
// Description: What an icon pack file can contain. Explained for authors in docs/ICON_PACKS.md.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import type { GlyphMotion, GlyphName, GlyphPart } from './glyphs';

/** Colors that a pack can start from. `icon` is the color of the kind of file, such as red for PDF. */
export const BASE_COLORS = {
  icon: 'var(--color)',
  accent: 'hsl(var(--primary))',
  background: 'hsl(var(--background))',
  foreground: 'hsl(var(--foreground))',
  white: 'white',
  black: 'black',
} as const;

/** A name from above or #rrggbb, mixed with some percent of another one, and then made see-through. */
export type FlatColor = {
  base: string;
  mix?: string;
  amount?: number;
  alpha?: number;
};

export type Gradient = {
  angle: number;
  stops: FlatColor[];
};

export type Color = FlatColor | Gradient;

/** Every pack has these. Shapes and drawings can also use more colors with names of their own. */
export const REQUIRED_COLORS = ['edge', 'face', 'back', 'corner', 'mark'] as const;

/** `open` is the front of a folder. */
export const MOVES = ['open'] as const;
export type Move = GlyphMotion | (typeof MOVES)[number];

export type Frame = {
  /** Percent of the time, from 0 to 75. */
  at: number;
  x?: number;
  y?: number;
  rotate?: number;
  /** Tilts backwards, in degrees. */
  tilt?: number;
  scaleX?: number;
  scaleY?: number;
  opacity?: number;
};

type Placement = {
  x: number;
  y: number;
  size: number;
};

export type PackFile = {
  name: string;
  description: string;
  colors: Record<(typeof REQUIRED_COLORS)[number], Color> & Record<string, Color>;
  tone?: {
    lightness?: number;
    chroma?: number;
    /** The only hues to use. Each kind takes the closest one. */
    hues?: number[];
    /** False gives plain files and folders the first hue instead of the accent color. */
    usesAccent?: boolean;
  };
  line?: {
    shape?: number;
    glyph?: number;
    cap?: 'round' | 'butt' | 'square';
    join?: 'round' | 'miter' | 'bevel';
    /** Hard pixels instead of smooth edges. */
    isCrisp?: boolean;
  };
  /** Pixels that the icon shines around itself. */
  glow?: number;
  /** On a grid of 48 x 48. */
  shapes?: {
    page?: GlyphPart[];
    folderBack?: GlyphPart[];
    folderFront?: GlyphPart[];
  };
  placement?: {
    page?: Placement;
    folder?: Placement;
  };
  /** On a grid of 24 x 24. Kinds that are left out keep the drawing that all packs share. */
  glyphs?: Partial<Record<GlyphName, GlyphPart[]>>;
  motion?: {
    speed?: number;
    /** 0 is smooth, and higher numbers jump in that many steps. */
    steps?: number;
    frames?: Partial<Record<Move, Frame[]>>;
  };
};

export const SHAPE_GRID_SIZE = 48;

export const DEFAULT_SHAPES: Required<NonNullable<PackFile['shapes']>> = {
  page: [
    {
      d: 'M13 3h16l11 11v27a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z',
      fill: 'face',
    },
    {
      d: 'M29 3v8a3 3 0 0 0 3 3h8z',
      fill: 'corner',
    },
  ],
  folderBack: [{
    d: 'M4 12a4 4 0 0 1 4-4h9l5 5h18a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z',
    fill: 'back',
  }],
  folderFront: [{
    d: 'M4 21a3 3 0 0 1 3-3h34a3 3 0 0 1 3 3v16a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z',
    fill: 'face',
  }],
};

export const DEFAULT_PLACEMENT: Required<NonNullable<PackFile['placement']>> = {
  page: {
    x: 14.5,
    y: 19,
    size: 20,
  },
  folder: {
    x: 15,
    y: 20.5,
    size: 18,
  },
};

export const DEFAULT_TONE = {
  lightness: 72,
  chroma: 0.17,
};

export const DEFAULT_LINE = {
  shape: 1.6,
  glyph: 2.6,
  cap: 'round',
  join: 'round',
} as const;

export function isGradient(color: Color): color is Gradient {
  return 'stops' in color;
}
