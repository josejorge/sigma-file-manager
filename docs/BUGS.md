<!--
File: BUGS.md
Description: Bugs and surprising behavior found while building Omega Explorer.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.3.0
-->

# Bugs and gotchas

- [Internal] **Saved paths ignored a drive letter change** — Symptom: after a portable copy got another drive letter,
  favorites and tabs still pointed to the old one. Root cause: Windows resolves the data folder to a path that starts with
  `\\?\`, so neither the disk nor the saved paths were recognized. Fix: remove the prefix before comparing.
  File: `src-tauri/src/omega/portable_location.rs`.
- [Internal] **Omega's settings didn't follow a new drive letter** — Symptom: a background video on a USB disk would be
  lost after the disk got another letter. Root cause: `omega-settings.json` was not in the list of files whose paths are
  updated. Fix: added it to the list and to the test. File: `src-tauri/src/omega/portable_location.rs`.
- [Internal] **Double-clicking a folder opened another one** — Symptom: with Miller columns, a double-click could open a
  folder of the parent column. Root cause: the peek column opened and closed between the clicks, which moved the list
  sideways under the mouse. Fix: always keep room for the peek column, and ignore clicks in the columns right after they
  moved. File: `src/omega/miller/miller-browser.vue`.
- [External] **`eslint --fix` can empty a new file** — Symptom: three new files contained only the license header. Root
  cause: the license header rule's automatic fix, on files without that header; the exact trigger is unknown. Workaround:
  start every new `.ts` and `.vue` file with Sigma's three license lines. File: any new source file.
- [Internal] **Hover effects missing on file rows** — Symptom: spotlight and shine showed on cards but not on rows. Root
  cause: `::after` was used inside `:is()`, which browsers drop without an error. Fix: list those selectors on their own.
  File: `src/omega/motion/motion.css`.
