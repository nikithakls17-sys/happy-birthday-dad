import { t, getLang, initI18n, applyI18n, setText, setMood, setGlobals, fillLangSelect, formatDate } from './i18n.js';
import * as api from './api.js';
import { injectArt, icon } from './art.js';
import { applyTheme, tokenFor, GARDEN_KEY, colorsFor } from './themes.js';
import { displayNames, pickLocalized, eventById } from './config.js';
import { DEMO, wallUrl, pageSlug, adminManageUrl } from './routes.js';
import { toast, myWalls } from './site.js';
import { iconEl } from './icons.js';
import { chime } from './sound.js';
import { mountNav } from './nav.js';

const $ = (sel) => document.querySelector(sel);
const PAGE_SIZE = 12;
const MAX_RECORD_SECONDS = 5 * 60;
const PHOTO_FULL_PX = 1600;  // longest side of the full-size photo
const PHOTO_THUMB_PX = 640;  // longest side of the gallery thumbnail
const PHOTOS_SHOWN_PER_CARD = 4;

// The wall comes inside the page (see server renderWall); the preview gets it by postMessage.
// In the demo version the page is a plain file: wall.html?w=<slug> loads the wall from this browser.
let WALL = null;
try { WALL = JSON.parse(document.getElementById('wall-data').textContent || 'null'); } catch { /* demo file */ }
if (DEMO && pageSlug()) WALL = await api.fetchWall(pageSlug()).catch(() => null);
if (DEMO && pageSlug() && !WALL) location.replace('not-found.html');
const PREVIEW = !WALL;
let wall = WALL || { slug: '_preview', settings: { event: 'birthday', people: [{ name: '…' }], theme: 'lotus', mode: 'light' }, cover: null };
let token = 'lotus';

/* ---------- who is looking ----------
 * Guests sign in with a name and a 4-digit PIN (new user / existing user) before they write.
 * On a private wall a guest sees a flower for everyone but can open only their own messages; the host
 * (#k=…, the manage key) and admins see everything. Opening the admin link (#a=…) and signing in makes
 * someone an admin. The server enforces all of this; here we only pass the right secret along. */
const isPrivate = () => wall.settings.privacy === 'private';
const OWN_KEY = `own:${wall.slug}`;
function ownMap() { try { return JSON.parse(localStorage.getItem(OWN_KEY) || '{}'); } catch { return {}; } }
const PERSON_KEY = `person:${wall.slug}`;
/** The signed-in person on this phone: { token, name, admin } or null. */
function myself() { try { return JSON.parse(localStorage.getItem(PERSON_KEY) || 'null'); } catch { return null; } }
let invite = ''; // the admin link's secret, until the person signs in
if (!PREVIEW) {
  const hash = new URLSearchParams(location.hash.slice(1));
  invite = hash.get('a') || hash.get('f') || '';
  api.setAuth({ key: hash.get('k') || '', person: myself()?.token || '', own: Object.values(ownMap()) });
}

const state = {
  access: 'guest', // host | admin | guest (the server says which, with the first page of messages)
  messages: [],
  offset: 0,
  total: null,
  loading: false,
  done: false,
  photos: [],          // { key, full: Blob, thumb: Blob, w, h, url }
  preparing: 0,        // photos still being compressed
  voice: null,         // Blob
  sending: false,
  lightbox: { list: [], index: 0, name: '' },
};

/* ================= helpers ================= */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
}

function firstLetter(name) {
  const s = (name || '?').trim();
  if (window.Intl && Intl.Segmenter) {
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)[Symbol.iterator]().next();
    if (!seg.done) return seg.value.segment.toUpperCase();
  }
  return [...s][0]?.toUpperCase() || '?';
}

const AVATAR_COLORS = ['#8e1537', '#1f5e2c', '#a33a00', '#6a1b9a', '#00695c', '#ad1457', '#4e342e', '#1565c0'];
function colorIndex(name) {
  let h = 0;
  for (const ch of name || '') h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}
const colorFor = (name) => AVATAR_COLORS[colorIndex(name) % AVATAR_COLORS.length];


function plural(key, n) { return n === 1 ? t(`${key}1`) : t(key, { n }); }

/* ================= text size ================= */

function setTextSize(size) {
  document.documentElement.dataset.size = size;
  localStorage.setItem('textSize', size);
  document.querySelectorAll('.size-btn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === size)));
}
document.querySelectorAll('.size-btn').forEach((b) => b.addEventListener('click', () => setTextSize(b.dataset.size)));
setTextSize(document.documentElement.dataset.size || 'm');

/* ================= the invitation (hero) ================= */

function kickerText(s) {
  if (s.event === 'custom') return s.eventLabel || '';
  if (s.event === 'festival') return t('kicker_festival', { label: s.eventLabel || '' });
  return t(`kicker_${s.event}`);
}

function renderHero() {
  const s = wall.settings;
  const lang = getLang();
  const names = displayNames(s);
  const kicker = kickerText(s);
  setMood(eventById(s.event).mood);
  setGlobals({ name: names, kicker, host: s.host || '' });

  $('#hero-kicker').textContent = kicker;
  $('#hero-kicker').hidden = !kicker;
  const title = pickLocalized(s.title, lang) || names;
  $('#hero-title').textContent = title;
  document.title = [kicker, title].filter(Boolean).join(' · ');

  const med = $('#medallion');
  med.replaceChildren();
  med.classList.toggle('has-photo', !!wall.cover);
  if (wall.cover) {
    const img = new Image();
    img.alt = names;
    img.src = wall.cover;
    med.append(img);
  } else if (s.milestone) {
    med.append(el('span', 'medallion-num', String(s.milestone)));
    const yrs = el('span', 'medallion-years', t('years'));
    const box = el('span');
    box.append(med.lastChild, yrs);
    med.append(box);
  }
  med.hidden = !wall.cover && !s.milestone;
  $('#milestone-ribbon').textContent = s.milestone ? t('yearsN', { n: s.milestone }) : '';
  $('#milestone-ribbon').hidden = !(wall.cover && s.milestone);

  $('#hero-date').textContent = s.date ? formatDate(s.date) : '';
  $('#hero-date').hidden = !s.date;
  $('#hero-sub').textContent = pickLocalized(s.subtitle, lang) || t('subtitle');
  $('#hero-host').textContent = s.host ? t('hostedBy', { host: s.host }) : '';
  setText($('#garden-title'), GARDEN_KEY[token] || 'gardenLotus');
  renderPrivacyNote();
}

/** Who can read what: small print at the very end of the page, never up top. */
function renderPrivacyNote() {
  const note = $('#privacy-note');
  note.hidden = !isPrivate();
  if (isPrivate()) note.textContent = t(state.access === 'guest' ? 'privNoteGuest' : 'privNoteFamily');
  setText($('#thanks-body'), isPrivate() ? 'privThanks' : 'thanksBody');
}

/** A gentle animation that suits each design: ripples on the lotus pond, sparks rising from the
 *  Rajwada diyas, stars over the Mughal garden, rangoli dots blooming in the Kolam courtyard and
 *  paper kites over Motifs of India. Only a few, slowly, and none for people who turn motion off. */
const FX = { lotus: ['ripples', 7], rajwada: ['sparks', 10], mughal: ['stars', 12], kolam: ['rangoli', 7], motifs: ['kites', 4], cathedral: ['stars', 10], velvet: ['stars', 10] };
function addAmbient() {
  const root = document.documentElement;
  const choice = wall.settings.animation || 'design';
  let box = document.querySelector('.wall-fx');
  if (choice === 'none') { box?.remove(); return; }
  const [kind, n] = choice === 'petals' ? ['petals', 9] : root.dataset.custom === 'motifs' ? FX.motifs : (FX[root.dataset.theme] || FX.lotus);
  if (box?.dataset.fx === kind) return;
  box?.remove();
  box = document.createElement('div');
  box.className = 'wall-fx';
  box.dataset.fx = kind;
  box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i += 1) box.append(document.createElement('i'));
  document.body.prepend(box);
}

