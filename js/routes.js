// Where each page lives. The real site uses short paths (/w/<slug>); the demo version
// (a folder of plain files, e.g. on GitHub Pages) uses wall.html?w=<slug> and so on.
export const DEMO = document.documentElement.dataset.demo === '1';

const enc = encodeURIComponent;
const abs = (rel) => new URL(rel, location.href).href;

export const home = () => (DEMO ? abs('index.html') : '/');
export const wallUrl = (slug) => (DEMO ? abs(`wall.html?w=${enc(slug)}`) : `${location.origin}/w/${slug}`);
export const manageUrl = (slug, key) => (DEMO
  ? abs(`manage.html?w=${enc(slug)}#k=${enc(key)}`)
  : `${location.origin}/w/${slug}/manage#k=${enc(key)}`);
/** The admin invite link: whoever opens it sets a name + PIN and becomes an admin of the wall. */
export const adminUrl = (slug, adminKey) => `${wallUrl(slug)}#a=${enc(adminKey)}`;
/** The manage page for a signed-in admin (no secret key in the address). */
export const adminManageUrl = (slug) => (DEMO ? abs(`manage.html?w=${enc(slug)}`) : `${location.origin}/w/${slug}/manage`);
export const createUrl = (query = '') => (DEMO ? abs(`create.html${query}`) : `/create${query}`);
export const editUrl = (slug, key) => (DEMO
  ? abs(`create.html?edit=${enc(slug)}#k=${enc(key)}`)
  : `/create?edit=${enc(slug)}#k=${enc(key)}`);

/** The wall's address on a wall or manage page. */
export function pageSlug() {
  if (DEMO) return new URLSearchParams(location.search).get('w') || '';
  return decodeURIComponent(location.pathname.split('/')[2] || '');
}

// A small note at the top of every demo page, so nobody thinks it is the real thing.
if (DEMO && !document.documentElement.classList.contains('is-preview') && window.top === window) {
  const show = () => {
    if (document.querySelector('.demo-note')) return;
    const note = document.createElement('div');
    note.className = 'demo-note';
    note.textContent = 'Demo version · everything you make is saved only on this phone';
    document.body.prepend(note);
  };
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
}
