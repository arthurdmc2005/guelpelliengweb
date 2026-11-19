// Ícones e ilustrações SVG copiados do protótipo HTML.


export const P: Record<string, string> = {
  back: 'M15 18l-6-6 6-6', bag: 'M5 8h14l-1.2 12H6.2zM9 8V6.5a3 3 0 0 1 6 0V8', receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', check: 'M5 12.5l4.5 4.5L19 7', x: 'M6 6l12 12M18 6L6 18',
  pin: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', card: 'M3 6h18v12H3zM3 10h18M7 15h3',
  pix: 'M12 3l9 9-9 9-9-9zM8.5 12h7', cash: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v4M18 10v4',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', kanban: 'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', tag: 'M3 12V3h9l9 9-9 9zM7.5 7.5h.01', history: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2',
  flame: 'M12 22c4 0 7-3 7-7 0-4.5-3-6.5-4-10.5-2 2-3 4-3 6.5-1-1-2-2.2-2.2-4.2C6.6 9.4 5 11.6 5 15c0 4 3 7 7 7z', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M18 13l-6 6-6-6',
  chef: 'M7 14h10v6H7zM6.5 14A4 4 0 0 1 7.6 6.3a4.6 4.6 0 0 1 8.8 0A4 4 0 0 1 17.5 14', truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  monitor: 'M3 5h18v11H3zM8 20h8M12 16v4', burger: 'M4 11a8 6 0 0 1 16 0zM3 14h18M5 17h14v1a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01', home: 'M3 11l9-7 9 7v9H3zM9 20v-6h6v6'
};

export const FLAME_D = 'M32 61C17 61 8 51.5 8 40C8 31.5 11.5 26.5 15 21C15.5 26 17.5 28.5 20.5 29.5C19 21 22 12 30 4C29.5 11.5 32.5 16 36.5 18.5C36.5 12.5 40 8 45 5.5C44 12 46 17.5 49.5 21C50.5 18 52.5 16 56 14.5C54.5 20.5 56 27.5 56 38C56 51 47 61 32 61Z';
export function mark(tile = false): string {
  const tool = '#1E1512', fire = '#FF3F0F';
  const g = `<path d="${FLAME_D}" fill="${fire}"/><rect x="22.5" y="20" width="19" height="21" rx="3.5" fill="${tool}"/><rect x="26" y="24" width="2.6" height="13" rx="1.3" fill="${fire}"/><rect x="30.7" y="24" width="2.6" height="13" rx="1.3" fill="${fire}"/><rect x="35.4" y="24" width="2.6" height="13" rx="1.3" fill="${fire}"/><path d="M29.5 40.5H34.5L33.6 45H30.4Z" fill="${tool}"/><rect x="29.3" y="44" width="5.4" height="13" rx="2.7" fill="${tool}"/>`;
  return tile ? `<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="${tool}"/><g transform="translate(4 3) scale(.875)">${g}</g></svg>` : `<svg viewBox="0 0 64 64" aria-hidden="true">${g}</svg>`;
}

export const BIGFLAME = '<svg viewBox="0 0 200 260" aria-hidden="true"><path d="M100 258c52 0 90-38 90-90 0-58-38-86-52-138-26 26-36 52-36 84-14-14-26-30-28-56C40 88 10 120 10 166c0 52 38 92 90 92z"/></svg>';

