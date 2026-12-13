// Lanternfall — a roguelike deckbuilder. You are the last lantern-keeper,
// descending a drowned bell-tower floor by floor: draft cards after every
// fight, gather relics, rest, trade, gamble on strange rooms, and silence
// the Sunken Bell at the bottom. This file owns the run state and screens;
// combat.js resolves fights, map.js builds the descent, render.js draws.
import { CARDS, cardById, draftPool, startingDeck, RELICS, relicById, POTIONS, potionById } from './cards.js';
import { ENCOUNTERS } from './enemies.js';
import { generateMap, nodeById, depthBand, NODE_META } from './map.js';
import { startCombat, playCard, usePotion, enemyPhase, beginPlayerTurn, cardNeedsTarget } from './combat.js';
import { artSvg, cardHtml, hpBar, playerBadges, foeHtml, topbarHtml } from './render.js';
import { makeRng, seedFromUrl } from './rng.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const statusEl = document.getElementById('status');
let G = null;
let busy = false; // true while the enemy phase animates

function newRun(seed) {
  const rng = makeRng(seed);
  G = {
    seed, rng, screen: 'title', hp: 72, maxHp: 72, gold: 60,
    deck: startingDeck(), relics: [], potions: [null, null],
    map: generateMap(rng), at: null, floorLabel: '—',
    combat: null, selected: -1, log: '', overlay: null,
    reward: null, shop: null, event: null, restMode: null, muted: isMuted(),
    stats: { fights: 0, cardsDrafted: 0, goldEarned: 0, floors: 0 },
    nodeType: null,
  };
  return G;
}

function say(text) { statusEl.textContent = text; }
function logLine(events) {
  const lines = (events || []).filter((e) => e.log).map((e) => e.log);
  if (lines.length) { G.log = lines[lines.length - 1]; say(G.log); }
}
function spawnFloats(events) {
  for (const e of events || []) {
    if (!e.text || !e.who) continue;
    const host = e.who === 'player'
      ? document.getElementById('player-fighter')
      : document.getElementById(`foe-${G.combat.foes.indexOf(e.who)}`);
    if (!host) continue;
    const el = document.createElement('div');
    el.className = `floatnum ${e.cls || ''}`;
    el.textContent = e.text;
    el.style.left = `${38 + Math.random() * 26}%`;
    el.style.top = `${18 + Math.random() * 22}%`;
    host.appendChild(el);
    setTimeout(() => el.remove(), 1050);
    host.classList.add('hit');
    setTimeout(() => host.classList.remove('hit'), 400);
  }
}
function gainGold(n) {
  const total = Math.round(n * (G.relics.includes('ledger') ? 1.25 : 1));
  G.gold += total; G.stats.goldEarned += total;
  return total;
}
function randomRelic() {
  const pool = RELICS.filter((r) => !G.relics.includes(r.id));
  return pool.length ? G.rng.pick(pool) : null;
}
function grantRelic(relic) {
  if (!relic || G.relics.includes(relic.id)) return;
  G.relics.push(relic.id);
  if (relic.id === 'heartwood') { G.maxHp += 14; G.hp += 14; }
}
function draftChoices(n = 3, rareBoost = 0) {
  const pool = draftPool();
  const picks = [];
  let guard = 0;
  while (picks.length < n && guard++ < 200) {
    const roll = G.rng.next();
    const rarity = roll < 0.08 + rareBoost ? 'rare' : roll < 0.42 + rareBoost ? 'uncommon' : 'common';
    const card = G.rng.pick(pool.filter((c) => c.rarity === rarity));
    if (!picks.includes(card.id)) picks.push(card.id);
  }
  return picks;
}

// ---------- entering rooms ----------
function enterNode(node) {
  G.at = node.id;
  G.nodeType = node.type;
  G.floorLabel = node.type === 'boss' ? 'The Bottom' : `${node.floor + 1} / 15`;
  G.stats.floors = Math.max(G.stats.floors, node.floor + 1);
  G.selected = -1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const band = node.type === 'elite' ? 'elite' : depthBand(node.floor);
    const group = node.type === 'boss' ? ['bell'] : G.rng.pick(ENCOUNTERS[band]);
    const scale = node.type === 'boss' ? 0 : Math.floor(node.floor * 1.1);
    startCombat(G, group, scale);
    G.stats.fights += 1;
    G.screen = 'combat';
    G.log = node.type === 'boss'
      ? 'The Sunken Bell turns its bronze face toward your light.'
      : `Something stirs on floor ${node.floor + 1}…`;
    sfx.bell();
  } else if (node.type === 'rest') { G.screen = 'rest'; G.restMode = null; }
  else if (node.type === 'shop') { openShop(); }
  else if (node.type === 'event') { openEvent(); }
  else if (node.type === 'treasure') {
    const relic = randomRelic();
    const gold = gainGold(G.rng.int(35, 60));
    grantRelic(relic);
    G.reward = { title: 'A drowned strongbox', gold, cards: [], relic, potion: null, treasure: true };
    G.screen = 'reward';
    sfx.gold();
  }
  render();
}

