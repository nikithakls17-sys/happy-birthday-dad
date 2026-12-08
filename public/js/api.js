// Talks to our own server (server/index.js). Everything is same-origin, so no keys are needed.

async function getJson(url, { timeout = 30000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`${url} → ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Media paths from the server are already URLs (/media/123). */
export const publicUrl = (path) => path || '';

/** True once the server and its database answer. */
export async function ping(timeout = 15000) {
  try {
    await getJson('/api/health', { timeout });
    return true;
  } catch {
    return false;
  }
}

/** Newest first. Returns { rows, total }. */
export function fetchMessages(offset, limit) {
  return getJson(`/api/messages?offset=${offset}&limit=${limit}`);
}

/** All photos, newest first. Returns { items, nextCursor }. */
export function fetchPhotos(cursor, limit) {
  return getJson(`/api/photos?offset=${cursor}&limit=${limit}`);
}

export async function fetchMessage(id) {
  try {
    return await getJson(`/api/messages/${encodeURIComponent(id)}`);
  } catch {
    return null;
  }
}

/** Send the whole message (text + photos + voice) in one go, reporting upload progress 0–100. */
export function createMessage(formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/messages');
    xhr.responseType = 'json';
    xhr.timeout = 10 * 60 * 1000; // slow village internet + many photos
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response) resolve(xhr.response);
      else reject(new Error(`Upload failed: ${xhr.status} ${JSON.stringify(xhr.response)}`));
    };
    xhr.onerror = () => reject(new Error('Network error'));
    xhr.ontimeout = () => reject(new Error('Upload timed out'));
    xhr.send(formData);
  });
}
