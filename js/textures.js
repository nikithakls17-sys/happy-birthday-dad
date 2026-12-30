// Traditional Indian textile textures, drawn as small SVG tiles in the wall's own colours,
// so they stay sharp on every phone. textureCss(id, colours, dark) gives a CSS background value.

const enc = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
const svg = (w, h, body) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`;
function ring(n, cx, cy, r, shape, start = 0) {
  let out = '';
  for (let i = 0; i < n; i += 1) {
    const a = start + (Math.PI * 2 * i) / n;
    out += shape(cx + r * Math.cos(a), cy + r * Math.sin(a), (a * 180) / Math.PI);
  }
  return out;
}
const f = (n) => n.toFixed(1);

const T = {
  // Bandhani: tie-dye dots in little clusters of four
  bandhani: ({ a, b }, op) => {
    const cluster = (cx, cy) => [[0, -4], [4, 0], [0, 4], [-4, 0]].map(([dx, dy]) => `<circle cx='${cx + dx}' cy='${cy + dy}' r='1.7' fill='${a}'/>`).join('') + `<circle cx='${cx}' cy='${cy}' r='1.3' fill='${b}'/>`;
    return { tile: svg(36, 36, `<g opacity='${op}'>${cluster(9, 9)}${cluster(27, 27)}</g>`) };
  },
  // Shisha: clusters of round mirrors, each in a stitched ring of thread
  shisha: ({ a, b, m }, op) => {
    const mirror = (cx, cy, r) => `${ring(12, cx, cy, r + 2.6, (x, y, d) => `<path d='M${f(x)} ${f(y)}l${f(Math.cos((d * Math.PI) / 180) * 2.4)} ${f(Math.sin((d * Math.PI) / 180) * 2.4)}' stroke='${a}' stroke-width='1.3' stroke-linecap='round'/>`)}`
      + `<circle cx='${f(cx)}' cy='${f(cy)}' r='${r + 1}' fill='none' stroke='${m}' stroke-width='1.6'/>`
      + `<circle cx='${f(cx)}' cy='${f(cy)}' r='${r}' fill='#e9eef1'/><path d='M${f(cx - r * .55)} ${f(cy - r * .1)}a${f(r * .6)} ${f(r * .6)} 0 0 1 ${f(r * .75)}-${f(r * .5)}' stroke='#fff' stroke-width='1.4' fill='none' stroke-linecap='round'/>`;
    const cluster = (cx, cy) => mirror(cx, cy, 6.5) + ring(6, cx, cy, 17, (x, y) => mirror(x, y, 3.6), -Math.PI / 2)
      + ring(6, cx, cy, 11, (x, y) => `<circle cx='${f(x)}' cy='${f(y)}' r='1.3' fill='${b}'/>`, -Math.PI / 2 + Math.PI / 6);
    return { tile: svg(112, 112, `<g opacity='${op}'>${cluster(28, 28)}${cluster(84, 84)}</g>`) };
  },
  // Banjara: a band of triangles with mirror dots, then plain cloth
  banjara: ({ a, b, m, ink }, op) => ({
    tile: svg(48, 52, `<g opacity='${op * .8}'><path d='M0 4h12L6 14zM12 4h12l-6 10zM24 4h12l-6 10zM36 4h12l-6 10z' fill='${a}'/>`
      + `<path d='M6 14l6-10 6 10zM30 14l6-10 6 10z' fill='${ink}' fill-opacity='.75'/><path d='M18 14l6-10 6 10zM42 14l6-10 6 10z' fill='${b}'/>`
      + `<path d='M0 2h48M0 16h48' stroke='${m}' stroke-width='1.2'/>`
      + `<circle cx='12' cy='30' r='2.6' fill='#e9eef1' stroke='${m}' stroke-width='1'/><circle cx='36' cy='30' r='2.6' fill='#e9eef1' stroke='${m}' stroke-width='1'/>`
      + `<path d='M0 42h48' stroke='${ink}' stroke-opacity='.5' stroke-width='1' stroke-dasharray='3 3'/></g>`),
  }),
  // Kantha: waves of running stitch
  kantha: ({ a, b, m }, op) => {
    const wave = (y, c) => `<path d='M0 ${y}q10-5 20 0t20 0 20 0' fill='none' stroke='${c}' stroke-width='1.4' stroke-dasharray='4 3' stroke-linecap='round'/>`;
    return { tile: svg(60, 30, `<g opacity='${op}'>${wave(6, a)}${wave(16, b)}${wave(26, m)}</g>`) };
  },
  // Aari jaal: an ogee lattice in chain stitch, a small flower in every cell
  aari: ({ a, b, m }, op) => {
    const chain = "fill='none' stroke-width='1.5' stroke-dasharray='2.6 1.6' stroke-linecap='round'";
    const flower = (cx, cy) => ring(6, cx, cy, 4.2, (x, y, d) => `<ellipse cx='${f(x)}' cy='${f(y)}' rx='2.6' ry='1.6' transform='rotate(${f(d)} ${f(x)} ${f(y)})' fill='${a}'/>`) + `<circle cx='${cx}' cy='${cy}' r='1.8' fill='${m}'/>`;
    const leaf = (cx, cy) => `<path d='M${cx} ${cy + 7}c-4-1-6-4-6-7 4 1 6 4 6 7zM${cx} ${cy + 7}c4-1 6-4 6-7-4 1-6 4-6 7z' fill='${b}' fill-opacity='.8'/>`;
    return {
      tile: svg(80, 100, `<g opacity='${op}'><path d='M0 0C0 25 40 25 40 50S0 75 0 100M80 0c0 25-40 25-40 50s40 25 40 50' stroke='${m}' ${chain}/>`
        + `${flower(40, 22)}${leaf(40, 22)}${flower(0, 72)}${leaf(0, 72)}${flower(80, 72)}${leaf(80, 72)}`
        + `<circle cx='40' cy='50' r='2' fill='${a}'/><circle cx='0' cy='0' r='2' fill='${a}'/><circle cx='80' cy='0' r='2' fill='${a}'/><circle cx='0' cy='100' r='2' fill='${a}'/><circle cx='80' cy='100' r='2' fill='${a}'/></g>`),
    };
  },
  // Block-print buti: a little three-flower sprig in a half-drop repeat, like Jaipur hand block printing
  buti: ({ a, b, m }, op) => {
    const LEAF = '#6f8f6a';
    const bloom = (x, y, r) => ring(5, x, y, r * .62, (px, py, d) => `<ellipse cx='${f(px)}' cy='${f(py)}' rx='${f(r * .5)}' ry='${f(r * .36)}' transform='rotate(${f(d)} ${f(px)} ${f(py)})' fill='${a}'/>`, -Math.PI / 2)
      + `<circle cx='${x}' cy='${y}' r='${f(r * .32)}' fill='${m}'/>`;
    const sprig = (x, y) => `<g transform='translate(${x} ${y})'>`
      + `<path d='M0 16V-6M0 4c-4-3-7-6-8-10M0 4c4-3 7-6 8-10' fill='none' stroke='${m}' stroke-width='1.3' stroke-linecap='round'/>`
      + `<path d='M0 14c-6 0-11-3-12-8 6 0 10 3 12 8zM0 14c6 0 11-3 12-8-6 0-10 3-12 8z' fill='${LEAF}'/>`
      + `<path d='M-6 9.5l-3-2M6 9.5l3-2' stroke='#fff' stroke-opacity='.5' stroke-width='.8'/>`
      + bloom(0, -9, 6.4) + bloom(-8.5, -7, 4.6) + bloom(8.5, -7, 4.6) + `</g>`;
    return { tile: svg(72, 72, `<g opacity='${op}'>${sprig(18, 18)}${sprig(54, 54)}</g>`) };
  },
  // Chikankari: white shadow-work flowers and dots on cloth
  chikankari: ({ dark }, op) => {
    const line = dark ? '#e8efe9' : '#ffffff';
    const shade = dark ? '#000000' : '#d9d1bf';
    const g = [0, 60, 120, 180, 240, 300].map((d) => `<ellipse cx='45' cy='37' rx='4' ry='8' transform='rotate(${d} 45 45)'/>`).join('')
      + "<path d='M45 56c-6 8-16 10-22 6 6-6 14-8 22-6zM45 56c6 8 16 10 22 6-6-6-14-8-22-6z'/><path d='M0 80c20-10 30-4 45-24M90 80c-20-10-30-4-45-24'/>";
    const dots = [[12, 14], [78, 14], [20, 30], [70, 30], [45, 18]].map(([x, y]) => `<circle cx='${x}' cy='${y}' r='1.6'/>`).join('');
    return { tile: svg(90, 90, `<g opacity='${dark ? op * .5 : 1}'><g fill='none' stroke='${shade}' stroke-width='2.2' transform='translate(.8 .8)'>${g}</g><g fill='none' stroke='${line}' stroke-width='1.4'>${g}</g><g fill='${line}'>${dots}</g></g>`) };
  },
  // Mandala: one large, many-coloured mandala behind the top of the page
  mandala: ({ a, b, m }, op) => {
    const c = 300;
    const rings = [[36, 250, 290, a], [24, 200, 250, m], [16, 140, 200, b], [12, 80, 140, a], [8, 30, 80, m]];
    let parts = [290, 250, 200, 140, 80, 30].map((r, i) => `<circle cx='${c}' cy='${c}' r='${r}' stroke='${[m, a, m, b, a, m][i]}'/>`).join('');
    for (const [n, r0, r1, col] of rings) {
      const w = (Math.PI / n) * 0.8;
      const p = (rr, aa) => `${f(c + rr * Math.cos(aa))} ${f(c + rr * Math.sin(aa))}`;
      for (let i = 0; i < n; i += 1) {
        const an = (Math.PI * 2 * i) / n;
        parts += `<path stroke='${col}' d='M${p(r0, an - w)}Q${p(r1 + 6, an - w * 0.2)} ${p(r1, an)}Q${p(r1 + 6, an + w * 0.2)} ${p(r0, an + w)}'/>`;
      }
    }
    parts += ring(36, c, c, 270, (x, y) => `<circle cx='${f(x)}' cy='${f(y)}' r='3' fill='${m}' stroke='none'/>`);
    return { tile: svg(600, 600, `<g fill='none' stroke-width='1.8' opacity='${op}'>${parts}</g>`), size: '820px', pos: 'center -180px', repeat: 'no-repeat' };
  },
  // Mogra: jasmine flowers, five pointed petals turned like a pinwheel, buds and green leaves
  jasmine: ({ dark }, op) => {
    const petal = dark ? '#e9f3ec' : '#ffffff';
    const LEAF = dark ? '#6f9f7a' : '#5f8f5a';
    const edge = dark ? '#9fb3a6' : '#d8cfb9';
    const flower = (cx, cy, rot) => `<g transform='rotate(${rot} ${cx} ${cy})'>`
      + [0, 72, 144, 216, 288].map((d) => `<path d='M${cx} ${cy}c-1.6-3.2-1-7.6 1.8-9.6 1.4 2.8.8 6.8-1.8 9.6z' transform='rotate(${d} ${cx} ${cy})' fill='${petal}' stroke='${edge}' stroke-width='.6'/>`).join('')
      + `<circle cx='${cx}' cy='${cy}' r='1.3' fill='#e3c460'/></g>`;
    const sprig = (x, y, rot) => `<g transform='rotate(${rot} ${x} ${y})'>`
      + `<path d='M${x} ${y + 2}c2 7 6 12 12 15' fill='none' stroke='${LEAF}' stroke-width='1.1'/>`
      + `<path d='M${x + 6} ${y + 11}c5-5 11-5 14 0-5 4-10 4-14 0z' fill='${LEAF}'/><path d='M${x + 3} ${y + 9}c-6-2-9-6-8-11 5 2 8 6 8 11z' fill='${LEAF}'/>`
      + `<path d='M${x + 12} ${y + 17}c-1-4 0-7 2-9 2 2 3 5 2 9z' fill='${dark ? '#e9dfe3' : '#f8e6ea'}' stroke='${edge}' stroke-width='.6'/>`
      + flower(x, y, 10) + `</g>`;
    return { tile: svg(96, 96, `<g opacity='${dark ? op * .7 : 1}'>${sprig(24, 22, 0)}${sprig(70, 66, 160)}</g>`), size: '150px' };
  },
};

export const TEXTURE_IDS = ['none', ...Object.keys(T)];

/** CSS background for a texture, or null for "none". c = { a, b, m, ink } colours of the wall. */
export function textureCss(id, c, { dark = false, op } = {}) {
  const make = T[id];
  if (!make) return null;
  const t = make({ ...c, dark }, op ?? (dark ? 0.14 : 0.22));
  return `${enc(t.tile)} ${t.pos || '0 0'} / ${t.size || 'auto'} ${t.repeat || 'repeat'}`;
}

/** A small square sample of a texture, for the picker buttons. */
export function textureSample(id, c) {
  const make = T[id];
  if (!make) return 'none';
  const t = make({ ...c, dark: false }, 0.9);
  return `${enc(t.tile)} center / ${id === 'mandala' ? '160px' : 'auto'}`;
}
