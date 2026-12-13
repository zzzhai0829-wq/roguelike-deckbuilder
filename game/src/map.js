// Fifteen-floor branching map. Floor 0 is the entry fight, floor 13 a
// guaranteed rest, floor 14 the Keeper alone. Every node links upward to
// one or two nodes on the next floor, and every node is reachable from
// the floor below, so any route drawn on screen can really be walked.

export const FLOORS = 15;
export const NODE_META = {
  battle: { icon: '⚔️', label: 'Battle' },
  elite: { icon: '💀', label: 'Elite' },
  rest: { icon: '🔥', label: 'Rest' },
  shop: { icon: '🛒', label: 'Shop' },
  event: { icon: '❓', label: 'Mystery' },
  treasure: { icon: '💎', label: 'Treasure' },
  boss: { icon: '👑', label: 'Boss' },
};

function nodeType(rng, floor) {
  if (floor === 0) return 'battle';
  if (floor === FLOORS - 2) return 'rest';
  if (floor === FLOORS - 1) return 'boss';
  return rng.weighted([
    ['battle', 52], ['event', 14], ['elite', floor >= 4 ? 11 : 0],
    ['rest', 10], ['shop', 8], ['treasure', 5],
  ]);
}

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    const width = f === FLOORS - 1 ? 1 : f === 0 ? 3 : rng.int(3, 5);
    const row = [];
    for (let i = 0; i < width; i++) {
      row.push({
        id: `${f}-${i}`, floor: f, index: i,
        x: width === 1 ? 0.5 : 0.12 + (0.76 * i) / (width - 1) + rng.next() * 0.03,
        type: nodeType(rng, f), next: [], done: false,
      });
    }
    floors.push(row);
  }
  // Link upward: each node reaches the nearest one or two above; then any
  // orphan above is adopted by its nearest node below.
  for (let f = 0; f < FLOORS - 1; f++) {
    const below = floors[f];
    const above = floors[f + 1];
    for (const node of below) {
      const sorted = [...above].sort((a, b) =>
        Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.45)) node.next.push(sorted[1].id);
    }
    for (const up of above) {
      if (!below.some((n) => n.next.includes(up.id))) {
        const nearest = [...below].sort((a, b) =>
          Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  const byId = {};
  for (const row of floors) for (const n of row) byId[n.id] = n;
  return { floors, byId };
}

export function reachableIds(map, currentId) {
  if (!currentId) return map.floors[0].map((n) => n.id);
  return map.byId[currentId].next;
}
