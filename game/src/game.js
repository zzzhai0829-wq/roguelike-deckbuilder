// Emberfall Reliquary engine: run state, combat, rewards, shop, rest,
// events and every screen's rendering and input. Data lives in cards.js,
// the map in map.js; this file is the rules and the table they play on.
import { CARDS, CARD_BY_ID, STARTER_DECK, ENEMIES, RELICS, POTIONS, EVENTS,
  cardFx, cardCost, describeCard } from './cards.js';
import { FLOORS, NODE_META, generateMap, reachableIds } from './map.js';
import { makeRng } from './rng.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $app = document.getElementById('app');
const $floaters = document.getElementById('floaters');
let uid = 1;
const inst = (id, up = false) => ({ uid: uid++, id, up });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const S = {
  screen: 'title', seed: 7, rng: makeRng(7),
  hp: 75, maxHp: 75, gold: 99, deck: [], relics: [], potions: [],
  map: null, nodeId: null, floor: 0, battle: null, reward: null,
  shop: null, event: null, selected: -1, overlay: null, busy: false,
  kills: 0, elites: 0, phoenixUsed: false, message: '', lastScore: 0,
};
const hasRelic = (id) => S.relics.includes(id);

// ---------- run setup ----------
export function newRun(seed) {
  S.seed = seed;
  S.rng = makeRng(seed);
  S.maxHp = 75; S.hp = 75; S.gold = 99;
  S.deck = STARTER_DECK.map((id) => inst(id));
  S.relics = []; S.potions = [null, null, null];
  S.map = generateMap(S.rng);
  S.nodeId = null; S.floor = 0; S.battle = null; S.reward = null;
  S.kills = 0; S.elites = 0; S.phoenixUsed = false; S.selected = -1;
  S.screen = 'map'; S.message = 'Choose your first step into the reliquary.';
}

function gainRelic(id) {
  if (!id || hasRelic(id)) return null;
  S.relics.push(id);
  if (id === 'emberheart') { S.maxHp += 10; S.hp = Math.min(S.maxHp, S.hp + 10); }
  if (id === 'miser') S.gold += 75;
  return RELICS.find((r) => r.id === id);
}
function randomRelic() {
  const pool = RELICS.filter((r) => !hasRelic(r.id));
  return pool.length ? S.rng.pick(pool).id : null;
}
function gainPotion(id) {
  const slot = S.potions.indexOf(null);
  if (slot < 0) return false;
  S.potions[slot] = id || S.rng.pick(POTIONS).id;
  return true;
}

// ---------- combat ----------
export function makeEnemy(id, hpOverride) {
  const def = ENEMIES.find((e) => e.id === id);
  const hp = hpOverride ?? S.rng.int(def.hp[0], def.hp[1]);
  return { def, hp, maxHp: hpOverride !== undefined ? def.hp[1] : hp,
    block: 0, status: {}, moveIdx: 0, intent: def.moves[0] };
}

function encounterFor(node) {
  if (node.type === 'boss') return ['keeper'];
  if (node.type === 'elite') return [S.rng.pick(ENEMIES.filter((e) => e.tier === 'elite')).id];
  const pool = ENEMIES.filter((e) => e.tier === 'normal');
  const count = node.floor < 2 ? 1 : S.rng.weighted([[1, 45], [2, 45], [3, 10]]);
  const ids = [];
  for (let i = 0; i < count; i++) ids.push(S.rng.pick(pool).id);
  return ids;
}

export function startBattle(node) {
  const B = {
    node, enemies: encounterFor(node).map((id) => makeEnemy(id)),
    drawPile: S.rng.shuffle(S.deck.map((c) => ({ ...c }))),
    discard: [], exhaust: [], hand: [], energy: 3, maxEnergy: 3,
    turn: 0, block: 0, status: {}, fumes: 0, retain: false, over: false,
  };
  S.battle = B;
  if (hasRelic('ironboots')) B.block += 8;
  if (hasRelic('warbanner')) B.status.str = 1;
  if (hasRelic('thorncrown')) B.status.thorns = 3;
  if (hasRelic('bloodvial')) S.hp = Math.min(S.maxHp, S.hp + 2);
  S.screen = 'battle';
  beginPlayerTurn(true);
}

function drawCards(n) {
  const B = S.battle;
  for (let i = 0; i < n; i++) {
    if (!B.drawPile.length) {
      if (!B.discard.length) return;
      B.drawPile = S.rng.shuffle(B.discard);
      B.discard = [];
    }
    if (B.hand.length < 10) B.hand.push(B.drawPile.pop());
  }
  sfx.draw();
}

function beginPlayerTurn(first = false) {
  const B = S.battle;
  B.turn++;
  if (!first) {
    if (B.retain) { /* block stays */ }
    else if (hasRelic('anchor')) B.block = Math.floor(B.block / 2);
    else B.block = 0;
  }
  tickStatusPlayer();
  if (S.hp <= 0) return;
  if (B.fumes) for (const e of B.enemies) if (e.hp > 0) addStatus(e, 'poison', B.fumes);
  B.energy = B.maxEnergy + (first && hasRelic('lantern') ? 1 : 0);
  drawCards(5 + (first && hasRelic('swiftquill') ? 1 : 0));
  S.selected = -1;
  banner(B.turn === 1 ? '⚔️ FIGHT!' : `TURN ${B.turn}`);
  sfx.turn();
  render();
}

