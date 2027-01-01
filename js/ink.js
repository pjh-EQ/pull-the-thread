/* ink.js: the paintings. Each story has one quiet figure, painted in as few strokes as possible, in two stages.
   The first stage is only soft colour, with no lines and no eyes. As the evidence comes in, the finished picture appears over it.
   The pictures are original, made by tools/ink (see docs/ADD-A-CASE.md). Nothing here reads or changes a case. */
const Ink = (() => {
  const OF = { monkeys: 'monkey', schmich: 'pigeon', frog: 'frog', rats: 'rat', bamboo: 'panda', zebra: 'zebra', hell: 'friends', fourier: 'cat' };
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
  const url = (name, wash) => `art/${name}${wash ? '-wash' : ''}.webp`;
  const img = src => { const i = document.createElement('img'); i.src = src; i.alt = ''; i.width = i.height = 600; i.decoding = 'async'; i.draggable = false; return i; };
  const box = (cls, ...kids) => { const s = document.createElement('span'); s.className = 'ink' + (cls ? ' ' + cls : ''); s.setAttribute('aria-hidden', 'true'); s.append(...kids); return s; };
  const pic = (name, { wash = false, cls = '' } = {}) => box(cls, img(url(name, wash)));
  // the first wash and the finished picture on top of each other; clear runs from 0 (only the wash) to 1 (finished)
  function pair(name, from, to = from, cls = '') {
    const a = img(url(name, true)), b = img(url(name)), s = box('pair ' + cls, a, b);
    s.clear = k => { a.style.opacity = k < 1 ? 1 : 0; b.style.opacity = k; };
    s.clear(still ? to : from); if (!still && to !== from) requestAnimationFrame(() => requestAnimationFrame(() => s.clear(to))); return s;
  }
  // ink running into wet paper: a soft uneven front travels out from the middle and uncovers the picture
  function front(n) {
    const g = Array.from({ length: 81 }, Math.random), at = (x, y) => { const i = Math.min(7, x | 0), j = Math.min(7, y | 0), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), q = (a, b) => g[b * 9 + a]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; };
    const T = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = Math.abs(x / (n - 1) - .5) * 2, v = (y / (n - 1) - .5) * 2; T[y * n + x] = Math.min(1, Math.hypot(u, v) * .62 + (at(u * 7.9, (v + 1) * 3.9) - .5) * .55 + .12); } return T;
  }
  function spread(s, ms = 3400) {
    const i = s.querySelector('img'); if (still || !i || !i.decode) return;
    const run = async () => {
      try { await i.decode(); } catch { return show(); }
      const N = 480, n = 72, c = document.createElement('canvas'), q = c.getContext('2d'), m = document.createElement('canvas'), k = m.getContext('2d'); c.width = c.height = N; m.width = m.height = n;
      const T = front(n), D = k.createImageData(n, n); s.append(c); let t0 = null;
      const step = t => { t0 ??= t; const p = Math.min(1, (t - t0) / ms), e = (1 - (1 - p) ** 1.5) * 1.3; for (let j = 0; j < T.length; j++) { const a = Math.max(0, Math.min(1, (e - T[j]) / .26)); D.data[j * 4 + 3] = 255 * a * a * (3 - 2 * a); } k.putImageData(D, 0, 0);
        q.globalCompositeOperation = 'copy'; q.drawImage(i, 0, 0, N, N); q.globalCompositeOperation = 'destination-in'; q.imageSmoothingQuality = 'high'; q.drawImage(m, 0, 0, N, N); if (p < 1 && s.isConnected) requestAnimationFrame(step); else { c.remove(); show(); } };
      requestAnimationFrame(step);
    };
    const show = () => { i.style.opacity = ''; };
    i.style.opacity = 0; if (!self.IntersectionObserver) return run();
    const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); run(); } }, { threshold: .25 }); o.observe(s);
  }
  // for the picture people keep: read the file as data, so the canvas can still be saved
  async function bitmap(name) { try { const r = await fetch(url(name)), b = await r.blob(), i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); return i; } catch { return null; } }
  return { pic, pair, spread, bitmap, url, of: id => OF[id] || 'sheep' };
})();
if (typeof module !== 'undefined') module.exports = Ink;
