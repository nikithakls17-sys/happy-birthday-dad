// The host's page: /w/<slug>/manage#k=<secret key>
import * as api from './api.js';
import { displayNames, pickLocalized } from './config.js';
import { rememberWall, forgetWall, copyText, toast } from './site.js';
import { DEMO, wallUrl, editUrl, home, pageSlug, familyUrl } from './routes.js';

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const fmtBytes = (n) => (n > 1e9 ? `${(n / 1e9).toFixed(2)} GB` : `${(n / 1e6).toFixed(1)} MB`);
const fmtDate = (d) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(d));

const slug = pageSlug();
const key = new URLSearchParams(location.hash.slice(1)).get('k') || '';

function fail(text) {
  $('#title').textContent = 'Could not open';
  $('#error').textContent = text;
  $('#tools').hidden = true;
}

async function load() {
  let data;
  try {
    data = await api.manageData(slug, key);
  } catch (err) {
    fail(err.status === 403 || err.status === 404
      ? 'This manage link is not right. Please open the full link you saved when you made the wall.'
      : 'Could not load. Please check your internet and refresh.');
    return;
  }
  const { wall, messages, stats, familyKey } = data;
  renderPrivacy(wall, familyKey);
  const title = pickLocalized(wall.settings.title, wall.settings.lang) || displayNames(wall.settings);
  rememberWall({ slug, key, title, event: wall.settings.event });
  document.title = `Manage · ${title}`;
  $('#title').textContent = title;
  $('#stats').textContent = `${stats.messages} messages · ${stats.photos} photos · ${stats.voices} voice notes · ${fmtBytes(stats.bytes)}`;
  const url = wallUrl(slug);
  $('#wall-url').textContent = url;
  // The host opens the wall with their key, so they see every message even when it's private.
  $('#open-wall').href = `${url}#k=${encodeURIComponent(key)}`;
  $('#share-wa').href = `https://wa.me/?text=${encodeURIComponent(url)}`;
  $('#copy-link').onclick = async () => { await copyText(url); toast('Copied!'); };
  $('#edit').href = editUrl(slug, key);
  const zip = api.exportUrl(slug, key);
  $('#download').hidden = !zip;
  $('#zip-about').hidden = !zip;
  $('#zip-hint').textContent = zip ? '' : 'In the demo version there is no ZIP download. In the real version you can download every message, photo and voice note here.';
  if (zip) $('#download').href = zip;
  $('#tools').hidden = false;

  const list = $('#list');
  if (!messages.length) { list.replaceChildren(el('p', 'hint', 'No messages yet.')); return; }
  list.replaceChildren(...messages.map((m) => {
    const row = el('div', 'msg-row');
    let thumb;
    if (m.photos[0]) {
      thumb = new Image();
      thumb.className = 'thumb';
      thumb.loading = 'lazy';
      thumb.alt = '';
      thumb.src = m.photos[0].thumb || m.photos[0].full;
    } else thumb = el('div', 'thumb', m.voice_path ? '🎙️' : '💌');
    const body = el('div');
    const who = el('div');
    who.append(el('span', 'who', m.name));
    if (m.relation) who.append(' · ', el('span', '', m.relation));
    body.append(who, el('div', 'meta', `${fmtDate(m.created_at)} · ${m.photos.length} photo(s)${m.voice_path ? ' · voice note' : ''} · ${fmtBytes(m.bytes)}`));
    if (m.message) body.append(el('p', 'text', m.message));
    const del = el('button', 'btn btn-danger', '🗑️ Delete');
    del.type = 'button';
    del.addEventListener('click', async () => {
      if (!confirm(`Delete the message from "${m.name}" with its photos and voice note? This cannot be undone.`)) return;
      del.disabled = true;
      try { await api.deleteMessage(slug, key, m.id); load(); } catch { toast('Delete failed'); del.disabled = false; }
    });
    row.append(thumb, body, del);
    return row;
  }));
}

function renderPrivacy(wall, familyKey) {
  const privacy = wall.settings.privacy || 'public';
  document.querySelectorAll('[data-privacy]').forEach((b) => {
    b.setAttribute('aria-checked', String(b.dataset.privacy === privacy));
    b.onclick = async () => {
      if (b.dataset.privacy === privacy) return;
      const fd = new FormData();
      fd.append('settings', JSON.stringify({ ...wall.settings, privacy: b.dataset.privacy }));
      try {
        await api.updateWall(slug, key, fd);
        toast(b.dataset.privacy === 'private' ? 'Now private 🔒' : 'Now open to everyone 🌍');
        load();
      } catch { toast('Could not change it. Please try again.'); }
    };
  });
  $('#family-box').hidden = privacy !== 'private' || !familyKey;
  if (familyKey) {
    const fam = familyUrl(slug, familyKey);
    $('#family-url').textContent = fam;
    $('#share-family').href = `https://wa.me/?text=${encodeURIComponent(fam)}`;
    $('#copy-family').onclick = async () => { await copyText(fam); toast('Copied!'); };
  }
}

$('#delete-wall').addEventListener('click', async () => {
  const typed = prompt('This deletes the whole wall and everything on it, for good.\n\nType DELETE to confirm:');
  if (typed !== 'DELETE') return;
  try {
    await api.deleteWall(slug, key);
    forgetWall(slug);
    location.href = home();
  } catch { toast('Delete failed'); }
});

if (!key) fail('This link is missing its secret part. Please open the full manage link you saved.');
else load();
