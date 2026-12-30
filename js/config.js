// Everything a wall can be set to. Shared by the browser and the server
// (server/walls.js imports this file), so the two always agree.

/** Occasions. mood "remember" switches the wording to a gentle, remembrance tone. */
export const EVENTS = [
  { id: 'birthday',     emoji: '🎂', milestone: true },
  { id: 'anniversary',  emoji: '💞', milestone: true },
  { id: 'wedding',      emoji: '💍' },
  { id: 'engagement',   emoji: '💐' },
  { id: 'babyshower',   emoji: '🤱' },
  { id: 'naming',       emoji: '👶' },
  { id: 'housewarming', emoji: '🏡' },
  { id: 'graduation',   emoji: '🎓' },
  { id: 'retirement',   emoji: '🌅', milestone: true },
  { id: 'farewell',     emoji: '👋' },
  { id: 'festival',     emoji: '🪔', needsLabel: true },
  { id: 'memorial',     emoji: '🕯️', mood: 'remember' },
  { id: 'custom',       emoji: '✨', needsLabel: true },
];
export const EVENT_IDS = EVENTS.map((e) => e.id);
export const eventById = (id) => EVENTS.find((e) => e.id === id) || EVENTS[EVENTS.length - 1];

/**
 * Designs. "token" is the little thing each guest gets in the garden
 * (a lotus in the pond, a diya in the courtyard, …).
 */
export const THEMES = [
  { id: 'lotus',     token: 'lotus',    swatch: ['#f6ead0', '#8e1537', '#7cb85f'] },
  { id: 'rajwada',   token: 'diya',     swatch: ['#fbe3d4', '#b0164e', '#f0a500'] },
  { id: 'mughal',    token: 'rose',     swatch: ['#f3efe2', '#0e5a4a', '#c9a227'] },
  { id: 'cathedral', token: 'candle',   swatch: ['#f4f1ea', '#1d2f6f', '#c9a227'] },
  { id: 'kolam',     token: 'marigold', swatch: ['#fbf3dc', '#9b1c1c', '#2e7d32'] },
  { id: 'velvet',    token: null,       swatch: ['#4a0d1a', '#d4af37', '#4a0d1a'] },
];
export const THEME_IDS = THEMES.map((t) => t.id);

/** Two-colour velvet palettes: the velvet and the metal trim. */
export const PALETTES = [
  { id: 'maroon',  name: 'Maroon & Gold',      velvet: '#5c0f1f', metal: '#d4af37' },
  { id: 'emerald', name: 'Emerald & Gold',     velvet: '#0b4a3a', metal: '#d4af37' },
  { id: 'royal',   name: 'Royal Blue & Silver', velvet: '#16245e', metal: '#c9ced6' },
  { id: 'purple',  name: 'Purple & Gold',      velvet: '#3e1659', metal: '#e0b84f' },
  { id: 'peacock', name: 'Peacock & Copper',   velvet: '#0b4f5c', metal: '#d38b5d' },
  { id: 'rani',    name: 'Rani Pink & Gold',   velvet: '#8a0f4d', metal: '#e8c15a' },
  { id: 'black',   name: 'Black & Gold',       velvet: '#17130f', metal: '#d4af37' },
  { id: 'wine',    name: 'Wine & Rose Gold',   velvet: '#4b1023', metal: '#e4a98f' },
];
export const PALETTE_IDS = PALETTES.map((p) => p.id);

/** Text styles for headings, names and message cards. All free (SIL Open Font License) Google fonts.
 *  'theme' keeps each design's own heading font. Body text stays Noto for easy reading in every script. */
export const FONTS = [
  { id: 'theme' },
  { id: 'rozha',  name: 'Rozha One',   family: "'Rozha One'", g: 'Rozha+One' },
  { id: 'tiro',   name: 'Tiro',        family: "'Tiro Devanagari Hindi'", g: 'Tiro+Devanagari+Hindi' },
  { id: 'yatra',  name: 'Yatra One',   family: "'Yatra One'", g: 'Yatra+One' },
  { id: 'amita',  name: 'Amita',       family: "'Amita'", g: 'Amita:wght@700' },
  { id: 'cinzel', name: 'Cinzel',      family: "'Cinzel'", g: 'Cinzel:wght@600;700' },
  { id: 'gotu',   name: 'Gotu',        family: "'Gotu'", g: 'Gotu' },
  { id: 'kalam',  name: 'Kalam',       family: "'Kalam'", g: 'Kalam:wght@400;700' },
];
export const FONT_IDS = FONTS.map((f) => f.id);
export const fontById = (id) => FONTS.find((f) => f.id === id) || FONTS[0];
export const fontsCss = (list = FONTS) => `https://fonts.googleapis.com/css2?${list.filter((f) => f.g).map((f) => `family=${f.g}`).join('&')}&display=swap`;

/** Flowers for the velvet designs (also used as each guest's token there). */
export const FLOWERS = ['lotus', 'rose', 'marigold', 'jasmine', 'lily', 'hibiscus'];

/** Languages, in their own script. "font" is the Google Fonts family that covers the script. */
export const LANGS = [
  { id: 'en', name: 'English',   locale: 'en-IN' },
  { id: 'hi', name: 'हिन्दी',      locale: 'hi-IN' },
  { id: 'bn', name: 'বাংলা',       locale: 'bn-IN' },
  { id: 'mr', name: 'मराठी',       locale: 'mr-IN' },
  { id: 'te', name: 'తెలుగు',      locale: 'te-IN' },
  { id: 'ta', name: 'தமிழ்',       locale: 'ta-IN' },
  { id: 'kn', name: 'ಕನ್ನಡ',       locale: 'kn-IN' },
  { id: 'ml', name: 'മലയാളം',     locale: 'ml-IN' },
];
export const LANG_IDS = LANGS.map((l) => l.id);

export const LIMITS = { people: 30, name: 60, label: 60, title: 100, subtitle: 400, host: 80 };

/** Short name for headings: "Kishore", "Ravi & Sita", "Amma, Nanna & Ravi" or the group name. */
export function displayNames(settings) {
  const names = (settings.people || []).map((p) => p.name).filter(Boolean);
  if (settings.groupName) return settings.groupName;
  if (names.length <= 1) return names[0] || '';
  if (names.length <= 4) return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
  return `${names.slice(0, 3).join(', ')} & ${names.length - 3}+`;
}

/** A title can be one string, or one per language (e.g. { en: '…', te: '…' }). */
export function pickLocalized(value, lang) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[lang] || value.en || Object.values(value)[0] || '';
}
