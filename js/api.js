// Tiny Supabase client using plain fetch (no library = faster first load on phones).
import config from '../config.js';

const BASE = (config.SUPABASE_URL || '').trim().replace(/\/+$/, '');
const KEY = (config.SUPABASE_ANON_KEY || '').trim();
const BUCKET = config.BUCKET || 'tribute';

export const isConfigured = Boolean(BASE && KEY);

function headers(extra = {}) {
  const h = { apikey: KEY, ...extra };
  // Legacy anon keys are JWTs and also go in Authorization; new publishable keys must not.
  if (KEY.startsWith('eyJ')) h.Authorization = `Bearer ${KEY}`;
  return h;
}

async function check(res) {
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Supabase ${res.status}: ${body}`);
  }
  return res;
}

const encodePath = (path) => path.split('/').map(encodeURIComponent).join('/');

/* ---------- preview mode (no Supabase yet): in-memory store ---------- */
const memFiles = new Map();
const memRows = [
  {
    id: 'sample-1',
    created_at: new Date(Date.now() - 3600e3).toISOString(),
    name: 'Lakshmi',
    relation: 'చెల్లెలు',
    message: 'అన్నయ్యా, పుట్టినరోజు శుభాకాంక్షలు! చిన్నప్పుడు నువ్వు నన్ను సైకిల్ మీద బడికి తీసుకెళ్ళిన రోజులు ఇప్పటికీ గుర్తున్నాయి. నిండు నూరేళ్ళు ఆనందంగా ఉండు. 🪷',
    photos: [],
    voice_path: null,
  },
  {
    id: 'sample-2',
    created_at: new Date(Date.now() - 7200e3).toISOString(),
    name: 'Ravi',
    relation: 'Friend since college',
    message: 'Happy 50th, Kishore! Thirty years of friendship and you still have the best laugh in every room. Here’s to many more chai evenings together.',
    photos: [],
    voice_path: null,
  },
];

/* ---------- public API ---------- */

export function publicUrl(path) {
  if (!path) return '';
  if (!isConfigured) return memFiles.get(path) || '';
  return `${BASE}/storage/v1/object/public/${BUCKET}/${encodePath(path)}`;
}

/** Newest first. Returns { rows, total }. */
export async function fetchMessages(offset, limit) {
  if (!isConfigured) {
    return { rows: memRows.slice(offset, offset + limit), total: memRows.length };
  }
  const url = `${BASE}/rest/v1/messages?select=*&order=created_at.desc,id.desc&offset=${offset}&limit=${limit}`;
  const res = await check(await fetch(url, { headers: headers({ Prefer: 'count=exact' }) }));
  const range = res.headers.get('content-range') || ''; // e.g. "0-11/57"
  const total = Number(range.split('/')[1]);
  return { rows: await res.json(), total: Number.isFinite(total) ? total : null };
}

export async function uploadFile(path, blob, contentType) {
  if (!isConfigured) {
    memFiles.set(path, URL.createObjectURL(blob));
    await new Promise((r) => setTimeout(r, 150));
    return;
  }
  await check(await fetch(`${BASE}/storage/v1/object/${BUCKET}/${encodePath(path)}`, {
    method: 'POST',
    headers: headers({ 'Content-Type': contentType, 'x-upsert': 'false', 'cache-control': '31536000' }),
    body: blob,
  }));
}

/** Insert a message row and return it as saved. */
export async function createMessage(row) {
  if (!isConfigured) {
    const saved = { ...row, created_at: new Date().toISOString() };
    memRows.unshift(saved);
    return saved;
  }
  const res = await check(await fetch(`${BASE}/rest/v1/messages`, {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(row),
  }));
  const [saved] = await res.json();
  return saved;
}

/** All photos, newest first. Returns { items: [{thumb, full, w, h, message_id, name, index}], nextCursor }. */
export async function fetchPhotos(cursor, limit) {
  const flatten = (rows) => rows.flatMap((m) => (m.photos || []).map((p, index) => ({
    ...p, message_id: m.id, name: m.name, index,
  })));
  if (!isConfigured) {
    const all = flatten(memRows);
    const items = all.slice(cursor, cursor + limit);
    return { items, nextCursor: cursor + limit < all.length ? cursor + limit : null };
  }
  // Supabase: page through messages that have photos (cursor = message offset).
  const per = Math.max(3, Math.ceil(limit / 2));
  const url = `${BASE}/rest/v1/messages?select=id,name,photos&photos=neq.%5B%5D&order=created_at.desc,id.desc&offset=${cursor}&limit=${per}`;
  const rows = await (await check(await fetch(url, { headers: headers() }))).json();
  return { items: flatten(rows), nextCursor: rows.length < per ? null : cursor + rows.length };
}

export async function fetchMessage(id) {
  if (!isConfigured) return memRows.find((m) => m.id === id) || null;
  const url = `${BASE}/rest/v1/messages?select=*&id=eq.${encodeURIComponent(id)}`;
  const [row] = await (await check(await fetch(url, { headers: headers() }))).json();
  return row || null;
}
