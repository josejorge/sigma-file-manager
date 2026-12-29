<!--
File: module.md
Description: Exports all settings to one file and imports them.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# settings-archive

Exports all settings to one file and imports them.

`settings-archive.vue` is the settings page part. The work is done in `src-tauri/src/omega/settings_archive.rs`.

**Keep in mind:** an import is only unpacked at first and put in place at the next start, before any setting is read. The
settings from before stay in `user-data.before-import`. Only files that an export writes are accepted.
