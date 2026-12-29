<!--
File: module.md
Description: Icon and motion packs of the user, from the data folder.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# own-packs

Icon and motion packs of the user, from the data folder.

| File | Task |
|---|---|
| `own-packs.ts` | Reads, checks and registers the packs |
| `own-packs.vue` | Opens the folder, reads it again and lists mistakes |

The files are read by `src-tauri/src/omega/own_packs.rs`. They lie in the media folder, so exported settings include them.

**Keep in mind:** packs are loaded before the app starts, because settings drop the names of unknown packs. Never register a
pack that did not pass its check: its values go into the styles of the page.

**Hooks in Sigma:** `src/main.ts`, `system-icons.vue`.
