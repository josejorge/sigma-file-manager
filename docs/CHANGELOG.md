<!--
File: CHANGELOG.md
Description: Changes made in Omega Explorer on top of Sigma File Manager. Sigma's own changelog stays in /CHANGELOG.md.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.3.0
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
- More background formats: APNG, AVIF, SVG, M4V and OGV.

### Changed

- The app is now called **Omega Explorer**: windows, settings, messages, LAN sharing pages and installer.
- It has its own identity (`com.omega-explorer.app`, `omega-explorer.exe`), so its settings, single-instance
  lock, portable data, default file manager launcher and Open / Save dialog integration are separate from Sigma's.

- Background and banner videos keep playing when the app is idle or minimized. Pausing them is now opt-in, in
  Settings > Appearance.

### Removed

- The built-in updater, in the UI and in the backend. It downloaded the official Sigma releases.
