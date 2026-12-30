// The front page: what it is, the designs, and walls made on this phone.
import { t, initI18n, applyI18n, fillLangSelect } from './i18n.js';
import { EVENTS, THEMES } from './config.js';
import { injectArt, icon } from './art.js';
import { myWalls, rememberWall } from './site.js';
import { iconEl } from './icons.js';
import { fitPhones } from './phone.js';
import { mountNav } from './nav.js';
import { DEMO, wallUrl, manageUrl, createUrl } from './routes.js';
import { seedSample } from './api.js';

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

function render() {
  applyI18n();
  document.title = `${t('appName')} · ${t('tagline')}`;

  // Small tiles: tap one to start a wall with it already chosen.
  $('#occasions').replaceChildren(...EVENTS.filter((e) => e.id !== 'custom').map((e) => {
    const a = el('a', 'tile');
    a.href = createUrl(`?event=${e.id}`);
    a.title = t(`ev_${e.id}`);
    a.append(iconEl(e.icon, 'tile-ic'), el('span', 'tile-name', t(`ev_${e.id}`).split(' / ')[0]));
    return a;
  }));

  $('#designs').replaceChildren(...THEMES.filter((th) => !th.hidden).map((th) => {
    const card = el('a', 'tile');
    card.href = createUrl(`?theme=${th.id}`);
    card.title = t(`th_${th.id}_d`);
    const sw = el('span', 'theme-swatch tile-swatch');
    const [bg, a, c] = th.swatch;
    sw.style.background = th.id === 'velvet'
      ? `radial-gradient(ellipse at 30% 0%, rgba(255,255,255,.18), transparent 60%), ${bg}`
      : `linear-gradient(135deg, ${bg} 0 60%, ${c} 60% 75%, ${a} 75%)`;
    sw.style.borderColor = th.id === 'velvet' ? '#d4af37' : a;
    sw.append(icon(th.motif || th.token || 'jasmine', 'theme-icon c-pink'));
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
if (false && DEMO && seedSample && !myWalls().length) { // hidden for now: no made-up data
  $('#sample-box').hidden = false;
  $('#sample-btn').addEventListener('click', async (e) => {
    e.currentTarget.disabled = true;
    const made = await seedSample();
    rememberWall({ slug: made.slug, key: made.key, title: 'Sample · Ravi Sharma 60', event: 'birthday' });
    location.href = manageUrl(made.slug, made.key);
  });
}

// A live example wall beside the words: it shows each design in turn, fades between them and
// slowly scrolls down each one, so visitors see the whole wall.
const SHOW = [
  { theme: 'lotus', people: [{ name: 'Appa' }], milestone: 60 },
  { theme: 'rajwada', people: [{ name: 'Amma' }, { name: 'Appa' }], event: 'anniversary', milestone: 25 },
  { theme: 'mughal', people: [{ name: 'Zara' }, { name: 'Kabir' }], event: 'wedding' },
  { theme: 'kolam', people: [{ name: 'Paati' }], milestone: 80 },
  { theme: 'motifs', people: [{ name: 'Ananya' }], milestone: 21, motifs: ['tiger', 'peacock', 'elephant'] },
];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let showAt = 0;
let showTimer = null;
let glide = 0;
function renderDots() {
  const box = $('#show-dots');
  box.replaceChildren(...SHOW.map((s, i) => {
    const b = el('button', 'show-dot');
    b.type = 'button';
    b.setAttribute('aria-label', t(`th_${s.theme}`));
    b.setAttribute('aria-pressed', String(i === showAt % SHOW.length));
    b.addEventListener('click', () => { showAt = i; switchShow(); restartTimer(); });
    return b;
  }));
  $('#show-name').textContent = t(`th_${SHOW[showAt % SHOW.length].theme}`);
}
function postShow() {
  const frame = $('#hero-preview');
  if (!frame?.contentWindow) return;
  const s = SHOW[showAt % SHOW.length];
  frame.contentWindow.postMessage({ type: 'preview', settings: { event: 'birthday', mode: 'light', lang: document.documentElement.lang || 'en', ...s }, showcase: true, cover: null, lang: document.documentElement.lang || 'en' }, location.origin);
  renderDots();
  // Glide slowly from the invitation down to the flowers, like someone scrolling.
  cancelAnimationFrame(glide);
  if (calm) return;
  const win = frame.contentWindow;
  try { win.document.documentElement.style.scrollBehavior = 'auto'; win.scrollTo(0, 0); } catch { return; }
  const start = performance.now() + 900;
  const step = (now) => {
    const p = Math.min(1, Math.max(0, (now - start) / 4200));
    const ease = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    try { win.scrollTo(0, ease * Math.min(720, win.document.documentElement.scrollHeight - win.innerHeight)); } catch { return; }
    if (p < 1) glide = requestAnimationFrame(step);
  };
  glide = requestAnimationFrame(step);
}
function switchShow() {
  const screen = $('.phone--hero .phone-screen');
  screen.classList.add('is-switching');
  setTimeout(() => { postShow(); setTimeout(() => screen.classList.remove('is-switching'), 250); }, calm ? 0 : 320);
}
function restartTimer() {
  clearInterval(showTimer);
  if (!calm) showTimer = setInterval(() => { showAt += 1; switchShow(); }, 7000);
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.data?.type !== 'preview-ready') return;
  postShow();
  restartTimer();
});

/* "Made for …" cycles through the occasions */
const FOR = ['birthday', 'wedding', 'anniversary', 'housewarming', 'babyshower', 'retirement', 'naming', 'graduation'];
let forAt = 0;
function showFor() {
  const w = $('#hero-for-word');
  w.classList.remove('is-in');
  void w.offsetWidth;
  w.textContent = t(`ev_${FOR[forAt % FOR.length]}`);
  w.classList.add('is-in');
}
if (!calm) setInterval(() => { forAt += 1; showFor(); }, 2600);

/* A slow band of every occasion */
function renderMarquee() {
  const items = EVENTS.filter((e) => e.id !== 'custom').map((e) => {
    const s = el('span', 'mq-item');
    s.append(iconEl(e.icon), el('span', '', t(`ev_${e.id}`).split(' / ')[0]));
    return s;
  });
  $('#marquee').replaceChildren(...items, ...items.map((n) => n.cloneNode(true)));
}

/* Pictures next to the phone, and sections that rise into view */
document.querySelectorAll('.js-art').forEach((n) => n.append(icon(n.dataset.art, 'art-svg')));
const io = new IntersectionObserver((entries) => entries.forEach((en) => {
  if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
}), { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((n) => io.observe(n));

injectArt();
fitPhones();
await initI18n();
mountNav({ current: 'home' });
fillLangSelect($('#lang-select'), () => { render(); renderMarquee(); renderDots(); showFor(); });
render();
renderMarquee();
renderDots();
showFor();
