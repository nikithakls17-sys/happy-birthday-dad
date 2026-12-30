// "Create your wall" (and, with ?edit=<slug>#k=<key>, "Edit your wall").
import { t, initI18n, applyI18n, fillLangSelect, getLang, setText } from './i18n.js';
import { EVENTS, THEMES, PALETTES, FLOWERS, FONTS, COLORWAYS, TEXTURES, MOTIFS, DEFAULT_MOTIFS, STUDIO_ART, CARD_SLOTS, STUDIO_BASES, STUDIO_SIZES, defaultStudio, LANGS, eventById, fontsCss } from './config.js';
import { textureSample } from './textures.js';
import { injectArt, icon } from './art.js';
import { velvetVars, tokenFor } from './themes.js';
import { iconEl } from './icons.js';
import { fitPhones } from './phone.js';
import { mountNav } from './nav.js';
import { chime } from './sound.js';
import * as api from './api.js';
import { wallUrl, manageUrl, adminUrl } from './routes.js';
import { rememberWall, copyText, toast } from './site.js';

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

const params = new URLSearchParams(location.search);
const EDIT = params.get('edit');
const KEY = new URLSearchParams(location.hash.slice(1)).get('k') || '';

const s = {
  event: 'birthday', eventLabel: '', milestone: '', date: '',
  people: [{ name: '' }], groupName: '', count: 1,
  theme: 'lotus', palette: 'maroon', flower: 'lotus', font: 'theme', colors: 'theme', texture: 'theme', texturePlace: 'page', motifs: [...DEFAULT_MOTIFS], studio: defaultStudio(), animation: 'design', mode: 'light', privacy: 'public',
  title: '', subtitle: '', host: '', lang: 'en',
};
// Tapping an occasion or design on the front page opens this page with it already chosen.
if (!EDIT) {
  if (EVENTS.some((e) => e.id === params.get('event'))) s.event = params.get('event');
  if (THEMES.some((th) => th.id === params.get('theme'))) s.theme = params.get('theme');
}
let cover = null;          // { blob, url } of a new photo
let coverUrl = null;       // existing cover when editing
let removeCover = false;
let busy = false;

/* ---------- building blocks ---------- */

function choose(container, attr, value) {
  container.querySelectorAll(`[${attr}]`).forEach((b) => b.setAttribute('aria-checked', String(b.getAttribute(attr) === String(value))));
}

function renderEvents() {
  const box = $('#events');
  box.replaceChildren(...EVENTS.map((ev) => {
    const b = el('button', 'pick');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.event = ev.id;
    b.title = t(`ev_${ev.id}`);
    b.append(iconEl(ev.icon, 'pick-ic'), el('span', 'pick-name', t(`ev_${ev.id}`).split(' / ')[0]));
    b.addEventListener('click', () => { s.event = ev.id; sync(); });
    return b;
  }));
}

function renderThemes() {
  const card = (th) => {
    const b = el('button', 'theme-card');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.theme = th.id;
    const sw = el('span', 'theme-swatch');
    const [bg, a, c] = th.id === 'velvet' ? [velvetVars(s.palette)['--velvet'], velvetVars(s.palette)['--metal'], velvetVars(s.palette)['--velvet-deep']] : th.swatch;
    sw.style.background = th.id === 'velvet'
      ? `radial-gradient(ellipse at 30% 0%, rgba(255,255,255,.18), transparent 60%), ${bg}`
      : `linear-gradient(135deg, ${bg} 0 60%, ${c} 60% 75%, ${a} 75%)`;
    sw.style.borderColor = a;
    const ic = icon(th.motif || th.token || s.flower, 'theme-icon c-pink');
    sw.append(ic);
    const txt = el('span', 'theme-text');
    txt.append(el('span', 'theme-name', t(`th_${th.id}`)), el('span', 'theme-desc', t(`th_${th.id}_d`)));
    b.append(sw, txt);
    if (th.id === 'motifs') b.append(el('span', 'badge-premium', t('premium')));
    b.addEventListener('click', () => { s.theme = th.id; renderLooks(); renderMotifs(); sync(); });
    return b;
  };
  // Designs no longer offered still show for a wall that already uses one.
  $('#themes').replaceChildren(...THEMES.filter((x) => !x.hidden || x.id === s.theme).filter((x) => x.id !== 'velvet').map(card));
  $('#velvet-card').replaceChildren(...(s.theme === 'velvet' ? [card(THEMES.find((x) => x.id === 'velvet'))] : []));
}

