// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: entry-changes.test.ts
// Description: Checks how changes of a folder are told apart.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { expect, it } from 'vitest';
import { getEntryChanges } from '../entry-changes';

function list(paths: string[], size = 1) {
  return paths.map(path => ({
    path,
    size,
    modified_time: 1,
    is_dir: false,
  }));
}

/** One row of 10 pixels per path. */
function boxes(paths: string[]) {
  return new Map(paths.map((path, index) => [path, {
    left: 0,
    top: index * 10,
    width: 100,
    height: 10,
  }]));
}

function getKinds(before: Parameters<typeof getEntryChanges>[0], after: Parameters<typeof getEntryChanges>[1]) {
  return Object.fromEntries(getEntryChanges(before, after).map(({ path, kind }) => [path, kind]));
}

it('moves the files below a deleted one, and leaves the others alone', () => {
  expect(getKinds({
    boxes: boxes(['a', 'b', 'c']),
    entries: list(['a', 'b', 'c']),
  }, {
    boxes: boxes(['a', 'c', 'd']),
    entries: list(['a', 'c', 'd', 'e'], 2),
  })).toEqual({
    b: 'removed',
    c: 'moved',
    d: 'added',
  });
});

it('knows that a filter neither creates nor deletes files', () => {
  const entries = list(['a', 'b', 'c']);

  expect(getKinds({
    boxes: boxes(['a', 'b', 'c']),
    entries,
  }, {
    boxes: boxes(['c']),
    entries,
  })).toEqual({ c: 'moved' });
  expect(getKinds({
    boxes: boxes(['c']),
    entries,
  }, {
    boxes: boxes(['a', 'b', 'c']),
    entries,
  })).toEqual({
    a: 'shown',
    b: 'shown',
    c: 'moved',
  });
});

it('follows a renamed file, but not a replaced one', () => {
  const before = {
    boxes: boxes(['a', 'b']),
    entries: list(['a', 'b']),
  };

  expect(getEntryChanges(before, {
    boxes: boxes(['b', 'z']),
    entries: list(['b', 'z']),
  })).toContainEqual({
    kind: 'renamed',
    path: 'z',
    from: before.boxes.get('a'),
  });
  expect(getKinds(before, {
    boxes: boxes(['b', 'z']),
    entries: [...list(['b']), ...list(['z'], 5)],
  })).toEqual({
    a: 'removed',
    b: 'moved',
    z: 'added',
  });
});
