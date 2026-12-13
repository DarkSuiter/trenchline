// TRENCHLINE hand-in.
//
// The playable part is a static, offline game living in the game/
// subfolder next to this file; nothing here fetches from a network.
// Alongside the game itself, the judges receive a dossier: a compact
// JSON summary of the sources and screenshots, assembled by the
// vendored builder so the entry can be reviewed without running it.
//
// Running this locally just needs an output folder, for example:
//   MAKEFUN_OUTPUT_DIR=/tmp/trenchline-out node main.ts
// Without that variable the hand-in lands in /output instead.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Where this entry lives on disk, regardless of the caller's cwd.
const entryFolder = dirname(fileURLToPath(import.meta.url));

// Where the finished hand-in should be assembled.
const handInFolder = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

// The ceilings this competition places on the dossier and game tree:
// a modest text budget, at most four screenshots of a quarter megabyte
// each, and generous but bounded room for the game files themselves.
const ceilings: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

function carryOver(subfolder: string, optional: boolean): void {
  const from = join(entryFolder, subfolder);
  const to = join(handInFolder, subfolder);
  if (optional && !existsSync(from)) {
    // Screenshots are welcome but not mandatory; leave an empty
    // folder behind so the layout stays predictable either way.
    mkdirSync(to, { recursive: true });
    return;
  }
  cpSync(from, to, { recursive: true });
}

try {
  mkdirSync(handInFolder, { recursive: true });
  carryOver('game', false);
  carryOver('screenshots', true);

  const dossierBytes = buildDossier(handInFolder, ceilings);
  const dossierPath = join(handInFolder, 'dossier.json');
  writeFileSync(dossierPath, dossierBytes);

  console.log(`TRENCHLINE hand-in ready; dossier written to ${dossierPath}`);
} catch (problem) {
  if (problem instanceof DossierError) {
    console.error(problem.message);
    process.exitCode = 1;
  } else {
    throw problem;
  }
}
