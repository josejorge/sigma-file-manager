<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: entry-details.vue
Description: The second line of a rich row.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { getAgeGroup } from '@/omega/panes/age-group';
import { useMediaDetailsStore } from '@/stores/runtime/media-details';
import type { DirEntry } from '@/types/dir-entry';
import { formatShortAge, getDetailParts, lookUpProgramDetails } from './details';
import { requestMediaDetails, skipMediaDetails } from './request-media-details';

const props = defineProps<{
  entry: DirEntry;
  /** For columns, which show no age and size next to the name. */
  withAgeAndSize?: boolean;
}>();

const { t, locale } = useI18n();
const mediaDetailsStore = useMediaDetailsStore();
const program = computed(() => lookUpProgramDetails(props.entry));
const age = computed(() => (props.withAgeAndSize ? formatShortAge(props.entry.modified_time, locale.value) : ''));
const parts = computed(() => getDetailParts({
  entry: props.entry,
  media: mediaDetailsStore.getDetails(props.entry),
  program: program.value?.value,
  withSize: !!props.withAgeAndSize,
  locale: locale.value,
  translate: t,
}));

watch(() => props.entry, (entry, oldEntry) => {
  if (oldEntry) {
    skipMediaDetails(oldEntry);
  }

  requestMediaDetails(entry);
}, { immediate: true });
onBeforeUnmount(() => skipMediaDetails(props.entry));
</script>

<template>
  <span class="omega-details">
    <span
      v-if="age"
      class="omega-details__age"
      :data-omega-age="getAgeGroup(props.entry.modified_time)"
    >{{ age }}</span>
    <bdi
      v-for="(part, index) in parts"
      :key="index"
    >{{ part }}</bdi>
  </span>
</template>
