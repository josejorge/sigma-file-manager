// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: use-file-journeys.ts
// Description: Remembers where files are going, sends copies there, and lights up the folder when it is done.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.2.0

import { react } from '@/omega/live-background/reactions';
import { useCopyMoveJobsStore } from '@/stores/runtime/copy-move-jobs';
import { useDeleteJobsStore } from '@/stores/runtime/delete-jobs';
import { arePathsEquivalent, normalizePathForComparison } from '@/utils/file-operation-paths';
import { getParentPath } from '@/utils/normalize-path';
import { getCurrentMotion } from './current-motion';
import { findFolderBox } from './flight-targets';
import { flyTo, getPicture, lightUp } from './flight';

export type Journey
  = | {
    kind: 'folder';
    path: string;
  }
  | { kind: 'recycleBin' | 'nowhere' };

/** The list of files can take a moment to notice that something is gone. */
const FORGET_AFTER_MS = 5000;

const journeys = new Map<string, Journey>();

/** Why a file is leaving its folder. Undefined when another program did it. */
export function getJourney(path: string) {
  return journeys.get(normalizePathForComparison(path));
}

function remember(paths: string[], journey: Journey) {
  const keys = paths.map(normalizePathForComparison);
  keys.forEach(key => journeys.set(key, journey));

  return () => setTimeout(() => {
    for (const key of keys) {
      // The same file can already be on its next journey.
      if (journeys.get(key) === journey) {
        journeys.delete(key);
      }
    }
  }, FORGET_AFTER_MS);
}

function getPictures(paths: string[]) {
  const elements = [...document.querySelectorAll<HTMLElement>('.file-browser [data-entry-path]')];

  return paths.flatMap((path) => {
    const element = elements.find(({ dataset }) => dataset.entryPath === path);

    return (element && getPicture(element)) ?? [];
  });
}

/** Copies stay where they are, so nothing in the list tells that they were sent. */
async function sendCopies(sourcePaths: string[], destinationPath: string) {
  const current = getCurrentMotion('files');
  const pictures = getPictures(sourcePaths);
  const target = findFolderBox(destinationPath, pictures[0]?.box);

  if (current && target && pictures.length > 0) {
    await flyTo(pictures, target, current);
  }
}

/** Call once, in the main window. Sigma's stores are only watched, so their code stays unchanged. */
export function useFileJourneys() {
  useCopyMoveJobsStore().$onAction(({ name, args, after, onError }) => {
    if (name !== 'startJob') {
      return;
    }

    const [kind, sourcePaths, destinationPath] = args;
    const staysInFolder = sourcePaths.some(path => arePathsEquivalent(getParentPath(path) ?? '', destinationPath));

    const forget = kind === 'move'
      ? remember(sourcePaths, {
          kind: 'folder',
          path: destinationPath,
        })
      : () => {};

    /** Moved files light up their folder when they land, see use-entry-motion.ts. */
    const lightsUpLater = kind === 'move' && getPictures(sourcePaths).length > 0;
    const flight = kind === 'copy' && !staysInFolder
      ? sendCopies(sourcePaths, destinationPath).catch(() => {})
      : Promise.resolve();

    after(async (result) => {
      forget();
      await flight;
      const current = getCurrentMotion('files');
      const target = findFolderBox(destinationPath);

      if (!result.cancelled) {
        react(result.success ? 'arrive' : 'fail', target);
      }

      if (result.success && current && target && !staysInFolder && !lightsUpLater) {
        lightUp(target, current);
      }
    });
    onError(forget);
  });

  useDeleteJobsStore().$onAction(({ name, args, after, onError }) => {
    if (name !== 'startJob') {
      return;
    }

    const [paths, useTrash] = args;
    const forget = remember(paths, { kind: useTrash ? 'recycleBin' : 'nowhere' });
    // Read now, because the files are gone afterwards.
    const box = findFolderBox(paths[0]) ?? findFolderBox(getParentPath(paths[0]) ?? '');
    after(({ success, cancelled }) => {
      forget();

      if (!cancelled) {
        react(success ? useTrash ? 'trash' : 'erase' : 'fail', box);
      }
    });
    onError(forget);
  });
}
