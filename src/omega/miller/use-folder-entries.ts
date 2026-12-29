// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: use-folder-entries.ts
// Description: Reads a folder for a column and keeps it up to date while the column is shown.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { computed, onScopeDispose, ref, shallowRef } from 'vue';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { DIR_CHANGE_EVENT, DIR_WATCHER_DEBOUNCE_MS } from '@/modules/navigator/constants/dir-watcher';
import type { DirChangePayload } from '@/modules/navigator/constants/dir-watcher';
import { sortFileBrowserEntries } from '@/modules/navigator/components/file-browser/utils/file-browser-sort';
import { useNavigatorFolderSettings } from '@/modules/navigator/composables/use-navigator-folder-settings';
import type { DirContents, DirEntry } from '@/types/dir-entry';
import { normalizePathForComparison } from '@/utils/file-operation-paths';

/** The path must not change: make a new column for another folder. */
export function useFolderEntries(path: string) {
  const { applied } = useNavigatorFolderSettings(() => path);
  const allEntries = shallowRef<DirEntry[]>([]);
  const isLoaded = ref(false);
  const hasError = ref(false);
  let isDisposed = false;
  let lastRead = 0;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;

  const entries = computed(() => {
    const { showHiddenFiles, listSortColumn, listSortDirection } = applied.value;
    const visible = showHiddenFiles ? allEntries.value : allEntries.value.filter(entry => !entry.is_hidden);
    const sorted = sortFileBrowserEntries(visible, listSortColumn ?? 'name', listSortDirection);

    return [...sorted.filter(entry => entry.is_dir), ...sorted.filter(entry => !entry.is_dir)];
  });

  async function read() {
    lastRead += 1;
    const thisRead = lastRead;

    try {
      const contents = await invoke<DirContents>('read_dir', { path });

      if (thisRead === lastRead && !isDisposed) {
        allEntries.value = contents.entries;
        hasError.value = false;
      }
    }
    catch {
      if (thisRead === lastRead && !isDisposed) {
        allEntries.value = [];
        hasError.value = true;
      }
    }
    finally {
      isLoaded.value = true;
    }
  }

  /** Undoes a step at once when the column was already closed while the step was running. */
  function cleanUpLater(start: Promise<() => void>) {
    start
      .then((cleanUp) => {
        if (isDisposed) {
          cleanUp();
        }
        else {
          cleanUps.push(cleanUp);
        }
      })
      // Some places can't be watched. The column then shows what it read.
      .catch(() => {});
  }

  const cleanUps: Array<() => void> = [];

  cleanUpLater(invoke('watch_directory', { path }).then(() => () => {
    void invoke('unwatch_directory', { path });
  }));
  cleanUpLater(listen<DirChangePayload>(DIR_CHANGE_EVENT, (event) => {
    if (normalizePathForComparison(event.payload.watchedPath) === normalizePathForComparison(path)) {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(read, DIR_WATCHER_DEBOUNCE_MS);
    }
  }));
  void read();

  onScopeDispose(() => {
    isDisposed = true;
    clearTimeout(refreshTimer);
    cleanUps.forEach(cleanUp => cleanUp());
  });

  return {
    entries,
    isLoaded,
    hasError,
  };
}
