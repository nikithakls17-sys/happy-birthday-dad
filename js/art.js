// Every illustration on the site, as reusable SVG <symbol>s.
// Colours come from CSS variables so each design (and light / dark mode) can recolour them:
//   --l-outer / --l-mid / --l-center / --l-stroke : one guest's flower, diya or candle
//   --gold, --d1, --d2, --d3                       : the design's own decoration colours
// injectArt() adds them to the page once; use them with <svg><use href="#name"/></svg>.

import { hydrateIcons } from './icons.js';

import { DESI_SYMBOLS, DESI_VIEWBOX } from './art-desi.js';

const V = (name, fallback) => `var(--${name}, ${fallback})`;
const OUT = V('l-outer', '#f8bbd0');
const MID = V('l-mid', '#f48fb1');
const CEN = V('l-center', '#ec407a');
const STK = V('l-stroke', '#c2185b');
const GOLD = V('gold', '#d4a017');
const D1 = V('d1', '#8e1537');
const D2 = V('d2', '#1f5e2c');
const D3 = V('d3', '#ff9800');

/** n copies of a shape turned evenly around (cx, cy). */
function around(n, cx, cy, shape, offset = 0) {
  let s = '';
  for (let i = 0; i < n; i += 1) s += `<g transform="rotate(${offset + (360 / n) * i} ${cx} ${cy})">${shape}</g>`;
  return s;
}
/** Little circles on a ring, for beads, dots and marigold petals. */
function beads(n, cx, cy, r, size, fill, extra = '') {
  let s = '';
  for (let i = 0; i < n; i += 1) {
    const a = (Math.PI * 2 * i) / n;
    s += `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="${size}" style="fill:${fill}" ${extra}/>`;
  }
  return s;
}

const LEAVES = `<path d="M60 74C46 80 28 78 18 68c14-6 30-5 42 6z" fill="#5c9b47"/><path d="M60 74c14 6 32 4 42-6-14-6-30-5-42 6z" fill="#4e8a3a"/>`;
const GLOW = `<ellipse cx="60" cy="24" rx="20" ry="24" fill="#ffd54f" opacity=".28"/>`;
const FLAME = (y = 6) => `<path d="M60 ${y}c8 11 12 19 12 26a12 12 0 0 1-24 0c0-7 4-15 12-26z" fill="#ff9f00"/>
  <path d="M60 ${y + 14}c4 6 6 10 6 14a6 6 0 0 1-12 0c0-4 2-8 6-14z" fill="#fff4c2"/>`;

