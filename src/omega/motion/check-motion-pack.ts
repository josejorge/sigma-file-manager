// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: check-motion-pack.ts
// Description: Finds mistakes in a motion pack, for its tests and for scripts/motion-packs.mjs.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { completeFrames } from './keyframes';
import { ACTIONS, DEFAULT_FLIGHT, getActionInfo } from './pack-format';
import type { Action, MotionFrame } from './pack-format';

type Data = Record<string, unknown>;

const FRAME_LIMITS: Record<string, [number, number]> = {
  at: [0, 100],
  x: [-400, 400],
  y: [-400, 400],
  xPart: [-100, 100],
  yPart: [-100, 100],
  scale: [0, 2],
  scaleX: [0, 2],
  scaleY: [0, 2],
  rotate: [-180, 180],
  tiltX: [-90, 90],
  tiltY: [-90, 90],
  skewX: [-45, 45],
  skewY: [-45, 45],
  opacity: [0, 1],
  blur: [0, 20],
  bright: [0.3, 2],
  saturate: [0, 3],
  hue: [-180, 180],
};
/** Slow to draw, so not for many things at the same time. */
const SLOW_VALUES = ['blur', 'bright', 'saturate', 'hue'] as const;
const FLIGHT_LIMITS: Record<string, [number, number]> = {
  jump: [-80, 160],
  grow: [0.6, 1.8],
  lean: [-180, 180],
  spin: [-720, 720],
  shrink: [0.1, 1],
  fade: [0, 1],
  time: [0.5, 1.5],
};
const MAX_FRAMES = 9;
/** Times the usual time of the app. Longer, and people wait for the app. */
const MAX_TOTAL_TIME = 4.5;
/** A ring that fades keeps nobody waiting. */
const MAX_FLASH_TIME = 8;
/** Quick flashes can be harmful to people with epilepsy. */
const MAX_FLASHES = 3;
/** How large a change is a flash, and the value at rest. */
const FLASHES = {
  opacity: [0.3, 1],
  bright: [0.3, 1],
  saturate: [1, 1],
  hue: [40, 0],
} as const;

