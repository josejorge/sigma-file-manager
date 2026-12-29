<!--
File: ARCHITECTURE.md
Description: How Omega Explorer is built on top of Sigma File Manager.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# Architecture

## Overview

```
omega-explorer.exe (Rust, Tauri 2)              WebView2 window (Vue 3, TypeScript, Pinia)
  Sigma's commands: files, search, sharing  <-->  Sigma's pages: home, navigator, settings
  src-tauri/src/omega                       <-->  src/omega
        |                                               |
        +------------ omega-explorer-data --------------+
```

The window shows everything and asks the backend for files. Omega keeps its code in two folders of its own and changes
Sigma's files as little as possible, so that new Sigma releases can still be merged. See [DEVELOPMENT.md](DEVELOPMENT.md).

## Modules in the window

Each folder in `src/omega` has a `module.md` with details.

| Module | Task |
|---|---|
| `live-background` | Effects, layers, playlist, time of day and waves |
| `background-media` | Lottie animations, pausing pictures, converting videos |
| `theme-studio` | Looks: colors, glass, glow, and looks of folders |
| `motion` | Motion packs, and all animations of files, tabs and panes |
| `icon-packs` | Animated icons drawn from data |
| `own-packs` | Icon and motion packs from the data folder |
| `miller` | Parent columns and peek column |
| `panes` | Stacked panes, previews, age badges, folder pictures |
| `file-views` | Rows with thumbnails and details |
| `sidebar-groups` | The user's groups in Quick access |
| `open-with` | The user's "Open with" commands |
| `settings-archive` | Export and import |
| `logo` | The logo in the colors of the look |

Shared files: `branding.ts` (names), `media-formats.ts` (formats of backgrounds) and `settings-section.ts` (saving).

## Backend in `src-tauri/src/omega`

| File | Task |
|---|---|
| `entry_looks.rs` | Program versions and folder pictures |
| `own_packs.rs` | Reads the user's packs |
| `portable_location.rs` | Updates saved paths after the folder moved or its drive got another letter |
| `settings_archive.rs` | Export and import as a zip file |
| `startup_check.rs` | Messages when the folder is read-only or WebView2 is missing |
| `video_converter.rs` | Converts videos with Windows' `MediaTranscoder` |

## How things work together

### Starting

1. The backend checks the folder, applies a pending import and updates saved paths.
2. `src/main.ts` loads the user's own packs, and only then starts the app. The settings drop the names of packs that don't
   exist, so the packs must be there first.
3. Each module reads its own section of `omega-settings.json`. A `parse` function turns anything into valid settings.

### What decides the look

From strongest to weakest:

1. The look of the open folder, or of the nearest folder above it that has one.
2. The background whose turn it is, from the playlist or the time of day.
3. The user's settings.

The live background tells its colors to the Theme studio, which makes the accent color and all panels from them.

### Background layers

A new background lies on top of the old one and fades in when it is ready: after its shader was compiled, or its picture
was loaded. The old one stays below until then, so there is never an empty moment.

### Packs are data

Packs contain no code and no CSS. Built-in packs are checked by tests, and packs of the user by the same checks when they
are loaded. The checks matter for safety too, because values of a pack end up in the styles of the page.

## Rules for new code

- New features go into their own folder in `src/omega`, with `messages.ts`, a store and tests, and one entry in
  `src/localization/data.ts`.
- Everything that moves uses `src/utils/motion.ts` or a motion pack, and stands still when animations are off.
- Saving power is always optional and off at first.