function applyDesign() {
  const mode = PREVIEW ? wall.settings.mode : (localStorage.getItem(`mode:${wall.slug}`) || wall.settings.mode);
  token = applyTheme(wall.settings, { mode });
  addAmbient();
  $('#mode-btn').replaceChildren(iconEl(document.documentElement.dataset.mode === 'dark' ? 'sun' : 'moon'));
}

$('#mode-btn').addEventListener('click', () => {
  const next = document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark';
  if (!PREVIEW) localStorage.setItem(`mode:${wall.slug}`, next);
  token = applyTheme(wall.settings, { mode: next });
  $('#mode-btn').replaceChildren(iconEl(next === 'dark' ? 'sun' : 'moon'));
});

/* ================= language ================= */

function refreshLanguage() {
  renderHero();
  applyI18n();
  renderChips();
  showPrompt(false);
  updateCount();
  updatePhotoUi();
  updateInviteLinks();
  renderMe();
  // Re-draw cards so dates and labels switch language too.
  assignLotusColors(state.messages);
  $('#wall').replaceChildren(...state.messages.map(renderLotus));
  if (!msgView.hidden && currentMsg) fillMessage(currentMsg);
  $('#gallery').replaceChildren(...gallery.items.map(renderFrame));
  if (!state.loading) setStatus(state.messages.length ? '' : (state.done ? t('empty') : ''));
}

function updateInviteLinks() {
  const url = PREVIEW ? location.href : wallUrl(wall.slug);
  const href = `https://wa.me/?text=${encodeURIComponent(`${t('inviteText')} ${url}`)}`;
  document.querySelectorAll('.js-invite').forEach((a) => { a.href = href; });
}

/* ================= wall ================= */

const pond = $('#wall');

function setStatus(text) { $('#wall-status').textContent = text; }

function updateCount() {
  const n = state.total ?? state.messages.length;
  $('#wall-count').textContent = n ? `· ${plural('count', n)}` : '';
}


const photosOf = (m) => (Array.isArray(m.photos) ? m.photos : []);


/**
 * Visitors don't pick a colour: each lotus (or diya, rose…) gets one automatically. It's based on the
 * message id, so it looks random but stays the same on every visit, and it is nudged
 * to the next colour if it would match the lotus beside it.
 */
function lotusColorFor(m, neighbour) {
  const colors = colorsFor(token);
  let i = colorIndex(`${m.id}~`) % colors.length;
  if (neighbour && colors[i] === neighbour) i = (i + 1) % colors.length;
  return colors[i];
}

/** Give each message in order a colour that differs from the one before it. */
function assignLotusColors(list) {
  let prev = null;
  for (const m of list) {
    m.lotusColor = lotusColorFor(m, prev);
    prev = m.lotusColor;
  }
}

/** One lotus in the pond, on a stem of its own height. Tapping it opens the message. */
function renderLotus(m) {
  const btn = el('button', 'lotus');
  btn.type = 'button';
  btn.dataset.id = m.id;
  btn.setAttribute('aria-label', t('openMessage', { name: m.name }));
  const h = colorIndex(m.id || m.name);
  btn.style.setProperty('--stem', `${0.5 + (h % 6) * 0.55}rem`);

  const head = el('span', `lotus-head c-${m.lotusColor || lotusColorFor(m)}`);
  head.append(icon(token));
  if (m.locked) btn.classList.add('locked');
  if (m.mine) btn.classList.add('mine');
  const badges = m.locked ? ['lock'] : [...(photosOf(m).length ? ['camera'] : []), ...(m.voice_path ? ['mic'] : [])];
  if (badges.length) {
    const b = el('span', 'lotus-icons');
    b.append(...badges.map((n) => iconEl(n)));
    head.append(b);
  }

  const label = el('span', 'lotus-label');
  const name = el('span', 'lotus-name', m.name);
  name.dir = 'auto';
  label.append(name);
  if (m.relation) {
    const rel = el('span', 'lotus-rel', m.relation);
    rel.dir = 'auto';
    label.append(rel);
  }
  if (m.mine) label.append(el('span', 'lotus-mine', t('yours')));
  btn.append(head, label, el('span', 'lotus-stem'), el('span', 'lotus-pad'));
  btn.addEventListener('click', () => openMessage(m.id));
  return btn;
}

/* ================= photo gallery ================= */

const GALLERY_PAGE = 9;
const gallery = { items: [], cursor: 0, done: false, loading: false };

