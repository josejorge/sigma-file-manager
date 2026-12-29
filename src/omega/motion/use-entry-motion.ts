// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: use-entry-motion.ts
// Description: Moves the files of the open folder when they are created, renamed, sorted, filtered or deleted.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { nextTick, onScopeDispose, watch } from 'vue';
import type { Ref } from 'vue';
import { useFileBrowserContext } from '@/modules/navigator/components/file-browser/composables/use-file-browser-context';
import { getParentPath } from '@/utils/normalize-path';
import { getCurrentMotion } from './current-motion';
import { getEntryChanges } from './entry-changes';
import type { Box, ListedEntry } from './entry-changes';
import { addOpenFolder, findFolderBox, findRecycleBinBox } from './flight-targets';
import { flyTo, getPicture, lightUp } from './flight';
import type { Picture } from './flight';
import { getJourney } from './use-file-journeys';

const VIEW_SELECTOR = '.file-browser-list-view, .file-browser-grid-view';
const GRID_CLASS = 'file-browser-grid-view';
/** The grid draws itself again as soon as it knows how many columns fit. That is still the same switch. */
const VIEW_SWITCH_MS = 200;

interface Snapshot {
  folder: string | null;
  view: HTMLElement;
  entries: ListedEntry[];
  elements: Map<string, HTMLElement>;
  boxes: Map<string, Box>;
  pictures: Map<string, Picture | null>;
}

/** `getAllEntries` gives everything in the folder, also what a filter hides. */
export function useEntryMotion(
  elementRef: Readonly<Ref<HTMLElement | null>>,
  getAllEntries: () => ListedEntry[] | undefined,
) {
  const { currentPath, virtualRows } = useFileBrowserContext();
  /** The list as it was at the last change. By the time the rows change, this list is new already. */
  let lastEntries = getAllEntries() ?? [];
  let lastViewSwitch = -Infinity;

  onScopeDispose(addOpenFolder({
    path: currentPath,
    elementRef,
  }));

  function takeSnapshot(entries: ListedEntry[]): Snapshot | null {
    const view = elementRef.value?.querySelector<HTMLElement>(VIEW_SELECTOR);
    const frame = elementRef.value?.getBoundingClientRect();

    if (!view || !frame) {
      return null;
    }

    const boxes = new Map<string, Box>();
    const elements = new Map<string, HTMLElement>();
    const pictures = new Map<string, Picture | null>();

    for (const element of view.querySelectorAll<HTMLElement>('[data-entry-path]')) {
      const box = element.getBoundingClientRect();
      const path = element.dataset.entryPath ?? '';

      // The list also draws some rows above and below the ones in view.
      if (box.bottom > frame.top && box.top < frame.bottom) {
        boxes.set(path, box);
        elements.set(path, element);
        pictures.set(path, getPicture(element));
      }
    }

    return {
      folder: entries[0] ? getParentPath(entries[0].path) : currentPath.value,
      view,
      entries,
      elements,
      boxes,
      pictures,
    };
  }

  // Runs before the page changes, so the old rows can still be measured.
  watch(virtualRows, async () => {
    const before = getCurrentMotion() && takeSnapshot(lastEntries);
    lastEntries = getAllEntries() ?? [];
    await nextTick();
    const current = getCurrentMotion();
    const after = current && before && takeSnapshot(lastEntries);

    // Another folder has its own transition.
    if (!current || !before || !after || before.folder !== after.folder || before.boxes.size === 0) {
      return;
    }

    play(before, after, current);
  }, { flush: 'pre' });

  function play(before: Snapshot, after: Snapshot, current: NonNullable<ReturnType<typeof getCurrentMotion>>) {
    const options: KeyframeAnimationOptions = {
      duration: current.duration,
      easing: current.easing,
    };

    if (before.view.classList.contains(GRID_CLASS) !== after.view.classList.contains(GRID_CLASS)) {
      lastViewSwitch = performance.now();
    }

    const isOtherView = performance.now() - lastViewSwitch < VIEW_SWITCH_MS;
    const leaving = new Map<string, {
      target: Box;
      pictures: Picture[];
    }>();

    /** Rows can be wider than their pane. */
    function lightUpInView(box: Box) {
      const frame = elementRef.value!.getBoundingClientRect();
      const left = Math.max(box.left, frame.left);
      const top = Math.max(box.top, frame.top);
      lightUp({
        left,
        top,
        width: Math.min(box.left + box.width, frame.right) - left,
        height: Math.min(box.top + box.height, frame.bottom) - top,
      }, current);
    }

    for (const change of getEntryChanges(before, after)) {
      const element = after.elements.get(change.path);

      if (change.kind === 'moved' || change.kind === 'renamed') {
        const box = after.boxes.get(change.path)!;
        const move = `translate(${change.from.left - box.left}px, ${change.from.top - box.top}px)`;
        element?.animate([{
          transform: isOtherView ? `${move} scale(0.7)` : move,
          transformOrigin: 'top left',
          opacity: isOtherView ? 0.3 : 1,
        }, { transformOrigin: 'top left' }], {
          ...options,
          duration: current.duration * (isOtherView ? 1.6 : 1),
        });

        if (change.kind === 'renamed') {
          lightUpInView(box);
        }
      }
      else if (change.kind === 'shown') {
        element?.animate([{ opacity: 0 }, {}], options);
      }
      else if (change.kind === 'added') {
        element?.animate([{
          opacity: 0,
          transform: 'scale(0.8)',
        }, {}], options);
        lightUpInView(after.boxes.get(change.path)!);
      }
      else {
        const box = before.boxes.get(change.path)!;
        const picture = before.pictures.get(change.path);
        const journey = getJourney(change.path);
        const target = journey?.kind === 'folder'
          ? findFolderBox(journey.path, box)
          : journey?.kind === 'recycleBin' ? findRecycleBinBox() : null;

        if (target && picture) {
          const key = `${target.left}/${target.top}`;
          const group = leaving.get(key) ?? {
            target,
            pictures: [],
          };
          group.pictures.push(picture);
          leaving.set(key, group);
        }

        dissolve(before.elements.get(change.path)!, box, after.view, options, journey?.kind === 'nowhere');
      }
    }

    for (const { target, pictures } of leaving.values()) {
      void flyTo(pictures, target, current).then(() => lightUp(target, current)).catch(() => {});
    }
  }

  /** The row is gone already, so a copy of it fades. Inside the view, for the widths of its columns. */
  function dissolve(
    element: HTMLElement,
    box: Box,
    view: HTMLElement,
    options: KeyframeAnimationOptions,
    isForever: boolean,
  ) {
    const copy = element.cloneNode(true) as HTMLElement;
    copy.inert = true;
    copy.removeAttribute('data-entry-path');
    const frame = elementRef.value!.getBoundingClientRect();
    const cutTop = Math.max(0, frame.top - box.top);
    const cutBottom = Math.max(0, box.top + box.height - frame.bottom);
    Object.assign(copy.style, {
      position: 'fixed',
      zIndex: '3',
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      margin: '0',
      pointerEvents: 'none',
      // Nothing else keeps it from covering what is above and below the list.
      clipPath: `inset(${cutTop}px 0 ${cutBottom}px)`,
    });
    view.append(copy);
    copy.animate([{}, isForever
      ? {
          filter: 'blur(10px) saturate(3)',
          opacity: 0,
          transform: 'scale(1.04, 0.3)',
        }
      : {
          opacity: 0,
          transform: 'scale(0.94)',
        }], {
      ...options,
      easing: 'ease-in',
    }).finished.catch(() => {}).finally(() => copy.remove());
  }
}
