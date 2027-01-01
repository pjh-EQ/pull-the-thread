"""The guitar loop in audio/, worked out from nothing: no recording, no sample, no one else's riff.

    python3 tools/guitar/make.py OUT_FOLDER      (numpy, scipy and ffmpeg)

Four takes of one grunge rhythm part, each through its own fuzz pedal, amplifier and speaker box, plus a dirty bass,
all in one room. The song is four bars at 84 beats a minute: D, F sharp, C, G, all power chords."""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, resample_poly, sosfilt

SR, BPM, BARS = 48000, 84, 4
S16 = 60 / BPM / 4
LOOP = round(BARS * 16 * S16 * SR)
ROOT = [0, 4, -2, 5]                       # steps above low D
# [sixteenth, stroke, how hard]: every chord rings until the next one takes its strings. u is a light upstroke, brushed on the way back
BAR = [(0, 'o', 1.), (5, 'u', .42), (6, 'o', .86), (11, 'u', .38), (12, 'o', .78), (14, 'o', .68)]
TURN = [(0, 'o', .95), (6, 'o', .9), (10, 'u', .45), (12, 'o', .8), (15, 'u', .5)]
hz = lambda s: 73.416 * 2 ** (s / 12)
sos = lambda x, f, kind, n=2: sosfilt(butter(n, f, kind, fs=SR, output='sos'), x)


def string(f, sec, R, t60=5., dull=.25, pick=.13, cents=0.):
    """One steel string: a scrape of the pick going round a loop that slowly loses its edge."""
    f = f * 2 ** (cents / 1200); n = round(sec * SR); d = SR / f; N = int(d - dull - .5); fr = d - dull - N
    h = np.convolve([1 - dull, dull], [1 - fr, fr]) * .001 ** (1 / (f * t60)); a = np.zeros(N + 4); a[0] = 1; a[N:N + len(h)] -= h
    e = np.zeros(n); m = min(n, int(d)); e[:m] = R.normal(size=m); e = lfilter([.55], [1, -.45], e); k = max(1, int(d * pick)); e[k:] -= .9 * e[:-k].copy()
    y = lfilter([1], a, e); k = max(1, int(d * .21)); y[k:] -= .7 * y[:-k].copy()                # where the pickup sits
    t = np.arange(n) / SR; bend = 14 * np.exp(-t / .06) + 2.5 * np.sin(2 * np.pi * (4.6 * t + R.random())) * np.minimum(1, t / .5)   # a hard-hit string starts sharp
    y = np.interp(np.cumsum(2 ** (bend / 1200)) - 1, np.arange(n), y); c = np.zeros(n); q = round(.004 * SR); c[:q] = R.normal(size=q) * np.hanning(q)
    rise = np.minimum(1, t / R.uniform(.004, .011)); lift = np.clip((sec - t) / R.uniform(.11, .19), 0, 1)                      # the pick slips off, and later the finger lifts: nothing starts or stops dead
    return (y / (np.abs(y).max() + 1e-9) + .22 * c) * np.sin(np.pi / 2 * rise) ** 2 * (.5 - .5 * np.cos(np.pi * lift))


def part(seed, loose=.007):
    """One take of the whole loop, as played: late here, early there. What rings past the end comes back in at the start."""
    R = np.random.default_rng(seed); out = np.zeros(LOOP); off = R.uniform(-7, 7)
    hits = [(b * 16 + k, root, how, v) for b, root in enumerate(ROOT) for k, how, v in (TURN if b % 2 else BAR)]
    for i, (k16, root, how, v) in enumerate(hits):
        gap = (hits[i + 1][0] if i + 1 < len(hits) else BARS * 16) - k16; at = k16 * S16 + R.normal(0, loose); v *= R.uniform(.88, 1.08); strings = [root, root + 7, root + 12]; spread = R.uniform(.011, .021) if how == 'o' else R.uniform(.006, .01)
        for j, st in enumerate(strings[::-1] if how == 'u' else strings):
            if how == 'u' and st == root: continue                                                # an upstroke seldom reaches the lowest string
            sec = gap * S16 + R.uniform(.1, .17); y = string(hz(st), sec, R, R.uniform(3.2, 4.6), .3 + .25 * (1 - v), R.uniform(.11, .2), off + R.uniform(-4, 4))
            k = (round((at + .006 + j * spread) * SR) + np.arange(len(y))) % LOOP; np.add.at(out, k, y * v * (1 if st == root else .82))
    return out


