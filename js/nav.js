// The app's main menu: a drawer that slides in from the left on the home, create, manage and
// designs pages. It lists the walls made on this phone, each with its own shortcuts.
import { t } from './i18n.js';
import { iconEl } from './icons.js';
import { myWalls } from './site.js';
import { soundOn, setSound, chime } from './sound.js';
import { home, createUrl, wallUrl, manageUrl, editUrl, adminManageUrl, DEMO } from './routes.js';

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const link = (href, ic, text, cls = '') => {
  const a = el('a', `nav-link ${cls}`.trim());
  a.href = href;
  a.append(iconEl(ic), el('span', '', text));
  return a;
};
const designsUrl = () => (DEMO ? 'designs.html' : '/designs.html');
const pretty = (slug) => slug.replace(/-[a-z0-9]{5}$/, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** Walls this phone helps run as an admin (signed in on the wall), that it did not make. */
function helpedWalls(mine) {
  const out = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    if (!k?.startsWith('person:')) continue;
    const slug = k.slice(7);
    if (mine.has(slug)) continue;
    try { const p = JSON.parse(localStorage.getItem(k)); if (p?.admin) out.push({ slug, name: p.name }); } catch { /* skip */ }
  }
  return out;
}

function wallCard(w, open) {
  const card = el('details', 'nav-wall');
  if (open) card.open = true;
  const sum = el('summary', 'nav-wall-head');
  sum.append(el('span', 'nav-wall-title', w.title || pretty(w.slug)), iconEl('chevron', 'nav-chev'));
  card.append(sum);
  const box = el('div', 'nav-wall-links');
  const m = (s) => `${manageUrl(w.slug, w.key)}&s=${s}`;
  box.append(
    link(`${wallUrl(w.slug)}#k=${encodeURIComponent(w.key)}`, 'eye', t('navOpen')),
    link(m('share'), 'send', t('navShare')),
    link(editUrl(w.slug, w.key), 'palette', t('navEdit')),
    link(m('admins'), 'crown', t('navAdmins')),
    link(m('people'), 'key', t('navPeople')),
    link(m('settings'), 'settings', t('navSettings')),
    link(m('wall'), 'download', t('navDownload')),
  );
  card.append(box);
  return card;
}