function finishNode() {
  const node = nodeById(G.map, G.at);
  if (node) node.done = true;
  G.screen = 'map';
  G.combat = null; G.reward = null; G.shop = null; G.event = null;
  render();
}

function combatWon() {
  if (G.relics.includes('teapot')) G.hp = Math.min(G.maxHp, G.hp + 4);
  if (G.nodeType === 'boss') {
    G.screen = 'win';
    sfx.win();
    render();
    return;
  }
  const elite = G.nodeType === 'elite';
  const gold = gainGold(elite ? G.rng.int(55, 80) : G.rng.int(18, 34));
  const relic = elite ? randomRelic() : null;
  grantRelic(relic);
  let potion = null;
  if (G.rng.chance(0.35)) {
    const slot = G.potions.indexOf(null);
    if (slot >= 0) { potion = G.rng.pick(POTIONS); G.potions[slot] = potion.id; }
  }
  G.reward = {
    title: elite ? 'The elite sinks. Spoils!' : 'Victory — the way down is clear',
    gold, cards: draftChoices(3, elite ? 0.14 : 0), relic, potion,
  };
  G.screen = 'reward';
  sfx.gold();
  render();
}

function afterCombatCheck() {
  if (!G.combat || !G.combat.over) return false;
  busy = true;
  setTimeout(() => {
    busy = false;
    if (G.combat.won) combatWon();
    else { G.screen = 'lose'; sfx.lose(); render(); }
  }, 900);
  render();
  return true;
}

// ---------- combat actions ----------
function tryPlay(handIndex, targetIndex = null) {
  if (busy || G.screen !== 'combat' || !G.combat || G.combat.over) return;
  const inst = G.combat.hand[handIndex];
  if (!inst) return;
  const def = cardById(inst.id);
  if (def.unplayable) { G.log = 'Silt cannot be played — it only weighs the hand down.'; render(); return; }
  if (def.cost > G.combat.energy) { G.log = `Not enough Energy for ${def.name} (needs ${def.cost}).`; render(); return; }
  const living = G.combat.foes.filter((f) => f.hp > 0);
  if (cardNeedsTarget(inst) && living.length > 1 && targetIndex === null) {
    G.selected = G.selected === handIndex ? -1 : handIndex;
    G.log = `Choose a target for ${def.name}.`;
    sfx.click();
    render();
    return;
  }
  const target = targetIndex !== null ? G.combat.foes[targetIndex] : living[0];
  const events = playCard(G, handIndex, target);
  if (!events) return;
  G.selected = -1;
  sfx.play();
  if (events.some((e) => e.text && e.text.startsWith('-'))) sfx.hit();
  logLine(events);
  render();
  spawnFloats(events);
  afterCombatCheck();
}

function endTurn() {
  if (busy || G.screen !== 'combat' || !G.combat || G.combat.over) return;
  busy = true;
  G.selected = -1;
  sfx.turn();
  const events = enemyPhase(G);
  logLine(events);
  if (events.some((e) => e.who === 'player' && e.cls === 'hurt')) sfx.hurt();
  render();
  spawnFloats(events);
  if (afterCombatCheck()) return;
  setTimeout(() => {
    const turnEvents = beginPlayerTurn(G);
    logLine(turnEvents);
    busy = false;
    sfx.draw();
    render();
    spawnFloats(turnEvents);
    afterCombatCheck();
  }, 750);
}

// ---------- shop / rest / events ----------
function price(base) { return Math.round(base * (G.relics.includes('ledger') ? 0.8 : 1)); }
function openShop() {
  const relic = randomRelic();
  G.shop = {
    cards: draftChoices(3, 0.1).map((id) => ({
      id, sold: false,
      price: price({ common: 45, uncommon: 75, rare: 130 }[cardById(id).rarity] + G.rng.int(-6, 10)),
    })),
    relic: relic ? { id: relic.id, price: price(150), sold: false } : null,
    potion: { id: G.rng.pick(POTIONS).id, price: price(40), sold: false },
    removePrice: price(75), removed: false, removing: false,
  };
  G.screen = 'shop';
}

