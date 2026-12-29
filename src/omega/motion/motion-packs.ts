// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: motion-packs.ts
// Description: Loads the motion packs in the packs folder, and finds the movement that a look uses for each action.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.1.0

import { shallowReactive } from 'vue';
import type { ThemeLook } from '@/omega/theme-studio/settings';
import { getEasing, getKeyframes, getKeyframesCss } from './keyframes';
import { ACTIONS, DEFAULT_MOVES, getActionInfo } from './pack-format';
import type {
  Action, Ease, MotionGroup, MotionPackFile, Move,
} from './pack-format';
import { FILE_MOVES, FOLDER_MOVES } from './styles';

const files = import.meta.glob<MotionPackFile>('./packs/*.json', {
  eager: true,
  import: 'default',
});

/** The built-in ones are checked by the tests, so the app doesn't check them again. */
const packs = shallowReactive(new Map(Object.entries(files).map(([path, pack]) => [
  path.replace(/^.*\/|\.json$/g, ''),
  pack,
])));
const FIRST_PACKS = ['calm', 'snappy', 'bouncy'];
const builtIn = [
  ...FIRST_PACKS,
  ...[...packs.keys()].filter(pack => !FIRST_PACKS.includes(pack)),
];

/** The names of the files without their ending. The plain ones come first, those of the user last. */
export const MOTION_PACKS: string[] = shallowReactive([...builtIn]);

/** Replaces the packs of the user, which must be checked already. Returns the names that are taken. */
export function setOwnMotionPacks(own: Map<string, MotionPackFile>): string[] {
  const added = [...own.keys()].filter(pack => !builtIn.includes(pack));

  for (const old of MOTION_PACKS.slice(builtIn.length)) {
    if (!added.includes(old)) {
      packs.delete(old);
    }
  }

  added.forEach(pack => packs.set(pack, own.get(pack)!));
  MOTION_PACKS.splice(builtIn.length, Infinity, ...added);
  return [...own.keys()].filter(pack => builtIn.includes(pack));
}

/** A look can still name a pack that the user has just removed. */
export function getMotionPack(id: string): MotionPackFile {
  return packs.get(id) ?? packs.get(FIRST_PACKS[0])!;
}

/** The pack that a look uses for this group: its own choice, or the one for everything. */
export function getPackOf(look: ThemeLook, group: MotionGroup): MotionPackFile {
  const own = {
    folder: 'pack',
    list: 'pack',
    panes: look.panesMotion,
    windows: look.windowsMotion,
    files: look.filesMotion,
  }[group];

  return getMotionPack(own === 'pack' ? look.motionStyle : own);
}

export interface ActionMotion {
  move: Move;
  ease: Ease;
  /** Times the usual time of the app. */
  time: number;
}

/** Null when the look has no movement for this. */
export function getActionMotion(look: ThemeLook, action: Action): ActionMotion | null {
  const { ease, time, moves } = getPackOf(look, getActionInfo(action).group);
  let move: Move | null = moves?.[action] ?? DEFAULT_MOVES[action];

  if (action === 'folder' && look.folderTransition !== 'pack') {
    move = look.folderTransition === 'none' ? null : FOLDER_MOVES[look.folderTransition];
  }
  else if (action === 'file' && look.fileEntrance !== 'pack') {
    move = look.fileEntrance === 'none' ? null : FILE_MOVES[look.fileEntrance];
  }

  return move && {
    move,
    ease,
    time: time * (move.time ?? 1),
  };
}

/** What motion.css moves, without scripts. */
const CSS_ACTIONS = (Object.keys(ACTIONS) as Action[])
  .filter(action => getActionInfo(action).group === 'windows' || action === 'select');
/** Dialogs are centered with a transform, which their movement replaces. */
const DIALOG_TRANSFORM = 'translate(-50%, -50%)';

/** For motion.css: the keyframes and times of a look. */
export function getMotionCss(look: ThemeLook): string {
  const { ease, time } = getPackOf(look, 'windows');
  const variables = [
    `--omega-ease: ${getEasing(ease)};`,
    `--omega-time: calc(var(--motion-layout) * ${time});`,
  ];
  const keyframes: string[] = [];

  for (const action of CSS_ACTIONS) {
    const motion = getActionMotion(look, action)!;
    const name = `omega-${action.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
    keyframes.push(getKeyframesCss(name, getKeyframes(action, motion.move, motion.ease, {
      before: action === 'dialog' ? DIALOG_TRANSFORM : '',
    })));
    variables.push(`--${name}-time: calc(var(--motion-layout) * ${motion.time});`);

    if (motion.move.stagger !== undefined) {
      variables.push(`--${name}-stagger: ${motion.move.stagger};`);
    }
  }

  return [`:root { ${variables.join(' ')} }`, ...keyframes].join('\n');
}