export function mountNav({ current = '', slot = '', dockable = true } = {}) {
  if (document.getElementById('app-nav')) return;
  let bar = document.querySelector('.topbar');
  if (!bar) {
    bar = el('div', 'topbar');
    (document.querySelector('.site-toran') || document.body.firstChild).after(bar);
  }
  const btn = el('button', 'pill-btn nav-btn');
  btn.type = 'button';
  btn.setAttribute('aria-controls', 'app-nav');
  btn.setAttribute('aria-expanded', 'false');
  btn.append(iconEl('menu'), el('span', 'nav-btn-text', t('navMenu')));
  const first = bar.firstElementChild;
  if (slot && bar.querySelector(slot)) bar.querySelector(slot).prepend(btn);
  else if (first && first.tagName === 'SPAN' && !first.textContent.trim()) first.replaceWith(btn);
  else bar.prepend(btn);

  const scrim = el('div', 'nav-scrim');
  const nav = el('nav', 'app-nav');
  nav.id = 'app-nav';
  nav.setAttribute('aria-label', t('navMenu'));
  nav.hidden = true;
  scrim.hidden = true;

  const head = el('div', 'nav-head');
  const brand = el('a', 'nav-brand');
  brand.href = home();
  brand.append(iconEl('lotus'), el('span', '', t('appName')));
  const close = el('button', 'nav-close');
  close.type = 'button';
  close.setAttribute('aria-label', t('close') === 'close' ? 'Close' : t('close'));
  close.append(iconEl('x'));
  head.append(brand, close);
  const myName = localStorage.getItem('myName');
  if (myName) {
    const me = el('span', 'nav-me');
    me.append(iconEl('user'), el('span', '', myName));
    head.append(me);
  }

  const main = el('div', 'nav-group');
  main.append(
    link(home(), 'home', t('navHome'), current === 'home' ? 'is-here' : ''),
    link(createUrl(), 'plus', t('navCreate'), `nav-cta ${current === 'create' ? 'is-here' : ''}`),
    link(designsUrl(), 'grid', t('navDesigns'), current === 'designs' ? 'is-here' : ''),
  );

  const walls = myWalls();
  const mine = new Set(walls.map((w) => w.slug));
  const list = el('div', 'nav-group');
  list.append(el('p', 'nav-label', t('navMyWalls')));
  if (walls.length) walls.forEach((w, i) => list.append(wallCard(w, i === 0 && walls.length < 4)));
  else list.append(el('p', 'nav-empty', t('navNoWalls')));

  const helped = helpedWalls(mine);
  if (helped.length) {
    list.append(el('p', 'nav-label', t('navHelping')));
    helped.forEach((h) => {
      const row = el('div', 'nav-helped');
      row.append(el('span', 'nav-wall-title', pretty(h.slug)), link(wallUrl(h.slug), 'eye', t('navOpen')), link(adminManageUrl(h.slug), 'settings', t('navManage')));
      list.append(row);
    });
  }

  const prefs = el('div', 'nav-group');
  const snd = el('button', 'nav-link nav-switch');
  snd.type = 'button';
  snd.setAttribute('role', 'switch');
  const paint = () => {
    snd.setAttribute('aria-checked', String(soundOn()));
    snd.replaceChildren(iconEl(soundOn() ? 'bell' : 'bell-off'), el('span', '', t('navSound')), el('span', 'nav-switch-knob'));
  };
  snd.addEventListener('click', () => { setSound(!soundOn()); paint(); if (soundOn()) chime(); });
  paint();
  prefs.append(snd);
  nav.append(head, main, list, prefs);
  document.body.append(scrim, nav);

  // Laptops: the menu stays docked on the left until someone hides it (remembered).
  const wide = matchMedia(dockable ? '(min-width: 1100px)' : '(min-width: 99999px)');
  const html = document.documentElement;
  const dock = (on) => {
    nav.classList.toggle('is-docked', on);
    html.classList.toggle('nav-docked', on);
    if (on) { nav.hidden = false; nav.classList.add('is-open'); scrim.hidden = true; scrim.classList.remove('is-open'); html.classList.remove('nav-locked'); }
    btn.hidden = on;
    close.setAttribute('aria-label', on ? t('navHide') : (t('close') === 'close' ? 'Close' : t('close')));
    close.replaceChildren(iconEl(on ? 'back' : 'x'));
    close.title = on ? t('navHide') : '';
  };
  const fit = () => {
    if (wide.matches) dock(localStorage.getItem('navHidden') !== '1');
    else { dock(false); nav.classList.remove('is-open'); nav.hidden = true; }
  };
  wide.addEventListener('change', fit);

  const set = (open) => {
    if (wide.matches) { // on a laptop, open = dock it again; close = hide it
      localStorage.setItem('navHidden', open ? '0' : '1');
      if (!open) { nav.classList.remove('is-open'); setTimeout(() => { if (!nav.classList.contains('is-open')) { dock(false); nav.hidden = true; } }, 260); html.classList.remove('nav-docked'); btn.hidden = false; btn.focus({ preventScroll: true }); }
      else { nav.hidden = false; requestAnimationFrame(() => dock(true)); }
      return;
    }
    btn.setAttribute('aria-expanded', String(open));
    if (open) {
      nav.hidden = false; scrim.hidden = false;
      requestAnimationFrame(() => { nav.classList.add('is-open'); scrim.classList.add('is-open'); });
      document.documentElement.classList.add('nav-locked');
      close.focus();
    } else {
      nav.classList.remove('is-open'); scrim.classList.remove('is-open');
      document.documentElement.classList.remove('nav-locked');
      setTimeout(() => { if (!nav.classList.contains('is-open')) { nav.hidden = true; scrim.hidden = true; } }, 260);
      btn.focus({ preventScroll: true });
    }
  };
  btn.addEventListener('click', () => set(true));
  close.addEventListener('click', () => set(false));
  scrim.addEventListener('click', () => set(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) set(false); });
  nav.addEventListener('click', (e) => { if (e.target.closest('a') && !wide.matches) set(false); });
  fit();
}
