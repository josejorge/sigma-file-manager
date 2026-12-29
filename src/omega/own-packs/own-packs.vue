<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

File: own-packs.vue
Description: Opens the folder for own packs, reads it again, and lists what is wrong with a pack.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { FolderOpenIcon, RefreshCwIcon } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { useWorkspacesStore } from '@/stores/storage/workspaces';
import { getOwnPacksFolder, loadOwnPacks, ownPacks } from './own-packs';
import type { PackKind } from './own-packs';

const props = defineProps<{ kind: PackKind }>();

/** A pack with a wrong base can have hundreds of problems. */
const MAX_PROBLEMS = 5;

const { t } = useI18n();
const router = useRouter();
const workspacesStore = useWorkspacesStore();
const isReading = ref(false);

const packs = computed(() => ownPacks.value.filter(pack => pack.kind === props.kind));
const faulty = computed(() => packs.value.filter(pack => pack.problems.length > 0));

async function openFolder() {
  try {
    const folder = await getOwnPacksFolder(props.kind);
    await router.push({ name: 'navigator' });
    await workspacesStore.openPathInCurrentTab(folder);
  }
  catch (error) {
    toast.error(t('omega.ownPacks.openFailed'), { description: String(error) });
  }
}

async function readAgain() {
  isReading.value = true;
  await loadOwnPacks();
  isReading.value = false;
}
</script>

<template>
  <div class="own-packs">
    <span class="own-packs__title">
      {{ t('omega.ownPacks.title') }}
      <small>{{ t('omega.ownPacks.count', { n: packs.length - faulty.length }) }}</small>
    </span>
    <span class="own-packs__buttons">
      <Button
        size="sm"
        variant="outline"
        @click="openFolder"
      >
        <FolderOpenIcon :size="14" />
        {{ t('omega.ownPacks.open') }}
      </Button>
      <Button
        size="sm"
        variant="outline"
        :disabled="isReading"
        @click="readAgain"
      >
        <RefreshCwIcon :size="14" />
        {{ t('omega.ownPacks.read') }}
      </Button>
    </span>
    <ul
      v-if="faulty.length > 0"
      class="own-packs__problems"
      role="status"
    >
      <li
        v-for="pack in faulty"
        :key="pack.id"
      >
        <strong>{{ `${pack.id}.json` }}</strong>
        <ul>
          <li
            v-for="(problem, index) in pack.problems.slice(0, MAX_PROBLEMS)"
            :key="index"
          >
            {{ problem }}
          </li>
          <li v-if="pack.problems.length > MAX_PROBLEMS">
            {{ t('omega.ownPacks.more', { n: pack.problems.length - MAX_PROBLEMS }) }}
          </li>
        </ul>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.own-packs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  gap: 8px 16px;
}

.own-packs__title small {
  color: hsl(var(--muted-foreground));
  margin-inline-start: 6px;
}

.own-packs__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.own-packs__problems {
  flex-basis: 100%;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background-color: hsl(var(--destructive) / 12%);
  font-size: 12px;
  overflow-wrap: anywhere;
}

.own-packs__problems ul {
  color: hsl(var(--muted-foreground));
  list-style: disc;
  padding-inline-start: 18px;
}
</style>