/** Everything that is wrong, in words. Empty when the pack is good. */
export function checkMotionPack(value: unknown): string[] {
  const problems: string[] = [];

  function getData(data: unknown, place: string, allowed: string[]): Data {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
      problems.push(`${place} must be an object`);
      return {};
    }

    for (const key of Object.keys(data)) {
      if (!allowed.includes(key)) {
        problems.push(`${place}.${key} is not known`);
      }
    }

    return data as Data;
  }

  function checkNumber(data: unknown, place: string, [min, max]: [number, number], isRequired = false) {
    if (data === undefined && !isRequired) {
      return;
    }

    if (typeof data !== 'number' || !(data >= min && data <= max)) {
      problems.push(`${place} must be a number from ${min} to ${max}`);
    }
  }

  function checkNumbers(data: unknown, place: string, count: [number, number], limits: [number, number]) {
    if (!Array.isArray(data) || data.length < count[0] || data.length > count[1]) {
      problems.push(`${place} must be a list of ${count[0] === count[1] ? count[0] : count.join(' to ')} numbers`);
      return;
    }

    data.forEach((item, index) => checkNumber(item, `${place}[${index}]`, limits, true));
  }

  function checkEase(ease: unknown, place: string) {
    if (ease === undefined || ease === 'jump') {
      return;
    }

    if (Array.isArray(ease)) {
      checkNumbers(ease, place, [4, 4], [-1, 2]);
      checkNumber(ease[0], `${place}[0]`, [0, 1]);
      checkNumber(ease[2], `${place}[2]`, [0, 1]);
      return;
    }

    const { points } = getData(ease, place, ['points']);
    checkNumbers(points, `${place}.points`, [3, 40], [-0.6, 1.6]);

    if (Array.isArray(points) && (points[0] !== 0 || points.at(-1) !== 1)) {
      problems.push(`${place}.points must start with 0 and end with 1`);
    }
  }

  function checkFlashes(frames: MotionFrame[], place: string) {
    for (const name of Object.keys(FLASHES) as (keyof typeof FLASHES)[]) {
      const [size, rest] = FLASHES[name];
      const values = frames.map(frame => frame[name] ?? rest);
      let turn: number = values[0];
      let direction = 0;
      let flashes = 0;

      for (const item of values) {
        const step = Math.sign(item - turn);

        if (Math.abs(item - turn) >= size && step !== direction) {
          flashes += direction === 0 ? 0 : 1;
          direction = step;
          turn = item;
        }
        else if (step === direction) {
          turn = item;
        }
      }

      if (flashes > MAX_FLASHES) {
        problems.push(`${place} turns ${name} around ${flashes} times, and ${MAX_FLASHES} is the most`);
      }
    }
  }

  function checkMove(action: Action, data: unknown, packTime: number) {
    const place = `moves.${action}`;
    const { kind, isMany, hasOrigin } = getActionInfo(action);
    const move = getData(data, place, ['frames', 'time', 'ease', 'origin', 'stagger']);
    checkNumber(move.time, `${place}.time`, [0.3, 3]);
    checkNumber(move.stagger, `${place}.stagger`, [0, 4]);
    checkEase(move.ease, `${place}.ease`);

    if (move.stagger !== undefined && !isMany) {
      problems.push(`${place}.stagger is only for file and menuItem`);
    }

    if (move.origin !== undefined) {
      checkNumbers(move.origin, `${place}.origin`, [2, 2], [-50, 150]);

      if (hasOrigin) {
        problems.push(`${place}.origin is not allowed: it grows out of what was clicked`);
      }
    }

    const total = packTime * (typeof move.time === 'number' ? move.time : 1);

    const maxTime = kind === 'flash' ? MAX_FLASH_TIME : MAX_TOTAL_TIME;

    if (total > maxTime) {
      problems.push(`${place} takes ${total.toFixed(1)} times the usual time, and ${maxTime} is the most`);
    }

    if (!Array.isArray(move.frames) || move.frames.length === 0 || move.frames.length > MAX_FRAMES) {
      problems.push(`${place}.frames must be a list of 1 to ${MAX_FRAMES} frames`);
      return;
    }

    const before = problems.length;
    move.frames.forEach((item, index) => {
      const framePlace = `${place}.frames[${index}]`;
      const frame = getData(item, framePlace, [...Object.keys(FRAME_LIMITS), 'clip', 'ease']);

      for (const [name, limits] of Object.entries(FRAME_LIMITS)) {
        checkNumber(frame[name], `${framePlace}.${name}`, limits, name === 'at');
      }

      if (frame.clip !== undefined) {
        checkNumbers(frame.clip, `${framePlace}.clip`, [4, 4], [-20, 100]);
      }

      checkEase(frame.ease, `${framePlace}.ease`);
    });

    if (problems.length > before) {
      return;
    }

    const frames = move.frames as MotionFrame[];
    const first = frames[0];
    const last = frames.at(-1)!;

    if (frames.some((frame, index) => index > 0 && frame.at <= frames[index - 1].at)) {
      problems.push(`${place}.frames must be in the order of their time`);
    }

    if ((kind === 'enter' || kind === 'flash') !== (first.at === 0)) {
      problems.push(`${place} must ${first.at === 0 ? 'not ' : ''}have a frame at 0`);
    }

    if ((kind === 'leave' || kind === 'flash') !== (last.at === 100)) {
      problems.push(`${place} must ${last.at === 100 ? 'not ' : ''}have a frame at 100`);
    }

    if ((kind === 'leave' || kind === 'flash') && last.opacity !== 0) {
      problems.push(`${place} must end with opacity 0`);
    }

    if (kind === 'flash' && first.opacity !== 0) {
      problems.push(`${place} must start with opacity 0`);
    }

    if ((kind === 'pulse' || action === 'paneStay') && frames.some(({ opacity = 1 }) => opacity < 0.5)) {
      problems.push(`${place} was visible already, so its opacity can't go below 0.5`);
    }

    if (isMany && frames.some(frame => SLOW_VALUES.some(name => frame[name] !== undefined))) {
      problems.push(`${place} moves many things at the same time, so it can't use ${SLOW_VALUES.join(', ')}`);
    }

    checkFlashes(completeFrames(action, frames), place);
  }

  const pack = getData(value, 'pack', ['name', 'description', 'ease', 'time', 'moves', 'flight']);

  for (const key of ['name', 'description']) {
    if (typeof pack[key] !== 'string' || pack[key].trim() === '') {
      problems.push(`pack.${key} must be a text`);
    }
  }

  checkNumber(pack.time, 'time', [0.6, 3.2], true);
  checkEase(pack.ease ?? null, 'ease');

  if (pack.ease === 'jump') {
    problems.push('ease can only be "jump" in a move or a frame');
  }

  const packTime = typeof pack.time === 'number' ? pack.time : 1;

  for (const [action, move] of Object.entries(getData(pack.moves ?? {}, 'moves', Object.keys(ACTIONS)))) {
    if (action in ACTIONS) {
      checkMove(action as Action, move, packTime);
    }
  }

  if (pack.flight !== undefined) {
    const flight = getData(pack.flight, 'flight', Object.keys(FLIGHT_LIMITS));

    for (const [name, limits] of Object.entries(FLIGHT_LIMITS)) {
      checkNumber(flight[name], `flight.${name}`, limits, name in DEFAULT_FLIGHT);
    }
  }

  return problems;
}
