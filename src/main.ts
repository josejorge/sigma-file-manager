// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: main.ts
// Description: Starts the window: plugins, stores and the root component.
// Author: Aleksey Hoffman
// Contributor: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-05-18
// Last edit date: 2026-12-29
// Version: 1.1.0

import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './app.vue';
import router from './router';
import { i18n } from '@/localization';
import VWave from 'v-wave';
import { loadOwnPacks } from '@/omega/own-packs/own-packs';
import { installModuleLoadRecovery } from '@/utils/module-load-recovery';

import './styles/index.css';

installModuleLoadRecovery({ router });

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(i18n);
app.use(VWave, {
  cancellationPeriod: 0,
  color: 'hsl(var(--primary))',
});
// The settings drop packs that don't exist, so the packs come first.
void loadOwnPacks().finally(() => app.mount('#app'));