const EVENTS = [
  {
    id: 'shrine', title: 'A Shrine of Salt',
    text: 'A niche in the wall holds a bowl of white salt and a hundred tiny carved boats. The water here is perfectly still.',
    choices: [
      { label: 'Leave an offering — <b>pay 30 gold, gain a relic</b>', can: () => G.gold >= 30,
        apply: () => { G.gold -= 30; const r = randomRelic(); grantRelic(r); return r ? `The salt sighs. You take the ${r.name}.` : 'The salt sighs. Nothing more to give.'; } },
      { label: 'Drink from the bowl — <b>heal 18 HP</b>',
        apply: () => { G.hp = Math.min(G.maxHp, G.hp + 18); return 'It tastes of summers you never lived. You feel mended.'; } },
      { label: 'Walk on', apply: () => 'The boats watch you go.' },
    ],
  },
  {
    id: 'gambler', title: 'The Drowned Gambler',
    text: 'A figure in a rotted evening coat shuffles bone dice on a ledge. "One roll, keeper. The tower loves a wager."',
    choices: [
      { label: 'Bet <b>40 gold</b> — win <b>100</b> or lose the stake', can: () => G.gold >= 40,
        apply: () => { if (G.rng.chance(0.5)) { G.gold += 60; return 'Bones clatter: a pair of lanterns. He pays, grinning.'; } G.gold -= 40; return 'Bones clatter: two bells. He sweeps your gold into the dark.'; } },
      { label: 'Ask about the Bell instead',
        apply: () => '"It rings when it is hungry," he says. "Bring Block for the Final Toll, and hit it before it builds Resonance." Wise words.' },
      { label: 'Walk on', apply: () => 'His dice keep clattering behind you.' },
    ],
  },
  {
    id: 'library', title: 'The Sunken Library',
    text: 'Shelves of swollen books lean in the current. One volume is dry, warm, and humming faintly.',
    choices: [
      { label: 'Read the warm book — <b>add a random rare card</b> to your deck',
        apply: () => { const c = G.rng.pick(draftPool().filter((x) => x.rarity === 'rare')); G.deck.push({ id: c.id, up: false }); return `The pages teach you ${c.name}.`; } },
      { label: 'Study the marginalia — <b>upgrade a random card</b>',
        apply: () => { const pool = G.deck.filter((c) => !c.up); if (!pool.length) return 'Every page is already known by heart.'; const c = G.rng.pick(pool); c.up = true; return `${cardById(c.id).name} sharpens in your mind.`; } },
      { label: 'Walk on', apply: () => 'The humming fades.' },
    ],
  },
  {
    id: 'wreck', title: 'A Wrecked Skiff',
    text: 'A little boat is wedged in the stairwell, its hold full of lamp oil — and something pale curled around the mast.',
    choices: [
      { label: 'Loot the hold — <b>gain 70 gold</b>, but take a <b>Silt</b> curse into your deck',
        apply: () => { gainGold(70); G.deck.push({ id: 'silt', up: false }); return 'Riches, and grit in the lamp. A fair trade?'; } },
      { label: 'Burn the wreck for light — <b>heal 10 HP</b> and gain a potion',
        apply: () => { G.hp = Math.min(G.maxHp, G.hp + 10); const s = G.potions.indexOf(null); if (s >= 0) G.potions[s] = G.rng.pick(POTIONS).id; return 'Warmth, for a while. The pale thing slips away.'; } },
      { label: 'Walk on', apply: () => 'Best not to wake it.' },
    ],
  },
  {
    id: 'mirror', title: 'A Mirror of Still Water',
    text: 'The flooded landing is glass-flat. Your reflection is holding its lantern in the other hand, and smiling a half-second late.',
    choices: [
      { label: 'Trade reflections — <b>lose 8 HP, gain +1 Energy relic</b> if one remains',
        apply: () => { G.hp -= 8; const r = randomRelic(); grantRelic(r); return r ? `Your reflection winks. You carry away the ${r.name}.` : 'Your reflection winks, and keeps the change.'; } },
      { label: 'Shatter the surface — <b>remove a random card</b> from your deck',
        apply: () => { const i = G.rng.int(0, G.deck.length - 1); const [gone] = G.deck.splice(i, 1); return `Ripples take ${cardById(gone.id).name} away. The deck feels lighter.`; } },
      { label: 'Walk on', apply: () => 'It is still smiling as you leave.' },
    ],
  },
];
function openEvent() {
  G.event = { def: G.rng.pick(EVENTS), result: null };
  G.screen = 'event';
}

