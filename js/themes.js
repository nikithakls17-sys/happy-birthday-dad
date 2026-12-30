// Puts a design on the page: data attributes for themes.css, velvet colours,
// and the theme's illustrations in the hero, crest and the wall's borders.
import { THEMES, PALETTES, COLORWAYS, fontById, fontsCss } from './config.js';
import { textureCss } from './textures.js';
import { icon } from './art.js';

/** Which little thing each guest gets, for a wall's settings. */
export function tokenFor(settings) {
  const theme = THEMES.find((t) => t.id === settings.theme) || THEMES[0];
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
  '--garden-border', '--card-ring', '--field-bg', '--frame-a', '--frame-b', '--frame-c'];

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
      '--bg': tint, '--bar-bg': `${tint}f7`, '--bar-line': mix(tint, metal, 0.5), '--line': mix(tint, main, 0.16),
      '--surface': mix(tint, '#ffffff', 0.75), '--paper-bg': mix(tint, '#ffffff', 0.6), '--label-bg': mix(tint, '#ffffff', 0.8),
    };
  }
  const bg = mix(main, '#000000', 0.82);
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

/** Lay a textile texture over the page (and the garden), in the wall's own colours. */
export function applyTexture(id, mode) {
  const root = document.documentElement;
  root.style.removeProperty('--bg-art');
  root.style.removeProperty('--texture');
  if (!id || id === 'theme') return;
  if (id === 'none') { root.style.setProperty('--bg-art', 'none'); return; }
  const cs = getComputedStyle(root);
  const v = (k, d) => cs.getPropertyValue(k).trim() || d;
  const css = textureCss(id, { a: v('--d1', '#b0105a'), b: v('--d2', '#2e7d4f'), m: v('--gold', '#c9a227'), ink: v('--ink', '#2a1a12') }, { dark: mode === 'dark' });
  if (!css) return;
  root.style.setProperty('--bg-art', css);
  root.style.setProperty('--texture', css);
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
  root.dataset.theme = settings.theme || 'lotus';
  root.dataset.mode = mode || settings.mode || 'light';
  root.dataset.token = token;
  const vv = velvetVars(settings.palette);
  for (const [k, v] of Object.entries(vv)) {
    if (settings.theme === 'velvet') root.style.setProperty(k, v);
    else root.style.removeProperty(k);
  }
  applyFont(settings.font);
  applyColors(settings.colors, root.dataset.mode);
  applyTexture(settings.texture, root.dataset.mode);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    requestAnimationFrame(() => { meta.content = getComputedStyle(root).getPropertyValue('--bg').trim() || '#fff8ec'; });
  }

  const d = DECOR[settings.theme] || DECOR.lotus;
  const put = (sel, items) => { const n = document.querySelector(sel); if (n) n.replaceChildren(...items); };
  put('#hero-deco', d.hero.map((x, i) => draw(x, token, i)));
  put('#crest', d.crest.map((x) => draw(x, token, 0)));
  put('#band-top', d.band.map((x, i) => draw(x, token, i)));
  put('#band-bottom', Array.from({ length: d.bottom }, (_, i) => draw(['@', 'band-token'], token, i + 1)));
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
