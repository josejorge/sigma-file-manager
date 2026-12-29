<!--
File: TESTING.md
Description: Checks for Omega Explorer, and how to look inside the running app.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# Testing

## Checks

```sh
npm run ts                                   # types. "npx vue-tsc --noEmit" checks nothing here
npx vitest run src/omega src/localization    # Omega's tests
npm run test                                 # all tests of the window
npx eslint src/omega && npx stylelint "src/omega/**/*.{vue,css}"
cd src-tauri && cargo test --lib omega::     # Omega's backend tests
```

When memory is short, add `--maxWorkers=2` to vitest and set `CARGO_BUILD_JOBS=2` for cargo. Don't use `eslint --fix` on
new files without Sigma's license lines, see [BUGS.md](BUGS.md).

Packs have their own checks, which also draw them:

```sh
node scripts/icon-packs.mjs <folder for the pictures> <pack>
node scripts/motion-packs.mjs <folder for the pictures> <pack>
```

## Looking inside the running app

Tests can't see whether something looks right. Start the app with a debugging port:

```sh
WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port=9333' npm run -s tauri -- dev --config src-tauri/tauri.portable.conf.json
```

Then open `edge://inspect` in Edge, or connect any tool that speaks the Chrome DevTools Protocol. While the port is open,
every program on the computer can control the app, so only use it for tests.

## Check by eye before a release

1. Change effects quickly, and between an effect and a video. Nothing goes black.
2. Copy, move, recycle and delete files with waves switched on.
3. Turn the app's animations off. Nothing moves.
4. Drag files between stacked panes and into columns.
5. Move the portable folder to another place. Favorites, tabs and backgrounds are still there.