const SYMBOLS = {
  /* ---------- guests' tokens (viewBox 0 0 120 84) ---------- */
  lotus: `<ellipse cx="60" cy="76" rx="44" ry="7" fill="#9ccc8a"/>
    <g style="stroke:${STK}" stroke-width="1.6">
      <path d="M60 72C34 74 13 60 6 42c21-3 44 10 54 30z" style="fill:${OUT}"/>
      <path d="M60 72c26 2 47-12 54-30-21-3-44 10-54 30z" style="fill:${OUT}"/>
      <path d="M60 70C39 63 28 42 32 20c15 8 26 27 28 50z" style="fill:${MID}"/>
      <path d="M60 70c21-7 32-28 28-50-15 8-26 27-28 50z" style="fill:${MID}"/>
      <path d="M60 4c13 17 13 45 0 66C47 49 47 21 60 4z" style="fill:${CEN}"/>
    </g>
    <path d="M60 18v44" style="stroke:${OUT}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`,

  diya: `${GLOW}${FLAME(4)}
    <path d="M60 38v6" stroke="#5d4037" stroke-width="2"/>
    <path d="M12 46h96c-3 18-22 30-48 30S15 64 12 46z" style="fill:${MID};stroke:${STK}" stroke-width="2"/>
    <ellipse cx="60" cy="46" rx="48" ry="7" style="fill:${OUT};stroke:${STK}" stroke-width="2"/>
    <ellipse cx="60" cy="46" rx="34" ry="4" fill="#6d3d14" opacity=".55"/>
    ${[24, 36, 48, 60, 72, 84, 96].map((x, i) => `<circle cx="${x}" cy="${58 + (i % 2) * 4}" r="2.6" style="fill:${CEN}"/>`).join('')}
    <path d="M30 66q30 10 60 0" fill="none" style="stroke:${CEN}" stroke-width="2"/>`,

  // A rose bud from the side: dark inner cup with a swirl, two curled front petals, pointed leaves.
  rose: `<path d="M58 70C46 62 28 62 16 72c12 8 30 9 42-2z" fill="#4e8a3a"/><path d="M58 70C44 69 30 70 18 72" stroke="#2f5e22" stroke-width="1.2" fill="none"/>
    <path d="M62 70c12-8 30-8 42 2-12 8-30 9-42-2z" fill="#5c9b47"/><path d="M62 70c14-1 28 0 40 2" stroke="#2f5e22" stroke-width="1.2" fill="none"/>
    <path d="M60 67 44 72l9-11zM60 67l16 5-9-11z" fill="#3f7a30"/>
    <g style="stroke:${STK}" stroke-width="1.5" stroke-linejoin="round">
      <path d="M28 18c7 1 12 5 14 10 6-12 30-12 36 0 2-5 7-9 14-10 2 26-11 47-32 47S26 44 28 18z" style="fill:${CEN}"/>
      <path d="M42 28c3-11 33-11 36 0-5 7-31 7-36 0z" style="fill:${MID}"/>
      <path d="M51 27c1-6 17-7 18-1 1 5-9 6-9 2" fill="none" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M28 18c0 22 12 36 34 38-6 9-15 11-22 7-11-6-15-25-12-45z" style="fill:${MID}"/>
      <path d="M92 18c0 22-12 36-34 38 6 9 15 11 22 7 11-6 15-25 12-45z" style="fill:${MID}"/>
      <path d="M46 40c6 6 22 6 28 0" fill="none" stroke-width="1.3" opacity=".7"/>
    </g>
    <path d="M33 26c1 12 6 21 14 27M87 26c-1 12-6 21-14 27" fill="none" style="stroke:${OUT}" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>`,

  candle: `${GLOW}${FLAME(2)}
    <path d="M60 34v5" stroke="#3e2723" stroke-width="2"/>
    <rect x="45" y="38" width="30" height="34" rx="4" style="fill:${OUT};stroke:${STK}" stroke-width="1.8"/>
    <path d="M45 44c4 0 4 8 8 8s3-6 7-6 3 10 7 10 4-12 8-12v-4H45z" style="fill:${MID}"/>
    <rect x="45" y="58" width="30" height="5" style="fill:${CEN}"/>
    <path d="M26 72h68l-7 9H33z" style="fill:${GOLD}" stroke="#7a5c00" stroke-width="1.4"/>
    <ellipse cx="60" cy="72" rx="34" ry="4" style="fill:${GOLD}" stroke="#7a5c00" stroke-width="1.4"/>`,

  marigold: `${LEAVES}
    ${beads(16, 60, 40, 26, 9, OUT, `style="stroke:${STK}" stroke-width="1"`).replace(/style="fill:([^"]+)" style="stroke:([^"]+)"/g, 'style="fill:$1;stroke:$2"')}
    ${beads(12, 60, 40, 17, 8.5, MID, '')}
    ${beads(8, 60, 40, 9, 7, CEN, '')}
    <circle cx="60" cy="40" r="6" style="fill:${STK}"/>`,

  jasmine: `${LEAVES}
    ${around(5, 60, 40, `<path d="M60 40c-9-6-11-22 0-32 11 10 9 26 0 32z" style="fill:${OUT};stroke:${STK}" stroke-width="1.4"/>`)}
    ${around(5, 60, 40, `<path d="M60 40c-4-4-5-12 0-17 5 5 4 13 0 17z" style="fill:${MID}"/>`, 36)}
    <circle cx="60" cy="40" r="5" style="fill:${CEN}"/>`,

  lily: `${LEAVES}
    ${around(6, 60, 42, `<path d="M60 42c-10-10-10-26 0-38 10 12 10 28 0 38z" style="fill:${OUT};stroke:${STK}" stroke-width="1.4"/><path d="M60 38V12" style="stroke:${CEN}" stroke-width="2" stroke-dasharray="2 3"/>`)}
    ${around(6, 60, 42, '<path d="M60 42l-2-18" stroke="#6d4c41" stroke-width="1.4"/><ellipse cx="57.5" cy="23" rx="2" ry="3.5" fill="#bf5b04"/>', 30)}
    <circle cx="60" cy="42" r="4.5" style="fill:${MID}"/>`,

  hibiscus: `${LEAVES}
    ${around(5, 60, 42, `<path d="M60 42C44 36 40 14 52 8c6-3 10 2 8 0 2 2 2-3 8 0 12 6 8 28-8 34z" style="fill:${OUT};stroke:${STK}" stroke-width="1.5"/>`)}
    <circle cx="60" cy="42" r="10" style="fill:${CEN}" opacity=".85"/>
    <path d="M60 42 L84 18" style="stroke:${CEN}" stroke-width="3" stroke-linecap="round"/>
    ${beads(5, 84, 18, 4, 2.2, '#ffd54f')}`,

  /* ---------- Lotus scroll ---------- */
  'banana-leaf': `<path d="M45 318C43 236 12 190 9 112 6 58 26 18 45 2c19 16 39 56 36 110-3 78-34 124-36 206z" fill="#7cb85f"/>
    <path d="M45 318C43 236 12 190 9 112 6 58 26 18 45 2" fill="#6aa84f"/>
    <g stroke="#a5d68a" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85">
      <path d="M45 60 20 40M45 90 14 66M45 120 12 98M45 150 14 130M45 180 18 162M45 210 24 196M45 240 32 230"/>
      <path d="M45 60 70 40M45 90 76 66M45 120 78 98M45 150 76 130M45 180 72 162M45 210 66 196M45 240 58 230"/>
    </g>
    <path d="M45 318V6" stroke="#4e8a3a" stroke-width="3.5" stroke-linecap="round"/>`,

  cow: `<path d="M204 70c16 10 14 36 10 52" stroke="#8d6e63" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M214 118c7 6 6 14 0 18-6-4-7-12 0-18z" fill="#6d4c41"/>
    <g fill="#fbf6ee" stroke="#6d4c41" stroke-width="3">
      <rect x="82" y="106" width="15" height="48" rx="7"/><rect x="104" y="108" width="15" height="46" rx="7"/>
      <rect x="166" y="106" width="15" height="48" rx="7"/><rect x="188" y="104" width="15" height="50" rx="7"/>
    </g>
    <g fill="#6d4c41"><rect x="81" y="148" width="17" height="8" rx="3"/><rect x="103" y="148" width="17" height="8" rx="3"/><rect x="165" y="148" width="17" height="8" rx="3"/><rect x="187" y="148" width="17" height="8" rx="3"/></g>
    <path d="M74 76c0-30 24-36 46-36h64c26 0 34 18 34 36 0 30-18 40-40 40h-66c-24 0-38-10-38-40z" fill="#fbf6ee" stroke="#6d4c41" stroke-width="3"/>
    <path d="M88 48c6-16 26-18 34-6" fill="#fbf6ee" stroke="#6d4c41" stroke-width="3"/>
    <ellipse cx="190" cy="66" rx="14" ry="10" fill="#d7b48a"/><ellipse cx="200" cy="96" rx="9" ry="7" fill="#d7b48a"/>
    <path d="M124 41h52c4 22 2 44-6 62h-40c-8-18-10-40-6-62z" fill="#e91e63"/>
    <path d="M130 46h40c2 18 0 36-5 50h-30c-5-14-7-32-5-50z" fill="#f8bbd0"/>
    <path d="M124 103h52" stroke="#ffb300" stroke-width="5"/>
    <g fill="#ffb300"><circle cx="128" cy="110" r="3.5"/><circle cx="140" cy="110" r="3.5"/><circle cx="152" cy="110" r="3.5"/><circle cx="164" cy="110" r="3.5"/><circle cx="176" cy="110" r="3.5"/></g>
    <circle cx="150" cy="72" r="9" fill="#ffb300"/><circle cx="150" cy="72" r="4" fill="#e65100"/>
    <path d="M82 58c-14-6-34-2-42 10L30 96c-4 14 4 22 16 22h14c12 0 18-8 20-18l10-24z" fill="#fbf6ee" stroke="#6d4c41" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 98c-2 10 4 20 16 20h12c10 0 16-6 18-14-12 4-32 2-46-6z" fill="#f3c7b4" stroke="#6d4c41" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="44" cy="106" r="2.6" fill="#6d4c41"/><circle cx="60" cy="108" r="2.6" fill="#6d4c41"/>
    <path d="M72 62c10-8 20-6 24 0-8 6-16 6-24 0z" fill="#fbf6ee" stroke="#6d4c41" stroke-width="3" stroke-linejoin="round"/>
    <path d="M66 74c-1.5 4-6 5-8 2" stroke="#3e2723" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M62 64c0-2 2-4 4-3" stroke="#3e2723" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M52 58c-6-12-4-24 4-32 0 10 4 20 8 28z" fill="#ff7043" stroke="#6d4c41" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M54 44l8 2M53 36l6 2" stroke="#ffeb3b" stroke-width="3"/>
    <path d="M70 56c-2-12 2-24 10-30-1 10 0 20 2 28z" fill="#ff7043" stroke="#6d4c41" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M72 44l8 1M74 36l6 1" stroke="#ffeb3b" stroke-width="3"/>
    <path d="M54 66l3 10 3-10z" fill="#d50000"/>
    <path d="M80 72c6 20 6 38-6 50" stroke="#2e7d32" stroke-width="2" fill="none"/>
    <g fill="#ff9800" stroke="#e65100" stroke-width="1.2"><circle cx="82" cy="78" r="5"/><circle cx="85" cy="89" r="5"/><circle cx="85" cy="100" r="5"/><circle cx="82" cy="110" r="5"/><circle cx="75" cy="119" r="5"/></g>
    <path d="M68 124c0-6 4-9 8-9s8 3 8 9v4H68z" fill="#ffc107" stroke="#8d6e63" stroke-width="2"/>
    <circle cx="76" cy="131" r="2.6" fill="#8d6e63"/>`,

  /* ---------- Rajwada palace ---------- */
  // A jharokha: the domed, arched balcony window of a Rajasthani palace (viewBox 0 0 120 200)
  jharokha: `<path d="M60 4c4 6 2 10 0 12-2-2-4-6 0-12z" style="fill:${GOLD}"/>
    <path d="M18 54c0-22 18-38 42-38s42 16 42 38z" style="fill:${D1}"/>
    <path d="M26 54c0-17 15-30 34-30s34 13 34 30" fill="none" style="stroke:${GOLD}" stroke-width="2"/>
    <rect x="10" y="54" width="100" height="10" rx="2" style="fill:${GOLD}"/>
    <rect x="14" y="64" width="92" height="96" style="fill:${D2}"/>
    <path d="M24 160V104c0-6 4-8 6-12 0-6 6-8 8-12 2-6 10-10 22-12 12 2 20 6 22 12 2 4 8 6 8 12 2 4 6 6 6 12v56z" fill="#2b1406" opacity=".82"/>
    <path d="M24 160V104c0-6 4-8 6-12 0-6 6-8 8-12 2-6 10-10 22-12 12 2 20 6 22 12 2 4 8 6 8 12 2 4 6 6 6 12v56" fill="none" style="stroke:${GOLD}" stroke-width="3"/>
    <path d="M60 80c6 4 6 10 0 14-6-4-6-10 0-14z" fill="#ffcf5a" opacity=".9"/>
    <rect x="6" y="160" width="108" height="12" rx="2" style="fill:${GOLD}"/>
    <path d="M12 172h96l-8 24H20z" style="fill:${D1}"/>
    ${[22, 38, 54, 70, 86, 102].map((x) => `<path d="M${x - 4} 172v14h8v-14" fill="none" style="stroke:${GOLD}" stroke-width="2"/>`).join('')}`,

  // A decorated royal elephant, facing left (viewBox 0 0 220 160)
  elephant: `<path d="M196 70c12 8 12 26 6 40" fill="none" stroke="#5f5c66" stroke-width="4" stroke-linecap="round"/>
    <g fill="#8e8a96" stroke="#4a4752" stroke-width="2.5">
      <rect x="70" y="100" width="22" height="50" rx="8"/><rect x="98" y="102" width="22" height="48" rx="8"/>
      <rect x="150" y="100" width="22" height="50" rx="8"/><rect x="176" y="98" width="22" height="52" rx="8"/>
      <path d="M62 84c0-36 30-56 70-56s70 16 70 50c0 26-20 34-44 34H96c-22 0-34-8-34-28z"/>
      <path d="M68 52c-22-8-46 2-52 26-4 16 0 40-6 56-2 8 8 12 12 4 6-14 6-34 14-46 6 6 14 8 22 6z"/>
    </g>
    <path d="M60 50c18-6 34 6 32 26-2 18-20 24-34 18" fill="#9e99a6" stroke="#4a4752" stroke-width="2.5"/>
    <circle cx="40" cy="62" r="3.2" fill="#2b2930"/>
    <path d="M36 80c-8 2-14 0-18-4" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <path d="M100 30h70c10 22 10 50 0 72h-70c-10-22-10-50 0-72z" style="fill:${D1}"/>
    <path d="M106 36h58c8 18 8 42 0 60h-58c-8-18-8-42 0-60z" fill="none" style="stroke:${GOLD}" stroke-width="3"/>
    <circle cx="135" cy="66" r="12" style="fill:${GOLD}"/><circle cx="135" cy="66" r="6" style="fill:${D3}"/>
    ${[104, 116, 128, 140, 152, 164].map((x) => `<circle cx="${x}" cy="106" r="4" style="fill:${GOLD}"/>`).join('')}
    <path d="M26 38c10-10 30-12 42-2" fill="none" style="stroke:${GOLD}" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 40l6 22 6-20" style="fill:${D1}"/>
    <circle cx="36" cy="64" r="3" style="fill:${GOLD}"/>
    <path d="M118 30c4-16 30-16 34 0z" style="fill:${D3}"/>`,

  /* ---------- Mughal darbar ---------- */
  // A hanging lantern (fanoos), viewBox 0 0 60 140
  lantern: `<path d="M30 0v26" style="stroke:${GOLD}" stroke-width="2"/>
    <ellipse cx="30" cy="66" rx="26" ry="36" fill="#ffd27a" opacity=".22"/>
    <path d="M18 34h24l-4-8H22z" style="fill:${GOLD}"/>
    <path d="M14 40c0-4 8-6 16-6s16 2 16 6l4 44c0 6-8 10-20 10S10 90 10 84z" style="fill:${D1};stroke:${GOLD}" stroke-width="2"/>
    <path d="M20 48h20l2 32H18z" fill="#ffcf5a" opacity=".9"/>
    <path d="M30 48v32M19 64h22" style="stroke:${D1}" stroke-width="2"/>
    ${beads(6, 30, 64, 9, 1.6, D1)}
    <path d="M14 94h32l-6 10H20z" style="fill:${GOLD}"/>
    <path d="M30 104v16" style="stroke:${GOLD}" stroke-width="2"/><circle cx="30" cy="124" r="4" style="fill:${GOLD}"/>`,

  // Domes and minarets, like a Mughal tomb at dusk (viewBox 0 0 320 170)
  dome: `<g style="fill:${D2}">
      <rect x="10" y="40" width="16" height="122"/><path d="M8 40h20l-10-22z"/><circle cx="18" cy="14" r="4"/>
      <rect x="294" y="40" width="16" height="122"/><path d="M292 40h20l-10-22z"/><circle cx="302" cy="14" r="4"/>
      <path d="M100 86c0-34 26-52 60-62 34 10 60 28 60 62z"/>
      <path d="M160 24c-3-8 0-14 0-20 0 6 3 12 0 20z"/>
      <rect x="88" y="86" width="144" height="76"/>
      <path d="M60 104c0-14 10-22 20-26 10 4 20 12 20 26zM220 104c0-14 10-22 20-26 10 4 20 12 20 26z"/>
      <rect x="56" y="104" width="48" height="58"/><rect x="216" y="104" width="48" height="58"/>
      <rect x="0" y="160" width="320" height="10"/>
    </g>
    <path d="M136 162v-40c0-14 12-22 24-28 12 6 24 14 24 28v40z" style="fill:${GOLD}" opacity=".55"/>
    <path d="M68 162v-26c0-8 6-12 12-15 6 3 12 7 12 15v26zM228 162v-26c0-8 6-12 12-15 6 3 12 7 12 15v26z" style="fill:${GOLD}" opacity=".45"/>`,

  crescent: `<path d="M40 6a34 34 0 1 0 30 50A28 28 0 1 1 40 6z" style="fill:${GOLD}"/>
    <path d="M78 18l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" style="fill:${GOLD}"/>`,

  /* ---------- Cathedral ---------- */
  // A stained-glass rose window (viewBox 0 0 200 200)
  rosewindow: `<circle cx="100" cy="100" r="96" style="fill:${GOLD}"/>
    <circle cx="100" cy="100" r="88" fill="#1b1f3b"/>
    ${around(12, 100, 100, `<path d="M100 100l-18-74a20 20 0 0 1 36 0z" style="fill:${D1}" opacity=".95"/><circle cx="100" cy="30" r="8" style="fill:${D3}"/>`)}
    ${around(12, 100, 100, '<path d="M100 100l-10-46a10 10 0 0 1 20 0z" fill="#2e8b57" opacity=".9"/>', 15)}
    ${around(12, 100, 100, `<path d="M100 12v176" style="stroke:${GOLD}" stroke-width="2.5"/>`)}
    <circle cx="100" cy="100" r="22" style="fill:${D3};stroke:${GOLD}" stroke-width="4"/>
    <path d="M100 86v28M86 100h28" style="stroke:${GOLD}" stroke-width="5" stroke-linecap="round"/>`,

  // A dove carrying an olive twig, flying right (viewBox 0 0 140 90)
  dove: `<g fill="#fff" stroke="#8f98ad" stroke-width="2" stroke-linejoin="round">
      <path d="M8 46l28-6 2 20z"/>
      <path d="M30 52c10-16 46-18 66-10 8 3 12 10 8 16-12 12-54 12-74-6z"/>
      <circle cx="104" cy="40" r="11"/>
      <path d="M56 46c-4-22 12-38 40-42-8 12-12 26-12 42z"/>
    </g>
    <path d="M66 40c4-10 12-18 22-24M74 42c3-8 8-14 14-18" fill="none" stroke="#c6ccda" stroke-width="1.6"/>
    <circle cx="107" cy="38" r="2" fill="#2b2b3b"/>
    <path d="M114 38l11 3-11 4z" style="fill:${GOLD}"/>
    <path d="M124 43c5 6 5 14 1 20" fill="none" stroke="#4e7a3a" stroke-width="2"/>
    <path d="M125 50c6-1 9 2 10 5-5 1-8-1-10-5zM124 58c-5 0-8 3-8 6 5 0 7-2 8-6z" fill="#6aa84f"/>`,


  /* ---------- Kolam courtyard ---------- */
  // A coconut palm (viewBox 0 0 160 280)
  palm: `<path d="M86 278c-10-70-8-150 14-200" fill="none" stroke="#7a5230" stroke-width="12" stroke-linecap="round"/>
    <path d="M86 278c-10-70-8-150 14-200" fill="none" stroke="#a87a4f" stroke-width="12" stroke-dasharray="3 9"/>
    <g fill="#3f8f3a">
      <path d="M100 78C70 60 36 64 6 90c34-10 62-10 94-12z"/>
      <path d="M100 78c30-22 62-20 54 8-18-14-34-14-54-8z"/>
      <path d="M100 78C88 44 60 22 26 18c28 14 50 34 74 60z"/>
      <path d="M100 78c8-36 30-62 58-70-18 22-34 44-58 70z"/>
      <path d="M100 78c-26 4-50 26-58 58 18-26 34-40 58-58z"/>
      <path d="M100 78c26 6 44 28 46 60-14-28-28-42-46-60z"/>
    </g>
    <g fill="#2e6b2a" opacity=".7"><path d="M100 78C78 66 50 66 24 80c28-4 52-4 76-2zM100 78c18-18 40-26 56-18-18 2-36 8-56 18z"/></g>
    <circle cx="94" cy="86" r="8" fill="#8d6e3a"/><circle cx="106" cy="88" r="8" fill="#7a5c2e"/><circle cx="100" cy="96" r="8" fill="#a07c42"/>`,

  // A brass standing lamp (kuthuvilakku), viewBox 0 0 90 180
  lamp: `${[18, 45, 72].map((x) => `<ellipse cx="${x}" cy="20" rx="7" ry="12" fill="#ffd54f" opacity=".35"/><path d="M${x} 6c4 6 6 10 6 13a6 6 0 0 1-12 0c0-3 2-7 6-13z" fill="#ff9f00"/>`).join('')}
    <path d="M45 0c4 4 4 8 0 10-4-2-4-6 0-10z" style="fill:${GOLD}"/>
    <path d="M10 30h70c-4 10-18 16-35 16S14 40 10 30z" style="fill:${GOLD}" stroke="#8a6a12" stroke-width="1.5"/>
    <rect x="41" y="46" width="8" height="90" style="fill:${GOLD}" stroke="#8a6a12" stroke-width="1.2"/>
    ${[64, 90, 116].map((y) => `<ellipse cx="45" cy="${y}" rx="10" ry="4" style="fill:${GOLD}" stroke="#8a6a12" stroke-width="1.2"/>`).join('')}
    <path d="M20 170c0-20 10-34 25-34s25 14 25 34z" style="fill:${GOLD}" stroke="#8a6a12" stroke-width="1.5"/>
    <rect x="12" y="168" width="66" height="10" rx="3" style="fill:${GOLD}" stroke="#8a6a12" stroke-width="1.5"/>`,

  /* ---------- Royal velvet ---------- */
  // Gold filigree for the corners of an invitation (viewBox 0 0 100 100)
  corner: `<g fill="none" style="stroke:${GOLD}" stroke-width="2.4" stroke-linecap="round">
      <path d="M6 94V24c0-10 8-18 18-18h70"/>
      <path d="M14 94V30c0-9 7-16 16-16h64" stroke-width="1.2"/>
      <path d="M24 26c10 0 16 6 16 14s-6 12-12 12-8-4-8-8 3-6 6-6"/>
      <path d="M40 40c10-14 26-18 40-12M40 40c-14 10-18 26-12 40"/>
    </g>
    <circle cx="24" cy="24" r="4" style="fill:${GOLD}"/>
    <path d="M80 28c4-6 10-6 12-2-4 2-8 4-12 2zM28 80c-6 4-6 10-2 12 2-4 4-8 2-12z" style="fill:${GOLD}"/>`,

  crown: `<path d="M10 60l-6-40 26 18 30-34 30 34 26-18-6 40z" style="fill:${GOLD}" stroke="#7a5c00" stroke-width="2" stroke-linejoin="round"/>
    <rect x="10" y="58" width="100" height="10" rx="2" style="fill:${GOLD}" stroke="#7a5c00" stroke-width="2"/>
    <circle cx="60" cy="40" r="6" style="fill:${D3}"/><circle cx="32" cy="46" r="4" style="fill:${D3}"/><circle cx="88" cy="46" r="4" style="fill:${D3}"/>
    <circle cx="60" cy="4" r="4" style="fill:${GOLD}"/><circle cx="4" cy="20" r="3.5" style="fill:${GOLD}"/><circle cx="116" cy="20" r="3.5" style="fill:${GOLD}"/>`,

  /* ---------- Arches that crown the invitation (viewBox 0 0 240 120) ---------- */
  'arch-rajwada': `<path d="M6 120V78c18 0 22-14 34-14 0-14 14-18 22-18 0-16 18-26 30-26 4-10 16-18 28-18s24 8 28 18c12 0 30 10 30 26 8 0 22 4 22 18 12 0 16 14 34 14v42" fill="none" style="stroke:${GOLD}" stroke-width="4"/>
    <path d="M120 6c5 6 5 10 0 14-5-4-5-8 0-14z" style="fill:${GOLD}"/>`,
  'arch-mughal': `<path d="M8 120V70C8 40 70 36 106 14c6-4 10-8 14-14 4 6 8 10 14 14 36 22 98 26 98 56v50" fill="none" style="stroke:${GOLD}" stroke-width="4"/>
    <path d="M22 120V74c0-22 56-28 88-48l10-8 10 8c32 20 88 26 88 48v46" fill="none" style="stroke:${GOLD}" stroke-width="1.6"/>`,
  'arch-gothic': `<path d="M10 120V80C10 40 70 10 120 2c50 8 110 38 110 78v40" fill="none" style="stroke:${GOLD}" stroke-width="4"/>
    <path d="M26 120V84c0-32 50-58 94-66 44 8 94 34 94 66v36" fill="none" style="stroke:${GOLD}" stroke-width="1.6"/>
    <path d="M120 2v-2" style="stroke:${GOLD}"/>`,
};

