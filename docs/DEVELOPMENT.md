<!--
File: DEVELOPMENT.md
Description: How the Omega Explorer fork is organized, and how to bring in new Sigma releases.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.2.0
-->

# Developing Omega Explorer

Omega Explorer is a fork of [Sigma File Manager](https://github.com/aleksey-hoffman/sigma-file-manager).

## Branches

| Branch | Purpose |
|---|---|
| `main` | Untouched mirror of Sigma's `main`. Never commit here. |
| `custom` | Omega Explorer. All work happens here. |

## Bringing in a new Sigma release

```sh
git fetch upstream
git switch main && git merge --ff-only upstream/main && git push origin main
git switch custom && git merge main
```

Then search for new uses of the old name, and rename those that users see or that identify the app on the system:

```sh
git grep -nE "Sigma File Manager|com\.sigma-file-manager" -- src src-tauri
```

Don't push `v*` tags to the fork: they start Sigma's release workflow.

## Keeping merges easy

- Put new features in their own folders, and hook them into Sigma's files with as few lines as possible.
- Don't edit `src/localization/messages/*.json` to rename the app: `rebrandMessages()` does it at load time.
- Keep the version in `package.json` in step with Sigma's. Extensions check it (`engines.sigmaFileManager`),
  so a lower number, such as 1.0.0, would make them incompatible.

## Names left as Sigma on purpose

The Cargo package names, `@sigma-file-manager/api`, internal command line flags, and the messages about extension
compatibility and Sigma's own team. The Store, winget, Snap and Flatpak packaging files are also unchanged and unused.

## Running it

Needs Node 24.16 or later, Rust 1.92 or later and the Visual Studio C++ build tools.

```sh
npm ci
npm run tauri:dev
```

## Building the portable app

```sh
npm run omega:portable                   # build, pack and update the installed copy
npm run omega:portable -- --skip-build   # same, with the last release build
```

The folder and the zip go to `src-tauri/target/portable`. To also keep an installed copy up to date, set its folder in
`.env.local`, which git ignores:

```sh
OMEGA_PORTABLE_DIR='D:\Apps\OmegaExplorer'
```

Only the executable and the license are replaced. The copy's settings, in `omega-explorer-data`, are kept. Close Omega
Explorer first, including its tray icon: Windows can't replace a running executable.

When memory is short, close other programs and put `CARGO_BUILD_JOBS=2` in front of the command.

## Documentation

`/README.md`, `/CHANGELOG.md` and `/SECURITY.md` belong to Sigma and stay unchanged, so that merges are easy. GitHub shows
`.github/README.md` first, which is Omega's. All other documents are listed in [README.md](README.md). With every change:

- `docs/CHANGELOG.md` always.
- `docs/USER_GUIDE.md` when users see something new, and `docs/CONFIGURATION.md` for new files or settings.
- `module.md` when files of a module get another task, and `docs/ARCHITECTURE.md` for new modules.
- `docs/BUGS.md` for every surprise, and the technical memory for every decision with a reason.
