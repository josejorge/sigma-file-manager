<!--
File: ROADMAP.md
Description: Planned work for Omega Explorer, in priority order.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.2.0
-->

# Omega Explorer roadmap

In priority order. Looks come first: every feature should be animated and customizable.

## 0. Own identity (done)

Own name and identifiers, no built-in updater, separate from an installed Sigma.

## 1. Portable first

Portable is the main way to run Omega Explorer; an installer is optional.

**Already in Sigma:** an experimental portable build (`npm run tauri:build:portable`). It keeps its data in
`omega-explorer-data` next to the executable, and each copy has its own single-instance lock.

- [x] One command that builds a ready-to-copy folder and zip, and updates an installed copy (`npm run omega:portable`).
- [ ] Check that a portable run leaves nothing in `%APPDATA%`, `%LOCALAPPDATA%` or the registry, and list any exceptions.
- [x] Survive a drive letter change: favorites, tabs, tags and other saved paths on the app's own drive follow it.
- [ ] The same for custom "Open with" commands, which are kept in the WebView's storage.
- [ ] Keep custom backgrounds, themes and extensions inside the data folder.
- [ ] Clear message when the folder is read-only or WebView2 is missing.
- [ ] Export and import all settings as one file.

Launch at startup and becoming the default file manager need the registry, so they stay off in portable mode.

## 2. Animated background across the whole app

**Already in Sigma:** a background layer behind every page (`src/components/ui/infusion`), with images, videos, blur,
opacity, noise and blend modes. Videos keep playing unless the power saving switches in Settings are on.

Custom backgrounds can be JPG, PNG, GIF, WebP, MP4, WebM, OGG, MOV, AVI or MKV files. Whether a MOV, AVI or MKV file
plays depends on the codecs WebView2 supports.

- [ ] More formats: AVIF, animated PNG (`.apng`), SVG, M4V and Lottie animations.
- [ ] Make the optional pause cover GIF and animated WebP too. Today it only covers videos.
- [ ] Clear message when a video's codec is not supported, with an offer to convert it.

- [ ] Live shader backgrounds, such as aurora, particles, nebula, waves and matrix, with colors and speed to adjust.
- [ ] Panels that let the background show through, with glass blur and opacity to adjust.
- [ ] Reactions to the mouse, to navigation and to file operations.
- [ ] Smooth crossfade between backgrounds, playlists, and different backgrounds by time of day or folder.
- [ ] Power saving, always optional and off by default: pause when idle or unfocused, quality levels, frame rate limit.

## 3. Miller columns

- [ ] Column view with sliding columns and an animated path highlight, as a third layout next to list and grid.

## 4. OneCommander layout

- [ ] Panes stacked top and bottom as well as side by side.
- [ ] A preview panel for each pane.
- [ ] Colored age badges.
- [ ] Custom sidebar groups.

## 5. Theme studio

- [ ] Live editing of colors, blur, glow and animation speed, with saved presets.
- [ ] Accent colors taken from the background.
- [ ] Folder-open transitions and themes per folder.
- [ ] Omega logo and icon.
