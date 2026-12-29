<!--
File: BUGS.md
Description: Bugs and surprising behavior found while building Omega Explorer.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# Bugs and gotchas

- [Internal] **Saved paths ignored a drive letter change** — Symptom: after a portable copy got another drive letter,
  favorites and tabs still pointed to the old one. Root cause: Windows resolves the data folder to a path that starts with
  `\\?\`, so neither the disk nor the saved paths were recognized. Fix: remove the prefix before comparing.
  File: `src-tauri/src/omega/portable_location.rs`.
- [External] **`eslint --fix` can empty a new file** — Symptom: three new files contained only the license header. Root
  cause: the license header rule's automatic fix, on files without that header; the exact trigger is unknown. Workaround:
  start every new `.ts` and `.vue` file with Sigma's three license lines. File: any new source file.