function renderVelvetOpts() {
  $('#palettes').replaceChildren(...PALETTES.map((p) => {
    const b = el('button', 'swatch');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.palette = p.id;
    b.setAttribute('aria-label', p.name);
    b.title = p.name;
    b.style.background = `linear-gradient(135deg, ${p.velvet} 0 55%, ${p.metal} 55%)`;
    b.addEventListener('click', () => { s.palette = p.id; renderThemes(); sync(); });
    return b;
  }));
  $('#flowers').replaceChildren(...FLOWERS.map((f) => {
    const b = el('button', 'pick pick--flower');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.flower = f;
    b.append(icon(f, 'pick-icon c-pink'), el('span', 'pick-name', t(`fl_${f}`)));
    b.addEventListener('click', () => { s.flower = f; renderThemes(); sync(); });
    return b;
  }));
}

/** Motifs of India (premium): everything is chosen in the Motif Studio. */
function renderMotifs() {
  $('#motif-opts').hidden = s.theme !== 'motifs';
}

/** Colour sets and textile textures: small chips with a sample. */
function renderLooks() {
  const theme = THEMES.find((x) => x.id === s.theme) || THEMES[0];
  const cw = COLORWAYS.find((x) => x.id === s.colors);
  const own = { main: theme.swatch[1], second: theme.swatch[2], metal: '#c9a227', tint: theme.swatch[0] };
  $('#colorways').replaceChildren(...COLORWAYS.map((c) => {
    const b = el('button', 'chip');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.colors = c.id;
    const k = c.main ? c : own;
    const dot = el('span', 'chip-swatch');
    dot.style.background = `linear-gradient(135deg, ${k.tint} 0 34%, ${k.main} 34% 67%, ${k.metal} 67%)`;
    b.append(dot, el('span', 'chip-name', t(`cw_${c.id}`)));
    b.addEventListener('click', () => { s.colors = c.id; renderLooks(); sync(); });
    return b;
  }));
  const k = cw?.main ? cw : own;
  $('#textures').replaceChildren(...TEXTURES.map((id) => {
    const b = el('button', 'chip');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.texture = id;
    const tile = el('span', 'chip-swatch chip-tex');
    tile.style.background = id === 'theme' || id === 'none'
      ? (id === 'none' ? k.tint : `linear-gradient(135deg, ${theme.swatch[0]}, ${theme.swatch[0]} 60%, ${theme.swatch[1]})`)
      : `${textureSample(id, { a: k.main, b: k.second, m: k.metal, ink: '#2a1a12' })}, ${k.tint}`;
    b.append(tile, el('span', 'chip-name', t(`tx_${id}`)));
    b.addEventListener('click', () => { s.texture = id; renderLooks(); sync(); });
    return b;
  }));
  $('#tex-place').hidden = s.texture === 'theme' || s.texture === 'none';
  $('#tex-place').querySelectorAll('[data-place]').forEach((b) => {
    b.onclick = () => { s.texturePlace = b.dataset.place; renderLooks(); sync(); };
  });
  choose($('#colorways'), 'data-colors', s.colors);
  choose($('#textures'), 'data-texture', s.texture);
  choose($('#tex-place'), 'data-place', s.texturePlace);
}

