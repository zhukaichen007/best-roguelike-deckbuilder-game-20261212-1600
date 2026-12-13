// The card pool: every card the lantern-keeper can draft, with its rarity,
// cost and data-driven effects. Effect kinds are resolved in combat.js.
// fx entries: dmg, dmgAll, hits, block, draw, energy, venom, weak, exposed,
// str (strength), heal, thorns, exhaust (remove this card for the fight),
// discardDraw, dmgPerCard (damage per card in hand), blockPerFoe.
export const CARDS = [
  // --- starting deck ---
  { id: 'jab', name: 'Lantern Jab', cost: 1, type: 'Attack', rarity: 'common', glyph: '✦', hue: 38,
    text: 'Deal <b>6</b> damage.', fx: [{ k: 'dmg', v: 6 }],
    upText: 'Deal <b>9</b> damage.', upFx: [{ k: 'dmg', v: 9 }] },
  { id: 'brace', name: 'Brace the Hull', cost: 1, type: 'Skill', rarity: 'common', glyph: '⛨', hue: 205,
    text: 'Gain <b>5</b> Block.', fx: [{ k: 'block', v: 5 }],
    upText: 'Gain <b>8</b> Block.', upFx: [{ k: 'block', v: 8 }] },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'Skill', rarity: 'common', glyph: '♨', hue: 24,
    text: 'Gain <b>1</b> Energy. Exhaust.', fx: [{ k: 'energy', v: 1 }, { k: 'exhaust' }],
    upText: 'Gain <b>2</b> Energy. Exhaust.', upFx: [{ k: 'energy', v: 2 }, { k: 'exhaust' }] },

  // --- commons ---
  { id: 'sweep', name: 'Oar Sweep', cost: 1, type: 'Attack', rarity: 'common', glyph: '≋', hue: 190,
    text: 'Deal <b>4</b> damage to ALL enemies.', fx: [{ k: 'dmgAll', v: 4 }],
    upText: 'Deal <b>6</b> damage to ALL enemies.', upFx: [{ k: 'dmgAll', v: 6 }] },
  { id: 'hook', name: 'Gaff Hook', cost: 1, type: 'Attack', rarity: 'common', glyph: '⚓', hue: 210,
    text: 'Deal <b>7</b> damage. Apply <b>1</b> Weak.', fx: [{ k: 'dmg', v: 7 }, { k: 'weak', v: 1 }],
    upText: 'Deal <b>10</b> damage. Apply <b>2</b> Weak.', upFx: [{ k: 'dmg', v: 10 }, { k: 'weak', v: 2 }] },
  { id: 'salt', name: 'Salt in the Wound', cost: 1, type: 'Attack', rarity: 'common', glyph: '✧', hue: 150,
    text: 'Apply <b>4</b> Venom.', fx: [{ k: 'venom', v: 4 }],
    upText: 'Apply <b>6</b> Venom.', upFx: [{ k: 'venom', v: 6 }] },
  { id: 'net', name: 'Tangle Net', cost: 1, type: 'Skill', rarity: 'common', glyph: '⌘', hue: 160,
    text: 'Apply <b>2</b> Weak and <b>1</b> Exposed.', fx: [{ k: 'weak', v: 2 }, { k: 'exposed', v: 1 }],
    upText: 'Apply <b>3</b> Weak and <b>2</b> Exposed.', upFx: [{ k: 'weak', v: 3 }, { k: 'exposed', v: 2 }] },
  { id: 'shutter', name: 'Shutter the Flame', cost: 1, type: 'Skill', rarity: 'common', glyph: '◐', hue: 230,
    text: 'Gain <b>7</b> Block. Draw <b>1</b> card.', fx: [{ k: 'block', v: 7 }, { k: 'draw', v: 1 }],
    upText: 'Gain <b>10</b> Block. Draw <b>1</b> card.', upFx: [{ k: 'block', v: 10 }, { k: 'draw', v: 1 }] },
  { id: 'bellrope', name: 'Pull the Bell-Rope', cost: 2, type: 'Attack', rarity: 'common', glyph: '♪', hue: 45,
    text: 'Deal <b>11</b> damage.', fx: [{ k: 'dmg', v: 11 }],
    upText: 'Deal <b>15</b> damage.', upFx: [{ k: 'dmg', v: 15 }] },
  { id: 'doubleknot', name: 'Double Knot', cost: 1, type: 'Attack', rarity: 'common', glyph: '∞', hue: 175,
    text: 'Deal <b>3</b> damage <b>twice</b>.', fx: [{ k: 'hits', v: 3, n: 2 }],
    upText: 'Deal <b>4</b> damage <b>twice</b>.', upFx: [{ k: 'hits', v: 4, n: 2 }] },
  { id: 'ration', name: 'Salted Ration', cost: 1, type: 'Skill', rarity: 'common', glyph: '❧', hue: 95,
    text: 'Heal <b>5</b> HP. Exhaust.', fx: [{ k: 'heal', v: 5 }, { k: 'exhaust' }],
    upText: 'Heal <b>8</b> HP. Exhaust.', upFx: [{ k: 'heal', v: 8 }, { k: 'exhaust' }] },
  { id: 'tidepool', name: 'Tidepool Glance', cost: 0, type: 'Skill', rarity: 'common', glyph: '◎', hue: 185,
    text: 'Draw <b>2</b> cards. Exhaust.', fx: [{ k: 'draw', v: 2 }, { k: 'exhaust' }],
    upText: 'Draw <b>3</b> cards. Exhaust.', upFx: [{ k: 'draw', v: 3 }, { k: 'exhaust' }] },
  { id: 'barnacles', name: 'Barnacle Coat', cost: 1, type: 'Skill', rarity: 'common', glyph: '✿', hue: 140,
    text: 'Gain <b>4</b> Block and <b>3</b> Thorns.', fx: [{ k: 'block', v: 4 }, { k: 'thorns', v: 3 }],
    upText: 'Gain <b>6</b> Block and <b>5</b> Thorns.', upFx: [{ k: 'block', v: 6 }, { k: 'thorns', v: 5 }] },

  // --- uncommons ---
  { id: 'flare', name: 'Signal Flare', cost: 2, type: 'Attack', rarity: 'uncommon', glyph: '☀', hue: 30,
    text: 'Deal <b>9</b> damage to ALL enemies. Apply <b>1</b> Exposed to ALL.',
    fx: [{ k: 'dmgAll', v: 9 }, { k: 'exposedAll', v: 1 }],
    upText: 'Deal <b>12</b> damage to ALL enemies. Apply <b>1</b> Exposed to ALL.',
    upFx: [{ k: 'dmgAll', v: 12 }, { k: 'exposedAll', v: 1 }] },
  { id: 'undertow', name: 'Undertow', cost: 1, type: 'Attack', rarity: 'uncommon', glyph: '∿', hue: 200,
    text: 'Deal <b>5</b> damage. Gain Energy equal to half its cost back: gain <b>1</b> Energy.',
    fx: [{ k: 'dmg', v: 5 }, { k: 'energy', v: 1 }],
    upText: 'Deal <b>8</b> damage. Gain <b>1</b> Energy.', upFx: [{ k: 'dmg', v: 8 }, { k: 'energy', v: 1 }] },
  { id: 'oilskin', name: 'Oilskin Cloak', cost: 2, type: 'Power', rarity: 'uncommon', glyph: '♟', hue: 215,
    text: 'Gain <b>2</b> Strength. (Attacks deal +2.)', fx: [{ k: 'str', v: 2 }, { k: 'exhaust' }],
    upText: 'Gain <b>3</b> Strength.', upFx: [{ k: 'str', v: 3 }, { k: 'exhaust' }] },
  { id: 'venomtide', name: 'Venom Tide', cost: 2, type: 'Skill', rarity: 'uncommon', glyph: '☠', hue: 120,
    text: 'Apply <b>3</b> Venom to ALL enemies.', fx: [{ k: 'venomAll', v: 3 }],
    upText: 'Apply <b>5</b> Venom to ALL enemies.', upFx: [{ k: 'venomAll', v: 5 }] },
  { id: 'secondwind', name: 'Second Wind', cost: 1, type: 'Skill', rarity: 'uncommon', glyph: '༄', hue: 170,
    text: 'Discard your hand. Draw that many cards.', fx: [{ k: 'discardDraw' }],
    upText: 'Discard your hand. Draw that many <b>+1</b> cards.', upFx: [{ k: 'discardDraw', v: 1 }] },
  { id: 'harpoon', name: 'Whale Harpoon', cost: 2, type: 'Attack', rarity: 'uncommon', glyph: '➶', hue: 12,
    text: 'Deal <b>14</b> damage. Apply <b>2</b> Exposed.', fx: [{ k: 'dmg', v: 14 }, { k: 'exposed', v: 2 }],
    upText: 'Deal <b>18</b> damage. Apply <b>2</b> Exposed.', upFx: [{ k: 'dmg', v: 18 }, { k: 'exposed', v: 2 }] },
  { id: 'lighthouse', name: 'Lighthouse Stance', cost: 2, type: 'Skill', rarity: 'uncommon', glyph: '♜', hue: 48,
    text: 'Gain <b>6</b> Block per enemy. Draw <b>1</b> card.', fx: [{ k: 'blockPerFoe', v: 6 }, { k: 'draw', v: 1 }],
    upText: 'Gain <b>9</b> Block per enemy. Draw <b>1</b> card.', upFx: [{ k: 'blockPerFoe', v: 9 }, { k: 'draw', v: 1 }] },
  { id: 'mirrorcalm', name: 'Mirror Calm', cost: 1, type: 'Skill', rarity: 'uncommon', glyph: '◑', hue: 255,
    text: 'Gain <b>5</b> Block. Your next Attack deals <b>+5</b>.', fx: [{ k: 'block', v: 5 }, { k: 'nextBonus', v: 5 }],
    upText: 'Gain <b>7</b> Block. Your next Attack deals <b>+8</b>.', upFx: [{ k: 'block', v: 7 }, { k: 'nextBonus', v: 8 }] },
  { id: 'cinderstorm', name: 'Cinder Storm', cost: 2, type: 'Attack', rarity: 'uncommon', glyph: '✺', hue: 18,
    text: 'Deal <b>3</b> damage <b>3</b> times to a random enemy each hit.', fx: [{ k: 'hitsRandom', v: 3, n: 3 }],
    upText: 'Deal <b>4</b> damage <b>3</b> times to a random enemy each hit.', upFx: [{ k: 'hitsRandom', v: 4, n: 3 }] },
  { id: 'deepbreath', name: 'Deep Breath', cost: 0, type: 'Skill', rarity: 'uncommon', glyph: '◯', hue: 190,
    text: 'Gain <b>1</b> Energy. Draw <b>1</b> card. Exhaust.', fx: [{ k: 'energy', v: 1 }, { k: 'draw', v: 1 }, { k: 'exhaust' }],
    upText: 'Gain <b>1</b> Energy. Draw <b>2</b> cards. Exhaust.', upFx: [{ k: 'energy', v: 1 }, { k: 'draw', v: 2 }, { k: 'exhaust' }] },

  // --- rares ---
  { id: 'bellfall', name: 'Bellfall', cost: 3, type: 'Attack', rarity: 'rare', glyph: '♫', hue: 42,
    text: 'Deal <b>24</b> damage to ALL enemies.', fx: [{ k: 'dmgAll', v: 24 }],
    upText: 'Deal <b>32</b> damage to ALL enemies.', upFx: [{ k: 'dmgAll', v: 32 }] },
  { id: 'heartflame', name: 'Heart of the Flame', cost: 2, type: 'Power', rarity: 'rare', glyph: '♥', hue: 8,
    text: 'Gain <b>3</b> Strength and <b>4</b> Thorns.', fx: [{ k: 'str', v: 3 }, { k: 'thorns', v: 4 }, { k: 'exhaust' }],
    upText: 'Gain <b>4</b> Strength and <b>6</b> Thorns.', upFx: [{ k: 'str', v: 4 }, { k: 'thorns', v: 6 }, { k: 'exhaust' }] },
  { id: 'lastlight', name: 'Last Light', cost: 1, type: 'Attack', rarity: 'rare', glyph: '✟', hue: 52,
    text: 'Deal <b>4</b> damage for each card in your hand.', fx: [{ k: 'dmgPerCard', v: 4 }],
    upText: 'Deal <b>6</b> damage for each card in your hand.', upFx: [{ k: 'dmgPerCard', v: 6 }] },
  { id: 'tidalwall', name: 'Tidal Wall', cost: 2, type: 'Skill', rarity: 'rare', glyph: '▦', hue: 222,
    text: 'Gain <b>18</b> Block. Draw <b>2</b> cards.', fx: [{ k: 'block', v: 18 }, { k: 'draw', v: 2 }],
    upText: 'Gain <b>24</b> Block. Draw <b>2</b> cards.', upFx: [{ k: 'block', v: 24 }, { k: 'draw', v: 2 }] },
  { id: 'widowmaker', name: "Widow's Needle", cost: 2, type: 'Attack', rarity: 'rare', glyph: '†', hue: 285,
    text: 'Deal <b>10</b> damage. Venom on the target triggers <b>twice</b> now.',
    fx: [{ k: 'dmg', v: 10 }, { k: 'venomBurst', v: 2 }],
    upText: 'Deal <b>14</b> damage. Venom on the target triggers <b>twice</b> now.',
    upFx: [{ k: 'dmg', v: 14 }, { k: 'venomBurst', v: 2 }] },
  { id: 'openwater', name: 'Open Water', cost: 0, type: 'Skill', rarity: 'rare', glyph: '➤', hue: 195,
    text: 'Draw <b>3</b> cards. Gain <b>1</b> Energy. Exhaust.', fx: [{ k: 'draw', v: 3 }, { k: 'energy', v: 1 }, { k: 'exhaust' }],
    upText: 'Draw <b>4</b> cards. Gain <b>1</b> Energy. Exhaust.', upFx: [{ k: 'draw', v: 4 }, { k: 'energy', v: 1 }, { k: 'exhaust' }] },

  { id: 'gullcry', name: 'Gull Cry', cost: 1, type: 'Skill', rarity: 'common', glyph: '⌒', hue: 198,
    text: 'Apply <b>1</b> Weak to ALL enemies. Draw <b>1</b> card.', fx: [{ k: 'weakAll', v: 1 }, { k: 'draw', v: 1 }],
    upText: 'Apply <b>2</b> Weak to ALL enemies. Draw <b>1</b> card.', upFx: [{ k: 'weakAll', v: 2 }, { k: 'draw', v: 1 }] },
  { id: 'anchorfall', name: 'Anchorfall', cost: 2, type: 'Attack', rarity: 'uncommon', glyph: '⚓', hue: 222,
    text: 'Deal <b>12</b> damage. Gain <b>8</b> Block.', fx: [{ k: 'dmg', v: 12 }, { k: 'block', v: 8 }],
    upText: 'Deal <b>16</b> damage. Gain <b>11</b> Block.', upFx: [{ k: 'dmg', v: 16 }, { k: 'block', v: 11 }] },
  { id: 'dawnchorus', name: 'Dawn Chorus', cost: 2, type: 'Power', rarity: 'rare', glyph: '☼', hue: 36,
    text: 'Heal <b>8</b> HP. Gain <b>2</b> Strength. Draw <b>2</b> cards.', fx: [{ k: 'heal', v: 8 }, { k: 'str', v: 2 }, { k: 'draw', v: 2 }, { k: 'exhaust' }],
    upText: 'Heal <b>12</b> HP. Gain <b>3</b> Strength. Draw <b>2</b> cards.', upFx: [{ k: 'heal', v: 12 }, { k: 'str', v: 3 }, { k: 'draw', v: 2 }, { k: 'exhaust' }] },

  // --- curse (events can foist it on you; it clogs the hand) ---
  { id: 'silt', name: 'Silt in the Lamp', cost: 1, type: 'Curse', rarity: 'curse', glyph: '▓', hue: 260,
    text: 'Unplayable weight. At end of turn, lose <b>2</b> HP if this is in hand.',
    fx: [], upText: 'Unplayable weight.', upFx: [], unplayable: true },
];

