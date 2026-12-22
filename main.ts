// THE NINTH BELL (Node 22, standard library only) — one room at the
// top of a harbour bell tower, three locks, and a bell that has to
// speak before dawn. Lock I is the wheel door and the wind-rose
// carved in the floor; Lock II is the wall safe whose code the
// signal bottles spell; Lock III is the harbour first — telescope
// aligned south-east on the dawn star, tide gate cranked to HIGH,
// signal lamp flashed long-short-long — then the bell gear, the
// chain pulled short-short-long, and three hammer strikes timed to
// the swinging
// bell — each true hit builds the resonance and pulls dawn up in
// stages — and a five-pull climb up the rescue rope. Every lock
// changes the room itself: the lamp catches, the safe breathes green
// light, the gear seats on the winch, and at the end the keeper
// climbs past the window into a dawn harbour, cat and all.
//
// The game is this directory's game/ folder: plain static files a
// desktop browser loads offline (game/index.html plus its ES modules,
// no library, no network request). This program hands it in: it
// copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library.
//
// Serve locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: at most 4 screenshots of 256 KiB each, a
// bounded game tree, and a dossier text budget the judge reads.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
