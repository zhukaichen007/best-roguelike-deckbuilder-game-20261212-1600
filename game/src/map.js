// The descent: 14 floors of branching rooms ending at the Sunken Bell.
// Each floor holds 2-4 rooms; every room links down to the nearest rooms on
// the next floor, so the road ahead is always readable and every route ends
// at the boss. Room kinds: battle, elite, rest, shop, event, treasure, boss.
export const NODE_META = {
  battle: { glyph: '⚔', label: 'Battle' },
  elite: { glyph: '♞', label: 'Elite' },
  rest: { glyph: '♨', label: 'Rest' },
  shop: { glyph: '⚖', label: 'Shop' },
  event: { glyph: '?', label: 'Mystery' },
  treasure: { glyph: '✦', label: 'Treasure' },
  boss: { glyph: '♫', label: 'THE BELL' },
  start: { glyph: '☀', label: 'You' },
};

export function generateMap(rng) {
  const FLOORS = 14;
  const rows = [];
  for (let f = 0; f < FLOORS; f++) {
    const count = f === 0 ? 3 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `f${f}n${i}`, floor: f, col: i,
        x: count === 1 ? 0.5 : 0.10 + (0.80 * i) / (count - 1) + (rng.next() - 0.5) * 0.05,
        type: 'battle', next: [], done: false,
      });
    }
    rows.push(row);
  }
  // Link each room to the 1-2 nearest rooms below it; then make sure every
  // room below has at least one way in.
  for (let f = 0; f < FLOORS - 1; f++) {
    for (const node of rows[f]) {
      const sorted = [...rows[f + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next = [sorted[0].id];
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const below of rows[f + 1]) {
      if (!rows[f].some((n) => n.next.includes(below.id))) {
        const nearest = [...rows[f]].sort((a, b) => Math.abs(a.x - below.x) - Math.abs(b.x - below.x))[0];
        nearest.next.push(below.id);
      }
    }
  }
  // Room kinds by depth, with guarantees: a rest before the boss, shops and
  // treasure sprinkled mid-descent, elites only once the deck can take it.
  for (let f = 0; f < FLOORS; f++) {
    for (const node of rows[f]) {
      if (f === 0) node.type = 'battle';
      else if (f === FLOORS - 1) node.type = rng.chance(0.7) ? 'rest' : 'shop';
      else {
        const roll = rng.next();
        if (f >= 4 && roll < 0.14) node.type = 'elite';
        else if (roll < 0.24) node.type = 'event';
        else if (roll < 0.33) node.type = 'rest';
        else if (roll < 0.41) node.type = 'shop';
        else if (roll < 0.47) node.type = 'treasure';
        else node.type = 'battle';
      }
    }
  }
  const boss = { id: 'boss', floor: FLOORS, col: 0, x: 0.5, type: 'boss', next: [], done: false };
  for (const node of rows[FLOORS - 1]) node.next = ['boss'];
  return { rows, boss, floors: FLOORS };
}

export function nodeById(map, id) {
  if (id === 'boss') return map.boss;
  for (const row of map.rows) for (const n of row) if (n.id === id) return n;
  return null;
}
export function depthBand(floor) {
  if (floor <= 4) return 'shallow';
  if (floor <= 9) return 'mid';
  return 'deep';
}
