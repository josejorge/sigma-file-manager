// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: glyphs.ts
// Description: The drawings on the icons, as data: lines on a 24 x 24 grid and how each one moves.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.2.0

/** Each has its own animation in icon-packs.css. New icons pick from these. */
export const GLYPH_MOTIONS = [
  'draw', 'drop', 'rise', 'lift', 'nudge', 'nudge-back', 'bounce', 'pulse', 'blink', 'spin', 'turn', 'swing',
] as const;
export type GlyphMotion = (typeof GLYPH_MOTIONS)[number];

export type GlyphPart = {
  /** Only a path, so that a pack made by others can never contain anything that runs. */
  d: string;
  motion?: GlyphMotion;
  isFilled?: boolean;
  /** Names of colors in the pack, or `none`. Left out, a drawing has colored lines and no filling. */
  fill?: string;
  stroke?: string;
  /** The width of the line, instead of the one of the pack. */
  line?: number;
  opacity?: number;
  /** When it starts to move. Left out, its place in the list. Parts with the same step move together. */
  step?: number;
  /** The point that it turns and grows around, on the grid of the drawing. Left out, its center. */
  origin?: number[];
};

export const GRID_SIZE = 24;

export const GLYPHS = {
  dots: [
    {
      d: 'M5 12h.01',
      motion: 'bounce',
    }, {
      d: 'M12 12h.01',
      motion: 'bounce',
    }, {
      d: 'M19 12h.01',
      motion: 'bounce',
    },
  ],
  text: [
    {
      d: 'M3 5h18',
      motion: 'draw',
    }, {
      d: 'M3 12h18',
      motion: 'draw',
    }, {
      d: 'M3 19h10',
      motion: 'draw',
    },
  ],
  pen: [
    {
      d: 'M3 5h12',
      motion: 'draw',
    }, {
      d: 'M3 11h7',
      motion: 'draw',
    }, {
      d: 'M9 21l1-5 8-8 4 4-8 8z',
      motion: 'nudge',
    },
  ],
  sheet: [
    { d: 'M3 4h18v16H3z' }, {
      d: 'M3 10h18',
      motion: 'draw',
    }, {
      d: 'M3 15h18',
      motion: 'draw',
    },
    {
      d: 'M10 4v16',
      motion: 'draw',
    },
  ],
  chart: [
    { d: 'M2 3h20' }, { d: 'M2 21h20' }, {
      d: 'M6 17v-4',
      motion: 'rise',
    }, {
      d: 'M12 17V7',
      motion: 'rise',
    },
    {
      d: 'M18 17v-7',
      motion: 'rise',
    },
  ],
  ribbon: [
    {
      d: 'M4 21c5-3 9-10 9-16 0-3-3-3-3 0 0 6 5 12 9 12 4 0 3-4-2-4-5 0-10 2-13 4-3 2-3 5 0 4z',
      motion: 'draw',
    },
  ],
  picture: [
    {
      d: 'M2 20l7-10 5 7 3-4 5 7z',
      isFilled: true,
    }, {
      d: 'M17 3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5z',
      motion: 'lift',
    },
  ],
  play: [{
    d: 'M7 4l13 8-13 8z',
    motion: 'nudge',
    isFilled: true,
  }],
  note: [
    {
      d: 'M9 18V5l11-2v13',
      motion: 'swing',
    },
    {
      d: 'M6 15a3 3 0 1 1 0 6 3 3 0 1 1 0-6z',
      motion: 'swing',
      isFilled: true,
    },
    {
      d: 'M17 13a3 3 0 1 1 0 6 3 3 0 1 1 0-6z',
      motion: 'swing',
      isFilled: true,
    },
  ],
  zipper: [
    {
      d: 'M10 2h4',
      motion: 'draw',
    }, {
      d: 'M10 6h4',
      motion: 'draw',
    }, {
      d: 'M10 10h4',
      motion: 'draw',
    },
    {
      d: 'M9 14h6v7H9z',
      motion: 'drop',
      isFilled: true,
    },
  ],
  code: [
    {
      d: 'M7 6l-5 6 5 6',
      motion: 'nudge-back',
    }, {
      d: 'M14 4l-4 16',
      motion: 'draw',
    }, {
      d: 'M17 6l5 6-5 6',
      motion: 'nudge',
    },
  ],
  braces: [
    {
      d: 'M8 3C5 3 5 5 5 7s0 4-3 5c3 1 3 3 3 5s0 4 3 4',
      motion: 'nudge-back',
    }, {
      d: 'M12 12h.01',
      motion: 'pulse',
    },
    {
      d: 'M16 3c3 0 3 2 3 4s0 4 3 5c-3 1-3 3-3 5s0 4-3 4',
      motion: 'nudge',
    },
  ],
  globe: [
    { d: 'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20z' }, { d: 'M2 12h20' }, {
      d: 'M12 2c6 5 6 15 0 20-6-5-6-15 0-20z',
      motion: 'turn',
    },
  ],
  gear: [
    { d: 'M12 8a4 4 0 1 1 0 8 4 4 0 1 1 0-8z' },
    {
      d: 'M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
      motion: 'spin',
    },
  ],
  window: [
    { d: 'M2 4h20v16H2z' }, {
      d: 'M2 9h20',
      motion: 'draw',
    }, {
      d: 'M12 12v5M9.500 14.500h5',
      motion: 'pulse',
    },
  ],
  terminal: [{
    d: 'M3 6l6 6-6 6',
    motion: 'nudge',
  }, {
    d: 'M12 18h9',
    motion: 'blink',
  }],
  letter: [{
    d: 'M3 21L12 3l9 18',
    motion: 'draw',
  }, {
    d: 'M6.500 14h11',
    motion: 'draw',
  }],
  disc: [
    { d: 'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20z' }, { d: 'M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6z' },
    {
      d: 'M12 5.500a6.500 6.500 0 0 1 6.500 6.500',
      motion: 'spin',
    },
  ],
  database: [
    {
      d: 'M4 6c0-4 16-4 16 0s-16 4-16 0z',
      motion: 'bounce',
    }, {
      d: 'M4 6v6c0 4 16 4 16 0V6',
      motion: 'bounce',
    },
    {
      d: 'M4 12v6c0 4 16 4 16 0v-6',
      motion: 'bounce',
    },
  ],
  book: [
    {
      d: 'M12 6C9 3 5 3 2 4v15c3-1 7-1 10 2z',
      motion: 'nudge-back',
    }, {
      d: 'M12 6c3-3 7-3 10-2v15c-3-1-7-1-10 2z',
      motion: 'nudge',
    },
  ],
  lock: [{
    d: 'M8 11V7a4 4 0 0 1 8 0v4',
    motion: 'lift',
  }, {
    d: 'M4 11h16v11H4z',
    isFilled: true,
  }],
  cube: [
    {
      d: 'M12 2l9 5v10l-9 5-9-5V7z',
      motion: 'lift',
    }, {
      d: 'M3 7l9 5 9-5',
      motion: 'lift',
    }, {
      d: 'M12 12v10',
      motion: 'lift',
    },
  ],
  arrow: [{
    d: 'M6 18L18 6M8 6h10v10',
    motion: 'nudge',
  }],
  mail: [{ d: 'M2 5h20v14H2z' }, {
    d: 'M2 6l10 8 10-8',
    motion: 'draw',
  }],
  download: [{
    d: 'M12 2v13M6 10l6 6 6-6',
    motion: 'drop',
  }, { d: 'M4 21h16' }],
  screen: [{ d: 'M2 4h20v13H2z' }, { d: 'M12 17v4M8 21h8' }, {
    d: 'M6 13l4-5 3 3 5-4',
    motion: 'draw',
  }],
  branch: [
    {
      d: 'M6 9v7M18 9c0 4-6 4-11 7',
      motion: 'draw',
    }, {
      d: 'M6 3a3 3 0 1 1 0 6 3 3 0 1 1 0-6z',
      motion: 'pulse',
    },
    {
      d: 'M18 3a3 3 0 1 1 0 6 3 3 0 1 1 0-6z',
      motion: 'pulse',
    }, {
      d: 'M6 15a3 3 0 1 1 0 6 3 3 0 1 1 0-6z',
      motion: 'pulse',
    },
  ],
  gamepad: [
    {
      d: 'M7 6h10c4 0 6 13 3 13-2 0-3-4-5-4H9c-2 0-3 4-5 4C1 19 3 6 7 6z',
      motion: 'swing',
    },
    {
      d: 'M8 9v3M6.500 10.500h3',
      motion: 'swing',
    }, {
      d: 'M16 10.500h.01',
      motion: 'swing',
    },
  ],
  cloud: [{
    d: 'M7 19a5 5 0 0 1-1-9.900 6 6 0 0 1 11.500-1A5.500 5.500 0 0 1 17 19z',
    motion: 'lift',
  }],
  person: [
    {
      d: 'M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8z',
      motion: 'bounce',
    }, {
      d: 'M4 21c0-9 16-9 16 0z',
      isFilled: true,
    },
  ],
  flask: [
    { d: 'M9 2h6M10 2v7L4 20c0 1 1 2 2 2h12c1 0 2-1 2-2L14 9V2' }, {
      d: 'M9 18h.01',
      motion: 'lift',
    }, {
      d: 'M14 16h.01',
      motion: 'lift',
    },
  ],
} satisfies Record<string, GlyphPart[]>;
export type GlyphName = keyof typeof GLYPHS;

export function getGlyphParts(name: GlyphName): GlyphPart[] {
  return GLYPHS[name];
}
