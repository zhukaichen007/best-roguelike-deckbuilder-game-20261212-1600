// The drowned things that live in the tower. Each has an SVG silhouette kind
// (drawn in render.js), a health band, and a move list; combat.js picks the
// next move and shows it as the intent before it lands.
// Move kinds: hit (damage, optional n hits), block, buffStr, weak, venom,
// summon, heal, curse (adds Silt to your discard), charge (telegraphs a big hit).
export const ENEMIES = [
  { id: 'mote', name: 'Gutter Mote', kind: 'mote', hp: [16, 20], tier: 1,
    moves: [{ k: 'hit', v: 5, label: 'Nip' }, { k: 'hit', v: 7, label: 'Lunge' }, { k: 'block', v: 6, label: 'Curl up' }] },
  { id: 'crab', name: 'Ledger Crab', kind: 'crab', hp: [24, 30], tier: 1,
    moves: [{ k: 'hit', v: 6, label: 'Pinch' }, { k: 'block', v: 9, label: 'Shell up' }, { k: 'hit', v: 4, n: 2, label: 'Double pinch' }] },
  { id: 'jelly', name: 'Choir Jelly', kind: 'jelly', hp: [20, 25], tier: 1,
    moves: [{ k: 'venom', v: 2, label: 'Sting' }, { k: 'hit', v: 6, label: 'Drift slap' }, { k: 'weak', v: 1, label: 'Hymn of doubt' }] },
  { id: 'eel', name: 'Copper Eel', kind: 'eel', hp: [22, 27], tier: 1,
    moves: [{ k: 'hit', v: 3, n: 3, label: 'Static bites' }, { k: 'hit', v: 9, label: 'Coil strike' }, { k: 'buffStr', v: 2, label: 'Charge up' }] },
  { id: 'moth', name: 'Lamp Moth', kind: 'moth', hp: [18, 22], tier: 2,
    moves: [{ k: 'hit', v: 8, label: 'Wing buffet' }, { k: 'weak', v: 2, label: 'Dust cloud' }, { k: 'hit', v: 5, n: 2, label: 'Flutter flurry' }] },
  { id: 'keeper', name: 'Drowned Keeper', kind: 'keeper', hp: [38, 46], tier: 2,
    moves: [{ k: 'hit', v: 10, label: 'Oar swing' }, { k: 'block', v: 12, label: 'Raise shield' }, { k: 'hit', v: 13, label: 'Bell toll' }, { k: 'buffStr', v: 2, label: 'Remember rage' }] },
  { id: 'squid', name: 'Ink Squid', kind: 'squid', hp: [34, 42], tier: 2,
    moves: [{ k: 'venom', v: 3, label: 'Ink venom' }, { k: 'hit', v: 7, n: 2, label: 'Tentacle lash' }, { k: 'curse', label: 'Silt the lamp' }] },
  { id: 'brute', name: 'Ballast Brute', kind: 'brute', hp: [52, 62], tier: 3,
    moves: [{ k: 'hit', v: 14, label: 'Anchor drop' }, { k: 'charge', label: 'Heaves…' }, { k: 'hit', v: 22, label: 'CRUSH', afterCharge: true }, { k: 'block', v: 14, label: 'Settle' }] },
  { id: 'widow', name: 'Widow of the Stair', kind: 'widow', hp: [44, 52], tier: 3,
    moves: [{ k: 'venom', v: 4, label: 'Needle kiss' }, { k: 'hit', v: 6, n: 3, label: 'Thread storm' }, { k: 'heal', v: 10, label: 'Sip the dark' }, { k: 'weak', v: 2, label: 'Lullaby' }] },
  { id: 'choirmaster', name: 'Choirmaster', kind: 'keeper', hp: [58, 66], tier: 3, elite: true,
    moves: [{ k: 'summon', label: 'Call the choir' }, { k: 'hit', v: 12, label: 'Conducted strike' }, { k: 'buffStr', v: 3, label: 'Crescendo' }, { k: 'hit', v: 8, n: 2, label: 'Two-part harmony' }] },
  { id: 'leviathan', name: 'Harbour Leviathan', kind: 'leviathan', hp: [78, 88], tier: 3, elite: true,
    moves: [{ k: 'hit', v: 16, label: 'Jaw snap' }, { k: 'charge', label: 'Inhales the tide…' }, { k: 'hit', v: 26, label: 'TIDAL BITE', afterCharge: true }, { k: 'block', v: 16, label: 'Barnacle hide' }] },
  { id: 'bell', name: 'THE SUNKEN BELL', kind: 'bell', hp: [150, 150], tier: 4, boss: true,
    moves: [
      { k: 'hit', v: 13, label: 'First toll' },
      { k: 'summon', label: 'It rings for servants' },
      { k: 'hit', v: 8, n: 3, label: 'Triple toll' },
      { k: 'buffStr', v: 2, label: 'Resonance builds' },
      { k: 'charge', label: 'The clapper rises…' },
      { k: 'hit', v: 30, label: 'FINAL TOLL', afterCharge: true },
      { k: 'block', v: 20, label: 'Bronze skin' },
    ] },
];
export const enemyById = (id) => ENEMIES.find((e) => e.id === id);

// Encounter tables by depth: arrays of enemy-id groups.
export const ENCOUNTERS = {
  shallow: [['mote'], ['crab'], ['mote', 'mote'], ['jelly'], ['eel'], ['crab', 'mote']],
  mid: [['moth', 'jelly'], ['keeper'], ['squid'], ['eel', 'eel'], ['moth', 'moth'], ['keeper', 'mote']],
  deep: [['brute'], ['widow'], ['keeper', 'jelly'], ['squid', 'moth'], ['brute', 'mote'], ['widow', 'jelly']],
  elite: [['choirmaster'], ['leviathan'], ['brute', 'widow']],
};
