// Indian folk motifs for the "desi" designs, drawn flat like Pichwai and Madhubani paintings.
// Same colour variables as art.js: --gold, --d1, --d2, --d3 (and --d4) so each design recolours them.

const V = (name, fallback) => `var(--${name}, ${fallback})`;
const GOLD = V('gold', '#d4a017');
const D1 = V('d1', '#b0105a');
const D2 = V('d2', '#2e7d4f');
const D3 = V('d3', '#1f4fa3');
const D4 = V('d4', '#f2b8cf');
const INK = V('motif-ink', '#3b2a20');
const TIGER = V('tiger', '#e07a1f');

function around(n, cx, cy, shape, offset = 0) {
  let s = '';
  for (let i = 0; i < n; i += 1) s += `<g transform="rotate(${offset + (360 / n) * i} ${cx} ${cy})">${shape}</g>`;
  return s;
}
function dots(n, cx, cy, r, size, fill) {
  let s = '';
  for (let i = 0; i < n; i += 1) {
    const a = (Math.PI * 2 * i) / n;
    s += `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="${size}" style="fill:${fill}"/>`;
  }
  return s;
}
const small = (cx, cy, r, fill, centre) => `${dots(6, cx, cy, r * .62, r * .45, fill)}<circle cx="${cx}" cy="${cy}" r="${r * .38}" style="fill:${centre}"/>`;

