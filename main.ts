// main.ts — entry for the make.fun bounty
// "The agent builds a game from one prompt" (program/v1 style).
//
// Its ONLY job: copy this repository's POST.json into the output
// directory, byte for byte. POST.json holds the single X post URL
// for this entry: {"url": "https://x.com/<handle>/status/<id>"}.
//
//   Run:         node main.ts            (Node >= 22, erasable TS only)
//   Bot dir:     $MAKEFUN_BOT_DIR, else the directory of this file,
//                else the current working directory — the first of
//                these that contains POST.json wins.
//   Output dir:  $MAKEFUN_OUTPUT_DIR, else $MAKEFUN_BOT_DIR/output,
//                else ./output next to this file.
//   Guarantees:  Node standard library only, no network, no clock,
//                no randomness — running it twice produces identical
//                output, and it exits 0.
//
// The game itself lives in index.html (playable) and game.ts
// (TypeScript source); they are payload files of the repo and are
// not executed by the kit.

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here: string = dirname(fileURLToPath(import.meta.url));

const botDirCandidates: string[] = [
  process.env.MAKEFUN_BOT_DIR ?? "",
  here,
  process.cwd(),
].filter((d: string) => d.length > 0);

let source: string = join(here, "POST.json");
for (const dir of botDirCandidates) {
  const candidate: string = join(dir, "POST.json");
  if (existsSync(candidate)) { source = candidate; break; }
}

const outputDir: string =
  process.env.MAKEFUN_OUTPUT_DIR ??
  (process.env.MAKEFUN_BOT_DIR ? join(process.env.MAKEFUN_BOT_DIR, "output") : join(here, "output"));

mkdirSync(outputDir, { recursive: true });
if (existsSync(source)) {
  copyFileSync(source, join(outputDir, "POST.json"));
}
