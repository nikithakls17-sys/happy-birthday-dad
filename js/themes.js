// Puts a design on the page: data attributes for themes.css, velvet colours,
// and the theme's illustrations in the hero, crest and the wall's borders.
import { THEMES, PALETTES, fontById, fontsCss } from './config.js';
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
