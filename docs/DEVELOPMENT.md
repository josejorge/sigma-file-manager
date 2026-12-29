<!--
File: DEVELOPMENT.md
Description: How the Omega Explorer fork is organized, and how to bring in new Sigma releases.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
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
