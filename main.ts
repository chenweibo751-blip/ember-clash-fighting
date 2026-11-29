// Ember Clash — the hand-in program (Node 22, standard library only).
//
// It gathers the game from beside this file — game/ (the static fighting game)
// and screenshots/ (its three renders) — copies both into the output folder
// and writes output/dossier.json, the summary the judge reads, built with the
// vendored make.fun library.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: the text budget shapes the dossier bytes, the rest
// refuse an entry the scorer would refuse — more than 4 screenshots or one
// over 256 KiB, more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countTree(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      const sub = countTree(p);
      files += sub.files;
      bytes += sub.bytes;
    } else if (st.isFile()) {
      files += 1;
      bytes += st.size;
    }
  }
  return { files, bytes };
}

// Every cap this directory would break, one line each — buildDossier stops at
// its first refusal, so a local run lists them all before you submit.
function refusals(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) return ['dossier: no game/ directory beside main.ts'];
  const tree = countTree(gameDir);
  if (tree.files > (caps.game_max_files ?? 993)) {
    found.push(`dossier cap: game has ${tree.files} files, over ${caps.game_max_files} allowed`);
  }
  if (tree.bytes > (caps.game_max_bytes ?? 50331648)) {
    found.push(`dossier cap: game is ${tree.bytes} bytes, over ${caps.game_max_bytes} allowed`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: no screenshots/ directory: an entry hands in 3 or 4 renders of its game');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    if (shots.length < 3 || shots.length > 4) {
      found.push(`dossier cap: screenshots holds ${shots.length} images, need 3 or 4`);
    }
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${size} bytes, over 262144 allowed`);
    }
  }
  return found;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`dossier written: ${join(outDir, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const lines = refusals(outDir);
  lines.push(`dossier: ${err.message}`);
  for (const line of lines) console.error(line);
  process.exitCode = 1;
}
