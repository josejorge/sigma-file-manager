<!--
File: USER_GUIDE.md
Description: How to use what Omega Explorer adds to Sigma File Manager.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.1.0
-->

# User guide

This guide covers what Omega Explorer adds. Sigma's own features, such as tabs, search, tags and quick view, are listed in
[`/README.md`](../README.md).

## Starting

Unpack or copy the `OmegaExplorer` folder to any place where you may write, also a USB disk, and start
`omega-explorer.exe`. Your settings go into `omega-explorer-data` next to it. Windows' WebView2 is needed, which
Windows 11 already has.

## Live background

**Settings > UI appearance > Live background**

![Live background settings](images/live-background-settings.png)

- **Effect**: Aurora, Nebula, Stardust, Neon waves, Digital rain, Liquid silk, or *My media*.
- **Colors**: seven sets, or three colors of your own.
- **Panel tint and blur** decide how much of the background can be seen through the panels.
- **Speed, intensity, render quality and frame rate limit**: lower the last two on slow computers.
- **React to the mouse**, **pulse when opening folders**, and **send a wave when files are copied, moved or deleted**.
- **Pause when I am idle** saves power. It is off at first. It stops effects, videos, GIFs, animated WebP and Lottie.

### Your own media

Choose *My media*, then **Choose image or video**. Add files by clicking or dropping them, or paste a web address.

| Kind | Formats |
|---|---|
| Pictures | JPG, PNG, APNG, GIF, WebP, AVIF, SVG |
| Videos | MP4, M4V, WebM, OGG, OGV, MOV, AVI, MKV |
| Lottie animations | JSON, LOTTIE (from files, not from web addresses) |

Some videos can't be played, mostly AVI and MKV files or unusual formats. They say so and offer **Convert**, which makes
an MP4 copy without sound with the converter of Windows. The original stays. When Windows doesn't know the format either,
a codec from the Microsoft Store may help.

### Changing by itself

Under **Change by itself**:

- **Playlist**: set up a background above, then **Add this one**. Choose how many minutes each one stays, and whether
  they are shuffled. **Next** skips to the next one.
- **Time of day**: one background each for morning, day, evening and night. Set one up above, then press **Use this one**
  below a part of the day. The hours can be changed.

A change you make stays until the next one's turn. Folders with their own look keep it.

## Theme studio

Open it with the palette button in the window toolbar, or in **Settings > UI appearance**. Everything changes live.

- **Accent**: from the background, also from your own picture, or a color of your choice.
- **Tint, brightness, corners, blur, glow and animation speed.**
- **Looks**: eight ready ones. Save your own, with its background.
- **Look for this folder**: used while you are in that folder or below it.

### Movement

- **Motion pack**: Calm, Snappy, Bouncy, Cinematic, Glitch, Liquid or Paper. Point at a tiny window to see how it moves.
- **Tabs and panes**, **menus, dialogs and pages**, and **files that change or fly** can each use another pack.
- Also choose how folders open, how files come in, and what happens under the mouse.

Nothing moves when the app's animations are off.

## Icons

**Settings > UI appearance > Icon theme**: choose a pack for folders and one for files. The animated ones are Candy,
Circuit, Art Deco, Executive, Glass, Hologram, Jewel, Neon, Origami, Pixel and Steampunk. They move under the mouse,
always or never.

## Your own packs

Icon packs and motion packs are JSON files. [ICON_PACKS.md](ICON_PACKS.md) and [MOTION_PACKS.md](MOTION_PACKS.md) explain
what is in them. An easy start is a copy of a built-in pack, with another file name.

1. Press **Open folder** at **Your own packs**, below the icon gallery or below the motion packs.
2. Put the file there. Its name may have small letters, digits and dashes, such as `my-pack.json`.
3. Press **Read again**. The pack is now in the list. Mistakes are listed with the place where they are.

## Panes and columns

In the view menu of a folder:

- **Parent columns** and **Peek into selected folder** (Miller columns). Ctrl and Shift select several items, a right-click
  opens the full menu, and files can be dragged into and out of every column.
- **Preview in each pane**, **Colored age badges** and **Folder pictures**.
- **File rows** and **Column items**: names only, standard, two lines, thumbnails and details, or adaptive. Columns can also be
  a thumbnail grid.

The button next to split view puts the panes **top and bottom** or side by side. Files can be dragged between them.

A `folder.jpg`, `folder.png`, `folder.gif`, `folder.webp` or `folder.mp4` inside a folder is shown behind its pane.

## Sidebar groups

Right-click a file or folder and choose **Add to group**. Groups are in Quick access, each with a name and a color, and
follow items that are renamed or moved.

## Cloud drives (rclone and similar)

Drives that rclone and similar programs mount show up next to your disks, with the network icon.

- **Search** leaves them out, because indexing would read the whole cloud storage. To include one anyway, select it in the
  settings of the global search.
- **Folder sizes** are only tried for a moment (half a second per folder) when you open a folder. Nothing is scanned in the background.
- **Thumbnails** need the picture itself, so the pictures that you see on screen are downloaded. Choose the standard view for
  folders with many large pictures.
- **Disconnecting** is up to the program that mounted the drive.

## Taking your settings along

**Settings > General > Export and import settings** saves everything in one file: settings, looks, favorites, tags, tabs,
history, backgrounds and your own packs. Extensions are not included. An import takes effect after a restart, and the
settings from before stay in the data folder, in `user-data.before-import`.