// ---------- screens ----------
function titleScreen() {
  return `<div class="screen">
    <div class="lantern-hero" aria-hidden="true">🏮</div>
    <h1 class="title">Lanternfall</h1>
    <p class="subtitle">The bell-tower drowned a hundred years ago, but the Sunken Bell
    still tolls at the bottom — and every toll pulls the tide higher. You are the last
    lantern-keeper. Descend fifteen floors, build your deck from what the water gives up,
    and silence it.</p>
    <button type="button" class="bigbtn" data-action="start">Begin the descent ⬇</button>
    <button type="button" class="ghostbtn" data-action="howto">How to play</button>
    <p class="subtitle" style="font-size:15px;margin-top:16px">Run seed ${G.seed} · a roguelike deckbuilder · keyboard &amp; mouse</p>
  </div>`;
}
function howtoScreen() {
  return `<div class="screen"><div class="howto">
    <h2>How to play</h2>
    <ul>
      <li><b>The descent:</b> pick a glowing room on the map each floor — battles, elites, rests, shops, mysteries, treasure — down to the Sunken Bell on floor 15. Death ends the run.</li>
      <li><b>Combat:</b> you have <span class="keys">3 Energy</span> and draw 5 cards each turn. Click a card to play it; attacks ask for a target when several enemies stand. Keys <span class="keys">1–9</span> pick cards, <span class="keys">Space</span> ends the turn.</li>
      <li><b>Intents:</b> the banner over each enemy says exactly what it will do next turn. Block absorbs damage and fades at the start of your turn.</li>
      <li><b>Statuses:</b> <b>Venom</b> ticks through Block, <b>Weak</b> cuts attack damage by a quarter, <b>Exposed</b> makes hits land half again as hard, <b>Strength</b> adds to every hit, <b>Thorns</b> bite back.</li>
      <li><b>Build:</b> after each fight, draft 1 of 3 cards (or skip). Elites and treasure grant relics. Rest to heal or upgrade a card; shops sell cards, relics, potions and card removal. <span class="keys">D</span> views your deck, <span class="keys">M</span> mutes.</li>
    </ul>
    <button type="button" class="bigbtn" data-action="start">Begin the descent ⬇</button>
  </div></div>`;
}

function mapScreen() {
  const { rows, boss, floors } = G.map;
  const all = [...rows.flat(), boss];
  const pos = (n) => ({ x: n.x * 100, y: 96 - (n.floor / floors) * 92 });
  const at = G.at ? nodeById(G.map, G.at) : null;
  const open = new Set(at ? at.next : rows[0].map((n) => n.id));
  const lines = [];
  for (const n of all) {
    for (const id of n.next) {
      const m = nodeById(G.map, id);
      const a = pos(n); const b = pos(m);
      const live = at && n.id === at.id;
      lines.push(`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${live ? '#ffd27a' : '#3d6b74'}" stroke-width="${live ? 0.7 : 0.4}" stroke-dasharray="1.6 1.2" opacity="${n.done || live ? 0.95 : 0.55}"/>`);
    }
  }
  const nodes = all.map((n) => {
    const p = pos(n);
    const meta = NODE_META[n.type];
    const cls = ['node', n.type === 'boss' ? 'boss' : '', n.done ? 'done' : '',
      at && n.id === at.id ? 'here' : '', open.has(n.id) ? 'open' : ''].join(' ');
    return `<button type="button" class="${cls}" style="left:${p.x}%;top:${p.y}%"
      data-action="node" data-arg="${n.id}" ${open.has(n.id) ? '' : 'disabled'}
      title="${meta.label} — floor ${n.floor + 1}">${n.done ? '✓' : meta.glyph}${open.has(n.id) || n.type === 'boss' ? `<span class="nlabel">${meta.label}</span>` : ''}</button>`;
  }).join('');
  return `<div id="mapwrap">
    <h2>The Drowned Tower</h2>
    <p id="maphint">${at ? 'Choose your next room — every road ends at the Bell.' : 'Choose a room on the first floor to begin.'}</p>
    <div id="mapbox"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join('')}</svg>${nodes}</div>
    <div class="legend"><span>⚔ Battle</span><span>♞ Elite (relic)</span><span>♨ Rest</span><span>⚖ Shop</span><span>? Mystery</span><span>✦ Treasure</span><span>♫ The Sunken Bell</span></div>
  </div>`;
}

