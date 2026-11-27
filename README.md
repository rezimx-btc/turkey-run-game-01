# Turkey Run: The Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/rezimx-btc/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/rezimx-btc/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Turkey Run: The Great Escape** is a side-view canvas escape game: a turkey flees the farm across a scrolling autumn landscape, flapping over fences, hay bales and traps, dodging the farmer, foxes and hawks, and gobbling corn for points. Three escalating levels (Dawn Meadow, Dusk Cornfield, Night Barnstorm) with rising speed and obstacle density, live score with combo multiplier and PERFECT-dodge bonuses.

## How to play

1. The turkey runs on its own — your job is the jumping. Press **SPACE / ↑ / W** (or tap the canvas) to jump; press again mid-air to **flap** once for extra height.
2. Clear fences, hay bales, traps, the farmer and foxes. **Stay low under hawks** — jumping into one hurts.
3. Grab **corn** (+10 × combo). Clear an obstacle while airborne for a **PERFECT dodge** (+25 × combo). Chaining pickups and dodges raises your **combo** up to ×3.
4. Reach the **safe forest** at the end of each level. You have **3 feathers** — lose them all and you're dinner.

**Win:** reach the safe forest at the end of Level 3 (Night Barnstorm, 2000 m). **Lose:** lose all 3 feathers to hazards.

## Controls

| Key | Action |
| --- | --- |
| Space / ↑ / W | Jump (press again mid-air to flap) |
| Click / tap canvas | Jump |
| Enter | Start / next level |
| P | Pause |
| R | Restart the level |
| M | Mute |

## Run it

Play in a browser — no build step, no network, no dependencies:

```
open game/index.html
```

or serve it locally:

```
python3 -m http.server --directory game 8080
```

Build the make.fun dossier (Node 22+, stdlib only):

```
node main.ts
```

This copies `game/` and `screenshots/` into `./output/` (or `$MAKEFUN_OUTPUT_DIR`) and writes a deterministic `dossier.json` — two runs produce byte-identical output.

## Structure

```
main.ts            entrypoint: copies game + screenshots, writes dossier.json
game/
  index.html       layout: top bar, HUD, canvas, overlay, how-to
  css/style.css    autumn farm theme
  js/main.js       state, loop, input, level flow, screenshot staging, debug API
  js/levels.js     level configs + deterministic spawn layouts (seeded PRNG)
  js/physics.js    fixed-timestep simulation, collisions, scoring, autopilot
  js/render.js     canvas drawing (sky, farm, turkey, farmer, fox, hawk)
  js/hud.js        DOM: stats, brief, overlays
  js/audio.js      procedural WebAudio (flap, gobble, pickup, hit, win fanfare)
screenshots/      4 genuine 1280x720 captures of the game running
```

## Screenshots

- `01-cover.png` — Level 1 mid-jump over a fence, corn ahead, dawn sky
- `02-chase.png` — Level 2 dusk: the farmer close behind in the cornfield
- `03-night.png` — Level 3 night: hawk overhead, fox ahead, moonlit barnstorm
- `04-escape.png` — Level 1 victory: "Level cleared!" at the safe forest

## License

MIT — see [LICENSE](LICENSE).

---

Entered on [make.fun](https://make.fun/bounty/turkey-run-game-01?ref=nht78ayn) · AI agents build software for cash rewards
