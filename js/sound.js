/* sound.js: the two loops in audio/, Indie and Grunge, and when they play. Off until the visitor turns one on.
   Each pull plays a loop twice: a quick fade in, then a long fade out that starts before the second time round and ends with it. The last pull of a story ends on one last chord instead.
   Indie is the opening of “Empireland” by Neil Fernandes, CC BY 4.0, cut by tools/indie/cut.py. Grunge is played by Peter Jin Hong and built by tools/guitar/played.py. */
const Sound = (() => {
  let ctx = null, on = false, loop = null, timer = 0, turn = 0;
  const get = f => fetch('audio/' + f).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); });
  // length: seconds in one time round. volume turns a whole track up or down. Peter set it by ear on the guitar, about 36 LUFS below full scale at the loudest, so it never startles anyone. Indie is matched to it.
  const TRACKS = {
    indie: { length: 13.714286, volume: .1302, files: () => [get('indie.mp3'), get('indie-end.mp3')] },
    grunge: { length: 11.428571, volume: .0841, files: () => [get('loop.mp3'), get('end.mp3')] }
  };
  let track = TRACKS.indie;
  const LOW = .32, HIGH = .9, END = .9, LEAD = .428571, IN = .5, EARLY = .35; // LEAD: seconds in each file before the first time round
  const fetched = (k = track) => k.got = k.got || Promise.all(k.files()).catch(() => { k.got = null; });
  const ready = () => { if (!on) return false; try { ctx = ctx || new (self.AudioContext || self.webkitAudioContext)(); ctx.resume(); return true; } catch { return false; } };
  const decode = b => new Promise((ok, no) => { const p = ctx.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); });
  const level = v => v * track.volume, to = (g, v, at, t) => g.gain.setTargetAtTime(v, at, t), clear = () => { const t = ctx.currentTime; loop.g.gain.cancelScheduledValues(t); return t + .02; };
  function stop(t = .25) { if (!loop) return; const old = loop, at = clear(); loop = null; to(old.g, 0, at, t); old.s.stop(at + t * 7); }
  const load = (k = track) => k.decoding = k.decoding || fetched(k).then(f => f && Promise.all(f.map(decode))).then(b => { if (!b) k.decoding = null; return k.bufs = b; }).catch(() => { k.decoding = k.got = null; });
  async function begin() { const k = track; if (!await load(k) || !on || k !== track) return false; if (!loop) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = k.bufs[0]; s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + 2 * k.length; g.gain.value = 0; s.connect(g).connect(ctx.destination); const from = ctx.currentTime + .02 + LEAD; s.start(from - LEAD); loop = { s, g, from, fade: 0, out: Infinity, fresh: true }; } return true; }
  // The long fade out: from about two thirds into the first time round to the end of the second. Small steps of setTargetAtTime, because a pull can interrupt them without a click.
  function fade(v, k) { const now = ctx.currentTime, end = loop.fade + track.length, t = loop.out = Math.max(now + 2.5, loop.fade - track.length * EARLY), n = 32; for (let i = 1; i <= n; i++) to(loop.g, level(v) * (1 - i / n) ** 1.4, t + (end - .3 - t) * (i - 1) / n, .3); to(loop.g, 0, end - .25, .05);
    clearTimeout(timer); (function wait() { timer = setTimeout(() => { if (k !== turn || !loop) return; ctx.currentTime < end ? wait() : stop(.01); }, Math.max(.1, end - ctx.currentTime) * 1000); })(); }
  // The first time round ends where the loop does, so a pull halfway through gets at least a third of a round before the fade.
  const rise = () => { const t = loop.fresh ? IN : .14; loop.fresh = false; return t; }, count = at => loop.fade = loop.from + track.length * Math.max(1, Math.ceil((at - loop.from) / track.length + .33));
  function yarn(sec) { // stitches letting go
    const n = Math.round(sec * 22), b = ctx.createBuffer(1, Math.round(ctx.sampleRate * .012), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    for (let i = 0; i < n; i++) { const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 900; g.gain.value = .05; s.connect(f).connect(g).connect(ctx.destination); s.start(ctx.currentTime + i * sec / n + Math.random() * .012); } }
  function last(at) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = track.bufs[1]; g.gain.value = level(END); s.connect(g).connect(ctx.destination); s.start(at); }
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume(); });
  return {
    get on() { return on; }, get state() { return loop ? 'playing' : 'silent'; },
    // asked: the visitor has just pressed the button, so let them hear it. Otherwise only get it ready.
    async set(v, asked = true) { on = v; const k = ++turn; if (!v) { stop(.06); return; } if (!asked) { fetched(); return; } if (!ready() || !await begin() || k !== turn) return; const t = clear(); count(t); to(loop.g, level(HIGH), t, rise()); fade(HIGH, k); },
    // Indie or Grunge. If one is playing, it fades under the other.
    pick(name) { const k = TRACKS[name]; if (!k || k === track) return; stop(.18); track = k; if (on) fetched(); },
    // pull i of n. Loud while the yarn runs, then lower for reading. 'stay' keeps the first time round loud, for the home sweater.
    async pull(i, n, sec = 1.25, stay = false) { if (!ready()) return; const k = ++turn, from = ctx.currentTime; yarn(sec); if (!await begin() || k !== turn) return; const at = clear(), left = Math.max(.6, sec - (at - from)); to(loop.g, level(HIGH), at, rise());
      if (i >= n - 1 && !stay) { loop.fade = 0; loop.out = 0; last(at + left); clearTimeout(timer); timer = setTimeout(() => { if (k === turn) stop(.2); }, left * 1000 - 120); return; }
      count(at); if (!stay) to(loop.g, level(LOW), at + left + .6, .9); fade(stay ? HIGH : LOW, k); },
    // the visitor went somewhere else: lower, unless it is already fading
    rest() { if (!on || !loop) return; const k = ++turn, t = clear(); if (t > loop.out) { stop(.6); return; } to(loop.g, level(LOW), t, .4); fade(LOW, k); }
  };
})();
