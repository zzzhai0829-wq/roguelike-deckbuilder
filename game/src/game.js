// Emberfall Reliquary — a complete roguelike deckbuilder in the browser.
// Climb a 15-floor branching map, fight telegraphed foes with a hand of cards
// and 3 Energy a turn, draft a new card after every battle, spend gold in
// shops, rest or upgrade at campfires, collect relics and potions, and face
// the Reliquary Keeper at the top. One run, permadeath, seeded randomness.
import { Rng } from './rng.js';
import { CARDS, FOES, RELICS, POTIONS, EVENTS, cardDef, cardText, starterDeck } from './cards.js';
import { NODE_KINDS, FLOORS, generateMap, nodeById, reachableIds } from './map.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const $ = sel => document.querySelector(sel);
const stage = $('#stage');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));

export const G = {
  screen: 'title', rng: new Rng(1), seed: 1,
  hp: 72, maxHp: 72, gold: 99, deck: [], relics: [], potions: [],
  map: [], currentNode: null, combat: null, view: null,
  stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, floors: 0 },
  quillUsed: false, removeCost: 75,
};
const hasRelic = id => G.relics.some(r => r.id === id);
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2400);
}

// ---------------------------------------------------------------- run setup
export function startRun(seed) {
  G.seed = seed >>> 0; G.rng = new Rng(G.seed);
  G.maxHp = 72; G.hp = 72; G.gold = 99;
  G.deck = starterDeck(); G.relics = []; G.potions = [{ ...POTIONS[0] }];
  G.map = generateMap(G.rng); G.currentNode = null; G.combat = null;
  G.stats = { kills: 0, cardsPlayed: 0, goldEarned: 0, floors: 0 };
  G.quillUsed = false; G.removeCost = 75;
  G.screen = 'map'; render();
}
function gainRelic(relic) {
  if (!relic || hasRelic(relic.id)) return;
  G.relics.push(relic);
  if (relic.id === 'heart') { G.maxHp += 14; G.hp = Math.min(G.maxHp, G.hp + 14); }
  toast(`Relic gained: ${relic.icon} ${relic.name}`);
}
function randomRelic() {
  const pool = RELICS.filter(r => !hasRelic(r.id));
  return pool.length ? G.rng.pick(pool) : null;
}
function draftChoices(n) {
  const pool = CARDS.filter(c => c.rarity !== 'starter');
  const out = [], seen = new Set();
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const rarity = G.rng.weighted([['common', 58], ['uncommon', 32], ['rare', 10]]);
    const c = G.rng.pick(pool.filter(x => x.rarity === rarity));
    if (seen.has(c.id)) continue;
    seen.add(c.id); out.push({ id: c.id, up: false });
  }
  return out;
}