function renderFonts() {
  if (!document.getElementById('font-css')) {
    document.head.append(Object.assign(document.createElement('link'), { id: 'font-css', rel: 'stylesheet', href: fontsCss() }));
  }
  $('#fonts').replaceChildren(...FONTS.map((f) => {
    const b = el('button', 'font-card');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.font = f.id;
    // Just the style's own name, written in that style
    const name = el('span', 'font-sample', f.family ? f.name : t('fontTheme'));
    name.style.fontFamily = f.family ? `${f.family}, var(--font)` : 'var(--head-font, var(--font))';
    b.append(name);
    b.addEventListener('click', () => { s.font = f.id; sync(); });
    return b;
  }));
}

function renderPeople() {
  const box = $('#people');
  box.replaceChildren(...s.people.map((p, i) => {
    const row = el('div', 'person');
    const id = `c-person-${i}`;
    const label = el('label', 'field-label', t('personN', { n: i + 1 }));
    label.htmlFor = id;
    const input = el('input', 'input');
    input.id = id;
    input.type = 'text';
    input.maxLength = 60;
    input.dir = 'auto';
    input.autocomplete = 'off';
    input.placeholder = t('personPh');
    input.value = p.name;
    input.addEventListener('input', () => { p.name = input.value; queuePreview(); });
    const line = el('div', 'person-line');
    line.append(input);
    if (s.people.length > 2) {
      const rm = el('button', 'round-btn person-rm');
      rm.append(iconEl('x'));
      rm.type = 'button';
      rm.setAttribute('aria-label', t('removePerson', { n: i + 1 }));
      rm.addEventListener('click', () => { s.people.splice(i, 1); if (s.people.length < 3) s.count = s.people.length; sync(); renderPeople(); });
      line.append(rm);
    }
    row.append(label, line);
    return row;
  }));
  $('#add-person').hidden = s.count < 3 || s.people.length >= 30;
  $('#group-wrap').hidden = s.people.length < 3;
}

function setCount(n) {
  s.count = n;
  const want = n >= 3 ? Math.max(3, s.people.length) : n;
  while (s.people.length < want) s.people.push({ name: '' });
  if (n < 3) s.people.length = n;
  renderPeople();
  sync();
}
document.querySelectorAll('[data-count]').forEach((b) => b.addEventListener('click', () => setCount(Number(b.dataset.count))));
$('#add-person').addEventListener('click', () => {
  s.people.push({ name: '' });
  renderPeople();
  sync();
  $(`#c-person-${s.people.length - 1}`).focus();
});
document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { s.mode = b.dataset.mode; sync(); }));
document.querySelectorAll('[data-privacy]').forEach((b) => b.addEventListener('click', () => { s.privacy = b.dataset.privacy; sync(); }));

/* ---------- keep everything in step ---------- */