function combatScreen() {
  const c = G.combat;
  const targetable = G.selected >= 0;
  const hand = c.hand.map((inst, i) => {
    const def = cardById(inst.id);
    const mid = (c.hand.length - 1) / 2;
    return cardHtml(inst, {
      action: 'card', arg: i, hotkey: i + 1, rot: (i - mid) * 2.1,
      unaffordable: def.unplayable || def.cost > c.energy, selected: G.selected === i,
    });
  }).join('');
  const potions = G.potions.map((id, i) => id
    ? `<button type="button" class="potion" data-action="potion" data-arg="${i}" title="${potionById(id).name} — ${potionById(id).text}">${potionById(id).glyph}</button>`
    : '<span class="potion empty" title="Empty potion slot">·</span>').join('');
  return `<div id="combat">
    <div id="turnbanner">${G.nodeType === 'boss' ? '♫ THE SUNKEN BELL ♫' : G.nodeType === 'elite' ? '♞ ELITE ♞' : ''} · TURN ${c.turn}</div>
    <div id="arena">
      <div class="fighter" id="player-fighter">
        <div class="art">${artSvg('player', 205)}</div>
        <div class="fname">The Lantern-Keeper</div>
        ${hpBar(G.hp, G.maxHp, true)}
        <div class="badges">${playerBadges(G)}</div>
      </div>
      <div id="foes">${c.foes.map((foe, i) => foeHtml(foe, i, targetable && foe.hp > 0)).join('')}</div>
    </div>
    <div id="combatlog">${G.log || ''}</div>
    <div id="handbar">
      <div>
        <div id="potions">${potions}</div>
        <div class="pile" title="Draw pile — cards left to draw">🂠<b>${c.draw.length}</b>Draw pile</div>
      </div>
      <div id="energy" title="Energy: spend it to play cards"><b>${c.energy}</b><small>ENERGY</small></div>
      <div id="hand">${hand || '<p style="color:#a8d8cc;font-style:italic;padding-bottom:70px">Your hand is empty.</p>'}</div>
      <button type="button" id="endturn" data-action="endturn" ${busy || c.over ? 'disabled' : ''}>End turn ⏵<br><small>(Space)</small></button>
      <div class="pile" title="Discard pile — reshuffled when the deck runs out">🂡<b>${c.discard.length}</b>Discard</div>
    </div>
  </div>`;
}

function rewardScreen() {
  const r = G.reward;
  const cards = r.cards.map((id, i) => `<div>${cardHtml({ id, up: false }, { action: 'draft', arg: i })}</div>`).join('');
  return `<div class="screen"><div class="panel" style="width:min(920px,96vw)">
    <h2>${r.title}</h2>
    <p>◉ <b style="color:#ffd27a">+${r.gold} gold</b>${r.relic ? ` · Relic gained: <b style="color:#ffd27a">${r.relic.glyph} ${r.relic.name}</b> — ${r.relic.text}` : ''}${r.potion ? ` · Potion: <b style="color:#ffd27a">${r.potion.glyph} ${r.potion.name}</b>` : ''}</p>
    ${r.cards.length ? `<p style="margin:14px 0 18px">Add one card to your deck (${G.deck.length} cards), or skip to keep it lean:</p>
    <div class="cardrow">${cards}</div>
    <button type="button" class="ghostbtn" data-action="skipdraft">Skip — take no card</button>`
    : '<button type="button" class="bigbtn" data-action="continuemap">Back to the map ⬇</button>'}
  </div></div>`;
}

function shopScreen() {
  const s = G.shop;
  if (s.removing) {
    return `<div class="screen"><div class="panel" style="width:min(980px,96vw)">
      <h2>Remove a card — ◉ ${s.removePrice}</h2>
      <p>The shopkeeper feeds it to a patient, pale fish. Click a card to remove it forever.</p>
      <div class="deckgrid">${G.deck.map((inst, i) => cardHtml(inst, { action: 'removecard', arg: i })).join('')}</div>
      <button type="button" class="ghostbtn" data-action="cancelremove">Never mind</button>
    </div></div>`;
  }
  const cardOffers = s.cards.map((offer, i) => `<div class="${offer.sold ? 'soldout' : ''}">
    ${cardHtml({ id: offer.id, up: false }, { action: 'buycard', arg: i })}
    <div class="price">${offer.sold ? 'SOLD' : `◉ ${offer.price}`}</div></div>`).join('');
  return `<div class="screen"><div class="panel" style="width:min(980px,96vw)">
    <h2>⚖ The Drowned Shop</h2>
    <p>"Everything the tide brought in, keeper. No refunds from the deep." You carry <b style="color:#ffd27a">◉ ${G.gold}</b>.</p>
    <div class="cardrow" style="margin-top:18px">${cardOffers}</div>
    <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin-top:10px">
      ${s.relic ? `<button type="button" class="choicebtn" style="width:auto" data-action="buyrelic" ${s.relic.sold || G.gold < s.relic.price ? 'disabled' : ''}>${relicById(s.relic.id).glyph} <b>${relicById(s.relic.id).name}</b> — ${relicById(s.relic.id).text} · ◉ ${s.relic.sold ? 'SOLD' : s.relic.price}</button>` : ''}
      <button type="button" class="choicebtn" style="width:auto" data-action="buypotion" ${s.potion.sold || G.gold < s.potion.price ? 'disabled' : ''}>${potionById(s.potion.id).glyph} <b>${potionById(s.potion.id).name}</b> — ${potionById(s.potion.id).text} · ◉ ${s.potion.sold ? 'SOLD' : s.potion.price}</button>
      <button type="button" class="choicebtn" style="width:auto" data-action="removemode" ${s.removed || G.gold < s.removePrice ? 'disabled' : ''}>✂ <b>Remove a card</b> from your deck · ◉ ${s.removed ? 'DONE' : s.removePrice}</button>
    </div>
    <button type="button" class="bigbtn" data-action="continuemap">Leave the shop ⬇</button>
  </div></div>`;
}