function renderFrame(p) {
  const b = el('button', 'frame');
  b.type = 'button';
  b.setAttribute('aria-label', t('openMessage', { name: p.name }));
  const img = new Image();
  img.loading = 'lazy';
  img.decoding = 'async';
  img.alt = t('photoBy', { name: p.name });
  img.src = api.publicUrl(p.thumb || p.full);
  const cap = el('span', 'frame-name', p.name);
  cap.dir = 'auto';
  b.append(img, cap);
  b.addEventListener('click', () => openMessage(p.message_id, p.index));
  return b;
}

async function loadGallery() {
  if (gallery.loading || gallery.done) return;
  gallery.loading = true;
  try {
    const { items, nextCursor } = await api.fetchPhotos(wall.slug, gallery.cursor, GALLERY_PAGE);
    gallery.cursor = nextCursor;
    gallery.done = nextCursor == null;
    gallery.items.push(...items);
    $('#gallery').append(...items.map(renderFrame));
  } catch (err) {
    console.error(err);
  } finally {
    gallery.loading = false;
    $('#gallery-sec').hidden = !gallery.items.length;
    $('#gallery-more').hidden = gallery.done;
  }
}
$('#gallery-more').addEventListener('click', loadGallery);

/** Put a just-sent message's photos at the front of the gallery. */
function prependPhotos(m) {
  const items = photosOf(m).map((p, i) => ({ ...p, message_id: m.id, name: m.name, index: i }));
  if (!items.length) return;
  gallery.items.unshift(...items);
  $('#gallery').prepend(...items.map(renderFrame));
  $('#gallery-sec').hidden = false;
}

/* ================= message popup ================= */

const msgView = $('#msg-view');
let currentMsgIndex = -1;
let currentMsg = null;

function fillMessage(m) {
  const photos = photosOf(m);
  const avatar = $('#mv-avatar');
  avatar.replaceChildren();
  avatar.style.background = colorFor(m.name);
  if (photos.length) {
    const img = new Image();
    img.alt = '';
    img.src = api.publicUrl(photos[0].thumb || photos[0].full);
    avatar.append(img);
  } else {
    avatar.textContent = firstLetter(m.name);
  }
  $('#mv-name').textContent = m.name;
  $('#mv-rel').textContent = m.relation || '';
  $('#mv-rel').hidden = !m.relation;
  $('#mv-date').textContent = formatDate(m.created_at, true);
  $('#mv-text').textContent = m.message || '';

  const strip = $('#mv-photos');
  strip.replaceChildren(...photos.map((p, i) => {
    const b = el('button', 'mv-photo');
    b.type = 'button';
    b.setAttribute('aria-label', t('openPhoto', { n: i + 1 }));
    const img = new Image();
    img.loading = i === 0 ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.alt = t('photoBy', { name: m.name });
    if (p.w && p.h) { img.width = p.w; img.height = p.h; }
    img.src = api.publicUrl(p.full || p.thumb);
    b.append(img);
    b.addEventListener('click', () => openLightbox(photos, i, m.name));
    return b;
  }));
  strip.scrollLeft = 0;
  $('#mv-photos-wrap').hidden = !photos.length;
  $('#mv-photo-nav').hidden = photos.length < 2;
  updatePhotoCount();

  const audio = $('#mv-audio');
  audio.pause();
  if (m.voice_path) {
    $('#mv-voice-label').replaceChildren(iconEl('mic'), ` ${t('voiceFrom', { name: m.name })}`);
    audio.src = api.publicUrl(m.voice_path);
  } else {
    audio.removeAttribute('src');
  }
  $('#mv-voice').hidden = !m.voice_path;

  const inList = currentMsgIndex >= 0;
  // Is there another message this person may read in that direction? (Private walls lock the rest.)
  const readable = (dir) => {
    for (let i = currentMsgIndex + dir; i >= 0 && i < state.messages.length; i += dir) if (!state.messages[i].locked) return true;
    return false;
  };
  $('#mv-prev').disabled = !inList || !readable(-1);
  $('#mv-next').disabled = !inList || (!readable(1) && (state.done || state.access === 'guest' && isPrivate()));
}

function updatePhotoCount() {
  const strip = $('#mv-photos');
  const n = strip.childElementCount;
  const i = strip.clientWidth ? Math.round(strip.scrollLeft / (strip.clientWidth + 10)) : 0;
  $('#mv-photo-count').textContent = n > 1 ? `${Math.min(i + 1, n)} / ${n}` : '';
}
$('#mv-photos').addEventListener('scroll', () => requestAnimationFrame(updatePhotoCount), { passive: true });
function stepPhoto(dir) {
  const strip = $('#mv-photos');
  strip.scrollBy({ left: dir * (strip.clientWidth + 10), behavior: 'smooth' });
}
$('#mv-photo-prev').addEventListener('click', () => stepPhoto(-1));
$('#mv-photo-next').addEventListener('click', () => stepPhoto(1));

async function openMessage(id, photoIndex = 0) {
  if (state.messages.find((x) => x.id === id)?.locked) { toast(t('lockedMsg')); return; }
  if (!PREVIEW && msgView.hidden) chime(0.4); // a soft sparkle when a message opens (not when paging through)
  currentMsgIndex = state.messages.findIndex((x) => x.id === id);
  let m = state.messages[currentMsgIndex];
  if (!m) {
    // A photo from a message further down the pond than we've loaded yet.
    try { m = await api.fetchMessage(id); } catch (err) { console.error(err); }
    if (!m) return;
  }
  currentMsg = m;
  fillMessage(m);
  msgView.hidden = false;
  msgView.scrollTop = 0;
  syncScrollLock();
  history.pushState({ view: 'message' }, '');
  $('#mv-name').focus({ preventScroll: true });
  if (photoIndex > 0) {
    requestAnimationFrame(() => {
      const strip = $('#mv-photos');
      strip.scrollLeft = photoIndex * (strip.clientWidth + 10);
      updatePhotoCount();
    });
  }
}

function hideMessage() {
  if (msgView.hidden) return;
  $('#mv-audio').pause();
  msgView.hidden = true;
  syncScrollLock();
  // Bring the lotus that was being read back into view.
  const id = currentMsg?.id;
  const tile = id && pond.querySelector(`[data-id="${CSS.escape(id)}"]`);
  if (tile) { tile.scrollIntoView({ block: 'nearest' }); tile.focus({ preventScroll: true }); }
}