function sync() {
  const ev = eventById(s.event);
  choose($('#events'), 'data-event', s.event);
  $('#label-wrap').hidden = !ev.needsLabel;
  if (ev.needsLabel) {
    $('#label-label').textContent = t(s.event === 'festival' ? 'labelFestival' : 'labelCustom');
    $('#c-label').placeholder = t(s.event === 'festival' ? 'labelFestivalPh' : 'labelCustomPh');
  }
  $('#milestone-wrap').hidden = !ev.milestone;
  document.querySelectorAll('[data-count]').forEach((b) => b.setAttribute('aria-checked', String(Number(b.dataset.count) === Math.min(s.count, 3))));
  choose($('#themes'), 'data-theme', s.theme);
  choose($('#velvet-card'), 'data-theme', s.theme);
  $('#velvet-opts').hidden = s.theme !== 'velvet';
  choose($('#palettes'), 'data-palette', s.palette);
  choose($('#flowers'), 'data-flower', s.flower);
  choose($('#fonts'), 'data-font', s.font);
  choose($('#colorways'), 'data-colors', s.colors);
  choose($('#textures'), 'data-texture', s.texture);
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === s.mode)));
  document.querySelectorAll('[data-anim]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.anim === s.animation)));
  document.querySelectorAll('[data-privacy]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.privacy === s.privacy)));
  queuePreview();
}

['label', 'milestone', 'date', 'group', 'title', 'subtitle', 'host'].forEach((k) => {
  const map = { label: 'eventLabel', group: 'groupName' };
  $(`#c-${k}`).addEventListener('input', (e) => { s[map[k] || k] = e.target.value; queuePreview(); });
});
$('#c-lang').addEventListener('change', (e) => { s.lang = e.target.value; queuePreview(); });

function settingsOut() {
  return {
    event: s.event,
    eventLabel: s.eventLabel.trim(),
    milestone: s.milestone ? Number(s.milestone) : null,
    date: s.date || null,
    people: s.people.map((p) => ({ name: p.name.trim() })).filter((p) => p.name),
    groupName: s.people.length > 2 ? s.groupName.trim() : '',
    theme: s.theme, palette: s.palette, flower: s.flower, font: s.font, colors: s.colors, texture: s.texture, texturePlace: s.texturePlace, motifs: s.motifs, studio: s.theme === 'motifs' ? s.studio : null, animation: s.animation, mode: s.mode, privacy: s.privacy,
    title: s.title.trim(), subtitle: s.subtitle.trim(), host: s.host.trim(), lang: s.lang,
  };
}

/* ---------- live preview ---------- */

const frame = $('#preview');
let frameReady = false;
let previewTimer = null;
function queuePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(postPreview, 120);
}
const ready = new Set();
let studioSel = '';
function postPreview() {
  const out = settingsOut();
  if (!out.people.length) out.people = [{ name: t('personPh') }];
  const shown = cover ? cover.url : (removeCover ? null : coverUrl);
  const send = (f, extra = {}) => {
    if (!f || !ready.has(f.contentWindow) || f.closest('[hidden]')) return;
    f.contentWindow.postMessage({ type: 'preview', settings: out, cover: shown, lang: getLang(), ...extra }, location.origin);
  };
  send(frame, { showcase: true });
  send($('#studio-frame'), { studio: true, studioSel, showcase: true });
  send($('#big-phone'), { showcase: true });
  send($('#big-laptop'), { showcase: true });
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin) return;
  if (e.data?.type === 'preview-ready') { ready.add(e.source); frameReady = true; postPreview(); return; }
  if (e.source !== $('#studio-frame').contentWindow) return;
  if (e.data?.type === 'studio-select') { studioSel = e.data.slot || ''; renderStudioTools(); postPreview(); }
  if (e.data?.type === 'studio-move') moveSlot(e.data.from, e.data.to);
  if (e.data?.type === 'studio-key') {
    if (e.data.key === 'delete') $('#st-del').click();
    if (e.data.key === 'undo') undo();
    if (e.data.key === 'redo') redo();
  }
});

