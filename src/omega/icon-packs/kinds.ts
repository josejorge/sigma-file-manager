// SPDX-License-Identifier: GPL-3.0-or-later
// License: GNU GPLv3 or later. See the license file in the project root for more information.
// Copyright © 2021 - present Aleksey Hoffman. All rights reserved.

// File: kinds.ts
// Description: Which icon a file or folder gets: its drawing, its color and the names it belongs to.
// Author: Jose-Jorge HERNANDEZ
// Company: Parlee Conseiller, Inc.
// Date: 2026-12-29
// Last edit date: 2026-12-29
// Version: 1.0.0

import type { GlyphName } from './glyphs';

export type IconKind = {
  /** Null for a plain folder. */
  glyph: GlyphName | null;
  /** Degrees on the color wheel. Null uses the accent color. */
  hue: number | null;
  /** Lowercase extensions for files, lowercase names for folders. */
  matches: string[];
};

function kind(glyph: GlyphName | null, hue: number | null, matches: string): IconKind {
  return {
    glyph,
    hue,
    // Names with spaces are separated by bars.
    matches: matches.split(matches.includes('|') ? '|' : ' ').filter(Boolean),
  };
}

export const FILE_KINDS = {
  file: kind('dots', null, ''),
  text: kind('text', 250, 'txt md markdown log rst nfo readme'),
  document: kind('pen', 255, 'doc docx odt rtf pages tex'),
  sheet: kind('sheet', 150, 'xls xlsx xlsm ods csv tsv numbers'),
  slides: kind('chart', 50, 'ppt pptx odp key'),
  pdf: kind('ribbon', 25, 'pdf ps xps'),
  picture: kind('picture', 310, 'jpg jpeg png gif webp avif bmp svg ico tif tiff heic apng psd ai xcf raw cr2 nef dng'),
  video: kind('play', 290, 'mp4 m4v mkv mov avi webm wmv flv mpg mpeg ogv 3gp'),
  audio: kind('note', 345, 'mp3 wav flac ogg m4a aac wma opus aiff mid midi'),
  archive: kind('zipper', 80, 'zip 7z rar tar gz bz2 xz zst tgz cab'),
  code: kind('code', 220, 'js mjs cjs jsx ts tsx vue svelte py rs go java kt c h cpp hpp cs php rb swift lua dart r sql ipynb'),
  data: kind('braces', 95, 'json jsonc json5 xml yaml yml toml'),
  web: kind('globe', 200, 'html htm css scss sass less url webloc'),
  config: kind('gear', 230, 'ini cfg conf env config reg properties lock dll sys'),
  program: kind('window', 180, 'exe msi appx msix app apk deb rpm scr cpl'),
  script: kind('terminal', 140, 'sh bash zsh ps1 psm1 bat cmd'),
  font: kind('letter', 60, 'ttf otf woff woff2'),
  disc: kind('disc', 270, 'iso img vhd vhdx dmg bin'),
  database: kind('database', 170, 'db sqlite sqlite3 mdb accdb dat'),
  book: kind('book', 35, 'epub mobi azw3 cbz cbr djvu'),
  secret: kind('lock', 70, 'pem crt cer pfx p12 pub kdbx gpg asc'),
  model: kind('cube', 190, 'obj stl fbx gltf glb blend 3mf step stp dwg dxf'),
  shortcut: kind('arrow', 210, 'lnk'),
  mail: kind('mail', 240, 'eml msg pst ics vcf'),
} satisfies Record<string, IconKind>;

export const FOLDER_KINDS = {
  folder: kind(null, null, ''),
  downloads: kind('download', 150, 'downloads download descargas'),
  documents: kind('text', 250, 'documents docs doc documentos'),
  pictures: kind('picture', 310, 'pictures photos images img icons screenshots imagenes fotos'),
  videos: kind('play', 290, 'videos video movies films'),
  music: kind('note', 345, 'music audio sounds songs musica'),
  desktop: kind('screen', 200, 'desktop escritorio'),
  code: kind('code', 220, 'src source code dev lib projects repos app apps components'),
  git: kind('branch', 35, '.git .github .gitlab'),
  config: kind('gear', 230, 'config .config settings .vscode .idea windows system32'),
  packages: kind('cube', 95, 'node_modules packages vendor target dist build release debug'),
  programs: kind('window', 180, 'program files|program files (x86)|programs|portableapps'),
  tests: kind('flask', 130, 'test tests __tests__ e2e spec'),
  games: kind('gamepad', 270, 'games game juegos steam'),
  cloud: kind('cloud', 230, 'onedrive dropbox nextcloud drive'),
  people: kind('person', 60, 'users public home family'),
  fonts: kind('letter', 60, 'fonts font'),
  archives: kind('zipper', 80, 'backup backups archive archives old'),
  secrets: kind('lock', 70, 'private .ssh secrets keys'),
  mail: kind('mail', 240, 'mail outlook thunderbird'),
  books: kind('book', 35, 'books ebooks libros comics'),
  data: kind('database', 170, 'data database databases db'),
} satisfies Record<string, IconKind>;

function createIndex(kinds: Record<string, IconKind>) {
  return new Map(Object.entries(kinds).flatMap(([name, { matches }]) => matches.map(match => [match, name] as const)));
}

const fileIndex = createIndex(FILE_KINDS);
const folderIndex = createIndex(FOLDER_KINDS);

export type IconTarget = {
  name: string;
  extension: string | null;
  isDirectory: boolean;
};

export type ResolvedIcon = {
  /** Names the icon, so that each is only created once. */
  id: string;
  isFolder: boolean;
  kind: IconKind;
};

export function resolveIconKind({ name, extension, isDirectory }: IconTarget): ResolvedIcon {
  const kinds: Record<string, IconKind> = isDirectory ? FOLDER_KINDS : FILE_KINDS;
  const id = isDirectory
    ? folderIndex.get(name.toLowerCase()) ?? 'folder'
    : fileIndex.get(extension?.toLowerCase() ?? '') ?? 'file';

  return {
    id,
    isFolder: isDirectory,
    kind: kinds[id],
  };
}
