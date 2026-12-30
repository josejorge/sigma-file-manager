// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: drive-disconnect-policy.ts
// Description: Decides which drives offer "Disconnect" or "Unmount".
// Author: Aleksey Hoffman
// Contributor: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.1.0

import type { DirEntry } from '@/types/dir-entry';
import type { DriveEntryMetadata } from '@/types/drive-info';

export type DisconnectDriveTarget = {
  devicePath: string;
  mountPoint: string;
  driveType: string;
};

export type DisconnectDriveResult = {
  success: boolean;
  error?: string;
};

export function canDisconnectDriveMetadata(
  metadata: DriveEntryMetadata,
  platform: string | null,
): boolean {
  if (!metadata.is_mounted) {
    return false;
  }

  if (metadata.drive_type === 'Network') {
    // Omega: Windows can't disconnect the drives of rclone and similar programs. They have no device path.
    return platform !== 'windows' || metadata.device_path !== '';
  }

  if (metadata.drive_type === 'WSL') {
    return false;
  }

  if (platform === 'windows') {
    return false;
  }

  return metadata.is_removable;
}

export function canDisconnectDriveEntry(
  entry: DirEntry,
  platform: string | null,
): boolean {
  if (!entry.is_dir) {
    return false;
  }

  return entry.drive_metadata
    ? canDisconnectDriveMetadata(entry.drive_metadata, platform)
    : false;
}

export function getDisconnectDriveTarget(entry: DirEntry): DisconnectDriveTarget | null {
  const metadata = entry.drive_metadata;

  if (!metadata) {
    return null;
  }

  return {
    devicePath: metadata.device_path,
    mountPoint: metadata.mount_point,
    driveType: metadata.drive_type,
  };
}
