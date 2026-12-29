// File: icon-packs.mjs
// Description: Checks animated icon packs and draws a picture of all their icons, see docs/ICON_PACKS.md.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.1

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

const USAGE = 'Usage: node scripts/icon-packs.mjs <folder for the pictures> <pack>...';
const ROOT = path.resolve(import.meta.dirname, '..');
const PACKS_FOLDER = path.join(ROOT, 'src/omega/icon-packs/packs');
const EDGE = path.join(process.env['ProgramFiles(x86)'] ?? '', 'Microsoft/Edge/Application/msedge.exe');
const PICTURE_SIZE = [1240, 1180];
/** Moments of one movement that the picture shows, as parts of its time. */
const MOMENTS = [0, 0.12, 0.25, 0.4];
/** Short enough to see several parts at different places, as in the app. */
const MOTION_MS = 200;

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
  const load = file => server.ssrLoadModule(`/src/omega/icon-packs/${file}`);
  const { checkPack } = await load('check-pack.ts');

  for (const id of packIds) {
    let pack;
    let problems;

    try {
      pack = JSON.parse(fs.readFileSync(path.join(PACKS_FOLDER, `${id}.json`), 'utf8'));
      problems = checkPack(pack);
    }
    catch (error) {
      problems = [error.message];
    }

    if (problems.length > 0) {
      console.error(`${id}: ${problems.length} problems\n- ${problems.join('\n- ')}`);
      process.exitCode = 1;
      continue;
    }

    const picture = await drawPicture(id, pack, load);
    console.log(`${id}: no problems. Picture: ${picture}`);
  }
}
finally {
  await server.close();
}

async function drawPicture(id, pack, load) {
  const { getPackIcon } = await load('pack-icon.ts');
  const { getPackCss } = await load('pack-css.ts');
  const { FILE_KINDS, FOLDER_KINDS } = await load('kinds.ts');

  const targets = [[FOLDER_KINDS, true], [FILE_KINDS, false]].flatMap(([kinds, isDirectory]) => (
    Object.entries(kinds).map(([kind, { matches }]) => ({
      kind,
      component: getPackIcon(id, {
        name: matches[0] ?? '',
        extension: matches[0] ?? null,
        isDirectory,
      }),
    }))
  ));
  const drawAll = size => targets.map(({ kind, component }) => h('figure', [
    h(component, { size }),
    size > 40 ? h('figcaption', kind) : null,
  ]));
  const body = await renderToString(createSSRApp({
    render: () => [
      h('h1', `${pack.name} (${id}): ${pack.description}`),
      h('h2', 'At rest'),
      h('section', drawAll(56)),
      ...MOMENTS.slice(1).flatMap(moment => [
        h('h2', `Moving, at ${moment * 100}% of the time`),
        h('section', {
          class: 'moving',
          style: { '--moment': moment },
        }, drawAll(38)),
      ]),
      h('h2', 'As small as in lists, and on a light background'),
      h('section', drawAll(18)),
      h('section', { class: 'light' }, drawAll(30)),
    ],
  }));
  const html = `<!DOCTYPE html><html data-omega-icons="always"><meta charset="utf-8"><style>
    ${fs.readFileSync(path.join(ROOT, 'src/omega/icon-packs/icon-packs.css'), 'utf8')}
    ${getPackCss(id, pack)}
    :root { --primary: 158 70% 50%; --background: 170 12% 13%; --foreground: 0 0% 95%; --motion-layout: ${MOTION_MS}ms; --motion-ease: ease; }
    body { margin: 0; padding: 14px 22px; background: hsl(var(--background)); color: hsl(var(--foreground)); font: 12px "Segoe UI"; }
    h1 { margin: 0; font-size: 16px; } h2 { margin: 12px 0 4px; font-size: 12px; opacity: 0.6; }
    section { display: flex; flex-wrap: wrap; gap: 6px 10px; } figure { margin: 0; text-align: center; min-width: 0; }
    section:not(.moving, .light):nth-of-type(1) figure { width: 70px; } figcaption { opacity: 0.6; }
    .light { --background: 0 0% 98%; --foreground: 0 0% 10%; margin-top: 10px; padding: 8px; background: hsl(var(--background)); }
    section:not(.moving) [data-move] { animation: none !important; }
    .moving [data-move] { animation-play-state: paused !important; animation-delay: calc(var(--motion-layout) * 0.45 * var(--omega-part, 0) - var(--motion-layout) * 6 / var(--pack-speed, 1) * var(--moment)) !important; }
  </style><body>${body}</body></html>`;

  fs.mkdirSync(outputFolder, { recursive: true });
  const htmlFile = path.resolve(outputFolder, `${id}.html`);
  const picture = path.resolve(outputFolder, `${id}.png`);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'omega-icon-packs-'));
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