// ------------------------------------------------------------------- combat
function makeFoe(key, floor) {
  const d = FOES[key];
  const scale = 1 + Math.max(0, floor - 4) * 0.035;
  const hp = Math.round(G.rng.int(d.hp[0], d.hp[1]) * (d.boss ? 1 : scale));
  return { key, name: d.name, icon: d.icon, hp, maxHp: hp, block: 0, str: 0,
           weak: 0, vuln: 0, poison: 0, moveIdx: 0, elite: !!d.elite, boss: !!d.boss, uid: Math.random() };
}
function encounterFor(node) {
  const f = node.floor;
  if (node.kind === 'boss') return ['keeper'];
  if (node.kind === 'elite') return [G.rng.pick(['sentinel', 'harpy'])];
  const early = [['ashimp'], ['cultist'], ['slime'], ['ashimp', 'ashimp'], ['wraith']];
  const mid = [['gargoyle'], ['knight'], ['witch'], ['ashimp', 'cultist'], ['slime', 'wraith'], ['gargoyle', 'ashimp']];
  const late = [['golem'], ['knight', 'witch'], ['gargoyle', 'gargoyle'], ['witch', 'wraith'], ['knight', 'ashimp', 'ashimp']];
  return G.rng.pick(f < 4 ? early : f < 10 ? mid : late);
}
export function startCombat(node) {
  const foes = encounterFor(node).map(k => makeFoe(k, node.floor));
  G.combat = {
    node, foes, turn: 0, energy: 3, maxEnergy: 3, busy: false, selected: -1, potionAim: -1,
    drawPile: G.rng.shuffle(G.deck.map(c => ({ ...c }))), hand: [], discard: [], exhaust: [],
    block: hasRelic('anchor') ? 10 : 0, str: hasRelic('bell') ? 1 : 0, dex: 0,
    weak: 0, vuln: 0, regen: 0, thorns: 0, retain: false, firstAttack: true,
  };
  G.screen = 'combat';
  beginPlayerTurn(true);
}
function drawCards(n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (!C.drawPile.length) {
      if (!C.discard.length) break;
      C.drawPile = G.rng.shuffle(C.discard); C.discard = [];
    }
    if (C.hand.length < 10) C.hand.push(C.drawPile.pop());
  }
}
function beginPlayerTurn(first = false) {
  const C = G.combat;
  C.turn++;
  if (!first && !C.retain) C.block = 0;
  C.energy = C.maxEnergy + (first && hasRelic('lantern') ? 1 : 0);
  C.thorns = hasRelic('thorncrown') ? 2 : 0;
  if (C.regen) healPlayer(C.regen);
  drawCards(5 + (first && hasRelic('glove') ? 1 : 0));
  C.selected = -1; C.busy = false;
  render();
  if (!first) banner(`TURN ${C.turn}`);
  sfx.draw();
}
function healPlayer(n) { G.hp = Math.min(G.maxHp, G.hp + n); }
function damageFoe(foe, raw, opts = {}) {
  const C = G.combat;
  let dmg = raw + (opts.fromCard ? C.str : 0);
  if (opts.fromCard && C.weak) dmg = Math.floor(dmg * 0.75);
  if (foe.vuln && !opts.trueDmg) dmg = Math.floor(dmg * 1.5);
  if (opts.fromCard && C.firstAttack && hasRelic('fang')) dmg += 6;
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked; dmg -= blocked;
  foe.hp -= dmg;
  floater(foe, dmg > 0 ? `-${dmg}` : 'Blocked', dmg > 0 ? 'dmg' : 'block');
  if (dmg > 0) { markHit(foe); sfx.hit(); }
  if (foe.hp <= 0 && !foe.counted) { foe.counted = true; G.stats.kills++; sfx.death(); }
  return dmg;
}
function damagePlayer(raw, attacker) {
  const C = G.combat;
  let dmg = raw;
  if (attacker && attacker.weak) dmg = Math.floor(dmg * 0.75);
  if (C.vuln) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(C.block, dmg);
  C.block -= blocked; dmg -= blocked;
  G.hp -= dmg;
  floater('hero', dmg > 0 ? `-${dmg}` : 'Blocked', dmg > 0 ? 'bad' : 'block');
  if (dmg > 0) { markHit('hero'); sfx.hurt(); }
  if (attacker && C.thorns && attacker.hp > 0) damageFoe(attacker, C.thorns, { trueDmg: true });
  if (G.hp <= 0 && hasRelic('quill') && !G.quillUsed) {
    G.quillUsed = true; G.hp = 12; toast('🪶 The Phoenix Quill burns — you survive at 12 HP!');
    sfx.heal();
  }
  return dmg;
}
const needsTarget = d => !d.aoe && (d.dmg || d.poison || d.vuln || d.weak);
async function playCard(handIdx, target) {
  const C = G.combat; if (!C || C.busy) return;
  const inst = C.hand[handIdx]; if (!inst) return;
  const d = cardDef(inst);
  if (d.cost > C.energy) { toast('Not enough Energy ⚡'); return; }
  const alive = C.foes.filter(f => f.hp > 0);
  if (needsTarget(d) && !target) {
    if (alive.length === 1) target = alive[0];
    else { C.selected = handIdx; render(); return; }
  }
  C.busy = true; C.selected = -1;
  C.energy -= d.cost;
  C.hand.splice(handIdx, 1);
  G.stats.cardsPlayed++;
  sfx.card();
  const targets = d.aoe ? alive : target ? [target] : [];
  if (d.dmg) {
    lunge('hero');
    for (const t of targets) {
      slash(t);
      for (let h = 0; h < (d.hits || 1); h++) { if (t.hp > 0) damageFoe(t, d.dmg, { fromCard: true }); await sleep(130); }
    }
    C.firstAttack = false;
  }
  for (const t of targets) {
    if (d.poison) { t.poison += d.poison; floater(t, `☠️ ${t.poison}`, 'heal'); }
    if (d.vuln) { t.vuln += d.vuln; floater(t, '💥 Vulnerable', 'bad'); }
    if (d.weak) { t.weak += d.weak; floater(t, '🌀 Weak', 'block'); }
  }
  if (d.block) { C.block += d.block + C.dex; floater('hero', `🛡️ +${d.block + C.dex}`, 'block'); sfx.block(); }
  if (d.str) { C.str += d.str; floater('hero', `💪 +${d.str} STR`, 'dmg'); sfx.power(); }
  if (d.dex) { C.dex += d.dex; floater('hero', `🧤 +${d.dex} DEX`, 'block'); }
  if (d.regen) { C.regen += d.regen; floater('hero', `🌱 Regen ${C.regen}`, 'heal'); }
  if (d.thorns) { C.thorns += d.thorns; floater('hero', `🌵 Thorns ${C.thorns}`, 'heal'); }
  if (d.retainBlock) { C.retain = true; floater('hero', '🏛️ Block retained', 'block'); sfx.power(); }
  if (d.energy) C.energy += d.energy;
  if (d.heal) { healPlayer(d.heal); floater('hero', `+${d.heal} HP`, 'heal'); sfx.heal(); }
  if (d.gold) { G.gold += d.gold; G.stats.goldEarned += d.gold; floater('hero', `+${d.gold} gold`, 'dmg'); sfx.coin(); }
  if (d.selfDmg) { G.hp -= d.selfDmg; floater('hero', `-${d.selfDmg}`, 'bad'); }
  if (d.draw) drawCards(d.draw);
  (d.exhaust || d.type === 'power' ? C.exhaust : C.discard).push(inst);
  render();
  await sleep(240);
  C.busy = false;
  checkCombatEnd();
  render();
}
async function endTurn() {
  const C = G.combat; if (!C || C.busy) return;
  C.busy = true; C.selected = -1;
  C.discard.push(...C.hand); C.hand = [];
  for (const f of C.foes) { if (f.weak) f.weak--; if (f.vuln) f.vuln--; }
  render(); banner('FOE TURN'); await sleep(620);
  for (const foe of C.foes) {
    if (foe.hp <= 0 || G.hp <= 0) continue;
    if (foe.poison > 0) {
      damageFoe(foe, foe.poison, { trueDmg: true });
      foe.poison--; render(); await sleep(420);
      if (foe.hp <= 0) continue;
    }
    foe.block = 0;
    const move = FOES[foe.key].moves[foe.moveIdx % FOES[foe.key].moves.length];
    foe.moveIdx++;
    const [kind, amount, hits] = move;
    if (kind === 'hit' || kind === 'drain') {
      lunge(foe);
      for (let h = 0; h < (hits || 1); h++) {
        slash('hero');
        const dealt = damagePlayer(amount + foe.str, foe);
        if (kind === 'drain' && dealt > 0) foe.hp = Math.min(foe.maxHp, foe.hp + dealt);
        render(); await sleep(360);
        if (G.hp <= 0) break;
      }
    } else if (kind === 'guard') { foe.block += amount; floater(foe, `🛡️ +${amount}`, 'block'); sfx.block(); render(); await sleep(420); }
    else if (kind === 'buff') { foe.str += amount; floater(foe, `💪 +${amount} STR`, 'bad'); sfx.power(); render(); await sleep(420); }
    else if (kind === 'hex') {
      C.weak += 1; C.vuln += 1; floater('hero', '🌀 Weak + Vulnerable', 'bad'); sfx.hurt(); render(); await sleep(460);
    }
    if (checkCombatEnd()) return;
  }
  if (C.weak) C.weak--; if (C.vuln) C.vuln--;
  if (checkCombatEnd()) return;
  beginPlayerTurn();
}
function checkCombatEnd() {
  const C = G.combat; if (!C) return true;
  if (G.hp <= 0) { G.screen = 'gameover'; sfx.lose(); render(); return true; }
  if (C.foes.every(f => f.hp <= 0)) {
    const node = C.node;
    if (hasRelic('vial')) healPlayer(3);
    if (node.kind === 'boss') { G.screen = 'victory'; sfx.win(); render(); return true; }
    let gold = node.kind === 'elite' ? G.rng.int(38, 55) : G.rng.int(14, 28);
    if (hasRelic('coin')) gold = Math.round(gold * 1.25);
    G.view = {
      gold, choices: draftChoices(hasRelic('lens') ? 4 : 3),
      relic: node.kind === 'elite' ? randomRelic() : null,
      potion: G.rng.chance(0.4) && G.potions.length < 3 ? { ...G.rng.pick(POTIONS) } : null,
      elite: node.kind === 'elite',
    };
    G.screen = 'reward'; sfx.coin(); render(); return true;
  }
  return false;
}
function intentOf(foe) {
  const [kind, amount, hits] = FOES[foe.key].moves[foe.moveIdx % FOES[foe.key].moves.length];
  if (kind === 'hit') {
    let d = amount + foe.str; if (foe.weak) d = Math.floor(d * 0.75);
    return { cls: '', text: `⚔️ ${d}${hits > 1 ? ` × ${hits}` : ''}`, title: `Will attack for ${d}${hits > 1 ? `, ${hits} times` : ''}` };
  }
  if (kind === 'drain') return { cls: '', text: `🩸 ${amount + foe.str}`, title: 'Will drain your HP to heal itself' };
  if (kind === 'guard') return { cls: 'calm', text: `🛡️ ${amount}`, title: `Will gain ${amount} Block` };
  if (kind === 'buff') return { cls: 'buff', text: `⬆️ STR +${amount}`, title: 'Will grow stronger' };
  return { cls: 'buff', text: '🌀 Hex', title: 'Will make you Weak and Vulnerable' };
}
async function usePotion(idx, target) {
  const C = G.combat; const p = G.potions[idx]; if (!p || !C || C.busy) return;
  if (p.id === 'fire' && !target) {
    const alive = C.foes.filter(f => f.hp > 0);
    if (alive.length === 1) target = alive[0];
    else { C.potionAim = idx; C.selected = -1; render(); toast('Choose a foe for the Fire Potion 🔥'); return; }
  }
  G.potions.splice(idx, 1); C.potionAim = -1;
  if (p.id === 'fire') { slash(target); damageFoe(target, 18, { trueDmg: true }); }
  if (p.id === 'block') { C.block += 14; floater('hero', '🛡️ +14', 'block'); sfx.block(); }
  if (p.id === 'energy') C.energy += 2;
  if (p.id === 'heal') { healPlayer(16); floater('hero', '+16 HP', 'heal'); sfx.heal(); }
  if (p.id === 'draw') drawCards(3);
  render(); await sleep(260); checkCombatEnd(); render();
}