function restScreen() {
  const heal = Math.floor(G.maxHp * 0.3);
  if (G.restMode === 'upgrade') {
    const upgradable = G.deck.map((inst, i) => ({ inst, i })).filter(({ inst }) => !inst.up && inst.id !== 'silt');
    return `<div class="screen"><div class="panel" style="width:min(980px,96vw)">
      <h2>♨ Sharpen by lantern-light</h2><p>Click a card to upgrade it permanently.</p>
      <div class="deckgrid">${upgradable.map(({ inst, i }) => cardHtml(inst, { action: 'upgradecard', arg: i })).join('') || '<p>Every card already gleams.</p>'}</div>
      <button type="button" class="ghostbtn" data-action="restback">Back</button>
    </div></div>`;
  }
  return `<div class="screen"><div class="panel" style="width:min(720px,94vw)">
    <div style="font-size:64px">♨</div>
    <h2>A Dry Landing</h2>
    <p>A brazier still burns here, impossibly. The water keeps its distance while you decide.</p>
    <button type="button" class="choicebtn" data-action="restheal">Rest — <b>heal ${heal} HP</b> (30% of max)</button>
    <button type="button" class="choicebtn" data-action="restupgrade">Tend the flame — <b>upgrade a card</b> in your deck</button>
    <button type="button" class="choicebtn" data-action="restmeditate">Meditate — <b>gain 45 gold</b> worth of salvage from the shallows</button>
  </div></div>`;
}

function eventScreen() {
  const ev = G.event;
  if (ev.result) {
    return `<div class="screen"><div class="panel" style="width:min(720px,94vw)">
      <h2>${ev.def.title}</h2><p>${ev.result}</p>
      <button type="button" class="bigbtn" data-action="continuemap">Descend further ⬇</button>
    </div></div>`;
  }
  return `<div class="screen"><div class="panel" style="width:min(720px,94vw)">
    <h2>? ${ev.def.title}</h2><p>${ev.def.text}</p>
    ${ev.def.choices.map((ch, i) => `<button type="button" class="choicebtn" data-action="eventchoice" data-arg="${i}" ${ch.can && !ch.can() ? 'disabled' : ''}>${ch.label}</button>`).join('')}
  </div></div>`;
}

function endScreen(won) {
  const s = G.stats;
  return `<div class="screen">
    <div class="lantern-hero" aria-hidden="true">${won ? '☀' : '🌊'}</div>
    <h1 class="title" style="font-size:60px">${won ? 'The Bell Is Silent' : 'The Light Goes Out'}</h1>
    <p class="subtitle">${won
      ? 'The final toll dies in bronze and silt. Above you, impossibly far, the tide begins to fall. The tower will keep its dead — but not tonight.'
      : `The water takes the lantern on floor ${s.floors}. Somewhere below, the Bell tolls once, satisfied. Another keeper will come.`}</p>
    <p class="subtitle" style="font-size:17px">Floors descended <b>${s.floors}/15</b> · Fights fought <b>${s.fights}</b> ·
    Cards drafted <b>${s.cardsDrafted}</b> · Deck of <b>${G.deck.length}</b> · Relics <b>${G.relics.length}</b> · Gold earned <b>◉ ${s.goldEarned}</b> · Seed ${G.seed}</p>
    <button type="button" class="bigbtn" data-action="again">Descend again (R)</button>
  </div>`;
}

function deckOverlay() {
  const sorted = [...G.deck].sort((a, b) => cardById(a.id).name.localeCompare(cardById(b.id).name));
  return `<div id="overlay"><div class="panel">
    <h2>Your deck — ${G.deck.length} cards</h2>
    <p>${G.relics.length ? `Relics: ${G.relics.map((id) => `${relicById(id).glyph} ${relicById(id).name}`).join(' · ')}` : 'No relics yet — elites and treasure hold them.'}</p>
    <div class="deckgrid">${sorted.map((inst) => cardHtml(inst, {})).join('')}</div>
    <button type="button" class="bigbtn" data-action="closedeck">Close (Esc)</button>
  </div></div>`;
}

