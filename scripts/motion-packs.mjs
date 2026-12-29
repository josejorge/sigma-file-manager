// File: motion-packs.mjs
// Description: Checks motion packs and draws them as film strips, for whoever makes one. See docs/MOTION_PACKS.md.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';

const USAGE = 'Usage: node scripts/motion-packs.mjs <folder for the pictures> <pack>...';
const ROOT = path.resolve(import.meta.dirname, '..');
const PACKS_FOLDER = path.join(ROOT, 'src/omega/motion/packs');
const EDGE = path.join(process.env['ProgramFiles(x86)'] ?? '', 'Microsoft/Edge/Application/msedge.exe');
const PICTURE_SIZE = [1260, 1170];
const CELL_WIDTH = 164;
const CELL_HEIGHT = 96;
/** Moments that the film strips show, as parts of the whole time. */
const MOMENTS = [0, 0.1, 0.22, 0.36, 0.52, 0.72, 1];
/** The longer times of the app, see src/utils/motion.ts. */
const LAYOUT_MS = 240;
const STAGGER_MS = 12;

const row = (extra = '') => `<div class="row ${extra}"><i></i><b></b></div>`;
const rows = (count, extra) => Array.from({ length: count }, () => row(extra)).join('');
const tabs = moving => `<div class="tabs"><u></u><u class="${moving}"></u><u></u></div>`;
const app = content => `<div class="app"><div class="side"></div>${content}</div>`;

/** Width in real pixels and what is in it. What has the class `move` moves. */
const SCENES = {
  folder: [900, app(`<div class="list move">${rows(7)}</div>`)],
  file: [900, app(`<div class="list">${rows(7, 'move')}</div>`)],
  tabIn: [420, tabs('move')],
  tabOut: [420, tabs('move')],
  tabSwitch: [900, app(`<div class="list move">${rows(7)}</div>`)],
  paneIn: [900, app(`<div class="list">${rows(7)}</div><div class="list move">${rows(7)}</div>`)],
  paneStay: [900, app(`<div class="list move">${rows(7)}</div>`)],
  menu: [420, `<div class="menu move">${rows(5)}</div>`],
  menuItem: [420, `<div class="menu">${rows(5, 'move')}</div>`],
  dialog: [900, `${app(`<div class="list">${rows(7)}</div>`)}<div class="dialog move">${rows(3)}<em></em></div>`],
  tooltip: [260, '<div class="tooltip move">Name of it</div>'],
  page: [900, app('<div class="cards move"><p></p><p></p><p></p><p></p><p></p><p></p></div>')],
  toast: [560, `<div class="toast move">${row()}</div>`],
  toastIcon: [260, '<div class="toast small"><i class="move"></i><b></b></div>'],
  entryIn: [560, `<div class="entries">${row()}${row('move lit')}${row()}</div>`],
  entryOut: [560, `<div class="entries">${row()}${row('move lit')}${row()}</div>`],
  entryErase: [560, `<div class="entries">${row()}${row('move lit')}${row()}</div>`],
  select: [260, '<div class="icon move"></div>'],
  arrive: [560, `<div class="entries">${row()}<div class="ringed">${row('lit')}<div class="ring move"></div></div>${row()}</div>`],
};
const PICTURES = [
  ['folder', 'file', 'tabIn', 'tabOut', 'tabSwitch', 'paneIn', 'paneStay', 'menu', 'menuItem', 'dialog'],
  ['tooltip', 'page', 'toast', 'toastIcon', 'entryIn', 'entryOut', 'entryErase', 'select', 'arrive', 'flight'],
];
const FLIGHT_MOMENTS = [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 1];
const FLIGHT_DISTANCE = {
  x: 2950,
  y: 20,
};

const [outputFolder, ...packIds] = process.argv.slice(2);

if (!outputFolder || packIds.length === 0) {
  console.error(USAGE);
  process.exit(1);
}

// Loads the TypeScript files of the app the same way as the app does.
const server = await createServer({
  root: ROOT,
  configFile: false,
  logLevel: 'error',
  server: {
    middlewareMode: true,
    watch: null,
    ws: false,
  },
  optimizeDeps: { noDiscovery: true },
});

