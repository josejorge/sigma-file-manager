<!--
File: module.md
Description: Everything that moves, described by motion packs.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# motion

Everything that moves, described by motion packs.

| File | Task |
|---|---|
| `packs/*.json`, `pack-format.ts`, `check-motion-pack.ts` | The packs, what they may hold, and their check |
| `motion-packs.ts`, `keyframes.ts` | Finds the movement for an action and makes keyframes |
| `use-entry-motion.ts`, `entry-changes.ts`, `file-entrance.ts` | Files that appear, move or disappear |
| `use-file-journeys.ts`, `flight.ts`, `flight-targets.ts` | Files that fly to a folder or the recycle bin |
| `use-workspace-motion.ts`, `tab-changes.ts` | Tabs and panes |
| `use-pointer-light.ts`, `motion.css` | Effects under the mouse, and movements in CSS |

How to make a pack: [docs/MOTION_PACKS.md](../../../docs/MOTION_PACKS.md).

**Keep in mind:** everything must stand still when animations are off, and a pack may not flash more than its check allows.
