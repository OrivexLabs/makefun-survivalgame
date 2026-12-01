# makefun-survivalgame

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/OrivexLabs/makefun-survivalgame/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/OrivexLabs/makefun-survivalgame/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Vale** — a complete, original top-down survival game that plays offline in a desktop browser from its own static files. A lone survivor works a seeded vale: chop trees and mine rocks, pick berries, build a campfire and a shelter, eat to stay fed, and swing an axe at the wolves that hunt after dark. Day and night turn on a 120-second cycle; hunger drains, health follows, and dawn regrows what was stripped.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests: `game/` is plain HTML and ES modules.

## Play

- **WASD / arrows** — move
- **Click a tree, rock or bush (or press E)** — gather it
- **Space / click** — swing the axe (wolves drop meat)
- **F** — eat a berry or meat
- **Q** — build a campfire (8 wood, 4 stone): light, warmth and healing, wolves keep their distance
- **T** — build a shelter (12 wood, 6 fibre): rest here to mend faster
- **P / Esc** — pause · **R** — restart after a run ends

Survive as many days as you can. Screenshots are staged deterministically with `?shot=start|day|night|end&seed=7` (see `shots.json`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