// ---------------------------------------------------------------- map rooms
function enterNode(node) {
  G.currentNode = node.id; node.done = true;
  G.stats.floors = Math.max(G.stats.floors, node.floor + 1);
  sfx.click();
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') startCombat(node);
  else if (node.kind === 'shop') {
    G.view = {
      cards: draftChoices(5).map(inst => ({ inst, price: priceOf(inst), sold: false })),
      relic: randomRelic(), relicPrice: 150,
      potions: [0, 1].map(() => ({ p: { ...G.rng.pick(POTIONS) }, price: 48, sold: false })),
    };
    G.screen = 'shop'; render();
  } else if (node.kind === 'rest') { G.screen = 'rest'; render(); }
  else if (node.kind === 'treasure') { G.view = { relic: randomRelic(), gold: G.rng.int(30, 60) }; G.screen = 'treasure'; render(); }
  else { G.view = { event: G.rng.pick(EVENTS) }; G.screen = 'event'; render(); }
}
const priceOf = inst => ({ common: 48, uncommon: 76, rare: 128 }[cardDef(inst).rarity] || 60) + G.rng.int(-6, 8);
function backToMap() { G.screen = 'map'; G.combat = null; render(); }
function applyEvent(choice) {
  const a = choice.apply;
  if (a === 'heal18') healPlayer(18);
  if (a === 'wish') { if (G.gold >= 30) { G.gold -= 30; gainRelic(randomRelic()); } else toast('Not enough gold'); }
  if (a === 'upgradeRandom') {
    const pool = G.deck.filter(c => !c.up);
    if (pool.length) { const c = G.rng.pick(pool); c.up = true; toast(`Upgraded ${cardDef(c).name}+`); }
  }
  if (a === 'removeRandom' && G.deck.length > 5) {
    const i = G.rng.int(0, G.deck.length - 1);
    toast(`Removed ${cardDef(G.deck[i]).name}`); G.deck.splice(i, 1);
  }
  if (a === 'gamble') {
    if (G.rng.chance(0.5)) { G.gold += 90; G.stats.goldEarned += 90; toast('🎲 The dice love you: +90 gold'); sfx.coin(); }
    else { G.hp -= 12; toast('🎲 Snake eyes: −12 HP'); sfx.hurt(); }
  }
  if (a === 'feast') { G.maxHp += 6; G.hp = Math.max(1, G.hp - 6); }
  if (a === 'fruit') { G.gold += 25; if (G.potions.length < 3) G.potions.push({ ...G.rng.pick(POTIONS) }); }
  if (G.hp <= 0) { G.screen = 'gameover'; render(); return; }
  backToMap();
}
function score() {
  return G.stats.floors * 100 + G.stats.kills * 45 + G.deck.length * 12 +
    G.relics.length * 80 + Math.max(0, G.hp) * 3 + G.gold;
}

