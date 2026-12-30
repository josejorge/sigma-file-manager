<!--
File: CHANGELOG.md
Description: Changes made in Omega Explorer on top of Sigma File Manager. Sigma's own changelog stays in /CHANGELOG.md.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.19.1
-->

# Omega Explorer changelog

Only lists what differs from upstream. Sigma's own changes are in [`/CHANGELOG.md`](../CHANGELOG.md).

## 2026-12-29, based on Sigma 2.3.0 (`58fe0af0`)

### Added

- `src/omega/branding.ts`: product name, updater switch and translation rebranding in one place.
- `npm run omega:portable`: builds the portable app as a folder and a zip, and updates an installed copy.
- Portable copies update their saved paths when their drive gets another letter, or when the folder moves.
- **Live background** behind the whole app (`src/omega/live-background`): aurora, nebula, stardust, neon waves, digital
  rain, or your own images and videos. Colors, speed, intensity, panel tint, blur, render quality and frame rate are
  adjustable. Effects react to the mouse and to navigation. Pausing when idle is off by default.
- **Live home banner**: flowing "Liquid silk" in the live background's colors replaces the forest picture as the default.
  Choosing a picture or video replaces it; the banner's gear menu brings it back. Silk is also a background effect.
- **Theme studio** (`src/omega/theme-studio`), behind the palette button in the window toolbar and in Appearance:
  - Accent color, panel tint and brightness, rounded corners, glass blur, glow and animation speed, all changed live.
  - The accent can follow the live background, including the main color of your own picture or video.
  - Eight built-in looks. Save your own, each with its background effect and colors.
  - A look for a folder and everything inside it. The window fades from one look to the other.
  - Folders open with a fade, slide, zoom, flip or dream effect, reversed when going up.
  - Works on top of the light, dark and extension themes. Can be switched off.
- **Videos that can't be played say so and offer to convert them** to MP4, with the converter of Windows. The original stays.
  Also found: videos whose sound plays but whose picture doesn't.
- **Lottie animations** (`.json` and `.lottie`) as backgrounds, played in a worker. The app takes its colors from them too.
- **Your own icon packs and motion packs** from a folder next to the settings, without a new build. Mistakes are listed.
  Exported settings include them.
- "Pause when I am idle" now also stops GIF, animated WebP, APNG and AVIF pictures.
- **Documentation**: front page, user guide, configuration, architecture, testing, troubleshooting, credits, operations guide,
  executive overview, and a `module.md` for every module.
- **Backgrounds that change by themselves**, in Settings > UI appearance > Live background:
  - A playlist with your own effects, colors, pictures and videos, in order or shuffled, every 1 to 120 minutes.
  - Or one background each for morning, day, evening and night, with adjustable hours.
  - Changing something starts from what is on screen and stays until the next one's turn. Folders with a look keep theirs.
- **Backgrounds fade into each other**, also between effects and videos, and the colors of the app go along.
- **Waves for file operations**: copied and moved files send a ring from their folder, the recycle bin draws one together,
  deleting forever sends a shock wave, and errors a red ring. Drawn effects bend like a lens. Can be switched off.
- Effects are prepared in the background, so the app no longer stops for up to 0.65 seconds when one starts.
- **Motion packs** (`src/omega/motion/packs/*.json`): how folders, files, tabs, panes, menus, dialogs, pages, notifications and
  flying files move is now data. Calm, Snappy and Bouncy were there before. **Liquid**, **Cinematic**, **Glitch** and
  **Paper** are new, each with its own idea for all 20 movements.
  - The Theme studio shows every pack as a tiny window that moves. Tabs and panes, menus and dialogs, and files can each use
    another pack, and the folder transition and the entrance of files still have their own choices.
  - A second pane comes from below when the panes are stacked.
  - Choosing a pack uses it for everything. Saved looks keep what they had.
  - `scripts/motion-packs.mjs` checks packs and draws them as film strips; `docs/MOTION_PACKS.md` explains how to make one.
- **Omega logo** (`src/omega/logo`): a new app icon, and a logo inside the app that uses the colors of the current look.
- **Miller columns do more than open folders**: select with Ctrl and Shift, right-click for the full menu, and drag files out
  of and into every column, also between the two panes.
- **Dropping on the empty space of a column** puts the files in the folder of that column, which lights up.
- **Fixed:** selecting something in the peek column closed it, and renaming an item of another folder was refused when the open
  folder had that name.
- **Four more animated icon packs**: Art Deco, Executive, Circuit and Jewel.
- Parts of an icon can move together (`step`) and around a hinge (`origin`).
- **Four new animated icon packs**: Pixel, Origami, Steampunk and Hologram, each with its own shapes, drawings and
  movements.