async function stepMessage(dir) {
  let next = currentMsgIndex + dir;
  // Skip the messages this person may not read (private walls).
  for (;;) {
    if (next >= state.messages.length && !state.done) await loadMore();
    if (next < 0 || next >= state.messages.length || !state.messages[next].locked) break;
    next += dir;
  }
  if (next < 0 || next >= state.messages.length) return;
  currentMsgIndex = next;
  currentMsg = state.messages[next];
  fillMessage(currentMsg);
  msgView.scrollTop = 0;
}

$('#mv-close').addEventListener('click', () => history.back());
$('#mv-close-top').addEventListener('click', () => history.back());
$('#mv-prev').addEventListener('click', () => stepMessage(-1));
$('#mv-next').addEventListener('click', () => stepMessage(1));

function syncScrollLock() {
  const open = !$('#form-view').hidden || !msgView.hidden || !$('#lightbox').hidden || !$('#auth-view').hidden;
  document.body.classList.toggle('no-scroll', open);
}

async function loadMore() {
  if (state.loading || state.done) return;
  state.loading = true;
  $('#load-more').hidden = true;
  if (!state.messages.length) setStatus(t('loading'));
  try {
    const first = state.offset === 0;
    const { rows, total, access, me } = await api.fetchMessages(wall.slug, state.offset, PAGE_SIZE);
    if (access && access !== state.access) { state.access = access; renderPrivacyNote(); }
    // The server says who this phone is signed in as (null if that sign-in is no longer valid).
    if (first && myself()) setMyself(me ? { ...myself(), ...me } : null, { reload: false });
    state.offset += rows.length;
    if (total != null) state.total = total;
    for (const m of rows) {
      if (state.messages.some((x) => x.id === m.id)) continue;
      m.lotusColor = lotusColorFor(m, state.messages[state.messages.length - 1]?.lotusColor);
      state.messages.push(m);
      pond.append(renderLotus(m));
    }
    if (rows.length < PAGE_SIZE) state.done = true;
    updateCount();
    setStatus(state.messages.length ? '' : t('empty'));
  } catch (err) {
    console.error(err);
    setStatus(t('loadError'));
  } finally {
    state.loading = false;
    $('#load-more').hidden = state.done;
  }
}

$('#load-more').addEventListener('click', loadMore);

// Load the next page automatically as people scroll near the bottom.
if ('IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) loadMore();
  }, { rootMargin: '600px' }).observe($('#sentinel'));

  // Show the floating share button once the big one has scrolled away.
  new IntersectionObserver(([e]) => {
    // Only once the big button has scrolled up out of view (not while it's still below).
    $('#fab').hidden = e.isIntersecting || e.boundingClientRect.top > 0 || !$('#form-view').hidden;
  }).observe($('#open-form'));
}

/* ================= photo viewer ================= */

const lightbox = $('#lightbox');

function showLightboxPhoto() {
  const { list, index, name } = state.lightbox;
  const p = list[index];
  const img = $('#lb-img');
  img.src = api.publicUrl(p.full || p.thumb);
  img.alt = t('photoBy', { name });
  $('#lb-count').textContent = list.length > 1 ? `${index + 1} / ${list.length}` : '';
  $('#lb-prev').hidden = $('#lb-next').hidden = list.length < 2;
}

function openLightbox(list, index, name) {
  state.lightbox = { list, index, name };
  showLightboxPhoto();
  lightbox.hidden = false;
  syncScrollLock();
  history.pushState({ view: 'photo' }, '');
  $('#lb-close').focus();
}

function hideLightbox() {
  if (lightbox.hidden) return;
  lightbox.hidden = true;
  $('#lb-img').removeAttribute('src');
  syncScrollLock();
}

function stepLightbox(dir) {
  const lb = state.lightbox;
  lb.index = (lb.index + dir + lb.list.length) % lb.list.length;
  showLightboxPhoto();
}

$('#lb-close').addEventListener('click', () => history.back());
$('#lb-prev').addEventListener('click', () => stepLightbox(-1));
$('#lb-next').addEventListener('click', () => stepLightbox(1));
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) history.back(); });
let touchX = null;
lightbox.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener('touchend', (e) => {
  if (touchX == null || state.lightbox.list.length < 2) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) stepLightbox(dx < 0 ? 1 : -1);
  touchX = null;
});

/* ================= form open / close ================= */

const formView = $('#form-view');
const form = $('#tribute-form');

/** The share button: sign in first (new or existing user), then the form. */
function wantForm() {
  if (!PREVIEW && !myself()) { openAuth({ then: 'form' }); return; }
  openForm();
}

function openForm({ replace = false } = {}) {
  if (!PREVIEW) chime(0.55);
  formView.hidden = false;
  form.hidden = false;
  $('#thanks').hidden = true;
  $('#fab').hidden = true;
  syncScrollLock();
  formView.scrollTop = 0;
  const nameInput = $('#f-name');
  if (!nameInput.value) nameInput.value = myself()?.name || localStorage.getItem('myName') || '';
  const relInput = $('#f-relation');
  if (!relInput.value) relInput.value = localStorage.getItem('myRelation') || '';
  syncChips();
  if (replace) history.replaceState({ view: 'form' }, ''); else history.pushState({ view: 'form' }, '');
  $('#form-title').focus({ preventScroll: true });
  showPrompt(false);
}

function hideForm() {
  if (formView.hidden) return;
  if (recorder.live) stopRecording();
  formView.hidden = true;
  syncScrollLock();
  // Form contents are kept, so nothing is lost if someone taps Back by mistake.
}