const C = { bun: '#F2A33A', patty: '#5B2C1C', cheese: '#FFC42E', lettuce: '#5DBB46', tomato: '#F0432A', bacon: '#B5452A', ol: '#2A1610', seed: '#FFF3DC', veg: '#D9A441', onion: '#C77A3A' };
function burger(layers: string[], cheese?: string): string {
  const ol = C.ol, sw = 1.6; let y = 70, s = '';
  for (const L of layers) {
    if (L === 'patty' || L === 'veg') { y -= 10; s += `<rect x="16" y="${y}" width="68" height="10" rx="5" fill="${L === 'veg' ? C.veg : C.patty}" stroke="${ol}" stroke-width="${sw}"/>`; }
    else if (L === 'cheese') { s += `<path d="M17 ${y} H83 L80 ${y + 3} L74 ${y + 9} L70 ${y + 3} L58 ${y + 3} L53 ${y + 8} L48 ${y + 3} L34 ${y + 3} L29 ${y + 7} L25 ${y + 3} Z" fill="${cheese || C.cheese}" stroke="${ol}" stroke-width="1.3" stroke-linejoin="round"/>`; y -= 2; }
    else if (L === 'lettuce') { y -= 5; s += `<path d="M15 ${y + 6} Q21 ${y - 1} 27 ${y + 4} T39 ${y + 4} T51 ${y + 4} T63 ${y + 4} T75 ${y + 4} Q81 ${y} 85 ${y + 6} Z" fill="${C.lettuce}" stroke="${ol}" stroke-width="1.3" stroke-linejoin="round"/>`; }
    else if (L === 'tomato') { y -= 5; s += `<rect x="21" y="${y}" width="58" height="6" rx="3" fill="${C.tomato}" stroke="${ol}" stroke-width="1.3"/>`; }
    else if (L === 'bacon') { y -= 5; s += `<path d="M18 ${y + 3} q6 -5 12 0 t12 0 t12 0 t12 0 t12 0" fill="none" stroke="${ol}" stroke-width="5.4" stroke-linecap="round"/><path d="M18 ${y + 3} q6 -5 12 0 t12 0 t12 0 t12 0 t12 0" fill="none" stroke="${C.bacon}" stroke-width="3" stroke-linecap="round"/>`; }
    else if (L === 'jalapeno') { y -= 4; [30, 50, 70].forEach(x => { s += `<circle cx="${x}" cy="${y + 2}" r="5" fill="${C.lettuce}" stroke="${ol}" stroke-width="1.3"/><circle cx="${x}" cy="${y + 2}" r="1.6" fill="#E9F7C8"/>`; }); }
    else if (L === 'onion') { y -= 4; s += `<path d="M20 ${y + 3} q5 -5 10 0 q5 5 10 0 q5 -5 10 0 q5 5 10 0 q5 -5 10 0 q5 5 10 0" fill="none" stroke="${C.onion}" stroke-width="3.5" stroke-linecap="round"/>`; }
  }
  const t = y;
  const top = `<path d="M17 ${t} Q17 ${t - 28} 50 ${t - 28} Q83 ${t - 28} 83 ${t} Z" fill="${C.bun}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>` +
    [[38, t - 18, -20], [50, t - 22, 0], [62, t - 17, 20], [44, t - 11, -10], [57, t - 10, 15]].map(([x, yy, r]) => `<ellipse cx="${x}" cy="${yy}" rx="2.4" ry="1.3" fill="${C.seed}" transform="rotate(${r} ${x} ${yy})"/>`).join('');
  const bottom = `<path d="M20 70 H80 V76 Q80 82 74 82 H26 Q20 82 20 76 Z" fill="${C.bun}" stroke="${ol}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  return bottom + s + top;
}
function fries(cheddar = false): string {
  const ol = C.ol; let s = '';
  [[33, 26, -8], [41, 20, -3], [49, 17, 2], [57, 21, 6], [64, 27, 10], [45, 24, 0], [53, 25, 4]].forEach(([x, y, r]) => { s += `<rect x="${x}" y="${y}" width="7" height="34" rx="2" fill="#FFD15C" stroke="${ol}" stroke-width="1.3" transform="rotate(${r} ${x + 3} ${y + 17})"/>`; });
  s += `<path d="M26 46 H74 L68 86 H32 Z" fill="#FF3F0F" stroke="${ol}" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 58c4 0 6-3 6-6 0-3-2-5-3-8-2 2-3 3-3 5-1-1-2-2-2-3-2 2-4 4-4 6 0 3 3 6 6 6z" fill="#fff"/>`;
  if (cheddar) s += `<path d="M28 46 H72 L70 52 L64 58 L60 52 L52 52 L47 60 L43 52 L34 52 L31 57 Z" fill="#FF9F1C" stroke="${ol}" stroke-width="1.3" stroke-linejoin="round"/><rect x="38" y="40" width="6" height="4" rx="1" fill="${C.bacon}" stroke="${ol}" stroke-width="1.1"/><rect x="55" y="38" width="6" height="4" rx="1" fill="${C.bacon}" stroke="${ol}" stroke-width="1.1"/>`;
  return s;
}
function rings(): string {
  return [[36, 62], [62, 60], [50, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="${C.ol}" stroke-width="9.6"/><circle cx="${x}" cy="${y}" r="15" fill="none" stroke="#E7A44B" stroke-width="7"/>`).join('');
}
function cup(color: string, straw = '#fff'): string {
  const ol = C.ol;
  return `<rect x="56" y="10" width="6" height="30" rx="2" fill="${straw}" stroke="${ol}" stroke-width="1.3" transform="rotate(14 59 25)"/><path d="M31 34 H69 L64 88 H36 Z" fill="${color}" stroke="${ol}" stroke-width="1.6" stroke-linejoin="round"/><rect x="27" y="27" width="46" height="9" rx="4" fill="#fff" stroke="${ol}" stroke-width="1.6"/><path d="M34 54 H66" stroke="${ol}" stroke-width="1.3" opacity=".25"/>`;
}
function shake(): string {
  const ol = C.ol;
  return `<rect x="55" y="6" width="6" height="30" rx="2" fill="#FF3F0F" stroke="${ol}" stroke-width="1.3" transform="rotate(12 58 21)"/><path d="M28 32 q6 -12 14 -6 q6 -10 14 -2 q10 -6 16 6 Z" fill="#FFF6EE" stroke="${ol}" stroke-width="1.6" stroke-linejoin="round"/><path d="M31 34 H69 L64 88 H36 Z" fill="#C88A55" stroke="${ol}" stroke-width="1.6" stroke-linejoin="round"/><path d="M33 46 H67" stroke="#FFF6EE" stroke-width="4"/>`;
}
function brownie(): string {
  const ol = C.ol;
  return `<rect x="22" y="52" width="56" height="30" rx="6" fill="#6B3A26" stroke="${ol}" stroke-width="1.6"/><path d="M30 54 q20 -30 40 0 Z" fill="#FFF6EE" stroke="${ol}" stroke-width="1.6" stroke-linejoin="round"/><path d="M34 52 q4 8 8 0 q4 8 8 0 q4 8 8 0 q4 6 8 0" fill="none" stroke="#9A4E2A" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="32" r="4" fill="#F0432A" stroke="${ol}" stroke-width="1.3"/>`;
}

export const PRESETS: Record<string, { n: string; d: () => string }> = {
  'burger-classico': { n: 'Burger clássico', d: () => burger(['patty', 'cheese', 'tomato', 'lettuce']) },
  'burger-bacon': { n: 'Burger com bacon', d: () => burger(['patty', 'cheese', 'bacon', 'onion'], '#FF9F1C') },
  'burger-duplo': { n: 'Burger duplo', d: () => burger(['patty', 'cheese', 'patty', 'cheese']) },
  'burger-picante': { n: 'Burger picante', d: () => burger(['patty', 'cheese', 'jalapeno', 'lettuce'], '#FFD86B') },
  'burger-veggie': { n: 'Burger vegetariano', d: () => burger(['veg', 'cheese', 'tomato', 'lettuce'], '#FFF1C9') },
  'burger-canastra': { n: 'Burger com queijo canastra', d: () => burger(['patty', 'cheese', 'onion', 'lettuce'], '#FFE7A3') },
  'combo-classico': { n: 'Combo clássico', d: () => `<g transform="translate(-6 6) scale(.78)">${burger(['patty', 'cheese', 'tomato', 'lettuce'])}</g><g transform="translate(46 34) scale(.55)">${fries()}</g>` },
  'combo-bacon': { n: 'Combo bacon', d: () => `<g transform="translate(-6 6) scale(.78)">${burger(['patty', 'cheese', 'bacon', 'onion'], '#FF9F1C')}</g><g transform="translate(46 34) scale(.55)">${fries()}</g>` },
  'batata': { n: 'Batata', d: () => fries() },
  'batata-cheddar': { n: 'Batata com cheddar', d: () => fries(true) },
  'onion': { n: 'Onion rings', d: () => rings() },
  'refri': { n: 'Refrigerante', d: () => cup('#FF3F0F') },
  'suco': { n: 'Suco', d: () => cup('#FFB31F', '#5DBB46') },
  'shake': { n: 'Milkshake', d: () => shake() },
  'brownie': { n: 'Sobremesa', d: () => brownie() }
};

/** Conteúdo interno (sem a tag <svg>) da ilustração. viewBox 0 0 100 100 */
export const artInner = (key: string) => (PRESETS[key] || PRESETS["burger-classico"]).d();
