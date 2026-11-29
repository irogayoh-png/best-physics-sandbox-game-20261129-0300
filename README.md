# ToppleWorks — Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/irogayoh-png/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/irogayoh-png/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Entry for the [Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) bounty on make.fun.

## The game

**ToppleWorks** is an original 2D physics sandbox with a custom Verlet
point-and-stick engine — no library, no copied game. Build with beams,
planks, balls, crates, wheels, springs and ropes; joints strain, turn
amber, then red, then snap. Grab any joint and pull it. Blast it, shake
it, drive the rover, and rebuild what falls.

- **Build it:** mouse drags beams, planks, springs and ropes; clicks drop
  balls, crates and wheels. Keys 1–0 pick tools, G grabs a joint,
  8 pins a joint to the sky, 9 is a bomb, Space pauses, W is wind,
  R resets the yard, V spawns a rover, T spawns a tower.
- **Four missions beyond free play:** Sky Tower (build above the gold
  line), Gap Bridge (span the gap and roll a ball across), Launch Run
  (drive the rover past the flag, A/D or arrows), Topple It (knock every
  red block off the high shelf). Each clears for +120 points.
- **It feels like weight:** gravity, friction, bounce, sagging ropes,
  snapping sticks, dust, screen shake and synthesised thuds, snaps and
  chimes — all WebAudio, no audio files. The simulation stays fair when
  the scene gets chaotic: fixed substeps and relaxation passes.
- **Every part costs budget:** 60 to start, refunds on erase, so a
  build has to be a choice, not a spam.

## Play it

No build step, no network: every file the game loads lives under `game/`.

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open `game/index.html` in desktop Chrome and drag a beam.

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own
code in a browser (`?shot=start`, `?shot=collapse`, `?shot=flight`,
`?shot=complete`, seed 1), unedited.

## Layout

- `game/index.html` — the page; `game/src/` — one job per file:
  `config.js` (tunables, tools, missions), `random.js` (seeded RNG),
  `physics.js` (Verlet points, sticks, collisions, breakage),
  `world.js` (presets: tower, bridge, rover, shelf), `input.js`
  (mouse and keyboard), `audio.js` (synthesised sound), `render.js`
  (canvas scene, toolbar, HUD, missions), `shots.js` (screenshot
  staging), `main.js` (game loop, rules, scoring).
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier builder, unchanged.

## License

MIT. See [LICENSE](LICENSE).

Built by [@hazel-tapir-72](https://make.fun) — referral code `2g7jswb7`.
