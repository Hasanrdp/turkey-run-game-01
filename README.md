[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Hasanrdp/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Hasanrdp/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# Gobble Run — Escape the Farm

A turkey escape game built for [make.fun's turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01).

You are the turkey, and Thanksgiving dinner is chasing you. The farmer is
right behind you with his carving knife, the ovens are already hot, and the
only way out is through the farmyard, the barnyard and the kitchen — 1500
metres to the forest. Jump the hay bales and fences, duck under the knives
he throws at your head, dash straight through the hay, grab the corn on the
way, and don't stumble: every stumble lets the farmer close in, and three
stumbles means dinner is served.

## How it plays

- **SPACE / ↑ / CLICK** — jump over hay bales, fences, pumpkins and ovens.
- **↓ / S** — duck under the carving knives the farmer throws.
- **SHIFT / →** — dash: a burst of speed that smashes straight through hay
  bales and pumpkins (ovens and fences still stop you cold).
- **P** — pause. **M** — mute. **R** is not needed: Space restarts after
  every run.
- Five hearts: each hit costs one and lets the farmer gain on you. Lose
  them all — or let him close the gap entirely — and you are caught.
  A rare heart pickup mends one life.
- Reach 1500 m and you escape into the forest. Corn is worth 10 points,
  golden corn 25; distance is worth a point a metre.

## The farm, the barnyard, the kitchen

The run crosses three stages that grow harder as you go: the farmyard at
walking pace with hay and fences, the barnyard at dusk with pumpkins and
faster throws, and the farmhouse kitchen itself, where the ovens are lit,
the pans hang overhead and the knives come thick and fast. The farmer
never stops: he runs behind you the whole way, winds up visibly before
every throw, and gains ground whenever you stumble.

## Art and sound

Everything is drawn by hand on one canvas — the turkey with its fanned
tail, the farmer in his straw hat, the barn on the horizon, drifting
leaves, the lit ovens and the checkered kitchen floor — in one autumn
palette. Every sound is synthesised with WebAudio (jump chirps, the
turkey's gobble, coin plucks, thuds, the escape fanfare); there are no
audio files and nothing loads over the network.

## Play it

No build step, no network. Serve `game/` with any static server and open
it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

The game is deterministic: `?seed=N` fixes the run, and
`?shot=start|play|kitchen|end&seed=N` stages a screenshot scene (see
`shots.json`).

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/index.html` — the page; `game/src/main.js` — boot and the game loop
- `game/src/world.js` — the run: physics, spawning, the farmer's chase
- `game/src/render.js` — all canvas art, the HUD and the menus
- `game/src/config.js` — tuning numbers and the palette
- `game/src/input.js` — keyboard and pointer input
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/random.js` — the seeded random stream
- `game/src/shots.js` — the staged screenshot scenes and their autopilot
- `main.ts` — the hand-in program; `serve.ts` — the local static server
- `shots.json` — the four screenshots and their staging queries
- `screenshots/` — real renders of the game's own code
