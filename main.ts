// main.ts — hands the Purr League entry in: copies game/ and screenshots/
// into the output directory and writes dossier.json with buildDossier.
// Node standard library only. Written by hand in the build session.
//
// The output directory itself is NEVER removed, renamed or chmodded:
// in the grader /output is a mount point the program may write into
// but may not remove. Only its CONTENTS are cleared, then repopulated.

import { buildDossier } from "./vendor/makefun-game.ts";
import {
  mkdirSync,
  readdirSync,
  rmSync,
  copyFileSync,
  writeFileSync,
  statSync,
  chmodSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function clearContents(dir: string): void {
  // Remove every entry INSIDE dir; dir itself stays exactly as it is.
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  chmodSync(dest, 0o755);
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dest, name);
    const st = statSync(from);
    if (st.isDirectory()) {
      copyTree(from, to);
    } else if (st.isFile()) {
      copyFileSync(from, to);
      chmodSync(to, 0o644);
    }
  }
}

mkdirSync(outDir, { recursive: true });
clearContents(outDir);

copyTree(join(root, "game"), join(outDir, "game"));
copyTree(join(root, "screenshots"), join(outDir, "screenshots"));

const dossier = buildDossier(outDir, CAPS);
writeFileSync(join(outDir, "dossier.json"), dossier);
chmodSync(join(outDir, "dossier.json"), 0o644);

console.log("dossier written: " + dossier.length + " bytes");
