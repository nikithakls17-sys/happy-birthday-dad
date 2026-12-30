// The demo version has no server: walls, messages, photos and voice notes are kept in this
// browser (IndexedDB). Every function answers like the matching server route in server/index.js.
import { normalizeSettings, slugBase } from './settings.js';

const DB_NAME = 'shubh-sandesh-demo';
let dbPromise;

function openDb() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('walls', { keyPath: 'slug' });
      db.createObjectStore('messages', { keyPath: 'id' }).createIndex('slug', 'slug');
      db.createObjectStore('blobs', { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  navigator.storage?.persist?.().catch(() => {});
  return dbPromise;
}

const done = (req) => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
async function store(name, mode = 'readonly') {
  return (await openDb()).transaction(name, mode).objectStore(name);
}
const get = async (name, key) => done((await store(name)).get(key));
const put = async (name, value) => done((await store(name, 'readwrite')).put(value));
const del = async (name, key) => done((await store(name, 'readwrite')).delete(key));
const addBlob = async (blob) => done((await store('blobs', 'readwrite')).add({ blob }));

const urls = new Map();
async function blobUrl(id) {
  if (id == null) return null;
  if (!urls.has(id)) {
    const row = await get('blobs', id);
    urls.set(id, row ? URL.createObjectURL(row.blob) : null);
  }
  return urls.get(id);
}

const fail = (status, message) => Object.assign(new Error(message), { status });
const randomText = (n, alphabet) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => alphabet[b % alphabet.length]).join('');

async function publicWall(w) {
  return { slug: w.slug, created_at: w.created_at, settings: w.settings, cover: await blobUrl(w.coverId) };
}

async function wallOr404(slug) {
  const w = await get('walls', slug);
  if (!w) throw fail(404, 'Wall not found.');
  return w;
}

/** The host (manage key) or a signed-in admin; hostOnly for deleting the whole wall. */
async function hostWall(slug, key, { hostOnly = false } = {}) {
  const w = await wallOr404(slug);
  if (key && key === w.key) return Object.assign(w, { who: { access: 'host', person: personOf(w) } });
  const who = whoIs(w);
  if (hostOnly || who.access !== 'admin') throw fail(403, 'Wrong key.');
  return Object.assign(w, { who });
}
const stripWho = ({ who, ...w }) => w;