export const cardById = (id) => CARDS.find((c) => c.id === id);
export const draftPool = () => CARDS.filter((c) => !['jab', 'brace', 'kindle', 'silt'].includes(c.id));

export function startingDeck() {
  return [
    ...Array.from({ length: 5 }, () => ({ id: 'jab', up: false })),
    ...Array.from({ length: 4 }, () => ({ id: 'brace', up: false })),
    { id: 'kindle', up: false },
  ];
}

// Relics: passive treasures. hook names are checked in combat.js / main.js.
export const RELICS = [
  { id: 'compass', name: 'Brass Compass', glyph: '✜', text: 'Start each fight with 8 Block.' },
  { id: 'wick', name: 'Everlit Wick', glyph: '♨', text: '+1 Energy on your first turn of each fight.' },
  { id: 'teapot', name: 'Tin Teapot', glyph: '♧', text: 'Heal 4 HP after every fight.' },
  { id: 'ledger', name: "Smuggler's Ledger", glyph: '▤', text: 'Gain 25% more gold. Shop prices −20%.' },
  { id: 'goggles', name: 'Diver Goggles', glyph: '◎', text: 'Draw 2 extra cards on your first turn.' },
  { id: 'anchor', name: 'Pocket Anchor', glyph: '⚓', text: 'Start each fight with 1 Strength.' },
  { id: 'heartwood', name: 'Heartwood Charm', glyph: '♥', text: '+14 Max HP (healed now).' },
  { id: 'bellclapper', name: 'Silver Clapper', glyph: '♪', text: 'Your first Attack each fight deals +8.' },
  { id: 'saltpouch', name: 'Salt Pouch', glyph: '✧', text: 'Enemies start each fight with 3 Venom.' },
  { id: 'secondlantern', name: 'Second Lantern', glyph: '☀', text: '+1 Energy every turn.' },
];
export const relicById = (id) => RELICS.find((r) => r.id === id);

export const POTIONS = [
  { id: 'ember', name: 'Ember Flask', glyph: '♨', text: 'Deal 12 damage to ALL enemies.' },
  { id: 'tonic', name: 'Brine Tonic', glyph: '✚', text: 'Heal 14 HP.' },
  { id: 'surge', name: 'Surge Draught', glyph: '⚡', text: 'Gain 2 Energy and draw 2 cards.' },
  { id: 'venomflask', name: 'Venom Flask', glyph: '☠', text: 'Apply 7 Venom to ALL enemies.' },
];
export const potionById = (id) => POTIONS.find((p) => p.id === id);