$('#open-form').addEventListener('click', wantForm);
$('#fab').addEventListener('click', wantForm);
$('#close-form').addEventListener('click', () => history.back());
$('#see-wall').addEventListener('click', () => {
  history.back();
  setTimeout(() => pond.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
});

// The phone's own Back button closes the form / photo instead of leaving the site.
window.addEventListener('popstate', (e) => {
  const view = e.state && e.state.view;
  if (view !== 'photo') hideLightbox();
  if (view !== 'message' && view !== 'photo') hideMessage();
  if (view !== 'form') hideForm();
  if (view !== 'auth') hideAuth();
});

document.addEventListener('keydown', (e) => {
  if (!lightbox.hidden) {
    if (e.key === 'Escape') history.back();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  } else if ((!formView.hidden || !msgView.hidden || !authView.hidden) && e.key === 'Escape') {
    history.back();
  }
});

/* ================= relation chips ================= */

function renderChips() {
  const box = $('#relation-chips');
  box.replaceChildren(...t('relationChips').map((label) => {
    const chip = el('button', 'chip', label);
    chip.type = 'button';
    chip.setAttribute('aria-pressed', 'false');
    chip.addEventListener('click', () => {
      $('#f-relation').value = label;
      syncChips();
    });
    return chip;
  }));
  syncChips();
}

function syncChips() {
  const v = $('#f-relation').value.trim();
  document.querySelectorAll('#relation-chips .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.textContent === v)));
}
$('#f-relation').addEventListener('input', syncChips);

/* ================= rotating writing prompts ================= */

const overlay = $('#prompt-overlay');
let promptIndex = 0;

function showPrompt(animate = true) {
  const list = t('prompts');
  const text = list[promptIndex % list.length];
  if (!animate) { overlay.textContent = text; overlay.classList.remove('fade'); return; }
  overlay.classList.add('fade');
  setTimeout(() => { overlay.textContent = text; overlay.classList.remove('fade'); }, 450);
}

setInterval(() => {
  if (formView.hidden || document.hidden || $('#f-message').value) return;
  promptIndex += 1;
  showPrompt();
}, 4500);

/* ================= photos ================= */

async function decodeImage(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* fall back */ }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { img.cleanup = () => URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Cannot read image')); };
    img.src = url;
  });
}

function toJpeg(src, maxSide, quality) {
  const sw = src.naturalWidth || src.width;
  const sh = src.naturalHeight || src.height;
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // transparent PNGs get a white background
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return new Promise((resolve, reject) => canvas.toBlob(
    (blob) => (blob ? resolve({ blob, w, h }) : reject(new Error('Compression failed'))),
    'image/jpeg', quality,
  ));
}

async function processPhoto(file) {
  const src = await decodeImage(file);
  try {
    const full = await toJpeg(src, PHOTO_FULL_PX, 0.82);
    const thumb = await toJpeg(src, PHOTO_THUMB_PX, 0.78);
    return {
      key: uuid(), full: full.blob, thumb: thumb.blob, w: thumb.w, h: thumb.h,
      url: URL.createObjectURL(thumb.blob),
    };
  } finally {
    if (src.close) src.close();
    if (src.cleanup) src.cleanup();
  }
}

function updatePhotoUi() {
  const n = state.photos.length;
  setText($('#photo-btn-text'), n ? 'addMorePhotos' : 'addPhotos');
  if (!state.preparing) $('#photo-status').textContent = n ? plural('photosAdded', n) : '';
}

function renderPreviews() {
  $('#photo-previews').replaceChildren(...state.photos.map((p, i) => {
    const box = el('div', 'pv');
    const img = new Image();
    img.src = p.url;
    img.alt = '';
    const rm = el('button', 'pv-remove');
    rm.append(iconEl('x'));
    rm.type = 'button';
    rm.setAttribute('aria-label', t('removePhoto', { n: i + 1 }));
    rm.addEventListener('click', () => {
      URL.revokeObjectURL(p.url);
      state.photos = state.photos.filter((x) => x.key !== p.key);
      renderPreviews();
      updatePhotoUi();
    });
    box.append(img, rm);
    return box;
  }));
}

$('#f-photos').addEventListener('change', async (e) => {
  const files = [...e.target.files];
  e.target.value = '';
  if (!files.length) return;
  let failed = 0;
  state.preparing += files.length;
  // One at a time keeps memory low on older phones.
  for (let i = 0; i < files.length; i += 1) {
    $('#photo-status').textContent = t('preparingPhotos', { i: i + 1, n: files.length });
    try {
      state.photos.push(await processPhoto(files[i]));
      renderPreviews();
    } catch (err) {
      console.warn('Photo skipped', files[i].name, err);
      failed += 1;
    }
    state.preparing -= 1;
  }
  updatePhotoUi();
  if (failed) $('#photo-status').textContent = `${$('#photo-status').textContent} ${t('photoFailed')}`.trim();
});

/* ================= voice recorder ================= */

const recorder = { media: null, stream: null, chunks: [], timer: null, started: 0, live: false };

