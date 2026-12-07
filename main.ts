// Kartografer Kepulauan Bintang — entri best-space-exploration-game-20261204-1200
// (Node 22, pustaka standar saja). Permainan adalah folder game/ di sebelah file ini:
// berkas statis biasa yang dimuat browser desktop secara offline (game/index.html dan
// modul ES-nya, tanpa pustaka dan tanpa permintaan jaringan). Program ini menyerahkan
// permainan: menyalin game/ dan screenshots/ ke /output dan menulis /output/dossier.json,
// ringkasan yang dibaca juri, dengan pustaka make.fun yang divendor.
//
// Sajikan lokal dengan `node game/serve.ts`, lalu buka http://localhost:8080.
// Di luar wadah grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Batas-batas scorer (reference/gate.json): hanya text_max_bytes yang membentuk byte;
// yang lain menolak entri yang akan ditolak scorer (lebih dari 4 screenshot atau satu
// di atas 256 KiB; lebih dari 993 berkas di game/ atau 48 MiB berkas game, semuanya,
// atau jalur di bawah game/ di atas 1000 byte).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${out} (caps: ${DOSSIER_MAX_IMAGES} screenshots max, ${DOSSIER_MAX_BYTES} bytes each, index.html max ${INDEX_HTML_MAX_BYTES} bytes, game path max ${GAME_PATH_MAX_BYTES} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