const VIEWBOX = {
  lotus: '0 0 120 84', diya: '0 0 120 84', rose: '0 0 120 84', candle: '0 0 120 84', marigold: '0 0 120 84',
  jasmine: '0 0 120 84', lily: '0 0 120 84', hibiscus: '0 0 120 84',
  'banana-leaf': '0 0 90 320', cow: '0 0 240 170',
  jharokha: '0 0 120 200', elephant: '0 0 220 160',
  lantern: '0 0 60 140', dome: '0 0 320 170', crescent: '0 0 100 80',
  rosewindow: '0 0 200 200', dove: '0 0 140 90',
  palm: '0 0 160 280', lamp: '0 0 90 180',
  corner: '0 0 100 100', crown: '0 0 120 70',
  'arch-rajwada': '0 0 240 120', 'arch-mughal': '0 0 240 120', 'arch-gothic': '0 0 240 120',
  ...DESI_VIEWBOX,
};
Object.assign(SYMBOLS, DESI_SYMBOLS);

export function injectArt() {
  hydrateIcons();
  if (document.getElementById('art-defs')) return;
  const defs = Object.entries(SYMBOLS)
    .map(([id, body]) => `<symbol id="${id}" viewBox="${VIEWBOX[id]}">${body}</symbol>`)
    .join('');
  const holder = document.createElement('div');
  holder.innerHTML = `<svg id="art-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${defs}</defs></svg>`;
  document.body.prepend(holder.firstChild);
}

const SVG_NS = 'http://www.w3.org/2000/svg';
/** <svg class="…"><use href="#name"/></svg> */
export function icon(name, className = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (className) svg.setAttribute('class', className);
  if (VIEWBOX[name]) svg.setAttribute('viewBox', VIEWBOX[name]);
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#${name}`);
  svg.append(use);
  return svg;
}
