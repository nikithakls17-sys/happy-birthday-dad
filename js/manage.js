// The host's page: /w/<slug>/manage#k=<secret key>. Admins (signed in on the wall with name + PIN)
// open /w/<slug>/manage with no key: their sign-in on this phone is enough.
import * as api from './api.js';
import { hydrateIcons, iconEl } from './icons.js';
import { mountNav } from './nav.js';
import { displayNames, pickLocalized } from './config.js';
import { rememberWall, forgetWall, copyText, toast } from './site.js';
import { wallUrl, editUrl, home, pageSlug, adminUrl } from './routes.js';
hydrateIcons();
mountNav();

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const fmtBytes = (n) => (n > 1e9 ? `${(n / 1e9).toFixed(2)} GB` : `${(n / 1e6).toFixed(1)} MB`);
const fmtDate = (d) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(d));

const slug = pageSlug();
const key = new URLSearchParams(location.hash.slice(1)).get('k') || '';
let person = null;
try { person = JSON.parse(localStorage.getItem(`person:${slug}`) || 'null'); } catch { /* none */ }
api.setAuth({ person: person?.token || '' });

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
      ? (key ? 'This manage link is not right. Please open the full link you saved when you made the wall.' : 'You are not an admin of this wall. Ask the host to make you one.')
      : 'Could not load. Please check your internet and refresh.');
    return;
  }
  const { wall, messages, stats, adminKey, people, role, me } = data;
  const isHost = role === 'host';
  renderPrivacy(wall);
  renderAdminLink(adminKey);
  renderPeople(people, me, isHost);
  const title = pickLocalized(wall.settings.title, wall.settings.lang) || displayNames(wall.settings);
  if (isHost && key) rememberWall({ slug, key, title, event: wall.settings.event });
  $('#kicker').textContent = isHost ? 'Manage your wall' : `You are an admin${person?.name ? ` · ${person.name}` : ''}`;
  // The design, words and deleting the whole wall stay with the person who made it.
  $('#edit').hidden = !isHost || !key;
  $('#danger-zone').hidden = !isHost || !key;
  document.querySelector('#manage-nav .sn-danger').hidden = !isHost || !key;
  document.title = `Manage · ${title}`;
  $('#title').textContent = title;
  $('#stats').textContent = `${stats.messages} messages · ${stats.photos} photos · ${stats.voices} voice notes · ${fmtBytes(stats.bytes)}`;
  const url = wallUrl(slug);
  $('#wall-url').textContent = url;
  // The host opens the wall with their key, so they see every message even when it's private.
  $('#open-wall').href = key ? `${url}#k=${encodeURIComponent(key)}` : url;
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
    } else { thumb = el('div', 'thumb'); thumb.append(iconEl(m.voice_path ? 'mic' : 'mail')); }
    const body = el('div');
    const who = el('div');
    who.append(el('span', 'who', m.name));
    if (m.relation) who.append(' · ', el('span', '', m.relation));
    body.append(who, el('div', 'meta', `${fmtDate(m.created_at)} · ${m.photos.length} photo(s)${m.voice_path ? ' · voice note' : ''} · ${fmtBytes(m.bytes)}`));
    if (m.message) body.append(el('p', 'text', m.message));
    const del = el('button', 'btn btn-danger');
    del.append(iconEl('trash'), ' Delete');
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

function renderPrivacy(wall) {
  const privacy = wall.settings.privacy || 'public';
  document.querySelectorAll('[data-privacy]').forEach((b) => {
    b.setAttribute('aria-checked', String(b.dataset.privacy === privacy));
    b.onclick = async () => {
      if (b.dataset.privacy === privacy) return;
      const fd = new FormData();
      fd.append('settings', JSON.stringify({ ...wall.settings, privacy: b.dataset.privacy }));
      try {
        await api.updateWall(slug, key, fd);
        toast(b.dataset.privacy === 'private' ? 'Now private' : 'Now open to everyone');
        load();
      } catch { toast('Could not change it. Please try again.'); }
    };
  });
}

