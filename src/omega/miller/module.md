<!--
File: module.md
Description: Miller columns: parent folders before the list, and a look inside the selected folder after it.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# miller

Miller columns: parent folders before the list, and a look inside the selected folder after it.

| File | Task |
|---|---|
| `miller-browser.vue` | Puts the columns around Sigma's file list |
| `miller-column.vue` | One column with selecting, dragging, dropping and menu |
| `column-paths.ts`, `column-selection.ts` | Which columns are shown, and what a click selects |
| `use-folder-entries.ts` | Reads a folder and keeps it up to date |

**Keep in mind:** a folder and something inside it are never selected together, because deleting would take everything.
There is always room for the peek column, so the list doesn't move between the clicks of a double-click.
