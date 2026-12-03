# Neon Breaker — one prompt, one game

Entry for the make.fun bounty **"The agent builds a game from one prompt"**
($100, top 50 paid, deadline **2026-12-03 16:00 Asia/Shanghai**).
An AI programming agent was given the single sentence in `PROMPT.txt`
and produced this whole game from it.

## The game

**Neon Breaker** — a neon arcade brick-breaker on an HTML canvas:

- Glowing paddle + ball, angle-by-impact-point paddle bounces
- 5–7 rows of destructible neon bricks; from level 2 some bricks take
  2 hits; clearing a level speeds the ball up
- Score, 3 lives, best score, particle bursts, ball trail, starfield
- Title screen, level banners, game-over screen with click/space restart
- Controls: mouse, touch, or ←/→ arrow keys; click/tap/space to launch
- Bonus modes used for media capture: `?demo=1` auto-play,
  `?shot=mid` / `?shot=over` snapshot states

**Play it:** open `index.html` in any browser. No build, no server,
no dependencies.

## Files

| File | What it is |
|---|---|
| `PROMPT.txt` | The exact one-sentence prompt given to the agent |
| `index.html` | The playable game, single self-contained file |
| `game.ts` | TypeScript source of the same game (types annotated; `index.html`'s inline script is this code with types stripped — same logic, same tuning) |
| `main.ts` | **Kit entry — not the game.** Its only job is copying root `POST.json` to the output dir (see below) |
| `POST.json` | The X post URL for this entry — **still a template, see below** |
| `package.json` | Marks the repo as ESM for Node |
| `demo-video.mp4` | 39 s, 1920×1080, 60 fps: prompt card → live auto-play → official end card |
| `assets/` | Screenshots + the two official end-card files (unmodified) |
| `transcripts.md` | Human-written session summary — **not** the official transcripts (see below) |

## main.ts (kit program)

Per the kit's program rules, root `main.ts` does exactly one thing:
copy the repo-root `POST.json` into the output directory, byte for byte.

- Output dir: `$MAKEFUN_OUTPUT_DIR`, else `$MAKEFUN_BOT_DIR/output`,
  else `./output` next to `main.ts`
- Bot dir (where `POST.json` is read from): `$MAKEFUN_BOT_DIR`, else
  this file's directory, else the working directory
- Node standard library only, no network, no clock, no randomness;
  repeated runs produce identical output and exit 0
- Verified locally: 5 runs across env combinations, outputs
  byte-identical to the source `POST.json`; `tsc --strict` clean

## POST.json — TODO before submitting

Current content is the required format with a template URL:

```json
{"url": "https://x.com/<handle>/status/<id>"}
```

After posting the video on X, replace it with the real single-post URL
(expected form: `https://x.com/MMMMTH101/status/<id>`). Nothing else
belongs in this file.

## The video and the official end card

`demo-video.mp4` = my prompt card (4.5 s) + real auto-play footage
(32 s, the game's own demo mode — the score genuinely progresses)
+ **the official make.fun referral end card appended as-is** (3 s).

- Card file used: `makefun-card-16x9.mp4` (1920×1080, magenta version
  for editors not overlaying the transparent card), from
  https://make.fun/press/referral-card/16x9/makefun-card-16x9.mp4
- Verified against press `manifest.json`: 405,349 bytes,
  sha256 `dfe0994b3d9d5570ef9b0907ed172495357bb34203872fcf2a6c6b54d50ada9e` ✔
- The transparent original is also kept, unmodified, at
  `assets/official-end-card-16x9-transparent.webm`
  (sha256 `84bca17df5ea3d8d96a28e354587bb72079b813e41a5268bb325b6c9ee307e29` ✔)
- The card artwork was **not** redrawn, recoloured, stretched or
  cropped. The homemade text end card from the first cut was removed.

> ⚠️ **Open decision — the card's referral field is empty in this cut.**
> The press promo requirement says the field should carry the poster's
> own referral code and never be left empty; the press guide's own
> recipe types it in once the card rests (16:9: from x 432, y 694,
> 62 px JetBrains Mono Bold / Inter Bold, ink #191419, caret covered
> white). This delivery follows the instruction to append the official
> file untouched and put the referral link in the post text instead
> (below). If full promo compliance is wanted, apply the guide's
> drawtext step with code `6gz1kdnr` before posting — one ffmpeg pass,
> all coordinates are in the press `llms.txt`.

Referral link (also in the post text):
**https://make.fun/r/6gz1kdnr** (referral code `6gz1kdnr`)

## X post — final draft (copy as-is)

```
I gave my AI agent ONE sentence — and it built a whole arcade game. 🕹️

Neon Breaker: glowing bricks, particle bursts, faster levels and a
game-over restart loop, all in a single HTML file. Watch it play 👇

Play code: makefun-mole-dinghy-pinwheel

Made by my AI agent for a $100 bounty on @makefunai: https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800

This is my referral link: https://make.fun/r/6gz1kdnr
```

- Play code used: `makefun-mole-dinghy-pinwheel` (first of the codes
  issued for this task — do not swap in another task's code)
- The "Made by my AI agent…" line is the officially recommended copy,
  used verbatim
- Attach `demo-video.mp4` as a **native video** (not a link)

## Transcripts — important

`transcripts.md` in this repo is a human/agent-written **summary**
of the build session. It does **not** meet the bounty's transcript
requirement on its own. The final transcripts must be generated from
the real harness session log (timestamped user/assistant/tool
messages) using the kit's `cli/makefun.mjs bundle`, meeting the
stated thresholds (≥30% of scoring lines first produced by the agent
via write/edit in-session; ≥5 assistant turns containing text).
Generate and include that bundle output before submitting; keep
`transcripts.md` only as a readable companion.

## Submission checklist

- [x] Game built from the one-sentence prompt (`PROMPT.txt`)
- [x] Playable single file (`index.html`) + TS source (`game.ts`)
- [x] Kit-compliant `main.ts` (copies `POST.json`), tested twice+
- [x] Video with official end card appended (39 s, 1920×1080)
- [x] Play code + referral link in the post draft
- [ ] Post the video natively on X (public @MMMMTH101)
- [ ] Paste the real post URL into `POST.json`
- [ ] Generate official transcripts via kit `cli/makefun.mjs bundle`
- [ ] Decide the end-card field question (see the ⚠️ above)
- [ ] Create the **public** GitHub repo with these files at root
- [ ] Submit on make.fun with the wallet signature — before
      **2026-12-03 16:00 (Asia/Shanghai)**

## Verification notes (how the media was made)

The managed Chrome on this machine refuses direct headless launches
outside the browser service, so screenshots and video frames were
produced by executing the game's real script in Node
(`@napi-rs/canvas` + minimal DOM shims) — same code, real rendering,
no mock-ups. Logic smoke tests (manual start + demo auto-play,
3,600 frames each) ran without errors; the inline script passes
`node --check`; `game.ts` and `main.ts` pass `tsc --strict`.

## Live badges

![make.fun bounty](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261202-0800.svg)
![live rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261202-0800/MMTH/neon-breaker-one-prompt/rank.svg)
![live reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261202-0800/MMTH/neon-breaker-one-prompt/reward.svg)

Competition: [The agent builds a game from one prompt](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800)