function pickMime() {
  if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
  return ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm']
    .find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

function showRecState(which) {
  $('#rec-idle').hidden = which !== 'idle';
  $('#rec-live').hidden = which !== 'live';
  $('#rec-done').hidden = which !== 'done';
}

/** Show a translatable note (it re-translates if the language is switched), or clear it. */
function showNote(node, key) {
  if (key) { setText(node, key); return; }
  delete node.dataset.i18n;
  node.textContent = '';
}

function recError(key) { showNote($('#rec-error'), key); }

async function startRecording() {
  recError(null);
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { recError('voiceUnsupported'); return; }
  try {
    recorder.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
  } catch (err) {
    console.warn(err);
    recError('micDenied');
    return;
  }
  const mimeType = pickMime();
  recorder.chunks = [];
  recorder.media = new MediaRecorder(recorder.stream, mimeType ? { mimeType, audioBitsPerSecond: 64000 } : undefined);
  recorder.media.ondataavailable = (e) => { if (e.data && e.data.size) recorder.chunks.push(e.data); };
  recorder.media.onstop = () => {
    const type = recorder.media.mimeType || mimeType || 'audio/webm';
    state.voice = new Blob(recorder.chunks, { type });
    const audio = $('#rec-audio');
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.src = URL.createObjectURL(state.voice);
    showRecState('done');
  };
  recorder.media.start(1000);
  recorder.live = true;
  recorder.started = Date.now();
  $('#rec-time').textContent = '0:00';
  recorder.timer = setInterval(() => {
    const s = Math.floor((Date.now() - recorder.started) / 1000);
    $('#rec-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (s >= MAX_RECORD_SECONDS) stopRecording();
  }, 250);
  showRecState('live');
}

function stopRecording() {
  if (!recorder.live) return;
  recorder.live = false;
  clearInterval(recorder.timer);
  try { recorder.media.stop(); } catch { /* already stopped */ }
  recorder.stream?.getTracks().forEach((tr) => tr.stop());
}

function deleteRecording() {
  state.voice = null;
  const audio = $('#rec-audio');
  audio.pause();
  if (audio.src) URL.revokeObjectURL(audio.src);
  audio.removeAttribute('src');
  showRecState('idle');
}

$('#rec-start').addEventListener('click', startRecording);
$('#rec-stop').addEventListener('click', stopRecording);
$('#rec-delete').addEventListener('click', deleteRecording);
$('#rec-redo').addEventListener('click', () => { deleteRecording(); startRecording(); });

function audioExt(type) {
  if (type.includes('mp4') || type.includes('m4a') || type.includes('aac')) return 'm4a';
  if (type.includes('ogg')) return 'ogg';
  if (type.includes('mpeg')) return 'mp3';
  if (type.includes('wav')) return 'wav';
  return 'webm';
}

/* ================= submit ================= */

function formError(key) { showNote($('#form-error'), key); }
function progress(text) { $('#progress').textContent = text; }

function resetForm() {
  $('#f-message').value = '';
  state.photos.forEach((p) => URL.revokeObjectURL(p.url));
  state.photos = [];
  renderPreviews();
  updatePhotoUi();
  deleteRecording();
  formError(null);
  recError(null);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (state.sending) return;
  formError(null);

  const name = $('#f-name').value.trim();
  const relation = $('#f-relation').value.trim();
  const message = $('#f-message').value.trim();

  if ($('#f-website').value) return; // bot
  if (!name) { formError('errName'); $('#f-name').focus(); return; }
  if (recorder.live) { formError('errRecording'); return; }
  if (state.preparing) { formError('errBusy'); return; }
  // Only the name is required; any one of message / photos / voice is enough.
  if (!message && !state.photos.length && !state.voice) { formError('errEmpty'); $('#form-error').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }

  state.sending = true;
  const btn = $('#submit-btn');
  btn.disabled = true;
  setText($('#submit-text'), 'sending');

  try {
    const fd = new FormData();
    fd.append('name', name);
    fd.append('relation', relation);
    fd.append('message', message);
    fd.append('website', $('#f-website').value);
    fd.append('photoMeta', JSON.stringify(state.photos.map((p) => ({ w: p.w, h: p.h }))));
    state.photos.forEach((p, i) => {
      fd.append('photo', p.full, `photo-${i + 1}.jpg`);
      fd.append('thumb', p.thumb, `thumb-${i + 1}.jpg`);
    });
    if (state.voice) {
      const type = (state.voice.type || 'audio/webm').split(';')[0];
      fd.append('voice', new Blob([state.voice], { type }), `voice.${audioExt(type)}`);
    }
    progress(t('uploadProgress', { p: 0 }));
    const saved = PREVIEW
      ? { id: uuid(), created_at: new Date().toISOString(), name, relation, message, photos: [], voice_path: null, mine: isPrivate() }
      : await api.createMessage(wall.slug, fd, (p) => progress(p >= 99 ? t('saving') : t('uploadProgress', { p })));
    // Reading it again goes by the name + PIN sign-in, not by this phone (phones get shared).
    delete saved.token;

    localStorage.setItem('myName', name);
    if (relation) localStorage.setItem('myRelation', relation);

    saved.lotusColor = lotusColorFor(saved, state.messages[0]?.lotusColor);
    state.messages.unshift(saved);
    state.offset += 1;
    state.total = (state.total ?? state.messages.length - 1) + 1;
    pond.prepend(renderLotus(saved));
    if (!isPrivate() || state.access !== 'guest') prependPhotos(saved);
    updateCount();
    setStatus('');

    resetForm();
    form.hidden = true;
    $('#thanks').hidden = false;
    $('#thanks-title').textContent = t('thanksTitle', { name });
    chime();
    showFeedback();
    formView.scrollTop = 0;
    $('#thanks-title').focus({ preventScroll: true });
  } catch (err) {
    console.error(err);
    if (err.status === 401) { setMyself(null); hideForm(); history.replaceState({ view: 'wall' }, ''); openAuth({ then: 'form' }); return; }
    formError('errSend');
  } finally {
    state.sending = false;
    btn.disabled = false;
    setText($('#submit-text'), 'send');
    progress('');
  }
});

/* ================= sign in: new user / existing user ================= */

const authView = $('#auth-view');
const authForm = $('#auth-form');
let authMode = 'new';   // new | old
let authThen = null;    // 'form' to open the share form afterwards
// True when this person joined on this visit: greet with "Hi" rather than "Welcome back".
let greetNew = sessionStorage.getItem('greetNew') === wall?.slug;
sessionStorage.removeItem('greetNew');

function renderMe() {
  const me = myself();
  const btn = $('#me-btn');
  btn.hidden = PREVIEW;
  btn.replaceChildren(iconEl('user'), el('span', 'me-name', me ? me.name : t('signIn')));
  const link = $('#manage-link');
  link.hidden = PREVIEW || !me?.admin;
  link.href = adminManageUrl(wall.slug);
  // Say hello by name, so everyone can see who this phone is signed in as.
  const greet = $('#greet');
  greet.hidden = PREVIEW || !me;
  if (me) greet.textContent = t(greetNew ? 'greetHi' : 'greetBack', { name: me.name });
  // People who already made a wall, or help run this one, don't need the "make your own" invitation.
  $('#make-card').hidden = Boolean(myWalls().length || me?.admin);
}

/** Save (or forget) who is signed in on this phone, and show the wall as they may see it. */
function setMyself(me, { reload = true } = {}) {
  const before = JSON.stringify(myself());
  if (me) localStorage.setItem(PERSON_KEY, JSON.stringify({ token: me.token, name: me.name, admin: Boolean(me.admin) }));
  else localStorage.removeItem(PERSON_KEY);
  if (!me) localStorage.removeItem(OWN_KEY); // signing out leaves nothing readable for the next person
  api.setAuth({ person: me?.token || '', ...(me ? {} : { own: [] }) });
  renderMe();
  if (reload && before !== JSON.stringify(myself())) reloadWall();
}

function reloadWall() {
  Object.assign(state, { messages: [], offset: 0, total: null, done: false });
  Object.assign(gallery, { items: [], cursor: 0, done: false });
  pond.replaceChildren();
  $('#gallery').replaceChildren();
  loadMore();
  loadGallery();
}

function authError(key, vars) { $('#auth-error').textContent = key ? t(key, vars) : ''; }

function showAuthStep(step) {
  const me = myself();
  $('#auth-choose').hidden = step !== 'choose';
  authForm.hidden = step !== 'new' && step !== 'old';
  $('#auth-me').hidden = step !== 'me';
  $('#auth-invite').hidden = !invite || step === 'me';
  authError(null);
  if (step === 'new' || step === 'old') {
    authMode = step;
    setText($('#auth-form-title'), step === 'new' ? 'authNew' : 'authOld');
    setText($('#auth-hint'), step === 'new' ? 'authPinHint' : 'authForgot');
    setText($('#auth-submit'), step === 'new' ? 'authCreate' : 'signIn');
    setText($('#auth-switch'), step === 'new' ? 'authSwitchOld' : 'authSwitchNew');
    $('#a-pin').value = '';
    if (!$('#a-name').value) $('#a-name').value = localStorage.getItem('myName') || '';
    $('#a-name').focus({ preventScroll: true });
  }
  if (step === 'me') $('#auth-me-text').textContent = t('signedInAs', { name: me?.name || '' });
}

function openAuth({ then = null } = {}) {
  authThen = then;
  authView.hidden = false;
  authView.scrollTop = 0;
  syncScrollLock();
  showAuthStep(myself() ? 'me' : 'choose');
  history.pushState({ view: 'auth' }, '');
  if (!myself()) $('#auth-title').focus({ preventScroll: true });
}

function hideAuth() {
  if (authView.hidden) return;
  authView.hidden = true;
  syncScrollLock();
}

$('#me-btn').addEventListener('click', () => openAuth());
$('#auth-close').addEventListener('click', () => {
  // From the name + PIN step, Back goes to the two choices first.
  if (!authForm.hidden) { showAuthStep('choose'); return; }
  history.back();
});
$('#auth-new').addEventListener('click', () => showAuthStep('new'));
$('#auth-old').addEventListener('click', () => showAuthStep('old'));
$('#auth-switch').addEventListener('click', () => showAuthStep(authMode === 'new' ? 'old' : 'new'));
$('#a-pin').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
$('#auth-signout').addEventListener('click', () => {
  setMyself(null);
  history.back();
  toast(t('signedOut'));
});

const AUTH_ERRORS = { taken: 'errTaken', unknown: 'errUnknownName', wrong: 'errWrongPin', locked: 'errLocked', pin: 'errPin', name: 'errName', busy: 'errLocked' };

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#a-name').value.trim();
  const pin = $('#a-pin').value.trim();
  if (!name) { authError('errName'); $('#a-name').focus(); return; }
  if (!/^\d{4}$/.test(pin)) { authError('errPin'); $('#a-pin').focus(); return; }
  const btn = $('#auth-submit');
  btn.disabled = true;
  authError(null);
  try {
    const me = await (authMode === 'new' ? api.register : api.login)(wall.slug, { name, pin, invite });
    localStorage.setItem('myName', me.name);
    greetNew = authMode === 'new';
    setMyself(me);
    if (invite && me.admin) {
      // Open the wall afresh, without the admin link's secret in the address, as an admin.
      sessionStorage.setItem('justAdmin', '1');
      if (greetNew) sessionStorage.setItem('greetNew', wall.slug); // still a first visit after this reload
      location.replace(location.pathname + location.search);
      return;
    }
    toast(t('welcomeName', { name: me.name }));
    if (authThen === 'form') {
      hideAuth();
      openForm({ replace: true });
    } else history.back();
  } catch (err) {
    const code = err.code || err.message;
    authError(AUTH_ERRORS[code] || 'errSend', { name });
  } finally {
    btn.disabled = false;
  }
});

