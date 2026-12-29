// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: commands.test.ts
// Description: Checks that damaged Open with commands are left out.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { expect, it } from 'vitest';
import { parseOpenWithCommands } from '../commands';

it('keeps complete commands only', () => {
  const command = {
    id: '1',
    name: 'Editor',
    programPath: 'E:/Apps/editor.exe',
    arguments: '',
  };

  expect(parseOpenWithCommands({ commands: [command, null, { id: '2' }, 'text'] })).toEqual({ commands: [command] });
  expect(parseOpenWithCommands(undefined)).toEqual({ commands: [] });
  expect(parseOpenWithCommands({ commands: 'text' })).toEqual({ commands: [] });
});
