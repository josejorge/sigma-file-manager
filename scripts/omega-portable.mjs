// File: omega-portable.mjs
// Description: Builds the portable Omega Explorer, packs it as a folder and a zip, and updates
//   an installed portable copy when OMEGA_PORTABLE_DIR is set. The copy's data is never touched.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const APP_FOLDER_NAME = 'OmegaExplorer';
const LICENSE_NAME = 'LICENSE.md';
const COPY_DIR_ENV = 'OMEGA_PORTABLE_DIR';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const targetDir = path.join(rootDir, 'src-tauri', 'target');
// Inside Cargo's target folder, which git already ignores.
const outputDir = path.join(targetDir, 'portable');
const stagedDir = path.join(outputDir, APP_FOLDER_NAME);
const localEnvFile = path.join(rootDir, '.env.local');

function readJson(...segments) {
  return JSON.parse(fs.readFileSync(path.join(rootDir, ...segments), 'utf8'));
}

const executableName = `${readJson('src-tauri', 'tauri.conf.json').mainBinaryName}.exe`;
const { version } = readJson('package.json');

/** Compiles the frontend and the optimized executable. Started through node, so no shell is needed. */
function build() {
  const tauriCli = path.join(rootDir, 'node_modules', '@tauri-apps', 'cli', 'tauri.js');
  const options = { cwd: rootDir, stdio: 'inherit' };

  execFileSync(process.execPath, [path.join(rootDir, 'scripts', 'sync-version.js')], options);
  execFileSync(
    process.execPath,
    [tauriCli, 'build', '--config', path.join('src-tauri', 'tauri.portable.conf.json')],
    options,
  );
}

/** Creates the ready-to-copy folder and the zip that contains it. Returns the zip's path. */
function pack() {
  const executable = path.join(targetDir, 'release', executableName);

  if (!fs.existsSync(executable)) {
    throw new Error(`${executable} does not exist. Run again without --skip-build.`);
  }

  // Only ever holds output of this script.
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(stagedDir, { recursive: true });
  fs.copyFileSync(executable, path.join(stagedDir, executableName));
  fs.copyFileSync(path.join(rootDir, LICENSE_NAME), path.join(stagedDir, LICENSE_NAME));

  const zipPath = path.join(outputDir, `${APP_FOLDER_NAME}-${version}-windows-portable.zip`);
  // The tar that ships with Windows can write zips. Its full path avoids Git Bash's GNU tar, which can't.
  const windowsTar = path.join(process.env.SystemRoot, 'System32', 'tar.exe');
  execFileSync(windowsTar, ['-a', '-c', '-f', zipPath, '-C', outputDir, APP_FOLDER_NAME]);

  return zipPath;
}

/** Copies the packed files over an installed copy, file by file, so everything else in it stays. */
function updateCopy(copyDir) {
  fs.mkdirSync(copyDir, { recursive: true });

  for (const fileName of fs.readdirSync(stagedDir)) {
    const destination = path.join(copyDir, fileName);
    const temporary = `${destination}.new`;

    // Copy next to the old file and then swap, so a failed copy can't leave a broken executable.
    fs.copyFileSync(path.join(stagedDir, fileName), temporary);

    try {
      fs.renameSync(temporary, destination);
    }
    catch (error) {
      fs.rmSync(temporary, { force: true });

      if (['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) {
        throw new Error(
          `Can't replace ${destination}. Close Omega Explorer (also in the tray), `
          + 'then run: npm run omega:portable -- --skip-build',
          { cause: error },
        );
      }

      throw error;
    }
  }
}

function main() {
  if (process.platform !== 'win32') {
    throw new Error('The portable package is only built on Windows.');
  }

  const { values } = parseArgs({ options: { 'skip-build': { type: 'boolean', default: false } } });

  // Personal paths stay out of the repository: .env.local is ignored by git.
  if (fs.existsSync(localEnvFile)) {
    process.loadEnvFile(localEnvFile);
  }

  if (!values['skip-build']) {
    build();
  }

  const zipPath = pack();
  console.log(`Folder: ${stagedDir}\nZip:    ${zipPath}`);

  const copyDir = process.env[COPY_DIR_ENV];

  if (copyDir) {
    updateCopy(path.resolve(copyDir));
    console.log(`Copy:   ${path.resolve(copyDir)} (data kept)`);
  }
}

try {
  main();
}
catch (error) {
  console.error(`omega-portable: ${error.message}`);
  process.exitCode = 1;
}
