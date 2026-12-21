// Small helpers shared by the home, create and manage pages.

const STORE = 'myWalls';

/** Walls made on this phone, newest first: [{ slug, key, title, event, at }]. */
export function myWalls() {
  try { return JSON.parse(localStorage.getItem(STORE) || '[]'); } catch { return []; }
}

export function rememberWall(w) {
  const list = myWalls().filter((x) => x.slug !== w.slug);
  list.unshift({ ...w, at: Date.now() });
  localStorage.setItem(STORE, JSON.stringify(list.slice(0, 50)));
}

export function forgetWall(slug) {
  localStorage.setItem(STORE, JSON.stringify(myWalls().filter((x) => x.slug !== slug)));
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

export function toast(text) {
  const n = document.createElement('div');
  n.className = 'toast';
  n.setAttribute('role', 'status');
  n.textContent = text;
  document.body.append(n);
  setTimeout(() => n.remove(), 2200);
}