function render() {
  let html = '';
  const inRun = !['title', 'howto'].includes(G.screen);
  if (inRun) html += topbarHtml(G);
  if (G.screen === 'title') html += titleScreen();
  else if (G.screen === 'howto') html += howtoScreen();
  else if (G.screen === 'map') html += mapScreen();
  else if (G.screen === 'combat') html += combatScreen();
  else if (G.screen === 'reward') html += rewardScreen();
  else if (G.screen === 'shop') html += shopScreen();
  else if (G.screen === 'rest') html += restScreen();
  else if (G.screen === 'event') html += eventScreen();
  else if (G.screen === 'win') html += endScreen(true);
  else if (G.screen === 'lose') html += endScreen(false);
  if (G.overlay === 'deck') html += deckOverlay();
  app.innerHTML = html;
}

// ---------- actions ----------
const actions = {
  start() { G.screen = 'map'; sfx.bell(); render(); },
  howto() { G.screen = 'howto'; render(); },
  again() { const seed = Math.floor(Math.random() * 900000) + 100000; newRun(seed); G.screen = 'map'; render(); },
  node(id) {
    const at = G.at ? nodeById(G.map, G.at) : null;
    const open = at ? at.next : G.map.rows[0].map((n) => n.id);
    if (!open.includes(id)) return;
    sfx.click();
    enterNode(nodeById(G.map, id));
  },
  card(i) { tryPlay(Number(i)); },
  target(i) {
    if (G.selected >= 0) tryPlay(G.selected, Number(i));
  },
  endturn() { endTurn(); },
  potion(i) {
    if (busy) return;
    const events = usePotion(G, Number(i));
    if (events) { sfx.heal(); logLine(events); render(); spawnFloats(events); afterCombatCheck(); }
  },
  draft(i) {
    const id = G.reward.cards[Number(i)];
    G.deck.push({ id, up: false });
    G.stats.cardsDrafted += 1;
    sfx.play();
    finishNode();
  },
  skipdraft() { finishNode(); },
  continuemap() { finishNode(); },
  buycard(i) {
    const offer = G.shop.cards[Number(i)];
    if (offer.sold || G.gold < offer.price) return;
    G.gold -= offer.price; offer.sold = true;
    G.deck.push({ id: offer.id, up: false });
    G.stats.cardsDrafted += 1;
    sfx.gold(); render();
  },
  buyrelic() {
    const r = G.shop.relic;
    if (!r || r.sold || G.gold < r.price) return;
    G.gold -= r.price; r.sold = true;
    grantRelic(relicById(r.id));
    sfx.gold(); render();
  },
  buypotion() {
    const p = G.shop.potion;
    const slot = G.potions.indexOf(null);
    if (p.sold || G.gold < p.price || slot < 0) return;
    G.gold -= p.price; p.sold = true; G.potions[slot] = p.id;
    sfx.gold(); render();
  },
  removemode() { G.shop.removing = true; render(); },
  cancelremove() { G.shop.removing = false; render(); },
  removecard(i) {
    if (G.gold < G.shop.removePrice) return;
    G.gold -= G.shop.removePrice;
    G.deck.splice(Number(i), 1);
    G.shop.removed = true; G.shop.removing = false;
    sfx.click(); render();
  },
  restheal() { G.hp = Math.min(G.maxHp, G.hp + Math.floor(G.maxHp * 0.3)); sfx.heal(); finishNode(); },
  restupgrade() { G.restMode = 'upgrade'; render(); },
  restback() { G.restMode = null; render(); },
  upgradecard(i) { G.deck[Number(i)].up = true; sfx.play(); finishNode(); },
  restmeditate() { gainGold(45); sfx.gold(); finishNode(); },
  eventchoice(i) {
    const choice = G.event.def.choices[Number(i)];
    if (choice.can && !choice.can()) return;
    G.event.result = choice.apply();
    if (G.hp <= 0) { G.hp = 0; G.screen = 'lose'; sfx.lose(); }
    render();
  },
  deck() { G.overlay = G.overlay === 'deck' ? null : 'deck'; render(); },
  closedeck() { G.overlay = null; render(); },
  mute() { setMuted(!isMuted()); G.muted = isMuted(); render(); },
};

app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el.dataset.arg);
});
document.addEventListener('keydown', (ev) => {
  if (!G) return;
  const key = ev.key.toLowerCase();
  if (key === 'm') { actions.mute(); return; }
  if (key === 'd' && !['title', 'howto'].includes(G.screen)) { actions.deck(); return; }
  if (key === 'escape') { G.overlay = null; G.selected = -1; render(); return; }
  if (G.overlay) return;
  if (G.screen === 'title' || G.screen === 'howto') {
    if (key === ' ' || key === 'enter') { ev.preventDefault(); actions.start(); }
    return;
  }
  if ((G.screen === 'win' || G.screen === 'lose') && (key === 'r' || key === ' ')) { actions.again(); return; }
  if (G.screen === 'combat') {
    if (key === ' ' || key === 'e') { ev.preventDefault(); endTurn(); }
    else if (/^[1-9]$/.test(key)) tryPlay(Number(key) - 1);
    else if (key === 'tab') {
      ev.preventDefault();
      if (G.selected >= 0 && G.combat) {
        const living = G.combat.foes.map((f, i) => (f.hp > 0 ? i : -1)).filter((i) => i >= 0);
        if (living.length) tryPlay(G.selected, living[0]);
      }
    }
  }
});

