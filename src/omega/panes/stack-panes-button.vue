<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: stack-panes-button.vue
Description: Toolbar button that puts the two panes side by side or on top of each other.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Columns2Icon } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { usePanesStore } from './store';

const { t } = useI18n();
const store = usePanesStore();
const label = computed(() => (store.settings.stacked ? t('omega.panes.sideBySide') : t('omega.panes.stack')));
</script>

<template>
  <Tooltip>
    <TooltipTrigger as-child>
      <Button
        variant="ghost"
        size="icon"
        :aria-label="label"
        @click="store.update({ stacked: !store.settings.stacked })"
      >
        <Columns2Icon
          :size="16"
          class="navigator-toolbar-actions__icon stack-panes-button__icon"
          :class="{ 'stack-panes-button__icon--stacked': store.settings.stacked }"
        />
      </Button>
    </TooltipTrigger>
    <TooltipContent>{{ label }}</TooltipContent>
  </Tooltip>
</template>

<style scoped>
.stack-panes-button__icon {
  transition: transform var(--motion-layout) var(--motion-ease);
}

.stack-panes-button__icon--stacked {
  transform: rotate(90deg);
}
</style>
