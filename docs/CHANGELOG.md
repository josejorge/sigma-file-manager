<!--
File: CHANGELOG.md
Description: Changes made in Omega Explorer on top of Sigma File Manager. Sigma's own changelog stays in /CHANGELOG.md.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.2.0
-->

# Omega Explorer changelog

Only lists what differs from upstream. Sigma's own changes are in [`/CHANGELOG.md`](../CHANGELOG.md).

## 2026-12-29, based on Sigma 2.3.0 (`58fe0af0`)

### Added

- `src/omega/branding.ts`: product name, updater switch and translation rebranding in one place.
- `npm run omega:portable`: builds the portable app as a folder and a zip, and updates an installed copy.
- Portable copies update their saved paths when their drive gets another letter, or when the folder moves.

### Changed

- The app is now called **Omega Explorer**: windows, settings, messages, LAN sharing pages and installer.
- It has its own identity (`com.omega-explorer.app`, `omega-explorer.exe`), so its settings, single-instance
  lock, portable data, default file manager launcher and Open / Save dialog integration are separate from Sigma's.

- Background and banner videos keep playing when the app is idle or minimized. Pausing them is now opt-in, in
  Settings > Appearance.

### Removed

- The built-in updater, in the UI and in the backend. It downloaded the official Sigma releases.
