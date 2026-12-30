// Puts a design on the page: data attributes for themes.css, velvet colours,
// and the theme's illustrations in the hero, crest and the wall's borders.
import { THEMES, PALETTES, COLORWAYS, WIDE_MOTIFS, DEFAULT_MOTIFS, CARD_SLOTS, BAND_SLOTS, defaultStudio, fontById, fontsCss } from './config.js';
import { textureCss } from './textures.js';
import { icon } from './art.js';

/** Which little thing each guest gets, for a wall's settings. */
export function tokenFor(settings) {
  const id = settings.theme === 'motifs' && settings.studio?.base && settings.studio.base !== 'motifs' ? settings.studio.base : settings.theme;
  const theme = THEMES.find((t) => t.id === id) || THEMES[0];
  return theme.token || settings.flower || 'lotus';
}

/** i18n key for the garden heading, by token. */
export const GARDEN_KEY = {
  lotus: 'gardenLotus', diya: 'gardenDiya', rose: 'gardenRose', candle: 'gardenCandle', marigold: 'gardenMarigold',
  jasmine: 'gardenJasmine', lily: 'gardenLily', hibiscus: 'gardenHibiscus',
};

/* ---------- colour maths for the velvet palettes ---------- */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => toHex(hex(a).map((v, i) => v + (hex(b)[i] - v) * t));

export function velvetVars(paletteId) {
  const p = PALETTES.find((x) => x.id === paletteId) || PALETTES[0];
  return {
    '--velvet': p.velvet,
    '--velvet-deep': mix(p.velvet, '#000000', 0.45),
    '--velvet-lift': mix(p.velvet, '#ffffff', 0.16),
    '--velvet-soft': mix(p.velvet, '#ffffff', 0.88),
    '--metal': p.metal,
    '--metal-deep': mix(p.metal, '#000000', 0.42),
    '--metal-soft': mix(p.metal, '#ffffff', 0.4),
  };
}

/* ---------- each design's illustrations ---------- */
// [symbol, class]. "@" stands for the wall's token (lotus, diya, rose, …).
const DECOR = {
  lotus: {
    hero: [['banana-leaf', 'hero-leaf hero-leaf--l'], ['banana-leaf', 'hero-leaf hero-leaf--r'], ['cow', 'hero-bottom']],
    crest: [['@', 'crest-token']],
    band: [['banana-leaf', 'band-tall'], ['@', 'band-token'], ['cow', 'band-wide'], ['@', 'band-token'], ['banana-leaf', 'band-tall flip']],
    bottom: 3,
  },
  rajwada: {
    hero: [['jharokha', 'hero-side hero-side--l'], ['jharokha', 'hero-side hero-side--r'], ['elephant', 'hero-bottom']],
    crest: [['arch-rajwada', 'crest-arch'], ['@', 'crest-token']],
    band: [['elephant', 'band-wide flip'], ['@', 'band-token'], ['jharokha', 'band-mid'], ['@', 'band-token'], ['elephant', 'band-wide']],
    bottom: 5,
  },
  mughal: {
    hero: [['lantern', 'hero-hang hero-hang--l'], ['lantern', 'hero-hang hero-hang--r'], ['dome', 'hero-wide'], ['crescent', 'hero-moon']],
    crest: [['arch-mughal', 'crest-arch'], ['@', 'crest-token']],
    band: [['lantern', 'band-mid'], ['@', 'band-token'], ['@', 'band-token'], ['@', 'band-token'], ['lantern', 'band-mid']],
    bottom: 3,
  },
  cathedral: {
    hero: [['dove', 'hero-fly hero-fly--l'], ['dove', 'hero-fly hero-fly--r flip'], ['@', 'hero-bottom hero-bottom--candles']],
    crest: [['rosewindow', 'crest-token']],
    band: [['dove', 'band-wide'], ['@', 'band-token'], ['@', 'band-token'], ['@', 'band-token'], ['dove', 'band-wide flip']],
    bottom: 3,
  },
  kolam: {
    hero: [['palm', 'hero-palm hero-palm--l'], ['palm', 'hero-palm hero-palm--r'], ['lamp', 'hero-bottom']],
    crest: [['@', 'crest-token']],
    band: [['banana-leaf', 'band-tall'], ['@', 'band-token'], ['lamp', 'band-mid'], ['@', 'band-token'], ['banana-leaf', 'band-tall flip']],
    bottom: 5,
  },
  motifs: {
    hero: [],
    crest: [['@', 'crest-token']],
    band: [['@', 'band-token'], ['@', 'band-token'], ['@', 'band-token'], ['@', 'band-token'], ['@', 'band-token']],
    bottom: 5,
  },
  velvet: {
    hero: [],
    crest: [['crown', 'crown'], ['@', 'crest-token']],
    band: [['@', 'band-token'], ['crown', 'band-token'], ['@', 'band-token']],
    bottom: 3,
  },
};

