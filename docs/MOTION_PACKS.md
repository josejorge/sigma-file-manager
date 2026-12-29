<!--
File: MOTION_PACKS.md
Description: How to make a motion pack: the movements, the format, the rules and how to check it.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.1.0
-->

# Motion packs

A motion pack says how everything in the app moves: folders, files, tabs, panes, menus, dialogs, notifications and flying
files. It is one JSON file in `src/omega/motion/packs`, and the name of the file is its id. There is no code and no CSS in it.
The Theme studio lists every pack, and people can mix them, such as the menus of one with the panes of another.

**Without a new build:** put the file into the folder that opens with **Your own packs** > **Open folder** in the Theme studio,
then press **Read again**. The app does the same check and lists the mistakes.

## Check and look

```
node scripts/motion-packs.mjs <folder for the pictures> <pack>
```

This lists every mistake, or draws two pictures. Each strip shows one movement at 0, 10, 22, 36, 52, 72 and 100 percent of
its time. `flight` shows one file at nine moments in one picture.

## What makes a good pack

1. **One idea.** Every movement looks as if it came from the same material. Someone who sees three of them can name the pack.
2. **Different from the others.** Not only another speed: other directions, other shapes on the way, other rhythm.
3. **Fast enough to live with.** People open menus hundreds of times a day. Menus, menu items, tooltips and files are the
   shortest; folders and pages can take more; dialogs, notifications and deleting are where a pack can show off.
   At normal speed, about 250 to 450 ms for the short ones and 400 to 750 ms for the long ones.
4. **Useful early.** What comes in can be read at about 40 percent of the time. The rest is settling.
5. **Meaning.** Deeper folders come from one side or from the depth, a closed tab leaves, a deleted file is destroyed, a
   moved one only goes away.
6. **Calm where many things move.** Files and menu items follow each other as one wave.
7. **No empty or broken moment.** Look at every cell: nothing jumps out of its place, and nothing disappears halfway.

## The pack

```json
{
  "name": "Example",
  "description": "One sentence about the idea.",
  "ease": [0.16, 1, 0.3, 1],
  "time": 1.4,
  "moves": {
    "dialog": {
      "time": 1.2,
      "origin": [50, 0],
      "frames": [
        { "at": 0, "opacity": 0, "tiltX": -70 },
        { "at": 60, "opacity": 1, "tiltX": 12, "ease": [0.4, 0, 0.6, 1] }
      ]
    }
  },
  "flight": { "jump": 46, "grow": 1.15, "lean": -6, "spin": 10, "shrink": 0.25, "fade": 0.35, "time": 1 }
}
```

- `time` (0.6 to 3.2): times the 240 ms of the app. A move can have its own `time` (0.3 to 3), which multiplies it. Both
  together can be 4.5 at most.
- `ease`: how a value gets from one frame to the next.
  - `[x1, y1, x2, y2]`: a cubic Bezier curve. The y values can go from -1 to 2, to go past the target.
  - `{ "points": [0, 0.6, 1.1, 0.96, 1] }`: 3 to 40 points at equal distances, for springs. Starts with 0, ends with 1.
  - `"jump"`: nothing moves until the next frame. Not for the whole pack.
- The ease of a frame counts for the way to the next frame. Without one, that of the move counts, then that of the pack.
  Movements that leave speed up on their own when the move has no `ease`. With several frames, a curve that starts and stops
  softly in every part looks like stuttering: use a straight or matching ease between them.
- Movements that a pack leaves out are the standard ones. A complete pack has all of them.

## The movements

