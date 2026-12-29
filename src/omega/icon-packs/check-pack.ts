// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: check-pack.ts
// Description: Finds everything that is wrong with an icon pack file.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.1.0

import { GLYPH_MOTIONS, GLYPHS, GRID_SIZE } from './glyphs';
import { BASE_COLORS, MOVES, REQUIRED_COLORS, SHAPE_GRID_SIZE } from './pack-format';

type Data = Record<string, unknown>;

/** How many numbers each path command takes. */
const NUMBER_COUNTS: Record<string, number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
};
const NUMBER = /-?(?:\d+\.?\d*|\.\d+)/g;
const MAX_PARTS = 14;
const MAX_PATH_LENGTH = 700;
const MAX_COLORS = 12;
const COLOR_NAME = /^[a-z]{2,12}$/;
const HEX_COLOR = /^#[\da-f]{6}$/i;
const FRAME_LIMITS: Record<string, [number, number]> = {
  x: [-12, 12],
  y: [-12, 12],
  rotate: [-360, 360],
  tilt: [-80, 80],
  scaleX: [0, 2],
  scaleY: [0, 2],
  opacity: [0, 1],
};
const RESTING: Record<string, number> = {
  scaleX: 1,
  scaleY: 1,
  opacity: 1,
};

/** The points of a path, with the ones that only pull on a curve. Throws when it is not valid. */
export function getPathPoints(d: string) {
  const points: [number, number][] = [];
  let x = 0;
  let y = 0;
  let start: [number, number] = [0, 0];

  if (!/^M[-\d.,\sa-zA-Z]+$/.test(d)) {
    throw new Error('is not a path that starts with M');
  }

  for (const [, command, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const kind = command.toUpperCase();
    const isRelative = command !== kind;
    const numbers = (rest.match(NUMBER) ?? []).map(Number);
    const count = NUMBER_COUNTS[kind];

    if (count === undefined || /[^\s,]/.test(rest.replace(NUMBER, ''))
      || (count === 0 ? numbers.length > 0 : numbers.length === 0 || numbers.length % count > 0)) {
      throw new Error(`has a wrong command "${command}${rest}"`);
    }

    if (kind === 'Z') {
      [x, y] = start;
    }

    for (let index = 0; index < numbers.length; index += count) {
      const step = numbers.slice(index, index + count);
      const [baseX, baseY] = isRelative ? [x, y] : [0, 0];

      if (kind === 'H') {
        x = baseX + step[0];
        points.push([x, y]);
      }
      else if (kind === 'V') {
        y = baseY + step[0];
        points.push([x, y]);
      }
      else {
        const pairs = kind === 'A' ? step.slice(5) : step;

        for (let pair = 0; pair < pairs.length; pair += 2) {
          x = baseX + pairs[pair];
          y = baseY + pairs[pair + 1];
          points.push([x, y]);
        }
      }

      if (kind === 'M' && index === 0) {
        start = [x, y];
      }
    }
  }

  return points;
}

/** Returns one sentence per problem. An empty list means that the pack can be used. */
export function checkPack(pack: unknown): string[] {
  const problems: string[] = [];

  function getData(value: unknown, where: string, allowed?: readonly string[]): Data {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      problems.push(`${where} must be an object`);
      return {};
    }

    for (const key of Object.keys(value)) {
      if (allowed && !allowed.includes(key)) {
        problems.push(`${where} has an unknown "${key}"; allowed: ${allowed.join(', ')}`);
      }
    }

    return value as Data;
  }

  function getList(value: unknown, where: string, min: number, max: number): unknown[] {
    if (!Array.isArray(value) || value.length < min || value.length > max) {
      problems.push(`${where} must be a list with ${min} to ${max} items`);
      return [];
    }

    return value;
  }

  function checkNumber(value: unknown, where: string, min: number, max: number, isRequired = false) {
    if (value === undefined && !isRequired) {
      return;
    }

    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
      problems.push(`${where} must be a number from ${min} to ${max}`);
    }
  }

  function checkChoice(value: unknown, where: string, choices: readonly unknown[], isRequired = false) {
    if ((value !== undefined || isRequired) && !choices.includes(value)) {
      problems.push(`${where} must be one of: ${choices.join(', ')}`);
    }
  }

  function checkText(value: unknown, where: string, max: number) {
    if (typeof value !== 'string' || !value.trim() || value.length > max) {
      problems.push(`${where} must be a text of at most ${max} letters`);
    }
  }

  function checkFlatColor(value: unknown, where: string) {
    const color = getData(value, where, ['base', 'mix', 'amount', 'alpha']);

    for (const key of ['base', 'mix'] as const) {
      const name = color[key];

      if ((name !== undefined || key === 'base')
        && !(typeof name === 'string' && (Object.hasOwn(BASE_COLORS, name) || HEX_COLOR.test(name)))) {
        problems.push(`${where}.${key} must be #rrggbb or one of: ${Object.keys(BASE_COLORS).join(', ')}`);
      }
    }

    if ((color.mix === undefined) !== (color.amount === undefined)) {
      problems.push(`${where} needs both "mix" and "amount", or neither`);
    }

    checkNumber(color.amount, `${where}.amount`, 0, 100);
    checkNumber(color.alpha, `${where}.alpha`, 0, 100);
  }

  const data = getData(pack, 'The pack', [
    'name', 'description', 'colors', 'tone', 'line', 'glow', 'shapes', 'placement', 'glyphs', 'motion',
  ]);
  checkText(data.name, 'name', 24);
  checkText(data.description, 'description', 160);
  checkNumber(data.glow, 'glow', 0, 4);

  const colors = getData(data.colors, 'colors');
  const colorNames = Object.keys(colors);

  if (colorNames.length > MAX_COLORS) {
    problems.push(`colors can have at most ${MAX_COLORS} entries`);
  }

  for (const name of REQUIRED_COLORS) {
    if (!colors[name]) {
      problems.push(`colors.${name} is missing`);
    }
  }

  for (const [name, color] of Object.entries(colors)) {
    if (!COLOR_NAME.test(name) || name === 'none') {
      problems.push(`colors.${name}: names are 2 to 12 lowercase letters, and not "none"`);
    }

    if (typeof color === 'object' && color !== null && 'stops' in color) {
      const gradient = getData(color, `colors.${name}`, ['angle', 'stops']);
      checkNumber(gradient.angle, `colors.${name}.angle`, 0, 360, true);
      getList(gradient.stops, `colors.${name}.stops`, 2, 6)
        .forEach((stop, index) => checkFlatColor(stop, `colors.${name}.stops[${index}]`));
    }
    else {
      checkFlatColor(color, `colors.${name}`);
    }
  }

  function checkParts(value: unknown, where: string, gridSize: number) {
    const parts = getList(value, where, 1, MAX_PARTS);

    parts.forEach((item, index) => {
      const place = `${where}[${index}]`;
      const part = getData(item, place, ['d', 'motion', 'isFilled', 'fill', 'stroke', 'line', 'opacity', 'step', 'origin']);
      checkChoice(part.motion, `${place}.motion`, GLYPH_MOTIONS);
      checkChoice(part.isFilled, `${place}.isFilled`, [true, false]);
      checkChoice(part.fill, `${place}.fill`, ['none', ...colorNames]);
      checkChoice(part.stroke, `${place}.stroke`, ['none', ...colorNames]);
      checkNumber(part.line, `${place}.line`, 0.2, 8);
      checkNumber(part.opacity, `${place}.opacity`, 0.05, 1);
      checkNumber(part.step, `${place}.step`, 0, MAX_PARTS);

      if (part.origin !== undefined) {
        getList(part.origin, `${place}.origin`, 2, 2)
          .forEach(value => checkNumber(value, `${place}.origin`, 0, gridSize, true));
      }

      if (part.motion === undefined && (part.step !== undefined || part.origin !== undefined)) {
        problems.push(`${place} has a step or origin, but no motion`);
      }

      if (typeof part.d !== 'string' || part.d.length > MAX_PATH_LENGTH) {
        problems.push(`${place}.d must be a path of at most ${MAX_PATH_LENGTH} characters`);
        return;
      }

      try {
        const outside = getPathPoints(part.d).find(point => point.some(value => value < 0 || value > gridSize));

        if (outside) {
          problems.push(`${place}.d leaves its ${gridSize} x ${gridSize} grid at ${outside.map(value => value.toFixed(1)).join(', ')}`);
        }
      }
      catch (error) {
        problems.push(`${place}.d ${(error as Error).message}`);
      }
    });

    return parts as Data[];
  }

  const tone = getData(data.tone ?? {}, 'tone', ['lightness', 'chroma', 'hues', 'usesAccent']);
  checkNumber(tone.lightness, 'tone.lightness', 30, 95);
  checkNumber(tone.chroma, 'tone.chroma', 0, 0.35);
  checkChoice(tone.usesAccent, 'tone.usesAccent', [true, false]);

  if (tone.hues !== undefined) {
    getList(tone.hues, 'tone.hues', 1, 12)
      .forEach((hue, index) => checkNumber(hue, `tone.hues[${index}]`, 0, 360, true));
  }
  else if (tone.usesAccent === false) {
    problems.push('tone.usesAccent can only be false together with tone.hues');
  }

  const line = getData(data.line ?? {}, 'line', ['shape', 'glyph', 'cap', 'join', 'isCrisp']);
  checkNumber(line.shape, 'line.shape', 0, 5);
  checkNumber(line.glyph, 'line.glyph', 0.5, 5);
  checkChoice(line.cap, 'line.cap', ['round', 'butt', 'square']);
  checkChoice(line.join, 'line.join', ['round', 'miter', 'bevel']);
  checkChoice(line.isCrisp, 'line.isCrisp', [true, false]);

  const shapeNames = ['page', 'folderBack', 'folderFront'];
  const shapes = getData(data.shapes ?? {}, 'shapes', shapeNames);

  for (const [name, parts] of Object.entries(shapes)) {
    checkParts(parts, `shapes.${name}`, SHAPE_GRID_SIZE);
  }

  const placement = getData(data.placement ?? {}, 'placement', ['page', 'folder']);

  for (const [name, value] of Object.entries(placement)) {
    const place = getData(value, `placement.${name}`, ['x', 'y', 'size']);
    checkNumber(place.size, `placement.${name}.size`, 10, 40, true);

    for (const axis of ['x', 'y'] as const) {
      checkNumber(place[axis], `placement.${name}.${axis}`, 0, SHAPE_GRID_SIZE - Number(place.size ?? 0), true);
    }
  }

  const glyphs = getData(data.glyphs ?? {}, 'glyphs', Object.keys(GLYPHS));

  for (const [name, value] of Object.entries(glyphs)) {
    const parts = checkParts(value, `glyphs.${name}`, GRID_SIZE);

    if (!parts.some(part => part?.motion)) {
      problems.push(`glyphs.${name} does not move: give at least one part a "motion"`);
    }
  }

  const motion = getData(data.motion ?? {}, 'motion', ['speed', 'steps', 'frames']);
  checkNumber(motion.speed, 'motion.speed', 0.5, 2);
  checkNumber(motion.steps, 'motion.steps', 0, 12);

  if (motion.steps !== undefined && !Number.isInteger(motion.steps)) {
    problems.push('motion.steps must be a whole number');
  }

  const moves = [...GLYPH_MOTIONS, ...MOVES];
  const allFrames = getData(motion.frames ?? {}, 'motion.frames', moves);

  for (const [name, value] of Object.entries(allFrames)) {
    const where = `motion.frames.${name}`;
    let lastAt = -1;

    if (name === 'draw') {
      problems.push(`${where}: lines that draw themselves can't be changed`);
    }

    getList(value, where, 1, 10).forEach((item, index, frames) => {
      const frame = getData(item, `${where}[${index}]`, ['at', ...Object.keys(FRAME_LIMITS)]);
      checkNumber(frame.at, `${where}[${index}].at`, 0, 75, true);

      if (Number(frame.at) <= lastAt) {
        problems.push(`${where}[${index}].at must be later than the frame before`);
      }

      lastAt = Number(frame.at);

      for (const [key, [min, max]] of Object.entries(FRAME_LIMITS)) {
        checkNumber(frame[key], `${where}[${index}].${key}`, min, max);

        // The rest of the time the icon stays as it is in the last frame.
        if (index === frames.length - 1 && frame[key] !== undefined && frame[key] !== (RESTING[key] ?? 0)
          && !(key === 'rotate' && Number(frame[key]) % 180 === 0)) {
          problems.push(`${where}: the last frame must be at rest, but ${key} is ${String(frame[key])}`);
        }
      }
    });
  }

  return problems;
}
