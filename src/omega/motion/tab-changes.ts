// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: tab-changes.ts
// Description: Works out what happened to a row of tabs between two moments.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

export type TabChange = {
  id: string;
  kind: 'added' | 'moved' | 'removed';
  /** Pixels that a moved tab has to come from. */
  offset: number;
};

/** Both maps hold the left edge of each tab by its id. Tabs that stayed in place are left out. */
export function getTabChanges(before: Map<string, number>, after: Map<string, number>): TabChange[] {
  const changes: TabChange[] = [];

  for (const [id, left] of after) {
    const oldLeft = before.get(id);

    if (oldLeft === undefined) {
      changes.push({
        id,
        kind: 'added',
        offset: 0,
      });
    }
    else if (Math.abs(oldLeft - left) >= 1) {
      changes.push({
        id,
        kind: 'moved',
        offset: oldLeft - left,
      });
    }
  }

  for (const id of before.keys()) {
    if (!after.has(id)) {
      changes.push({
        id,
        kind: 'removed',
        offset: 0,
      });
    }
  }

  return changes;
}
