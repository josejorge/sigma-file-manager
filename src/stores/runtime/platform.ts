// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
//
// File: platform.ts
// Description: Runtime facts about the platform and how the app was installed.
// Author: Aleksey Hoffman
// Contributor: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2025-12-30
// Last edit date: 2026-12-29
// Version: 1.0.0

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Platform } from '@tauri-apps/plugin-os';
import { invokeWithStartupPrefetch } from '@/utils/startup-prefetch';
import { initPlatformInfo as initSharedPlatformInfo } from '@/utils/platform-info';
import { isPortableDataDir } from '@/utils/app-dirs';
import { IN_APP_UPDATES_ENABLED } from '@/omega/branding';

export function canUseDefaultFileManager(
  platform: Platform | null,
  defaultFileManagerAvailable: boolean,
): boolean {
  return platform === 'windows' && defaultFileManagerAvailable;
}

export const usePlatformStore = defineStore('platform', () => {
  const currentPlatform = ref<Platform | null>(null);
  /** Installed from a store package (Microsoft Store, Snap or Flatpak). */
  const isExternallyPackaged = ref(false);
  /** Whether the built-in updater is off: always in Omega Explorer, see IN_APP_UPDATES_ENABLED. */
  const appUpdatesManagedExternally = ref(!IN_APP_UPDATES_ENABLED);
  const supportsDefaultFileManager = ref(false);
  const isPortable = ref(false);
  const webviewCompositingDisabled = ref(false);

  const isWindows = computed(() => currentPlatform.value === 'windows');
  const isMacOS = computed(() => currentPlatform.value === 'macos');
  const isLinux = computed(() => currentPlatform.value === 'linux');
  const isUnix = computed(() => isMacOS.value || isLinux.value);
  const isMicrosoftStoreInstallation = computed(
    () => isWindows.value && isExternallyPackaged.value,
  );

  async function init() {
    const [
      platformInfo,
      externallyPackaged,
      portableDataDir,
      compositingDisabled,
      defaultFileManagerAvailable,
    ] = await Promise.all([
      initSharedPlatformInfo(),
      invokeWithStartupPrefetch<boolean>('app_updates_managed_externally').catch(() => false),
      isPortableDataDir().catch(() => false),
      invokeWithStartupPrefetch<boolean>('webview_compositing_disabled').catch(() => false),
      invokeWithStartupPrefetch<boolean>('default_file_manager_available').catch(() => false),
    ]);

    currentPlatform.value = platformInfo.os;
    isExternallyPackaged.value = externallyPackaged;
    appUpdatesManagedExternally.value = !IN_APP_UPDATES_ENABLED || externallyPackaged;
    isPortable.value = portableDataDir;
    webviewCompositingDisabled.value = compositingDisabled;
    supportsDefaultFileManager.value = canUseDefaultFileManager(
      currentPlatform.value,
      defaultFileManagerAvailable,
    );
  }

  return {
    currentPlatform,
    isExternallyPackaged,
    appUpdatesManagedExternally,
    isWindows,
    isMacOS,
    isLinux,
    isUnix,
    isMicrosoftStoreInstallation,
    supportsDefaultFileManager,
    isPortable,
    webviewCompositingDisabled,
    init,
  };
});
