<!--
File: README.md
Description: Front page of the Omega Explorer repository. GitHub shows this file instead of /README.md, which stays Sigma's.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.0.0
-->

# Omega Explorer

A portable file manager for Windows that puts looks first: living backgrounds, animated icons, and movement for almost
everything you do. It is a personal fork of
[Sigma File Manager](https://github.com/aleksey-hoffman/sigma-file-manager) by Aleksey Hoffman, with ideas from
OneCommander such as Miller columns and stacked panes.

![Home page with the live banner](../docs/images/home.png)

## Highlights

- **Live background** behind the whole app: six drawn effects, or your own pictures, videos, GIFs and Lottie animations.
  With playlists, backgrounds by time of day, and waves when files are copied or deleted.
- **Theme studio**: colors, glass, glow, corners and speed, changed live. Looks can be saved and given to folders.
- **Motion packs and animated icon packs**: seven styles of movement and eleven sets of icons. Add your own as JSON files.
- **Miller columns, two panes** side by side or stacked, a preview per pane, and dragging between all of them.
- **Rich rows** with thumbnails, details, age stripes and folder pictures.
- **Portable**: everything stays in one folder, which can move to another drive.
- Everything Sigma can do: tabs, fast search, tags, quick view, archives, LAN sharing, extensions and more.

## Documentation

| For | Start here |
|---|---|
| Using the app | [User guide](../docs/USER_GUIDE.md) |
| Something is wrong | [Troubleshooting](../docs/TROUBLESHOOTING.md) |
| Building or changing it | [Development](../docs/DEVELOPMENT.md) and [Architecture](../docs/ARCHITECTURE.md) |
| Everything else | [All documents](../docs/README.md) |

## Quick start

Needs Node 24.16 or later, Rust 1.92 or later and the Visual Studio C++ build tools.

```sh
npm ci
npm run tauri:dev         # run it while developing
npm run omega:portable    # build the portable folder and zip
```

## License

GPL-3.0-or-later, like Sigma File Manager. See [LICENSE.md](../LICENSE.md) and [Credits](../docs/CREDITS.md).
