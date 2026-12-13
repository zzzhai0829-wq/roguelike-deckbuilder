// The climb: a branching map of 15 floors ending at the Keeper. Each floor
// holds 2–4 rooms; edges link a room to the nearest rooms on the floor above,
// so every route reaches the boss but no two runs walk the same road.
export const NODE_KINDS = {
  battle:   { icon: '⚔️', label: 'Battle' },
  elite:    { icon: '💀', label: 'Elite' },
  rest:     { icon: '🔥', label: 'Rest' },
  shop:     { icon: '🛒', label: 'Shop' },
  event:    { icon: '❓', label: 'Mystery' },
  treasure: { icon: '💎', label: 'Treasure' },
  boss:     { icon: '👑', label: 'THE KEEPER' },
};
export const FLOORS = 15;
export function generateMap(rng) {
  const rows = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const isBoss = floor === FLOORS - 1;
    const count = isBoss ? 1 : floor === 0 ? 3 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      let kind = 'battle';
      if (isBoss) kind = 'boss';
      else if (floor === 0) kind = 'battle';
      else if (floor === FLOORS - 2) kind = rng.pick(['rest', 'rest', 'shop']);
      else if (floor === 7) kind = i === 0 ? 'treasure' : rng.pick(['battle', 'event', 'shop']);
      else kind = rng.weighted([['battle', 46], ['event', 16], ['elite', 13], ['rest', 12], ['shop', 13]]);
      row.push({
        id: `${floor}-${i}`, floor, index: i, kind,
        x: count === 1 ? 0.5 : 0.14 + (0.72 * i) / (count - 1) + rng.float() * 0.03 - 0.015,
        next: [], done: false,
      });
    }
    rows.push(row);
  }
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    for (const node of rows[floor]) {
      const above = [...rows[floor + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      const links = node.floor === FLOORS - 2 ? above : above.slice(0, rng.chance(0.55) ? 2 : 1);
      node.next = links.map(n => n.id);
    }
    // every room above must be reachable from somewhere below
    for (const up of rows[floor + 1]) {
      if (!rows[floor].some(n => n.next.includes(up.id))) {
        const nearest = [...rows[floor]].sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return rows;
}
export function nodeById(rows, id) {
  for (const row of rows) for (const n of row) if (n.id === id) return n;
  return null;
}
export function reachableIds(rows, currentId) {
  if (!currentId) return rows[0].map(n => n.id);
  const cur = nodeById(rows, currentId);
  return cur ? cur.next : [];
}
