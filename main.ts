// Twin Atlas — entrypoint (Node 22, standard library only).
//
// The game itself is the static site under game/: 144 procedurally painted
// spot-the-difference scenes across 24 worlds, played offline in a desktop
// browser with mouse or keyboard. This program hands it in: it copies game/
// and screenshots/ beside this file into the output directory (/output in
// the grader, $MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json with
// the vendored make.fun library, so the judge reads the same summary the
// local run produces. Serve the game locally with `node serve.ts`.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: at most 4 screenshots of 256 KiB, a bounded
// game tree, and a text budget for the dossier's source outline.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Twin Atlas: dossier written (${dossier.length} bytes) to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    // Name the refusal plainly: a local run is where the maker reads it,
    // because the grader keeps a run's output from the entrant.
    console.error(`Twin Atlas: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
