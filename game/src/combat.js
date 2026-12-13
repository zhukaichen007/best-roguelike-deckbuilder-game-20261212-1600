// Turn-based card combat: energy, hand, draw/discard/exhaust piles, Block,
// Strength, Weak, Exposed, Venom and Thorns, enemy intents shown a turn
// ahead. Functions mutate the run state G and return floating-text events
// for render.js to animate; they never touch the DOM themselves.
import { cardById } from './cards.js';
import { enemyById } from './enemies.js';

export function makeFoe(G, defId, floorScale = 0) {
  const def = enemyById(defId);
  const hp = G.rng.int(def.hp[0], def.hp[1]) + floorScale;
  return {
    defId, name: def.name, kind: def.kind, hp, maxHp: hp,
    block: 0, str: 0, weak: 0, exposed: 0, venom: 0,
    intent: null, lastMoves: [], boss: !!def.boss, elite: !!def.elite,
  };
}

export function chooseIntent(G, foe) {
  const def = enemyById(foe.defId);
  const prev = foe.lastMoves[foe.lastMoves.length - 1];
  let move;
  if (prev && prev.k === 'charge') {
    move = def.moves.find((m) => m.afterCharge) || def.moves[0];
  } else {
    const pool = def.moves.filter((m) => !m.afterCharge);
    move = G.rng.pick(pool);
    // Avoid the same move three times running; the plan should keep changing.
    if (foe.lastMoves.length >= 2 && foe.lastMoves.slice(-2).every((m) => m === move) && pool.length > 1) {
      move = pool.find((m) => m !== move) || move;
    }
    if (move.k === 'summon' && G.combat && G.combat.foes.filter((f) => f.hp > 0).length >= 3) {
      move = pool.find((m) => m.k === 'hit') || move;
    }
  }
  foe.intent = move;
  return move;
}

export function intentText(foe) {
  const m = foe.intent;
  if (!m) return '';
  if (m.k === 'hit') {
    const dmg = Math.max(0, Math.floor((m.v + foe.str) * (foe.weak > 0 ? 0.75 : 1)));
    return `⚔ ${m.label} ${dmg}${m.n ? `×${m.n}` : ''}`;
  }
  if (m.k === 'charge') return `… ${m.label}`;
  if (m.k === 'block') return `⛨ ${m.label} ${m.v}`;
  if (m.k === 'buffStr') return `▲ ${m.label} +${m.v} Str`;
  if (m.k === 'weak') return `◐ ${m.label} Weak ${m.v}`;
  if (m.k === 'venom') return `☠ ${m.label} Venom ${m.v}`;
  if (m.k === 'heal') return `✚ ${m.label} ${m.v}`;
  if (m.k === 'summon') return `✦ ${m.label}`;
  if (m.k === 'curse') return `▓ ${m.label}`;
  return m.label;
}
export function intentClass(foe) {
  const k = foe.intent?.k;
  if (k === 'hit' || k === 'charge') return 'intent';
  if (k === 'buffStr' || k === 'summon') return 'intent buff';
  return 'intent calm';
}

export function startCombat(G, foeIds, floorScale = 0) {
  const c = {
    foes: foeIds.map((id) => makeFoe(G, id, floorScale)),
    draw: G.rng.shuffle(G.deck.map((card) => ({ ...card }))),
    hand: [], discard: [], exhausted: [],
    energy: 3, turn: 0, playerBlock: 0, pStr: 0, pWeak: 0, pVenom: 0,
    thorns: 0, nextBonus: 0, firstAttackDone: false, over: false, won: false,
  };
  G.combat = c;
  if (G.relics.includes('compass')) c.playerBlock += 8;
  if (G.relics.includes('anchor')) c.pStr += 1;
  if (G.relics.includes('saltpouch')) c.foes.forEach((f) => { f.venom += 3; });
  for (const foe of c.foes) chooseIntent(G, foe);
  beginPlayerTurn(G, true);
  return c;
}

