/* knit.js: draws a hand-knitted sweater on a canvas, stitch by stitch, and unravels it.
   Nothing here knows about quotes or sources. A sweater is a grid of stitches:
   Knit.design(spec) -> grid, new Knit.Sweater(canvas, grid).progress = 0 (whole) .. 1 (only yarn left). */
const Knit = (() => {
  const COLS = 84, ROWS = 76, RATIO = 0.86; // a stitch is a little wider than it is tall
  const WOOL = {
    oat: { base: '#ded9cd', ink: '#3f434a', mid: '#a49d8c' },
    coal: { base: '#41454c', ink: '#e6e2d8', mid: '#8b8f95' },
    stone: { base: '#a9a9a5', ink: '#2b2e33', mid: '#e3e0d8' },
    sand: { base: '#c6bca8', ink: '#35383d', mid: '#f0ece2' }
  };
  // 5 by 7 letters, seven rows each, one bit per stitch
  const F = {
    A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f',
    F: '1f10101e101010', G: '0e11101711110f', H: '1111111f111111', I: '0e04040404040e', J: '0702020202120c',
    K: '11121418141211', L: '1010101010101f', M: '111b1515111111', N: '11191513111111', O: '0e11111111110e',
    P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404',
    U: '1111111111110e', V: '11111111110a04', W: '11111115151b11', X: '11110a040a1111', Y: '11110a04040404', Z: '1f01020408101f',
    0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202', 5: '1f101e0101110e',
    6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c', '?': '0e110102040004', "'": '04040800000000', '-': '0000001f000000', '&': '0c12140815120d'
  };
  const MOTIF = { // # = pattern wool, o = accent wool, w = white. Pairs look at each other
    sheep: [
      '....ooo.ooo....',
      '..ooooooooooo..',
      '.ooooooooooooo.',
      '.ooooooooooooo.',
      'ooo#########ooo',
      'oo.#w#####w#.oo',
      'ooo.#######.ooo',
      'oooo#######oooo',
      '.oooo#####oooo.',
      'ooooooooooooooo',
      'ooooooooooooooo',
      '.ooooooooooooo.',
      '..ooooooooooo..',
      '....##...##....',
      '....##...##....'
    ],
    monkey: [
      '....#######......',
      '...#########.....',
      '..###########....',
      '.##ooo###ooo##...',
      '#o#ooooooooo#o#..',
      '#o#o#ooooo#o#o#..',
      '.##ooooooooo##...',
      '..##ooo#ooo##....',
      '..###ooooo###....',
      '..###########....',
      '.#############...',
      '.#############.##',
      '.#############..#',
      '.#############..#',
      '.################',
      '..###########....'
    ],
    pigeon: [
      '....####........',
      '...######.......',
      '####w####.......',
      '.########.......',
      '..#######.......',
      '..########......',
      '..##########....',
      '..#####ooo####..',
      '..######ooooo###',
      '..#######ooooooo',
      '...###########..',
      '....########....',
      '......#..#......',
      '......#..#......',
      '.....##.##......'
    ],
    frog: [
      '...###.....###...',
      '..#####...#####..',
      '..##w#######w##..',
      '..##w#######w##..',
      '..#############..',
      '.###############.',
      '.###w#######w###.',
      '.####wwwwwww####.',
      '.###############.',
      '#################',
      '#################',
      '####w#######w####',
      '####w#######w####',
      '.###############.'
    ],
    rat: [
      '.ooo.......ooo...',
      'ooooo.....ooooo..',
      'ooooo#####ooooo..',
      '.ooo#######ooo...',
      '...#########.....',
      '...##w###w##.....',
      '..###########....',
      '..#####o#####....',
      '..###########....',
      '..###########....',
      '.#############...',
      '.#############..o',
      '.#############..o',
      '.#############..o',
      '..###########ooo.'
    ],
    panda: [
      '.##.........##.',
      '####ooooooo####',
      '####ooooooo####',
      '.ooooooooooooo.',
      '.oo##ooooo##oo.',
      '.oo##ooooo##oo.',
      '.oo##ooooo##oo.',
      '.oooooo#oooooo.',
      'ooooooooooooooo',
      'ooooooooooooooo',
      '####ooooooo####',
      '#####ooooo#####',
      '.####ooooo####.',
      'ooooooooooooooo',
      'ooooooooooooooo',
      '.ooooooooooooo.'
    ],
    zebra: [
      '..oo..##..oo..',
      '..oo..##..oo..',
      '..oooooooooo..',
      '..##oo##oo##..',
      '..oooooooooo..',
      '..oo#oooo#oo..',
      '..oooooooooo..',
      '..ooo####ooo..',
      '.oooo####oooo.',
      '.oooooooooooo.',
      '.####oooo####.',
      '.oooooooooooo.',
      '.####oooo####.',
      '.oooooooooooo.',
      '..oooooooooo..'
    ],
    friends: [
      '.....##.................',
      '..########..............',
      '..########..............',
      '.##########....######...',
      '..oooooooo...#########..',
      '..o#oooo#o...#########..',
      '..oooooooo....ooooooo...',
      '..oooooooo....o#ooo#o...',
      '.##########...ooooooo...',
      '.##########...ooooooo...',
      '.##########..wwwwwwwww..',
      '############.wwwwwwwww..',
      '############wwwwwwwwwww.',
      '############wwwwwwwwwww.',
      '############wwwwwwwwwww.',
      '.##########..wwwwwwwww..'
    ],
    cat: [
      '.#........#.....',
      '.##......##.....',
      '.###....###.....',
      '.##########.....',
      '.##########.....',
      '.##w####w##.....',
      '.##w####w##.....',
      '.##########.....',
      '.####oo####.....',
      '.##########.....',
      '############..##',
      '############...#',
      '############...#',
      '############..##',
      '##############..',
      '.##########.....'
    ],
    city: [
      '.......#..............##.##...',
      '.......#............##..#..##.',
      '......###..........#..#####..#',
      '......###............#..#..#..',
      '..###.###.###.......#..##...#.',
      '..#.#.#.#.#.#..........#......',
      '..###.###.###..........#......',
      '#.#.#.#.#.#.#.##......##......',
      '#.###.###.###.##......##......',
      '#.#.#.#.#.#.#.##.....##.......',
      '#.###.###.###.##.....##.......',
      '##############################'
    ],
    yarn: [
      '......#####.......',
      '....#########.....',
      '...##.##.####.#...',
      '..##.##.##.##.##..',
      '..#.##.##.##.###..',
      '.#.##.##.##.#####.',
      '.###.##.##.##.###.',
      '.##.##.##.##.##.#.',
      '..###.##.##.##.#..',
      '..##.##.##.##.##..',
      '...#######.####...',
      '.....########.....',
      '.............###..',
      '................##'
    ]
  };
  const rowsOf = ch => { const h = F[ch]; if (!h) return null; return h.match(/../g).map(x => parseInt(x, 16)); };

  const neck = y => 32 + [0, 0, 0, .3, .8, 1.6, 2.8, 4.6, 7][y] || 99;
  function inside(x, y) { // the sweater's outline, in stitches
    const m = x < COLS / 2 ? x : COLS - 1 - x; // mirror
    if (y >= 2 && m >= 15) { // body, with a round neck
      const shoulder = y < 9 ? 27 - (y - 2) * 1.8 : 15;
      if (m >= shoulder) return !(y < 9 && m >= neck(y));
    }
    if (y >= 5 && y < 66) { // sleeve
      const L = y < 16 ? 23 - (y - 5) * 1.9 : Math.max(0, 2 - (y - 16) * 0.12), R = y < 20 ? 15 : 12.4 - (y - 20) * 0.02;
      return m >= L && m <= R;
    }
    return false;
  }
  const clean = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9?'& -]/g, '');
  function wordsFrom(text) { // up to three short lines a sweater can carry
    const skip = new Set('THE A AN OF TO IN IS ARE WAS WERE AND OR THAT IT YOU YOUR IF BUT FOR ON WITH AS BE HAS HAVE THEY THEIR WE I AT BY FROM THIS NOT ITS'.split(' '));
    const all = clean(text).split(/[\s-]+/).filter(Boolean), good = all.filter(w => !skip.has(w) && w.length > 2);
    const out = [...new Set(good.length ? good : all)].map(w => w.slice(0, 9)).slice(0, 2);
    return out.length ? out : ['WHO', 'SAID?'];
  }
  function design({ words = [], motif = 'yarn', wool = 'oat' } = {}) {
    const g = Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLS }, (_, x) => inside(x, y) ? 0 : -1));
    const put = (x, y, v) => { if (g[y] && g[y][x] >= 0) g[y][x] = v; };
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { // bands and ribbing
      if (g[y][x] < 0) continue;
      const m = x < COLS / 2 ? x : COLS - 1 - x, body = m >= 15;
      const rib = (body && y >= 70) || (!body && y >= 61) || (body && y < 12 && m >= neck(Math.min(8, Math.max(2, y - 3))) - (y < 5 ? 3 : 0));
      if (rib) { if (x % 2) g[y][x] = 3; continue; }
      const zig = (y0) => { const k = (x + 3) % 6, d = k < 3 ? k : 6 - k; return y === y0 + d; };
      if (zig(14) || zig(64)) g[y][x] = 1; else if (y === 13 || y === 18 || (body && (y === 62 || y === 69))) g[y][x] = 2;
      else if (!body && (zig(36) || zig(40))) g[y][x] = y < 41 ? 1 : 2;
    }
    const art = MOTIF[motif] || MOTIF.yarn, w = art[0].length, n = motif === 'friends' ? 1 : Math.min(2, Math.max(1, Math.floor((54 + 3) / (w + 3)))), gap = n > 1 ? Math.min(9, 57 - n * w) : 0, tone = { o: 2, w: wool === 'coal' ? 1 : wool === 'oat' ? 0 : 2 };
    const total = n * w + (n - 1) * gap, x0 = Math.round(42 - total / 2);
    const lines = (words.length ? words : ['?']).slice(0, 3).map(s => clean(s).slice(0, 9));
    const blockH = art.length + 4 + lines.length * 9 - 2, top = Math.max(21, 21 + Math.round((40 - blockH) / 2));
    for (let i = 0; i < n; i++) art.forEach((r, yy) => (i % 2 ? [...r].reverse() : [...r]).forEach((c, xx) => { if (c !== '.') put(x0 + i * (w + gap) + xx, top + yy, tone[c] ?? 1); }));
    lines.forEach((s, li) => {
      const wd = s.length * 6 - 1, sx = Math.round(42 - wd / 2), sy = top + art.length + 4 + li * 9;
      [...s].forEach((ch, ci) => { const r = rowsOf(ch); if (r) r.forEach((bits, yy) => { for (let b = 0; b < 5; b++) if (bits >> (4 - b) & 1) put(sx + ci * 6 + b, sy + yy, 1); }); });
    });
    return { g, wool: WOOL[wool] || WOOL.oat };
  }
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  class Sweater {
    constructor(canvas, spec, opts = {}) {
      this.c = canvas; this.x = canvas.getContext('2d'); this.p = 0; this.tail = opts.tail !== false; this.up = false;
      this.make = opts.createCanvas || (() => document.createElement('canvas')); this.set(spec);
    }
    set(spec) {
      Object.assign(this, design(spec)); this.rows = [];
      for (let y = ROWS - 1; y >= 0; y--) { const xs = []; for (let x = 0; x < COLS; x++) if (this.g[y][x] >= 0) xs.push(x); if (xs.length) this.rows.push({ y, xs: (ROWS - y) % 2 ? xs : xs.reverse() }); }
      this.total = this.rows.reduce((a, r) => a + r.xs.length, 0); this.sprites = null;
    }
    size(cssW, dpr = 1) {
      this.w = cssW; this.dpr = dpr; this.s = cssW / COLS; this.h = Math.ceil(this.s * RATIO * ROWS + this.s * 2);
      this.c.width = Math.round(cssW * dpr); this.c.height = Math.round(this.h * dpr); this.sprites = null; this.draw();
    }
    sprite(col, k) { // one knit stitch: two plump strands meeting in a V
      const s = this.s * this.dpr, pad = Math.ceil(s * .6), cv = this.make(); cv.width = Math.ceil(s) + pad * 2; cv.height = Math.ceil(s * RATIO * 1.7) + pad * 2;
      const q = cv.getContext('2d'), base = shade(col, k), W = s, H = s * RATIO;
      q.translate(pad, pad); q.lineCap = 'round';
      for (const side of [0, 1]) {
        const x1 = side ? W * .93 : W * .07, x2 = side ? W * .6 : W * .4;
        q.strokeStyle = shade(col, k * .7); q.lineWidth = W * .47; q.beginPath(); q.moveTo(x1, H * .14); q.lineTo(x2, H * 1.28); q.stroke();
        q.strokeStyle = base; q.lineWidth = W * .38; q.beginPath(); q.moveTo(x1, H * .1); q.lineTo(x2, H * 1.2); q.stroke();
        q.strokeStyle = shade(col, k * 1.13); q.lineWidth = W * .1; q.beginPath(); q.moveTo(x1 - W * .05, H * .16); q.lineTo(x2 - W * .07, H * .98); q.stroke();
      }
      return { cv, pad };
    }
    draw() {
      if (!this.w) return; const { x: q, dpr, s, g, wool } = this;
      if (!this.sprites) { const cs = [wool.base, wool.ink, wool.mid]; this.sprites = cs.map(c => [.95, 1, 1.05].map(k => this.sprite(c, k))); this.sprites.push([.8, .8, .8].map(k => this.sprite(wool.base, k))); }
      q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, this.c.width, this.c.height);
      const gone = Math.round(this.total * Math.min(1, Math.max(0, this.p))); let left = gone, cut = null;
      const S = s * dpr, H = S * RATIO;
      for (let i = this.rows.length - 1; i >= 0; i--) { /* top rows first so lower stitches overlap */ }
      const keep = []; for (const r of this.rows) { if (left >= r.xs.length) { left -= r.xs.length; continue; } const xs = left ? r.xs.slice(left) : r.xs; if (!cut) cut = { y: r.y, x: xs[0], first: gone > 0 }; left = 0; keep.push({ y: r.y, xs }); }
      for (let i = keep.length - 1; i >= 0; i--) { const { y, xs } = keep[i]; for (const x of xs) { const v = g[y][x], sp = this.sprites[v][(x * 7 + y * 13) % 3]; q.drawImage(sp.cv, Math.round(x * S - sp.pad), Math.round(y * H - sp.pad)); } }
      const st = this.c.parentNode; if (st && st.style) { st.style.setProperty('--nape', shade(wool.base, .72)); st.classList.toggle('bare', this.p > .93); st.classList.toggle('whole', this.p < .01); } // the back of the collar, behind the hanger
      this.cut = cut ? { x: (cut.x + .5) * s, y: (cut.y + .7) * s * RATIO } : null;
      if (this.tail && this.cut && gone > 0) this.yarn(q, this.cut.x, this.cut.y);
    }
    yarn(q, x0, y0) { // the freed strand keeps the kinks of the stitches it came from
      const { dpr, s, w, h } = this, x1 = w * .5, y1 = h + 4, n = Math.max(8, Math.round(Math.hypot(x1 - x0, y1 - y0) / (s * 1.1)));
      q.save(); q.scale(dpr, dpr); q.lineJoin = q.lineCap = 'round';
      const path = () => { q.beginPath(); q.moveTo(x0, y0); for (let i = 1; i <= n; i++) { const t = i / n, sag = Math.sin(t * Math.PI) * w * .05 * (x0 < x1 ? -1 : 1); const k = (i % 2 ? 1 : -1) * s * .55 * (1 - t * .5) * (i < n ? 1 : 0); q.lineTo(x0 + (x1 - x0) * ease(t) + sag + k, y0 + (y1 - y0) * t); } };
      const c = this.wool.base; path(); q.strokeStyle = shade(c, .62); q.lineWidth = Math.max(2, s * .62); q.stroke(); path(); q.strokeStyle = c; q.lineWidth = Math.max(1.2, s * .42); q.stroke(); q.restore();
    }
    to(target, ms = 900) { // animate; resolves when done. Honors reduced motion through ms = 0
      cancelAnimationFrame(this.raf); const from = this.p; if (!ms) { this.p = target; this.draw(); return Promise.resolve(); }
      return new Promise(done => { const t0 = performance.now(); const step = now => { const t = Math.min(1, (now - t0) / ms); this.p = from + (target - from) * ease(t); this.draw(); t < 1 ? this.raf = requestAnimationFrame(step) : done(); }; this.raf = requestAnimationFrame(step); });
    }
  }
  return { Sweater, design, wordsFrom, MOTIF, WOOL, COLS, ROWS, RATIO };
})();
if (typeof module !== 'undefined') module.exports = Knit;
