// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: pack-format.ts
// Description: What a motion pack can contain, and the standard movements. See docs/MOTION_PACKS.md.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

/** A cubic bezier curve, evenly spaced points of any curve (for springs), or no movement until the next frame. */
export type Ease = [number, number, number, number] | { points: number[] } | 'jump';

/** Anything left out is as it is at rest. */
export interface MotionFrame {
  /** When, in percent of the time. */
  at: number;
  /** Pixels. */
  x?: number;
  y?: number;
  /** Percent of the size of what moves. */
  xPart?: number;
  yPart?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  /** Degrees. Tilts are in three dimensions. */
  rotate?: number;
  tiltX?: number;
  tiltY?: number;
  skewX?: number;
  skewY?: number;
  opacity?: number;
  /** Pixels. */
  blur?: number;
  /** 1 is normal. */
  bright?: number;
  saturate?: number;
  /** Degrees around the color circle. */
  hue?: number;
  /** How much is cut off at the top, right, bottom and left, in percent. */
  clip?: [number, number, number, number];
  /** The way to the next frame. */
  ease?: Ease;
}

export interface Move {
  frames: MotionFrame[];
  /** Times the time of the pack. */
  time?: number;
  ease?: Ease;
  /** The point it turns and grows around, in percent. */
  origin?: [number, number];
  /** Only for things that come one after another: times the usual wait between two of them. */
  stagger?: number;
}

/** A file that flies to another folder: it jumps up, and then falls into its target. */
export interface Flight {
  /** Pixels that it goes up first. Below 0, down. */
  jump: number;
  /** The size at the top of the jump. */
  grow: number;
  /** Degrees at the top of the jump, and on arrival. */
  lean: number;
  spin: number;
  /** The size and visibility on arrival. */
  shrink: number;
  fade: number;
  time?: number;
}

/**
 * - `enter`: starts with the frames and ends at rest.
 * - `leave`: starts at rest and ends with the last frame, which can't be seen any more.
 * - `pulse`: starts and ends at rest.
 * - `flash`: can't be seen at the start and at the end.
 */
export type MoveKind = 'enter' | 'leave' | 'pulse' | 'flash';

interface ActionInfo {
  kind: MoveKind;
  group: 'folder' | 'list' | 'panes' | 'windows' | 'files';
  /** Many move at the same time, so effects that are slow to draw are not allowed. */
  isMany?: boolean;
  /** Has its own place to grow from, such as the button that opened a menu. */
  hasOrigin?: boolean;
}

export const ACTIONS = {
  /** The list, when another folder opens. Mirrored when going up. */
  folder: {
    kind: 'enter',
    group: 'folder',
  },
  /** Every file of that folder, one after another. */
  file: {
    kind: 'enter',
    group: 'list',
    isMany: true,
  },
  tabIn: {
    kind: 'enter',
    group: 'panes',
  },
  tabOut: {
    kind: 'leave',
    group: 'panes',
  },
  /** All panes, when another tab is shown. Mirrored for a tab on the left. */
  tabSwitch: {
    kind: 'enter',
    group: 'panes',
  },
  paneIn: {
    kind: 'enter',
    group: 'panes',
  },
  /** The pane that stays when the other one closes. */
  paneStay: {
    kind: 'enter',
    group: 'panes',
  },
  menu: {
    kind: 'enter',
    group: 'windows',
    hasOrigin: true,
  },
  menuItem: {
    kind: 'enter',
    group: 'windows',
    isMany: true,
  },
  dialog: {
    kind: 'enter',
    group: 'windows',
  },
  tooltip: {
    kind: 'enter',
    group: 'windows',
    hasOrigin: true,
  },
  /** Home, settings and the other pages. */
  page: {
    kind: 'enter',
    group: 'windows',
  },
  toast: {
    kind: 'enter',
    group: 'windows',
  },
  toastIcon: {
    kind: 'enter',
    group: 'windows',
  },
  /** A new file. */
  entryIn: {
    kind: 'enter',
    group: 'files',
  },
  /** A file that was moved or put in the recycle bin. */
  entryOut: {
    kind: 'leave',
    group: 'files',
  },
  /** A file that was deleted forever. */
  entryErase: {
    kind: 'leave',
    group: 'files',
  },
  /** The icon of a file that was just selected. */
  select: {
    kind: 'pulse',
    group: 'files',
  },
  /** The ring around a new or renamed file, and around the folder where a file arrived. */
  arrive: {
    kind: 'flash',
    group: 'files',
  },
} as const satisfies Record<string, ActionInfo>;
export type Action = keyof typeof ACTIONS;
export type MotionGroup = ActionInfo['group'];

