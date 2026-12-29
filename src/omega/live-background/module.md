<!--
File: module.md
Description: The background behind all panels: drawn effects or the user's own media.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# live-background

The background behind all panels: drawn effects or the user's own media.

| File | Task |
|---|---|
| `live-background.vue` | Shows the layers, passes colors on, checks the schedule |
| `use-background-layers.ts` | Keeps the old layer until the new one was faded in |
| `effects.ts`, `renderer.ts`, `shader-canvas.vue` | The six WebGL2 effects and how they are drawn |
| `scenes.ts`, `scenes-store.ts`, `scene-settings.vue` | Playlist and times of day |
| `reactions.ts` | Waves for copied, moved, deleted and failed files |
| `settings.ts`, `store.ts`, `live-background-settings.vue` | Settings, and what is shown right now |
| `glass.css` | Lets the background show through the panels |

**Keep in mind:** a schedule never overwrites the user's settings. The status of a shader is only read after
`KHR_parallel_shader_compile` reports it as complete, because asking earlier stops the app.

**Hooks in Sigma:** `src/layouts/window/app.vue`, `home-banner.vue`.