try {
  const load = file => server.ssrLoadModule(`/src/omega/motion/${file}`);
  const { checkMotionPack } = await load('check-motion-pack.ts');
  const format = await load('pack-format.ts');
  const keyframes = await load('keyframes.ts');

  for (const id of packIds) {
    let pack;
    let problems;

    try {
      pack = JSON.parse(fs.readFileSync(path.join(PACKS_FOLDER, `${id}.json`), 'utf8'));
      problems = checkMotionPack(pack);
    }
    catch (error) {
      problems = [error.message];
    }

    if (problems.length > 0) {
      console.error(`${id}: ${problems.length} problems\n- ${problems.join('\n- ')}`);
      process.exitCode = 1;
      continue;
    }

    const standard = [...Object.keys(format.ACTIONS), 'flight']
      .filter(action => (action === 'flight' ? !pack.flight : !pack.moves?.[action]));
    const pictures = PICTURES.map((actions, index) => drawPicture(`${id}-${index + 1}`, pack, actions, format, keyframes));
    console.log(`${id}: no problems. Pictures: ${pictures.join(' and ')}`);

    if (standard.length > 0) {
      console.log(`  Standard movements: ${standard.join(', ')}`);
    }
  }
}
finally {
  await server.close();
}

/** One strip: the same scene at every moment. The script in the page sets the time of each. */
function drawStrip(action, pack, format, { getKeyframes }) {
  const move = pack.moves?.[action] ?? format.DEFAULT_MOVES[action];
  const [width, html] = SCENES[action];
  const duration = LAYOUT_MS * pack.time * (move.time ?? 1);
  const step = STAGGER_MS * pack.time * (move.stagger ?? 1) * (action === 'menuItem' ? 2 : 1);
  const frames = getKeyframes(action, move, pack.ease, { before: action === 'dialog' ? 'translate(-50%, -50%)' : '' });
  const data = JSON.stringify({
    frames,
    duration,
    step,
  }).replaceAll('"', '&quot;');
  const count = html.split(/class="[^"]*\bmove\b/).length - 1;
  const total = Math.round(duration + step * (count - 1));
  const cells = MOMENTS.map(moment => `<div class="cell" data-moment="${moment}" data-move="${data}">
    <div class="stage" style="zoom: ${CELL_WIDTH / width}; width: ${width}px; height: ${CELL_HEIGHT * width / CELL_WIDTH}px">${html}</div></div>`);

  return `<h2>${action} <small>${total} ms at normal speed</small></h2><section>${cells.join('')}</section>`;
}

/** All moments of the flight in one wide picture. */
function drawFlight(pack, format, { getFlightKeyframes }) {
  const flight = pack.flight ?? format.DEFAULT_FLIGHT;
  const data = JSON.stringify(getFlightKeyframes(flight, FLIGHT_DISTANCE, 1)).replaceAll('"', '&quot;');
  const flyers = FLIGHT_MOMENTS.map(moment => `<div class="flyer" data-flight="${data}" data-moment="${moment}"><div class="icon"></div></div>`);

  return `<h2>flight <small>one file, from left to right</small></h2><section><div class="cell wide">${flyers.join('')}</div></section>`;
}

