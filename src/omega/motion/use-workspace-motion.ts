// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: use-workspace-motion.ts
// Description: Moves tabs and panes: opening, closing, switching, splitting, stacking and linking.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 2.0.0

import { computed, nextTick, watch } from 'vue';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import { usePanesStore } from '@/omega/panes/store';
import { getCurrentMotion } from './current-motion';
import type { CurrentMotion } from './current-motion';
import { lightUp } from './flight';
import { getTabChanges } from './tab-changes';

const TAB_SELECTOR = '.tab-bar .tab';
const PANES_SELECTOR = '.navigator-page__panes';
const PANE_SELECTOR = '.navigator-page__pane';

/** Call once, in the main window. */
export function useWorkspaceMotion() {
  const workspacesStore = useWorkspacesStore();
  const panesStore = usePanesStore();
  const tabIds = computed(() => (workspacesStore.currentWorkspace?.tabGroups ?? []).map(group => group[0]?.id ?? ''));
  const currentId = computed(() => workspacesStore.currentTabGroup?.[0]?.id);
  const paneCount = computed(() => workspacesStore.currentTabGroup?.length ?? 0);

  function getTabElements(ids: string[]) {
    const elements = document.querySelectorAll<HTMLElement>(TAB_SELECTOR);

    // During a drag there is a copy of a tab, so the positions can't be told apart.
    return elements.length === ids.length ? new Map(ids.map((id, index) => [id, elements[index]])) : null;
  }

  function getLefts(elements: Map<string, HTMLElement>) {
    return new Map([...elements].map(([id, element]) => [id, element.getBoundingClientRect().left]));
  }

  // Runs before the page changes, so the old tabs can still be measured.
  watch(() => tabIds.value.join('|'), async (_key, oldKey) => {
    const current = getCurrentMotion('panes');
    const oldElements = getTabElements(oldKey ? oldKey.split('|') : []);

    if (!current || !oldElements || oldElements.size === 0) {
      return;
    }

    const oldLefts = getLefts(oldElements);
    const copies = new Map([...oldElements].map(([id, element]) => [id, {
      copy: element.cloneNode(true) as HTMLElement,
      box: element.getBoundingClientRect(),
    }]));
    await nextTick();
    const elements = getTabElements(tabIds.value);

    if (!elements) {
      return;
    }

    const options = {
      duration: current.duration,
      easing: current.easing,
    };

    for (const { id, kind, offset } of getTabChanges(oldLefts, getLefts(elements))) {
      if (kind === 'moved') {
        elements.get(id)?.animate([{ transform: `translateX(${offset}px)` }, {}], options);
      }
      else if (kind === 'added') {
        current.play(elements.get(id), 'tabIn');
      }
      else {
        removeCopy(copies.get(id)!, current);
      }
    }
  }, { flush: 'pre' });

  /** The closed tab is gone already, so a copy of it falls away. */
  function removeCopy({ copy, box }: {
    copy: HTMLElement;
    box: DOMRect;
  }, current: CurrentMotion) {
    copy.inert = true;
    Object.assign(copy.style, {
      position: 'fixed',
      zIndex: '100',
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      pointerEvents: 'none',
    });
    document.body.append(copy);
    current.play(copy, 'tabOut')?.finished.catch(() => {}).finally(() => copy.remove());
  }

  watch([currentId, paneCount], async ([id, count], [oldId, oldCount]) => {
    const current = getCurrentMotion('panes');
    const isMirrored = tabIds.value.indexOf(id ?? '') < tabIds.value.indexOf(oldId ?? '');
    await nextTick();

    if (!current || !oldId) {
      return;
    }

    const isStacked = panesStore.settings.stacked;

    if (id !== oldId) {
      current.play(document.querySelector(PANES_SELECTOR), 'tabSwitch', { isMirrored });
    }
    else if (count > oldCount) {
      current.play(document.querySelectorAll(PANE_SELECTOR)[1], 'paneIn', { isStacked });
    }
    else if (count < oldCount) {
      current.play(document.querySelector(PANE_SELECTOR), 'paneStay', { isStacked });
    }
  }, { flush: 'pre' });

  watch(() => panesStore.settings.stacked, async () => {
    const current = getCurrentMotion('panes');
    const panes = [...document.querySelectorAll<HTMLElement>(PANE_SELECTOR)];
    const oldBoxes = panes.map(pane => pane.getBoundingClientRect());
    await nextTick();

    if (!current || panes.length < 2) {
      return;
    }

    panes.forEach((pane, index) => {
      const oldBox = oldBoxes[index];
      const box = pane.getBoundingClientRect();
      pane.animate([{
        transform: `translate(${oldBox.left - box.left}px, ${oldBox.top - box.top}px) scale(${oldBox.width / box.width}, ${oldBox.height / box.height})`,
        transformOrigin: 'top left',
      }, { transformOrigin: 'top left' }], {
        duration: current.duration,
        easing: current.easing,
      });
    });
  }, { flush: 'pre' });

  watch(() => workspacesStore.currentSplitViewMode, async (mode) => {
    await nextTick();
    const current = getCurrentMotion('panes');

    if (current && mode === 'linked') {
      document.querySelectorAll(PANE_SELECTOR).forEach(pane => lightUp(pane.getBoundingClientRect(), current));
    }
  });
}
