"""Builds the loop on the page from real strums that Peter Jin Hong played on an electric guitar on January 1, 2027.
strums/ holds 32 of them, eight for each chord, cut from one recording, cleaned and tuned. This lays them on the beat in the
same rhythm as make.py, so the playing is real and the changes between chords are on time. Then it turns them up: fuzz,
amplifier, speaker and room come from make.py, and so does a quiet bass underneath, because the recording has no low end.
    python3 tools/guitar/played.py [folder]"""
import subprocess, sys
from pathlib import Path
import numpy as np
import make as M

SR, HERE = M.SR, Path(__file__).parent
CHORDS = ('d5', 'fs5', 'c5', 'g5')
TAKES = ((0, 1, 2, 3), (4, 5, 6, 7), (2, 3, 0, 1), (6, 7, 4, 5))      # the first time through on the left, the second on the right, as two players would
load = lambda p: np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(p), '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
STRUM = {c: [(lambda y: y / np.sqrt((y[SR // 10:] ** 2).mean()))(load(HERE / 'strums' / f'{c}-{i}.flac')) for i in range(1, 9)] for c in CHORDS}


def ring(y, n, R):
    """Lets a strum ring for n samples. Where it was cut short, its steady part goes round again, joined where the waves line up."""
    X = round(.09 * SR); y = y[:len(y) - round(.03 * SR)]
    while len(y) < n + X:
        tail = y[-X:]; lo, hi = round(.16 * SR), max(round(.16 * SR) + 1, min(len(y) - 2 * X, round(.16 * SR) + round(R.uniform(.08, .16) * SR)))
        src = y[lo:hi + X]; dot = np.correlate(src, tail, 'valid'); en = np.sqrt(np.convolve(src ** 2, np.ones(X), 'valid')) + 1e-9; k = lo + int((dot / en).argmax())
        w = .5 - .5 * np.cos(np.pi * np.arange(X) / X); y = np.r_[y[:-X], tail * (1 - w) + y[k:k + X] * w, y[k + X:]]
    return y[:n]


def strum(c, i, n, v, R, up=False, half=1.05):
    """One strum at one loudness. The phone evened the sound out, so the swell and the fade of a struck string are put back."""
    y = ring(STRUM[c][i], n, R); t = np.arange(n) / SR; rise = np.minimum(1, t / (.02 if up else .016))
    y = y * (.62 + .38 * np.exp(-t / .16)) * .5 ** (t / half) * np.sin(np.pi / 2 * rise) ** 2
    lift = np.clip((n / SR - t) / R.uniform(.12, .18), 0, 1); y = y * (.5 - .5 * np.cos(np.pi * lift))
    return v * (M.sos(y, 170, 'high', 1) * .9 if up else y)


def part(take, seed, loose=.008):
    R = np.random.default_rng(seed); out = np.zeros(M.LOOP); S = M.S16
    hits = [(b * 16 + k, c, how, v) for b, c in enumerate(CHORDS) for k, how, v in (M.TURN if b % 2 else M.BAR)]; heavy = light = 0
    for j, (k16, c, how, v) in enumerate(hits):
        gap = (hits[j + 1][0] if j + 1 < len(hits) else M.BARS * 16) - k16; n = round((gap * S + R.uniform(.11, .17)) * SR); up = how == 'u'
        if k16 % 16 == 0: heavy = 0
        i = TAKES[take][(heavy if not up else 2 + heavy) % 4]; heavy += not up
        k = (round((k16 * S + R.normal(0, loose) - .008) * SR) + np.arange(n)) % M.LOOP; np.add.at(out, k, strum(c, i, n, v * R.uniform(.9, 1.07), R, up))
    return out


def loud(x, seed, gain):
    """Pick and string edge first, so the fuzz has something to chew on. Then less boom and more bark than the phone heard."""
    x = M.sos(x, 90, 'high') + 2.2 * M.sos(x, 420, 'high', 1); y = M.amp(x, seed, gain, M.LOOP); f = np.fft.rfftfreq(len(y), 1 / SR)
    g = np.interp(np.log(np.maximum(f, 20)), np.log([20, 90, 150, 240, 340, 520, 900, 1800, 3600, 5000, 7000, 24000]), [0, 0, -5, -8, -5, 0, 4, 7, 7, 4, 0, 0]); return np.fft.irfft(np.fft.rfft(y) * 10 ** (g / 20), len(y))


def mix(g, low, amount=.42):
    rms = lambda v: v / np.sqrt((v ** 2).mean()); g = [rms(x) for x in g]; l = g[0] + .5 * g[2] + .14 * g[3]; r = g[1] + .5 * g[3] + .14 * g[2]; l, r = M.room(l, r); m = amount * rms(low)
    o = M.sos(np.stack([l + m, r + m]), 42, 'high'); o = o / np.sqrt((o ** 2).mean()) * .2; return o / (1 + np.abs(o) ** 3) ** (1 / 3)


def build():
    three = lambda x: np.tile(x, 3); gains = (1.5, 1.7, 1, 1.1)
    takes = [part(i, 310 + i) for i in range(4)]; g = [loud(three(t), 100 + i, gains[i]) for i, t in enumerate(takes)]
    low = M.bass([((b * 16 + s) * M.S16, r, ln * M.S16) for b, r in enumerate(M.ROOT) for s, ln in ((0, 6.3), (6, 6.3), (12, 4.3))], M.LOOP); loop = mix(g, M.dirty_bass(three(low)))
    n = round(5.5 * SR); end = []
    for i in range(4):
        R = np.random.default_rng(400 + i); x = np.zeros(n); y = strum('d5', TAKES[i][0], n - 2000, 1, R, half=1.5); k = round(R.uniform(.002, .014) * SR); x[k:k + len(y)] += y; end.append(loud(x, 100 + i, gains[i]))
    e = mix(end, M.dirty_bass(M.bass([(.004, 0, 5.3)], n))); e *= np.minimum(1, np.linspace(5.5, 0, n) / 3.6) ** 1.4; return loop, e


if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else 'audio'); out.mkdir(parents=True, exist_ok=True); loop, end = build(); L = M.LOOP
    # The take Peter picked: the last .43 seconds of a round, two whole rounds, then the first chord landing again. 24 seconds.
    up = round(.428571 * SR); take = np.concatenate([loop[:, L - up:2 * L], loop[:, L:2 * L], loop[:, 2 * L:]], 1)[:, :up + 2 * L]; land = round(24 * SR) - take.shape[1]
    tail = loop[:, L:L + round(1.2 * SR)] * 0; n = tail.shape[1]; tail += .67 * end[:, :n] + loop[:, L:L + n] * .3 * np.linspace(1, 0, n)
    take = np.concatenate([take, tail[:, :land]], 1); e = round(.03 * SR); take[:, :e] *= np.linspace(0, 1, e); take[:, -e:] *= np.linspace(1, 0, e)
    M.save(take, out / 'loop.mp3'); M.save(end, out / 'end.mp3')
    print(f'loop {L / SR:.4f} seconds, from {sum(map(len, STRUM.values()))} recorded strums')