export function drawCards(G, n, events = []) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) break;
    if (c.draw.length === 0) {
      if (c.discard.length === 0) break;
      c.draw = G.rng.shuffle(c.discard);
      c.discard = [];
      events.push({ log: 'The discard pile is shuffled back into the deck.' });
    }
    c.hand.push(c.draw.pop());
  }
  return events;
}

export function beginPlayerTurn(G, first = false) {
  const c = G.combat;
  c.turn += 1;
  c.playerBlock = first ? c.playerBlock : 0;
  c.energy = 3 + (G.relics.includes('secondlantern') ? 1 : 0)
    + (first && G.relics.includes('wick') ? 1 : 0);
  const events = [];
  if (c.pVenom > 0 && !first) {
    G.hp -= c.pVenom;
    events.push({ who: 'player', text: `☠ ${c.pVenom}`, cls: 'hurt', log: `Venom burns you for ${c.pVenom}.` });
    c.pVenom = Math.max(0, c.pVenom - 1);
  }
  drawCards(G, 5 + (first && G.relics.includes('goggles') ? 2 : 0), events);
  return events;
}

const TARGETED = ['dmg', 'hits', 'venom', 'weak', 'exposed', 'venomBurst', 'dmgPerCard'];
export function cardNeedsTarget(inst) {
  const def = cardById(inst.id);
  const fx = inst.up ? def.upFx : def.fx;
  return fx.some((e) => TARGETED.includes(e.k));
}
export function cardFx(inst) {
  const def = cardById(inst.id);
  return inst.up ? def.upFx : def.fx;
}

function damageFoe(G, foe, raw, events, opts = {}) {
  if (foe.hp <= 0) return;
  let amount = raw;
  if (!opts.pierce) {
    const blocked = Math.min(foe.block, amount);
    foe.block -= blocked;
    amount -= blocked;
    if (blocked > 0) events.push({ who: foe, text: `⛨ ${blocked}`, cls: 'blocked' });
  }
  foe.hp -= amount;
  if (amount > 0) events.push({ who: foe, text: `-${amount}`, cls: '' });
  if (foe.hp <= 0) events.push({ log: `${foe.name} sinks into the dark.` });
}