/** What is true for one action, without the exact type of each. */
export function getActionInfo(action: Action): ActionInfo {
  return ACTIONS[action];
}

export interface MotionPackFile {
  name: string;
  description: string;
  ease: Ease;
  /** Times the usual time of the app, before the speed that the user chose. */
  time: number;
  /** Those left out use the standard movements. */
  moves?: Partial<Record<Action, Move>>;
  flight?: Flight;
}

export const LEAVE_EASE: Ease = [0.42, 0, 1, 1];

export const DEFAULT_MOVES: Record<Action, Move> = {
  folder: {
    frames: [{
      at: 0,
      opacity: 0,
      scale: 0.93,
    }],
  },
  file: {
    frames: [{
      at: 0,
      opacity: 0,
      y: 18,
    }],
  },
  tabIn: {
    frames: [{
      at: 0,
      opacity: 0,
      y: 14,
      scale: 0.7,
    }],
  },
  tabOut: {
    frames: [{
      at: 100,
      opacity: 0,
      y: 22,
      scale: 0.75,
      rotate: -5,
    }],
  },
  tabSwitch: {
    frames: [{
      at: 0,
      opacity: 0,
      x: 56,
    }],
  },
  paneIn: {
    frames: [{
      at: 0,
      opacity: 0,
      xPart: 30,
      scale: 0.94,
    }],
  },
  paneStay: {
    frames: [{
      at: 0,
      scale: 0.96,
    }],
  },
  menu: {
    frames: [{
      at: 0,
      opacity: 0,
      scale: 0.86,
    }],
  },
  menuItem: {
    frames: [{
      at: 0,
      opacity: 0,
      x: -12,
    }],
  },
  dialog: {
    frames: [{
      at: 0,
      opacity: 0,
      yPart: 6,
      scale: 0.88,
    }],
  },
  tooltip: {
    frames: [{
      at: 0,
      opacity: 0,
      scale: 0.8,
    }],
  },
  page: {
    frames: [{
      at: 0,
      opacity: 0,
      y: 18,
      scale: 0.985,
    }],
  },
  toast: {
    frames: [{
      at: 0,
      opacity: 0,
      x: 70,
      scale: 0.92,
    }],
  },
  toastIcon: {
    frames: [{
      at: 0,
      opacity: 0,
      scale: 0.3,
      rotate: -50,
    }],
  },
  entryIn: {
    frames: [{
      at: 0,
      opacity: 0,
      scale: 0.8,
    }],
  },
  entryOut: {
    frames: [{
      at: 100,
      opacity: 0,
      scale: 0.94,
    }],
  },
  entryErase: {
    frames: [{
      at: 100,
      opacity: 0,
      scaleX: 1.04,
      scaleY: 0.3,
      blur: 10,
      saturate: 3,
    }],
  },
  select: {
    frames: [{
      at: 40,
      scale: 1.22,
    }],
    ease: [0.25, 0.1, 0.25, 1],
  },
  arrive: {
    frames: [
      {
        at: 0,
        opacity: 0,
        scale: 0.97,
      },
      {
        at: 30,
        opacity: 1,
      },
      {
        at: 100,
        opacity: 0,
      },
    ],
    time: 2.4,
    ease: [0, 0, 0.58, 1],
  },
};

export const DEFAULT_FLIGHT: Flight = {
  jump: 46,
  grow: 1.15,
  lean: -6,
  spin: 10,
  shrink: 0.25,
  fade: 0.35,
};