/* ================= optional feedback after a message ================= */

const FB_KEY = 'feedbackDone';
const fb = { ease: null, again: null };
function showFeedback() {
  const done = localStorage.getItem(FB_KEY);
  $('#fb').hidden = Boolean(done) || PREVIEW;
  $('#fb-done').hidden = true;
}
document.querySelectorAll('.fb-opts').forEach((group) => {
  group.addEventListener('click', (e) => {
    const b = e.target.closest('.fb-opt');
    if (!b) return;
    const q = group.dataset.q;
    fb[q] = fb[q] === b.dataset.v ? null : b.dataset.v; // tap again to clear
    group.querySelectorAll('.fb-opt').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === fb[q])));
  });
});
function closeFeedback(sent) {
  localStorage.setItem(FB_KEY, sent ? 'sent' : 'skipped');
  $('#fb').hidden = true;
  $('#fb-done').hidden = !sent;
}
$('#fb-skip').addEventListener('click', () => closeFeedback(false));
$('#fb').addEventListener('submit', async (e) => {
  e.preventDefault();
  const note = $('#fb-note').value.trim();
  if (!fb.ease && !fb.again && !note) { closeFeedback(false); return; }
  $('#fb-send').disabled = true;
  try { await api.sendFeedback({ slug: wall.slug, ease: fb.ease, again: fb.again, note, lang: getLang() }); } catch (err) { console.error(err); }
  $('#fb-send').disabled = false;
  closeFeedback(true);
});

/* ================= start ================= */

injectArt();
if (!window.MediaRecorder) recError('voiceUnsupported');
history.replaceState({ view: 'wall' }, '');
document.querySelectorAll('select.lang-select').forEach((sel) => fillLangSelect(sel, refreshLanguage));

/* ================= wake the free server ================= */
// Render's free plan sleeps when idle; the first request can take up to a minute.
// Instead of an error, show a friendly "Waking up" screen until it answers.
const WAKE_GIVE_UP_MS = 2 * 60 * 1000;

