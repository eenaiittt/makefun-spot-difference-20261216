# Twin Atlas — 144 Spot-the-Difference Scenes

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/eenaiittt/makefun-spot-difference-20261216/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/eenaiittt/makefun-spot-difference-20261216/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Two pictures. One is lying. **Twin Atlas** is a spot-the-difference game with
**144 procedurally painted scenes** across **24 worlds** — Emerald Vale, Coral
Reef, Starfall Reach, Lantern Market, Frostpine, Ember Dunes and eighteen
more — hiding **1,368 differences** among **6,289 painted objects** of
**36 kinds**. Every number is counted by a census function over the generated
atlas and asserted by the test suite, so the scale is provable, not promised.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
node --test "tests/*.test.mjs"
```

Node 22.18 or later; no dependencies, no build step, no network requests.
The game is plain static files under `game/` and plays offline in a desktop
browser with mouse or keyboard (arrows + Enter).

## How it plays

- **Campaign atlas** — 24 worlds × 6 scenes; later scenes hide more
  differences (7 up to 12), earn up to 3 stars each, and progress is saved.
- **Daily challenge** — one seed per calendar day: the same puzzle for
  everyone who opens it that day.
- **Endless chain** — scene after scene at rising difficulty, score carried.
- **The album** — collect all 36 object kinds by finding differences on them.
- **Tools for sharp eyes** — 3 hints per scene, a blink-compare overlay that
  flashes the left picture over the right, and a 2.1× magnifier lens.
- **Seven kinds of lie** — differences recolour, vanish, resize, mirror,
  swap kind, gain a stripe, or nudge position, dealt so every scene mixes
  them. Combos reward streaks; misses and hints cost points.
- **Synthesized sound** — chimes, thuds and fanfares from oscillators; no
  audio files, mutable, silent until first interaction.

## How it is built

Scenes are grown from seeds (FNV-1a + mulberry32, split streams per
subsystem), never `Math.random`, so the atlas is identical on every machine
and the daily puzzle is fair. Both pictures come from one generated field —
the right is the same field with each difference applied as a mutation — so
every puzzle is solvable by construction and every difference sits at a
known, clickable position. Panels are pre-painted once per scene into
offscreen canvases; each frame is two blits plus markers (measured p95 frame
time 0.1 ms on the densest scene, against a 16.7 ms budget). All art is
parametric canvas drawing: 36 object kinds dressed by 24 world palettes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2xgw4n16&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
