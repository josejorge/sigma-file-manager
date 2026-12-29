// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: commands.ts
// Description: The user's own Open with commands, and how they are read from saved data.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

export type OpenWithCommand = {
  id: string;
  name: string;
  programPath: string;
  arguments: string;
};

const FIELDS = ['id', 'name', 'programPath', 'arguments'] as const;

function isCommand(value: unknown): value is OpenWithCommand {
  return typeof value === 'object' && value !== null
    && FIELDS.every(field => typeof (value as Record<string, unknown>)[field] === 'string');
}

/** Leaves out anything that is not a complete command. */
export function parseOpenWithCommands(saved: unknown): { commands: OpenWithCommand[] } {
  const commands = (saved as { commands?: unknown } | null | undefined)?.commands;

  return { commands: Array.isArray(commands) ? commands.filter(isCommand) : [] };
}