async function wakeServer() {
  const wake = $('#wake');
  wake.classList.remove('failed');
  setText($('#wake-body'), 'wakeBody');
  $('#wake-retry').hidden = true;
  const showTimer = setTimeout(() => { wake.hidden = false; }, 1200); // only if it's actually slow
  const deadline = Date.now() + WAKE_GIVE_UP_MS;
  while (Date.now() < deadline) {
    if (await api.ping(20000)) {
      clearTimeout(showTimer);
      wake.hidden = true;
      return true;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  clearTimeout(showTimer);
  wake.hidden = false;
  wake.classList.add('failed');
  setText($('#wake-body'), 'wakeFail');
  $('#wake-retry').hidden = false;
  $('#wake-retry').focus();
  return false;
}

async function start() {
  if (await wakeServer()) {
    loadMore();
    loadGallery();
  }
}
$('#wake-retry').addEventListener('click', start);

/* ================= preview (inside the "create" page) ================= */

const SAMPLE = [
  ['Amma', 'Family'], ['Ravi', 'Brother'], ['Priya', 'Friend'], ['Imran', 'Coworker'],
  ['Lakshmi', 'Relative'], ['Maria', 'Neighbour'], ['Arjun', 'Nephew'], ['Sunita', 'Friend'],
];
function showSamples() {
  // On a private wall the preview shows what a guest sees: their own message, the rest locked.
  const priv = isPrivate();
  state.access = 'guest';
  state.messages = SAMPLE.map(([name, relation], i) => ({
    id: `sample-${i}`, created_at: new Date(Date.now() - i * 3600e3).toISOString(),
    name, relation, message: priv && i ? null : t('sampleMessage'), photos: [], voice_path: null,
    ...(priv ? (i ? { locked: true } : { mine: true }) : {}),
  }));
  renderPrivacyNote();
  state.total = state.messages.length;
  state.done = true;
  assignLotusColors(state.messages);
  $('#wall').replaceChildren(...state.messages.map(renderLotus));
  updateCount();
}

/** Settings (and a cover photo) from the create page. */
async function previewUpdate(data) {
  const langChanged = data.lang && data.lang !== getLang();
  wall = { slug: '_preview', settings: data.settings, cover: data.cover || null };
  applyDesign();
  if (langChanged) { await initI18n(data.lang); }
  refreshLanguage();
  showSamples();
}

/* ================= Motif Studio: tap a spot to choose it, drag a motif to another spot (preview only) ================= */
if (PREVIEW) {
  const tell = (msg) => window.parent?.postMessage(msg, location.origin);
  const on = () => document.documentElement.classList.contains('is-studio');
  let act = null;
  addEventListener('pointerdown', (e) => {
    if (!on()) return;
    const slot = e.target.closest('[data-slot]');
    if (!slot) { if (!e.target.closest('button, a, select')) tell({ type: 'studio-select', slot: '' }); return; }
    e.preventDefault();
    act = { slot, from: slot.dataset.slot, x0: e.clientX, y0: e.clientY, ghost: null, filled: !slot.classList.contains('is-empty') };
  });
  addEventListener('pointermove', (e) => {
    if (!act || !act.filled) return;
    if (!act.ghost && Math.hypot(e.clientX - act.x0, e.clientY - act.y0) < 6) return;
    if (!act.ghost) {
      const r = act.slot.getBoundingClientRect();
      act.ghost = act.slot.cloneNode(true);
      act.ghost.className = `${act.slot.className} slot-ghost`;
      Object.assign(act.ghost.style, { width: `${r.width}px`, height: `${r.height}px` });
      document.body.append(act.ghost);
      act.slot.classList.add('is-lifted');
      document.documentElement.classList.add('is-dragging');
    }
    act.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%) scale(1.08)`;
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]');
    document.querySelectorAll('[data-slot].is-over').forEach((n) => n !== over && n.classList.remove('is-over'));
    if (over && over !== act.slot) over.classList.add('is-over');
  });
  const end = (e) => {
    if (!act) return;
    const { ghost, from, slot } = act;
    act = null;
    document.documentElement.classList.remove('is-dragging');
    slot.classList.remove('is-lifted');
    document.querySelectorAll('[data-slot].is-over').forEach((n) => n.classList.remove('is-over'));
    if (ghost) {
      ghost.remove();
      const to = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]')?.dataset.slot;
      if (to && to !== from) tell({ type: 'studio-move', from, to });
      return;
    }
    tell({ type: 'studio-select', slot: from });
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', () => { if (act?.ghost) act.ghost.remove(); act = null; document.documentElement.classList.remove('is-dragging'); });
  addEventListener('keydown', (e) => {
    if (!on()) return;
    if (e.key === 'Delete' || e.key === 'Backspace') tell({ type: 'studio-key', key: 'delete' });
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); tell({ type: 'studio-key', key: e.shiftKey ? 'redo' : 'undo' }); }
  });
}

if (PREVIEW) {
  document.documentElement.classList.add('is-preview');
  $('#preview-banner').hidden = false;
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'preview') return;
    if (e.data.showcase) $('#preview-banner').hidden = true; // the example on the front page
    const root = document.documentElement;
    root.classList.toggle('is-studio', Boolean(e.data.studio));
    root.dataset.studioSel = e.data.studioSel || '';
    if (e.data.studio) $('#preview-banner').hidden = true;
    previewUpdate(e.data);
  });
  await initI18n(new URLSearchParams(location.search).get('lang') || 'en');
  applyDesign();
  refreshLanguage();
  showSamples();
  window.parent?.postMessage({ type: 'preview-ready' }, location.origin);
} else {
  await initI18n(wall.settings.lang);
  applyDesign();
  refreshLanguage();
  mountNav({ current: 'wall', slot: '.topbar-group', dockable: false });
  start();
  // Someone opened the admin link: ask them to sign in (or join) to become an admin.
  // Pasting the admin link while already on the wall only changes the # part: start afresh to read it.
  window.addEventListener('hashchange', () => { if (/(^|[#&])(a|f|k)=/.test(location.hash)) location.reload(); });
  if (sessionStorage.getItem('justAdmin')) { sessionStorage.removeItem('justAdmin'); toast(t('nowAdmin')); }
  if (invite && myself()?.admin) {
    invite = '';
    history.replaceState(history.state, '', location.pathname + location.search);
  } else if (invite) {
    // Already signed in as a guest: sign in once more (with the PIN) to take up the admin power.
    if (myself()) setMyself(null, { reload: false });
    openAuth();
  }
}
