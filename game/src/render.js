// All the drawing: hand-built SVG silhouettes for the keeper and the drowned
// things, card faces, health bars and status badges. Pure string builders —
// main.js decides what is on screen, this file decides how it looks.
import { cardById, relicById } from './cards.js';
import { intentText, intentClass } from './combat.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// One silhouette per creature kind, drawn from ellipses, paths and glow.
export function artSvg(kind, size = 190) {
  const eye = (x, y, r = 5, fill = '#ffe9a8') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#101418"/>`;
  const bodies = {
    player: `
      <path d="M100 26 Q138 60 134 118 L146 196 L54 196 L66 118 Q62 60 100 26Z" fill="#1d4e5e"/>
      <path d="M100 26 Q138 60 134 118 L146 196 L100 196Z" fill="#173d4b"/>
      <circle cx="100" cy="72" r="27" fill="#0a2531"/>
      ${eye(90, 70, 5)}${eye(110, 70, 5)}
      <path d="M66 118 Q40 140 34 168" stroke="#1d4e5e" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M134 118 Q158 132 164 152" stroke="#1d4e5e" stroke-width="15" fill="none" stroke-linecap="round"/>
      <circle cx="166" cy="166" r="34" fill="rgba(255,183,71,.28)"/>
      <rect x="152" y="146" width="28" height="38" rx="6" fill="#2c2008" stroke="#c9a24d" stroke-width="3"/>
      <circle cx="166" cy="165" r="10" fill="#ffcf6e"/><circle cx="166" cy="165" r="5" fill="#fff6d8"/>
      <path d="M58 196 L142 196" stroke="#c9a24d" stroke-width="4"/>`,
    mote: `
      <ellipse cx="100" cy="118" rx="62" ry="56" fill="#3a5f4a"/>
      <ellipse cx="100" cy="104" rx="46" ry="40" fill="#4a7a5c"/>
      ${eye(100, 104, 17)}<path d="M72 150 Q100 138 128 150" stroke="#16281c" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M52 160 q-8 22 4 34 M148 160 q8 22-4 34" stroke="#3a5f4a" stroke-width="10" fill="none" stroke-linecap="round"/>`,
    crab: `
      <ellipse cx="100" cy="128" rx="66" ry="44" fill="#8a4a34"/>
      <ellipse cx="100" cy="116" rx="50" ry="32" fill="#a85c40"/>
      <path d="M40 108 Q8 92 14 60 Q44 58 52 88Z" fill="#b06a48"/><path d="M160 108 Q192 92 186 60 Q156 58 148 88Z" fill="#b06a48"/>
      <path d="M48 158 l-34 26 M72 168 l-24 28 M152 158 l34 26 M128 168 l24 28" stroke="#7a3f2c" stroke-width="10" stroke-linecap="round"/>
      ${eye(82, 104, 7)}${eye(118, 104, 7)}
      <path d="M70 88 h60" stroke="#ffd27a" stroke-width="5" stroke-linecap="round"/>`,
    jelly: `
      <path d="M38 112 Q38 44 100 44 Q162 44 162 112 Q132 96 100 112 Q68 96 38 112Z" fill="#7a5aa8" opacity=".92"/>
      <path d="M58 112 q-6 44 6 78 M88 112 q-4 50 4 84 M118 112 q4 50-4 84 M144 112 q6 44-6 78" stroke="#9a7ac8" stroke-width="9" fill="none" stroke-linecap="round"/>
      ${eye(82, 88, 7, '#ffe2f2')}${eye(118, 88, 7, '#ffe2f2')}
      <circle cx="100" cy="66" r="9" fill="#ffd2ec" opacity=".8"/>`,
    eel: `
      <path d="M30 168 Q70 96 118 128 Q162 156 168 84 Q170 52 146 44" stroke="#2e7a8a" stroke-width="34" fill="none" stroke-linecap="round"/>
      <path d="M30 168 Q70 96 118 128 Q162 156 168 84" stroke="#3d9ab0" stroke-width="18" fill="none" stroke-linecap="round"/>
      ${eye(150, 58, 7)}<path d="M158 76 q14 6 20-4" stroke="#0e2c34" stroke-width="5" fill="none"/>
      <path d="M64 116 l-14-24 M104 130 l-8-28" stroke="#ffd27a" stroke-width="5" stroke-linecap="round"/>`,
    moth: `
      <ellipse cx="52" cy="96" rx="48" ry="30" fill="#c8b088" transform="rotate(-28 52 96)"/>
      <ellipse cx="148" cy="96" rx="48" ry="30" fill="#c8b088" transform="rotate(28 148 96)"/>
      <ellipse cx="62" cy="140" rx="36" ry="22" fill="#a8906a" transform="rotate(24 62 140)"/>
      <ellipse cx="138" cy="140" rx="36" ry="22" fill="#a8906a" transform="rotate(-24 138 140)"/>
      <ellipse cx="100" cy="122" rx="20" ry="52" fill="#5a4632"/>
      ${eye(90, 82, 7, '#ffd2a8')}${eye(110, 82, 7, '#ffd2a8')}
      <path d="M88 66 Q70 40 52 38 M112 66 Q130 40 148 38" stroke="#5a4632" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="48" cy="90" r="9" fill="#8a6a42"/><circle cx="152" cy="90" r="9" fill="#8a6a42"/>`,
    keeper: `
      <path d="M100 22 Q140 58 136 120 L150 198 L50 198 L64 120 Q60 58 100 22Z" fill="#33424e"/>
      <circle cx="100" cy="70" r="28" fill="#10181e"/>${eye(89, 68, 5, '#bfe8dd')}${eye(111, 68, 5, '#bfe8dd')}
      <path d="M136 116 Q168 128 172 158" stroke="#33424e" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M172 118 L172 196" stroke="#8a6a42" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="172" cy="108" rx="14" ry="20" fill="#6a7a84"/>
      <circle cx="100" cy="140" r="13" fill="none" stroke="#5a6a74" stroke-width="5"/>`,
    squid: `
      <path d="M100 26 Q146 60 140 118 L60 118 Q54 60 100 26Z" fill="#6a3a5e"/>
      <path d="M64 118 q-14 44 2 76 M88 118 q-6 50 6 80 M114 118 q6 50-6 80 M138 118 q14 44-2 76" stroke="#8a4a7a" stroke-width="13" fill="none" stroke-linecap="round"/>
      ${eye(80, 92, 9)}${eye(120, 92, 9)}
      <circle cx="100" cy="52" r="8" fill="#d88ac0" opacity=".85"/>`,
    brute: `
      <ellipse cx="100" cy="126" rx="70" ry="66" fill="#4e5a52"/>
      <ellipse cx="100" cy="108" rx="52" ry="46" fill="#5f6e62"/>
      <circle cx="100" cy="66" r="30" fill="#43524a"/>${eye(88, 62, 6, '#ffb59f')}${eye(112, 62, 6, '#ffb59f')}
      <path d="M36 110 Q10 150 26 186 M164 110 Q190 150 174 186" stroke="#4e5a52" stroke-width="24" fill="none" stroke-linecap="round"/>
      <path d="M70 150 h60 M76 168 h48" stroke="#2c362f" stroke-width="7" stroke-linecap="round"/>`,
    widow: `
      <ellipse cx="100" cy="140" rx="46" ry="52" fill="#2c2138"/>
      <circle cx="100" cy="78" r="30" fill="#3a2c4a"/>${eye(88, 74, 6, '#e8c8ff')}${eye(112, 74, 6, '#e8c8ff')}
      <path d="M62 116 Q18 96 12 58 M60 146 Q14 146 6 116 M138 116 Q182 96 188 58 M140 146 Q186 146 194 116" stroke="#2c2138" stroke-width="11" fill="none" stroke-linecap="round"/>
      <path d="M100 118 l14 22 l-14 22 l-14-22Z" fill="#b03a4a"/>`,
    leviathan: `
      <path d="M16 150 Q30 76 104 62 Q178 50 188 116 Q192 156 150 168 L40 176 Q14 172 16 150Z" fill="#24505e"/>
      <path d="M40 168 Q104 140 168 158 L150 168 L40 176Z" fill="#173d4b"/>
      ${eye(146, 96, 9, '#ffd2a8')}
      <path d="M104 158 l8 18 l10-18 l8 18 l10-18" stroke="#e8f2ec" stroke-width="6" fill="none"/>
      <path d="M60 70 Q52 38 78 26 Q84 52 76 68Z" fill="#2e6b7a"/>`,
    bell: `
      <path d="M100 18 v22" stroke="#8a6a2e" stroke-width="10"/>
      <path d="M100 40 Q150 66 152 132 L168 168 L32 168 L48 132 Q50 66 100 40Z" fill="#8a6a2e"/>
      <path d="M100 40 Q150 66 152 132 L168 168 L100 168Z" fill="#75581f"/>
      <path d="M40 150 h120" stroke="#c9a24d" stroke-width="7"/>
      <circle cx="100" cy="186" r="17" fill="#5e4716"/>
      ${eye(80, 104, 8, '#ffdf6b')}${eye(120, 104, 8, '#ffdf6b')}
      <path d="M72 132 Q100 120 128 132" stroke="#3a2c0c" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M58 84 q10-18 30-24" stroke="#e8c87a" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 205" role="img" aria-label="${esc(kind)}">${bodies[kind] || bodies.mote}</svg>`;
}

export function cardHtml(inst, opts = {}) {
  const def = cardById(inst.id);
  const text = inst.up ? def.upText : def.text;
  const classes = ['card', `rarity-${def.rarity}`];
  if (opts.unaffordable) classes.push('unaffordable');
  if (opts.selected) classes.push('selected');
  if (opts.extraClass) classes.push(opts.extraClass);
  const rot = opts.rot ? ` style="transform:rotate(${opts.rot}deg) translateY(${Math.abs(opts.rot) * 1.6}px)"` : '';
  return `<button type="button" class="${classes.join(' ')}"${rot} data-action="${opts.action || ''}" data-arg="${opts.arg ?? ''}" title="${esc(def.name)}">
    <span class="cost">${def.unplayable ? '—' : def.cost}</span>
    <span class="cname">${esc(def.name)}${inst.up ? '+' : ''}</span>
    <span class="cart" style="background:radial-gradient(circle at 50% 38%, hsl(${def.hue} 72% 58%), hsl(${def.hue} 62% 26%) 72%)">${def.glyph}</span>
    <span class="ctype">${def.type} · ${def.rarity}</span>
    <span class="ctext">${text}</span>
    ${opts.hotkey ? `<span class="hotkey">${opts.hotkey}</span>` : ''}
  </button>`;
}

export function hpBar(hp, maxHp, isPlayer = false) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar${isPlayer ? ' player' : ''}"><div class="fill" style="width:${pct}%"></div><span>${Math.max(0, hp)} / ${maxHp}</span></div>`;
}

