<!--
File: module.md
Description: Looks: colors, glass, glow, corners, speed and movement.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# theme-studio

Looks: colors, glass, glow, corners, speed and movement.

| File | Task |
|---|---|
| `settings.ts` | What a look holds, the built-in looks, and checks |
| `store.ts` | Current look, saved looks, looks of folders |
| `apply-theme.ts`, `colors.ts`, `theme-studio.css` | Turn a look into colors and styles of the window |
| `media-palette.ts` | Main colors of a picture, video or Lottie animation |
| `studio-controls.vue`, `motion-pack-card.vue` | The controls |
| `studio-button.vue`, `theme-studio-settings.vue` | Where the controls appear |
| `use-folder-transition.ts` | How folders open |

**Keep in mind:** the look of a folder also applies to everything below it, and wins over the schedule of the live
background.
