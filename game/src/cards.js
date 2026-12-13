// The reliquary's contents as data: 39 cards, 11 foes, 12 relics,
// 5 potions and 4 events. The engine in game.js reads these tables;
// every card carries an `up` patch so all of them can be upgraded.

const C = (id, name, cost, type, rarity, icon, fx, up) =>
  ({ id, name, cost, type, rarity, icon, fx, up });

export const CARDS = [
  // Starter pair
  C('strike', 'Ember Strike', 1, 'attack', 'starter', '🗡️', { dmg: 6 }, { dmg: 9 }),
  C('guard', 'Cinder Guard', 1, 'skill', 'starter', '🛡️', { block: 5 }, { block: 8 }),
  // Attacks
  C('twinfangs', 'Twin Fangs', 1, 'attack', 'common', '🦷', { dmg: 4, hits: 2 }, { dmg: 5 }),
  C('cleave', 'Ashen Cleave', 1, 'attack', 'common', '🪓', { dmg: 8, aoe: true }, { dmg: 11 }),
  C('pommel', 'Pommel Tap', 1, 'attack', 'common', '🔨', { dmg: 5, draw: 1 }, { dmg: 7, draw: 2 }),
  C('venomdart', 'Venom Dart', 0, 'attack', 'common', '🎯', { dmg: 3, poison: 2 }, { dmg: 4, poison: 3 }),
  C('shoulder', 'Shoulder Check', 1, 'attack', 'common', '💥', { dmg: 7, vuln: 1 }, { dmg: 9, vuln: 2 }),
  C('ironwave', 'Iron Wave', 1, 'attack', 'common', '🌊', { dmg: 5, block: 5 }, { dmg: 7, block: 7 }),
  C('siphon', 'Siphon Cut', 1, 'attack', 'common', '🩸', { dmg: 6, heal: 2 }, { dmg: 8, heal: 3 }),
  C('reckless', 'Reckless Swing', 0, 'attack', 'common', '🌀', { dmg: 8, self: 2 }, { dmg: 11, self: 2 }),
  C('uppercut', 'Grave Uppercut', 2, 'attack', 'uncommon', '👊', { dmg: 13, weak: 1, vuln: 1 }, { dmg: 15, weak: 2, vuln: 2 }),
  C('flurry', 'Flurry of Coals', 1, 'attack', 'uncommon', '🔥', { dmg: 3, hits: 3 }, { dmg: 4 }),
  C('bodyslam', 'Bulwark Slam', 1, 'attack', 'uncommon', '🧱', { slam: true }, { cost: 0 }),
  C('headbutt', 'Relic Headbutt', 1, 'attack', 'uncommon', '💀', { dmg: 9, draw: 1 }, { dmg: 12, draw: 1 }),
  C('carnage', 'Carnage Bell', 2, 'attack', 'uncommon', '🔔', { dmg: 20, exhaust: true }, { dmg: 28 }),
  C('sever', 'Sever the Thread', 1, 'attack', 'uncommon', '✂️', { dmg: 10, weak: 2 }, { dmg: 13, weak: 2 }),
  C('immolate', 'Immolate', 2, 'attack', 'rare', '🌋', { dmg: 16, aoe: true, self: 3 }, { dmg: 21, self: 3 }),
  C('execution', 'Execution', 2, 'attack', 'rare', '⚔️', { dmg: 24 }, { dmg: 32 }),
  C('bludgeon', 'Cathedral Maul', 3, 'attack', 'rare', '⛪', { dmg: 32 }, { dmg: 42 }),
  C('reaper', 'Harvest Scythe', 2, 'attack', 'rare', '🌙', { dmg: 9, aoe: true, healPerHit: 2 }, { dmg: 11, healPerHit: 3 }),
  // Skills
  C('shrug', 'Shrug It Off', 1, 'skill', 'common', '🧥', { block: 8, draw: 1 }, { block: 11 }),
  C('trip', 'Tripwire', 0, 'skill', 'common', '🪤', { vuln: 2 }, { vuln: 3 }),
  C('blind', 'Ash in the Eyes', 0, 'skill', 'common', '🌫️', { weak: 2 }, { weak: 3 }),
  C('flex', 'Flex', 0, 'skill', 'common', '💪', { str: 2, exhaust: true }, { str: 4 }),
  C('bandage', 'Field Bandage', 1, 'skill', 'common', '🩹', { heal: 6, exhaust: true }, { heal: 10 }),
  C('survivor', 'Survivor', 1, 'skill', 'common', '🏕️', { block: 11 }, { block: 15 }),
  C('battletrance', 'Battle Trance', 0, 'skill', 'uncommon', '👁️', { draw: 3 }, { draw: 4 }),
  C('flamebarrier', 'Flame Barrier', 2, 'skill', 'uncommon', '🧱', { block: 12, thorns: 4 }, { block: 16, thorns: 6 }),
  C('secondwind', 'Second Wind', 1, 'skill', 'uncommon', '🍃', { block: 6, regen: 3 }, { block: 9, regen: 4 }),
  C('entrench', 'Entrench', 2, 'skill', 'uncommon', '🏰', { block: 14, retain: true }, { block: 18 }),
  C('catalyst', 'Catalyst Vial', 1, 'skill', 'uncommon', '🧪', { catalyst: true, exhaust: true }, { exhaust: false }),
  C('offering', 'Blood Offering', 0, 'skill', 'rare', { energy: 2, draw: 3, self: 6, exhaust: true }, { draw: 5 }),
  C('impervious', 'Impervious', 2, 'skill', 'rare', '💎', { block: 30, exhaust: true }, { block: 40 }),
  C('adrenaline', 'Adrenaline', 0, 'skill', 'rare', '⚡', { energy: 1, draw: 2, exhaust: true }, { energy: 2 }),
  // Powers
  C('inflame', 'Inflame', 1, 'power', 'uncommon', '🔥', { str: 2 }, { str: 3 }),
  C('footwork', 'Footwork', 1, 'power', 'uncommon', '👟', { dex: 2 }, { dex: 3 }),
  C('noxious', 'Noxious Fumes', 1, 'power', 'uncommon', '☠️', { fumes: 2 }, { fumes: 3 }),
  C('brimstone', 'Brimstone Heart', 2, 'power', 'rare', '❤️‍🔥', { str: 3, regen: 2 }, { str: 4, regen: 3 }),
  C('barricade', 'Barricade', 3, 'power', 'rare', '🚧', { retain: true, block: 6 }, { cost: 2 }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard', 'twinfangs'];

export function cardFx(card, upgraded) {
  return upgraded ? { ...card.fx, ...card.up } : { ...card.fx };
}
export function cardCost(card, upgraded) {
  return upgraded && card.up.cost !== undefined ? card.up.cost : card.cost;
}

export function describeCard(card, upgraded) {
  const fx = cardFx(card, upgraded);
  const parts = [];
  if (fx.slam) parts.push('Deal damage equal to your Block.');
  if (fx.dmg) parts.push(`Deal ${fx.dmg} damage${fx.hits > 1 ? ` ${fx.hits} times` : ''}${fx.aoe ? ' to ALL enemies' : ''}.`);
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.poison) parts.push(`Apply ${fx.poison} Poison.`);
  if (fx.catalyst) parts.push('Double an enemy\'s Poison.');
  if (fx.vuln) parts.push(`Apply ${fx.vuln} Vulnerable.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak.`);
  if (fx.str) parts.push(`Gain ${fx.str} Strength.`);
  if (fx.dex) parts.push(`Gain ${fx.dex} Dexterity.`);
  if (fx.thorns) parts.push(`Gain ${fx.thorns} Thorns.`);
  if (fx.regen) parts.push(`Gain ${fx.regen} Regen.`);
  if (fx.fumes) parts.push(`At turn start, apply ${fx.fumes} Poison to ALL enemies.`);
  if (fx.retain) parts.push('Block is not removed at turn start.');
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.healPerHit) parts.push(`Heal ${fx.healPerHit} HP per enemy hit.`);
  if (fx.self) parts.push(`Lose ${fx.self} HP.`);
  if (fx.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

const M = {
  hit: (dmg, hits = 1) => ({ kind: 'attack', dmg, hits }),
  guard: (block) => ({ kind: 'block', block }),
  rage: (str) => ({ kind: 'buff', str }),
  hex: (fx) => ({ kind: 'hex', ...fx }),
};

export const ENEMIES = [
  { id: 'cultist', name: 'Ember Cultist', icon: '🕯️', tier: 'normal', hp: [48, 54], moves: [M.rage(3), M.hit(6), M.hit(6), M.hit(8)] },
  { id: 'jawworm', name: 'Jaw Worm', icon: '🐛', tier: 'normal', hp: [40, 44], moves: [M.hit(7), M.guard(5), M.hit(11), M.rage(2)] },
  { id: 'louse', name: 'Cinder Louse', icon: '🪲', tier: 'normal', hp: [24, 28], moves: [M.hit(5), M.hit(6), M.guard(4)] },
  { id: 'slime', name: 'Acid Slime', icon: '🫠', tier: 'normal', hp: [28, 34], moves: [M.hit(7), M.hex({ weak: 1 }), M.hit(10)] },
  { id: 'sentry', name: 'Rust Sentry', icon: '🤖', tier: 'normal', hp: [38, 42], moves: [M.hit(4, 2), M.guard(8), M.hit(9)] },
  { id: 'acolyte', name: 'Hex Acolyte', icon: '🧙', tier: 'normal', hp: [34, 40], moves: [M.hex({ vuln: 1 }), M.hit(8), M.hex({ poison: 3 }), M.hit(6, 2)] },
  { id: 'knight', name: 'Rust Knight', icon: '♞', tier: 'normal', hp: [52, 58], moves: [M.hit(9), M.guard(10), M.hit(5, 2), M.rage(2)] },
  { id: 'brute', name: 'Grave Brute', icon: '👹', tier: 'elite', hp: [82, 88], moves: [M.hit(12), M.hit(6, 2), M.rage(3), M.hit(16)] },
  { id: 'warden', name: 'Thorn Warden', icon: '🌵', tier: 'elite', hp: [74, 80], moves: [M.guard(14), M.hit(10), M.hex({ weak: 2 }), M.hit(7, 2)] },
  { id: 'shade', name: 'Mirror Shade', icon: '👻', tier: 'elite', hp: [66, 72], moves: [M.hex({ vuln: 2 }), M.hit(9, 2), M.guard(12), M.hit(18)] },
  { id: 'keeper', name: 'The Reliquary Keeper', icon: '👑', tier: 'boss', hp: [190, 190],
    moves: [M.hit(11, 3), M.guard(18), M.rage(3), M.hex({ weak: 2, vuln: 1 }), M.hit(24), M.hit(8, 3)] },
];

export const RELICS = [
  { id: 'emberheart', name: 'Ember Heart', icon: '❤️‍🔥', text: '+10 Max HP. Heal 10 now.' },
  { id: 'ironboots', name: 'Iron Boots', icon: '🥾', text: 'Start each combat with 8 Block.' },
  { id: 'warbanner', name: 'War Banner', icon: '🚩', text: 'Start each combat with 1 Strength.' },
  { id: 'swiftquill', name: 'Swift Quill', icon: '🪶', text: 'Draw 1 extra card on turn 1.' },
  { id: 'bloodvial', name: 'Blood Vial', icon: '🩸', text: 'Heal 2 HP at combat start.' },
  { id: 'thorncrown', name: 'Thorn Crown', icon: '🌿', text: 'Start each combat with 3 Thorns.' },
  { id: 'goldtooth', name: 'Gold Tooth', icon: '🦷', text: 'Gain 25% more gold from battles.' },
  { id: 'lantern', name: 'Reliquary Lantern', icon: '🏮', text: '+1 Energy on turn 1 of each combat.' },
  { id: 'venomring', name: 'Venom Ring', icon: '💍', text: 'Your attacks apply 1 Poison.' },
  { id: 'phoenix', name: 'Phoenix Ash', icon: '🐦‍🔥', text: 'Once per run, revive at 30% HP instead of dying.' },
  { id: 'miser', name: 'Miser\'s Purse', icon: '👛', text: 'Gain 75 gold now.' },
  { id: 'anchor', name: 'Sunken Anchor', icon: '⚓', text: 'Block is retained at half value each turn.' },
];

export const POTIONS = [
  { id: 'heal', name: 'Ember Draught', icon: '🧴', text: 'Heal 20 HP.' },
  { id: 'energy', name: 'Spark Tonic', icon: '⚡', text: 'Gain 2 Energy.' },
  { id: 'strength', name: 'Giant\'s Brew', icon: '🍺', text: 'Gain 2 Strength this combat.' },
  { id: 'block', name: 'Stone Skin Oil', icon: '🪨', text: 'Gain 12 Block.' },
  { id: 'poison', name: 'Plague Flask', icon: '☣️', text: 'Apply 8 Poison to ALL enemies.' },
];

export const EVENTS = [
  { id: 'shrine', name: 'Shrine of Coals', icon: '⛩️',
    text: 'A shrine of banked coals breathes in the dark. An offering bowl waits, black with old ash.',
    choices: ['Offer 8 HP — gain a relic', 'Pray — heal 12 HP', 'Walk away'] },
  { id: 'font', name: 'The Gilded Font', icon: '⛲',
    text: 'Molten gold circles a stone font. Coins from a hundred dead climbers glint under the surface.',
    choices: ['Drink deep — gain 90 gold, lose 6 Max HP', 'Scoop a handful — gain 35 gold', 'Leave it'] },
  { id: 'forge', name: 'Abandoned Forge', icon: '⚒️',
    text: 'The forge is cold but the anvil remembers. Your blade hums faintly near the quench barrel.',
    choices: ['Reforge — upgrade a random card', 'Melt a card down — remove a random card', 'Leave'] },
  { id: 'mirror', name: 'Mirror of Ash', icon: '🪞',
    text: 'Your reflection wears a crown of cinders and a deck you do not recognize. It smiles first.',
    choices: ['Step through — duplicate your rarest card', 'Shatter it — gain a potion and 40 gold', 'Back away'] },
];
