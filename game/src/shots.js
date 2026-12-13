// Deterministic screenshot scenes (?shot=cover|map|reward|boss&seed=7).
// Each poses a genuine mid-run state through the same state the game itself
// uses — real hand, real intents, real map — so screenshots show the game
// exactly as a player meets it, only at its most legible moment.
import { RELICS } from './cards.js';

function foe(key, name, icon, hp, maxHp, extra = {}) {
  return { key, name, icon, hp, maxHp, block: 0, str: 0, weak: 0, vuln: 0,
           poison: 0, moveIdx: 0, elite: false, boss: false, uid: Math.random(), ...extra };
}
function richRun(api, seed) {
  const { G, startRun, gainRelic } = api;
  startRun(seed);
  G.hp = 54; G.maxHp = 86; G.gold = 187;
  G.deck.push(
    { id: 'immolate', up: true }, { id: 'emberheart', up: false },
    { id: 'twin', up: true }, { id: 'foresee', up: false },
    { id: 'sting', up: false }, { id: 'bulwark', up: true },
    { id: 'siphon', up: false }, { id: 'adrenal', up: false },
  );
  for (const id of ['lantern', 'anchor', 'fang', 'bell']) gainRelic(RELICS.find(r => r.id === id));
  G.potions = [{ id: 'fire', icon: '🔥', name: 'Fire Potion', text: 'Deal 18 damage to a foe.' },
               { id: 'block', icon: '🧊', name: 'Frost Potion', text: 'Gain 14 Block.' }];
  G.stats = { kills: 9, cardsPlayed: 64, goldEarned: 412, floors: 6 };
}
export function applyShot(api) {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return;
  const seed = Number(q.get('seed') || 7);
  const { G, startCombat, render } = api;
  richRun(api, seed);
  if (shot === 'map') {
    for (let f = 0; f < 12; f++) G.map[f][0].done = true;
    G.currentNode = G.map[11][0].id;
    G.screen = 'map'; render();
    return;
  }
  if (shot === 'reward') {
    G.currentNode = G.map[8][0].id; G.map[8][0].done = true;
    G.view = {
      gold: 46, elite: true,
      choices: [{ id: 'starfall', up: false }, { id: 'emberheart', up: false },
                { id: 'immolate', up: false }, { id: 'timeknot', up: false }],
      relic: RELICS.find(r => r.id === 'thorncrown'),
      potion: { id: 'energy', icon: '⚡', name: 'Spark Potion', text: 'Gain 2 Energy.' },
    };
    G.screen = 'reward'; render();
    return;
  }
  const node = shot === 'boss' ? G.map[G.map.length - 1][0] : G.map[5][0];
  G.currentNode = node.id; node.done = true;
  startCombat(node);
  const C = G.combat;
  if (shot === 'boss') {
    G.hp = 63;
    C.foes = [foe('keeper', 'The Reliquary Keeper', '👑', 142, 190, { boss: true, str: 2, vuln: 2, poison: 5, moveIdx: 3 })];
    C.hand = [{ id: 'starfall', up: false }, { id: 'bulwark', up: true }, { id: 'emberheart', up: false },
              { id: 'twin', up: true }, { id: 'kindle', up: false }];
    C.block = 12; C.str = 3; C.turn = 4;
  } else { // cover: a mid-run battle with two telegraphed foes
    C.foes = [
      foe('knight', 'Rust Knight', '♞', 38, 58, { vuln: 2, poison: 4, moveIdx: 0 }),
      foe('witch', 'Moth Witch', '🦋', 47, 51, { str: 1, moveIdx: 1 }),
    ];
    C.hand = [{ id: 'immolate', up: true }, { id: 'twin', up: true }, { id: 'foresee', up: false },
              { id: 'sting', up: false }, { id: 'guard', up: false }];
    C.block = 9; C.str = 2; C.turn = 3;
  }
  C.energy = 3; C.maxEnergy = 3;
  C.drawPile = G.deck.slice(0, 8).map(c => ({ ...c }));
  C.discard = G.deck.slice(8, 13).map(c => ({ ...c }));
  render();
}
