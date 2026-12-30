// A real phone-shaped frame: the page inside is laid out at a true phone width (390px) and shrunk
// to fit, so the preview looks exactly like it will on a phone. A screen marked data-fill keeps
// the true width but is as tall as its frame (so a tall preview shows more, at a readable size);
// data-w="1280" makes a laptop screen.
const W = 390;

function fit(screen) {
  const s = screen.clientWidth / (Number(screen.dataset.w) || W);
  if (!(s > 0)) return;
  screen.style.setProperty('--s', s.toFixed(4));
  if (screen.hasAttribute('data-fill')) {
    const f = screen.querySelector('iframe');
    if (f) f.style.height = `${Math.ceil(screen.clientHeight / s)}px`;
  }
}

export function fitPhones(root = document) {
  const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
  root.querySelectorAll('.phone-screen').forEach((screen) => { fit(screen); ro.observe(screen); });
}
