// One set of simple line icons for the whole site, in place of emoji (which look different on every phone).
// In HTML: <i class="ic" data-icon="camera" aria-hidden="true"></i>; hydrateIcons() turns them into SVG.
// In JS: iconEl('camera').

const P = {
  sparkle: 'M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z M18.5 3v3.5 M16.75 4.75h3.5 M5.5 17v3 M4 18.5h3',
  cake: 'M4 21h16 M5 21v-6.5A2.5 2.5 0 0 1 7.5 12h9a2.5 2.5 0 0 1 2.5 2.5V21 M5 16.5c1.4 1 2.9 1 4.3 0s2.9-1 4.3 0 2.9 1 4.4 0 M12 12V8.5 M12 6.5c.9-.9.9-2 0-3-.9 1-.9 2.1 0 3z',
  rings: 'M9 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M15 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M10.5 6.5 12 4l1.5 2.5L12 8z',
  ring: 'M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M9.5 6 12 3l2.5 3L12 9z',
  flower: 'M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M12 9.5c-1.6-2.6-1.6-4.8 0-6.5 1.6 1.7 1.6 3.9 0 6.5z M14.4 11.2c2.6-1.6 4.8-1.6 6.5 0-1.7 1.6-3.9 1.6-6.5 0z M12 14.5c1.6 2.6 1.6 4.8 0 6.5-1.6-1.7-1.6-3.9 0-6.5z M9.6 12.8C7 14.4 4.8 14.4 3.1 12.8c1.7-1.6 3.9-1.6 6.5 0z',
  gift: 'M4 11h16v10H4z M3 7h18v4H3z M12 7v14 M12 7c-1.5-3-5-3.5-5-1.5S10 7 12 7z M12 7c1.5-3 5-3.5 5-1.5S14 7 12 7z',
  baby: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M9.5 15a3.2 3.2 0 0 0 5 0 M9 11h.01 M15 11h.01 M12 5c-.9-1-.6-2.2.6-2.6',
  home: 'M4 11 12 4l8 7 M6 9.5V20h12V9.5 M10 20v-5h4v5',
  cap: 'M2 9.5 12 5l10 4.5L12 14z M6 11.5V16c3.5 2.3 8.5 2.3 12 0v-4.5 M22 9.5v5',
  sunrise: 'M3 18h18 M7 18a5 5 0 0 1 10 0 M12 4v4 M9.5 6.5 12 4l2.5 2.5 M4.9 11.4 6.3 12.8 M19.1 11.4l-1.4 1.4 M6 21h12',
  send: 'M21 3 3 10.5l7.2 2.8L13 21z M10.2 13.3 21 3',
  diya: 'M3 13.5c2 3.8 5 5.5 9 5.5s7-1.7 9-5.5z M12 11.5c1.6-1.4 1.6-3.6 0-6-1.6 2.4-1.6 4.6 0 6z',
  candle: 'M10 21V11h4v10 M12 11V9 M12 7c1-.9 1-2.1 0-3.2-1 1.1-1 2.3 0 3.2z M7 21h10',
  pen: 'M4 20h4.5L19 9.5 14.5 5 4 15.5z M13 6.5l4.5 4.5',
  chat: 'M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.3A8 8 0 1 1 20 11.5z',
  whatsapp: 'M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.3A8 8 0 1 1 20 11.5z M9 8.5c-.4 1.9.9 4 2.6 5.3 1.4 1 2.6 1.3 3.4.7l.6-1.1-1.7-.9-.8.8c-.9-.4-1.8-1.3-2.2-2.2l.8-.8-.9-1.7z',
  sun: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z M12 2v2 M12 20v2 M4.2 4.2l1.4 1.4 M18.4 18.4l1.4 1.4 M2 12h2 M20 12h2 M4.2 19.8l1.4-1.4 M18.4 5.6l1.4-1.4',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4.5 21a7.5 7.5 0 0 1 15 0',
  users: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20a6.5 6.5 0 0 1 13 0 M16 4.8a3.5 3.5 0 0 1 0 6.4 M18 14.2a6.5 6.5 0 0 1 3.5 5.8',
  family: 'M7 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M17 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M3 20v-5a4 4 0 0 1 7-2.6 M21 20v-5a4 4 0 0 0-7-2.6 M9 20v-1.5a3 3 0 0 1 6 0V20',
  crown: 'M3 18.5h18 M4 18.5 3 7.5l5 3.8 4-6.8 4 6.8 5-3.8-1 11',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.6 7.6 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1A7.6 7.6 0 0 0 9.6 19l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.4z',
  lock: 'M5.5 11h13v10h-13z M8 11V8a4 4 0 0 1 8 0v3 M12 15v2',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c2.8 3 2.8 15 0 18 M12 3c-2.8 3-2.8 15 0 18',
  camera: 'M3 8.5h4l1.8-3h6.4l1.8 3h4V20H3z M12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  mic: 'M9 6a3 3 0 0 1 6 0v5.5a3 3 0 0 1-6 0z M5.5 11.5a6.5 6.5 0 0 0 13 0 M12 18v3',
  trash: 'M4 7h16 M10 11v6 M14 11v6 M6 7l1 13h10l1-13 M9 7V4h6v3',
  key: 'M8 20a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z M11.2 12.3 20 3.5 M16.5 7l2.5 2.5 M14.5 9l1.8 1.8',
  copy: 'M8 8h12v12H8z M16 8V4H4v12h4',
  x: 'M6 6l12 12 M18 6 6 18',
  eye: 'M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  palette: 'M12 3a9 9 0 0 0 0 18c1.4 0 2-.9 2-1.9 0-1.4-1.2-1.9-.4-3 .8-1 2.2-.6 3.4-.6A4 4 0 0 0 21 11.5C21 6.8 17 3 12 3z M7.5 11h.01 M10 7h.01 M14.5 7h.01',
  redo: 'M4 12a8 8 0 0 1 13.7-5.6L20 8.5 M20 4v4.5h-4.5 M20 12a8 8 0 0 1-13.7 5.6L4 15.5 M4 20v-4.5h4.5',
  mail: 'M3 6h18v12H3z M3.5 6.5 12 13l8.5-6.5',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z',
  download: 'M12 4v11 M7 10.5l5 5 5-5 M4 20h16',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  phone: 'M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5z M11 18.5h2',
  monitor: 'M3.5 4.5h17v11h-17z M9 20h6 M12 15.5V20',
  undo: 'M9 14 4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  'redo-arrow': 'M15 14l5-5-5-5 M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  flip: 'M12 3v18 M9 6 3 18h6z M15 6l6 12h-6z',
  expand: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z M10 20.5a2 2 0 0 0 4 0',
  'bell-off': 'M6 16V11a6 6 0 0 1 9.5-4.9 M18 11v5l1.5 2H8 M10 20.5a2 2 0 0 0 4 0 M4 4l16 16',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  chevron: 'M9 6l6 6-6 6',
  plus: 'M12 5v14 M5 12h14',
  back: 'M15 5l-7 7 7 7',
  hand: 'M12 3v9 M15 4.5V12 M9 5v8 M18 7.5v7a6.5 6.5 0 0 1-12.4 2.7L3.8 14a1.6 1.6 0 0 1 2.7-1.6L9 15',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  image: 'M3.5 4.5h17v15h-17z M3.5 16l5-5 4 4 2.5-2.5 5.5 5.5 M15.5 9.5h.01',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z',
  lotus: 'M12 19c-3.5 0-7-2-8.5-5.5 3 0 5.5 1 8.5 5.5z M12 19c3.5 0 7-2 8.5-5.5-3 0-5.5 1-8.5 5.5z M12 19c-2.5-2.5-3.5-5.5-3-9 1.4.8 2.4 2 3 3.4.6-1.4 1.6-2.6 3-3.4.5 3.5-.5 6.5-3 9z M12 13.4C11 10.6 11 7.5 12 5c1 2.5 1 5.6 0 8.4z',
  flask: 'M9.5 3h5 M10 3v6L4.5 19a1.4 1.4 0 0 0 1.2 2h12.6a1.4 1.4 0 0 0 1.2-2L14 9V3 M7.2 15h9.6',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v6 M12 7.5h.01',
};

const NS = 'http://www.w3.org/2000/svg';

function injectSprite() {
  if (document.getElementById('ui-icons')) return;
  const defs = Object.entries(P).map(([id, d]) => `<symbol id="i-${id}" viewBox="0 0 24 24"><path d="${d}"/></symbol>`).join('');
  const box = document.createElement('div');
  box.innerHTML = `<svg id="ui-icons" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${defs}</svg>`;
  document.body.prepend(box.firstChild);
}

/** An icon as an <svg> element. */
export function iconEl(name, cls = '') {
  injectSprite();
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', `ic${cls ? ` ${cls}` : ''}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('viewBox', '0 0 24 24');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', `#i-${P[name] ? name : 'sparkle'}`);
  svg.append(use);
  return svg;
}

/** Turn every <i data-icon="…"> under root into its icon. */
export function hydrateIcons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach((i) => i.replaceWith(iconEl(i.dataset.icon, i.className.replace(/\bic\b/, '').trim())));
}

export const ICON_NAMES = Object.keys(P);