def box(seed, ripple=3.):
    """A twelve-inch speaker with a microphone on it: no deep bass, a thump near 130 Hz, a bark at 2 to 3 kHz, nothing much above 5."""
    n = 4096; f = np.fft.rfftfreq(n, 1 / SR); R = np.random.default_rng(seed)
    x = [20, 45, 75, 105, 140, 220, 400, 650, 1000, 1500, 2200, 3000, 3800, 4700, 5600, 7000, 10000, 24000]; y = [-50, -22, 0, 9, 10, 8, 4, 0, -2, -1, 1, 2, -1, -6, -14, -27, -46, -70]
    g = np.interp(np.log(np.maximum(f, 10)), np.log(x), y); p = np.logspace(np.log10(150), np.log10(7000), 26); g += np.interp(np.log(np.maximum(f, 10)), np.log(p), R.uniform(-ripple, ripple, 26))
    c = np.fft.irfft(np.log(10 ** (g / 20)), n); w = np.zeros(n); w[0] = w[n // 2] = 1; w[1:n // 2] = 2                       # shortest response with that colour
    return np.fft.irfft(np.exp(np.fft.rfft(c * w)), n)[:2048] * np.hanning(4096)[2048:]


def follow(x, up, down):
    """How loud it is from moment to moment: quick to rise, slow to fall."""
    e = np.abs(x); n = SR // 400; m = e[:len(e) // n * n].reshape(-1, n).max(1); o = np.empty(len(m)); v = m[0]; a, b = np.exp(-1 / (400 * up)), np.exp(-1 / (400 * down))
    for i, z in enumerate(m): v = (a if z > v else b) * v + (1 - (a if z > v else b)) * z; o[i] = v
    return np.interp(np.arange(len(x)), np.arange(len(o)) * n + n / 2, o)


def amp(x, seed, gain=1., every=None):
    """A fuzz pedal into a loud valve amplifier. Valves bend a wave before they flatten it, and give back more when they are hit harder."""
    R = np.random.default_rng(seed); x = x / np.abs(x).max() + np.resize(R.normal(0, .0003, every or len(x)), len(x)); x = sos(x, 80, 'high'); x = x + .8 * sos(x, [400, 1300], 'band', 1); hand = follow(x, .012, .16); hand /= np.quantile(hand, .98)
    u = resample_poly(x, 8, 1); f8 = lambda v, f, k: sosfilt(butter(1, f, k, fs=SR * 8, output='sos'), v); soft = lambda v, k: v / (1 + np.abs(v) ** k) ** (1 / k)
    u = soft(20 * gain * u + .12, 1.6); u = f8(f8(u, 110, 'high'), 3000, 'low'); u = soft(4.2 * u + .3 * np.abs(u), 2.2); u = f8(f8(u, 65, 'high'), 5200, 'low'); u = soft(1.5 * u - .18 * u ** 2, 2.5)
    y = resample_poly(u, 1, 8); y = .8 * y + .35 * sos(x, 3200, 'low')                             # some of the plain string comes through underneath
    y = y * np.clip(hand, 0, 1.3) ** .6; y = y - .35 * sos(y, [420, 900], 'band', 1)                # so the sound swells and dies with the strings
    return fftconvolve(y, box(seed))[:len(x)]


def room(l, r, near=.2, far=.2):
    """Two rooms at once: the boards and walls around the amplifiers, and a longer, darker tail behind them."""
    R = np.random.default_rng(9); out = []
    def tail(sec, wait, half, dark):
        n = round(sec * SR); t = np.arange(n) / SR; h = R.normal(size=n) * np.exp(-t * 6.9 / half); w = round(wait * SR); h[:w] = 0; h[w:] *= np.minimum(1, np.arange(n - w) / (.012 * SR)); h = sos(sos(h, dark, 'low'), 200, 'high'); return h / np.sqrt((h ** 2).sum())
    for ch, other in ((l, r), (r, l)):
        out.append(ch + near * fftconvolve(ch * .75 + other * .45, tail(.5, .007, .42, 4800))[:len(ch)] + far * fftconvolve(ch * .55 + other * .55, tail(2.2, .024, 1.7, 2600))[:len(ch)])
    return out


def bass(pattern, n):
    R = np.random.default_rng(77); out = np.zeros(n)
    for at, st, sec in pattern:
        y = string(hz(st if st < 0 else st - 12), sec, R, 4, .5, .2); k = (round(at * SR) + np.arange(len(y))) % n; np.add.at(out, k, y)
    return out


def dirty_bass(x):
    x = x / np.abs(x).max(); return .62 * np.tanh(1.6 * sos(x, 260, 'low')) + .2 * sos(np.tanh(7 * sos(x, 200, 'high')), [300, 1900], 'band', 1)


def mix(g, low):
    rms = lambda v: v / np.sqrt((v ** 2).mean()); g = [rms(x) for x in g]; l = g[0] + .55 * g[2] + .12 * g[3]; r = g[1] + .55 * g[3] + .12 * g[2]; l, r = room(l, r); m = .7 * rms(low)
    o = np.stack([l + m, r + m]); o = sos(o, 42, 'high'); o = o / np.sqrt((o ** 2).mean()) * .2; o = o / (1 + np.abs(o) ** 3) ** (1 / 3) ; return o


def build():
    three = lambda x: np.tile(x, 3); takes = [part(s) for s in (11, 23, 37, 53)]; gains = (1, 1.15, .7, .8)
    g = [amp(three(t), 100 + i, gains[i], LOOP) for i, t in enumerate(takes)]
    low = bass([((b * 16 + s) * S16, r, ln * S16) for b, r in enumerate(ROOT) for s, ln in ((0, 6.3), (6, 6.3), (12, 4.3))], LOOP); loop = mix(g, dirty_bass(three(low)))
    n = round(5.5 * SR); end = []
    for i in range(4):
        R = np.random.default_rng(200 + i); x = np.zeros(n); off = R.uniform(-7, 7)
        for j, s in enumerate((0, 7, 12, 19, 24)): y = string(hz(s), 5.3, R, 9, .24, .14, off); k = round((.004 + j * .024 + R.uniform(0, .006)) * SR); x[k:k + len(y)] += y[:n - k]
        end.append(amp(x, 100 + i, gains[i]))
    e = mix(end, dirty_bass(bass([(.004, 0, 5.3)], n))); e *= np.minimum(1, np.linspace(5.5, 0, n) / 3.6) ** 1.4
    return loop, e


def save(x, path, rate='160k'):
    x = (np.clip(x, -1, 1).T * 32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', rate, '-map_metadata', '-1', str(path)], input=x, check=True)


if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else 'audio'); out.mkdir(parents=True, exist_ok=True); loop, end = build()
    # one second before, the loop, one second after: a player that repeats from second 1 for one loop's length never meets a gap
    save(loop[:, LOOP - SR:2 * LOOP + SR], out / 'loop.mp3'); save(end, out / 'end.mp3'); np.savez(out / 'raw.npz', loop=loop, end=end) if '--raw' in sys.argv else None
    print(f'loop {LOOP / SR:.4f} seconds')
