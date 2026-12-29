<!--
File: module.md
Description: Richer rows for files and columns.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# file-views

Richer rows for files and columns.

| File | Task |
|---|---|
| `entry-visual.vue`, `folder-art.vue` | Age stripe, and thumbnail, folder or icon |
| `entry-details.vue`, `details.ts` | The second line of a row |
| `row-layout.ts` | Sizes in each view |
| `thumbnails.ts`, `batch.ts`, `request-media-details.ts` | Ask the backend for many files at once |
| `view-picker.vue` | Chooses the view |

**Keep in mind:** rows are created while scrolling, so nothing here may ask for one file at a time.
