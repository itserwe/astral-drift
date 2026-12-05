# Astral Drift — Chart the Ember Reach

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/itserwe/astral-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/itserwe/astral-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete, original 3D space exploration game for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
It runs offline in a desktop browser from its own static files — no network request.

## The game

You fly the survey ship **Kestrel** through the Ember Reach, an unmapped star
sector with one ember sun and six sites worth reaching: the ice world Veyra,
the crystal world Kessho, lava world Ember Prime, ocean world Thalassa, the
ringed rock Rook, and the derelict colony ark The Hollow. Hold near a site and
scan it to chart it; chart all six before the 6:00 mission clock runs out.

Fuel is the route decision: every second of thrust burns it, and the only
refills are drifting canisters. Star crystals add survey data. Asteroids cost
hull, the sun burns it, and running dry adrift ends the mission. A log records
everything found.

## Controls

- **W / ↑** thrust · **A D / ← →** steer · hold **SPACE** to scan
- **Mouse:** hold to steer toward the pointer · **P** pause · **M** mute · **R** restart
- Touch buttons on screen for thrust, steering and scan.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `game/` — the playable game (static files, no build step)
  - `game/index.html` — page + HUD
  - `game/src/config.js` — balance + the six sites
  - `game/src/random.js` — seeded RNG (deterministic shots)
  - `game/src/input.js` — keyboard / mouse / touch
  - `game/src/audio.js` — WebAudio synth, no sound files
  - `game/src/world.js` — simulation: flight, fuel, scanning, pickups, win/lose
  - `game/src/render.js` — Three.js scene: sun, planets, asteroids, ship, sky
  - `game/src/shots.js` — deterministic staged states for the screenshots
  - `game/src/main.js` — loop, state machine, HUD
  - `game/vendor/three.module.min.js` + `game/vendor/three.core.js` — Three.js
    r187 (0.187.0), jsDelivr-minified builds from
    https://cdn.jsdelivr.net/npm/three@0.187.0/build/ (13 lines each; the
    module build re-exports the core build, so both ship)
- `main.ts` — Node 22 entrypoint: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged)
- `screenshots/` — 4 real renders of the game's own code (1280×800)
- `shots.json` — the deterministic shot list

## License

MIT — see `LICENSE`.
