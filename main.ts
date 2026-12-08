// main.ts — hands "Last Light League" in: copies game/ and screenshots/
// from this repository into the output directory and writes dossier.json
// with buildDossier from the kit's vendor/makefun-game.ts. Standard
// library only; runs on Node 22+. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output; otherwise /output is used.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO = process.cwd();
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The gate caps for this bounty, from the kit's RULES.txt.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const src = join(REPO, name);
  const dst = join(OUT, name);
  if (!existsSync(src)) throw new Error(`main.ts: missing ${name}/ in ${REPO}`);
  cpSync(src, dst, { recursive: true });
}

function main(): void {
  mkdirSync(OUT, { recursive: true });
  // Start clean so a stale file from an earlier run can never leak in.
  for (const entry of readdirSync(OUT)) rmSync(join(OUT, entry), { recursive: true, force: true });
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(OUT, CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  const countFiles = (dir: string): number =>
    readdirSync(dir, { withFileTypes: true }).reduce(
      (n, e) => n + (e.isDirectory() ? countFiles(join(dir, e.name)) : 1), 0);
  const shots = readdirSync(join(OUT, 'screenshots')).length;
  console.log(`main.ts: wrote ${OUT} (game ${countFiles(join(OUT, 'game'))} files, ${shots} screenshots, dossier ${dossier.length} bytes)`);
}

main();
