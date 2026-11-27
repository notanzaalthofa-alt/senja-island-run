// Senja Island Run — entrypoint for the make.fun flight-game bounty.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier.
// Every path is resolved from this file's own location, never from the
// current working directory, so the grader can run it from anywhere.
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

await mkdir(outDir, { recursive: true });
await cp(gameDir, join(outDir, 'game'), { recursive: true });
await cp(shotsDir, join(outDir, 'screenshots'), { recursive: true });

const dossier = await buildDossier(repoRoot, { text_max_bytes: 163840 });
await writeFile(join(outDir, 'dossier.json'), dossier);

console.log(`Senja Island Run handed in: game/ + screenshots/ copied to ${outDir}`);
console.log(`dossier.json: ${dossier.length} bytes`);
