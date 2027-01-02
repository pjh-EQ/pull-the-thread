"""Builds the guitar on the page from strums that Peter Jin Hong played on an electric guitar on January 1, 2027.
strums/ holds twelve of them, four each of D, F sharp and C, cut from one recording and otherwise untouched. Each is only sped up
or slowed down to its note, then laid on the beat in the rhythm of make.py. The G is played by the F sharp strums, the same hand
shape, because a second string rang through every G in the recording and two notes that clash turn to mud in a distorted amplifier.
Then: one warm valve amplifier, a speaker that lets nothing fizzy through, a big room, and a soft clean bass. No limiter.
Two things Peter heard in the first mix are fixed here: a fuzzy bass that whined above 5 kHz, and a tone control that thinned the middle.
    python3 tools/guitar/played.py [folder]"""
import json, subprocess, sys
from fractions import Fraction
from pathlib import Path
import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, welch
import make as M

SR, L, S, sos, HERE = M.SR, M.LOOP, M.S16, M.sos, Path(__file__).parent
rms = lambda v: v / np.sqrt((v ** 2).mean())
CHORDS, ROOT = ('d5', 'fs5', 'c5', 'g5'), {'d5': 146.83, 'fs5': 92.50, 'c5': 130.81, 'g5': 98.0}
TAKES = ((0, 1, 2, 3), (2, 3, 0, 1), (2, 3, 0, 1), (0, 1, 2, 3))      # four layers: two players, left and right, each doubled
PARTIAL, WANT = np.array([1, 1.5, 2, 3, 4, 4.5, 5, 6, 7.5, 8, 9, 10, 12]), np.array([1, -3, -3, -6, -9, -10, -11, -13, -15, -16, -17, -18, -20.])
FIFTH = {'d5': (99, 7), 'fs5': (4, 0), 'c5': (99, 0)}                  # how far the fifth may be lifted, and how far it is held back
SPEAKER = [(20, -45), (60, -10), (90, 0), (130, 4), (220, 4), (350, 3), (600, 2), (1000, 0), (1700, -2), (2600, -3), (3400, -7), (4500, -16), (6000, -30), (10000, -55), (24000, -80)]
KNOBS = [113, 226, 452, 894, 1768, 3536, 7071.], (-9, -3.5, -5.5, -8, -11.5, -17, -33)      # the balance from low to high, set by seven wide controls
G4 = 1.25                                                              # brings the fourth chord level with the other three


