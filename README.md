# Last Light League

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/L200150013/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/L200150013/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A 5v5 twilight soccer match: **Harbor Sparks** (coral) vs **Moss Vale** (cobalt),
played on a floodlit harbor pitch as the last light fades.

## How to play

- **WASD / arrows** — move your player
- **Q** — switch player
- **Left click** — pass (hold = through ball)
- **Right click hold & release** — shoot
- **Shift** — sprint (drains stamina)

**LINK system:** 3 consecutive passes build a LINK — your next shot gets an
accuracy boost. Stamina matters: sprinting drains it, and tired players shoot
worse. 90-second clock, full-time whistle, press R to play again.

## What's inside

- `game/` — the static game (canvas 2D, no network): pitch, players, ball
  physics, AI teammates and opponents, LINK system, stamina, crowd that jumps
  when a goal goes in, WebAudio whistles and kicks.
- `screenshots/` — 4 gameplay shots (cover, shot, GOAL!, full time).
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` (deterministic, byte-identical across runs).

Built for the make.fun bounty "Make the best soccer game"
(best-soccer-game-20261207-1600).
