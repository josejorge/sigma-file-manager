<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: folder-art.vue
Description: A folder in the accent color that shows its cover picture and opens under the mouse.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

<script setup lang="ts">
const props = defineProps<{
  coverUrl?: string | null;
}>();
</script>

<template>
  <span
    class="omega-folder"
    :class="{ 'omega-folder--cover': props.coverUrl }"
  >
    <span class="omega-folder__back" />
    <span class="omega-folder__sheet">
      <img
        v-if="props.coverUrl"
        :src="props.coverUrl"
        alt=""
        draggable="false"
      >
    </span>
    <span class="omega-folder__front" />
  </span>
</template>
