// Interface text in 8 languages. Each language lives in js/lang/<id>.js and is only
// downloaded when chosen; anything missing falls back to English.
import { LANGS, LANG_IDS } from './config.js';
import en from './lang/en.js';

const loaded = { en };
let lang = 'en';
let mood = 'celebrate';      // 'remember' switches to the gentle wording (keys ending in _r)
let globals = {};            // {name}, {kicker}… filled in for every string

export const getLang = () => lang;
export const localeOf = (id = lang) => (LANGS.find((l) => l.id === id) || LANGS[0]).locale;

async function load(id) {
  if (!loaded[id]) {
    try { loaded[id] = (await import(`./lang/${id}.js`)).default; } catch (err) { console.warn('language', id, err); loaded[id] = {}; }
  }
  return loaded[id];
}

/**
 * Pick the language: the visitor's own earlier choice, else the wall's language,
 * else the phone's language if we have it, else English.
 */
export async function initI18n(preferred) {
  const saved = localStorage.getItem('lang');
  const phone = (navigator.language || '').slice(0, 2).toLowerCase();
  const pick = [saved, preferred, phone, 'en'].find((x) => LANG_IDS.includes(x));
  await setLang(pick, { remember: false });
}

export async function setLang(id, { remember = true } = {}) {
  lang = LANG_IDS.includes(id) ? id : 'en';
  await load(lang);
  if (remember) localStorage.setItem('lang', lang);
  applyI18n();
  document.querySelectorAll('select.lang-select').forEach((s) => { s.value = lang; });
}

export function setMood(m) { mood = m === 'remember' ? 'remember' : 'celebrate'; }
export function setGlobals(g) { globals = { ...globals, ...g }; }

function raw(key) {
  const cur = loaded[lang] || {};
  if (mood === 'remember') {
    const r = cur[`${key}_r`] ?? en[`${key}_r`];
    if (r != null) return r;
  }
  return cur[key] ?? en[key] ?? key;
}

/** Translated text. Arrays (like prompts) come back as arrays. */
export function t(key, params) {
  const s = raw(key);
  const all = { ...globals, ...params };
  const fill = (x) => (typeof x === 'string' ? x.replace(/\{(\w+)\}/g, (_, k) => (all[k] ?? '')) : x);
  return Array.isArray(s) ? s.map(fill) : fill(s);
}

/** Fill every element that has data-i18n / data-i18n-placeholder / data-i18n-aria. */
export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle('script-indic', lang !== 'en');
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}

/** Change which string an element shows, keeping it in sync with future language switches. */
export function setText(el, key) {
  el.dataset.i18n = key;
  el.textContent = t(key);
}

/** Fill a <select class="lang-select"> with the languages, in their own script. */
export function fillLangSelect(select, onChange) {
  select.replaceChildren(...LANGS.map((l) => {
    const o = document.createElement('option');
    o.value = l.id;
    o.textContent = l.name;
    return o;
  }));
  select.value = lang;
  select.addEventListener('change', async () => {
    await setLang(select.value);
    onChange?.();
  });
}

/** Dates like "18 December 2026", in the chosen language. */
export function formatDate(iso, withTime = false) {
  try {
    const opts = { day: 'numeric', month: 'long', year: 'numeric' };
    if (withTime) Object.assign(opts, { hour: 'numeric', minute: '2-digit' });
    // A bare date ("2026-12-18") is read as local midnight, not UTC.
    const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso);
    return new Intl.DateTimeFormat(localeOf(), opts).format(d);
  } catch { return ''; }
}
