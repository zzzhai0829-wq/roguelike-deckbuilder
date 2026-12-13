# roguelike-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zzzhai0829-wq/roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zzzhai0829-wq/roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

## Emberfall Reliquary

An original dark-fantasy roguelike deckbuilder that runs entirely offline in
desktop Chrome. Climb a fifteen-floor branching reliquary: read each enemy's
intent banner before it strikes, spend three energy orbs a turn from a fanned
hand, and forge a deck from 39 upgradeable cards, 12 relics and 5 potions.
Elites guard relics, shrines and strange events bend the run, and at the top
waits the Reliquary Keeper with 190 health and a multi-hit executioner's
swing. Every run is seeded — the seed is shown on screen, so a climb can be
replayed or shared exactly. Victory and defeat both score the run, and your
best score is kept in the browser.

Controls: click a card, then click its target (skills and powers play at
once); keys 1–9 play cards, Space ends the turn, D views the deck, M mutes,
Esc cancels a selection.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

No build step, no network: `game/index.html` plus its ES modules, stylesheet
and synthesized WebAudio sound are the whole game. Hand-in (make.fun):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html`, `game/style.css` — page frame and the ember-lit table
- `game/src/cards.js` — card pool, enemies, relics, potions, events (data)
- `game/src/map.js` — fifteen-floor branching map generation
- `game/src/game.js` — run state, combat engine, screens, input
- `game/src/rng.js` — seeded random; `game/src/audio.js` — synthesized sound
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover&seed=7`)
- `main.ts` — copies `game/` + `screenshots/` out and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four renders of the game itself; `shots.json` lists them

Built for make.fun's "Make the best roguelike deckbuilder game" bounty.
New here? Enter through my referral: https://make.fun/r/rp2gabr7