/* ---------- Motif Studio (premium): a motif in each fixed spot ---------- */
function openOverlay(box) {
  box.hidden = false;
  document.documentElement.classList.add('nav-locked', 'overlay-open');
  requestAnimationFrame(() => { fitPhones(box); postPreview(); });
}
function closeOverlay(box) {
  box.hidden = true;
  document.documentElement.classList.remove('nav-locked', 'overlay-open');
  postPreview();
}
const artName = (m) => (m === '@' ? t('studioFlower') : (t(`mo_${m}`) === `mo_${m}` ? m.replace('-', ' ') : t(`mo_${m}`)));
const slotName = (k) => (/^b\d$/.test(k) ? t('slot_band', { n: Number(k[1]) + 1 }) : t(`slot_${k}`));
// Reading and writing a spot by its name: card corners and sides, the crest, the border spots, the foot.
function getSlot(k) {
  const st = s.studio;
  if (k === 'crest') return st.crest ? { m: st.crest, f: false } : null;
  if (k === 'foot') return st.foot ? { m: st.foot, f: false } : null;
  if (/^b\d$/.test(k)) return st.band[Number(k[1])] || null;
  return st.card[k] || null;
}
function setSlot(k, cell) {
  const st = s.studio;
  if (k === 'crest') st.crest = cell?.m || null;
  else if (k === 'foot') st.foot = cell?.m || null;
  else if (/^b\d$/.test(k)) st.band[Number(k[1])] = cell || null;
  else if (cell) st.card[k] = cell; else delete st.card[k];
}
// Undo / redo: every change keeps a copy of what was there before.
const past = [];
const future = [];
function change(fn) {
  past.push(JSON.stringify(s.studio));
  if (past.length > 60) past.shift();
  future.length = 0;
  fn();
  renderStudioTools(); postPreview();
}
function undo() {
  if (!past.length) return;
  future.push(JSON.stringify(s.studio));
  s.studio = JSON.parse(past.pop());
  renderStudioTools(); postPreview();
}
function redo() {
  if (!future.length) return;
  past.push(JSON.stringify(s.studio));
  s.studio = JSON.parse(future.pop());
  renderStudioTools(); postPreview();
}
function moveSlot(from, to) {
  const a = getSlot(from);
  if (!a) return;
  const b = getSlot(to);
  change(() => { setSlot(to, a); setSlot(from, b); });
  studioSel = to;
  renderStudioTools(); postPreview();
}
function renderStudioArt() {
  $('#studio-bases').replaceChildren(...STUDIO_BASES.map((id) => {
    const th = THEMES.find((x) => x.id === id);
    const b = el('button', 'studio-base');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.base = id;
    const sw = el('span', 'studio-base-sw');
    const [bg, a, c] = th.swatch;
    sw.style.background = `linear-gradient(135deg, ${bg} 0 55%, ${c} 55% 75%, ${a} 75%)`;
    b.append(sw, el('span', '', t(`th_${id}`)));
    b.addEventListener('click', () => { change(() => { s.studio.base = id; }); renderStudioArt(); renderStudioTools(); });
    return b;
  }));
  $('#studio-art').replaceChildren(...STUDIO_ART.map((m) => {
    const b = el('button', 'studio-add');
    b.type = 'button';
    b.title = artName(m);
    b.setAttribute('aria-label', artName(m));
    b.append(m === '@' ? icon(tokenFor({ theme: s.studio.base === 'motifs' ? 'motifs' : s.studio.base }), 'studio-add-ic c-pink') : icon(m, 'studio-add-ic'));
    b.addEventListener('click', () => {
      // Fills the chosen spot, or else the first empty spot on the card
      let k = studioSel || CARD_SLOTS.find((x) => !s.studio.card[x]) || 'bc';
      const prev = getSlot(k);
      change(() => setSlot(k, { m, f: prev?.f ?? ['tr', 'mr', 'br', 'b4'].includes(k) }));
      studioSel = k;
      renderStudioTools(); postPreview();
    });
    return b;
  }));
}
function renderStudioTools() {
  const k = studioSel;
  const cell = k ? getSlot(k) : null;
  $('#studio-sel').hidden = !k;
  $('#studio-none').hidden = Boolean(k);
  if (k) {
    $('#studio-sel-name').textContent = slotName(k);
    $('#studio-sel-art').textContent = cell ? artName(cell.m) : t('studioEmpty');
    $('#st-flip').disabled = !cell || k === 'crest' || k === 'foot';
    $('#st-del').disabled = !cell;
  }
  $('#st-size').value = s.studio.size;
  $('#st-undo').disabled = !past.length;
  $('#st-redo').disabled = !future.length;
  document.querySelectorAll('.studio-base').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.base === s.studio.base)));
  const sel = k ? getSlot(k)?.m : null;
  document.querySelectorAll('.studio-add').forEach((b, i) => b.classList.toggle('is-in', STUDIO_ART[i] === sel));
}
$('#st-size').addEventListener('input', (e) => change(() => { s.studio.size = Number(e.target.value); }));
$('#st-flip').addEventListener('click', () => { const c = getSlot(studioSel); if (c) change(() => setSlot(studioSel, { ...c, f: !c.f })); });
$('#st-del').addEventListener('click', () => { if (studioSel && getSlot(studioSel)) change(() => setSlot(studioSel, null)); });
$('#st-undo').addEventListener('click', undo);
$('#st-redo').addEventListener('click', redo);
$('#st-reset').addEventListener('click', () => change(() => { s.studio = defaultStudio(s.motifs); }));
$('#st-clear').addEventListener('click', () => change(() => { s.studio = { ...s.studio, crest: null, foot: null, card: {}, band: [null, null, null, null, null] }; }));
$('#open-studio').addEventListener('click', () => { studioSel = ''; renderStudioArt(); renderStudioTools(); openOverlay($('#studio')); chime(); });
$('#studio-done').addEventListener('click', () => { studioSel = ''; closeOverlay($('#studio')); });
$('#studio-menu').addEventListener('click', () => {
  // The app menu: on a laptop it sits docked beside the studio; on a phone it slides in on top.
  const nb = document.querySelector('.nav-btn');
  if (nb) nb.hidden = false, nb.click();
});

