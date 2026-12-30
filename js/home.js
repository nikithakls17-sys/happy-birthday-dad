// The front page: what it is, the designs, and walls made on this phone.
import { t, initI18n, applyI18n, fillLangSelect } from './i18n.js';
import { EVENTS, THEMES } from './config.js';
import { injectArt, icon } from './art.js';
import { myWalls, rememberWall } from './site.js';
import { DEMO, wallUrl, manageUrl, createUrl } from './routes.js';
import { seedSample } from './api.js';

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

function render() {
  applyI18n();
  document.title = `${t('appName')} · ${t('tagline')}`;
  $('#home-crest').replaceChildren(icon('lotus', 'c-pink'), icon('diya', 'c-gold'), icon('rose', 'c-red'), icon('candle', 'c-white'), icon('marigold', 'c-gold'));

  // Small tiles: tap one to start a wall with it already chosen.
  $('#occasions').replaceChildren(...EVENTS.filter((e) => e.id !== 'custom').map((e) => {
    const a = el('a', 'tile');
    a.href = createUrl(`?event=${e.id}`);
    a.append(el('span', 'tile-emoji', e.emoji), el('span', 'tile-name', t(`ev_${e.id}`)));
    return a;
  }));

  $('#designs').replaceChildren(...THEMES.map((th) => {
    const card = el('a', 'tile');
    card.href = createUrl(`?theme=${th.id}`);
    card.title = t(`th_${th.id}_d`);
    const sw = el('span', 'theme-swatch tile-swatch');
    const [bg, a, c] = th.swatch;
    sw.style.background = th.id === 'velvet'
      ? `radial-gradient(ellipse at 30% 0%, rgba(255,255,255,.18), transparent 60%), ${bg}`
      : `linear-gradient(135deg, ${bg} 0 60%, ${c} 60% 75%, ${a} 75%)`;
    sw.style.borderColor = th.id === 'velvet' ? '#d4af37' : a;
    sw.append(icon(th.token || 'jasmine', 'theme-icon c-pink'));
    card.append(sw, el('span', 'tile-name', t(`th_${th.id}`)));
    return card;
  }));

  const mine = myWalls();
  $('#mine-sec').hidden = !mine.length;
  const name = localStorage.getItem('myName');
  $('#home-greet').hidden = !(mine.length && name);
  if (name) $('#home-greet').textContent = t('greetBack', { name });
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

// Demo only: a ready-made wall with made-up guests to try sign-in, private messages and admins.
if (DEMO && seedSample && !myWalls().length) {
  $('#sample-box').hidden = false;
  $('#sample-btn').addEventListener('click', async (e) => {
    e.currentTarget.disabled = true;
    const made = await seedSample();
    rememberWall({ slug: made.slug, key: made.key, title: 'Sample · Ravi Sharma 60', event: 'birthday' });
    location.href = manageUrl(made.slug, made.key);
  });
}

injectArt();
await initI18n();
fillLangSelect($('#lang-select'), render);
render();
