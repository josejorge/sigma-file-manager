<!--
File: ROADMAP.md
Description: Planned work for Omega Explorer, in priority order.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.18.0
-->

# Omega Explorer roadmap

In priority order. Looks come first: every feature should be animated and customizable.

**Everything on this roadmap is done.** New ideas can be added below as new sections.

## 0. Own identity (done)

Own name and identifiers, no built-in updater, separate from an installed Sigma.

## 1. Portable first

Portable is the main way to run Omega Explorer; an installer is optional.

**Already in Sigma:** an experimental portable build (`npm run tauri:build:portable`). It keeps its data in
`omega-explorer-data` next to the executable, and each copy has its own single-instance lock.

- [x] One command that builds a ready-to-copy folder and zip, and updates an installed copy (`npm run omega:portable`).
- [x] Check that a portable run leaves nothing in `%APPDATA%`, `%LOCALAPPDATA%` or the registry. Exceptions:
  - Windows itself remembers every program that ran, for example in the `MuiCache` and `Shell Extensions\Cached` keys.
  - Graphics drivers may cache the app's shaders in `AppData\LocalLow`.
  - Files opened from inside an archive are copied to `%TEMP%\sigma-file-manager`; old copies are removed later.
- [x] Survive a drive letter change: favorites, tabs, tags and other saved paths on the app's own drive follow it.
- [x] The same for custom "Open with" commands.
- [x] Keep custom backgrounds, themes and extensions inside the data folder.
- [x] Clear message when the folder is read-only or WebView2 is missing.
- [x] Export and import all settings as one file.

Launch at startup and becoming the default file manager need the registry, so they stay off in portable mode.

## 2. Animated background across the whole app

**Already in Sigma:** a background layer behind every page (`src/components/ui/infusion`), with images, videos, blur,
opacity, noise and blend modes. Videos keep playing unless the power saving switches in Settings are on.

**Omega's live background** (`src/omega/live-background`) lies behind all panels: six shader effects or your own media.
Its settings are in Settings > UI appearance > Live background.

Custom backgrounds can be JPG, PNG, APNG, GIF, WebP, AVIF, SVG, MP4, M4V, WebM, OGG, OGV, MOV, AVI, MKV, JSON or LOTTIE files.
Whether a MOV, AVI or MKV file plays depends on the codecs WebView2 supports. The others can be converted.

- [x] More formats: AVIF, animated PNG (`.apng`), SVG and M4V.
- [x] Lottie animations.
- [x] The optional pause also covers GIF and animated WebP.
- [x] Clear message when a video's codec is not supported, with an offer to convert it.
- [x] Live shader backgrounds, such as aurora, particles, nebula, waves and matrix, with colors and speed to adjust.
- [x] A live home banner instead of the default picture.
- [x] Panels that let the background show through, with tint and background blur to adjust.
- [x] Reactions to the mouse and to navigation.
- [x] Reactions to file operations.
- [x] Smooth crossfade between effects, playlists, and different backgrounds by time of day or folder (with folder looks).
- [x] Power saving, always optional and off by default: pause when idle, render quality, frame rate limit.

## 3. Miller columns

- [x] Sliding parent columns with an animated path highlight, next to the list or grid of the current folder.
- [x] A peek column that shows what is inside the selected folder.
- [x] Rich views for the columns and the file rows: thumbnails, details, program versions and age stripes.
- [x] Selecting and dragging items from the parent columns, and their context menu.
- [x] Dragging between the two panes, side by side or stacked, and into every column.

## 4. OneCommander layout

- [x] Panes stacked top and bottom as well as side by side.
- [x] A preview panel for each pane.
- [x] Colored age badges.
- [x] Folder pictures: `folder.jpg` or `folder.mp4` in a folder becomes the background of its pane.
- [x] Custom sidebar groups.

## 5. Theme studio

- [x] Live editing of colors, blur, glow and animation speed, with saved presets.
- [x] Accent colors taken from the background.
- [x] Folder-open transitions and themes per folder.
- [x] Omega logo and icon.
- [x] Animated file and folder icons: three packs that move under the mouse, always or never. Tested: 368 of them moving
  at once ran at 34 frames per second and a full gallery at 54; under the mouse there is no loss. Animated SVG images from
  icon theme extensions play too, but always, and without the app's colors.
- [x] Animated icon packs can be made in batches: icons are data (lines, color, one of 12 movements), a pack is a style of
  about ten lines, and a test checks every icon.
- [x] Icon packs as data files: colors, gradients, shapes, drawings and movements of their own.
- [x] A pipeline in which several agents each make a different pack: one style guide, one file per agent, an automatic check
  and a contact sheet. First four: Pixel, Origami, Steampunk and Hologram.
- [x] Icon packs, and motion packs too, from a folder next to the settings, without a new build.
- [x] Moments and turning points for the parts of an icon, so that figures of several colors can move as one.
- [x] A second round of packs: Art Deco, Executive, Circuit and Jewel.

## 6. Motion everywhere

Animations and transitions for as many actions as possible, from one set of timings. The Theme studio's animation speed
controls all of them, and turning animations off must keep working.

- [x] Opening, closing and splitting panes.
- [x] Stacking and linking panes; showing and hiding the side panels.
- [x] Tabs: opening, closing, moving and switching.
- [x] Changing pages.
- [x] Switching between list and grid with files that fly to their new place.
- [x] Files: appearing one after another.
- [x] Files: creating, renaming, sorting, filtering, selecting and deleting.
- [x] Copying, moving, pasting and dropping: files that fly to their target, and a finish effect.
- [x] Menus, dialogs, tooltips, buttons and switches.
- [x] Notifications and progress bars.
- [x] Hover effects: files, folders, tabs, cards and buttons that lift, tilt, glow or shine under the mouse, icons that
  move, and folders that open a little.
- [x] A choice of motion styles, such as calm, snappy and bouncy, as part of a look.
- [x] Motion packs as data files, to use whole or mixed, with a style guide, an automatic check and film strips.
- [x] Four more motion packs: Liquid, Cinematic, Glitch and Paper.
