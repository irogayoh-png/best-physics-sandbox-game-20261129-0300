// ToppleWorks — a physics sandbox game, a best-physics-sandbox-game entry.
// The game itself is plain static files under game/ (index.html plus ES
// modules, no library, no network request). This entrypoint is the only
// program the grader runs: it copies game/ and screenshots/ from beside
// this file into /output and writes /output/dossier.json using the kit's
// buildDossier from vendor/makefun-game.ts, exactly as the starter does.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// Screenshots are real renders of the game in a browser (?shot=start,
// ?shot=collapse, ?shot=flight, ?shot=complete, seed 1), unedited.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Caps mirror the scorer: at most 4 screenshots, each at most 256 KiB;
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