function renderAdminLink(adminKey) {
  const link = adminUrl(slug, adminKey);
  $('#admin-url').textContent = link;
  $('#share-admin').href = `https://wa.me/?text=${encodeURIComponent(link)}`;
  $('#copy-admin').onclick = async () => { await copyText(link); toast('Copied!'); };
}

/** Everyone who signed in: name, PIN, how many messages, and the admin switch. */
function renderPeople(people, me, isHost) {
  $('#people-count').textContent = people.length ? `(${people.length})` : '';
  const box = $('#people');
  if (!people.length) { box.replaceChildren(el('p', 'hint', 'Nobody has signed in yet.')); return; }
  box.replaceChildren(...people.map((p) => {
    const row = el('div', `person-row${p.admin ? ' is-admin' : ''}`);
    const who = el('div', 'person-who');
    const nm = el('span', 'who', p.name);
    if (p.admin) nm.prepend(iconEl('crown'), ' ');
    who.append(nm);
    if (p.id === me) who.append(el('span', 'person-you', ' (you)'));
    who.append(el('div', 'meta', `${p.messages} message(s) · joined ${fmtDate(p.created_at)}`));
    const pin = el('span', 'person-pin', p.pin);
    pin.title = 'PIN';
    row.append(who, pin);
    if (isHost) {
      const r = el('button', 'btn btn-ghost btn-small', 'New PIN');
      r.type = 'button';
      r.title = `Give ${p.name} a new PIN`;
      r.addEventListener('click', async () => {
        if (!confirm(`Give ${p.name} a new 4-digit PIN? Their old PIN stops working. Tell them the new one.`)) return;
        r.disabled = true;
        try {
          const { pin: fresh } = await api.resetPin(slug, key, p.id);
          pin.textContent = fresh;
          pin.classList.add('is-new');
          toast(`${p.name}'s new PIN is ${fresh}`);
        } catch { toast('Could not change it. Please try again.'); }
        r.disabled = false;
      });
      pin.after(r);
    }
    if (p.id !== me || isHost) {
      const b = el('button', p.admin ? 'btn btn-ghost' : 'btn btn-secondary', p.admin ? 'Remove admin' : 'Make admin');
      b.type = 'button';
      b.addEventListener('click', async () => {
        if (!p.admin && !confirm(`Make ${p.name} an admin? They will be able to read every message, see everyone's PIN, delete messages and make others admins.`)) return;
        b.disabled = true;
        try {
          await api.setAdmin(slug, key, p.id, !p.admin);
          toast(p.admin ? `${p.name} is no longer an admin` : `${p.name} is now an admin`);
          load();
        } catch { toast('Could not change it. Please try again.'); b.disabled = false; }
      });
      row.append(b);
    } else row.append(el('span'));
    return row;
  }));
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

if (!key && !person) fail('Please open the full manage link you saved. If you are an admin, sign in on the wall first, then tap “Manage”.');
else load();

/* Side navigation: highlight the section on screen; ?s= / #…&s= opens a section straight away. */
{
  const links = [...document.querySelectorAll('#manage-nav a')];
  const mark = (id) => links.forEach((a) => { if (a.getAttribute('href') === `#${id}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  const spy = () => {
    let cur = null;
    for (const a of links) {
      const t = document.querySelector(a.getAttribute('href'));
      if (t && t.offsetParent && t.getBoundingClientRect().top <= innerHeight * 0.3) cur = t.id;
    }
    mark(cur || 'sec-share');
  };
  addEventListener('scroll', () => requestAnimationFrame(spy), { passive: true });
  links.forEach((a) => a.addEventListener('click', (e) => {
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: 'smooth', block: 'start' });
    mark(t.id);
  }));
  const want = new URLSearchParams(location.hash.slice(1)).get('s') || new URLSearchParams(location.search).get('s');
  if (want) {
    const go = () => { const t = document.getElementById(`sec-${want}`) || document.getElementById(want); if (t && t.offsetParent) { t.scrollIntoView({ block: 'start' }); mark(t.id); return true; } return false; };
    const iv = setInterval(() => { if (go()) clearInterval(iv); }, 150);
    setTimeout(() => clearInterval(iv), 6000);
  }
}
