# roguelike-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zzzhai0829-wq/roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zzzhai0829-wq/roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall Reliquary.** A complete roguelike deckbuilder in one offline
browser game: climb a branching 15-floor map of battles, elites, campfires,
shops, mysteries and treasure to the Reliquary Keeper at the top. Every foe
telegraphs its intent — attack, guard, buff or hex — so each turn is a plan:
spend 3 Energy from a fanned hand of cards, stack Block, Poison, Weak and
Vulnerable, then draft one of three cards after every victory and shape a
deck of 38 original cards (every one upgradeable) around Strength multi-hits,
poison stalls or thorn walls. Twelve relics, five potions, gold, card
removal, seeded runs, permadeath, a scored ending, and every sound
synthesized live with WebAudio — no assets, no network, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand-in check (copies `game/` and `screenshots/` to `out/` and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it is built

- `game/index.html` + `game/style.css` — page frame, card table, map, panels
- `game/src/cards.js` — the 38-card pool, foes and their move cycles, relics, potions, events
- `game/src/map.js` — branching 15-floor map generation and reachability
- `game/src/game.js` — run state, combat engine, rewards, shop, rest, events, rendering, input
- `game/src/rng.js` — seeded mulberry32 randomness (a seed replays a run)
- `game/src/audio.js` — generated WebAudio card snaps, hits and chimes
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover|map|reward|boss`)
- `main.ts` — hands the game in with the kit's vendored `buildDossier`

---

<sub>Entered on [make.fun](https://make.fun/?ref=rp2gabr7&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
