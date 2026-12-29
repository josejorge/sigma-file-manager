<!--
File: module.md
Description: Formats that Sigma's backgrounds could not handle.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# background-media

Formats that Sigma's backgrounds could not handle.

| File | Task |
|---|---|
| `lottie.ts` | Finds out what is a Lottie animation, loads the player when needed, draws stills for the colors |
| `lottie-media.vue` | Plays an animation in a worker |
| `use-still-image.ts` | Pauses GIF, WebP, APNG and AVIF by showing a still copy |
| `convert-video.ts` | Converts videos and tracks the progress. The work is done in `video_converter.rs` |

**Keep in mind:** paths of portable copies can begin with `//?/`, so a question mark doesn't always start a parameter. A
video whose picture can't be decoded may load without an error; its width is 0 then.

**Hooks in Sigma:** `media-crossfade-layer.vue`, `background-manager-dialog.vue`.
