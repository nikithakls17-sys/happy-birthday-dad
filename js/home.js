// The front page: what it is, the designs, and walls made on this phone.
import { t, initI18n, applyI18n, fillLangSelect } from './i18n.js';
import { EVENTS, THEMES } from './config.js';
import { injectArt, icon } from './art.js';
import { myWalls } from './site.js';
import { wallUrl, manageUrl } from './routes.js';

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

function render() {
  applyI18n();
  document.title = `${t('appName')} · ${t('tagline')}`;
  $('#home-crest').replaceChildren(icon('lotus', 'c-pink'), icon('diya', 'c-gold'), icon('rose', 'c-red'), icon('candle', 'c-white'), icon('marigold', 'c-gold'));

  $('#designs').replaceChildren(...THEMES.map((th) => {
    const card = el('div', 'theme-card');
    const sw = el('span', 'theme-swatch');
    const [bg, a, c] = th.swatch;
    sw.style.background = th.id === 'velvet'
      ? `radial-gradient(ellipse at 30% 0%, rgba(255,255,255,.18), transparent 60%), ${bg}`
      : `linear-gradient(135deg, ${bg} 0 60%, ${c} 60% 75%, ${a} 75%)`;
    sw.style.borderColor = th.id === 'velvet' ? '#d4af37' : a;
    sw.append(icon(th.token || 'jasmine', 'theme-icon c-pink'));
    const txt = el('span', 'theme-text');
    txt.append(el('span', 'theme-name', t(`th_${th.id}`)), el('span', 'theme-desc', t(`th_${th.id}_d`)));
    card.append(sw, txt);
    return card;
  }));

  $('#occasions').replaceChildren(...EVENTS.filter((e) => e.id !== 'custom').map((e) => el('span', '', `${e.emoji} ${t(`ev_${e.id}`)}`)));

  const mine = myWalls();
  $('#mine-sec').hidden = !mine.length;
  $('#mine').replaceChildren(...mine.map((w) => {
    const row = el('div', 'my-wall');
    row.append(el('span', 'my-wall-name', w.title || w.slug));
    const open = el('a', 'btn btn-ghost', t('view'));
    open.href = wallUrl(w.slug);
    const manage = el('a', 'btn btn-secondary', t('manage'));
    manage.href = manageUrl(w.slug, w.key);
    row.append(open, manage);
    return row;
  }));
}

injectArt();
await initI18n();
fillLangSelect($('#lang-select'), render);
render();
