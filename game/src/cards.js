// Emberfall Reliquary content tables: the card pool, foes, relics and potions.
// Card effects are data, not code: game.js interprets these fields, so a card
// is one line here and its upgraded form is the same line with `up` overrides.
// Fields: dmg, hits, block, draw, energy, heal, str, vuln, weak, poison,
// aoe (all foes), exhaust, selfDmg, gold, thorns, regen, dex, retainBlock.
export const CARDS = [
  // --- starter deck ---
  { id:'strike', name:'Ember Strike', type:'attack', rarity:'starter', cost:1, icon:'🗡️', dmg:6, up:{dmg:9} },
  { id:'guard', name:'Ashen Guard', type:'skill', rarity:'starter', cost:1, icon:'🛡️', block:5, up:{block:8} },
  { id:'kindle', name:'Kindle', type:'skill', rarity:'starter', cost:0, icon:'🔥', draw:1, energy:1, exhaust:true, up:{draw:2} },
  // --- common attacks ---
  { id:'cleave', name:'Cinder Cleave', type:'attack', rarity:'common', cost:1, icon:'🪓', dmg:8, up:{dmg:11} },
  { id:'twin', name:'Twin Sparks', type:'attack', rarity:'common', cost:1, icon:'✨', dmg:4, hits:2, up:{dmg:5} },
  { id:'sweep', name:'Hearth Sweep', type:'attack', rarity:'common', cost:1, icon:'🧹', dmg:5, aoe:true, up:{dmg:8} },
  { id:'lunge', name:'Relic Lunge', type:'attack', rarity:'common', cost:1, icon:'🏺', dmg:7, block:4, up:{dmg:10,block:6} },
  { id:'sting', name:'Venom Sting', type:'attack', rarity:'common', cost:1, icon:'🦂', dmg:4, poison:3, up:{dmg:6,poison:4} },
  { id:'sunder', name:'Sunder Sigil', type:'attack', rarity:'common', cost:1, icon:'💥', dmg:5, vuln:2, up:{dmg:8,vuln:3} },
  { id:'hexcut', name:'Hex Cut', type:'attack', rarity:'common', cost:1, icon:'🌙', dmg:5, weak:2, up:{dmg:8,weak:3} },
  { id:'reckless', name:'Reckless Pyre', type:'attack', rarity:'common', cost:0, icon:'☄️', dmg:7, selfDmg:2, up:{dmg:10} },
  { id:'flurry', name:'Glass Flurry', type:'attack', rarity:'common', cost:2, icon:'🪞', dmg:3, hits:4, up:{hits:5} },
  // --- common skills ---
  { id:'bulwark', name:'Stone Bulwark', type:'skill', rarity:'common', cost:1, icon:'🧱', block:8, up:{block:11} },
  { id:'foresee', name:'Foresee', type:'skill', rarity:'common', cost:1, icon:'🔮', block:4, draw:2, up:{block:7,draw:2} },
  { id:'secondwind', name:'Second Wind', type:'skill', rarity:'common', cost:1, icon:'🌬️', heal:5, exhaust:true, up:{heal:8} },
  { id:'tripwire', name:'Tripwire', type:'skill', rarity:'common', cost:1, icon:'🪤', weak:2, vuln:1, up:{weak:3,vuln:2} },
  { id:'miasma', name:'Miasma Vial', type:'skill', rarity:'common', cost:1, icon:'🧪', poison:4, aoe:true, up:{poison:6} },
  { id:'barbs', name:'Barb Ward', type:'skill', rarity:'common', cost:1, icon:'🌵', block:5, thorns:3, up:{block:7,thorns:5} },
  { id:'pilfer', name:'Pilfer', type:'skill', rarity:'common', cost:0, icon:'🪙', gold:12, exhaust:true, up:{gold:20} },
  // --- uncommon ---
  { id:'immolate', name:'Immolate', type:'attack', rarity:'uncommon', cost:2, icon:'🌋', dmg:14, aoe:true, up:{dmg:19} },
  { id:'execution', name:'Execution Bell', type:'attack', rarity:'uncommon', cost:2, icon:'🔔', dmg:16, up:{dmg:22} },
  { id:'siphon', name:'Soul Siphon', type:'attack', rarity:'uncommon', cost:1, icon:'👻', dmg:6, heal:4, up:{dmg:9,heal:6} },
  { id:'overcharge', name:'Overcharge', type:'skill', rarity:'uncommon', cost:0, icon:'⚡', energy:2, selfDmg:3, exhaust:true, up:{energy:3} },
  { id:'deepbreath', name:'Deep Breath', type:'skill', rarity:'uncommon', cost:1, icon:'🫧', draw:3, up:{draw:4} },
  { id:'ironpact', name:'Iron Pact', type:'skill', rarity:'uncommon', cost:2, icon:'⛓️', block:16, up:{block:21} },
  { id:'adrenal', name:'Adrenal Surge', type:'skill', rarity:'uncommon', cost:0, icon:'💉', energy:1, draw:1, exhaust:true, up:{energy:2} },
  { id:'plague', name:'Plague Hymn', type:'skill', rarity:'uncommon', cost:2, icon:'☠️', poison:7, aoe:true, up:{poison:10} },
  { id:'mirror', name:'Mirror Stance', type:'skill', rarity:'uncommon', cost:1, icon:'🪩', block:6, thorns:6, up:{block:9,thorns:9} },
  // --- powers ---
  { id:'emberheart', name:'Ember Heart', type:'power', rarity:'uncommon', cost:1, icon:'❤️‍🔥', str:2, up:{str:3} },
  { id:'nimble', name:'Nimble Fingers', type:'power', rarity:'uncommon', cost:1, icon:'🧤', dex:2, up:{dex:3} },
  { id:'regrowth', name:'Regrowth', type:'power', rarity:'uncommon', cost:1, icon:'🌱', regen:3, up:{regen:4} },
  { id:'aegis', name:'Aegis Litany', type:'power', rarity:'rare', cost:2, icon:'🏛️', retainBlock:true, block:6, up:{cost:1} },
  { id:'warform', name:'War Form', type:'power', rarity:'rare', cost:2, icon:'👹', str:4, up:{str:6} },
  // --- rare ---
  { id:'starfall', name:'Starfall', type:'attack', rarity:'rare', cost:3, icon:'🌠', dmg:11, hits:3, up:{dmg:14} },
  { id:'apocalypse', name:'Little Apocalypse', type:'attack', rarity:'rare', cost:3, icon:'🌑', dmg:26, aoe:true, exhaust:true, up:{dmg:34} },
  { id:'timeknot', name:'Time Knot', type:'skill', rarity:'rare', cost:1, icon:'⏳', energy:2, draw:2, exhaust:true, up:{draw:3} },
  { id:'phoenix', name:'Phoenix Tithe', type:'skill', rarity:'rare', cost:2, icon:'🦚', heal:14, str:1, exhaust:true, up:{heal:20,str:2} },
  { id:'glasscannon', name:'Glass Cannon', type:'attack', rarity:'rare', cost:2, icon:'🔭', dmg:24, vuln:2, up:{dmg:32} },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export function cardDef(instance) {
  const base = CARD_BY_ID[instance.id];
  return instance.up ? { ...base, ...base.up, up: base.up } : base;
}
export function cardText(d) {
  const parts = [];
  if (d.dmg) parts.push(`Deal <b>${d.dmg}</b>${d.hits > 1 ? ` damage <b>${d.hits}</b> times` : ' damage'}${d.aoe ? ' to <b>ALL</b> foes' : ''}.`);
  if (d.block) parts.push(`Gain <b>${d.block}</b> Block.`);
  if (d.poison) parts.push(`Apply <b>${d.poison}</b> Poison${d.aoe ? ' to ALL foes' : ''}.`);
  if (d.vuln) parts.push(`Apply <b>${d.vuln}</b> Vulnerable.`);
  if (d.weak) parts.push(`Apply <b>${d.weak}</b> Weak.`);
  if (d.str) parts.push(`Gain <b>${d.str}</b> Strength.`);
  if (d.dex) parts.push(`Gain <b>${d.dex}</b> Dexterity.`);
  if (d.regen) parts.push(`Gain <b>${d.regen}</b> Regeneration.`);
  if (d.thorns) parts.push(`Gain <b>${d.thorns}</b> Thorns this turn.`);
  if (d.retainBlock) parts.push('Block no longer expires.');
  if (d.draw) parts.push(`Draw <b>${d.draw}</b> card${d.draw > 1 ? 's' : ''}.`);
  if (d.energy) parts.push(`Gain <b>${d.energy}</b> Energy.`);
  if (d.heal) parts.push(`Heal <b>${d.heal}</b> HP.`);
  if (d.gold) parts.push(`Gain <b>${d.gold}</b> gold.`);
  if (d.selfDmg) parts.push(`Lose <b>${d.selfDmg}</b> HP.`);
  if (d.exhaust) parts.push('<i>Exhaust.</i>');
  return parts.join(' ');
}
export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push({ id: 'strike', up: false });
  for (let i = 0; i < 4; i++) deck.push({ id: 'guard', up: false });
  deck.push({ id: 'kindle', up: false });
  return deck;
}