// ------------------------------------------------------------------ effects
function fighterEl(who) {
  return who === 'hero' ? stage.querySelector('[data-hero]') : stage.querySelector(`[data-foe="${who.uid}"]`);
}
// Damage numbers must survive the re-render that follows every action, so
// they are remembered briefly and re-attached by renderCombat.
const pendingFloaters = [];
function floater(who, text, cls) {
  pendingFloaters.push({ key: who === 'hero' ? 'hero' : who.uid, text, cls, at: Date.now() });
  spawnFloater(who, text, cls);
}
function spawnFloater(who, text, cls) {
  const el = fighterEl(who); if (!el) return;
  const f = document.createElement('div');
  f.className = `floater ${cls}`; f.textContent = text;
  f.style.left = `${42 + Math.random() * 16}%`;
  el.appendChild(f); setTimeout(() => f.remove(), 1100);
}
function restoreFloaters() {
  const now = Date.now();
  for (let i = pendingFloaters.length - 1; i >= 0; i--) {
    if (now - pendingFloaters[i].at > 950) pendingFloaters.splice(i, 1);
  }
  for (const p of pendingFloaters) {
    spawnFloater(p.key === 'hero' ? 'hero' : { uid: p.key }, p.text, p.cls);
  }
}
function markHit(who) { const el = fighterEl(who); if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } }
function lunge(who) { const el = fighterEl(who); if (el) { el.classList.remove('lunge'); void el.offsetWidth; el.classList.add('lunge'); } }
function slash(who) {
  const el = fighterEl(who); if (!el) return;
  const s = document.createElement('div'); s.className = 'slash';
  el.appendChild(s); setTimeout(() => s.remove(), 340);
}
function banner(text) {
  const b = document.createElement('div'); b.className = 'turn-banner'; b.textContent = text;
  stage.appendChild(b); setTimeout(() => b.remove(), 1200);
}