async function messagesOf(slug) {
  const list = await done((await store('messages')).index('slug').getAll(slug));
  return list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

async function shapeMessage(m) {
  const photos = [];
  for (const p of m.photos) photos.push({ full: await blobUrl(p.full), thumb: await blobUrl(p.thumb ?? p.full), w: p.w, h: p.h });
  return {
    id: m.id, created_at: m.created_at, name: m.name, relation: m.relation, message: m.message,
    photos, voice_path: await blobUrl(m.voice), bytes: m.bytes,
  };
}

const clean = (v, max) => {
  const s = typeof v === 'string' ? v.normalize('NFC').trim() : '';
  return s ? s.slice(0, max) : null;
};

/* ---------- who is asking (same rules as the server) ---------- */

const TOKEN_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
let auth = { key: '', person: '', own: [] };
export function setAuth(next) { auth = { ...auth, ...next }; }
const isPrivate = (w) => w.settings?.privacy === 'private';
const nameKey = (n) => String(n || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');
const personOf = (w) => (auth.person && (w.people || []).find((p) => p.tokens?.includes(auth.person))) || null;
function whoIs(w) {
  const person = personOf(w);
  if (auth.key && auth.key === w.key) return { access: 'host', person };
  return { access: person?.admin ? 'admin' : 'guest', person };
}
const meOf = (who) => (who.person ? { name: who.person.name, admin: who.access !== 'guest' } : null);
const lockedMessage = (m) => ({ id: m.id, created_at: m.created_at, name: m.name, relation: m.relation, message: null, photos: [], voice_path: null, locked: true });
async function shapeFor(w, m, who = whoIs(w)) {
  const mine = Boolean(who.person && m.personId === who.person.id);
  if (!isPrivate(w) || who.access !== 'guest') return { ...(await shapeMessage(m)), ...(mine ? { mine } : {}) };
  if (mine || (m.ownerToken && auth.own?.includes(m.ownerToken))) return { ...(await shapeMessage(m)), mine: true };
  return lockedMessage(m);
}

/* ---------- same functions as api.js ---------- */

export const ping = async () => true;
export const publicUrl = (path) => path || '';

export async function fetchWall(slug) {
  return publicWall(await wallOr404(slug));
}

export async function fetchMessages(slug, offset, limit) {
  const w = await wallOr404(slug);
  const all = await messagesOf(slug);
  const rows = [];
  for (const m of all.slice(offset, offset + limit)) rows.push(await shapeFor(w, m));
  const who = whoIs(w);
  return { rows, total: all.length, access: who.access, me: meOf(who) };
}

export async function fetchPhotos(slug, cursor, limit) {
  const w = await wallOr404(slug);
  if (isPrivate(w) && whoIs(w).access === 'guest') return { items: [], nextCursor: null };
  const items = [];
  for (const m of await messagesOf(slug)) {
    m.photos.forEach((p, index) => items.push({ m, p, index }));
  }
  const page = items.slice(cursor, cursor + limit);
  const out = [];
  for (const { m, p, index } of page) {
    out.push({ full: await blobUrl(p.full), thumb: await blobUrl(p.thumb ?? p.full), w: p.w, h: p.h, message_id: m.id, name: m.name, index });
  }
  return { items: out, nextCursor: cursor + limit < items.length ? cursor + limit : null };
}

export async function fetchMessage(id) {
  const m = await get('messages', id);
  if (!m) return null;
  const shaped = await shapeFor(await wallOr404(m.slug), m);
  if (shaped.locked) throw fail(403, 'This message is private.');
  return shaped;
}

export async function createMessage(slug, fd, onProgress) {
  const name = clean(fd.get('name'), 80);
  const message = clean(fd.get('message'), 5000);
  const photos = fd.getAll('photo');
  const thumbs = fd.getAll('thumb');
  const voice = fd.get('voice');
  if (!name) throw fail(400, 'Name is required.');
  if (!message && !photos.length && !voice) throw fail(400, 'Message is empty.');
  let meta = [];
  try { meta = JSON.parse(fd.get('photoMeta') || '[]'); } catch { /* ignore */ }
  const w = await wallOr404(slug);
  const who = whoIs(w);
  if (!who.person) throw fail(401, 'Please sign in with your name and PIN first.');
  onProgress?.(50);
  const token = randomText(22, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
  const m = {
    id: crypto.randomUUID(), slug, created_at: new Date().toISOString(), ownerToken: token, personId: who.person.id,
    name, relation: clean(fd.get('relation'), 80), message, photos: [], voice: null, bytes: 0,
  };
  for (let i = 0; i < photos.length; i += 1) {
    const full = await addBlob(photos[i]);
    const thumb = thumbs[i] ? await addBlob(thumbs[i]) : null;
    m.photos.push({ full, thumb, w: meta[i]?.w || null, h: meta[i]?.h || null });
    m.bytes += photos[i].size + (thumbs[i]?.size || 0);
  }
  if (voice && voice.size) { m.voice = await addBlob(voice); m.bytes += voice.size; }
  await put('messages', m);
  onProgress?.(100);
  return { ...(await shapeMessage(m)), token, mine: true };
}

/* ---------- people: name + 4-digit PIN ---------- */

function readLogin({ name, pin }) {
  const n = clean(name, 60);
  const p = String(pin ?? '').trim();
  if (!n) throw fail(400, 'name');
  if (!/^\d{4}$/.test(p)) throw fail(400, 'pin');
  return { name: n, pin: p };
}
async function signedIn(w, person, invite) {
  const token = randomText(32, TOKEN_CHARS);
  person.admin = person.admin || Boolean(invite && invite === w.familyKey);
  person.fails = 0;
  person.lockedUntil = 0;
  person.tokens = [...(person.tokens || []), token];
  await put('walls', w);
  return { token, name: person.name, admin: person.admin };
}
export async function register(slug, body) {
  const w = await wallOr404(slug);
  const { name, pin } = readLogin(body);
  w.people ||= [];
  if (w.people.some((p) => p.key === nameKey(name))) throw fail(409, 'taken');
  const person = { id: crypto.randomUUID(), name, key: nameKey(name), pin, admin: false, created_at: new Date().toISOString() };
  w.people.push(person);
  return signedIn(w, person, body.invite);
}
/** Feedback in the demo stays on this phone (there is no server to send it to). */
export async function sendFeedback(body) {
  const list = JSON.parse(localStorage.getItem('demoFeedback') || '[]');
  list.push({ ...body, at: new Date().toISOString() });
  localStorage.setItem('demoFeedback', JSON.stringify(list.slice(-200)));
  return { ok: true };
}

export async function login(slug, body) {
  const w = await wallOr404(slug);
  const { name, pin } = readLogin(body);
  const person = (w.people || []).find((p) => p.key === nameKey(name));
  if (!person) throw fail(404, 'unknown');
  if (person.lockedUntil > Date.now()) throw fail(429, 'locked');
  if (pin !== person.pin) {
    person.fails = (person.fails || 0) + 1;
    const locked = person.fails >= 5;
    if (locked) { person.fails = 0; person.lockedUntil = Date.now() + 15 * 60e3; }
    await put('walls', w);
    throw fail(locked ? 429 : 401, locked ? 'locked' : 'wrong');
  }
  return signedIn(w, person, body.invite);
}

/* ---------- host and admins ---------- */

export async function createWall(fd, onProgress) {
  if (fd.get('website')) throw fail(400, 'rejected');
  let raw = {};
  try { raw = JSON.parse(fd.get('settings') || '{}'); } catch { throw fail(400, 'Settings could not be read.'); }
  const settings = normalizeSettings(raw);
  const slug = `${slugBase(settings)}-${randomText(5, 'abcdefghjkmnpqrstuvwxyz23456789')}`;
  const key = randomText(24, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
  const cover = fd.get('cover');
  const familyKey = randomText(24, TOKEN_CHARS); // the admin invite link's secret
  const w = { slug, key, familyKey, people: [], settings, created_at: new Date().toISOString(), coverId: cover && cover.size ? await addBlob(cover) : null };
  await put('walls', w);
  onProgress?.(100);
  return { ...(await publicWall(w)), key, adminKey: familyKey };
}

export async function updateWall(slug, key, fd, onProgress) {
  const w = await hostWall(slug, key);
  let raw = {};
  try { raw = JSON.parse(fd.get('settings') || '{}'); } catch { throw fail(400, 'Settings could not be read.'); }
  const next = normalizeSettings(raw);
  // Admins may switch public / private; the design and words stay the host's.
  w.settings = w.who.access === 'host' ? next : normalizeSettings({ ...w.settings, privacy: next.privacy });
  const cover = fd.get('cover');
  if (w.who.access === 'host' && cover && cover.size) w.coverId = await addBlob(cover);
  else if (w.who.access === 'host' && fd.get('removeCover') === '1') w.coverId = null;
  await put('walls', stripWho(w));
  onProgress?.(100);
  return publicWall(w);
}

export async function manageData(slug, key) {
  const w = await hostWall(slug, key);
  const list = await messagesOf(slug);
  const messages = [];
  for (const m of list) messages.push(await shapeMessage(m));
  const people = (w.people || []).map((p) => ({
    id: p.id, name: p.name, pin: p.pin, admin: Boolean(p.admin), created_at: p.created_at,
    messages: list.filter((m) => m.personId === p.id).length,
  })).sort((a, b) => (b.admin - a.admin) || a.name.localeCompare(b.name));
  return {
    wall: await publicWall(w),
    role: w.who.access,
    me: w.who.person?.id || null,
    adminKey: w.familyKey,
    people,
    messages,
    stats: {
      messages: list.length,
      photos: list.reduce((n, m) => n + m.photos.length, 0),
      voices: list.filter((m) => m.voice).length,
      bytes: list.reduce((n, m) => n + (m.bytes || 0), 0),
    },
  };
}

async function dropMessage(m) {
  for (const p of m.photos) { await del('blobs', p.full); if (p.thumb != null) await del('blobs', p.thumb); }
  if (m.voice != null) await del('blobs', m.voice);
  await del('messages', m.id);
}

export async function deleteMessage(slug, key, id) {
  await hostWall(slug, key);
  const m = await get('messages', id);
  if (m && m.slug === slug) await dropMessage(m);
}

export async function setAdmin(slug, key, personId, admin) {
  const w = await hostWall(slug, key);
  if (w.who.access !== 'host' && personId === w.who.person?.id) throw fail(400, 'You cannot change your own admin power.');
  const person = (w.people || []).find((p) => p.id === personId);
  if (!person) throw fail(404, 'not found');
  person.admin = Boolean(admin);
  await put('walls', stripWho(w));
}

export async function resetPin(slug, key, personId) {
  const w = await hostWall(slug, key, { hostOnly: true });
  const person = (w.people || []).find((p) => p.id === personId);
  if (!person) throw fail(404, 'not found');
  person.pin = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  person.fails = 0; person.lockedUntil = null;
  await put('walls', stripWho(w));
  return { pin: person.pin };
}

export async function deleteWall(slug, key) {
  const w = await hostWall(slug, key, { hostOnly: true });
  for (const m of await messagesOf(slug)) await dropMessage(m);
  if (w.coverId != null) await del('blobs', w.coverId);
  await del('walls', slug);
}

/** The ZIP download needs the real server. */
export const exportUrl = () => null;

/* ---------- a sample wall with made-up people, for trying everything out ---------- */

/** A simple picture (a coloured card with an emoji) so the sample has photos without real ones. */
function samplePhoto(from, to, emoji) {
  const c = document.createElement('canvas');
  c.width = 800; c.height = 600;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 800, 600);
  grad.addColorStop(0, from); grad.addColorStop(1, to);
  g.fillStyle = grad; g.fillRect(0, 0, 800, 600);
  g.font = '220px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(emoji, 400, 310);
  return new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.85));
}

export const SAMPLE_PEOPLE = [
  // name, PIN, admin, relation, message (null = no message from them yet)
  ['Ravi Sharma', '6060', true, null, null],
  ['Amma', '1111', false, 'Mother', 'My dear Ravi, sixty years ago you made me a mother. Every year since, you have made me proud. God bless you, beta.'],
  ['Suresh Mama', '2222', false, 'Uncle', 'Happy 60th! Remember the cycle you broke in 1978? I have still not forgiven you. Have a wonderful day.'],
  ['Imran', '3333', false, 'Friend', 'Thirty years of friendship and you still cannot make chai properly. Happy birthday, yaar!'],
  ['Lakshmi', '4444', false, 'Neighbour', 'Wishing you good health and many more happy years with the family.'],
  ['Arjun', '5555', false, 'Nephew', 'Happy birthday Ravi chacha! Thank you for teaching me cricket and maths, in that order.'],
];

export async function seedSample() {
  const fd = new FormData();
  fd.append('settings', JSON.stringify({
    event: 'birthday', milestone: 60, people: [{ name: 'Ravi Sharma' }], theme: 'mughal', mode: 'light',
    privacy: 'private', host: 'Priya & family', lang: 'en',
  }));
  const made = await createWall(fd);
  const w = await get('walls', made.slug);
  const start = Date.now() - SAMPLE_PEOPLE.length * 3 * 3600e3;
  w.people = SAMPLE_PEOPLE.map(([name, pin, admin], i) => ({
    id: crypto.randomUUID(), name, key: nameKey(name), pin, admin, tokens: [],
    created_at: new Date(start + i * 3 * 3600e3).toISOString(),
  }));
  await put('walls', w);
  const photos = { Amma: [['#f6d365', '#fda085', '🎂']], Imran: [['#84fab0', '#8fd3f4', '☕'], ['#a18cd1', '#fbc2eb', '🏏']] };
  for (const [i, [name, , , relation, message]] of SAMPLE_PEOPLE.entries()) {
    if (!message) continue;
    const person = w.people[i];
    const m = {
      id: crypto.randomUUID(), slug: w.slug, created_at: new Date(Date.parse(person.created_at) + 60e3).toISOString(),
      ownerToken: null, personId: person.id, name, relation, message, photos: [], voice: null, bytes: 0,
    };
    for (const [a, b, e] of photos[name] || []) {
      const blob = await samplePhoto(a, b, e);
      const id = await addBlob(blob);
      m.photos.push({ full: id, thumb: id, w: 800, h: 600 });
      m.bytes += blob.size;
    }
    await put('messages', m);
  }
  return made;
}
