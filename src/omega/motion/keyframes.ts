// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: keyframes.ts
// Description: Turns the movements of a pack into keyframes, for scripts and for CSS.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { getActionInfo, LEAVE_EASE } from './pack-format';
import type {
  Action, Ease, Flight, MotionFrame, Move,
} from './pack-format';

/** Pixels between the eye and the screen, for tilts. */
const PERSPECTIVE = 900;

type Values = Omit<MotionFrame, 'at' | 'ease'>;
type ValueName = keyof Values;

const TRANSFORMS: [ValueName[], (values: Values) => string][] = [
  [['tiltX', 'tiltY'], () => `perspective(${PERSPECTIVE}px)`],
  [['x', 'xPart', 'y', 'yPart'], ({ x = 0, xPart = 0, y = 0, yPart = 0 }) => (
    `translate(calc(${x}px + ${xPart}%), calc(${y}px + ${yPart}%))`
  )],
  [['rotate'], ({ rotate = 0 }) => `rotate(${rotate}deg)`],
  [['tiltX'], ({ tiltX = 0 }) => `rotateX(${tiltX}deg)`],
  [['tiltY'], ({ tiltY = 0 }) => `rotateY(${tiltY}deg)`],
  [['skewX', 'skewY'], ({ skewX = 0, skewY = 0 }) => `skew(${skewX}deg, ${skewY}deg)`],
  [['scale', 'scaleX', 'scaleY'], ({ scale = 1, scaleX = 1, scaleY = 1 }) => (
    `scale(${round(scale * scaleX)}, ${round(scale * scaleY)})`
  )],
];
const FILTERS: [ValueName[], (values: Values) => string][] = [
  [['blur'], ({ blur = 0 }) => `blur(${blur}px)`],
  [['bright'], ({ bright = 1 }) => `brightness(${bright})`],
  [['saturate'], ({ saturate = 1 }) => `saturate(${saturate})`],
  [['hue'], ({ hue = 0 }) => `hue-rotate(${hue}deg)`],
];

function round(value: number) {
  return Math.round(value * 1000) / 1000;
}

export function getEasing(ease: Ease): string {
  if (ease === 'jump') {
    return 'steps(1, end)';
  }

  return Array.isArray(ease) ? `cubic-bezier(${ease.join(', ')})` : `linear(${ease.points.join(', ')})`;
}

/** Going back looks like going forward in a mirror. A folder that grew when it opened shrinks. */
function mirror(frame: MotionFrame, isFolder: boolean): MotionFrame {
  const result = { ...frame };

  for (const name of ['x', 'xPart', 'rotate', 'tiltY', 'skewX'] as const) {
    if (result[name]) {
      result[name] = -result[name];
    }
  }

  if (result.clip) {
    const [top, right, bottom, left] = result.clip;
    result.clip = [top, left, bottom, right];
  }

  // Not scaleX and scaleY: those are the shape of something, not how far away it is.
  if (isFolder && result.scale !== undefined) {
    result.scale = round(2 - result.scale);
  }

  return result;
}

/** Turns a movement from the right into the same one from below, for stacked panes. */
function stack(frame: MotionFrame): MotionFrame {
  const { x, y, xPart, yPart, scaleX, scaleY, rotate, tiltX, tiltY, skewX, skewY, clip, ...others } = frame;
  const [top, right, bottom, left] = clip ?? [];
  const turned = {
    ...others,
    x: y,
    y: x,
    xPart: yPart,
    yPart: xPart,
    scaleX: scaleY,
    scaleY: scaleX,
    skewX: skewY,
    skewY: skewX,
    rotate: rotate && -rotate,
    tiltX: tiltY && -tiltY,
    tiltY: tiltX && -tiltX,
    clip: clip && [left, bottom, right, top],
  };

  return Object.fromEntries(Object.entries(turned).filter(([, value]) => value !== undefined)) as unknown as MotionFrame;
}

/** The frames with their start and end at rest, where the kind of movement has those. */
export function completeFrames(action: Action, frames: MotionFrame[]): MotionFrame[] {
  const { kind } = getActionInfo(action);
  const start = kind === 'leave' || kind === 'pulse' ? [{ at: 0 }] : [];
  const end = kind === 'enter' || kind === 'pulse' ? [{ at: 100 }] : [];

  return [...start, ...frames, ...end];
}

