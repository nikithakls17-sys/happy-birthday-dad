// "Create your wall" (and, with ?edit=<slug>#k=<key>, "Edit your wall").
import { t, initI18n, applyI18n, fillLangSelect, getLang } from './i18n.js';
import { EVENTS, THEMES, PALETTES, FLOWERS, FONTS, COLORWAYS, TEXTURES, MOTIFS, DEFAULT_MOTIFS, LANGS, eventById, fontsCss } from './config.js';
import { textureSample } from './textures.js';
import { injectArt, icon } from './art.js';
import { velvetVars } from './themes.js';
import { iconEl } from './icons.js';
import { fitPhones } from './phone.js';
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
  theme: 'lotus', palette: 'maroon', flower: 'lotus', font: 'theme', colors: 'theme', texture: 'theme', texturePlace: 'page', motifs: [...DEFAULT_MOTIFS], mode: 'light', privacy: 'public',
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
    b.append(iconEl(ev.icon, 'pick-ic'), el('span', 'pick-name', t(`ev_${ev.id}`)));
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

/** Motifs of India: tap to add or remove; at most 3 (the oldest one drops off). */
function renderMotifs() {
  $('#motif-opts').hidden = s.theme !== 'motifs';
  $('#motifs').replaceChildren(...MOTIFS.map((m) => {
    const b = el('button', 'pick');
    b.type = 'button';
    const on = s.motifs.includes(m);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-checked', String(on));
    const n = s.motifs.indexOf(m);
    b.append(icon(m, 'pick-icon'), el('span', 'pick-name', t(`mo_${m}`)));
    if (on) b.append(el('span', 'pick-num', String(n + 1)));
    b.addEventListener('click', () => {
      s.motifs = on ? s.motifs.filter((x) => x !== m) : [...s.motifs, m].slice(-3);
      renderMotifs(); sync();
    });
    return b;
  }));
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
  const names = s.people.map((p) => p.name).filter(Boolean).slice(0, 2).join(' & ') || t('fontSample');
  $('#fonts').replaceChildren(...FONTS.map((f) => {
    const b = el('button', 'font-card');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.font = f.id;
    const sample = el('span', 'font-sample', names);
    if (f.family) sample.style.fontFamily = `${f.family}, var(--font)`;
    else sample.style.fontFamily = 'var(--font)';
    b.append(sample, el('span', 'font-name', f.family ? f.name : t('fontTheme')));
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
  const names = s.people.map((p) => p.name).filter(Boolean).slice(0, 2).join(' & ') || t('fontSample');
  document.querySelectorAll('.font-sample').forEach((n) => { n.textContent = names; });
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.mode === s.mode)));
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
    theme: s.theme, palette: s.palette, flower: s.flower, font: s.font, colors: s.colors, texture: s.texture, texturePlace: s.texturePlace, motifs: s.motifs, mode: s.mode, privacy: s.privacy,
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
function postPreview() {
  if (!frameReady) return;
  const out = settingsOut();
  if (!out.people.length) out.people = [{ name: t('personPh') }];
  const shown = cover ? cover.url : (removeCover ? null : coverUrl);
  frame.contentWindow.postMessage({ type: 'preview', settings: out, cover: shown, lang: getLang() }, location.origin);
}
window.addEventListener('message', (e) => {
  if (e.origin === location.origin && e.data?.type === 'preview-ready') { frameReady = true; postPreview(); }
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
  if (!out.people.length) { showError('errNeedName'); $('#c-person-0')?.focus(); return; }
  if (eventById(out.event).needsLabel && !out.eventLabel) { showError('errNeedLabel'); $('#c-label').focus(); return; }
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
    theme: w.theme, palette: w.palette || 'maroon', flower: w.flower || 'lotus', font: w.font || 'theme', colors: w.colors || 'theme', texture: w.texture || 'theme', texturePlace: w.texturePlace || 'page', motifs: w.motifs?.length ? w.motifs : [...DEFAULT_MOTIFS], mode: w.mode, privacy: w.privacy || 'public',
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
s.lang = getLang();
fillLangSelect($('#lang-select'), () => { renderAll(); queuePreview(); });
if (EDIT) {
  try { await loadForEdit(); } catch (err) { console.error(err); showError('errCreate'); }
}
renderAll();