/* ---------- Big preview: phone or laptop, full size ---------- */
$('#open-big').addEventListener('click', () => openOverlay($('#bigview')));
$('#bigview-close').addEventListener('click', () => closeOverlay($('#bigview')));
document.querySelectorAll('[data-device]').forEach((b) => b.addEventListener('click', () => {
  const laptop = b.dataset.device === 'laptop';
  document.querySelectorAll('[data-device]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  $('#bigview .phone--big').hidden = laptop;
  $('#bigview .laptop').hidden = !laptop;
  requestAnimationFrame(() => { fitPhones($('#bigview')); postPreview(); });
}));
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#bigview').hidden) closeOverlay($('#bigview'));
  else if (!$('#studio').hidden) $('#studio-done').click();
});

/* ---------- cover photo (square, for the medallion and WhatsApp) ---------- */

async function squareJpeg(file, side = 900) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    src = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }
  const w = src.naturalWidth || src.width;
  const h = src.naturalHeight || src.height;
  const crop = Math.min(w, h);
  const out = Math.min(side, crop);
  const canvas = document.createElement('canvas');
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, out, out);
  ctx.imageSmoothingQuality = 'high';
  // Keep the top of portraits (faces), centre of landscapes.
  const sx = (w - crop) / 2;
  const sy = h > w ? Math.min((h - crop) * 0.25, h - crop) : (h - crop) / 2;
  ctx.drawImage(src, sx, sy, crop, crop, 0, 0, out, out);
  if (src.close) src.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('compress'))), 'image/jpeg', 0.85));
}

function showCover() {
  const url = cover ? cover.url : (removeCover ? null : coverUrl);
  $('#cover-img').hidden = !url;
  if (url) $('#cover-img').src = url;
  $('#cover-remove').hidden = !url;
  $('#cover-btn-text').dataset.i18n = url ? 'coverChange' : 'coverAdd';
  $('#cover-btn-text').textContent = t($('#cover-btn-text').dataset.i18n);
  queuePreview();
}
$('#c-cover').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const blob = await squareJpeg(file);
    if (cover) URL.revokeObjectURL(cover.url);
    cover = { blob, url: URL.createObjectURL(blob) };
    removeCover = false;
    showCover();
  } catch (err) { console.warn(err); }
});
$('#cover-remove').addEventListener('click', () => {
  if (cover) URL.revokeObjectURL(cover.url);
  cover = null;
  removeCover = true;
  showCover();
});

/* ---------- create / save ---------- */

