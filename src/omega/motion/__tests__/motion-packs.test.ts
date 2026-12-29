// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: motion-packs.test.ts
// Description: Checks every motion pack, the check itself, and the keyframes that are made of them.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { describe, expect, it } from 'vitest';
import { createDefaultLook } from '@/omega/theme-studio/settings';
import { checkMotionPack } from '../check-motion-pack';
import { getEasing, getKeyframes, getKeyframesCss } from '../keyframes';
import { getActionMotion, getMotionCss, getMotionPack, MOTION_PACKS } from '../motion-packs';
import { DEFAULT_FLIGHT, DEFAULT_MOVES } from '../pack-format';
import { FILE_MOVES, FOLDER_MOVES } from '../styles';

const EASE: [number, number, number, number] = [0, 0, 1, 1];

function createPack(moves: unknown) {
  return {
    name: 'Test',
    description: 'For tests.',
    ease: EASE,
    time: 2,
    moves,
  };
}

it.each(MOTION_PACKS)('%s is a good pack', (pack) => {
  expect(checkMotionPack(getMotionPack(pack))).toEqual([]);
});

describe('checkMotionPack', () => {
  it('accepts the standard movements and the single choices', () => {
    expect(checkMotionPack({
      ...createPack(DEFAULT_MOVES),
      flight: DEFAULT_FLIGHT,
    })).toEqual([]);

    for (const file of Object.values(FILE_MOVES)) {
      expect(checkMotionPack(createPack({ file }))).toEqual([]);
    }

    for (const folder of Object.values(FOLDER_MOVES)) {
      expect(checkMotionPack(createPack({ folder }))).toEqual([]);
    }
  });

  it.each([
    ['unknown actions', { jump: { frames: [{ at: 0 }] } }, 'moves.jump is not known'],
    ['text that could be CSS', {
      page: {
        frames: [{
          at: 0,
          x: 'url(x)',
        }],
      },
    }, 'x must be a number'],
    ['an end that can still be seen', {
      tabOut: {
        frames: [{
          at: 100,
          y: 9,
        }],
      },
    }, 'must end with opacity 0'],
    ['a start that is missing', { page: { frames: [{ at: 10 }] } }, 'must have a frame at 0'],
    ['slow effects on many files', {
      file: {
        frames: [{
          at: 0,
          blur: 4,
        }],
      },
    }, 'moves many things'],
    ['movements that take too long', {
      page: {
        frames: [{ at: 0 }],
        time: 3,
      },
    }, 'takes 6.0 times'],
    ['flicker', {
      page: {
        frames: [0, 1, 0, 1, 0, 1].map((opacity, index) => ({
          at: index * 10,
          opacity,
        })),
      },
    }, 'turns opacity around 4 times'],
    ['frames in the wrong order', { page: { frames: [{ at: 0 }, { at: 50 }, { at: 20 }] } }, 'order of their time'],
  ])('refuses %s', (_name, moves, problem) => {
    expect(checkMotionPack(createPack(moves)).join()).toContain(problem);
  });
});

describe('getKeyframes', () => {
  it('starts with the frame and ends at rest, without a visibility of its own', () => {
    expect(getKeyframes('page', {
      frames: [{
        at: 0,
        opacity: 0,
        y: 10,
      }],
    }, EASE)).toEqual([
      {
        offset: 0,
        easing: 'cubic-bezier(0, 0, 1, 1)',
        opacity: 0,
        transform: 'translate(calc(0px + 0%), calc(10px + 0%))',
      },
      {
        offset: 1,
        transform: 'translate(calc(0px + 0%), calc(0px + 0%))',
      },
    ]);
  });

  it('mirrors a folder when going up', () => {
    const [first] = getKeyframes('folder', {
      frames: [{
        at: 0,
        x: 10,
        scale: 0.9,
        clip: [0, 100, 0, 0],
      }],
    }, EASE, { isMirrored: true });

    expect(first.transform).toBe('translate(calc(-10px + 0%), calc(0px + 0%)) scale(1.1, 1.1)');
    expect(first.clipPath).toBe('inset(0% 0% 0% 100%)');
  });

  it('mirrors the turning point, and comes from below in stacked panes', () => {
    const move = {
      frames: [{
        at: 0,
        xPart: 30,
        clip: [0, 100, 0, 0] as [number, number, number, number],
      }],
      origin: [0, 50] as [number, number],
    };
    const [mirrored] = getKeyframes('tabSwitch', move, EASE, { isMirrored: true });
    const [stacked] = getKeyframes('paneIn', move, EASE, { isStacked: true });

    expect(mirrored.transformOrigin).toBe('100% 50%');
    expect(stacked).toMatchObject({
      transform: 'translate(calc(0px + 0%), calc(0px + 30%))',
      transformOrigin: '50% 0%',
      clipPath: 'inset(0% 0% 100% 0%)',
    });
  });

  it('writes CSS', () => {
    expect(getKeyframesCss('test', [{
      offset: 0,
      easing: getEasing('jump'),
      opacity: 0,
    }, {
      offset: 1,
      clipPath: 'inset(0%)',
    }])).toBe('@keyframes test { 0% { animation-timing-function: steps(1, end); opacity: 0; } 100% { clip-path: inset(0%); } }');
  });
});

describe('looks', () => {
  it('can mix packs, and choose or leave out single movements', () => {
    const look = {
      ...createDefaultLook(),
      motionStyle: 'calm',
      filesMotion: 'bouncy',
      folderTransition: 'none' as const,
      fileEntrance: 'pop' as const,
    };

    expect(getActionMotion(look, 'tabIn')?.time).toBe(getMotionPack('calm').time);
    expect(getActionMotion(look, 'entryIn')?.time).toBe(getMotionPack('bouncy').time);
    expect(getActionMotion(look, 'folder')).toBeNull();
    expect(getActionMotion(look, 'file')?.move).toBe(FILE_MOVES.pop);
  });

  it('keeps dialogs in the center while they move', () => {
    const css = getMotionCss(createDefaultLook());

    expect(css).toMatch(/@keyframes omega-dialog \{ 0% \{[^}]*transform: translate\(-50%, -50%\)/);
    expect(css).toContain('--omega-select-time');
  });
});
