// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: messages.ts
// Description: English texts of the Theme studio. Other languages fall back to these.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

export const themeStudioMessages = {
  title: 'Theme studio',
  searchTags: 'theme, studio, look, accent, color, tint, glow, blur, corners, radius, animation, speed, transition, preset, omega',
  resetToDefaults: 'Reset to defaults',
  lookList: 'Looks',
  looks: {
    omega: 'Omega',
    borealis: 'Borealis',
    synthwave: 'Synthwave',
    deepSea: 'Deep sea',
    terminal: 'Terminal',
    ember: 'Ember',
    arctic: 'Arctic',
    mono: 'Mono',
  },
  saveLook: 'Save this look as…',
  save: 'Save',
  removeLook: 'Remove this look',
  accent: 'Accent color',
  accentFromBackground: 'From the background',
  numbers: {
    tint: 'Panel tint: {n}%',
    brightness: 'Panel brightness: {n}',
    radius: 'Rounded corners: {n}px',
    blur: 'Glass blur: {n}px',
    glow: 'Glow: {n}%',
    animationSpeed: 'Animation speed: {n}%',
  },
  folderTransition: 'When a folder opens',
  transitions: {
    none: 'None',
    fade: 'Fade',
    slide: 'Slide',
    zoom: 'Zoom',
    flip: 'Flip',
    dream: 'Dream',
  },
  folderLook: 'Look for this folder',
  folderLookHint: 'Also used by the folders inside it',
  normalLook: 'Normal',
  folderLookActive: 'This folder has its own look: {name}. Set it to Normal to edit the look.',
  inheritedLookActive: 'This look comes from the folder {folder}. Change it there.',
};
