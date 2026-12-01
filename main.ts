// Hand-in program for ASHEN TIDE (best-survival-game-20261130-2200).
// Copies game/ and screenshots/ beside this file into the output
// directory and writes dossier.json there with the kit's dossier
// builder. Node standard library only; runs twice byte-identical.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};

mkdirSync(outDir, { recursive: true });
const gameSrc = join(here, 'game');
const shotsSrc = join(here, 'screenshots');
if (!existsSync(gameSrc)) {
  console.error('main.ts: no game/ beside this file');
  process.exit(1);
}
if (!existsSync(shotsSrc)) {
  console.error('main.ts: no screenshots/ beside this file');
  process.exit(1);
}
cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });

let dossier: Uint8Array;
try {
  dossier = buildDossier(outDir, caps);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused — ${err.message}` + (err.limit ? ` (cap: ${err.limit})` : ''));
  } else {
    console.error(`main.ts: dossier failed — ${(err as Error).message}`);
  }
  process.exit(1);
}
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`main.ts: wrote ${outDir}/dossier.json (${dossier.length} bytes)`);
