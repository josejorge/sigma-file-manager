// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: column-selection.test.ts
// Description: Checks selecting in columns, and which list gets dropped files.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { afterEach, describe, expect, it } from 'vitest';
import { ref } from 'vue';
import {
  findDropContainerAt,
  registerDropContainer,
  unregisterDropContainer,
} from '@/composables/use-drop-target-registry';
import type { DirEntry } from '@/types/dir-entry';
import { getClickedSelection } from '../column-selection';

function entry(path: string) {
  return { path } as DirEntry;
}

const entries = ['D:/a', 'D:/b', 'D:/c', 'D:/d'].map(entry);
const [a, b, c, d] = entries;
const elsewhere = entry('C:/x');

describe('getClickedSelection', () => {
  it.each([
    ['adds with Ctrl, also from another folder', [elsewhere], b, undefined, true, [elsewhere, b]],
    ['lets go of the folder around it', [entry('D:/'), a], b, undefined, true, [a, b]],
    ['lets go of what is inside it', [entry('D:/b/x'), entry('D:/bb')], b, undefined, true, [entry('D:/bb'), b]],
    ['removes with Ctrl', [a, b], a, undefined, true, [b]],
    ['selects a range with Shift', [elsewhere, d], c, a, false, [a, b, c]],
    ['selects a range upwards', [], a, c, false, [a, b, c]],
    ['adds a range with Ctrl and Shift', [elsewhere], b, a, true, [elsewhere, a, b]],
    ['selects one item when the range has no start here', [a], b, elsewhere, false, [b]],
  ])('%s', (_name, selected, clicked, rangeStart, isToggle, expected) => {
    expect(getClickedSelection({
      selected,
      entries,
      entry: clicked,
      rangeStart,
      isToggle,
    })).toEqual(expected);
  });
});

describe('findDropContainerAt', () => {
  const ids: number[] = [];

  function addContainer(left: number, top: number, right: number, bottom: number) {
    const element = {
      getBoundingClientRect: () => ({
        left,
        top,
        right,
        bottom,
      }),
    } as Element;
    const id = registerDropContainer({
      componentRef: ref(element),
      entriesContainerRef: ref(null),
    });
    ids.push(id);
    return id;
  }

  afterEach(() => {
    ids.splice(0).forEach(unregisterDropContainer);
  });

  it('finds the column in a pane, and the pane next to it', () => {
    const topPane = addContainer(0, 0, 100, 50);
    const topColumn = addContainer(0, 0, 30, 50);
    const bottomPane = addContainer(0, 51, 100, 100);

    expect(findDropContainerAt(10, 10)?.id).toBe(topColumn);
    expect(findDropContainerAt(60, 10)?.id).toBe(topPane);
    expect(findDropContainerAt(60, 80)?.id).toBe(bottomPane);
    expect(findDropContainerAt(200, 10)).toBeNull();
  });
});
