// Deterministic screenshot scenes: ?shot=cover|map|reward|boss&seed=7
// Each one stages a real mid-run state through the same engine the game
// plays with — same rendering, same rules, just a chosen moment.
import { S, newRun, startBattle, makeEnemy, render } from './game.js';
import { RELICS, POTIONS } from './cards.js';

let uid = 9000;
const held = (id, up = false) => ({ uid: uid++, id, up });

function seasonedRun(seed) {
  newRun(Number(seed) || 7);
  S.hp = 58; S.maxHp = 85; S.gold = 187;
  S.deck.push(held('uppercut'), held('flamebarrier'), held('inflame'),
    held('twinfangs', true), held('shrug'), held('venomdart'), held('cleave'),
    held('battletrance'));
  S.relics = ['emberheart', 'lantern', 'venomring', 'thorncrown'];
  S.potions = ['heal', 'poison', null];
}

function stageBattle(enemySpecs, hand, opts = {}) {
  const node = S.map.floors[opts.floor ?? 6][0];
  node.done = true;
  S.nodeId = node.id;
  S.floor = (opts.floor ?? 6) + 1;
  startBattle({ ...node, type: opts.type ?? 'battle' });
  const B = S.battle;
  B.enemies = enemySpecs.map(({ id, hp, move = 0, block = 0, status = {} }) => {
    const e = makeEnemy(id, hp);
    e.hp = hp;
    e.moveIdx = move;
    e.intent = e.def.moves[move % e.def.moves.length];
    e.block = block;
    e.status = status;
    return e;
  });
  B.hand = hand;
  B.drawPile = Array.from({ length: opts.draw ?? 9 }, () => held('strike'));
  B.discard = Array.from({ length: opts.discard ?? 4 }, () => held('guard'));
  B.energy = opts.energy ?? 3;
  B.block = opts.block ?? 0;
  B.status = opts.status ?? {};
  B.turn = opts.turn ?? 3;
  document.querySelectorAll('.turn-banner').forEach((el) => el.remove());
  render();
}

export function setupShot(name, seed) {
  seasonedRun(seed);
  if (name === 'cover') {
    stageBattle(
      [{ id: 'knight', hp: 44, move: 0, status: { vuln: 2 } },
       { id: 'acolyte', hp: 31, move: 3, status: { poison: 4 } }],
      [held('uppercut'), held('flamebarrier'), held('twinfangs', true),
       held('inflame'), held('shrug')],
      { floor: 6, block: 9, status: { str: 2, thorns: 3 }, draw: 8, discard: 5 });
  } else if (name === 'map') {
    // Walk a real route up to the twelfth floor, leaving the Keeper
    // crowned at the top with the reachable roads lit gold.
    let node = S.map.floors[0][1];
    while (node.floor < 11) {
      node.done = true;
      const nextId = node.next[Math.min(1, node.next.length - 1)];
      node = S.map.byId[nextId];
    }
    node.done = true;
    S.nodeId = node.id;
    S.floor = 12;
    S.hp = 47;
    S.message = 'Floor 12 cleared. The Keeper waits above — choose your road.';
    S.screen = 'map';
    render();
  } else if (name === 'reward') {
    S.floor = 9;
    const relic = RELICS.find((r) => r.id === 'warbanner');
    S.relics.push('warbanner');
    S.potions = ['heal', 'poison', 'energy'];
    S.reward = {
      gold: 64, elite: true, relic,
      potion: POTIONS.find((p) => p.id === 'energy').id,
      choices: ['immolate', 'adrenaline', 'flurry', 'barricade'],
    };
    S.screen = 'reward';
    render();
  } else if (name === 'boss') {
    S.hp = 39; S.gold = 264;
    S.relics.push('warbanner', 'anchor');
    stageBattle(
      [{ id: 'keeper', hp: 142, move: 0, block: 12, status: { poison: 6, vuln: 1 } }],
      [held('execution', true), held('impervious'), held('bludgeon'),
       held('adrenaline'), held('reaper')],
      { floor: 14, type: 'boss', block: 14, status: { str: 3, dex: 1, regen: 2 },
        draw: 11, discard: 7, turn: 4 });
  } else {
    S.screen = 'title';
    render();
  }
}