def strums():
    """Every strum at the pitch it should have, with its chord in balance. The phone kept mostly one note of each chord."""
    was = json.loads((HERE / 'strums' / 'pitch.json').read_text()); out = {}
    def load(name):
        return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(HERE / 'strums' / f'{name}.flac'), '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
    def tune(y, ratio):
        f = Fraction(1 / ratio).limit_denominator(400); y = resample_poly(y, f.numerator, f.denominator); e = int(.004 * SR); y[:e] *= np.linspace(0, 1, e); return y / np.sqrt((y[SR // 10:] ** 2).mean())
    def body(y, shape, r, cap=22):
        n = len(y); P = 4 * SR; f = np.fft.rfftfreq(P, 1 / SR); A = np.abs(np.fft.rfft(y * np.hanning(n), P)); lv = np.array([20 * np.log10(A[(f > r * k * .97) & (f < r * k * 1.03)].max() + 1e-9) for k in PARTIAL])
        g = np.clip(WANT + np.sort(lv[:4])[-2:].mean() - lv, -24, cap); g[1] = min(g[1], FIFTH[shape][0]) - FIFTH[shape][1]; g = np.convolve(np.r_[g[0], g, g[-1]], [.05, .9, .05], 'valid')
        G = np.interp(np.log(np.maximum(f, 20)), np.log(r * np.r_[.5, .78, .9, 1.1, 1.4, 1.6, 1.9, PARTIAL[2:]]), np.r_[g[0] - 24, g[0] - 18, g[0], g[0], g[1], g[1], g[2], g[2:]], right=g[-1] * .7); G -= np.maximum(0, 12 * np.log2(np.maximum(f, 1) / 5000))
        return np.fft.irfft(np.fft.rfft(y, P) * 10 ** (G / 20), P)[:n]
    for c in CHORDS:
        shape = 'fs5' if c == 'g5' else c; out[c] = [body(tune(load(k), ROOT[c] / hz), shape, ROOT[c]) for k, hz in was.items() if k.startswith(shape)]
    return out


def ring(y, n, R):
    """Lets a strum ring for n samples. Where it was cut short, its steady part goes round again, joined where the waves line up."""
    X = round(.09 * SR); y = y[:len(y) - round(.03 * SR)]
    while len(y) < n + X:
        tail = y[-X:]; lo, hi = round(.16 * SR), max(round(.16 * SR) + 1, min(len(y) - 2 * X, round(.16 * SR) + round(R.uniform(.08, .16) * SR)))
        src = y[lo:hi + X]; dot = np.correlate(src, tail, 'valid'); en = np.sqrt(np.convolve(src ** 2, np.ones(X), 'valid')) + 1e-9; k = lo + int((dot / en).argmax())
        w = .5 - .5 * np.cos(np.pi * np.arange(X) / X); y = np.r_[y[:-X], tail * (1 - w) + y[k:k + X] * w, y[k + X:]]
    return y[:n]


def strum(y, n, v, R, up=False):
    """One strum at one loudness. The phone evened the sound out, so the fade of a struck string is put back."""
    y = ring(y, n, R); y = y / np.sqrt((y[:SR // 2] ** 2).mean()); t = np.arange(n) / SR
    y = y * (.7 + .3 * np.exp(-t / .12)) * .5 ** (t / 1.5) * np.minimum(1, t / .007) * (.5 - .5 * np.cos(np.pi * np.clip((n / SR - t) / R.uniform(.14, .2), 0, 1)))
    return v * (sos(y, 170, 'high', 1) * .9 if up else y)


def part(ST, take, seed):
    """One layer, as two tracks: the first three chords, and the fourth on its own, so no chord rings into it inside the amplifier."""
    R = np.random.default_rng(seed); out = np.zeros((2, L)); h = 0
    hits = [(b * 16 + k, c, how, v) for b, c in enumerate(CHORDS) for k, how, v in (M.TURN if b % 2 else M.BAR)]
    for j, (k16, c, how, v) in enumerate(hits):
        n = round((((hits[j + 1][0] if j + 1 < len(hits) else 64) - k16) * S + R.uniform(.13, .19)) * SR); up = how == 'u'
        if k16 % 16 == 0: h = 0
        i = TAKES[take][(h if not up else 2 + h) % 4]; h += not up; k = (round((k16 * S + R.normal(0, .007) - .006) * SR) + np.arange(n)) % L
        np.add.at(out[int(c == 'g5')], k, strum(ST[c][i], n, v * R.uniform(.92, 1.06), R, up))
    return out


def speaker(seed):
    n = 4096; f = np.fft.rfftfreq(n, 1 / SR); R = np.random.default_rng(seed); lf = np.log(np.maximum(f, 10)); x, y = zip(*SPEAKER); g = np.interp(lf, np.log(x), y)
    p = np.logspace(np.log10(150), np.log10(4000), 14); g += np.interp(lf, np.log(p), R.uniform(-1.2, 1.2, 14)); c = np.fft.irfft(np.log(10 ** (g / 20)), n); w = np.zeros(n); w[0] = w[n // 2] = 1; w[1:n // 2] = 2
    return np.fft.irfft(np.exp(np.fft.rfft(c * w)), n)[:2048] * np.hanning(4096)[2048:]


def amp(x, K, i):
    """Two valve stages, worked out at eight times the rate so that bending the wave adds no false notes. K holds the settings, so every track gets the same drive."""
    soft = lambda v: v / (1 + np.abs(v) ** 1.5) ** (1 / 1.5); f8 = lambda v, f, k, o=1: sosfilt(butter(o, f, k, fs=SR * 8, output='sos'), v)
    x = sos(x, 80, 'high') + 1.6 * sos(x, 450, 'high', 1); x = x / K.setdefault('in', np.quantile(np.abs(x), .999)); hand = M.follow(x, .006, .2); hand = hand / K.setdefault('hand', np.quantile(hand, .97))
    u = resample_poly(sos(x, 75, 'high'), 8, 1); u = soft(7 * (1, 1.12, .8, .9)[i] * u + .15); u = f8(f8(u, 60, 'high'), 4500, 'low'); u = f8(soft(2.2 * u - .1), 50, 'high'); y = resample_poly(f8(u, 6000, 'low', 2), 1, 8)[:len(x)]
    y = (y / K.setdefault('wet', y.std()) + .25 * x / K.setdefault('dry', x.std())) * np.clip(hand, 0, 1.25) ** .45; y = fftconvolve(y, speaker(100 + i))[:len(x)]; return y / K.setdefault('out', np.sqrt((y ** 2).mean()))


def knobs(g, at=None):
    at_hz, want = KNOBS
    if at is None:
        f, P = welch(np.stack([x[L:2 * L] for x in g]), SR, nperseg=8192); P = P.mean(0); e = [80, 160, 320, 640, 1250, 2500, 5000, 10000]
        at = np.clip(np.array(want) - 10 * np.log10([P[(f >= a) & (f < b)].sum() / P.sum() for a, b in zip(e, e[1:])]), -9, 12)
    F = np.fft.rfftfreq(len(g[0]), 1 / SR); G = np.interp(np.log(np.maximum(F, 20)), np.log(at_hz), at); return at, [np.fft.irfft(np.fft.rfft(x) * 10 ** (G / 20), len(x)) for x in g]


def room(l, r):
    """Boards and walls close by, a long dark tail, and two soft echoes on the beat."""
    R = np.random.default_rng(9); d = round(S * SR * .75); out = []
    def tail(sec, wait, half):
        n = round(sec * SR); t = np.arange(n) / SR; h = R.normal(size=n) * np.exp(-t * 6.9 / half); w = round(wait * SR); h[:w] = 0; h[w:] *= np.minimum(1, np.arange(n - w) / (.01 * SR)); h = sos(sos(h, 3000, 'low'), 130, 'high', 1); return h / np.sqrt((h ** 2).sum())
    for ch, o in ((l, r), (r, l)):
        m = .5 * ch + .5 * o; e = sos(np.r_[np.zeros(d), m][:len(ch)], 2600, 'low'); e2 = np.r_[np.zeros(2 * d), m][:len(ch)] * .4; send = .7 * ch + .4 * o + .22 * (e + e2)
        out.append(ch + .22 * (e + sos(e2, 1900, 'low')) + .3 * fftconvolve(send, tail(.5, .006, .4))[:len(ch)] + .42 * fftconvolve(send, tail(2.1 * 1.3, .022, 2.1))[:len(ch)])
    return np.stack(out)


def bass(pattern, n, rounds):
    x = np.tile(M.bass(pattern, n), rounds); return rms(sos(np.tanh(1.8 * sos(x / np.abs(x).max(), 350, 'low')), 700, 'low', 2))


def mix(g, low):
    l, r = g[0] + .16 * g[1] + .35 * g[2], g[1] + .16 * g[0] + .35 * g[3]; k = np.sqrt((l ** 2).mean()); return sos(room(l / k, r / k) + .34 * low, 45, 'high')


def build():
    ST = strums(); g = []
    for i in range(4):
        a, b = part(ST, i, 310 + i); K = {}; a, b = np.tile(a, 3), np.tile(b, 3); amp(a + b, K, i); g.append(amp(a, K, i) + G4 * amp(b, K, i))
    at, g = knobs(g); loop = mix(g, bass([((b * 16 + s) * S, r, ln * S) for b, r in enumerate(M.ROOT) for s, ln in ((0, 6.3), (6, 6.3), (12, 4.3))], L, 3)); n = round(6.5 * SR); end = []
    for i in range(4):
        R = np.random.default_rng(400 + i); x = np.zeros(n); y = strum(ST['d5'][TAKES[i][0]], round(4.6 * SR), 1, R); k = round(R.uniform(.002, .012) * SR); x[k:k + len(y)] += y; end.append(amp(x, {}, i))
    e = mix(knobs(end, at)[1], bass([(.004, 0, 4.8)], n, 1)); f = round(1.2 * SR); e[:, -f:] *= np.linspace(1, 0, f) ** 2; return loop, e


if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else 'audio'); out.mkdir(parents=True, exist_ok=True); loop, end = build()
    end *= .95 * loop[:, L:2 * L].std() / end[:, :SR].std(); up = round(.428571 * SR); land = round(24 * SR) - up - 2 * L
    # The file the page plays: the last .43 seconds of a round, two whole rounds, then the first chord landing again.
    take = np.concatenate([loop[:, L - up:2 * L], loop[:, L:2 * L], .67 * end[:, :land] + .3 * loop[:, L:L + land] * np.linspace(1, 0, land)], 1); e = round(.03 * SR); take[:, :e] *= np.linspace(0, 1, e); take[:, -e:] *= np.linspace(1, 0, e)
    top = .84 / max(np.abs(take).max(), np.abs(end).max()); M.save(take * top, out / 'loop.mp3', '192k'); M.save(end * top, out / 'end.mp3', '192k')
    if '--raw' in sys.argv: np.savez(out / 'raw.npz', loop=loop, end=end, top=top)
    print(f'loop {L / SR:.4f} seconds, from 12 recorded strums')
