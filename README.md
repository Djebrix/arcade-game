[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Djebrix/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Djebrix/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# LUMEN DRIFT

An original 2D canvas arcade game for the [make.fun bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Pilot a light-skiff through a drifting asteroid field: harvest lumen shards, shoot or dodge the rocks, chain pickups into a combo multiplier, and graze asteroids for a near-miss bonus. Waves escalate in speed and density; you have 3 hulls.

## How to play

- **WASD / arrow keys** — fly the skiff
- **Mouse aim + click/hold** (or **Space**) — shoot
- **Enter** — start · **P** — pause · **R** — instant restart · **M** — mute
- Collect **lumen shards** (+10 × combo, combo up to ×8, 3-second chain window)
- Shoot rocks (+25, big rocks split into two small ones) or graze them (+15 near-miss bonus)
- Clear the wave's rock quota to advance; each wave is faster and denser
- Lose a hull on every crash; game over at 0 hulls

## How to run

No build step, no network, no libraries — plain static files. Serve `game/` with any static server:

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve the folder directly, e.g. `python3 -m http.server` inside `game/`.

Sound is WebAudio oscillator beeps only; there are no audio files or external assets.

## Layout

- `game/index.html` — page shell and canvas
- `game/src/config.js` — tuning constants and palette
- `game/src/random.js` — seeded RNG for deterministic presets
- `game/src/input.js` — keyboard + mouse state
- `game/src/audio.js` — WebAudio sound effects
- `game/src/world.js` — game state, spawning, collisions, scoring, waves
- `game/src/render.js` — all canvas drawing: ship, rocks, shards, HUD, screens
- `game/src/shots.js` — deterministic screenshot presets (`?shot=title|play|wave|over&seed=N`)
- `game/src/main.js` — boot and main loop
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output dir and writes `dossier.json`
- `screenshots/` — real renders of the game in a browser
