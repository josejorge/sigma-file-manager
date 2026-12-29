<!--
File: CONFIGURATION.md
Description: Where Omega Explorer saves its settings, and the options for building it.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# Configuration

Everything can be set inside the app. This page is for backups, repairs and development.

## Files

A portable copy keeps everything in `omega-explorer-data`, next to `omega-explorer.exe`.

| In `omega-explorer-data` | Content |
|---|---|
| `user-data/user-settings.json` | Sigma's settings, including the chosen icon packs |
| `user-data/omega-settings.json` | Omega's settings, see below |
| `user-data/user-workspaces.json` | Tabs and panes |
| `user-data/user-stats.json` | Favorites, tags and history |
| `user-data/user-extensions.json` | Extensions |
| `user-data/media/custom-backgrounds` | Your pictures, videos and Lottie animations |
| `user-data/media/icon-packs` | Your own icon packs |
| `user-data/media/motion-packs` | Your own motion packs |
| `EBWebView` | Cache of WebView2. It is created again when it is missing |

Close the app before changing a file by hand. Values that make no sense are replaced by their defaults.

## Sections of `omega-settings.json`

| Section | Module in `src/omega` |
|---|---|
| `liveBackground` | `live-background`: effect, colors, numbers, reactions, chosen media |
| `backgroundScenes` | `live-background`: playlist and times of day |
| `themeStudio` | `theme-studio`: current look, saved looks, looks of folders |
| `iconPacks` | `icon-packs`: when icons move |
| `panes` | `panes`: split direction, previews, age badges, folder pictures |
| `millerColumns` | `miller`: parent columns, peek column, width |
| `fileViews` | `file-views`: views of rows and columns, thumbnail size |
| `sidebarGroups` | `sidebar-groups`: groups and what is in them |
| `openWith` | `open-with`: your own "Open with" commands |

## Limits of your own packs

- Up to 1 MB per file, with a name of small letters, digits and dashes that starts with a letter, up to 40 characters.
- A name of a built-in pack can't be used.
- When a pack is removed, everything that used it goes back to the default.

## For building

| Setting | Where | Meaning |
|---|---|---|
| `OMEGA_PORTABLE_DIR` | `.env.local` (ignored by git) | Installed copy that `npm run omega:portable` updates |
| `CARGO_BUILD_JOBS` | Environment | Parts compiled at once. Use 2 when memory is short |
| `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` | Environment | `--remote-debugging-port=9333` lets tools look inside the running app |
