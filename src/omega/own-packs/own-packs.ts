// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: own-packs.ts
// Description: Loads the icon and motion packs from the data folder, and checks them before use.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { shallowRef } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import { checkPack } from '@/omega/icon-packs/check-pack';
import { setOwnIconPacks } from '@/omega/icon-packs/packs';
import { checkMotionPack } from '@/omega/motion/check-motion-pack';
import { setOwnMotionPacks } from '@/omega/motion/motion-packs';

export type PackKind = 'icons' | 'motion';

interface PackFileContent {
  kind: PackKind;
  id: string;
  /** Null when it is too large or not a text. */
  content: string | null;
}

export interface OwnPack {
  kind: PackKind;
  id: string;
  /** What the author has to correct. Only packs without problems are used. */
  problems: string[];
}

/** The name ends up in class names and settings. */
const VALID_ID = /^[a-z][a-z0-9-]{0,39}$/;

const KINDS = {
  icons: {
    check: checkPack,
    use: setOwnIconPacks,
  },
  motion: {
    check: checkMotionPack,
    use: setOwnMotionPacks,
  },
};

export const ownPacks = shallowRef<OwnPack[]>([]);

function readPack({ kind, id, content }: PackFileContent): {
  pack?: unknown;
  problems: string[];
} {
  if (!VALID_ID.test(id)) {
    return { problems: ['The file name may only have small letters, digits and dashes, and starts with a letter'] };
  }

  if (content === null) {
    return { problems: ['The file is larger than 1 MB or not a text file'] };
  }

  try {
    // Some editors put an invisible mark at the start, which is not valid JSON.
    const pack: unknown = JSON.parse(content.replace(/^\uFEFF/, ''));
    return {
      pack,
      problems: KINDS[kind].check(pack),
    };
  }
  catch (error) {
    return { problems: [error instanceof Error ? error.message : String(error)] };
  }
}

/** Call it before the settings are read, which drop the names of packs that don't exist. */
export async function loadOwnPacks() {
  try {
    const files = (await invoke<PackFileContent[]>('omega_read_own_packs')).map(file => ({
      ...file,
      ...readPack(file),
    }));

    for (const kind of Object.keys(KINDS) as PackKind[]) {
      const usable = files.filter(file => file.kind === kind && file.problems.length === 0);
      const taken = KINDS[kind].use(new Map(usable.map(({ id, pack }) => [id, pack as never])));

      for (const file of usable.filter(({ id }) => taken.includes(id))) {
        file.problems.push('Omega Explorer has a pack with this name. Give the file another one');
      }
    }

    ownPacks.value = files.map(({ kind, id, problems }) => ({
      kind,
      id,
      problems,
    }));
  }
  catch (error) {
    // The app works without them.
    console.error('The own packs could not be read:', error);
  }
}

/** Creates the folder first when it is missing. */
export function getOwnPacksFolder(kind: PackKind) {
  return invoke<string>('omega_own_packs_folder', { kind });
}