function showError(key) {
  const box = $('#create-error');
  box.textContent = key ? t(key) : '';
  if (key) box.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

$('#create-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return;
  showError(null);
  const out = settingsOut();
  // Something missing in an earlier block: go back to it and point at the field
  const fix = (key, step, field) => { toast(t(key)); goStep(step); setTimeout(() => $(field)?.focus({ preventScroll: true }), 450); };
  if (!out.people.length) { fix('errNeedName', 1, '#c-person-0'); return; }
  if (eventById(out.event).needsLabel && !out.eventLabel) { fix('errNeedLabel', 0, '#c-label'); return; }
  if ($('#c-website').value) return;

  busy = true;
  $('#create-btn').disabled = true;
  $('#create-btn-text').textContent = t('creating');
  const fd = new FormData();
  fd.append('settings', JSON.stringify(out));
  if (cover) fd.append('cover', cover.blob, 'cover.jpg');
  if (removeCover && !cover) fd.append('removeCover', '1');
  try {
    const wall = EDIT
      ? await api.updateWall(EDIT, KEY, fd, (p) => { $('#create-progress').textContent = `${p}%`; })
      : await api.createWall(fd, (p) => { $('#create-progress').textContent = `${p}%`; });
    const key = wall.key || KEY;
    let familyKey = wall.adminKey;
    if (!familyKey) { try { familyKey = (await api.manageData(wall.slug, key)).adminKey; } catch { /* shown on the manage page */ } }
    if (out.host && !localStorage.getItem('myName')) localStorage.setItem('myName', out.host);
    rememberWall({ slug: wall.slug, key, title: out.title || out.people.map((p) => p.name).join(' & '), event: out.event });
    showDone(wall.slug, key, familyKey);
  } catch (err) {
    console.error(err);
    showError('errCreate');
  } finally {
    busy = false;
    $('#create-btn').disabled = false;
    $('#create-btn-text').textContent = t(EDIT ? 'saveBtn' : 'createBtn');
    $('#create-progress').textContent = '';
  }
});

function showDone(slug, key, familyKey) {
  const url = wallUrl(slug);
  const manage = manageUrl(slug, key);
  chime();
  $('#create-form').hidden = true;
  document.querySelector('.create-head').hidden = true;
  $('#done').hidden = false;
  $('#done-title').dataset.i18n = EDIT ? 'savedTitle' : 'doneTitle';
  $('#done-title').textContent = t($('#done-title').dataset.i18n);
  $('#done-url').textContent = url;
  $('#manage-url').textContent = manage;
  $('#open-wall').href = url;
  $('#share-wa').href = `https://wa.me/?text=${encodeURIComponent(url)}`;
  $('#copy-link').onclick = async () => { await copyText(url); toast(t('copied')); };
  $('#copy-manage').onclick = async () => { await copyText(manage); toast(t('copied')); };
  $('#family-box').hidden = !familyKey;
  if (familyKey) {
    const fam = adminUrl(slug, familyKey);
    $('#family-url').textContent = fam;
    $('#share-family').href = `https://wa.me/?text=${encodeURIComponent(fam)}`;
    $('#copy-family').onclick = async () => { await copyText(fam); toast(t('copied')); };
  }
  window.scrollTo(0, 0);
  $('#done-title').focus();
}

/* ---------- start ---------- */

function renderAll() {
  applyI18n();
  renderEvents();
  renderThemes();
  renderMotifs();
  renderVelvetOpts();
  renderFonts();
  renderLooks();
  renderPeople();
  const langSel = $('#c-lang');
  langSel.replaceChildren(...LANGS.map((l) => { const o = el('option', '', l.name); o.value = l.id; return o; }));
  langSel.value = s.lang;
  if (EDIT) {
    $('#page-title').dataset.i18n = 'editTitle';
    $('#page-title').textContent = t('editTitle');
    $('#create-btn-text').dataset.i18n = 'saveBtn';
    $('#create-btn-text').textContent = t('saveBtn');
  }
  showCover();
  sync();
}

async function loadForEdit() {
  const wall = await api.fetchWall(EDIT);
  const w = wall.settings;
  const str = (v) => (typeof v === 'string' ? v : (v && (v[w.lang] || v.en || Object.values(v)[0])) || '');
  Object.assign(s, {
    event: w.event, eventLabel: w.eventLabel || '', milestone: w.milestone || '', date: w.date || '',
    people: w.people.map((p) => ({ name: p.name })), groupName: w.groupName || '',
    theme: w.theme, palette: w.palette || 'maroon', flower: w.flower || 'lotus', font: w.font || 'theme', colors: w.colors || 'theme', texture: w.texture || 'theme', texturePlace: w.texturePlace || 'page', motifs: w.motifs?.length ? w.motifs : [...DEFAULT_MOTIFS], studio: w.studio || defaultStudio(w.motifs?.length ? w.motifs : DEFAULT_MOTIFS), animation: w.animation || 'design', mode: w.mode, privacy: w.privacy || 'public',
    title: str(w.title), subtitle: str(w.subtitle), host: w.host || '', lang: w.lang || 'en',
  });
  s.count = Math.min(s.people.length, 3);
  coverUrl = wall.cover;
  for (const [id, v] of [['label', s.eventLabel], ['milestone', s.milestone], ['date', s.date], ['group', s.groupName], ['title', s.title], ['subtitle', s.subtitle], ['host', s.host]]) {
    $(`#c-${id}`).value = v;
  }
}