export function foeBadges(foe) {
  const b = [];
  if (foe.block > 0) b.push(`<span class="badge block">⛨ Block ${foe.block}</span>`);
  if (foe.str > 0) b.push(`<span class="badge str">▲ Str ${foe.str}</span>`);
  if (foe.venom > 0) b.push(`<span class="badge venom">☠ Venom ${foe.venom}</span>`);
  if (foe.weak > 0) b.push(`<span class="badge weak">◐ Weak ${foe.weak}</span>`);
  if (foe.exposed > 0) b.push(`<span class="badge weak">◎ Exposed ${foe.exposed}</span>`);
  return b.join('') || '<span class="badge" style="opacity:.45">no effects</span>';
}

export function playerBadges(G) {
  const c = G.combat;
  const b = [];
  if (c.playerBlock > 0) b.push(`<span class="badge block">⛨ Block ${c.playerBlock}</span>`);
  if (c.pStr > 0) b.push(`<span class="badge str">▲ Str ${c.pStr}</span>`);
  if (c.thorns > 0) b.push(`<span class="badge venom">✿ Thorns ${c.thorns}</span>`);
  if (c.pWeak > 0) b.push(`<span class="badge weak">◐ Weak ${c.pWeak}</span>`);
  if (c.pVenom > 0) b.push(`<span class="badge venom">☠ Venom ${c.pVenom}</span>`);
  if (c.nextBonus > 0) b.push(`<span class="badge str">✦ Next hit +${c.nextBonus}</span>`);
  return b.join('') || '<span class="badge" style="opacity:.45">no effects</span>';
}