function tickStatusPlayer() {
  const st = S.battle.status;
  if (st.poison > 0) { hurtPlayer(st.poison, 'poison'); st.poison--; }
  if (st.regen > 0) { healPlayer(st.regen); st.regen--; }
}
function addStatus(target, key, amt) {
  target.status[key] = (target.status[key] || 0) + amt;
}
function healPlayer(n) {
  S.hp = Math.min(S.maxHp, S.hp + n);
  floater('hero', `+${n}`, 'heal');
}
function hurtPlayer(n, kind = 'dmg') {
  if (n <= 0) return;
  S.hp -= n;
  floater('hero', `-${n}`, kind === 'poison' ? 'poison' : 'dmg');
  shake('hero');
  sfx.hurt();
  if (S.hp <= 0) {
    if (hasRelic('phoenix') && !S.phoenixUsed) {
      S.phoenixUsed = true;
      S.hp = Math.max(1, Math.floor(S.maxHp * 0.3));
      banner('🐦‍🔥 PHOENIX ASH!');
    } else endRun(false);
  }
}
function damagePlayer(raw) {
  const B = S.battle;
  let dmg = raw;
  if (B.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(B.block, dmg);
  B.block -= blocked;
  if (blocked) floater('hero', `🛡️ ${blocked}`, 'block');
  hurtPlayer(dmg - blocked);
  return dmg - blocked;
}
function damageEnemy(enemy, raw, idx) {
  let dmg = raw;
  if (enemy.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  floater(`enemy-${idx}`, dealt > 0 ? `-${dealt}` : '🛡️', 'dmg');
  shake(`enemy-${idx}`);
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    S.kills++;
    if (enemy.def.tier === 'elite') S.elites++;
    sfx.death();
  }
  return dealt;
}

function needsTarget(card) {
  const fx = cardFx(card, false);
  return (fx.dmg && !fx.aoe) || fx.slam || fx.catalyst;
}

export function playCard(handIdx, targetIdx = -1) {
  const B = S.battle;
  const held = B.hand[handIdx];
  if (!held || S.busy || B.over) return;
  const card = CARD_BY_ID[held.id];
  const cost = cardCost(card, held.up);
  if (cost > B.energy) return;
  const fx = cardFx(card, held.up);
  if (needsTarget(card) && targetIdx < 0) {
    S.selected = S.selected === handIdx ? -1 : handIdx;
    sfx.click();
    render();
    return;
  }
  B.energy -= cost;
  B.hand.splice(handIdx, 1);
  S.selected = -1;
  const targets = fx.aoe
    ? B.enemies.map((e, i) => [e, i]).filter(([e]) => e.hp > 0)
    : targetIdx >= 0 ? [[B.enemies[targetIdx], targetIdx]] : [];
  let hitsLanded = 0;
  for (const [enemy, idx] of targets) {
    if (fx.catalyst) { addStatus(enemy, 'poison', enemy.status.poison || 0); sfx.poison(); }
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (enemy.hp <= 0) break;
      let base = fx.slam ? B.block : (fx.dmg || 0);
      if (fx.dmg || fx.slam) {
        base += B.status.str || 0;
        if (B.status.weak > 0) base = Math.floor(base * 0.75);
        damageEnemy(enemy, Math.max(0, base), idx);
        hitsLanded++;
        if (hasRelic('venomring')) addStatus(enemy, 'poison', 1);
      }
    }
    if (fx.poison) addStatus(enemy, 'poison', fx.poison);
    if (fx.vuln) addStatus(enemy, 'vuln', fx.vuln);
    if (fx.weak) addStatus(enemy, 'weak', fx.weak);
  }
  if (fx.dmg || fx.slam) (fx.dmg >= 16 ? sfx.heavy : sfx.slash)();
  else sfx.play();
  if (fx.block) { B.block += fx.block + (B.status.dex || 0); floater('hero', `🛡️ +${fx.block + (B.status.dex || 0)}`, 'block'); sfx.block(); }
  if (fx.str) addStatus(B, 'str', fx.str);
  if (fx.dex) addStatus(B, 'dex', fx.dex);
  if (fx.thorns) addStatus(B, 'thorns', fx.thorns);
  if (fx.regen) addStatus(B, 'regen', fx.regen);
  if (fx.fumes) B.fumes += fx.fumes;
  if (fx.retain) B.retain = true;
  if (fx.energy) B.energy += fx.energy;
  if (fx.heal) { healPlayer(fx.heal); sfx.heal(); }
  if (fx.healPerHit && hitsLanded) healPlayer(fx.healPerHit * hitsLanded);
  if (fx.self) hurtPlayer(fx.self);
  if (fx.draw) drawCards(fx.draw);
  (fx.exhaust || card.type === 'power' ? B.exhaust : B.discard).push(held);
  render();
  checkBattleEnd();
}