// Colours each flower really comes in (a marigold is never blue, jasmine is white).
// The first one is used for the big flower at the top of the invitation.
const TOKEN_COLORS = {
  lotus: ['red', 'pink', 'white', 'purple', 'blue', 'gold'],
  marigold: ['orange', 'gold', 'red'],
  jasmine: ['white'],
  hibiscus: ['red', 'pink', 'orange', 'gold'],
  rose: ['pink', 'red', 'white', 'gold'],
  lily: ['pink', 'white', 'gold', 'purple'],
};
const HERO_ORDER = { lotus: ['pink', 'gold', 'red', 'white', 'purple', 'blue'] };
export const colorsFor = (token) => TOKEN_COLORS[token] || TOKEN_COLORS.lotus;
function draw([name, cls], token, i = 0) {
  const svg = icon(name === '@' ? token : name, cls);
  const colors = HERO_ORDER[token] || colorsFor(token);
  if (name === '@') svg.classList.add(`c-${colors[i % colors.length]}`);
  return svg;
}

/** Apply a wall's design to the page. Safe to call again when settings change (live preview). */
/* ---------- Indian colour sets, textures and motifs: any design can wear them ---------- */
const COLOR_KEYS = ['--primary', '--primary-hover', '--primary-dark', '--on-primary', '--secondary', '--secondary-hover', '--secondary-dark',
  '--on-secondary', '--secondary-soft', '--secondary-ink', '--accent', '--on-accent', '--heading', '--kicker', '--gold', '--rule', '--d1', '--d2',
  '--d3', '--d4', '--soft', '--soft-ink', '--bg', '--bar-bg', '--bar-line', '--line', '--surface', '--paper-bg', '--label-bg', '--label-border',
  '--garden-border', '--card-ring', '--field-bg', '--frame-a', '--frame-b', '--frame-c', '--sheet-bg', '--on-bg', '--on-bg-soft', '--bg-art'];

function colorVars(c, dark) {
  const { main, second, metal, tint } = c;
  const grad = (x) => `linear-gradient(135deg, ${mix(x, '#ffffff', 0.15)}, ${mix(x, '#000000', 0.35)})`;
  const base = {
    '--gold': metal, '--rule': metal, '--label-border': metal, '--garden-border': metal, '--card-ring': `${metal}2e`,
    '--d3': metal, '--frame-a': grad(metal), '--frame-b': grad(main), '--frame-c': grad(second),
  };
  if (!dark) {
    return {
      ...base,
      '--primary': main, '--primary-hover': mix(main, '#ffffff', 0.12), '--primary-dark': mix(main, '#000000', 0.32), '--on-primary': '#fff',
      '--secondary': second, '--secondary-hover': mix(second, '#ffffff', 0.12), '--secondary-dark': mix(second, '#000000', 0.32), '--on-secondary': '#fff',
      '--secondary-soft': mix(second, '#ffffff', 0.88), '--secondary-ink': mix(second, '#000000', 0.2),
      '--accent': metal, '--on-accent': '#221a14', '--heading': mix(main, '#000000', 0.15), '--kicker': mix(second, '#000000', 0.1),
      '--d1': main, '--d2': second, '--d4': mix(main, '#ffffff', 0.75),
      '--soft': mix(main, '#ffffff', 0.88), '--soft-ink': mix(main, '#000000', 0.2),
      // A deep, festive page behind ivory cards (the pastel set stays soft)
      ...(c.id === 'pastel' ? { '--bg': tint } : {
        '--bg': mix(main, '#000000', 0.12), '--sheet-bg': tint, '--on-bg': '#fff8f0', '--on-bg-soft': mix(main, '#ffffff', 0.7),
        '--bg-art': `radial-gradient(ellipse 80% 50% at 50% 0%, ${mix(main, '#ffffff', 0.15)} 0, transparent 70%)`,
      }),
      '--bar-bg': `${tint}f7`, '--bar-line': mix(tint, metal, 0.5), '--line': mix(tint, main, 0.16),
      '--surface': mix(tint, '#ffffff', 0.75), '--paper-bg': mix(tint, '#ffffff', 0.6), '--label-bg': mix(tint, '#ffffff', 0.8),
    };
  }
  const bg = mix(main, '#000000', 0.78);
  const surface = mix(main, '#000000', 0.7);
  return {
    ...base,
    '--primary': mix(metal, '#ffffff', 0.1), '--primary-hover': mix(metal, '#ffffff', 0.25), '--primary-dark': mix(metal, '#000000', 0.4), '--on-primary': bg,
    '--secondary': mix(second, '#ffffff', 0.45), '--secondary-hover': mix(second, '#ffffff', 0.55), '--secondary-dark': mix(second, '#000000', 0.3), '--on-secondary': bg,
    '--secondary-soft': mix(second, bg, 0.82), '--secondary-ink': mix(second, '#ffffff', 0.5),
    '--accent': metal, '--on-accent': bg, '--heading': mix(metal, '#ffffff', 0.35), '--kicker': mix(main, '#ffffff', 0.5),
    '--d1': mix(main, '#ffffff', 0.25), '--d2': mix(second, '#ffffff', 0.25), '--d4': mix(main, '#ffffff', 0.55),
    '--soft': mix(main, '#000000', 0.6), '--soft-ink': mix(metal, '#ffffff', 0.35),
    '--bg': bg, '--bar-bg': `${bg}f7`, '--bar-line': mix(main, '#000000', 0.5), '--line': mix(main, '#000000', 0.55),
    '--surface': surface, '--paper-bg': mix(main, '#000000', 0.76), '--label-bg': surface, '--field-bg': mix(main, '#000000', 0.86),
  };
}

