// Soft, optional sounds, made in the browser (no files): a light glass-and-sparkle shimmer for the
// big moments only (a wall made, a message posted, opening the studio). Off with one switch.
let ctx = null;
export const soundOn = () => localStorage.getItem('sound') !== 'off';
export function setSound(on) { localStorage.setItem('sound', on ? 'on' : 'off'); }

function audio() {
  if (!soundOn()) return null;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

// One glassy ping: a pure tone with a faint, slightly detuned partial above it, a soft attack
// and a long, gentle fade, passed through a high-pass so there's nothing thuddy.
function ping(a, out, freq, at, peak, length) {
  for (const [mult, amp] of [[1, 1], [2.756, 0.18], [5.4, 0.05]]) {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.value = freq * mult;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak * amp, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length / mult ** 0.35);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + length + 0.1);
  }
}

/** A short rising sparkle of glass pings (E6 – G#6 – B6 – E7), quiet and airy. */
export function chime(volume = 1) {
  const a = audio();
  if (!a) return;
  const out = a.createBiquadFilter();
  out.type = 'highpass';
  out.frequency.value = 700;
  const master = a.createGain();
  master.gain.value = 0.5 * volume;
  out.connect(master).connect(a.destination);
  const t = a.currentTime + 0.02;
  [1318.5, 1661.2, 1975.5, 2637].forEach((f, i) => ping(a, out, f, t + i * 0.065, 0.07 - i * 0.008, 1.3));
}