function checkBattleEnd() {
  const B = S.battle;
  if (!B || B.over) return;
  if (B.enemies.every((e) => e.hp <= 0)) {
    B.over = true;
    setTimeout(() => winBattle(), document.body.classList.contains('shot') ? 0 : 650);
  }
}

function winBattle() {
  const node = S.battle.node;
  if (node.type === 'boss') { endRun(true); return; }
  let gold = S.rng.int(14, 26) + node.floor * 2 + (node.type === 'elite' ? 30 : 0);
  if (hasRelic('goldtooth')) gold = Math.floor(gold * 1.25);
  S.gold += gold;
  const choices = [];
  const want = node.type === 'elite' ? 4 : 3;
  while (choices.length < want) {
    const roll = S.rng.next();
    const rarity = roll < (node.type === 'elite' ? 0.18 : 0.1) ? 'rare'
      : roll < 0.45 ? 'uncommon' : 'common';
    const pool = CARDS.filter((c) => c.rarity === rarity && !choices.includes(c.id));
    choices.push(S.rng.pick(pool).id);
  }
  S.reward = {
    gold, choices,
    relic: node.type === 'elite' ? gainRelic(randomRelic()) : null,
    potion: S.rng.chance(0.4) && gainPotion() ? S.potions.find(Boolean) : null,
    elite: node.type === 'elite',
  };
  S.battle = null;
  S.screen = 'reward';
  sfx.gold();
  render();
}

export function endTurn() {
  const B = S.battle;
  if (!B || S.busy || B.over) return;
  S.busy = true;
  S.selected = -1;
  B.discard.push(...B.hand);
  B.hand = [];
  if (B.status.weak > 0) B.status.weak--;
  if (B.status.vuln > 0) B.status.vuln--;
  render();
  const actors = B.enemies.map((e, i) => [e, i]).filter(([e]) => e.hp > 0);
  let step = 0;
  const act = () => {
    if (S.screen !== 'battle') { S.busy = false; return; }
    if (step >= actors.length) {
      for (const [e] of actors) {
        if (e.status.weak > 0) e.status.weak--;
        if (e.status.vuln > 0) e.status.vuln--;
      }
      S.busy = false;
      if (B.enemies.every((e) => e.hp <= 0)) { checkBattleEnd(); return; }
      beginPlayerTurn();
      return;
    }
    const [enemy, idx] = actors[step++];
    if (enemy.hp > 0) {
      if (enemy.status.poison > 0) {
        enemy.hp -= enemy.status.poison;
        floater(`enemy-${idx}`, `☠️ -${enemy.status.poison}`, 'poison');
        enemy.status.poison--;
        sfx.poison();
        if (enemy.hp <= 0 && !enemy.counted) { enemy.counted = true; S.kills++; sfx.death(); }
      }
      if (enemy.hp > 0) enemyAct(enemy, idx);
      enemy.moveIdx++;
      enemy.intent = enemy.def.moves[enemy.moveIdx % enemy.def.moves.length];
    }
    render();
    setTimeout(act, 620);
  };
  setTimeout(act, 420);
}

function enemyAct(enemy, idx) {
  const B = S.battle;
  const move = enemy.intent;
  if (move.kind === 'attack') {
    for (let h = 0; h < (move.hits || 1); h++) {
      let dmg = move.dmg + (enemy.status.str || 0);
      if (enemy.status.weak > 0) dmg = Math.floor(dmg * 0.75);
      const dealt = damagePlayer(Math.max(0, dmg));
      if (dealt > 0 && B.status.thorns > 0) damageEnemy(enemy, B.status.thorns, idx);
      if (S.hp <= 0) return;
    }
    sfx.slash();
  } else if (move.kind === 'block') {
    enemy.block += move.block;
    floater(`enemy-${idx}`, `🛡️ +${move.block}`, 'block');
    sfx.block();
  } else if (move.kind === 'buff') {
    addStatus(enemy, 'str', move.str);
    floater(`enemy-${idx}`, `💪 +${move.str}`, 'gold');
    sfx.buff();
  } else if (move.kind === 'hex') {
    if (move.weak) addStatus(B, 'weak', move.weak);
    if (move.vuln) addStatus(B, 'vuln', move.vuln);
    if (move.poison) addStatus(B, 'poison', move.poison);
    floater('hero', '🔮 Hexed!', 'poison');
    sfx.poison();
  }
}

function usePotion(slot) {
  const id = S.potions[slot];
  if (!id) return;
  const B = S.battle;
  if (!B && id !== 'heal') { S.message = 'That potion needs a battle.'; render(); return; }
  S.potions[slot] = null;
  if (id === 'heal') { healPlayer(20); sfx.heal(); }
  if (id === 'energy' && B) B.energy += 2;
  if (id === 'strength' && B) addStatus(B, 'str', 2);
  if (id === 'block' && B) B.block += 12;
  if (id === 'poison' && B) B.enemies.forEach((e) => { if (e.hp > 0) addStatus(e, 'poison', 8); });
  sfx.buff();
  render();
  checkBattleEnd();
}

