// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: settings.ts
// Description: Settings of the panes: how they are split, their previews and the age badges.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

export type PaneSettings = {
  /** Split view puts the panes on top of each other instead of side by side. */
  stacked: boolean;
  /** Shows a preview of the selected item inside each pane. */
  preview: boolean;
  /** The part of the pane that the preview takes, in percent. */
  previewShare: number;
  /** Colors modification dates by age. */
  ageBadges: boolean;
};

export const PREVIEW_SHARE_LIMITS = {
  min: 15,
  max: 75,
} as const;

export function clampPreviewShare(share: number): number {
  return Math.min(PREVIEW_SHARE_LIMITS.max, Math.max(PREVIEW_SHARE_LIMITS.min, share));
}

/** Builds valid settings from whatever was saved. Anything missing or wrong gets its default. */
export function parsePaneSettings(saved: unknown): PaneSettings {
  const values = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>;
  const { stacked, preview, previewShare, ageBadges } = values;

  return {
    stacked: typeof stacked === 'boolean' ? stacked : false,
    preview: typeof preview === 'boolean' ? preview : false,
    previewShare: typeof previewShare === 'number' && Number.isFinite(previewShare)
      ? clampPreviewShare(previewShare)
      : 38,
    ageBadges: typeof ageBadges === 'boolean' ? ageBadges : true,
  };
}