// ---------- screenshot scenes (?shot=…&seed=…) ----------
function setupShot(kind) {
  // A mid-run keeper with a built deck and relics, posed in real game states.
  G.deck.push(
    { id: 'flare', up: true }, { id: 'harpoon', up: false }, { id: 'oilskin', up: false },
    { id: 'venomtide', up: false }, { id: 'shutter', up: true }, { id: 'doubleknot', up: false },
    { id: 'bellfall', up: false }, { id: 'tidepool', up: false },
  );
  grantRelic(relicById('compass')); grantRelic(relicById('wick')); grantRelic(relicById('anchor'));
  G.gold = 187; G.hp = 58;
  G.potions = ['ember', 'tonic'];
  if (kind === 'map') {
    let node = G.map.rows[0][1];
    for (let f = 0; f < 6; f++) { node.done = true; G.at = node.id; node = nodeById(G.map, node.next[0]); }
    G.floorLabel = '6 / 15';
    G.screen = 'map';
  } else if (kind === 'reward') {
    G.at = G.map.rows[4][0].id; G.floorLabel = '5 / 15';
    G.reward = { title: 'The elite sinks. Spoils!', gold: 68, cards: ['bellfall', 'lastlight', 'venomtide'], relic: relicById('saltpouch'), potion: potionById('surge') };
    G.screen = 'reward';
  } else if (kind === 'boss') {
    G.at = 'boss'; G.nodeType = 'boss'; G.floorLabel = 'The Bottom';
    startCombat(G, ['bell'], 0);
    G.combat.foes[0].hp = 112; G.combat.foes[0].intent = { k: 'charge', label: 'The clapper rises…' }; G.combat.foes[0].venom = 5; G.combat.foes[0].exposed = 1;
    G.combat.turn = 4; G.combat.pStr = 2; G.combat.playerBlock = 11;
    G.combat.hand = [{ id: 'bellfall', up: false }, { id: 'flare', up: true }, { id: 'shutter', up: true }, { id: 'harpoon', up: false }, { id: 'kindle', up: false }];
    G.log = 'The clapper rises… Block the Final Toll, or finish it first.';
    G.screen = 'combat';
  } else { // combat, the cover
    G.at = G.map.rows[5][0].id; G.nodeType = 'elite'; G.floorLabel = '6 / 15';
    startCombat(G, ['keeper', 'jelly'], 5);
    G.combat.foes[0].hp -= 13; G.combat.foes[0].venom = 4; G.combat.foes[0].exposed = 2;
    G.combat.foes[1].hp -= 6; G.combat.foes[1].weak = 1;
    G.combat.turn = 3; G.combat.pStr = 1; G.combat.playerBlock = 8; G.combat.energy = 3;
    G.combat.hand = [{ id: 'flare', up: true }, { id: 'harpoon', up: false }, { id: 'shutter', up: true }, { id: 'doubleknot', up: false }, { id: 'brace', up: false }];
    G.log = 'The Drowned Keeper raises its oar — 13 damage incoming. The Jelly hums Weak.';
    G.screen = 'combat';
  }
}

const params = new URLSearchParams(location.search);
newRun(seedFromUrl());
if (params.get('shot')) setupShot(params.get('shot'));
render();
say('Lanternfall. Press Begin the descent to start.');

// A small handle for automated play-testing; harmless in normal play.
window.__lantern = {
  state: () => ({
    screen: G.screen, hp: G.hp, maxHp: G.maxHp, gold: G.gold, deck: G.deck.length,
    relics: [...G.relics], at: G.at, seed: G.seed,
    combat: G.combat ? {
      turn: G.combat.turn, energy: G.combat.energy, hand: G.combat.hand.map((c) => c.id),
      draw: G.combat.draw.length, discard: G.combat.discard.length,
      foes: G.combat.foes.map((f) => ({ name: f.name, hp: f.hp, intent: f.intent?.k })),
      over: G.combat.over, won: G.combat.won,
    } : null,
  }),
  cardCount: CARDS.length,
  act: (name, arg) => actions[name] && actions[name](arg),
  raw: () => G,
};
