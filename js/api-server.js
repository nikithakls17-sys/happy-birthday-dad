// Talks to our own server (server/index.js). Everything is same-origin, so no keys are needed
// except the host's own secret key on the manage page.

/**
 * Who is looking at a wall: the host's manage key, the signed-in person's secret (name + PIN), and
 * the secrets of messages sent from this phone before sign-in existed.
 */
let auth = { key: '', person: '', own: [] };
export function setAuth(next) { auth = { ...auth, ...next }; }
function authHeaders() {
  const h = {};
  if (auth.key) h['X-Wall-Key'] = auth.key;
  if (auth.person) h['X-Person'] = auth.person;
  if (auth.own?.length) h['X-Own'] = auth.own.join(',');
  return h;
}

async function getJson(url, { timeout = 30000, headers } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store', headers: { ...authHeaders(), ...headers } });
    if (!res.ok) throw Object.assign(new Error(`${url} → ${res.status}`), { status: res.status });
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Media paths from the server are already URLs (/media/123). */
export const publicUrl = (path) => path || '';
const w = (slug) => `/api/walls/${encodeURIComponent(slug)}`;

/** True once the server and its database answer. */
export async function ping(timeout = 15000) {
  try {
    await getJson('/api/health', { timeout });
    return true;
  } catch {
    return false;
  }
}

export const fetchWall = (slug) => getJson(w(slug));

/** Newest first. Returns { rows, total }. */
export const fetchMessages = (slug, offset, limit) => getJson(`${w(slug)}/messages?offset=${offset}&limit=${limit}`);

/** All photos, newest first. Returns { items, nextCursor }. */
export const fetchPhotos = (slug, cursor, limit) => getJson(`${w(slug)}/photos?offset=${cursor}&limit=${limit}`);

export async function fetchMessage(id) {
  try {
    return await getJson(`/api/messages/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

/** Send a form (multipart) with upload progress 0–100. */
export function send(method, url, formData, { onProgress, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.responseType = 'json';
    xhr.timeout = 10 * 60 * 1000; // slow village internet + many photos
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response) resolve(xhr.response);
      else reject(Object.assign(new Error(xhr.response?.error || `Failed: ${xhr.status}`), { status: xhr.status }));
    };
    xhr.onerror = () => reject(new Error('Network error'));
    xhr.ontimeout = () => reject(new Error('Upload timed out'));
    xhr.send(formData);
  });
}

/** Send the whole message (text + photos + voice) in one go. */
export const createMessage = (slug, formData, onProgress) => send('POST', `${w(slug)}/messages`, formData, { onProgress, headers: authHeaders() });

async function postJson(url, body, method = 'POST', headers = {}) {
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || `Failed: ${r.status}`), { status: r.status, code: data.error });
  return data;
}
/** Optional feedback after posting: { slug, ease, again, note, lang }. */
export const sendFeedback = (body) => postJson('/api/feedback', body);
/** New user: { name, pin, invite? } → { token, name, admin }. */
export const register = (slug, body) => postJson(`${w(slug)}/people`, body);
/** Existing user: { name, pin, invite? } → { token, name, admin }. */
export const login = (slug, body) => postJson(`${w(slug)}/login`, body);

/* ---------- host (secret key) and admins (signed in) ---------- */
const keyed = (key) => ({ ...authHeaders(), ...(key ? { 'X-Wall-Key': key } : {}) });
export const setAdmin = (slug, key, id, admin) => postJson(`${w(slug)}/people/${encodeURIComponent(id)}`, { admin }, 'PUT', keyed(key));
export const resetPin = (slug, key, id) => postJson(`${w(slug)}/people/${encodeURIComponent(id)}/reset-pin`, {}, 'POST', keyed(key));
export const manageData = (slug, key) => getJson(`${w(slug)}/manage`, { headers: keyed(key) });
export async function deleteMessage(slug, key, id) {
  const r = await fetch(`${w(slug)}/messages/${encodeURIComponent(id)}`, { method: 'DELETE', headers: keyed(key) });
  if (!r.ok) throw new Error(`Delete failed: ${r.status}`);
}
export async function deleteWall(slug, key) {
  const r = await fetch(w(slug), { method: 'DELETE', headers: keyed(key) });
  if (!r.ok) throw new Error(`Delete failed: ${r.status}`);
}
export const createWall = (fd, onProgress) => send('POST', '/api/walls', fd, { onProgress });
export const updateWall = (slug, key, fd, onProgress) => send('PUT', w(slug), fd, { onProgress, headers: keyed(key) });
export const exportUrl = (slug, key) => `${w(slug)}/export.zip?${key ? `k=${encodeURIComponent(key)}` : `p=${encodeURIComponent(auth.person)}`}`;