export function applyColors(id, mode) {
  const root = document.documentElement;
  const c = COLORWAYS.find((x) => x.id === id);
  for (const k of COLOR_KEYS) root.style.removeProperty(k);
  if (!c || !c.main) return;
  for (const [k, v] of Object.entries(colorVars(c, mode === 'dark'))) root.style.setProperty(k, v);
}

function luminance(hex) {
  const m = /^#?([0-9a-f]{6})/i.exec(hex.trim());
  if (!m) return 1;
  const n = parseInt(m[1], 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

/** Lay a textile texture over the page (and the garden), in the wall's own colours. */
export function applyTexture(id, mode, place = 'page') {
  const root = document.documentElement;
  // (--bg-art was already reset by applyColors, which always runs first)
  root.style.removeProperty('--texture');
  root.style.removeProperty('--panel-texture');
  delete root.dataset.panelTex;
  if (!id || id === 'theme') return;
  const onPage = place !== 'panel';
  const onPanel = place !== 'page';
  if (id === 'none') { if (onPage) root.style.setProperty('--bg-art', 'none'); return; }
  const cs = getComputedStyle(root);
  const v = (k, d) => cs.getPropertyValue(k).trim() || d;
  const dark = mode === 'dark';
  const c = { a: v('--d1', '#b0105a'), b: v('--d2', '#2e7d4f'), m: v('--gold', '#c9a227'), ink: v('--ink', '#2a1a12') };
  // In dark mode the dye colours are lifted so the pattern still shows on a dark ground.
  if (dark) { c.a = v('--primary', c.a); c.b = v('--secondary', c.b); }
  // On a deep page the pattern is drawn in lighter shades, so it never melts into the background.
  const deep = !dark && luminance(v('--bg', '#ffffff')) < 0.4;
  const pc = deep ? { ...c, a: mix(c.a, '#ffffff', 0.55), b: mix(c.b, '#ffffff', 0.5), m: mix(c.m, '#ffffff', 0.3) } : c;
  if (onPage) {
    const css = textureCss(id, pc, { dark, op: dark ? 0.3 : deep ? 0.32 : 0.26 });
    if (css) { root.style.setProperty('--bg-art', css); root.style.setProperty('--texture', css); }
  }
  if (onPanel) {
    const css = textureCss(id, c, { dark, op: dark ? 0.18 : 0.14 });
    if (css) { root.style.setProperty('--panel-texture', css); root.dataset.panelTex = ''; }
  }
}

/* ---------- Motif Studio: a motif in each fixed spot ---------- */
const CARD_SIZE = [0, 13, 16, 19.5, 23.5, 28]; // % of the card's width, by size step
/** Width / height of a drawing, so different shapes can be matched by area (a tiger and a peacock
 *  of the same size step look equally big). */
function aspectOf(svg) {
  const vb = (svg.getAttribute('viewBox') || '0 0 100 100').split(/\s+/).map(Number);
  return vb[2] / vb[3] || 1;
}
function art(m, token, cls, i = 0) {
  return m === '@' ? draw(['@', cls], token, i) : icon(m, cls);
}
function slotEl(tag, slot, cell, token, studio, sel, cls, i = 0) {
  const box = document.createElement(tag);
  box.className = `${cls}${cell ? '' : ' is-empty'}${cell?.f ? ' is-flip' : ''}${sel === slot ? ' is-sel' : ''}`;
  if (studio) box.dataset.slot = slot;
  if (cell) {
    const svg = art(cell.m, token, 'slot-svg', i);
    const k = Math.sqrt(aspectOf(svg));
    box.style.setProperty('--k', k.toFixed(3));
    box.style.aspectRatio = (k * k).toFixed(3);
    box.append(svg);
  } else if (studio) {
    box.append(Object.assign(document.createElement('span'), { className: 'slot-plus', textContent: '+' }));
  }
  return box;
}
function renderStudio(st, token, { studio = false, sel = '' } = {}) {
  const invite = document.querySelector('.invite');
  if (invite) {
    invite.querySelector('.card-slots')?.remove();
    const wrap = document.createElement('div');
    wrap.className = 'card-slots';
    wrap.style.setProperty('--cs', `${CARD_SIZE[st.size] || CARD_SIZE[3]}%`);
    wrap.setAttribute('aria-hidden', 'true');
    for (const k of CARD_SLOTS) {
      if (!st.card[k] && !studio) continue;
      wrap.append(slotEl('span', k, st.card[k], token, studio, sel, `cs cs--${k}`));
    }
    invite.append(wrap);
  }
  const put = (sel2, items) => { const n = document.querySelector(sel2); if (n) n.replaceChildren(...items); };
  put('#crest', (st.crest || studio) ? [slotEl('span', 'crest', st.crest ? { m: st.crest } : null, token, studio, sel, 'st-crest')] : []);
  put('#band-top', Array.from({ length: BAND_SLOTS }, (_, i) => st.band[i] || studio
    ? slotEl('span', `b${i}`, st.band[i], token, studio, sel, 'st-band', i) : null).filter(Boolean));
  put('#band-bottom', st.foot || studio
    ? Array.from({ length: 5 }, (_, i) => slotEl('span', 'foot', st.foot ? { m: st.foot } : null, token, studio && i === 2, sel, 'st-foot', i + 1))
    : []);
  put('#hero-deco', []);
}

/** Use the chosen text style for headings, names and message cards (or the design's own). */
export function applyFont(id) {
  const root = document.documentElement;
  const f = fontById(id);
  if (!f.family) {
    root.style.removeProperty('--head-font');
    root.style.removeProperty('--card-font');
    return;
  }
  let link = document.getElementById('font-css');
  if (!link) {
    link = Object.assign(document.createElement('link'), { id: 'font-css', rel: 'stylesheet' });
    document.head.append(link);
  }
  const href = fontsCss([f]);
  if (link.href !== href) link.href = href;
  const stack = `${f.family}, var(--font)`;
  root.style.setProperty('--head-font', stack);
  root.style.setProperty('--card-font', stack);
}

export function applyTheme(settings, { mode } = {}) {
  const root = document.documentElement;
  const token = tokenFor(settings);
  const base = settings.theme === 'motifs' ? (settings.studio?.base || 'motifs') : '';
  root.dataset.theme = base && base !== 'motifs' ? base : (settings.theme || 'lotus');
  if (base) root.dataset.custom = 'motifs'; else delete root.dataset.custom;
  root.dataset.mode = mode || settings.mode || 'light';
  root.dataset.token = token;
  const vv = velvetVars(settings.palette);
  for (const [k, v] of Object.entries(vv)) {
    if (settings.theme === 'velvet') root.style.setProperty(k, v);
    else root.style.removeProperty(k);
  }
  applyFont(settings.font);
  applyColors(settings.colors, root.dataset.mode);
  applyTexture(settings.texture, root.dataset.mode, settings.texturePlace);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    requestAnimationFrame(() => { meta.content = getComputedStyle(root).getPropertyValue('--bg').trim() || '#fff8ec'; });
  }

  const studioOn = settings.theme === 'motifs';
  document.querySelector('.invite')?.querySelector('.card-slots')?.remove();
  document.querySelector('.hero')?.classList.toggle('has-studio', studioOn);
  if (studioOn) {
    renderStudio(settings.studio || defaultStudio(settings.motifs), token,
      { studio: root.classList.contains('is-studio'), sel: root.dataset.studioSel || '' });
  } else {
    const d = DECOR[settings.theme] || DECOR.lotus;
    const put = (sel, items) => { const n = document.querySelector(sel); if (n) n.replaceChildren(...items); };
    put('#hero-deco', d.hero.map((x, i) => draw(x, token, i)));
    put('#crest', d.crest.map((x) => draw(x, token, 0)));
    put('#band-top', d.band.map((x, i) => draw(x, token, i)));
    put('#band-bottom', Array.from({ length: d.bottom }, (_, i) => draw(['@', 'band-token'], token, i + 1)));
  }
  document.querySelectorAll('.js-token').forEach((n) => {
    n.replaceChildren(draw(['@', n.dataset.cls || ''], token, 0));
  });
  const invite = document.querySelector('.invite');
  if (invite) {
    invite.querySelectorAll('.invite-corner').forEach((n) => n.remove());
    if (settings.theme === 'velvet') {
      for (const c of ['tl', 'tr', 'bl', 'br']) invite.append(icon('corner', `invite-corner ${c}`));
    }
  }
  return token;
}