export const DESI_SYMBOLS = {
  // A Bengal tiger walking, facing right, flat like a Pichwai painting (viewBox 0 0 200 120)
  tiger: `
    <path d="M44 54C26 56 16 42 20 26c1.6-6 8-6 8 0-1 12 2 22 16 22" fill="none" style="stroke:${TIGER}" stroke-width="7" stroke-linecap="round"/>
    <path d="M22 30c-1-5 2-9 6-8" fill="none" stroke="#2a1a12" stroke-width="7" stroke-linecap="round"/>
    <g style="fill:${TIGER}">
      <rect x="50" y="74" width="13" height="34" rx="6"/><rect x="68" y="76" width="13" height="32" rx="6"/>
      <rect x="122" y="76" width="13" height="32" rx="6"/><rect x="140" y="74" width="13" height="34" rx="6"/>
      <path d="M40 58c0-16 18-24 46-24h44c20 0 30 10 30 26v12c0 12-10 18-22 18H60c-12 0-20-8-20-20z"/>
    </g>
    <path d="M62 90c26 8 56 8 82 0" fill="none" stroke="#fbeedd" stroke-width="5" stroke-linecap="round"/>
    <g fill="none" stroke="#2a1a12" stroke-width="3.4" stroke-linecap="round">
      <path d="M62 38c5 8 5 18-1 26"/><path d="M76 35c4 9 3 20-3 28"/><path d="M92 34c3 10 1 20-5 27"/>
      <path d="M108 34c3 10 1 20-5 27"/><path d="M124 34c3 9 2 18-3 25"/><path d="M138 37c3 8 2 16-2 22"/>
      <path d="M48 66c6 2 10 8 10 14"/><path d="M152 64c-4 3-6 8-6 13"/>
      <path d="M52 96h11M70 96h11M124 96h11M142 96h11" stroke-width="2.4"/>
    </g>
    <g fill="#2a1a12"><path d="M51 106h11v2a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2zM69 106h11v2a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2zM123 106h11v2a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2zM141 106h11v2a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z" opacity=".55"/></g>
    <circle cx="150" cy="30" r="7.5" style="fill:${TIGER}"/><circle cx="178" cy="30" r="7.5" style="fill:${TIGER}"/>
    <circle cx="150" cy="30" r="3.6" fill="#2a1a12"/><circle cx="178" cy="30" r="3.6" fill="#2a1a12"/>
    <path d="M142 52c0-14 10-24 22-24s22 10 22 24c0 14-10 24-22 24s-22-10-22-24z" style="fill:${TIGER}"/>
    <path d="M140 58l-6 4 7 2M188 58l6 4-7 2" fill="#fbeedd"/>
    <path d="M152 60c0-6 6-9 12-9s12 3 12 9c0 7-6 12-12 12s-12-5-12-12z" fill="#fbeedd"/>
    <path d="M159 55h10l-5 5z" fill="#3a1f14"/>
    <path d="M164 60v4M164 64c-2 3-5 3-7 1M164 64c2 3 5 3 7 1" fill="none" stroke="#3a1f14" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M150 46c2-3 6-3 8 0-2 2-6 2-8 0zM170 46c2-3 6-3 8 0-2 2-6 2-8 0z" fill="#f6c343"/>
    <circle cx="154" cy="46" r="1.4" fill="#111"/><circle cx="174" cy="46" r="1.4" fill="#111"/>
    <g fill="none" stroke="#2a1a12" stroke-width="2.6" stroke-linecap="round">
      <path d="M164 32v6M158 34l2 5M170 34l-2 5"/><path d="M144 48c3 1 5 3 6 5M184 48c-3 1-5 3-6 5"/>
    </g>
    <g style="fill:${GOLD}">${[60, 76, 92, 108, 124, 140].map((x) => `<circle cx="${x}" cy="100" r="0"/>`).join('')}</g>`,
  // A peacock standing, facing left, its long tail trailing down to the right (viewBox 0 0 160 200)
  peacock: `
    <path d="M62 96c26 10 62 40 94 92-20 12-58 14-86 2C48 170 44 128 56 104z" style="fill:${D2}"/>
    <path d="M64 100c22 16 50 44 72 84M62 106c12 22 26 50 34 80M60 110c0 24 2 52 6 76" fill="none" style="stroke:${GOLD}" stroke-width="1" opacity=".7"/>
    ${[[92, 126], [112, 146], [132, 168], [150, 184], [80, 144], [100, 164], [118, 184], [70, 166], [88, 186], [64, 128]].map(([x, y]) => `
      <ellipse cx="${x}" cy="${y}" rx="8" ry="10" style="fill:${GOLD}"/>
      <ellipse cx="${x}" cy="${y + 1}" rx="5" ry="6.5" style="fill:${D3}"/>
      <ellipse cx="${x}" cy="${y + 2}" rx="2.4" ry="3.2" fill="#10203a"/>`).join('')}
    <path d="M48 64c-6 18-2 40 16 48 16 6 28-6 26-22-2-14-14-22-22-30z" style="fill:${D3}"/>
    <path d="M58 80c6 4 14 4 20 10M54 92c8 4 18 4 26 10" fill="none" style="stroke:${GOLD}" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M58 70c-6-14-8-30-2-44 4-8 10-10 14-6 2 4-2 8-4 12-4 10-2 24 2 34z" style="fill:${D3}"/>
    <circle cx="62" cy="26" r="9" style="fill:${D3}"/>
    <path d="M54 26l-10 3 10 2z" style="fill:${GOLD}"/>
    <circle cx="60" cy="24" r="2" fill="#fff"/><circle cx="60" cy="24" r="1" fill="#111"/>
    <path d="M62 18l-2-12M66 18l2-12M70 20l6-10" style="stroke:${INK}" stroke-width="1.2"/>
    ${[[60, 5], [68, 5], [76, 9]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" style="fill:${D3}"/>`).join('')}
    <path d="M62 112l-4 30M74 112l2 30" style="stroke:${GOLD}" stroke-width="3" stroke-linecap="round"/>
    <path d="M52 142h10M70 142h12" style="stroke:${GOLD}" stroke-width="3" stroke-linecap="round"/>`,

  // A paisley (ambi/kairi) with a flower inside and a dotted border (viewBox 0 0 100 140)
  paisley: `
    <path d="M50 136C18 136 6 110 8 86 10 56 34 40 52 30c14-8 22-18 20-28 18 10 22 34 12 50 18 12 12 84-34 84z" style="fill:${GOLD}"/>
    <path d="M50 128C24 128 14 106 16 86c2-24 22-38 38-46 10-6 18-12 20-20 8 10 6 26-2 34 12 16 6 74-22 74z" style="fill:${D2}"/>
    <path d="M50 120c-20 0-26-18-26-32 0-20 16-30 30-38 4 8 10 12 16 14 6 22-2 56-20 56z" style="fill:${D4}"/>
    ${small(48, 92, 14, D1, GOLD)}
    <path d="M48 106v12M40 116c4-4 12-4 16 0" fill="none" style="stroke:${D2}" stroke-width="2"/>
    ${[[30, 70], [62, 62], [66, 104], [30, 106]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" style="fill:${D1}"/>`).join('')}
    ${Array.from({ length: 18 }, (_, i) => { const t = i / 17; const a = Math.PI * (0.25 + 1.55 * t); return `<circle cx="${(50 + 44 * Math.cos(a)).toFixed(1)}" cy="${(88 + 46 * Math.sin(a)).toFixed(1)}" r="2" style="fill:${D1}"/>`; }).join('')}`,

  // A decorated fish (matsya), facing right (viewBox 0 0 160 100)
  fish: `
    <path d="M30 50L4 22c10 0 20 6 28 14 0-8 0-16-4-22 12 6 18 22 18 36s-6 30-18 36c4-6 4-14 4-22-8 8-18 14-28 14z" style="fill:${D1}"/>
    <path d="M28 50c10-26 40-38 70-38 26 0 48 18 58 38-10 20-32 38-58 38-30 0-60-12-70-38z" style="fill:${D3}"/>
    <path d="M62 16c12-2 24-2 34 0v68c-10 2-22 2-34 0z" style="fill:${D1}"/>
    <path d="M66 22h26v56H66z" fill="none" style="stroke:${GOLD}" stroke-width="2"/>
    ${small(79, 50, 11, D4, GOLD)}
    <path d="M70 8c8-6 18-6 26 0l-4 8H72zM70 92c8 6 18 6 26 0l-4-8H72z" style="fill:${D2}"/>
    ${[40, 50].map((x) => `<path d="M${x} 36c4 4 4 24 0 28" fill="none" style="stroke:${GOLD}" stroke-width="1.6"/>`).join('')}
    ${[108, 118].map((x) => `<path d="M${x} 32c-4 6-4 30 0 36" fill="none" style="stroke:${GOLD}" stroke-width="1.6"/>`).join('')}
    <circle cx="136" cy="44" r="6" fill="#fff"/><circle cx="137" cy="44" r="3" fill="#111"/>
    <path d="M150 58c-6 2-10 2-14 0" fill="none" style="stroke:${INK}" stroke-width="1.6" stroke-linecap="round"/>`,

  // A small bird (like a myna or a dove in miniature paintings), facing right (viewBox 0 0 120 140)
  bird: `
    <path d="M30 70C10 74 2 96 6 112c12-4 26-14 34-26z" style="fill:${D2}"/>
    <path d="M36 80c4-22 18-36 38-36 13 0 20 9 20 20 0 24-18 42-38 42-13 0-22-9-20-26z" style="fill:${D4}"/>
    <path d="M44 66c14-6 30 0 36 14-10 14-30 18-44 8z" style="fill:${D1}"/>
    <path d="M48 72c8-2 18 2 22 8M46 82c8 0 16 2 20 6" fill="none" style="stroke:${GOLD}" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="86" cy="36" r="16" style="fill:${D4}"/>
    <path d="M80 22c2-10 10-16 16-14-4 2-6 6-6 10" style="fill:${D1}"/>
    <path d="M100 36l16 4-16 6z" style="fill:${GOLD}"/>
    <circle cx="90" cy="34" r="3.2" fill="#fff"/><circle cx="91" cy="34" r="1.6" fill="#111"/>
    <path d="M70 54c8 2 16 2 24-2" fill="none" style="stroke:${GOLD}" stroke-width="3" stroke-linecap="round"/>
    <path d="M58 108l-4 22M70 106l2 24" style="stroke:${GOLD}" stroke-width="3" stroke-linecap="round"/>
    <path d="M46 130h14M66 130h14" style="stroke:${GOLD}" stroke-width="3" stroke-linecap="round"/>`,

  // The tree of life (kalpavriksha) with lotus blooms, on a small mound (viewBox 0 0 140 200)
  tree: `
    <path d="M20 196c8-18 30-26 50-26s42 8 50 26z" style="fill:${D2}"/>
    <path d="M66 196c2-40 0-80 4-140M70 150c-16-10-30-12-44-26M70 120c16-8 32-10 44-24M70 92c-14-8-26-20-32-36M70 76c12-10 22-22 26-38" fill="none" style="stroke:${INK}" stroke-width="4" stroke-linecap="round"/>
    ${[[24, 118, -40], [116, 92, 40], [34, 52, -30], [98, 34, 30], [46, 150, -60], [102, 136, 60], [70, 44, 0]].map(([x, y, r]) => `
      <g transform="rotate(${r} ${x} ${y})"><path d="M${x} ${y}c-10-2-16-10-16-18 8 0 14 6 16 18zM${x} ${y}c10-2 16-10 16-18-8 0-14 6-16 18z" style="fill:${D2}"/></g>`).join('')}
    ${[[30, 106], [110, 82], [40, 44], [94, 26], [52, 140], [96, 124], [70, 22], [70, 108]].map(([x, y]) => `
      <path d="M${x} ${y + 8}c-8 0-12-6-12-12 6 0 10 4 12 12z" style="fill:${D4}"/>
      <path d="M${x} ${y + 8}c8 0 12-6 12-12-6 0-10 4-12 12z" style="fill:${D4}"/>
      <path d="M${x} ${y - 8}c6 6 6 12 0 16-6-4-6-10 0-16z" style="fill:${D1}"/>`).join('')}`,

  // A jhumka earring: a hook, a flower stud, a dome bell and bead drops (viewBox 0 0 60 120)
  jhumka: `
    <path d="M30 0v8" style="stroke:${GOLD}" stroke-width="2"/>
    ${small(30, 18, 11, GOLD, D1)}
    <path d="M30 29v6" style="stroke:${GOLD}" stroke-width="3"/>
    <path d="M8 70c0-20 10-34 22-34s22 14 22 34z" style="fill:${GOLD}"/>
    <path d="M14 66c2-14 8-22 16-24 8 2 14 10 16 24" fill="none" style="stroke:${D1}" stroke-width="2.4"/>
    <circle cx="30" cy="54" r="4" style="fill:${D1}"/>
    <rect x="6" y="68" width="48" height="5" rx="2.5" style="fill:${D2}"/>
    ${[10, 18, 26, 34, 42, 50].map((x, i) => `<path d="M${x} 74v${12 + (i % 2) * 8}" style="stroke:${GOLD}" stroke-width="1.4"/><circle cx="${x}" cy="${88 + (i % 2) * 8}" r="3" style="fill:${i % 2 ? D1 : '#fffaf0'}"/>`).join('')}
    <path d="M30 76v30" style="stroke:${GOLD}" stroke-width="1.4"/><circle cx="30" cy="110" r="4.5" style="fill:${D1}"/>`,

  // A mandala in fine lines (viewBox 0 0 200 200)
  // A gajra: a string of jasmine buds, hanging (viewBox 0 0 40 220)
  // A shisha mirror with its stitched surround (viewBox 0 0 60 60)

  // A mandala in several colours: green leaves, rani petals, blue and gold rings (viewBox 0 0 200 200)
  mandala: `
    <circle cx="100" cy="100" r="97" style="fill:${D4}" opacity=".35"/>
    ${around(24, 100, 100, `<path d="M100 6c9 10 9 22 0 30-9-8-9-20 0-30z" style="fill:${D2}"/>`)}
    <circle cx="100" cy="100" r="66" style="fill:${GOLD}"/>
    <circle cx="100" cy="100" r="62" fill="#fff8ec"/>
    ${around(16, 100, 100, `<path d="M100 40c13 10 13 24 0 32-13-8-13-22 0-32z" style="fill:${D1}"/>`, 11.25)}
    ${around(16, 100, 100, `<path d="M100 47c5 6 5 13 0 17-5-4-5-11 0-17z" fill="#fff8ec"/>`, 11.25)}
    <circle cx="100" cy="100" r="34" style="fill:${D3}"/>
    ${around(8, 100, 100, `<path d="M100 68c10 8 10 20 0 28-10-8-10-20 0-28z" style="fill:${GOLD}"/>`)}
    <circle cx="100" cy="100" r="11" style="fill:${D1}"/><circle cx="100" cy="100" r="4.5" fill="#fff8ec"/>
    ${dots(24, 100, 100, 80, 2, GOLD)}`,

  // Shisha: a cluster of little mirrors stitched in thread, like on a Kutch or Banjara cloth (viewBox 0 0 120 120)
  shisha: `${[[60, 60, 16], [28, 34, 10], [92, 34, 10], [28, 88, 10], [92, 88, 10], [60, 18, 7], [60, 102, 7], [16, 60, 7], [104, 60, 7]].map(([x, y, r], i) => `
    ${around(10, x, y, `<path d="M${x} ${y - r - 6}c2.4 2.4 2.4 4.8 0 7.2-2.4-2.4-2.4-4.8 0-7.2z" style="fill:${[D1, D2, D3][i % 3]}"/>`)}
    <circle cx="${x}" cy="${y}" r="${r + 2.6}" style="fill:${GOLD}"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="#eef3f6"/>
    <path d="M${x - r * .55} ${y - r * .35}c${r * .3} ${-r * .4} ${r * .7} ${-r * .45} ${r * 1.05} ${-r * .25}" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#9fb0bb" stroke-width=".8"/>`).join('')}`,
};

export const DESI_VIEWBOX = {
  tiger: '0 0 200 120', mandala: '0 0 200 200', shisha: '0 0 120 120',
  peacock: '0 0 160 200', paisley: '0 0 100 140', fish: '0 0 160 100', bird: '0 0 120 140',
  tree: '0 0 140 200', jhumka: '0 0 60 120',
};
