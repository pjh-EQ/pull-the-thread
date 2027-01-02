"""Cut the Indie track from the opening of "Empireland" by Neil Fernandes.

Source: https://freemusicarchive.org/music/neil-fernandes/single/empireland/
Licence: Creative Commons Attribution 4.0, https://creativecommons.org/licenses/by/4.0/
Changed here: only the first four bars, where the guitar plays alone, cut at the beat just before the drums, looped, turned down and faded.

    python3 tools/indie/cut.py Empireland.mp3 audio
"""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfiltfilt

SR = 44100
ROUND = 604800                  # 13.714286 seconds: four bars, 64 quick beats of 140 a minute
START = round(.029 * SR)        # just before the first strum
LEAD = round(.428571 * SR)      # the last pickup of the round, so the loop has a way in
TAGS = {'title': 'Empireland (opening, looped)', 'artist': 'Neil Fernandes', 'copyright': 'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/',
        'comment': 'From https://freemusicarchive.org/music/neil-fernandes/single/empireland/ Changed: first four bars only, looped and faded for Pull the Thread.'}


def read(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-t', '16', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<f4').reshape(-1, 2).T.astype(float)


def save(x, path):
    tags = [a for k, v in TAGS.items() for a in ('-metadata', f'{k}={v}')]
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', *tags, str(path)], input=x.T.astype('<f4').tobytes(), check=True)


def build(path):
    x = sosfiltfilt(butter(3, 90, 'high', output='sos', fs=SR), read(path))    # the guitar has nothing this low: it only takes out the first breath of the drums
    one = x[:, START:START + ROUND].copy(); n = round(.008 * SR); one[:, -n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    loop = np.concatenate([one[:, -LEAD:], one, one, one[:, :SR // 2]], 1)
    t = np.arange(round(3.4 * SR)) / SR; end = one[:, :len(t)] * np.cos(np.clip((t - .5) / 2.9, 0, 1) * np.pi / 2) ** 2     # the first strum again, left to ring
    return loop, end


if __name__ == '__main__':
    out = Path(sys.argv[2] if len(sys.argv) > 2 else 'audio'); loop, end = build(sys.argv[1])
    save(loop, out / 'indie.mp3'); save(end, out / 'indie-end.mp3'); print(f'one round {ROUND / SR:.6f} seconds')