// ---------- map nodes ----------
export function enterNode(node) {
  node.done = true;
  S.nodeId = node.id;
  S.floor = node.floor + 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startBattle(node);
  else if (node.type === 'rest') { S.screen = 'rest'; render(); }
  else if (node.type === 'shop') openShop();
  else if (node.type === 'event') { S.event = S.rng.pick(EVENTS); S.screen = 'event'; render(); }
  else if (node.type === 'treasure') {
    S.reward = { gold: 40, choices: [], relic: gainRelic(randomRelic()),
      potion: gainPotion() ? S.potions.find(Boolean) : null, treasure: true };
    S.gold += 40;
    S.screen = 'reward';
    sfx.gold();
    render();
  }
}

function openShop() {
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const cards = S.rng.shuffle(pool).slice(0, 3).map((c) => ({
    id: c.id, sold: false,
    price: c.rarity === 'rare' ? S.rng.int(140, 170) : c.rarity === 'uncommon' ? S.rng.int(70, 95) : S.rng.int(45, 65),
  }));
  S.shop = { cards, relic: randomRelic(), relicPrice: 150, relicSold: false,
    potion: S.rng.pick(POTIONS).id, potionPrice: 50, potionSold: false, removed: false };
  S.screen = 'shop';
  render();
}

function eventChoice(i) {
  const ev = S.event;
  let msg = 'You walk on, embers in your wake.';
  if (ev.id === 'shrine') {
    if (i === 0) { hurtPlayer(8); const r = gainRelic(randomRelic()); msg = r ? `The coals flare. You take the ${r.name}.` : 'The shrine is empty.'; }
    if (i === 1) { healPlayer(12); msg = 'Warmth seeps into your bones. +12 HP.'; }
  } else if (ev.id === 'font') {
    if (i === 0) { S.gold += 90; S.maxHp -= 6; S.hp = Math.min(S.hp, S.maxHp); msg = 'Gold burns sweet. +90 gold, -6 Max HP.'; }
    if (i === 1) { S.gold += 35; msg = 'A handful of warm coins. +35 gold.'; }
  } else if (ev.id === 'forge') {
    if (i === 0) {
      const c = S.rng.pick(S.deck.filter((d) => !d.up));
      if (c) { c.up = true; msg = `The anvil sings: ${CARD_BY_ID[c.id].name} upgraded.`; }
    }
    if (i === 1 && S.deck.length > 5) {
      const gone = S.deck.splice(S.rng.int(0, S.deck.length - 1), 1)[0];
      msg = `${CARD_BY_ID[gone.id].name} melts into slag. Removed from your deck.`;
    }
  } else if (ev.id === 'mirror') {
    if (i === 0) {
      const rank = { starter: 0, common: 1, uncommon: 2, rare: 3 };
      const best = [...S.deck].sort((a, b) =>
        rank[CARD_BY_ID[b.id].rarity] - rank[CARD_BY_ID[a.id].rarity])[0];
      S.deck.push(inst(best.id, best.up));
      msg = `Your reflection hands you another ${CARD_BY_ID[best.id].name}.`;
    }
    if (i === 1) { gainPotion(); S.gold += 40; msg = 'Glass rains like sparks. +40 gold and a potion.'; }
  }
  S.message = msg;
  S.screen = 'map';
  sfx.gold();
  render();
}

function endRun(won) {
  S.lastScore = S.floor * 100 + S.kills * 25 + S.elites * 75 + S.gold +
    Math.max(0, S.hp) * 2 + (won ? 500 : 0);
  const best = Number(localStorage.getItem('emberfall-best') || 0);
  if (S.lastScore > best) localStorage.setItem('emberfall-best', String(S.lastScore));
  S.screen = won ? 'victory' : 'defeat';
  S.battle = null;
  if (won) sfx.victory(); else sfx.death();
  render();
}

