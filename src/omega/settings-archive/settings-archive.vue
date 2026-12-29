<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: settings-archive.vue
Description: Exports all settings to one file and imports them, on the settings page.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { invoke } from '@tauri-apps/api/core';
import { open, save } from '@tauri-apps/plugin-dialog';
import { ArchiveRestoreIcon, DownloadIcon, RotateCwIcon, UploadIcon } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { SettingsItem } from '@/modules/settings';

const { t } = useI18n();
const isBusy = ref(false);
/** An import is unpacked and waits for the restart. */
const isReady = ref(false);

const filters = [{
  name: t('omega.settingsArchive.fileType'),
  extensions: ['zip'],
}];

async function run(task: () => Promise<void>) {
  isBusy.value = true;

  try {
    await task();
  }
  catch (error) {
    toast.error(t('omega.settingsArchive.failed'), { description: String(error) });
  }
  finally {
    isBusy.value = false;
  }
}

function exportSettings() {
  return run(async () => {
    const path = await save({
      defaultPath: `omega-explorer-settings-${new Date().toISOString().slice(0, 10)}.zip`,
      filters,
    });

    if (path) {
      await invoke('omega_export_settings', { path });
      toast.success(t('omega.settingsArchive.exported'), { description: path });
    }
  });
}

function importSettings() {
  return run(async () => {
    const path = await open({ filters });

    if (path) {
      await invoke('omega_import_settings', { path });
      isReady.value = true;
    }
  });
}
</script>

<template>
  <SettingsItem
    :title="t('omega.settingsArchive.title')"
    :description="isReady ? t('omega.settingsArchive.readyDescription') : t('omega.settingsArchive.description')"
    :icon="ArchiveRestoreIcon"
  >
    <Button
      v-if="isReady"
      @click="invoke('omega_restart')"
    >
      <RotateCwIcon :size="16" />
      {{ t('omega.settingsArchive.restart') }}
    </Button>
    <div
      v-else
      class="settings-archive"
    >
      <Button
        variant="outline"
        :disabled="isBusy"
        @click="exportSettings"
      >
        <UploadIcon :size="16" />
        {{ t('omega.settingsArchive.export') }}
      </Button>
      <Button
        variant="outline"
        :disabled="isBusy"
        @click="importSettings"
      >
        <DownloadIcon :size="16" />
        {{ t('omega.settingsArchive.import') }}
      </Button>
    </div>
  </SettingsItem>
</template>

<style scoped>
.settings-archive {
  display: flex;
  gap: 8px;
}
</style>
