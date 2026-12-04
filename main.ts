// KEPLER-442b — a make.fun best-space-exploration-game entry (Node 22, standard
// library only). The game is this directory's game/ folder: plain static files a
// desktop browser loads offline (game/index.html and its ES modules, no library,
// no network request). This program copies game/ and screenshots/ beside it to
// /output and writes /output/dossier.json with the vendored make.fun library.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The grader reads /output as a different user under a restrictive umask, so
// every directory we create inside /output must be 0755 and every file 0644
// from the moment it exists — never rely on the process umask. /output itself
// is owned by the grader and is never chmodded here.
function chmodTree(root: string): void {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const p = join(root, entry.name);
    if (entry.isDirectory()) {
      chmodSync(p, 0o755);
      chmodTree(p);
    } else if (entry.isFile()) {
      chmodSync(p, 0o644);
    }
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
chmodSync(join(out, 'game'), 0o755);
chmodTree(join(out, 'game'));
mkdirSync(join(out, 'screenshots'), { recursive: true });
chmodSync(join(out, 'screenshots'), 0o755);
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  chmodTree(join(out, 'screenshots'));
}

// The scorer's own caps (the kit's gate): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse — more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files in all, or a path under game/ over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(out, caps));
  chmodSync(dossierPath, 0o644);
  const bytes = statSync(dossierPath).size;
  console.log(`dossier written to ${dossierPath} (${bytes} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

// Final sweep: every file/dir we own inside /output must be 0644/0755
// regardless of the umask this process ran under. /output itself is not
// touched — it belongs to the grader.
if (existsSync(join(out, 'game'))) {
  chmodSync(join(out, 'game'), 0o755);
  chmodTree(join(out, 'game'));
}
if (existsSync(join(out, 'screenshots'))) {
  chmodSync(join(out, 'screenshots'), 0o755);
  chmodTree(join(out, 'screenshots'));
}
if (existsSync(join(out, 'dossier.json'))) chmodSync(join(out, 'dossier.json'), 0o644);