function drawPicture(name, pack, actions, format, keyframes) {
  const strips = actions.map(action => (action === 'flight'
    ? drawFlight(pack, format, keyframes)
    : drawStrip(action, pack, format, keyframes)));
  const html = `<!DOCTYPE html><meta charset="utf-8"><style>
    body { margin: 0; padding: 8px 16px; background: #15191c; color: #e8edf0; font: 12px "Segoe UI"; }
    h1 { margin: 0; font-size: 14px; } h2 { margin: 3px 0 1px; font-size: 11px; line-height: 12px; } small { opacity: 0.5; font-weight: 400; }
    section { display: flex; gap: 8px; } .cell { position: relative; overflow: hidden; width: ${CELL_WIDTH}px; height: ${CELL_HEIGHT}px; border-radius: 4px; background: #232a2f; }
    .wide { width: ${(CELL_WIDTH + 8) * MOMENTS.length - 8}px; } .stage { position: relative; display: grid; place-items: center; }
    .app { display: flex; width: 100%; height: 100%; } .side { width: 150px; background: #1b2125; }
    .list, .cards { display: flex; flex: 1; flex-direction: column; gap: 14px; padding: 24px; background: #2c353b; }
    .row { display: flex; align-items: center; gap: 14px; height: 48px; padding: 0 12px; border-radius: 8px; background: #38434a; }
    .row i, .toast i { width: 32px; height: 32px; border-radius: 6px; background: #3ddc97; } .row b, .toast b { flex: 1; height: 12px; border-radius: 6px; background: #a9b8c1; } .lit { background: #2a6e57; }
    .tabs { display: flex; gap: 8px; } .tabs u { width: 110px; height: 34px; border-radius: 8px; background: #45525a; } .tabs .move { background: #3ddc97; }
    .menu { width: 220px; padding: 8px; border-radius: 10px; background: #3b474f; transform-origin: top left; } .menu .row { height: 32px; background: none; } .menu .row i { width: 16px; height: 16px; } .menu .row b { height: 8px; }
    .dialog { position: absolute; top: 50%; left: 50%; width: 420px; padding: 24px; border-radius: 14px; background: #4a5963; transform: translate(-50%, -50%); box-shadow: 0 20px 60px #000a; } .dialog .row { background: none; } .dialog em { display: block; width: 120px; height: 34px; margin-left: auto; border-radius: 8px; background: #3ddc97; }
    .tooltip { padding: 8px 14px; border-radius: 8px; background: #4a5963; font-size: 16px; } .cards { display: grid; flex: 1; grid-template-columns: repeat(3, 1fr); } .cards p { margin: 0; border-radius: 12px; background: #3f6f8a; }
    .toast { width: 340px; padding: 18px; border-radius: 12px; background: #4a5963; } .toast .row { background: none; } .small { display: flex; width: 180px; align-items: center; gap: 14px; }
    .entries { display: grid; width: 440px; gap: 10px; } .ringed { position: relative; } .ring { position: absolute; inset: 0; border-radius: 8px; box-shadow: inset 0 0 0 3px #3ddc97, inset 0 0 22px #3ddc9780, 0 0 18px #3ddc9780; }
    .icon { width: 56px; height: 56px; border-radius: 12px; background: linear-gradient(135deg, #3ddc97 50%, #ffd166 50%); }
    .flyer { position: absolute; top: 180px; left: 140px; zoom: 0.35; }
  </style><h1>${pack.name}: ${pack.description}</h1>${strips.join('')}<script>
    function show(element, frames, time, duration) {
      const animation = element.animate(frames, { duration, fill: 'both' });
      animation.pause();
      animation.currentTime = Math.max(0, Math.min(duration, time));
    }
    for (const cell of document.querySelectorAll('[data-move]')) {
      const { frames, duration, step } = JSON.parse(cell.dataset.move);
      const moving = [...cell.querySelectorAll('.move')];
      const time = cell.dataset.moment * (duration + step * (moving.length - 1));
      moving.forEach((element, index) => show(element, frames, time - index * step, duration));
    }
    for (const flyer of document.querySelectorAll('[data-flight]')) {
      const { sideways, upAndDown } = JSON.parse(flyer.dataset.flight);
      show(flyer, sideways, flyer.dataset.moment * 1000, 1000);
      show(flyer.firstElementChild, upAndDown, flyer.dataset.moment * 1000, 1000);
    }
  </script>`;

  fs.mkdirSync(outputFolder, { recursive: true });
  const htmlFile = path.resolve(outputFolder, `${name}.html`);
  const picture = path.resolve(outputFolder, `${name}.png`);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'omega-motion-packs-'));
  fs.writeFileSync(htmlFile, html);

  try {
    execFileSync(EDGE, [
      '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
      `--user-data-dir=${profile}`, `--window-size=${PICTURE_SIZE.join(',')}`, `--screenshot=${picture}`,
      `file:///${htmlFile.replaceAll('\\', '/')}`,
    ], {
      stdio: 'ignore',
      timeout: 40_000,
    });
  }
  finally {
    fs.rmSync(profile, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    });
  }

  return picture;
}
