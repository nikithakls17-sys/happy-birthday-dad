// Cleaning up a wall's settings. Shared by the server (server/walls.js) and the demo version
// that runs without a server, so both accept exactly the same things.
import {
  EVENT_IDS, THEME_IDS, PALETTE_IDS, FLOWERS, FONT_IDS, COLORWAY_IDS, TEXTURES, TEXTURE_PLACES, MOTIFS, STUDIO_ART, CARD_SLOTS, BAND_SLOTS, STUDIO_BASES, STUDIO_SIZES, ANIMATIONS, LANG_IDS, LIMITS, eventById,
} from './config.js';

const str = (v, max) => {
  const s = typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
  return s ? s.slice(0, max) : null;
};
const longStr = (v, max) => {
  const s = typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim() : '';
  return s ? s.slice(0, max) : null;
};
const oneOf = (v, list, def) => (list.includes(v) ? v : def);
const num = (v, lo, hi, def) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.min(hi, Math.max(lo, n)) * 10) / 10 : def; };
/** Motif Studio: which motif sits in each fixed spot (see CARD_SLOTS in config.js). */
function studioOf(v) {
  if (!v || typeof v !== 'object') return null;
  const art = (x) => (STUDIO_ART.includes(x) ? x : null);
  const cell = (c) => (c && art(c.m) ? { m: c.m, f: Boolean(c.f) } : null);
  const card = {};
  for (const k of CARD_SLOTS) { const c = cell(v.card?.[k]); if (c) card[k] = c; }
  const band = Array.from({ length: BAND_SLOTS }, (_, i) => cell(Array.isArray(v.band) ? v.band[i] : null));
  return {
    base: oneOf(v.base, STUDIO_BASES, 'motifs'),
    crest: art(v.crest), foot: art(v.foot),
    size: Math.round(num(v.size, 1, STUDIO_SIZES, 3)),
    card, band,
  };
}

/** A title / subtitle may be a single string or one string per language. */
function localized(v, max) {
  if (typeof v === 'string') return str(v, max);
  if (v && typeof v === 'object') {
    const out = {};
    for (const lang of LANG_IDS) { const s = str(v[lang], max); if (s) out[lang] = s; }
    return Object.keys(out).length ? out : null;
  }
  return null;
}

/** Clean up settings sent by the browser. Throws a friendly error if something required is missing. */
export function normalizeSettings(input = {}) {
  const event = oneOf(input.event, EVENT_IDS, 'custom');
  const people = (Array.isArray(input.people) ? input.people : [])
    .map((p) => ({ name: str(p && p.name, LIMITS.name) }))
    .filter((p) => p.name)
    .slice(0, LIMITS.people);
  if (!people.length) throw Object.assign(new Error('Please add at least one name.'), { status: 400 });

  const milestone = Number.parseInt(input.milestone, 10);
  const date = typeof input.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : null;
  const label = str(input.eventLabel, LIMITS.label);
  if (eventById(event).needsLabel && !label) {
    throw Object.assign(new Error('Please name the occasion.'), { status: 400 });
  }
  return {
    event,
    eventLabel: label,
    milestone: eventById(event).milestone && milestone > 0 && milestone < 200 ? milestone : null,
    date,
    people,
    groupName: people.length > 2 ? str(input.groupName, LIMITS.title) : null,
    title: localized(input.title, LIMITS.title),
    subtitle: typeof input.subtitle === 'object' ? localized(input.subtitle, LIMITS.subtitle) : longStr(input.subtitle, LIMITS.subtitle),
    host: str(input.host, LIMITS.host),
    theme: oneOf(input.theme, THEME_IDS, 'lotus'),
    mode: oneOf(input.mode, ['light', 'dark'], 'light'),
    palette: oneOf(input.palette, PALETTE_IDS, 'maroon'),
    flower: oneOf(input.flower, FLOWERS, 'lotus'),
    font: oneOf(input.font, FONT_IDS, 'theme'),
    colors: oneOf(input.colors, COLORWAY_IDS, 'theme'),
    texture: oneOf(input.texture, TEXTURES, 'theme'),
    motifs: [...new Set((Array.isArray(input.motifs) ? input.motifs : []).filter((m) => MOTIFS.includes(m)))].slice(0, 3),
    studio: studioOf(input.studio),
    animation: oneOf(input.animation, ANIMATIONS, 'design'),
    texturePlace: oneOf(input.texturePlace, TEXTURE_PLACES, 'page'),
    lang: oneOf(input.lang, LANG_IDS, 'en'),
    // public: everyone with the link reads every message. private: guests see only their own;
    // the host and the family link see everything.
    privacy: oneOf(input.privacy, ['public', 'private'], 'public'),
  };
}

/** The readable part of a wall's address, e.g. "kishore-kumar-50". */
export function slugBase(settings) {
  const base = [settings.people.map((p) => p.name).slice(0, 2).join(' '), settings.milestone || '']
    .join(' ')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  // A name in an Indian script leaves no Latin letters: use the event instead of a bare number.
  return (/[a-z]/.test(base) ? base : [settings.event, settings.milestone || ''].filter(Boolean).join('-')) || 'wishes';
}