injectArt();
fitPhones();
await initI18n();
mountNav({ current: 'create' });

/* The steps as blocks side by side: swipe (or Back / Next, or the step pills) to move between them. */
const track = $('#wizard');
const stepEls = [...track.children];
let stepNow = 0;
const wide = matchMedia('(min-width: 980px)');
function fitTrack() {
  // On phones the row of blocks is as tall as the block in view, so nothing empty shows below it
  track.style.height = wide.matches ? '' : `${stepEls[stepNow].offsetHeight}px`;
}
function markStep(i) {
  stepNow = i;
  document.querySelectorAll('#steps-nav a').forEach((a, n) => {
    if (n === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    a.classList.toggle('is-done', n < i);
  });
  document.querySelector('#steps-nav a[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('#wiz-back').disabled = i === 0;
  $('#wiz-next').hidden = i === stepEls.length - 1;
  $('#wiz-count').textContent = t('wizStep', { n: i + 1, total: stepEls.length });
  stepEls.forEach((el, n) => el.toggleAttribute('inert', n !== i));
  fitTrack();
}
function goStep(i, smooth = true) {
  i = Math.max(0, Math.min(stepEls.length - 1, i));
  track.scrollTo({ left: i * track.clientWidth, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  markStep(i);
  stepEls[i].scrollTop = 0;
  if (!wide.matches) $('.wizard').scrollIntoView({ block: 'start', behavior: 'smooth' });
}
let settle = null;
track.addEventListener('scroll', () => {
  clearTimeout(settle);
  settle = setTimeout(() => {
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (i !== stepNow) markStep(i);
  }, 80);
}, { passive: true });
$('#wiz-back').addEventListener('click', () => goStep(stepNow - 1));
$('#wiz-next').addEventListener('click', () => goStep(stepNow + 1));
document.querySelectorAll('#steps-nav a').forEach((a, n) => a.addEventListener('click', (e) => { e.preventDefault(); goStep(n); }));
new ResizeObserver(() => { track.scrollLeft = stepNow * track.clientWidth; fitTrack(); }).observe(track);
stepEls.forEach((el) => new ResizeObserver(fitTrack).observe(el));
// A field in another block that needs attention (an error) brings its block into view first
track.addEventListener('focusin', (e) => {
  const i = stepEls.findIndex((el) => el.contains(e.target));
  if (i >= 0 && i !== stepNow) goStep(i);
});
markStep(0);

/* The preview half: the whole design across the half page, or as it looks on a phone */
$('#view-phone').addEventListener('click', () => {
  const box = $('.preview-box');
  const phone = box.classList.toggle('is-page') === false;
  $('#view-phone').setAttribute('aria-pressed', String(phone));
  setText($('#view-phone-text'), phone ? 'viewPage' : 'viewPhone');
  $('#view-phone .ic').replaceWith(iconEl(phone ? 'monitor' : 'phone'));
  requestAnimationFrame(() => fitPhones(box));
});
s.lang = getLang();
fillLangSelect($('#lang-select'), () => { renderAll(); queuePreview(); });
if (EDIT) {
  try { await loadForEdit(); } catch (err) { console.error(err); showError('errCreate'); }
}
renderAll();



document.querySelectorAll('[data-anim]').forEach((b) => b.addEventListener('click', () => { s.animation = b.dataset.anim; sync(); }));
