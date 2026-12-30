// A real phone-shaped frame: the page inside is laid out at a true phone size (390 × 844)
// and shrunk to fit, so the preview looks exactly like it will on a phone.
const W = 390;

function fit(screen) {
  const s = screen.clientWidth / W;
  if (s > 0) screen.style.setProperty('--s', s.toFixed(4));
}

export function fitPhones(root = document) {
  const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
  root.querySelectorAll('.phone-screen').forEach((screen) => { fit(screen); ro.observe(screen); });
}
