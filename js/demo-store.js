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

async function hostWall(slug, key) {
  const w = await wallOr404(slug);
  if (!key || key !== w.key) throw fail(403, 'Wrong key.');
  return w;
}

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

/* ---------- private walls (same rules as the server) ---------- */

let auth = { key: '', family: '', own: [] };
export function setAuth(next) { auth = { ...auth, ...next }; }
const isPrivate = (w) => w.settings?.privacy === 'private';
function accessOf(w) {
  if (auth.key && auth.key === w.key) return 'host';
  if (auth.family && auth.family === w.familyKey) return 'family';
  return 'guest';
}
const lockedMessage = (m) => ({ id: m.id, created_at: m.created_at, name: m.name, relation: m.relation, message: null, photos: [], voice_path: null, locked: true });
async function shapeFor(w, m) {
  if (!isPrivate(w) || accessOf(w) !== 'guest') return shapeMessage(m);
  if (m.ownerToken && auth.own?.includes(m.ownerToken)) return { ...(await shapeMessage(m)), mine: true };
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
  return { rows, total: all.length, access: accessOf(w) };
}

export async function fetchPhotos(slug, cursor, limit) {
  const w = await wallOr404(slug);
  if (isPrivate(w) && accessOf(w) === 'guest') return { items: [], nextCursor: null };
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
  onProgress?.(50);
  const w = await wallOr404(slug);
  const token = randomText(22, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
  const m = {
    id: crypto.randomUUID(), slug, created_at: new Date().toISOString(), ownerToken: token,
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
  return { ...(await shapeMessage(m)), token, ...(isPrivate(w) ? { mine: true } : {}) };
}

/* ---------- host only ---------- */

export async function createWall(fd, onProgress) {
  if (fd.get('website')) throw fail(400, 'rejected');
  let raw = {};
  try { raw = JSON.parse(fd.get('settings') || '{}'); } catch { throw fail(400, 'Settings could not be read.'); }
  const settings = normalizeSettings(raw);
  const slug = `${slugBase(settings)}-${randomText(5, 'abcdefghjkmnpqrstuvwxyz23456789')}`;
  const key = randomText(24, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
  const cover = fd.get('cover');
  const familyKey = randomText(24, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
  const w = { slug, key, familyKey, settings, created_at: new Date().toISOString(), coverId: cover && cover.size ? await addBlob(cover) : null };
  await put('walls', w);
  onProgress?.(100);
  return { ...(await publicWall(w)), key, familyKey };
}

export async function updateWall(slug, key, fd, onProgress) {
  const w = await hostWall(slug, key);
  let raw = {};
  try { raw = JSON.parse(fd.get('settings') || '{}'); } catch { throw fail(400, 'Settings could not be read.'); }
  w.settings = normalizeSettings(raw);
  const cover = fd.get('cover');
  if (cover && cover.size) w.coverId = await addBlob(cover);
  else if (fd.get('removeCover') === '1') w.coverId = null;
  await put('walls', w);
  onProgress?.(100);
  return publicWall(w);
}

export async function manageData(slug, key) {
  const w = await hostWall(slug, key);
  const list = await messagesOf(slug);
  const messages = [];
  for (const m of list) messages.push(await shapeMessage(m));
  return {
    wall: await publicWall(w),
    familyKey: w.familyKey,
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

export async function deleteWall(slug, key) {
  const w = await hostWall(slug, key);
  for (const m of await messagesOf(slug)) await dropMessage(m);
  if (w.coverId != null) await del('blobs', w.coverId);
  await del('walls', slug);
}

/** The ZIP download needs the real server. */
export const exportUrl = () => null;