export function foeHtml(foe, index, targetable) {
  return `<div class="fighter${foe.hp <= 0 ? ' dead' : ''}${targetable ? ' targetable' : ''}" data-action="target" data-arg="${index}" id="foe-${index}">
    <div class="${intentClass(foe)}" title="What it will do next turn">${esc(intentText(foe))}</div>
    <div class="art">${artSvg(foe.kind, foe.boss ? 252 : 188)}</div>
    <div class="fname">${esc(foe.name)}</div>
    ${hpBar(foe.hp, foe.maxHp)}
    <div class="badges">${foeBadges(foe)}</div>
  </div>`;
}

export function topbarHtml(G) {
  const relics = G.relics.map((id) => {
    const r = relicById(id);
    return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${r.glyph}</span>`;
  }).join('');
  return `<div id="topbar">
    <span class="brand">☀ Lanternfall</span>
    <span class="stat">♥ <b>${Math.max(0, G.hp)}/${G.maxHp}</b></span>
    <span class="stat">◉ <b>${G.gold}</b> gold</span>
    <span class="stat">Floor <b>${G.floorLabel}</b></span>
    <span class="stat">Deck <b>${G.deck.length}</b> cards</span>
    <span class="relicbar">${relics}</span>
    <span class="spacer"></span>
    <button type="button" class="topbtn" data-action="deck">View deck (D)</button>
    <button type="button" class="topbtn" data-action="mute">${G.muted ? 'Unmute (M)' : 'Mute (M)'}</button>
  </div>`;
}
