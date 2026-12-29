<!--
File: module.md
Description: Animated file and folder icons, drawn from data.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# icon-packs

Animated file and folder icons, drawn from data.

| File | Task |
|---|---|
| `packs/*.json`, `pack-format.ts`, `check-pack.ts` | The packs, what they may hold, and their check |
| `kinds.ts`, `glyphs.ts` | Which file gets which icon, and the shared drawings |
| `pack-icon.ts`, `pack-css.ts`, `icon-packs.css` | Draw an icon and its movements |
| `packs.ts`, `store.ts`, `icon-pack-options.vue` | List of packs, when they move, and the gallery |

How to make a pack: [docs/ICON_PACKS.md](../../../docs/ICON_PACKS.md).

**Keep in mind:** the same icon must always be the same component, or lists draw it again while scrolling.

**Hooks in Sigma:** `icon-theme.ts`, `extension-icon-themes.ts`, `use-navigator-item-icon.ts`.
