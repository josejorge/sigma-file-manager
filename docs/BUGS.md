<!--
File: BUGS.md
Description: Bugs and surprising behavior found while building Omega Explorer.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.9.0
-->

# Bugs and gotchas

- [External] **Drives mounted by rclone were missing** — Symptom: a drive such as `Z:` showed up in Windows but not in the app,
  even after a restart. Root cause: WinFsp reports it as a fixed disk but registers no volume. The `sysinfo` library only
  lists registered volumes, and Sigma's extra list only takes drives of type "remote". Fix: a third list for what both
  miss. If the device is `\Device\Volume{…}`, the drive counts as a network drive. File: `src-tauri/src/omega/virtual_drives.rs`.
- [Internal] **The trash icon ignored the mouse** — Symptom: the icon did not tilt on hover. Root cause: Lucide names it `lucide-trash-2` and `lucide-trash2-icon`, not `lucide-trash-2-icon`. Fix: use `.lucide-trash-2`. File: src/omega/motion/motion.css.
- [Internal] **Saved paths ignored a drive letter change** — Symptom: after a portable copy got another drive letter,
  favorites and tabs still pointed to the old one. Root cause: Windows resolves the data folder to a path that starts with
  `\\?\`, so neither the disk nor the saved paths were recognized. Fix: remove the prefix before comparing.
  File: `src-tauri/src/omega/portable_location.rs`.
- [Internal] **Omega's settings didn't follow a new drive letter** — Symptom: a background video on a USB disk would be
  lost after the disk got another letter. Root cause: `omega-settings.json` was not in the list of files whose paths are
  updated. Fix: added it to the list and to the test. File: `src-tauri/src/omega/portable_location.rs`.
- [External] **A list in a context menu trigger lost its box** — Symptom: the columns didn't scroll and had no menu on their
  empty space. Root cause: Sigma's `ContextMenuTrigger` sets `display: contents` on its child. Fix: the list sets its own
  `display`. File: `src/omega/miller/miller-column.vue`.
- [Internal] **Ctrl and a click in the peek column also kept the folder selected** — Symptom: deleting would have taken the
  whole folder. Root cause: the peek column shows the selected folder. Fix: a folder and something inside it are never
  selected together. File: `src/omega/miller/column-selection.ts`.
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
- [Internal] **Type errors only found by the release build** — Symptom: `npx vue-tsc --noEmit` reported nothing, then the
  build stopped with type errors. Root cause: the root `tsconfig.json` only has references, so that command checks no files.
  Fix: check types with `npm run ts`, which uses `--build`. File: `tsconfig.json`.
- [Internal] **Mirrored movements turned around the wrong edge** — Symptom: a page that folds around its left edge would swing towards the viewer when going back. Root cause: mirroring changed positions and angles, but not the turning point. Fix: `getKeyframes` mirrors `origin` too. File: `src/omega/motion/keyframes.ts`.
- [Internal] **The flash limit of motion packs counted one flash too few** — Symptom: a pack with four quick flashes could pass the check. Root cause: only the frames in the file were counted, without the frame at rest that is added at the start or end. Fix: the check counts the completed frames, and also color and saturation. File: `src/omega/motion/check-motion-pack.ts`.
- [External] **Vue errors after a live reload of `app.vue`** — Symptom: `Cannot read properties of null (reading 'emitsOptions')` when splitting panes in the development app. Root cause: Vite replaces components while a JSON pack is saved. Workaround: reload the page before testing; it doesn't happen in a build or without file changes. File: none.
- [Internal] **The app stopped for a moment when an effect started** — Symptom: a pause of up to 0.65 seconds when choosing an effect for the first time. Root cause: asking a shader for its compile status makes the browser wait for the graphics driver. Fix: `KHR_parallel_shader_compile` tells when it is complete, and only then the renderer asks. File: `src/omega/live-background/renderer.ts`.
- [Internal] **Lottie animations were taken for pictures in a portable copy** — Symptom: "Can't be displayed" for a good file. Root cause: the name was cut at the first `?`, and Windows reports portable paths as `//?/D:/…`. Fix: only a question mark after the file name starts a parameter. File: `src/omega/background-media/lottie.ts`.
- [External] **Some videos load without an error and stay black** — Symptom: a video background with no picture. Root cause: when only the sound can be decoded, WebView2 plays just that. Fix: a video with a width of 0 counts as one that can't be played. File: `src/components/ui/media-crossfade/media-crossfade-layer.vue`.
- [External] **npm removes `libc` lines from the lock file** — Symptom: adding a package changed dozens of unrelated lines. Root cause: another npm version than the one that wrote the file. Workaround: restore the file and add only the new package. File: `package-lock.json`.
- [External] **The release build can run out of memory** — Symptom: the build was stopped while other programs used most of the 16 GB. Workaround: close them and set `CARGO_BUILD_JOBS=2`. File: `scripts/omega-portable.mjs`.