// ------------------------------------------------------------------ renders
function cardHtml(inst, extra = '') {
  const d = cardDef(inst);
  return `<div class="card ${d.type} ${d.rarity} ${inst.up ? 'upgraded' : ''} ${extra}" data-card>
    <div class="cost">${d.cost}</div>
    <div class="cname">${esc(d.name)}${inst.up ? '+' : ''}</div>
    <div class="art">${d.icon}</div>
    <div class="ctype">${d.type}</div>
    <div class="ctext">${cardText(d)}</div>
    <div class="rarity">${d.rarity}</div></div>`;
}
function statusChips(o, isHero) {
  const chips = [];
  if (o.str) chips.push(`💪 STR ${o.str}`);
  if (isHero && o.dex) chips.push(`🧤 DEX ${o.dex}`);
  if (o.weak) chips.push(`🌀 Weak ${o.weak}`);
  if (o.vuln) chips.push(`💥 Vuln ${o.vuln}`);
  if (!isHero && o.poison) chips.push(`☠️ Poison ${o.poison}`);
  if (isHero && o.regen) chips.push(`🌱 Regen ${o.regen}`);
  if (isHero && o.thorns) chips.push(`🌵 Thorns ${o.thorns}`);
  if (isHero && o.retain) chips.push('🏛️ Retain');
  return chips.map(c => `<span class="chip">${c}</span>`).join('');
}
function relicRow(clickablePotions) {
  const relics = G.relics.map(r => `<div class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</div>`).join('');
  const pots = G.potions.map((p, i) =>
    `<div class="relic ${clickablePotions ? 'potion' : ''}" data-potion="${i}" title="${esc(p.name)} — ${esc(p.text)}${clickablePotions ? ' (click to use)' : ''}">${p.icon}</div>`).join('');
  return `<div class="relic-row">${relics}${pots}</div>`;
}
function renderTop() {
  const floor = G.currentNode ? nodeById(G.map, G.currentNode).floor + 1 : 0;
  $('#run-stats').innerHTML = G.screen === 'title' ? '' :
    `<span class="stat-hp">❤️ <b>${Math.max(0, G.hp)}/${G.maxHp}</b></span>
     <span class="stat-gold">🪙 <b>${G.gold}</b> gold</span>
     <span class="stat-floor">🗺 Floor <b>${floor}/${FLOORS}</b></span>
     <span>Seed <b>${G.seed}</b></span>`;
  $('#deck-count').textContent = G.deck.length;
}
function render() {
  renderTop();
  ({ title: renderTitle, map: renderMap, combat: renderCombat, reward: renderReward,
     shop: renderShop, rest: renderRest, event: renderEvent, treasure: renderTreasure,
     gameover: () => renderEnd(false), victory: () => renderEnd(true) }[G.screen] || renderTitle)();
}
function renderTitle() {
  const best = Number(localStorage.getItem('emberfall-best') || 0);
  stage.innerHTML = `<div class="screen">
    <div style="font-size:74px">🏺</div>
    <h1 class="title">EMBERFALL<br>RELIQUARY</h1>
    <p class="subtitle">A roguelike deckbuilder. Climb 15 floors of a burning reliquary,
      draft your deck card by card, read every foe's intent — and take the Keeper's crown,
      or feed the embers.</p>
    <div class="legend"><span>⚔️ Battle</span><span>💀 Elite</span><span>🔥 Rest</span>
      <span>🛒 Shop</span><span>❓ Mystery</span><span>💎 Treasure</span><span>👑 Boss</span></div>
    <button class="big-btn" id="start-run">▶ &nbsp;BEGIN THE CLIMB</button>
    <p class="hint">Click a card to play it · <kbd>1</kbd>–<kbd>9</kbd> play by number ·
      <kbd>Space</kbd> end turn · <kbd>D</kbd> deck · <kbd>M</kbd> mute
      ${best ? `· Best score <b>${best}</b>` : ''}</p></div>`;
  $('#start-run').onclick = () => { sfx.power(); startRun((Math.random() * 1e9) | 0); };
}
function renderMap() {
  const reach = reachableIds(G.map, G.currentNode);
  const rowH = 96, H = FLOORS * rowH + 70, W = 860;
  const pos = n => ({ x: n.x * W, y: H - 60 - n.floor * rowH });
  let lines = '';
  for (const row of G.map) for (const n of row) for (const id of n.next) {
    const a = pos(n), b = pos(nodeById(G.map, id));
    const hot = reach.includes(id) && (G.currentNode === n.id || !G.currentNode);
    lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${hot ? '#e8b64c' : '#5a4a7a'}"
      stroke-width="${hot ? 3.5 : 2}" stroke-dasharray="7 6" opacity="${hot ? 0.95 : 0.5}"/>`;
  }
  const nodes = G.map.flat().map(n => {
    const p = pos(n), k = NODE_KINDS[n.kind];
    const cls = n.id === G.currentNode ? 'current' : reach.includes(n.id) ? 'reachable' : n.done ? 'done' : 'locked';
    return `<button class="node ${n.kind} ${cls}" style="left:${p.x}px;top:${p.y}px" data-node="${n.id}"
      ${cls === 'reachable' ? '' : 'disabled'} title="${k.label} — floor ${n.floor + 1}">${k.icon}<small>${k.label}</small></button>`;
  }).join('');
  stage.innerHTML = `<div class="map-wrap">
    <div class="map-title">🗺 THE CLIMB — CHOOSE YOUR ROAD</div>
    <div class="map-sub">Glowing rooms are within reach. Every road ends at the Keeper on floor ${FLOORS}.</div>
    <div style="display:flex;justify-content:center;padding:6px 0">${relicRow(false)}</div>
    <div class="map-board" style="height:${H}px"><svg viewBox="0 0 ${W} ${H}">${lines}</svg>${nodes}</div></div>`;
  stage.querySelectorAll('[data-node]').forEach(el =>
    el.onclick = () => enterNode(nodeById(G.map, el.dataset.node)));
  const cur = stage.querySelector('.node.current, .node.reachable');
  if (cur) cur.scrollIntoView({ block: 'center' });
}
function renderCombat() {
  const C = G.combat; if (!C) return;
  const aiming = C.selected >= 0 || C.potionAim >= 0;
  const foes = C.foes.map(f => {
    const intent = f.hp > 0 ? intentOf(f) : null;
    return `<div class="fighter ${f.boss ? 'boss' : ''} ${f.hp <= 0 ? 'dead' : ''} ${aiming && f.hp > 0 ? 'targetable' : ''}"
        data-foe="${f.uid}">
      ${intent ? `<div class="intent ${intent.cls}" title="${intent.title}">${intent.text}</div>` : '<div style="height:36px"></div>'}
      <div class="sprite">${f.icon}</div>
      ${f.block ? `<div class="block-badge">🛡️ ${f.block}</div>` : ''}
      <div class="fname">${esc(f.name)}${f.elite ? ' 💀' : ''}</div>
      <div class="hpbar"><i style="width:${Math.max(0, f.hp / f.maxHp * 100)}%"></i><span>${Math.max(0, f.hp)} / ${f.maxHp}</span></div>
      <div class="statuses">${statusChips(f, false)}</div></div>`;
  }).join('');
  const hand = C.hand.map((inst, i) => {
    const d = cardDef(inst);
    const n = C.hand.length, mid = (n - 1) / 2;
    const rot = (i - mid) * 4.2, lift = Math.abs(i - mid) * 7;
    const cls = `${d.cost <= C.energy && !C.busy ? 'playable' : 'unplayable'} ${C.selected === i ? 'selected' : ''}`;
    return `<div data-hand="${i}" style="transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}">${cardHtml(inst, cls)}</div>`;
  }).join('');
  stage.innerHTML = `<div class="combat">
    <div class="arena"><div class="arena-floor"></div>
      <div class="hero-side"><div class="fighter" data-hero>
        <div style="height:36px">${relicRow(true)}</div>
        <div class="sprite">🧙</div>
        ${C.block ? `<div class="block-badge">🛡️ ${C.block}</div>` : ''}
        <div class="fname">The Ember Pilgrim</div>
        <div class="hpbar"><i style="width:${Math.max(0, G.hp / G.maxHp * 100)}%"></i><span>${Math.max(0, G.hp)} / ${G.maxHp}</span></div>
        <div class="statuses">${statusChips(C, true)}</div></div></div>
      <div class="foe-side">${foes}</div>
    </div>
    <div class="combat-bar">
      <div class="pile"><div class="pile-icon">🂠</div>Draw<br><b>${C.drawPile.length}</b></div>
      <div class="energy-orb"><div><b>${C.energy}</b><small> / ${C.maxEnergy} ⚡<br>ENERGY</small></div></div>
      <div class="hand">${hand || '<p class="hint" style="align-self:center">No cards in hand — end your turn.</p>'}</div>
      <div class="pile"><div class="pile-icon">🗑️</div>Discard<br><b>${C.discard.length}</b></div>
      <button class="end-turn" id="end-turn" ${C.busy ? 'disabled' : ''}>END TURN ▸<br><small>Turn ${C.turn}</small></button>
    </div></div>`;
  stage.querySelectorAll('[data-hand]').forEach(el =>
    el.onclick = () => playCard(Number(el.dataset.hand), null));
  stage.querySelectorAll('[data-foe]').forEach(el => el.onclick = () => {
    const foe = C.foes.find(f => String(f.uid) === el.dataset.foe);
    if (!foe || foe.hp <= 0) return;
    if (C.potionAim >= 0) usePotion(C.potionAim, foe);
    else if (C.selected >= 0) playCard(C.selected, foe);
  });
  stage.querySelectorAll('[data-potion]').forEach(el =>
    el.onclick = () => usePotion(Number(el.dataset.potion), null));
  $('#end-turn').onclick = endTurn;
  restoreFloaters();
}
function renderReward() {
  const v = G.view;
  stage.innerHTML = `<div class="screen">
    <div class="panel" style="max-width:980px">
      <h2>${v.elite ? '💀 ELITE SLAIN!' : '⚔️ VICTORY!'}</h2>
      <p>The embers settle. Spoils: <b style="color:var(--gold)">🪙 ${v.gold} gold</b>
      ${v.relic ? `· Relic <b>${v.relic.icon} ${esc(v.relic.name)}</b> — ${esc(v.relic.text)}` : ''}
      ${v.potion ? `· Potion <b>${v.potion.icon} ${esc(v.potion.name)}</b>` : ''}</p>
      <p style="margin-top:8px">Draft <b>one card</b> into your deck (${G.deck.length} cards), or skip to keep it lean:</p>
    </div>
    <div class="card-row">${v.choices.map((c, i) => `<div data-draft="${i}">${cardHtml(c)}</div>`).join('')}</div>
    <button class="ghost-btn" id="skip-draft" style="font-size:17px;padding:10px 30px">Skip — take only the gold</button>
  </div>`;
  const collect = inst => {
    G.gold += v.gold; G.stats.goldEarned += v.gold;
    if (v.relic) gainRelic(v.relic);
    if (v.potion && G.potions.length < 3) G.potions.push(v.potion);
    if (inst) { G.deck.push(inst); toast(`Added ${cardDef(inst).name} to your deck`); }
    sfx.coin(); backToMap();
  };
  stage.querySelectorAll('[data-draft]').forEach(el => el.onclick = () => collect(v.choices[Number(el.dataset.draft)]));
  $('#skip-draft').onclick = () => collect(null);
}
function renderShop() {
  const v = G.view;
  stage.innerHTML = `<div class="screen" style="justify-content:flex-start;overflow-y:auto">
    <div class="panel"><h2>🛒 THE ASH PEDDLER</h2>
      <p>“Cards, relics, potions — all looted fair and square.” &nbsp; You carry <b style="color:var(--gold)">🪙 ${G.gold}</b></p></div>
    <div class="shop-grid">
      ${v.cards.map((s, i) => `<div class="shop-item">${s.sold ? '<div class="card" style="opacity:.3;display:grid;place-items:center;font-size:34px">SOLD</div>' : cardHtml(s.inst)}
        <div class="price">🪙 ${s.price}<button class="small-btn" data-buy-card="${i}" ${s.sold || G.gold < s.price ? 'disabled' : ''}>Buy</button></div></div>`).join('')}
    </div>
    <div class="choice-row">
      ${v.relic ? `<div class="panel choice"><div class="big-icon">${v.relic.icon}</div><h3>${esc(v.relic.name)}</h3>
        <p>${esc(v.relic.text)}</p><div class="price">🪙 ${v.relicPrice}
        <button class="small-btn" id="buy-relic" ${G.gold < v.relicPrice ? 'disabled' : ''}>Buy relic</button></div></div>` : ''}
      ${v.potions.map((s, i) => `<div class="panel choice"><div class="big-icon">${s.p.icon}</div><h3>${esc(s.p.name)}</h3>
        <p>${esc(s.p.text)}</p><div class="price">🪙 ${s.price}
        <button class="small-btn" data-buy-potion="${i}" ${s.sold || G.gold < s.price || G.potions.length >= 3 ? 'disabled' : ''}>Buy</button></div></div>`).join('')}
      <div class="panel choice"><div class="big-icon">✂️</div><h3>Card Removal</h3>
        <p>The peddler burns one card from your deck forever. A lean deck draws its best cards.</p>
        <div class="price">🪙 ${G.removeCost}<button class="small-btn" id="buy-remove" ${G.gold < G.removeCost ? 'disabled' : ''}>Remove…</button></div></div>
    </div>
    <button class="big-btn" id="leave-shop">Leave shop ▸</button></div>`;
  stage.querySelectorAll('[data-buy-card]').forEach(el => el.onclick = () => {
    const s = v.cards[Number(el.dataset.buyCard)];
    G.gold -= s.price; s.sold = true; G.deck.push(s.inst); sfx.coin(); render();
  });
  stage.querySelectorAll('[data-buy-potion]').forEach(el => el.onclick = () => {
    const s = v.potions[Number(el.dataset.buyPotion)];
    G.gold -= s.price; s.sold = true; G.potions.push(s.p); sfx.coin(); render();
  });
  const br = $('#buy-relic');
  if (br) br.onclick = () => { G.gold -= v.relicPrice; gainRelic(v.relic); v.relic = null; sfx.coin(); render(); };
  $('#buy-remove').onclick = () => openDeckPicker('Choose a card to remove forever', inst => {
    G.deck.splice(G.deck.indexOf(inst), 1); G.gold -= G.removeCost; G.removeCost += 25;
    closeModal(); toast(`Removed ${cardDef(inst).name}`); render();
  });
  $('#leave-shop').onclick = backToMap;
}
function renderRest() {
  const healAmt = Math.round(G.maxHp * 0.3);
  stage.innerHTML = `<div class="screen">
    <div style="font-size:70px">🔥</div>
    <div class="panel"><h2>A QUIET CAMPFIRE</h2>
      <p>Embers, a kettle, and a moment where nothing is trying to kill you. HP ${G.hp}/${G.maxHp}.</p></div>
    <div class="choice-row">
      <div class="panel choice" id="rest-heal"><div class="big-icon">🍲</div><h3>Rest</h3>
        <p>Heal <b>${healAmt} HP</b> (30% of max)${hasRelic('boots') ? ' and gain 40 gold' : ''}.</p></div>
      <div class="panel choice" id="rest-upgrade"><div class="big-icon">🔨</div><h3>Smith</h3>
        <p>Upgrade one card in your deck — bigger numbers, forever.</p></div>
    </div></div>`;
  $('#rest-heal').onclick = () => {
    healPlayer(healAmt); if (hasRelic('boots')) G.gold += 40;
    sfx.heal(); toast(`Healed ${healAmt} HP`); backToMap();
  };
  $('#rest-upgrade').onclick = () => openDeckPicker('Choose a card to upgrade', inst => {
    inst.up = true; closeModal(); sfx.power(); toast(`Upgraded ${cardDef(inst).name}+`); backToMap();
  }, c => !c.up);
}
function renderEvent() {
  const ev = G.view.event;
  stage.innerHTML = `<div class="screen">
    <div style="font-size:70px">${ev.icon}</div>
    <div class="panel" style="max-width:720px"><h2>${esc(ev.title)}</h2><p>${esc(ev.text)}</p></div>
    <div class="choice-row">${ev.choices.map((c, i) =>
      `<div class="panel choice" data-choice="${i}"><h3>${esc(c.label)}</h3><p>${esc(c.detail)}</p></div>`).join('')}
    </div></div>`;
  stage.querySelectorAll('[data-choice]').forEach(el =>
    el.onclick = () => applyEvent(ev.choices[Number(el.dataset.choice)]));
}
function renderTreasure() {
  const v = G.view;
  stage.innerHTML = `<div class="screen">
    <div style="font-size:84px">💎</div>
    <div class="panel"><h2>A RELIQUARY CACHE</h2>
      <p>Inside, wrapped in scorched silk: <b style="color:var(--gold)">🪙 ${v.gold} gold</b>
      ${v.relic ? `and the <b>${v.relic.icon} ${esc(v.relic.name)}</b> — ${esc(v.relic.text)}` : ''}</p></div>
    <button class="big-btn" id="take-treasure">Take it all ▸</button></div>`;
  $('#take-treasure').onclick = () => {
    G.gold += v.gold; G.stats.goldEarned += v.gold;
    if (v.relic) gainRelic(v.relic);
    sfx.coin(); backToMap();
  };
}
function renderEnd(won) {
  const s = score();
  const best = Math.max(s, Number(localStorage.getItem('emberfall-best') || 0));
  localStorage.setItem('emberfall-best', String(best));
  stage.innerHTML = `<div class="screen">
    <div style="font-size:88px">${won ? '👑' : '💀'}</div>
    <h1 class="title" style="font-size:52px">${won ? 'THE CROWN IS YOURS' : 'THE EMBERS CLAIM YOU'}</h1>
    <p class="subtitle">${won
      ? 'The Keeper crumbles to warm ash. The reliquary is quiet, and every card you drafted tells the story of the climb.'
      : `Your run ends on floor ${G.stats.floors} of ${FLOORS}. The deck you built dies with you — the next pilgrim starts fresh.`}</p>
    <div class="panel score-line">
      Floors climbed <b>${G.stats.floors}/${FLOORS}</b> · Foes slain <b>${G.stats.kills}</b> ·
      Cards played <b>${G.stats.cardsPlayed}</b><br>
      Deck <b>${G.deck.length} cards</b> · Relics <b>${G.relics.length}</b> · Gold earned <b>${G.stats.goldEarned}</b><br>
      Score <b>${s}</b> · Best <b>${best}</b> · Seed <b>${G.seed}</b>
    </div>
    <div>${relicRow(false)}</div>
    <button class="big-btn" id="again">↻ &nbsp;NEW RUN</button></div>`;
  $('#again').onclick = () => startRun((Math.random() * 1e9) | 0);
}

// ------------------------------------------------------------------- modals
function openModal(html) {
  $('#modal-card').innerHTML = html;
  $('#modal').classList.remove('hidden');
}
function closeModal() { $('#modal').classList.add('hidden'); }
function openDeckPicker(title, onPick, filter = () => true) {
  const list = G.deck.filter(filter);
  openModal(`<div class="panel"><h2>${esc(title)}</h2>
    <div class="deck-grid">${list.map((c, i) => `<div data-pick="${i}" style="cursor:pointer">${cardHtml(c)}</div>`).join('') || '<p>No eligible cards.</p>'}</div>
    <p><button class="ghost-btn" id="modal-close">Cancel</button></p></div>`);
  document.querySelectorAll('[data-pick]').forEach(el => el.onclick = () => onPick(list[Number(el.dataset.pick)]));
  $('#modal-close').onclick = closeModal;
}
function openDeckView() {
  const counts = {};
  for (const c of G.deck) { const k = c.id + (c.up ? '+' : ''); counts[k] = (counts[k] || 0) + 1; }
  openModal(`<div class="panel"><h2>🂠 YOUR DECK — ${G.deck.length} CARDS</h2>
    <p>${Object.entries(counts).map(([k, n]) => `${n}× ${esc(cardDef({ id: k.replace('+', ''), up: k.endsWith('+') }).name)}${k.endsWith('+') ? '+' : ''}`).join(' · ')}</p>
    <div class="deck-grid">${[...G.deck].sort((a, b) => cardDef(a).cost - cardDef(b).cost).map(c => cardHtml(c)).join('')}</div>
    <p><button class="ghost-btn" id="modal-close">Close (Esc)</button></p></div>`);
  $('#modal-close').onclick = closeModal;
}
function openHelp() {
  openModal(`<div class="panel" style="text-align:left"><h2>HOW TO PLAY</h2>
    <p style="text-align:left;line-height:1.65">
    🗺 <b>Climb:</b> pick a glowing room on the map. Battles draft cards, elites drop relics,
    shops sell power, campfires heal or upgrade. Floor ${FLOORS} holds the Keeper.<br>
    ⚔️ <b>Combat:</b> you have <b>3 Energy ⚡</b> and draw 5 cards each turn. Click a card to play it;
    attacks ask for a target when several foes stand. Block absorbs damage, then expires.<br>
    👁 <b>Intents:</b> the banner over each foe is exactly what it will do next — plan around it.
    Weak foes hit softer, Vulnerable foes take +50%, Poison ticks through Block.<br>
    🂠 <b>Deckbuilding:</b> a lean, upgraded deck beats a fat one. Remove weak cards, chase combos:
    Strength + multi-hit, Poison + stall, Block + Thorns.<br>
    ⌨️ <kbd>1</kbd>–<kbd>9</kbd> play card · <kbd>Space</kbd> end turn · <kbd>D</kbd> deck · <kbd>M</kbd> mute · <kbd>Esc</kbd> cancel</p>
    <p><button class="ghost-btn" id="modal-close">Close</button></p></div>`);
  $('#modal-close').onclick = closeModal;
}

// -------------------------------------------------------------------- input
$('#btn-deck').onclick = () => { if (G.screen !== 'title') openDeckView(); };
$('#btn-map').onclick = () => {
  if (G.screen === 'map' || G.screen === 'title') return;
  toast('🗺 Finish the current room — the road waits beyond it');
};
$('#btn-help').onclick = openHelp;
$('#btn-sound').onclick = e => { setMuted(!isMuted()); e.target.textContent = isMuted() ? '✕' : '♪'; };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModal();
    if (G.combat) { G.combat.selected = -1; G.combat.potionAim = -1; if (G.screen === 'combat') render(); }
    return;
  }
  if (e.key === 'm' || e.key === 'M') { $('#btn-sound').click(); return; }
  if ((e.key === 'd' || e.key === 'D') && G.screen !== 'title') { openDeckView(); return; }
  if (G.screen !== 'combat' || !G.combat || G.combat.busy) return;
  if (e.key === ' ' || e.key === 'e' || e.key === 'E') { e.preventDefault(); endTurn(); }
  const n = Number(e.key);
  if (n >= 1 && n <= 9 && G.combat.hand[n - 1]) playCard(n - 1, null);
});

// Drifting embers behind everything — one canvas, no assets.
(function embers() {
  const cv = $('#embers'), ctx = cv.getContext('2d');
  let W, H; const parts = [];
  function size() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
  size(); addEventListener('resize', size);
  for (let i = 0; i < 70; i++) parts.push({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.2,
    s: 0.0004 + Math.random() * 0.0012, drift: Math.random() * 6.28,
  });
  (function tick(t) {
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.y -= p.s; p.drift += 0.008;
      if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const x = (p.x + Math.sin(p.drift) * 0.008) * W, y = p.y * H;
      const glow = 0.35 + 0.3 * Math.sin(t / 480 + p.drift * 3);
      ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.29);
      ctx.fillStyle = `rgba(255,${140 + (glow * 90) | 0},60,${glow})`; ctx.fill();
    }
    requestAnimationFrame(tick);
  })(0);
})();

render();
// Screenshot scenes (?shot=cover|map|reward|boss) pose a rich mid-run state so
// the hand-in screenshots show the real game at its most complete.
applyShot({ G, startRun, startCombat, render, gainRelic });