| Name | Moves | Kind |
|---|---|---|
| `folder` | The list, when a folder opens. Mirrored when going up | enter |
| `file` | Every file of that folder, one after another, together with `folder` | enter, many |
| `tabIn`, `tabOut` | A tab that opens or closes (110 x 34 px) | enter, leave |
| `tabSwitch` | All panes, when another tab is shown. Mirrored for a tab on the left | enter |
| `paneIn` | The second pane, on the right or below | enter |
| `paneStay` | The pane that stays when the other one closes | enter |
| `menu` | Menus and lists. They grow out of what was clicked | enter |
| `menuItem` | Every item of the menu, one after another, together with `menu` | enter, many |
| `dialog` | Dialogs, in the center of the window | enter |
| `tooltip` | Small hints | enter |
| `page` | Home, settings and other pages, almost as large as the window | enter |
| `toast`, `toastIcon` | Notifications at the bottom right, and the icon in them | enter |
| `entryIn` | A new file in the list (a wide row, or a card) | enter |
| `entryOut` | A file that was moved or put in the recycle bin | leave |
| `entryErase` | A file that was deleted forever: the most dramatic one | leave |
| `select` | The icon of a file that was just selected | pulse |
| `arrive` | A glowing ring around a new file, or where a file arrived | flash |

- **enter**: the frames say how it starts and what happens on the way. The first is at 0. The end is added: at rest at 100.
- **leave**: the start is added: at rest at 0. The last frame is at 100, with opacity 0.
- **pulse**: start and end are added, both at rest. The opacity stays above 0.5, as for `paneStay`.
- **flash**: all frames, from 0 to 100, and both ends have opacity 0. It can take longer: together with the time of the pack, 8.
- **many**: `stagger` (0 to 4) times the usual wait between two of them. No `blur`, `bright`, `saturate` or `hue`, which are
  too slow for a hundred files.

`flight` is a file that flies to another folder: up by `jump` pixels (-80 to 160) while it gets `grow` times as large (0.6 to
1.8) and turns by `lean` degrees, then down into the target, where it has `shrink` times its size (0.1 to 1), `fade` opacity
(0 to 1) and `spin` degrees (-720 to 720). `time` is 0.5 to 1.5.

**Mirrored** movements turn around `x`, `xPart`, `rotate`, `tiltY`, `skewX`, the sides of `clip` and the `origin`. For `folder`
`scale` is turned around too: 0.9 becomes 1.1. `scaleX` and `scaleY` stay as they are. When the panes are stacked, `paneIn`
and `paneStay` come from below instead of from the right, with everything turned to fit. The strips show none of this, and
draw `folder` and `file`, and `menu` and `menuItem`, apart although they play together.

## The frames

At most 9 per move. `at` is the time in percent. Everything that is left out is as it is at rest, also in the middle.

| Value | Range | At rest |
|---|---|---|
| `x`, `y`: pixels | -400 to 400 | 0 |
| `xPart`, `yPart`: percent of its own size | -100 to 100 | 0 |
| `scale`, `scaleX`, `scaleY` | 0 to 2 | 1 |
| `rotate`: degrees | -180 to 180 | 0 |
| `tiltX`, `tiltY`: degrees in three dimensions | -90 to 90 | 0 |
| `skewX`, `skewY`: degrees | -45 to 45 | 0 |
| `opacity` | 0 to 1 | 1 |
| `blur`: pixels | 0 to 20 | 0 |
| `bright`, `saturate` | 0.3 to 2, 0 to 3 | 1 |
| `hue`: degrees around the color circle | -180 to 180 | 0 |
| `clip`: cut off at the top, right, bottom and left, in percent | -20 to 100 each | nothing |

- `origin` of a move is the point `[x, y]` in percent that it turns, grows and folds around. `[50, 50]` is the center,
  `[0, 50]` the left edge. Not for `menu` and `tooltip`, which grow out of what was clicked.
- Pages, folders and panes are large: 10 degrees or 5 percent is a lot there, and a blur is slow to draw. Tabs, icons and
  notifications are small and can take much more.
- **Flashes**: opacity, `bright`, `saturate` and `hue` can turn around three times at most, with the added ends. Quick flashes can be harmful to people with
  epilepsy, so this limit is not a matter of taste.