function attackDamage(G, base, foe) {
  const c = G.combat;
  let dmg = base + c.pStr + (c.firstAttackDone ? 0 : (G.relics.includes('bellclapper') ? 8 : 0)) + c.nextBonus;
  if (c.pWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (foe.exposed > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function playCard(G, handIndex, targetFoe = null) {
  const c = G.combat;
  const inst = c.hand[handIndex];
  if (!inst || c.over) return null;
  const def = cardById(inst.id);
  if (def.unplayable || def.cost > c.energy) return null;
  const fx = cardFx(inst);
  const living = c.foes.filter((f) => f.hp > 0);
  const target = targetFoe && targetFoe.hp > 0 ? targetFoe : living[0];
  if (cardNeedsTarget(inst) && !target) return null;

  c.energy -= def.cost;
  c.hand.splice(handIndex, 1);
  const events = [{ log: `You play ${def.name}${inst.up ? '+' : ''}.` }];
  let exhausts = false;
  let attacked = false;

  for (const e of fx) {
    switch (e.k) {
      case 'dmg': damageFoe(G, target, attackDamage(G, e.v, target), events); attacked = true; break;
      case 'dmgPerCard': damageFoe(G, target, attackDamage(G, e.v * (c.hand.length + 1), target), events); attacked = true; break;
      case 'hits': for (let i = 0; i < e.n; i++) damageFoe(G, target, attackDamage(G, e.v, target), events); attacked = true; break;
      case 'hitsRandom':
        for (let i = 0; i < e.n; i++) {
          const pool = c.foes.filter((f) => f.hp > 0);
          if (!pool.length) break;
          const t = G.rng.pick(pool);
          damageFoe(G, t, attackDamage(G, e.v, t), events);
        }
        attacked = true; break;
      case 'dmgAll': for (const f of [...c.foes]) damageFoe(G, f, attackDamage(G, e.v, f), events); attacked = true; break;
      case 'block': c.playerBlock += e.v; events.push({ who: 'player', text: `⛨ +${e.v}`, cls: 'blocked' }); break;
      case 'blockPerFoe': {
        const v = e.v * Math.max(1, living.length);
        c.playerBlock += v; events.push({ who: 'player', text: `⛨ +${v}`, cls: 'blocked' }); break;
      }
      case 'draw': drawCards(G, e.v, events); break;
      case 'energy': c.energy += e.v; events.push({ who: 'player', text: `⚡ +${e.v}`, cls: 'heal' }); break;
      case 'venom': target.venom += e.v; events.push({ who: target, text: `☠ +${e.v}`, cls: 'heal' }); break;
      case 'venomAll': for (const f of c.foes) if (f.hp > 0) { f.venom += e.v; events.push({ who: f, text: `☠ +${e.v}`, cls: 'heal' }); } break;
      case 'venomBurst':
        if (target.venom > 0) damageFoe(G, target, target.venom * e.v, events, { pierce: true });
        break;
      case 'weak': target.weak += e.v; events.push({ who: target, text: `◐ Weak ${e.v}`, cls: 'blocked' }); break;
      case 'exposed': target.exposed += e.v; events.push({ who: target, text: `◎ Exposed ${e.v}`, cls: 'blocked' }); break;
      case 'exposedAll': for (const f of c.foes) if (f.hp > 0) f.exposed += e.v; break;
      case 'weakAll': for (const f of c.foes) if (f.hp > 0) { f.weak += e.v; events.push({ who: f, text: `◐ Weak ${e.v}`, cls: 'blocked' }); } break;
      case 'str': c.pStr += e.v; events.push({ who: 'player', text: `▲ Str +${e.v}`, cls: 'heal' }); break;
      case 'thorns': c.thorns += e.v; events.push({ who: 'player', text: `✿ Thorns ${c.thorns}`, cls: 'heal' }); break;
      case 'heal': {
        const healed = Math.min(G.maxHp - G.hp, e.v);
        G.hp += healed; events.push({ who: 'player', text: `✚ +${healed}`, cls: 'heal' }); break;
      }
      case 'nextBonus': c.nextBonus += e.v; break;
      case 'discardDraw': {
        const n = c.hand.length + (e.v || 0);
        c.discard.push(...c.hand); c.hand = [];
        drawCards(G, n, events); break;
      }
      case 'exhaust': exhausts = true; break;
      default: break;
    }
  }
  if (attacked) { c.firstAttackDone = true; c.nextBonus = 0; }
  (exhausts ? c.exhausted : c.discard).push(inst);
  checkCombatEnd(G, events);
  return events;
}

export function usePotion(G, slot) {
  const c = G.combat;
  const id = G.potions[slot];
  if (!id || !c || c.over) return null;
  G.potions[slot] = null;
  const events = [];
  if (id === 'ember') for (const f of [...c.foes]) damageFoe(G, f, 12, events);
  if (id === 'venomflask') for (const f of c.foes) if (f.hp > 0) { f.venom += 7; events.push({ who: f, text: '☠ +7', cls: 'heal' }); }
  if (id === 'tonic') { const h = Math.min(G.maxHp - G.hp, 14); G.hp += h; events.push({ who: 'player', text: `✚ +${h}`, cls: 'heal' }); }
  if (id === 'surge') { c.energy += 2; drawCards(G, 2, events); }
  events.push({ log: 'You drink a draught from your belt.' });
  checkCombatEnd(G, events);
  return events;
}

export function checkCombatEnd(G, events = []) {
  const c = G.combat;
  if (c.foes.every((f) => f.hp <= 0)) { c.over = true; c.won = true; }
  if (G.hp <= 0) { G.hp = 0; c.over = true; c.won = false; }
  return events;
}

// End the player's turn: silt bites, the hand is discarded, then each living
// foe acts on the intent it showed. Returns events; main.js then calls
// beginPlayerTurn after a beat so the hits can be seen landing.
export function enemyPhase(G) {
  const c = G.combat;
  const events = [];
  const silt = c.hand.filter((card) => card.id === 'silt').length;
  if (silt > 0) {
    G.hp -= 2 * silt;
    events.push({ who: 'player', text: `▓ -${2 * silt}`, cls: 'hurt', log: 'Silt chokes the flame.' });
  }
  c.discard.push(...c.hand);
  c.hand = [];
  if (checkCombatEnd(G, events), c.over) return events;

  for (const foe of c.foes) {
    if (foe.hp <= 0 || c.over) continue;
    if (foe.venom > 0) {
      damageFoe(G, foe, foe.venom, events, { pierce: true });
      events.push({ log: `Venom eats at ${foe.name}.` });
      foe.venom = Math.max(0, foe.venom - 1);
      if (foe.hp <= 0) { checkCombatEnd(G, events); continue; }
    }
    foe.block = 0;
    const m = foe.intent;
    foe.lastMoves.push(m);
    if (m.k === 'hit') {
      const per = Math.max(0, Math.floor((m.v + foe.str) * (foe.weak > 0 ? 0.75 : 1)));
      for (let i = 0; i < (m.n || 1); i++) {
        const blocked = Math.min(c.playerBlock, per);
        c.playerBlock -= blocked;
        const taken = per - blocked;
        G.hp -= taken;
        events.push(taken > 0
          ? { who: 'player', text: `-${taken}`, cls: 'hurt', log: `${foe.name} hits you for ${taken}.` }
          : { who: 'player', text: '⛨ Blocked', cls: 'blocked', log: `${foe.name}'s blow breaks on your Block.` });
        if (c.thorns > 0) damageFoe(G, foe, c.thorns, events, { pierce: true });
        if (G.hp <= 0) break;
      }
    } else if (m.k === 'block') { foe.block += m.v; events.push({ who: foe, text: `⛨ +${m.v}`, cls: 'blocked' }); }
    else if (m.k === 'buffStr') { foe.str += m.v; events.push({ who: foe, text: `▲ Str +${m.v}`, cls: 'heal', log: `${foe.name} grows stronger.` }); }
    else if (m.k === 'weak') { c.pWeak += m.v; events.push({ who: 'player', text: `◐ Weak ${m.v}`, cls: 'blocked', log: `${foe.name} dims your flame: Weak.` }); }
    else if (m.k === 'venom') { c.pVenom += m.v; events.push({ who: 'player', text: `☠ +${m.v}`, cls: 'hurt', log: `${foe.name} poisons you.` }); }
    else if (m.k === 'heal') { foe.hp = Math.min(foe.maxHp, foe.hp + m.v); events.push({ who: foe, text: `✚ +${m.v}`, cls: 'heal' }); }
    else if (m.k === 'curse') { c.discard.push({ id: 'silt', up: false }); events.push({ log: `${foe.name} silts your lamp — a Silt card joins your discard pile.` }); }
    else if (m.k === 'summon') {
      const add = makeFoe(G, G.rng.pick(['mote', 'jelly']));
      chooseIntent(G, add);
      c.foes.push(add);
      events.push({ log: `${foe.name} calls a ${add.name} from the dark.` });
    } else if (m.k === 'charge') {
      events.push({ log: `${foe.name} is winding up something terrible…` });
    }
    if (foe.weak > 0) foe.weak -= 1;
    if (foe.exposed > 0) foe.exposed -= 1;
    checkCombatEnd(G, events);
  }
  if (c.pWeak > 0) c.pWeak -= 1;
  for (const foe of c.foes) if (foe.hp > 0) chooseIntent(G, foe);
  return events;
}
