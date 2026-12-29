<!--
File: ICON_PACKS.md
Description: How to make an animated icon pack: the style guide, the file format and the check.
Author: Jose-Jorge HERNANDEZ
Company: Parlee Conseiller, Inc.
Date: 2026-12-29
Last edit date: 2026-12-29
Version: 1.2.0
-->

# Making an animated icon pack

A pack is **one file**, `src/omega/icon-packs/packs/<id>.json`. The id is 2 to 20 lowercase letters and dashes. The app
finds the file by itself: nothing else has to change. A pack contains only data, no code and no CSS.

**Without a new build:** put the file into the folder that opens with Settings > UI appearance > Icon theme > **Your own packs** >
**Open folder**, then press **Read again**. The app does the same check and lists the mistakes.

## Check and look

```
node scripts/icon-packs.mjs <folder for the pictures> <id>
```

It lists every problem, or draws `<id>.png` with all 46 icons: at rest, at three moments of their movement, as small as in
lists, and on a light background. It takes a few seconds. Look at the picture after every change.

## What makes a good pack

1. **It has its own idea.** The silhouettes of the page and the folder, the drawings and the movements all belong to one
   world. Other colors on the shared shapes are not enough.
2. **It can be read at 18 pixels.** Kinds must differ by their drawing, not only by color. Few, bold parts. Test with the
   small row of the picture.
3. **It has contrast.** `mark` against `face`, and the silhouette against dark and light backgrounds.
4. **Folders look like folders, files like files**, and they are clearly different from each other.
5. **Everything moves, in a way that fits.** A zipper pulls, a gear turns, a book opens. One clear movement of small size,
   then rest. The icon must look right before, during and after.
6. **Drawings fill their grid** (about 2 to 22 of 24), are centered, and have similar weight.

## The file

```json
{
  "name": "Example",
  "description": "One sentence about the idea.",
  "colors": {
    "edge": { "base": "icon", "mix": "black", "amount": 40 },
    "face": { "angle": 60, "stops": [{ "base": "icon" }, { "base": "icon", "mix": "white", "amount": 40 }] },
    "back": { "base": "icon", "mix": "black", "amount": 25 },
    "corner": { "base": "white", "alpha": 60 },
    "mark": { "base": "#ffffff" },
    "shine": { "base": "white", "alpha": 35 }
  },
  "tone": { "lightness": 72, "chroma": 0.17 },
  "line": { "shape": 1.6, "glyph": 2.6, "cap": "round", "join": "round" },
  "shapes": {
    "page": [{ "d": "M9 3h20l10 10v32H9z", "fill": "face" }, { "d": "M13 7v34", "stroke": "shine", "line": 2 }]
  },
  "glyphs": {
    "text": [{ "d": "M3 5h18", "motion": "draw" }, { "d": "M3 12h12", "motion": "draw" }]
  },
  "motion": { "speed": 1, "frames": { "drop": [{ "at": 20, "y": -4 }, { "at": 45, "y": 2 }, { "at": 60 }] } }
}
```

Only `name`, `description` and `colors` are required.

| Part | Meaning |
|---|---|
| `colors` | `edge`, `face`, `back`, `corner` and `mark` are required; up to 12 with names of your own (lowercase letters). `base` and `mix` are `icon` (the color of the kind of file, or the accent color), `accent`, `background`, `foreground`, `white`, `black` or `#rrggbb`. `amount` is the percentage of `mix`, `alpha` how solid it is. A gradient has an `angle` and 2 to 6 `stops`; it spans 48 x 48 units. A drawing is only 24 x 24, so it shows about half of the stops: give drawings gradients of their own, with strong stops in the middle. |
| `tone` | `lightness` (30 to 95) and `chroma` (0 to 0.35) of `icon`. `hues` limits it to these hues; every kind takes the closest. `usesAccent: false` gives plain files and folders the first hue. |
| `line` | Widths for `shape` and `glyph`, `cap`, `join`, and `isCrisp` for hard pixels. |
| `glow` | 0 to 4 pixels of light around the icon. Costs drawing time: only when the idea needs it. |
| `shapes` | `page`, `folderBack` and `folderFront`, on a grid of **48 x 48**. The front opens like a lid, hinged at its bottom. Left out, the shared shape is used. Lines are `edge` unless a part says otherwise. |
| `placement` | Where the drawing goes: `page` and `folder`, each `x`, `y` and `size` in the 48 x 48 grid. Default: page 14.5, 19, 20 and folder 15, 20.5, 18. |
| `glyphs` | The drawings, on a grid of **24 x 24**. Left out, the shared drawing is used. Lines are `mark` unless a part says otherwise. |
| `motion` | `speed` (0.5 to 2), `steps` (0 is smooth, otherwise the number of jumps between two frames) and `frames` for movements of your own. |

A **part** is `{ "d", "fill", "stroke", "line", "opacity", "motion", "step", "origin" }`. `d` is an SVG path with absolute or relative
commands. All points must stay inside the grid, also the ones that pull on curves. `fill` and `stroke` are names from
`colors`, or `none`. Fill is `none` when left out. `line` is the width of this part. Later parts cover earlier ones, and
move a moment later. At most 14 parts, and 700 characters for each path.

**Moving several parts as one.** A part starts to move a moment after the one before it in the list. `step` sets that moment
by hand (0 is first), and `origin` is the point `[x, y]` of the grid that it turns, tilts and grows around, instead of its own
center. Parts with the same `motion`, `step` and `origin` move as one solid figure, however many colors it has. Use `origin`
for everything with a hinge or an axle: needles, levers, lids, pages, pendulums, wings.

A **frame** has `at` (percent, at most 75), and `x`, `y` (pixels of the grid), `rotate`, `tilt` (degrees), `scaleX`, `scaleY`
and `opacity`. What is left out is at rest. The last frame must be at rest.

## Movements

Every part can use one, around its own center. Every drawing needs at least one moving part.

| Name | What it does by default |
|---|---|
| `draw` | The line draws itself. Only for lines without filling, and it can't be changed |
| `drop` | Jumps up and lands lower |
| `rise` | Grows from its bottom |
| `lift` | Goes up and comes back |
| `nudge`, `nudge-back` | Moves right or left, and comes back |
| `bounce` | A quick hop |
| `pulse` | Grows and shrinks |
| `blink` | Off and on |
| `spin` | Half a turn |
| `turn` | Turns like a coin |
| `swing` | Swings left and right |
| `open` | The front of a folder. Only to be changed in `motion.frames` |

Every movement can be changed in `motion.frames`, so a pack can use the names that its drawings don't need for something else.
The time from one movement to the next is the same for all parts of an icon.

## The drawings

| Name | Used for |
|---|---|
| `dots` | Files of an unknown kind |
| `text`, `pen`, `sheet`, `chart`, `ribbon` | Text, documents, spreadsheets, slides, PDF |
| `picture`, `play`, `note` | Pictures, video, music |
| `zipper`, `disc`, `database` | Archives, disc images, databases |
| `code`, `braces`, `globe`, `gear`, `terminal`, `branch` | Code, data such as JSON, web, settings, scripts, Git |
| `window`, `cube`, `flask`, `gamepad` | Programs, packages and 3D models, tests, games |
| `letter`, `book`, `lock`, `mail`, `arrow` | Fonts, books, secrets, mail, shortcuts |
| `download`, `screen`, `cloud`, `person` | The folders for downloads, desktop, cloud and people |

A plain folder has no drawing, so its shape alone must carry the idea. The shared drawings are in
`src/omega/icon-packs/glyphs.ts`.