// Foes: hp range, a move cycle the intent banner telegraphs one step ahead.
// Move kinds: hit (dmg x hits), guard (block), buff (str), hex (weak/vuln on you), drain.
export const FOES = {
  ashimp:   { name:'Ash Imp', icon:'👺', hp:[26,32], moves:[['hit',6],['hit',8],['guard',7],['hit',6]] },
  cultist:  { name:'Candle Cultist', icon:'🕯️', hp:[30,38], moves:[['buff',2],['hit',7],['hit',9],['hit',7]] },
  slime:    { name:'Slag Slime', icon:'🟢', hp:[34,42], moves:[['hit',7],['guard',9],['hit',10]] },
  wraith:   { name:'Ledger Wraith', icon:'👻', hp:[28,36], moves:[['hex',1],['hit',9],['hit',9],['guard',8]] },
  gargoyle: { name:'Roost Gargoyle', icon:'🦇', hp:[40,50], moves:[['guard',10],['hit',11],['hit',8,2]] },
  knight:   { name:'Rust Knight', icon:'♞', hp:[52,64], moves:[['hit',12],['guard',12],['buff',2],['hit',9,2]] },
  witch:    { name:'Moth Witch', icon:'🦋', hp:[44,54], moves:[['hex',1],['hit',11],['drain',8],['hit',13]] },
  golem:    { name:'Kiln Golem', icon:'🗿', hp:[70,86], moves:[['hit',15],['guard',14],['hit',10,2],['buff',3]] },
  // elites
  sentinel: { name:'Brass Sentinel', icon:'🤖', hp:[96,110], elite:true, moves:[['hit',14],['guard',16],['hit',9,3],['buff',3]] },
  harpy:    { name:'Cinder Harpy', icon:'🦅', hp:[82,94], elite:true, moves:[['hit',8,3],['hex',1],['hit',17],['guard',12]] },
  // the boss at the top of the map
  keeper:   { name:'The Reliquary Keeper', icon:'👑', hp:[190,190], boss:true,
              moves:[['buff',2],['hit',15],['guard',18],['hit',9,3],['hex',1],['hit',21],['drain',12]] },
};
export const RELICS = [
  { id:'lantern', icon:'🏮', name:'Ember Lantern', text:'Start each combat with 1 extra Energy on turn 1.' },
  { id:'anchor', icon:'⚓', name:'Sunken Anchor', text:'Start each combat with 10 Block.' },
  { id:'fang', icon:'🦷', name:'Glass Fang', text:'Your first attack each combat deals +6 damage.' },
  { id:'vial', icon:'🧴', name:'Bottomless Vial', text:'Heal 3 HP after every combat.' },
  { id:'coin', icon:'🪙', name:'Two-Headed Coin', text:'Gain 25% more gold from combat.' },
  { id:'glove', icon:'🧤', name:'Silk Glove', text:'Draw 1 extra card on turn 1.' },
  { id:'heart', icon:'🫀', name:'Second Heart', text:'+14 Max HP, heal 14.' },
  { id:'thorncrown', icon:'👑', name:'Thorn Crown', text:'Gain 2 Thorns at the start of each turn.' },
  { id:'lens', icon:'🔍', name:'Appraiser Lens', text:'Card rewards offer 4 choices instead of 3.' },
  { id:'boots', icon:'🥾', name:'Pilgrim Boots', text:'Rest sites also grant 40 gold.' },
  { id:'quill', icon:'🪶', name:'Phoenix Quill', text:'The first time you would die, survive at 12 HP.' },
  { id:'bell', icon:'🔔', name:'War Bell', text:'Gain 1 Strength at the start of each combat.' },
];
export const POTIONS = [
  { id:'fire', icon:'🔥', name:'Fire Potion', text:'Deal 18 damage to a foe.' },
  { id:'block', icon:'🧊', name:'Frost Potion', text:'Gain 14 Block.' },
  { id:'energy', icon:'⚡', name:'Spark Potion', text:'Gain 2 Energy.' },
  { id:'heal', icon:'🍯', name:'Honey Potion', text:'Heal 16 HP.' },
  { id:'draw', icon:'🃏', name:'Fate Potion', text:'Draw 3 cards.' },
];
export const EVENTS = [
  { icon:'⛲', title:'The Weeping Fountain', text:'Silver water pools in a cracked basin. It smells of rain and old coins.',
    choices:[
      { label:'Drink deep', detail:'Heal 18 HP', apply:'heal18' },
      { label:'Toss a coin, make a wish', detail:'Pay 30 gold, gain a relic', apply:'wish' },
      { label:'Walk on', detail:'Nothing happens', apply:'none' } ] },
  { icon:'📜', title:'A Shrine of Margins', text:'Every prayer here is written in the margin of another, older prayer.',
    choices:[
      { label:'Annotate your deck', detail:'Upgrade a random card', apply:'upgradeRandom' },
      { label:'Tear out a page', detail:'Remove a random card', apply:'removeRandom' },
      { label:'Leave it be', detail:'Nothing happens', apply:'none' } ] },
  { icon:'🎲', title:'The Gambler Ghost', text:'“One roll, traveller. The house is dead, but the dice remember.”',
    choices:[
      { label:'Roll the bone dice', detail:'50%: gain 90 gold, else lose 12 HP', apply:'gamble' },
      { label:'Decline politely', detail:'Nothing happens', apply:'none' } ] },
  { icon:'🌳', title:'The Hanging Garden', text:'Fruit glows faintly among black leaves, just out of easy reach.',
    choices:[
      { label:'Climb and feast', detail:'+6 Max HP, lose 6 HP', apply:'feast' },
      { label:'Gather fallen fruit', detail:'Gain a potion and 25 gold', apply:'fruit' } ] },
];
