<!-- SPDX-License-Identifier: GPL-3.0-or-later
License: GNU GPLv3 or later. See the license file in the project root for more information.
Copyright © 2021 - present Aleksey Hoffman. All rights reserved.
-->

<!--
File: entry-visual.vue
Description: The left side of a rich row: the age stripe, and a thumbnail, folder or icon.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.2.0
-->

<script setup lang="ts">
import {
  computed, onBeforeUnmount, ref, shallowRef, watch,
} from 'vue';
import { PlayIcon } from '@lucide/vue';
import { useSystemIcon } from '@/composables/use-system-icon';
import { FILE_EXTENSIONS } from '@/constants';
import FileBrowserEntryIcon from '@/modules/navigator/components/file-browser/file-browser-entry-icon.vue';
import { getIconPack } from '@/omega/icon-packs/packs';
import { getAgeGroup } from '@/omega/panes/age-group';
import { useUserSettingsStore } from '@/stores/storage/user-settings';
import type { DirEntry } from '@/types/dir-entry';
import { BUILTIN_NAVIGATOR_ICON_THEME_IDS, normalizeNavigatorIconThemeId } from '@/types/icon-theme';
import { isVirtualLocationPath } from '@/utils/virtual-path-constants';
import FolderArt from './folder-art.vue';
import { canHaveThumbnail, lookUpFolderCover, requestThumbnail } from './thumbnails';
import './file-views.css';

const SMALL_ICON_SIZE = 18;
/** Icons look best with some room around them. */
const ICON_SHARE = 0.62;
/** The drawings of the icon packs already have that room. */
const PACK_ICON_SHARE = 0.92;
/** Rows that are scrolled past quickly should not load anything. */
const LOAD_DELAY_MS = 90;
/** These files have an icon of their own instead of a thumbnail. */
const OWN_ICON_EXTENSIONS = ['exe', 'lnk', 'msi', 'scr', 'cpl', 'appx', 'msix'];

const props = defineProps<{
  entry: DirEntry;
  /** Pixels. 0 means a normal small icon. */
  size: number;
  /** Tiles have no room for it. */
  hideStripe?: boolean;
}>();

const userSettingsStore = useUserSettingsStore();
const extension = computed(() => props.entry.ext?.toLowerCase() ?? '');
const isVideo = computed(() => FILE_EXTENSIONS.VIDEO.includes(extension.value));
const hasOwnIcon = computed(() => props.size > 0 && props.entry.is_file && OWN_ICON_EXTENSIONS.includes(extension.value));
const iconShare = computed(() => {
  const { folderIconTheme, fileIconTheme } = userSettingsStore.userSettings.navigator;

  return getIconPack(props.entry.is_dir ? folderIconTheme : fileIconTheme) ? PACK_ICON_SHARE : ICON_SHARE;
});
/** Someone who chose an icon theme wants to see its folders. */
const hasFolderArt = computed(() => (
  props.size > 0
  && props.entry.is_dir
  && !props.entry.drive_metadata
  && !isVirtualLocationPath(props.entry.path)
  && normalizeNavigatorIconThemeId(userSettingsStore.userSettings.navigator.folderIconTheme)
  === BUILTIN_NAVIGATOR_ICON_THEME_IDS.default
));

const { systemIconSrc } = useSystemIcon({
  path: () => props.entry.path,
  isDir: () => false,
  extension: () => props.entry.ext,
  size: () => Math.round(props.size),
  enabled: hasOwnIcon,
});

/** Holds a ref. Not typed as one, because Vue's types take a ref inside `shallowRef` for the outer one. */
const thumbnail = shallowRef<{ readonly value: string | null } | null>(null);
const isShown = ref(false);

function loadPicture(onCleanup: (cleanUp: () => void) => void) {
  const { entry, size } = props;
  thumbnail.value = null;
  isShown.value = false;

  if (size === 0 || hasOwnIcon.value) {
    return;
  }

  let release: (() => void) | undefined;
  let stopCover: (() => void) | undefined;

  function show(source: Parameters<typeof requestThumbnail>[0]) {
    const request = requestThumbnail(source, size);
    release?.();
    release = request.release;
    thumbnail.value = request.result;
  }

  const timer = setTimeout(() => {
    if (canHaveThumbnail(entry)) {
      show(entry);
    }
    else if (hasFolderArt.value && !entry.is_online_only) {
      const cover = lookUpFolderCover(entry);
      stopCover = watch(cover, (found) => {
        if (found) {
          show({
            ...found,
            ext: found.path.split('.').pop() ?? null,
          });
        }
      }, { immediate: true });
    }
  }, LOAD_DELAY_MS);

  onCleanup(() => {
    clearTimeout(timer);
    stopCover?.();
    release?.();
  });
}

const stopLoading = watch(
  [() => props.entry.path, () => props.entry.modified_time, () => props.size, hasFolderArt],
  (_values, _oldValues, onCleanup) => loadPicture(onCleanup),
  { immediate: true },
);
onBeforeUnmount(stopLoading);

const pictureUrl = computed(() => (hasOwnIcon.value ? systemIconSrc.value : thumbnail.value?.value ?? null));
</script>

<template>
  <span
    v-if="!props.hideStripe"
    class="omega-age-stripe"
    :data-omega-age="getAgeGroup(props.entry.modified_time)"
  />
  <FileBrowserEntryIcon
    v-if="props.size === 0"
    :entry="props.entry"
    :size="SMALL_ICON_SIZE"
    class="omega-visual__small-icon"
    :class="{ 'omega-visual__small-icon--folder': props.entry.is_dir }"
  />
  <span
    v-else
    class="omega-visual"
    :class="{ 'omega-visual--icon': hasOwnIcon }"
    :style="{ width: `${props.size}px`, height: `${props.size}px` }"
  >
    <FolderArt
      v-if="hasFolderArt"
      :cover-url="pictureUrl"
    />
    <template v-else>
      <FileBrowserEntryIcon
        v-if="!isShown"
        :entry="props.entry"
        :size="Math.round(props.size * iconShare)"
        class="omega-visual__placeholder"
      />
      <img
        v-if="pictureUrl"
        :src="pictureUrl"
        alt=""
        draggable="false"
        class="omega-visual__picture"
        :class="{ 'omega-visual__picture--shown': isShown }"
        @load="isShown = true"
      >
      <PlayIcon
        v-if="isVideo && isShown"
        :size="Math.round(props.size * 0.3)"
        class="omega-visual__play"
      />
    </template>
  </span>
</template>
