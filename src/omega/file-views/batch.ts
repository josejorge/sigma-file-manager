// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: batch.ts
// Description: Collects single questions from many rows and asks the backend for all of them at once.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { shallowRef } from 'vue';
import type { ShallowRef } from 'vue';

const COLLECT_MS = 40;
const MAX_REMEMBERED = 5000;

/**
 * `ask` gets all keys that rows asked for within a moment, and answers in the same order. A row
 * that asks for the same key again gets the answer from before, unless its version changed.
 */
export function createBatchedLookup<Answer>(ask: (keys: string[]) => Promise<Array<Answer | null>>) {
  const answers = new Map<string, ShallowRef<Answer | null>>();
  let waiting: Array<{
    key: string;
    answer: ShallowRef<Answer | null>;
  }> = [];

  async function askForWaiting() {
    const questions = waiting;
    waiting = [];

    try {
      const results = await ask(questions.map(({ key }) => key));
      questions.forEach(({ answer }, index) => {
        answer.value = results[index] ?? null;
      });
    }
    catch (error) {
      console.warn('Details of files could not be read:', error);
    }
  }

  return function lookUp(key: string, version: string | number): ShallowRef<Answer | null> {
    const versionedKey = `${key}|${version}`;
    const known = answers.get(versionedKey);

    if (known) {
      return known;
    }

    if (answers.size >= MAX_REMEMBERED) {
      answers.delete(answers.keys().next().value!);
    }

    const answer = shallowRef<Answer | null>(null);
    answers.set(versionedKey, answer);

    if (waiting.length === 0) {
      setTimeout(askForWaiting, COLLECT_MS);
    }

    waiting.push({
      key,
      answer,
    });

    return answer;
  };
}