- **Icon packs are data files** (`src/omega/icon-packs/packs/*.json`) with colors, gradients, shapes, drawings and movements.
  `scripts/icon-packs.mjs` checks them and draws a contact sheet; `docs/ICON_PACKS.md` explains how to make one.
- **Motion, part 2** (`src/omega/motion`): copied and moved files fly to their folder, which lights up when it is done, and
  deleted files fly into the recycle bin. Files glide to their new place after sorting, filtering, renaming, deleting and
  switching between list and grid. New files light up. Also stacking and linking panes, notifications, progress bars, the
  info panel and selected icons.
- **Animated icon packs** (`src/omega/icon-packs`): Neon, Candy and Glass, each with 45 file and folder icons. Chosen in
  Settings > UI appearance > icon theme, with a gallery to try them. Icons move under the mouse, always or never.
- **Export and import settings** as one zip file, in Settings > General (`src-tauri/src/omega/settings_archive.rs`).
  Includes looks, favorites, tags, tabs, history and custom backgrounds, but not extensions. An import takes effect after a
  restart; the settings from before stay in `user-data.before-import`.
- **Clear messages** when the portable folder can't be written to, or WebView2 is missing.
- "Open with" commands are now saved with the other settings, so they follow a drive letter change and are exported.
- **Motion everywhere, part 1** (`src/omega/motion`). Part of every look, chosen in the Theme studio:
  - Motion style: calm, snappy or bouncy.
  - How files come in: cascade, slide, pop, unfold or none. Also used by the columns.
  - Under the mouse: spotlight, lift, tilt, shine or none, for rows, cards and columns.
  - Tabs pop in, make room and fall away; switching tabs slides the panes, and a split pane comes in from the side.
  - Menus, dialogs, tooltips, pages, switches, buttons and icons move in the chosen style.
  - Nothing moves when the app's animations are off.
- **File views** (`src/omega/file-views`), chosen in the folder's view menu, separately for the file rows and the columns:
  names only, standard, two lines, thumbnails and details, adaptive (large rows for pictures and videos only), and a
  thumbnail grid for columns. Thumbnail size adjustable.
  - The second line shows dimensions, camera, length, item count, or a program's version and product.
  - An age stripe in the colors of the age badges, and a short age such as "5 days" in columns.
  - Folders are drawn in the accent color, show their `folder.jpg` and open under the mouse.
- **OneCommander layout** (`src/omega/panes`, `src/omega/sidebar-groups`):
  - Split view can stack its panes top and bottom, with a button next to the split view button.
  - A preview in each pane, below the list or beside it in wide panes. Its size can be dragged. Off by default.
  - Folder pictures: a folder with a `folder.jpg`, `folder.png`, `folder.gif`, `folder.webp`, `folder.mp4` or similar
    shows it behind its pane, also when the file is hidden. Strength adjustable in the view menu.
  - Colored age badges on modification dates, from red (last hour) to gray (over a year).
  - Your own groups in Quick access, with a name and a color. Fill them with "Add to group" in the item menu. They follow
    items that are renamed, moved, deleted or restored.
- **Miller columns** (`src/omega/miller`): parent folders as sliding columns with a glowing path, plus a peek column for
  the selected folder. Files can be dropped on any folder in a column. Left and right walk between folders in the list
  layout. Drag a column's edge to resize. Both can be switched off in the folder's view menu.
- More background formats: APNG, AVIF, SVG, M4V and OGV.

### Changed

- Saved paths in Omega's own settings, such as the background video, now also follow a portable copy to another drive
  letter.
- Development builds keep much less debugging data (`src-tauri/.cargo/config.toml`), so they need far less disk space.
- The app is now called **Omega Explorer**: windows, settings, messages, LAN sharing pages and installer.
- It has its own identity (`com.omega-explorer.app`, `omega-explorer.exe`), so its settings, single-instance
  lock, portable data, default file manager launcher and Open / Save dialog integration are separate from Sigma's.

- Background and banner videos keep playing when the app is idle or minimized. Pausing them is now opt-in, in
  Settings > Appearance.

### Fixed

- Saved paths did not follow a portable copy to another drive letter, because Windows reports the app's folder with a
  `\\?\` prefix.
- Drives mounted by rclone and similar programs were missing. They now show up as network drives, so searches and folder
  sizes don't walk through the whole cloud storage unasked. "Disconnect" is hidden, because only their program can do that.
  The user guide has a new section about cloud drives.

### Removed

- The built-in updater, in the UI and in the backend. It downloaded the official Sigma releases.