// ---------- presentation helpers ----------
function banner(text) {
  const el = document.createElement('div');
  el.className = 'turn-banner';
  el.textContent = text;
  $app.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
function anchor(id) {
  const el = document.querySelector(`[data-anchor="${id}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 3 };
}
function floater(id, text, kind) {
  const pos = anchor(id);
  if (!pos) return;
  const el = document.createElement('div');
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${pos.x}px`;
  el.style.top = `${pos.y}px`;
  $floaters.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}
function shake(id) {
  const el = document.querySelector(`[data-anchor="${id}"]`);
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

const RARITY_GEM = { starter: '⚪', common: '🔵', uncommon: '🟣', rare: '🟡' };
export function cardHtml(held, extra = '') {
  const card = CARD_BY_ID[held.id];
  const name = card.name + (held.up ? '+' : '');
  return `<div class="card ${card.type} ${extra}" data-card="${held.uid}"
    title="${esc(describeCard(card, held.up))}">
    <div class="cost">${cardCost(card, held.up)}</div>
    <div class="gem">${RARITY_GEM[card.rarity]}</div>
    <div class="cname">${esc(name)}</div>
    <div class="cart">${card.icon}</div>
    <div class="ctype">${card.type} · ${card.rarity}</div>
    <div class="ctext">${esc(describeCard(card, held.up))}</div>
  </div>`;
}

function statusChips(status) {
  const meta = { str: ['💪 Strength', 'good'], dex: ['👟 Dexterity', 'good'],
    thorns: ['🌵 Thorns', 'good'], regen: ['💚 Regen', 'good'],
    weak: ['⬇️ Weak', 'bad'], vuln: ['💔 Vulnerable', 'bad'], poison: ['☠️ Poison', 'poison'] };
  return Object.entries(status).filter(([, v]) => v > 0)
    .map(([k, v]) => `<span class="status ${meta[k][1]}">${meta[k][0]} ${v}</span>`).join('');
}

function intentHtml(enemy) {
  const move = enemy.intent;
  if (move.kind === 'attack') {
    let dmg = move.dmg + (enemy.status.str || 0);
    if (enemy.status.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (S.battle && S.battle.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
    return `<div class="intent attack">⚔️ ${dmg}${move.hits > 1 ? ` × ${move.hits}` : ''}</div>`;
  }
  if (move.kind === 'block') return `<div class="intent block">🛡️ Block ${move.block}</div>`;
  if (move.kind === 'buff') return `<div class="intent buff">💪 Strength +${move.str}</div>`;
  const bits = [];
  if (move.weak) bits.push(`Weak ${move.weak}`);
  if (move.vuln) bits.push(`Vulnerable ${move.vuln}`);
  if (move.poison) bits.push(`Poison ${move.poison}`);
  return `<div class="intent hex">🔮 Hex: ${bits.join(', ')}</div>`;
}

function topbar() {
  const relics = S.relics.map((id) => {
    const r = RELICS.find((x) => x.id === id);
    return `<div class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</div>`;
  }).join('');
  const potions = S.potions.map((id, i) => {
    if (!id) return '<div class="potion empty">·</div>';
    const p = POTIONS.find((x) => x.id === id);
    return `<button class="potion" data-potion="${i}" title="${esc(p.name)} — ${esc(p.text)}">${p.icon}</button>`;
  }).join('');
  return `<div class="topbar">
    <div class="logo">EMBERFALL<small>RELIQUARY</small></div>
    <div class="stat">❤️ ${Math.max(0, S.hp)}<span class="sub">/ ${S.maxHp}</span></div>
    <div class="stat">🪙 ${S.gold}</div>
    <div class="stat">🏯 Floor ${S.floor}<span class="sub">/ ${FLOORS}</span></div>
    <div class="stat"><span class="sub">seed</span> ${esc(S.seed)}</div>
    <div class="spacer"></div>
    <div class="relic-row">${relics}</div>
    <div class="potion-row">${potions}</div>
    <button class="icon-btn" data-act="deck">🃏 Deck ${S.deck.length}</button>
    <button class="icon-btn" data-act="mute">${isMuted() ? '🔇' : '🔊'}</button>
  </div>`;
}

// ---------- screens ----------
function titleScreen() {
  const best = localStorage.getItem('emberfall-best');
  return `<div class="title-wrap">
    <div class="title-kicker">A roguelike deckbuilder climb</div>
    <div class="title-name">EMBERFALL<br>RELIQUARY</div>
    <p class="title-sub">Fifteen floors of banked coals and jealous relics. Read every
      intent, spend three energy a turn, forge a deck from the ashes — and take the
      Keeper's crown at the top.</p>
    <button class="big-btn" data-act="start">🔥 BEGIN THE CLIMB</button>
    <div class="seed-row">Seed <input id="seed-input" value="${esc(S.seed)}">
      <span>${best ? `Best score: <b>${esc(best)}</b>` : 'Same seed, same reliquary.'}</span></div>
    <div class="title-keys">Click a card, then its target · Keys 1–9 play · Space ends turn · D deck · M mute · Esc cancel</div>
  </div>`;
}

function mapScreen() {
  const open = reachableIds(S.map, S.nodeId);
  const lines = [];
  for (const row of S.map.floors) for (const n of row) for (const nextId of n.next) {
    const m = S.map.byId[nextId];
    const hot = open.includes(nextId) && (S.nodeId === n.id || !S.nodeId);
    lines.push(`<line x1="${n.x * 100}" y1="${96 - (n.floor / (FLOORS - 1)) * 92}"
      x2="${m.x * 100}" y2="${96 - (m.floor / (FLOORS - 1)) * 92}"
      stroke="${hot ? '#ffd98a' : '#6b4f2a'}" stroke-width="${hot ? 0.55 : 0.3}"
      stroke-dasharray="${hot ? '' : '1.2 1'}" opacity="${hot ? 0.95 : 0.55}"/>`);
  }
  const nodes = S.map.floors.flat().map((n) => {
    const y = 96 - (n.floor / (FLOORS - 1)) * 92;
    const cls = ['map-node', n.type, n.done ? 'done' : '',
      S.nodeId === n.id ? 'here' : '', open.includes(n.id) ? 'open' : ''].join(' ');
    return `<button class="${cls}" style="left:${n.x * 100}%;top:${y}%"
      ${open.includes(n.id) ? `data-node="${n.id}"` : 'disabled'}
      title="Floor ${n.floor + 1} — ${NODE_META[n.type].label}">${NODE_META[n.type].icon}</button>`;
  }).join('');
  const legend = Object.values(NODE_META)
    .map((m) => `<div>${m.icon} ${m.label}</div>`).join('');
  return `<div class="map-wrap">
    <div class="map-title">THE RELIQUARY ASCENT</div>
    <div class="map-sub">${esc(S.message || 'Choose a glowing node to climb.')}</div>
    <div class="map-board">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>
      ${nodes}
    </div>
  </div><div class="map-legend">${legend}</div>`;
}

function battleScreen() {
  const B = S.battle;
  const enemies = B.enemies.map((e, i) => `
    <div class="enemy ${e.def.tier === 'boss' ? 'boss' : ''} ${e.hp <= 0 ? 'dead' : ''}
      ${S.selected >= 0 && e.hp > 0 ? 'targetable' : ''}"
      data-enemy="${i}" data-anchor="enemy-${i}">
      ${e.hp > 0 ? intentHtml(e) : ''}
      <div class="enemy-figure">${e.def.icon}</div>
      <div class="enemy-name">${esc(e.def.name)}</div>
      <div class="hpbar"><div class="fill" style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></div>
        <div class="label">❤️ ${Math.max(0, e.hp)} / ${e.maxHp}</div></div>
      ${e.block > 0 ? `<div class="block-chip">🛡️ Block ${e.block}</div>` : ''}
      <div class="status-row">${statusChips(e.status)}</div>
    </div>`).join('');
  const n = B.hand.length;
  const hand = B.hand.map((held, i) => {
    const card = CARD_BY_ID[held.id];
    const rot = n > 1 ? (i - (n - 1) / 2) * 4.2 : 0;
    const lift = Math.abs(i - (n - 1) / 2) * 7;
    const cls = `${cardCost(card, held.up) > B.energy ? 'unplayable' : ''}
      ${S.selected === i ? 'selected' : ''}`;
    return cardHtml(held, cls)
      .replace('data-card=', `data-hand="${i}" style="--rot:${rot}deg;--lift:${lift}px" data-card=`)
      .replace('</div>', `<div class="key">${i + 1}</div></div>`);
  }).join('');
  const orbs = Array.from({ length: Math.max(B.maxEnergy, B.energy) }, (_, i) =>
    `<div class="orb ${i < B.energy ? 'full' : ''}">🔥</div>`).join('');
  const hint = S.selected >= 0 ? '🎯 Choose a target — Esc to cancel'
    : B.node.type === 'boss' ? '👑 The Keeper guards the last relic. End this.'
    : 'Read the intent banners. Spend your energy well.';
  return `<div class="battle-field"><div class="floor-glow"></div>
      <div class="hero" data-anchor="hero">
        <div class="hero-figure">🧙‍♂️</div>
        <div class="hero-name">The Ashen Climber</div>
        <div class="hpbar"><div class="fill" style="width:${Math.max(0, (S.hp / S.maxHp) * 100)}%"></div>
          <div class="label">❤️ ${Math.max(0, S.hp)} / ${S.maxHp}</div></div>
        ${B.block > 0 ? `<div class="block-chip">🛡️ Block ${B.block}</div>` : ''}
        <div class="status-row">${statusChips(B.status)}</div>
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="hint">${hint}</div>
    <div class="hand-zone">
      <div class="energy"><div class="energy-orbs">${orbs}</div>
        <div class="energy-label">${B.energy} / ${B.maxEnergy} ENERGY</div></div>
      <div class="pile draw"><div class="n">${B.drawPile.length}</div><div class="t">Draw</div></div>
      <div class="hand">${hand}</div>
      <div class="pile discard"><div class="n">${B.discard.length}</div><div class="t">Discard</div></div>
      <button class="end-turn" data-act="end" ${S.busy ? 'disabled' : ''}>END TURN ⏭️</button>
    </div>`;
}

function rewardScreen() {
  const R = S.reward;
  const loot = [`<span class="loot-chip">🪙 +${R.gold} gold</span>`];
  if (R.relic) loot.push(`<span class="loot-chip">${R.relic.icon} ${esc(R.relic.name)} — ${esc(R.relic.text)}</span>`);
  if (R.potion) {
    const p = POTIONS.find((x) => x.id === R.potion);
    loot.push(`<span class="loot-chip">${p.icon} ${esc(p.name)}</span>`);
  }
  const title = R.treasure ? '💎 TREASURE!' : R.elite ? '💀 ELITE SLAIN!' : '⚔️ VICTORY!';
  const cards = R.choices.map((id, i) =>
    cardHtml(inst(id)).replace('data-card=', `data-reward="${i}" data-card=`)).join('');
  return `<div class="panel"><h2>${title}</h2>
    <p>${R.choices.length ? 'Forge your deck: add one card, or skip.' : 'The reliquary yields its prize.'}</p>
    <div class="reward-loot">${loot.join('')}</div>
    ${cards ? `<div class="card-row">${cards}</div>` : ''}
    <button class="big-btn" data-act="skip-reward">${R.choices.length ? 'Skip card →' : 'Climb on →'}</button>
  </div>`;
}

function shopScreen() {
  const shop = S.shop;
  const cards = shop.cards.map((item, i) => `<div class="shop-item ${item.sold ? 'sold' : ''}">
      ${cardHtml(inst(item.id)).replace('data-card=', `data-shop-card="${i}" data-card=`)}
      <div class="price">🪙 ${item.price}</div></div>`).join('');
  const relic = shop.relic ? RELICS.find((r) => r.id === shop.relic) : null;
  const potion = POTIONS.find((p) => p.id === shop.potion);
  return `<div class="panel"><h2>🛒 THE EMBER MERCHANT</h2>
    <p>“Everything here was pried from a dead climber's hands. Fair prices.”</p>
    <div class="shop-grid">${cards}</div>
    <div class="reward-loot">
      ${relic ? `<button class="loot-chip" data-act="buy-relic" ${shop.relicSold ? 'disabled' : ''}>
        ${relic.icon} ${esc(relic.name)} — ${esc(relic.text)} · 🪙 ${shop.relicPrice}</button>` : ''}
      <button class="loot-chip" data-act="buy-potion" ${shop.potionSold ? 'disabled' : ''}>
        ${potion.icon} ${esc(potion.name)} · 🪙 ${shop.potionPrice}</button>
      <button class="loot-chip" data-act="remove-card" ${shop.removed ? 'disabled' : ''}>
        🗑️ Remove a card · 🪙 75</button>
    </div>
    <button class="big-btn" data-act="leave">Leave shop →</button></div>`;
}

function restScreen() {
  const heal = Math.floor(S.maxHp * 0.3);
  return `<div class="panel" style="width:560px"><h2>🔥 CAMPFIRE</h2>
    <p>Coals, quiet, and one moment to breathe before the next floor.</p>
    <button class="choice-btn" data-act="rest-heal">🛌 Rest — heal ${heal} HP</button>
    <button class="choice-btn" data-act="rest-upgrade">⚒️ Smith — upgrade a card</button>
  </div>`;
}

function deckGridScreen(title, action) {
  const cards = S.deck.map((held, i) =>
    cardHtml(held).replace('data-card=', `data-deck-pick="${i}" data-card=`)).join('');
  return `<div class="panel" style="width:980px"><h2>${title}</h2>
    <div class="deck-grid">${cards}</div>
    <button class="big-btn" data-act="${action}">Back</button></div>`;
}

function eventScreen() {
  const ev = S.event;
  return `<div class="panel" style="width:620px"><h2>${ev.icon} ${esc(ev.name)}</h2>
    <p>${esc(ev.text)}</p>
    ${ev.choices.map((c, i) =>
      `<button class="choice-btn" data-event="${i}">${esc(c)}</button>`).join('')}
  </div>`;
}

function endScreen(won) {
  const best = localStorage.getItem('emberfall-best') || S.lastScore;
  return `<div class="panel" style="width:600px">
    <h2>${won ? '👑 THE RELIQUARY IS YOURS' : '💀 THE EMBERS CLAIM YOU'}</h2>
    <p>${won ? 'The Keeper kneels. Every relic in the vault hums your name.'
      : 'Your deck scatters like ash. The reliquary keeps what it catches.'}</p>
    <div class="score-lines">
      Floors climbed <b>${S.floor} / ${FLOORS}</b> · Foes slain <b>${S.kills}</b>
      (elites <b>${S.elites}</b>)<br>
      Gold <b>${S.gold}</b> · Deck <b>${S.deck.length} cards</b> ·
      Relics <b>${S.relics.length}</b> · Seed <b>${esc(S.seed)}</b>
    </div>
    <div class="score-total">SCORE ${S.lastScore}</div>
    <p>Best score: ${esc(best)}</p>
    <button class="big-btn" data-act="again">🔥 CLIMB AGAIN</button></div>`;
}

export function render() {
  const screens = {
    title: titleScreen, map: mapScreen, battle: battleScreen,
    reward: rewardScreen, shop: shopScreen, rest: restScreen,
    event: eventScreen, victory: () => endScreen(true),
    defeat: () => endScreen(false),
    upgrade: () => deckGridScreen('⚒️ CHOOSE A CARD TO UPGRADE', 'leave'),
    remove: () => deckGridScreen('🗑️ CHOOSE A CARD TO REMOVE', 'back-shop'),
  };
  let html = (S.screen === 'title' ? '' : topbar()) +
    `<div class="stage">${(screens[S.screen] || mapScreen)()}</div>`;
  if (S.overlay === 'deck') {
    html += `<div class="panel" style="width:980px;z-index:50"><h2>🃏 YOUR DECK (${S.deck.length})</h2>
      <div class="deck-grid">${S.deck.map((h) => cardHtml(h)).join('')}</div>
      <button class="big-btn" data-act="close-deck">Close (D)</button></div>`;
  }
  $app.innerHTML = html;
}

// ---------- input ----------
$app.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-act],[data-node],[data-hand],[data-enemy],' +
    '[data-reward],[data-shop-card],[data-event],[data-deck-pick],[data-potion]');
  if (!t) return;
  if (t.dataset.potion !== undefined) return usePotion(Number(t.dataset.potion));
  if (t.dataset.node) { sfx.click(); return enterNode(S.map.byId[t.dataset.node]); }
  if (t.dataset.hand !== undefined) return playCard(Number(t.dataset.hand));
  if (t.dataset.enemy !== undefined) {
    if (S.selected >= 0) playCard(S.selected, Number(t.dataset.enemy));
    return;
  }
  if (t.dataset.reward !== undefined) {
    S.deck.push(inst(S.reward.choices[Number(t.dataset.reward)]));
    S.message = 'Card added to your deck. The climb continues.';
    S.screen = 'map'; sfx.play(); return render();
  }
  if (t.dataset.shopCard !== undefined) {
    const item = S.shop.cards[Number(t.dataset.shopCard)];
    if (!item.sold && S.gold >= item.price) {
      S.gold -= item.price; item.sold = true;
      S.deck.push(inst(item.id)); sfx.gold();
    }
    return render();
  }
  if (t.dataset.event !== undefined) return eventChoice(Number(t.dataset.event));
  if (t.dataset.deckPick !== undefined) {
    const held = S.deck[Number(t.dataset.deckPick)];
    if (S.screen === 'upgrade' && !held.up) {
      held.up = true;
      S.message = `${CARD_BY_ID[held.id].name} upgraded at the campfire.`;
      S.screen = 'map'; sfx.buff();
    } else if (S.screen === 'remove') {
      S.deck.splice(Number(t.dataset.deckPick), 1);
      S.shop.removed = true;
      S.screen = 'shop'; sfx.click();
    }
    return render();
  }
  const act = t.dataset.act;
  if (act === 'start') {
    const v = document.getElementById('seed-input')?.value.trim();
    newRun(v === '' || v === undefined ? S.rng.int(1, 99999) : (Number(v) || v));
    sfx.buff(); render();
  }
  if (act === 'again') { S.screen = 'title'; render(); }
  if (act === 'end') endTurn();
  if (act === 'deck') { S.overlay = 'deck'; render(); }
  if (act === 'close-deck') { S.overlay = null; render(); }
  if (act === 'mute') { setMuted(!isMuted()); render(); }
  if (act === 'skip-reward' || act === 'leave') {
    S.message = 'Choose a glowing node to climb.';
    S.screen = 'map'; render();
  }
  if (act === 'back-shop') { S.screen = 'shop'; render(); }
  if (act === 'rest-heal') {
    healPlayer(Math.floor(S.maxHp * 0.3));
    S.message = 'Rested by the coals. Onward.';
    S.screen = 'map'; sfx.heal(); render();
  }
  if (act === 'rest-upgrade') { S.screen = 'upgrade'; render(); }
  if (act === 'buy-relic' && S.gold >= S.shop.relicPrice && !S.shop.relicSold) {
    S.gold -= S.shop.relicPrice; S.shop.relicSold = true;
    gainRelic(S.shop.relic); sfx.gold(); render();
  }
  if (act === 'buy-potion' && S.gold >= S.shop.potionPrice && !S.shop.potionSold) {
    if (gainPotion(S.shop.potion)) {
      S.gold -= S.shop.potionPrice; S.shop.potionSold = true; sfx.gold();
    }
    render();
  }
  if (act === 'remove-card' && S.gold >= 75 && !S.shop.removed) {
    S.gold -= 75; S.screen = 'remove'; render();
  }
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'm' || ev.key === 'M') { setMuted(!isMuted()); render(); }
  if (ev.key === 'd' || ev.key === 'D') {
    S.overlay = S.overlay === 'deck' ? null : 'deck'; render();
  }
  if (ev.key === 'Escape') { S.selected = -1; S.overlay = null; render(); }
  if (S.screen !== 'battle') return;
  if (ev.key === ' ') { ev.preventDefault(); endTurn(); }
  const n = Number(ev.key);
  if (n >= 1 && n <= 9 && S.battle.hand[n - 1]) playCard(n - 1);
});

// ---------- ember particles ----------
function embers() {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  let W; let H;
  const resize = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; };
  resize();
  addEventListener('resize', resize);
  const motes = Array.from({ length: 90 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.4,
    v: 0.0004 + Math.random() * 0.0012, sway: Math.random() * Math.PI * 2,
  }));
  const frame = (t) => {
    ctx.clearRect(0, 0, W, H);
    for (const m of motes) {
      m.y -= m.v;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const x = (m.x + Math.sin(t / 1600 + m.sway) * 0.008) * W;
      const glow = ctx.createRadialGradient(x, m.y * H, 0, x, m.y * H, m.r * 5);
      glow.addColorStop(0, 'rgba(255,190,90,0.85)');
      glow.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, m.y * H, m.r * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Boot: screenshot scenes take over when ?shot= is present.
const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  document.body.classList.add('shot');
  import('./shots.js').then((m) => m.setupShot(params.get('shot'), params.get('seed')));
} else {
  S.seed = Math.floor(Math.random() * 90000) + 1000;
  render();
}
embers();