/** `isMirrored` is for going back, and `isStacked` for panes above each other. `before` is a transform that the element has anyway. */
export function getKeyframes(action: Action, move: Move, packEase: Ease, {
  isMirrored = false,
  isStacked = false,
  before = '',
} = {}): Keyframe[] {
  const ease = move.ease ?? (getActionInfo(action).kind === 'leave' ? LEAVE_EASE : packEase);
  const frames = completeFrames(action, move.frames)
    .map(frame => (isStacked ? stack(frame) : frame))
    .map(frame => (isMirrored ? mirror(frame, action === 'folder') : frame));
  let origin = move.origin;

  if (origin && isStacked) {
    origin = [origin[1], origin[0]];
  }

  if (origin && isMirrored) {
    origin = [100 - origin[0], origin[1]];
  }

  const used = new Set(frames.flatMap(frame => Object.keys(frame) as ValueName[]));

  // Every frame lists the same functions, or the browser could not turn one into the other smoothly.
  function build(parts: typeof TRANSFORMS, frame: MotionFrame) {
    return parts
      .filter(([names]) => names.some(name => used.has(name)))
      .map(([, write]) => write(frame));
  }

  return frames.map((frame, index) => {
    const transforms = build(TRANSFORMS, frame);
    const filters = build(FILTERS, frame);
    const isAtRest = Object.keys(frame).length === 1;
    const keyframe: Keyframe = {
      offset: frame.at / 100,
      easing: getEasing(frame.ease ?? ease),
    };

    if (transforms.length > 0) {
      keyframe.transform = [before, ...transforms].filter(Boolean).join(' ');
      keyframe.transformOrigin = origin?.map(value => `${value}%`).join(' ');
    }

    if (filters.length > 0) {
      keyframe.filter = filters.join(' ');
    }

    if (used.has('clip')) {
      // Below 0, shadows and glows are not cut off at rest.
      keyframe.clipPath = `inset(${(frame.clip ?? [-20, -20, -20, -20]).map(value => `${value}%`).join(' ')})`;
    }

    // At rest it is left out: hidden files are not fully visible.
    if (used.has('opacity') && !isAtRest) {
      keyframe.opacity = frame.opacity ?? 1;
    }

    if (index === frames.length - 1) {
      delete keyframe.easing;
    }

    return Object.fromEntries(Object.entries(keyframe).filter(([, value]) => value !== undefined));
  });
}

const CSS_NAMES: Record<string, string> = {
  easing: 'animation-timing-function',
  transformOrigin: 'transform-origin',
  clipPath: 'clip-path',
};

export function getKeyframesCss(name: string, keyframes: Keyframe[]): string {
  const rules = keyframes.map(({ offset, ...values }) => {
    const lines = Object.entries(values).map(([key, value]) => `${CSS_NAMES[key] ?? key}: ${value};`);
    return `${round(offset! * 100)}% { ${lines.join(' ')} }`;
  });

  return `@keyframes ${name} { ${rules.join(' ')} }`;
}

/**
 * Sideways and downwards have their own speed, which bends the path. `size` makes large previews
 * small enough to be told apart from their folder.
 */
export function getFlightKeyframes(flight: Flight, distance: {
  x: number;
  y: number;
}, size: number) {
  return {
    sideways: [
      {
        transform: 'none',
        easing: 'cubic-bezier(0.45, 0, 0.75, 0.75)',
      },
      { transform: `translateX(${distance.x}px)` },
    ] as Keyframe[],
    upAndDown: [
      {
        opacity: 1,
        transform: `translateY(0) scale(${size}) rotate(0deg)`,
        easing: 'ease-out',
      },
      {
        offset: 0.3,
        opacity: 1,
        transform: `translateY(${-flight.jump}px) scale(${round(size * flight.grow)}) rotate(${flight.lean}deg)`,
        easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)',
      },
      {
        opacity: flight.fade,
        transform: `translateY(${distance.y}px) scale(${round(size * flight.shrink)}) rotate(${flight.spin}deg)`,
      },
    ] as Keyframe[],
  };
}
