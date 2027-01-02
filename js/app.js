/* app.js: the page itself. Home, the mystery, the tree, the report and the visitor's own trace.
   Everything that comes from a case file, a visitor or a search is set as text, never as markup. */
{
const $ = s => document.querySelector(s);
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k) { try { return JSON.parse(localStorage.getItem('ptt-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('ptt-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const phrases = s => { const w = s.split(' '); if (w.length < 5) return [h('span', { class: 'ph' }, s)]; const m = Math.ceil(w.length / 2); return [h('span', { class: 'ph' }, w.slice(0, m).join(' ')), ' ', h('span', { class: 'ph' }, w.slice(m).join(' '))]; };
const two = (tag, a) => h(tag, {}, a.filter(Boolean).map(l => h('span', { class: 'ln' }, phrases(l.replace(/(\p{Lu}[\p{L}’.]*) (?=\p{Lu})/gu, '$1\u00a0')))));
const chip = st => h('span', { class: 'chip ' + st }, Report.plain(st));
/* the painting for a story, and how clear it is: only soft colour before the first pull, finished at the source */
const subject = c => c.live ? 'sheep' : Ink.of(c.id), clearAt = (c, i) => i < 0 ? 0 : (i + 1) / c.pulls.length;
const FIELD = { coal: '#e6e4e2', sand: '#f1f0ef', stone: '#f1f0ef', oat: '#d3d1ce' };
const swap = f => document.startViewTransition && !calm && !document.hidden ? document.startViewTransition(f).finished.catch(() => {}) : f();
const S = { view: 'home', c: null, i: -1, hunch: null, guesses: {}, said: {}, done: false, live: null, guessLive: null };
let index = [], shelf = { repo: '', open: false, stories: [] }, sweater = null, ctl = null; const cache = {}, canvases = [];

/* sweaters */
function stage(spec, { under, big } = {}) {
  const cv = h('canvas', { role: 'img', 'aria-label': 'A hand-knitted sweater: ' + (spec.words || []).join(' ') }), el = h('div', { class: 'stage' }), hang = $('#heroStage .hanger').cloneNode(true);
  if (under) el.append(under); el.append(hang, cv); const s = new Knit.Sweater(cv, spec, { tail: !!big }); const rec = { el, s, big }; canvases.push(rec); watch.observe(el); return { el, s };
}
const watch = new ResizeObserver(es => es.forEach(e => { const r = canvases.find(x => x.el === e.target), w = Math.floor(e.contentRect.width); if (r && w > 20 && r.s.w !== w) r.s.size(w, Math.min(r.big ? 2.5 : 2, devicePixelRatio || 1)); }));
const ms = n => calm ? 0 : n;

/* home */
const heroInk = Ink.pair('sheep', 0), whyInk = Ink.pic('cat');
const hero = (() => { const el = $('#heroStage'), s = new Knit.Sweater(el.querySelector('canvas'), { words: ['THEY', 'SAY'], motif: 'sheep', wool: 'sand' }); $('#heroWho').prepend(heroInk); $('#logo').append(Ink.pic('sheep')); $('#askInk').append(Ink.pic('zebra')); $('#whyInk').append(whyInk); document.querySelectorAll('[data-ink]').forEach(e => e.prepend(Ink.pic(e.dataset.ink))); Ink.spread(whyInk); canvases.push({ el, s, big: true }); watch.observe(el); let out = false;
  const b = $('#heroPull'), care = $('#care'), pullIt = async () => { if (out) { $('#rackBand').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); return; } b.disabled = care.disabled = true; care.classList.add('cut'); Sound.pull(0, 6, 2.6, true); await s.to(1, ms(2600)); out = true; $('#egg').hidden = false; heroInk.clear(1); care.querySelector('b').textContent = 'Of course you did.'; care.querySelector('b+span').textContent = 'Curiosity looks good on you.'; b.textContent = 'Now pick a real one'; b.disabled = false; b.focus({ preventScroll: true }); }; b.onclick = care.onclick = pullIt;
  return s; })();
function rack() {
  const solved = store.get('solved') || [];
  $('#rack').replaceChildren(...index.map(c => { const st = stage(c.knit); return h('button', { type: 'button', 'data-case': c.id, onclick: () => { st.el.style.viewTransitionName = calm ? '' : 'sweater'; go(c.id); } }, st.el, h('span', { class: 't1' }, h('b', {}, c.title), h('span', { class: 'k' }, solved.includes(c.id) ? 'Unraveled' : c.kind)), h('span', { class: 't' }, 'Usually credited to ' + c.credited)); }));
}

/* sound: on or off, and a slider between the two tracks. Moving the slider also turns the sound on, because that is a visitor asking to hear it. */
const snd = $('#snd'), setSound = (v, asked) => { Sound.set(v, asked); snd.setAttribute('aria-pressed', v); snd.querySelector('b').textContent = v ? 'on' : 'off'; store.set('sound', v); };
snd.onclick = () => setSound(!Sound.on); const tones = [...document.querySelectorAll('[name=tone]')], setTone = (name, asked) => { const t = tones.find(x => x.value === name) || tones[0]; t.checked = true; document.querySelector('.track').dataset.tone = t.value; Sound.pick(t.value); if (asked) { store.set('tone', t.value); setSound(true); } };
tones.forEach(t => t.onclick = () => setTone(t.value, true)); setTone(store.get('tone')); if (store.get('sound')) setSound(true, false);
{ const rail = $('#rail'); let x = null; rail.onpointerdown = e => { x = e.clientX; rail.setPointerCapture(e.pointerId); }; rail.onpointercancel = () => x = null;
  rail.onpointerup = e => { if (x === null) return; const d = e.clientX - x, now = tones[1].checked; x = null; const grunge = Math.abs(d) < 8 ? !now : d > 0; if (grunge !== now) setTone(grunge ? 'grunge' : 'indie', true); }; }

/* views */
function show(v) { S.view = v; for (const m of ['home', 'case', 'tracing']) $('#' + m).hidden = m !== v; document.querySelector('.all').hidden = v === 'home'; }
const go = id => { if (location.hash === '#' + id) route(); else location.hash = id; };
async function load(id) { // a story from the shelf is distrusted like anything else that was sent in
  const e = id.startsWith('c-') && shelf.stories.find(x => 'c-' + x.id === id); if (e) { if (!cache[id]) { const r = await fetch('community/' + e.id + '.json'); if (!r.ok) throw Error(r.status); const raw = await r.json(), n = Trace.normalise(raw, raw.claim, { mode: 'community', checked: e.stage === 'checked' }); if (n.type !== 'case') throw Error(n.type); cache[id] = Object.assign(n.case, { id, shelf: e, file: raw }); } return cache[id]; }
  if (!cache[id]) { const r = await fetch('cases/' + id + '.json'); if (!r.ok) throw Error(r.status); cache[id] = await r.json(); } return cache[id]; }
// #monkeys is the story, #monkeys-clue-3 is its third clue, #monkeys-trace is the family tree and the sources
const known = id => index.some(c => c.id === id) || shelf.stories.some(x => 'c-' + x.id === id);
function place(t) { const m = known(t) ? null : /^(.+)-(?:trace|clue-([1-9]\d?))$/.exec(t); return m && known(m[1]) ? { id: m[1], clue: +m[2] || 0, trace: !m[2] } : { id: t }; }
async function route() {
  const at = location.hash.slice(1), { id, clue, trace } = place(at); if (ctl && id !== 'tracing') { ctl.abort(); ctl = null; }
  if (id === 'yours' && S.live) return open(S.live);
  if (known(id)) { try { const c = await load(id), n = c.pulls.length; if (location.hash.slice(1) === at) { await swap(() => { open(c, trace ? { i: n - 1, done: true } : clue ? { i: Math.min(clue, n) - 1, sent: true } : null); }); if (trace) $('#tree').scrollIntoView(); } $('#rack').querySelectorAll('.stage').forEach(x => { x.style.viewTransitionName = ''; }); } catch { show('home'); say('#askNote', 'That case did not load. Check your connection and try again.'); } return; }
  if (id === 'tracing' && S.view === 'tracing') return;
  show('home'); if (['bring', 'community', 'why', 'making', 'rackBand'].includes(id)) $('#' + id).scrollIntoView(); else scrollTo(0, 0);
}
addEventListener('hashchange', () => { Sound.rest(); route(); });

/* the mystery */
function open(c, resume) {
  Object.assign(S, { c, i: -1, hunch: null, said: {}, done: false, sent: false }, resume || {}); show('case'); scrollTo(0, 0);
  const knit = c.knit || { words: Knit.wordsFrom(c.claim), motif: 'sheep', wool: 'sand' }, art = Exhibits.html(c.live ? (c.original ? '' : 'none') : c.id), under = h('div', { class: 'under' }); $('#game').style.setProperty('--field', FIELD[knit.wool] || FIELD.sand);
  if (art) under.innerHTML = art; /* our own fixed drawings only */ else if (c.original) under.append(h('div', { class: 'who' }, Ink.pic('sheep'), h('p', { style: 'font-size:clamp(19px,2vw,26px)' }, c.original.name), h('p', {}, c.original.date)));
  const st = stage(knit, { under, big: true }); sweater = st.s;
  const grip = h('button', { class: 'grip', type: 'button', tabindex: '-1', 'aria-hidden': 'true' }); grip.innerHTML = '<svg viewBox="0 0 20 20"><path d="M10 2V17M4 11l6 6 6-6" fill="none" stroke="#161513" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>'; st.el.append(grip); drag(grip);
  const g = $('#game'); g.replaceChildren(c.shelf ? h('div', { class: 'first' + (c.shelf.stage === 'checked' ? ' good' : '') }, h('p', {}, Shelf.line(c.shelf))) : c.live ? h('div', { class: 'first' }, h('p', {}, c.pasted ? 'Pasted in. This page cannot check these addresses, so open them before you trust them.' : 'First pass: one quick search by Claude. Nobody has checked it by hand.')) : '', S.sent ? h('div', { class: 'first plain' }, h('p', {}, `Someone sent you clue ${S.i + 1} of ${c.pulls.length}. `, h('button', { type: 'button', class: 'link', onclick: () => go(c.id) }, 'Start from the beginning'))) : '', h('div', { class: 'play' }, st.el, h('div', { class: 'panel', id: 'panel', tabindex: '-1', 'aria-live': 'polite' }), h('div', { class: 'bar', id: 'bar' })));
  $('#rest').replaceChildren(); const fw = Math.floor(st.el.clientWidth); sweater.p = share(S.i); if (fw > 20) sweater.size(fw, Math.min(2.5, devicePixelRatio || 1)); panel(); room();
  let w0 = $('#panel').clientWidth; if (roomWatch) roomWatch.disconnect(); roomWatch = new ResizeObserver(() => { const w = $('#panel') ? $('#panel').clientWidth : 0; if (w && w !== w0) { w0 = w; room(); } }); roomWatch.observe($('#panel')); if (document.fonts) document.fonts.ready.then(room);
  if (S.done) reveal(false);
}
const share = i => i < 0 ? 0 : Math.min(1, (i + 1) / S.c.pulls.length);
function asking() { const a = S.c.asks && S.c.asks[S.i + 1]; return a && S.said[S.i + 1] === undefined ? a : null; }
let busy = false;
async function pull() {
  const n = S.c.pulls.length; if (busy) return; if (S.i >= n - 1) { finish(); return; }
  busy = true; S.i++; const s = sweater; Sound.pull(S.i, n); panel('moving'); await s.to(share(S.i), ms(1250)); busy = false; if (s === sweater) { panel(); $('#panel').focus({ preventScroll: true }); }
}
function back() { if (busy || S.i < 0) return; S.i--; sweater.to(share(S.i), ms(600)); panel(); }
const pickHunch = k => { S.hunch = k; pull(); };
function srcLine(ids) { const c = S.c, ss = ids.map(i => c.sources.find(s => s.id === i)).filter(Boolean); if (!ss.length) return h('p', { class: 'ev' }, 'No page found for this, so treat it as unproven.'); return h('p', { class: 'ev' }, 'Evidence: ', ss.slice(0, 3).map((s, i) => [i ? '; ' : '', link(s, short(s.title))]), ss.length > 3 ? `; and ${ss.length - 3} more in the report` : ''); }
const short = t => t.length > 74 ? t.slice(0, 72).replace(/\s+\S*$/, '') + '…' : t;
const link = (s, t) => s.url && /^https:\/\//.test(s.url) ? h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer nofollow' }, t || s.title) : h('span', {}, t || s.title);
// What one step shows: -1 is the hunch. Used to draw it, and to measure it before anyone gets there.
function step(i, { from = i, ask = null, said = -1 } = {}) {
  const c = S.c, B = (t, f) => h('button', { type: 'button', onclick: f }, t);
  if (i < 0) return [h('p', { class: 'claim' }, c.claim), h('div', { class: 'askrow' }, Ink.pic(subject(c), { wash: true }), h('p', { class: 'guess' }, c.parts.length ? 'Before you pull: which detail feels wrong to you?' : 'Ready when you are.')), c.parts.length ? h('div', { class: 'opts' }, c.parts.map((x, k) => B(x.t, () => pickHunch(k))), B('It all feels right', () => pickHunch(-1))) : ''];
  const u = c.pulls[i], a = c.asks && c.asks[i];
  return [h('p', { class: 'meta' }, h('span', {}, u.kind), u.date ? h('span', { style: 'color:var(--soft)' }, u.date) : '', chip(u.status), Ink.pair(subject(c), clearAt(c, from), clearAt(c, i)), a && said >= 0 ? h('span', { class: 'told' }, `You guessed: ${a.options[said]}. ${said === a.right ? 'Good instinct.' : 'The thread goes another way.'}`) : ''),
    two('h2', u.head), h('p', { class: 'text' }, u.text), srcLine(u.src), shareable(c) ? h('p', { class: 'sharing' }, h('button', { type: 'button', class: 'link', onclick: () => share1(i) }, 'Share this clue')) : '', ask ? h('div', {}, h('div', { class: 'askrow' }, h('p', { class: 'guess' }, ask.q)), h('div', { class: 'opts' }, ask.options.map((o, k) => B(o, () => { S.said[i + 1] = k; pull(); })))) : ''];
}
// Every step gets the height of the tallest one, so nothing moves up or down between pulls.
let roomWatch = null;
function room() {
  const c = S.c, p = $('#panel'); if (!c || !p) return; const W = p.clientWidth; if (!W) return;
  const m = h('div', { class: 'panel', 'aria-hidden': 'true', style: `position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:${W}px;min-height:0` }); m.inert = true; p.parentNode.append(m);
  const tall = []; let top = 0;
  for (let i = -1; i < c.pulls.length; i++) { const a = c.asks && c.asks[i], long = a ? a.options.reduce((b, o, k) => o.length > a.options[b].length ? k : b, 0) : -1; m.replaceChildren(...step(i, { ask: i >= 0 && c.asks && c.asks[i + 1], said: long })); const t = m.querySelector('.meta'), th = t ? t.offsetHeight : 0; top = Math.max(top, th); tall.push([m.offsetHeight, th]); }
  m.remove(); p.style.setProperty('--meta', top + 'px'); p.style.minHeight = Math.ceil(Math.max(...tall.map(([all, t]) => t ? all - t + top : all))) + 'px';
}
function panel(state) {
  const c = S.c, n = c.pulls.length, p = $('#panel'), bar = $('#bar'), fresh = state || S.i < 0; p.classList.remove('in-new'); if (fresh && !calm) { void p.offsetWidth; p.classList.add('in-new'); } const ask = state ? null : S.i < n - 1 && S.i >= 0 ? asking() : null;
  const dots = h('div', { class: 'dots', 'aria-hidden': 'true' }, c.pulls.map((_, i) => h('i', { class: i <= S.i ? 'on' : '' })));
  const B = (t, f, cl, dis) => h('button', { type: 'button', class: cl, onclick: f, disabled: dis }, t), skip = B('Skip to the answer', () => { S.i = n - 1; sweater.to(1, ms(900)); finish(); }, 'link');
  if (S.i < 0) { // the hunch: your own experience first, the evidence second
    p.replaceChildren(...step(-1));
    bar.replaceChildren(...(c.parts.length ? [] : [B('Pull the thread', pull, 'main')]), skip, shareable(c) ? B('Share', () => share1(-1), 'link') : '', dots); return;
  }
  const said = S.said[S.i]; p.replaceChildren(...step(S.i, { from: state ? S.i - 1 : S.i, ask, said: said === undefined ? -1 : said }));
  const last = S.i >= n - 1; bar.replaceChildren(last ? B(S.done ? 'To the family tree' : 'See the whole thread', finish, 'main', !!state) : B(ask ? 'Pull without guessing' : 'Pull the thread', () => { if (ask) S.said[S.i + 1] = -1; pull(); }, ask ? '' : 'main', !!state), B('Back', back, 'link', !!state), last ? '' : skip, dots);
}
function drag(g) { let y0 = null, from = 0;
  g.addEventListener('pointerdown', e => { if (busy || S.i >= S.c.pulls.length - 1) return; y0 = e.clientY; from = sweater.p; g.setPointerCapture(e.pointerId); });
  g.addEventListener('pointermove', e => { if (y0 === null) return; const d = Math.max(0, Math.min(1, (e.clientY - y0) / 150)); sweater.p = from + (share(S.i + 1) - from) * d * .7; sweater.draw(); });
  const up = e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; if (d > 45 || Math.abs(d) < 5) { if (S.i < 0 && S.c.parts.length && S.hunch === null) S.hunch = -2; if (asking()) S.said[S.i + 1] = -1; pull(); } else sweater.to(share(S.i), ms(300)); };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', () => { y0 = null; sweater.to(share(S.i), ms(200)); }); }
function finish() { const first = !S.done; S.done = true; if (!S.c.live && first) { const s = new Set(store.get('solved') || []); s.add(S.c.id); store.set('solved', [...s]); } panel(); if (first) reveal(true); $('#rest').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); }

/* everything after the reveal */
const band = (kind, id, ...k) => h('section', { class: 'band' + (kind === 'grey' ? ' grey' : ''), id }, h('div', { class: 'in' + (kind === 'split' ? ' split' : '') }, k));
function reveal(grow) {
  const c = S.c, out = [];
  if (!c.live && missed()) out.push(encore(c));
  if (c.parts.length) { const mine = S.hunch, line = mine >= 0 ? null : mine === -1 ? 'You said it all felt right. Here is each detail beside the evidence.' : 'Here is each detail beside the evidence.';
    out.push(band('split', 'hunch', mine >= 0 ? two('h2', ['What you sensed...', 'and what the sources say']) : two('h2', ['Every detail...', 'and what the sources say']), line ? h('p', { class: 'sub', style: 'margin-bottom:0' }, line) : '', h('div', { class: 'parts' }, c.parts.map((p, i) => h('div', { class: 'part' + (i === mine ? ' mine' : '') }, h('b', {}, i === mine ? h('span', { class: 'you' }, 'This one felt wrong to you') : '', p.t), chip(p.status), h('p', {}, p.truth)))))); }
  const tree = h('div', { class: 'tree' + (grow && !calm ? ' grow' : '') });
  const key = (k, t) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 44 8'); s.setAttribute('aria-hidden', 'true'); const l = document.createElementNS(s.namespaceURI, 'path'); l.setAttribute('d', 'M3 4H41'); l.setAttribute('stroke', Tree.INK[k]); l.setAttribute('stroke-width', 3); l.setAttribute('stroke-linecap', 'round'); if (Tree.DASH[k]) l.setAttribute('stroke-dasharray', Tree.DASH[k]); s.append(l); return h('span', {}, s, t); };
  out.push(band('grey', 'tree', two('h2', c.live && !c.found ? ['The family tree so far...', 'its root is still missing'] : ['The family tree...', 'from its root to today']), h('p', { class: 'sub' }, 'Like human ancestry, it is a bush and not a ladder. Some branches die out and some are still growing. Tap any one to see its evidence.'), h('div', { class: 'legend' }, c.live && !(c.shelf && c.shelf.stage === 'checked') ? '' : key('documented', 'Documented'), key('likely', c.live ? 'Likely: a page supports it' : 'Likely'), key('unproven', 'Unproven')), tree));
  if (c.versions.length > 1) out.push(band('split', 'versions', two('h2', ['Same story, new clothes:', 'watch it change']), versions(c)));
  if (c.original) { const o = c.original, f = (t, x) => x ? h('div', {}, h('h3', {}, t), h('p', {}, x)) : ''; out.push(band('split', 'original', two('h2', c.live && !c.found ? ['The strongest lead...', 'but the origin is not settled'] : ['Meet the original,', 'in its own time']), h('p', { class: 'oname' }, o.name), h('p', { class: 'sub', style: 'margin:0' }, [o.date, o.place].filter(Boolean).join('. ')), h('div', { class: 'meet' }, f('Who', o.who), f('What was going on', o.scene), f('Why', o.why), f('What it really says', o.really)), srcLine(o.src))); }
  const big = Ink.pic(subject(c)); if (c.wonder) out.push(band('grey', 'wonder', h('div', {}, big), h('div', { class: 'wonder' }, h('p', { class: 'didyou' }, 'Did you know?'), two('h2', c.wonder.head), h('p', {}, c.wonder.text), srcLine(c.wonder.src), c.live ? '' : h('div', { class: 'acts' }, copyBtn('Copy this to share', () => c.wonder.head.join(' ') + ' ' + c.wonder.text)))));
  out.push(band('split', 'report', two('h2', ['The autopsy:', 'what we found, and how sure we are']), report(c)));
  const k = index.findIndex(x => x.id === c.id), nx = index[(k + 1) % index.length];
  out.push(band('', 'next', two('h2', ['You can always', 'pull on another thread.']), h('div', { class: 'acts' }, h('button', { class: 'main', type: 'button', onclick: () => go(nx.id) }, 'Next: ' + nx.title), shareable(c) ? h('button', { type: 'button', onclick: () => share1(-1) }, 'Share this story') : '', h('button', { type: 'button', onclick: () => go('bring') }, 'Trace your own'), h('button', { type: 'button', onclick: () => go('home') }, 'All sweaters'))));
  $('#rest').replaceChildren(...out); drawTree(tree, c); if (grow) $('#rest').querySelectorAll('#wonder .ink, #encore .ink').forEach(x => Ink.spread(x));
}
/* for anyone whose guesses mostly went the other way: a small encore, with a loose thread of its own */
const missed = () => { const g = Object.entries(S.said).filter(([, v]) => v >= 0), w = g.filter(([k, v]) => S.c.asks[k] && v !== S.c.asks[k].right); return g.length > 1 && w.length * 2 > g.length; };
function encore(c) {
  const a = (t, u) => h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, t);
  return band('grey', 'encore', Ink.pic(Ink.of(c.id)), h('div', { class: 'wonder' }, two('h2', ['“Say it ain’t so.”']), h('p', {}, 'Most of your guesses went the other way. Good stories do that. We see what we expect to see.'),
    h('p', {}, 'Even that line has a loose thread. A boy is said to have begged it of the ballplayer Shoeless Joe Jackson in 1920. Jackson said it never happened.'),
    h('p', {}, 'Weezer made it a song in 1994. ', a('Hear “Say It Ain’t So”', 'https://www.youtube.com/watch?v=ENXvZ9YRjbo'), ', then stay for ', a('“No One Else”', 'https://www.youtube.com/watch?v=M8DL8MuVWw8'), '. The band has ', a('its own sticker on GIPHY', 'https://giphy.com/gifs/weezer-rivers-cuomo-brian-bell-the-black-album-A7Yr4UA1tBMMgkit2E'), '.'),
    h('p', { class: 'ev' }, 'Evidence: ', a('Society for American Baseball Research, Shoeless Joe Jackson', 'https://sabr.org/bioproj/person/shoeless-joe-jackson/'), '; ', a('the same society, on his public statements', 'https://sabr.org/journal/article/an-ever-changing-story-exposition-and-analysis-of-shoeless-joe-jacksons-public-statements-on-the-black-sox-scandal/'))));
}
function versions(c) { const btn = [], card = []; const pick = i => { btn.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); card.forEach((v, j) => v.classList.toggle('on', i === j)); };
  c.versions.forEach((v, i) => { btn.push(h('button', { type: 'button', onclick: () => pick(i) }, v.date)); card.push(h('div', { class: 'vc' }, h('p', { class: 'sub', style: 'margin:0 0 12px' }, v.where), h('p', { class: 'say' }, v.text), h('p', {}, h('b', {}, i ? 'New here: ' : ''), v.changed))); }); pick(0);
  return h('div', {}, h('div', { class: 'vs', role: 'group', 'aria-label': 'Choose a version by date' }, btn), h('div', { class: 'vcards' }, card)); }

/* tree */
let treeWatch = null; const ROLE = { origin: 'Starting point', version: 'Version', deadend: 'Dead end', correction: 'Correction', living: 'Still going round' };
function drawTree(el, c) {
  const L = Tree.layout(c.nodes), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true');
  const cards = c.nodes.map((n, i) => h('button', { type: 'button', class: 'n ' + n.role, style: '--i:' + i, onclick: () => sheet(i), 'aria-label': `${n.date}: ${n.title}. ${ROLE[n.role]}. Open the evidence.` }, h('small', {}, n.date), h('strong', {}, n.title), n.change ? h('em', {}, n.change) : n.role === 'origin' ? h('em', {}, 'Starting point') : '')), dots = c.nodes.map((n, i) => h('i', { class: 'dot ' + n.role, style: '--i:' + i }));
  el.replaceChildren(svg, ...dots, ...cards); let last = 0;
  // wide trees start on the page's left margin, so the first card lines up with the heading
  const place = () => { const W = Math.floor(el.clientWidth); if (!W || W === last) return; last = W; const wide = W / L.lanes >= 172 && W >= 760, box = [];
    dots.forEach(d => { d.hidden = wide; });
    if (wide) { const cw = Math.min(214, W / L.lanes - 16), lw = L.lanes > 1 ? Math.min(600, (W - cw) / (L.lanes - 1)) : 0, gap = 34; cards.forEach(x => { x.style.width = cw + 'px'; }); const hs = cards.map(x => x.offsetHeight), rh = Array(L.rows).fill(0); hs.forEach((v, i) => { rh[L.row[i]] = Math.max(rh[L.row[i]], v); }); const top = []; rh.reduce((a, v, i) => (top[i] = a, a + v + gap), 0);
      cards.forEach((x, i) => { const X = cw / 2 + lw * L.lane[i], Y = top[L.row[i]]; x.style.left = X - cw / 2 + 'px'; x.style.top = Y + 'px'; box[i] = { x: X, y: Y + Math.min(hs[i], 60) / 2 + 4, top: Y, bottom: Y + hs[i], left: X - cw / 2, right: X + cw / 2 }; }); el.style.height = top.at(-1) + rh.at(-1) + 4 + 'px'; }
    else { const sp = Math.min(30, Math.max(15, (Math.min(W * .3, 150) - 20) / Math.max(1, L.lanes - 1))), gut = 20 + sp * (L.lanes - 1) + 16; let Y = 0; cards.forEach(x => { x.style.width = W - gut + 'px'; }); const hs = cards.map(x => x.offsetHeight);
      cards.forEach((x, i) => { x.style.left = gut + 'px'; x.style.top = Y + 'px'; const X = 10 + sp * L.lane[i], y = Y + 30; dots[i].style.left = X + 'px'; dots[i].style.top = y + 'px'; box[i] = { x: X, y, top: y, bottom: y, left: X, right: X }; Y += hs[i] + 12; }); el.style.height = Y + 'px'; }
    svg.setAttribute('viewBox', `0 0 ${W} ${parseFloat(el.style.height)}`); Tree.draw(svg, L.edges, box); };
  if (treeWatch) treeWatch.disconnect(); treeWatch = new ResizeObserver(place); treeWatch.observe(el); place(); if (document.fonts) document.fonts.ready.then(() => { last = 0; place(); });
}
function sheet(i) {
  const c = S.c, n = c.nodes[i], p = c.nodes.find(x => x.id === n.from), d = $('#sheet'), ss = n.src.map(x => c.sources.find(s => s.id === x)).filter(Boolean);
  const mv = (t, j) => h('button', { type: 'button', disabled: j < 0 || j >= c.nodes.length, onclick: () => sheet(j) }, t);
  d.replaceChildren(h('div', { class: 'dlg' }, h('p', { style: 'margin:0 0 6px;font-weight:600;color:var(--soft)' }, n.date + '. ' + ROLE[n.role]), h('h3', { style: 'margin-bottom:12px' }, n.title), h('p', {}, n.text), n.change ? h('p', { class: 'chg' }, 'What changed: ' + n.change) : '',
    h('p', {}, chip(n.link), ' ', p ? `is how sure we are that it came from ${Report.q(p.title)}.` : 'is how sure we are of this starting point.'), (n.also || []).map(a => { const q = c.nodes.find(x => x.id === a.from); return q ? h('p', {}, chip(a.link), ` link to ${Report.q(q.title)} as well.`) : ''; }),
    h('b', {}, 'Evidence'), ss.length ? h('ul', {}, ss.map(s => h('li', {}, link(s), ' (' + Report.readAs(c, s) + ')'))) : h('p', {}, 'No page found for this.'), h('div', { class: 'acts' }, mv('Earlier', i - 1), mv('Later', i + 1), h('button', { type: 'button', class: 'main', onclick: () => d.close() }, 'Close'))));
  if (!d.open) d.showModal(); d.scrollTop = 0;
}
$('#sheet').addEventListener('click', e => { if (e.target === $('#sheet')) $('#sheet').close(); });

/* report */
const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = h('textarea', { style: 'position:fixed;top:0;opacity:0' }); a.value = t; (document.querySelector('dialog[open]') || document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* not allowed */ } a.remove(); return ok; } };
function copyBtn(t, f, cl) { const b = h('button', { type: 'button', class: cl, onclick: async () => { const ok = await copy(f()); b.textContent = ok ? 'Copied' : 'Copying is blocked here'; setTimeout(() => { b.textContent = t; }, 2200); } }, t); return b; }
const say = (s, t) => { const e = typeof s === 'string' ? $(s) : s; e.textContent = t; };
let saver = null;
function report(c) {
  const n = Report.nums(c), ref = a => a.length ? ' [' + a.map(x => n.get(x)).join(', ') + ']' : '', dated = c.nodes.filter(x => x.src.length)[0], msg = h('span', { class: 'note', role: 'status' });
  const fact = (t, v) => h('div', {}, h('span', {}, t), h('b', {}, v)), tone = { High: 'documented', Medium: 'likely', Low: 'unproven' };
  const save = h('button', { type: 'button', hidden: !saver, class: 'saver', onclick: async () => { say(msg, ''); try { await saver.save({ filename: c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-autopsy.html', data: Report.html(c) }); say(msg, 'Saved.'); } catch (e) { if (e.code !== 'declined') say(msg, 'It could not be saved here. Copy the report instead.'); } } }, 'Save the report');
  return h('div', { class: 'rep' }, h('div', { class: 'facts' }, fact('Verdict', c.verdict.label), fact('Usually credited to', c.credited), c.live ? fact('Origin', c.found ? (c.shelf ? 'Found' : 'Found, on a first pass') : 'Not settled') : '', fact('Oldest point on the tree', dated ? dated.date : 'None found'), fact('Status', c.shelf ? Shelf.badges(c.shelf).join(', ') : c.live ? (c.pasted ? 'Pasted in, unchecked' : 'First pass') : 'Researched ' + c.researched)),
    h('p', { style: 'font-size:20px;margin:18px 0 0' }, c.verdict.line),
    c.findings.length ? [h('h3', {}, 'Findings'), c.findings.map(f => h('div', { class: 'find' }, h('p', {}, h('b', {}, f.claim)), h('p', {}, f.evidence + ref(f.src)), h('span', { class: 'chip ' + tone[f.conf] }, f.conf)))] : '',
    c.open.length ? [h('h3', {}, 'Still open'), h('ul', {}, c.open.map(o => h('li', {}, o)))] : '', h('h3', {}, 'How it was done'), h('p', { style: 'font-size:16px' }, c.method),
    h('details', { open: c.live }, h('summary', {}, `Sources (${c.sources.length})`), h('div', {}, h('ol', {}, c.sources.map(s => h('li', {}, link(s), h('span', {}, ' ' + Report.readAs(c, s).replace(/^./, x => x.toUpperCase()) + '.')))))),
    h('div', { class: 'acts' }, c.live && !c.shelf ? h('button', { type: 'button', class: 'main', onclick: () => send(c) }, 'Send this to the shelf') : '', c.shelf && c.shelf.stage !== 'checked' && Shelf.issue(shelf, c.shelf) ? h('a', { class: 'go', href: Shelf.issue(shelf, c.shelf), target: '_blank', rel: 'noopener noreferrer' }, 'Help check it') : '', copyBtn('Copy the report', () => Report.text(c), c.live && !c.shelf ? '' : 'main'), save, h('button', { type: 'button', onclick: () => keepsake(c) }, 'Make a picture'), c.live ? copyBtn('Copy the case file', () => JSON.stringify(c.file)) : '', msg), c.live && !c.shelf ? h('p', { class: 'fine' }, 'Anyone can paste your case file into this page, under “Do it in two steps”, to see the same tree.') : '');
}
async function keepsake(c) { if (document.fonts) await Promise.all([document.fonts.load('600 40px "Inter Tight"'), document.fonts.load('400 30px "Inter Tight"')]).catch(() => {}); const im = await Promise.race([Ink.bitmap(c.live ? 'sheep' : Ink.of(c.id)), new Promise(r => setTimeout(r, 2500, null))]);
  const cv = Report.picture(c, c.knit || { words: Knit.wordsFrom(c.claim), motif: 'sheep', wool: 'sand' }, null, im), d = $('#sheet'), name = c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.png', msg = h('span', { class: 'note', role: 'status' });
  d.replaceChildren(h('div', { class: 'dlg' }, h('img', { src: cv.toDataURL('image/png'), alt: `${c.title}. ${c.verdict.line}` }), h('p', { style: 'text-align:center;margin:0 auto' }, 'Press and hold the picture, or right-click it, to save it.'), h('div', { class: 'acts', style: 'justify-content:center' }, saver ? h('button', { type: 'button', onclick: () => cv.toBlob(async b => { try { await saver.save({ filename: name, data: b }); say(msg, 'Saved.'); } catch (e) { if (e.code !== 'declined') say(msg, 'It could not be saved here.'); } }) }, 'Save it') : '', h('button', { type: 'button', class: 'main', onclick: () => d.close() }, 'Close'), msg))); if (!d.open) d.showModal(); d.scrollTop = 0; }

/* the visitor's own thread */
const use = n => self.claude && claude.use ? Promise.resolve().then(() => claude.use(n)).catch(() => null) : Promise.resolve(null);
const sampling = use('sample').then(async s => s ? { s, lim: await s.limits().catch(() => null) } : null); use('downloads').then(d => { saver = d; document.querySelectorAll('.saver').forEach(b => { b.hidden = !d; }); });
const late = (p, t) => Promise.race([p, new Promise(r => setTimeout(() => r('late'), t))]);
const kind = () => document.querySelector('input[name=kind]:checked').value, openManual = () => { $('#manual').open = true; };
const WHY = { not_granted: 'Claude was not given permission, so nothing was searched. You can still do it in two steps below.', rate_limited: 'Your Claude allowance is used up for now, or too many searches are running. Try again later.', session_expired: 'Your Claude sign-in has run out. Sign in again and retry.', refused: 'declined', web_search_unavailable: 'Web search is not offered to you here. You can still do it in two steps below.', sampling_disabled: 'Claude is not available on this account. You can still do it in two steps below.' };
async function trace() {
  const q = $('#q').value.trim(), note = $('#askNote'); if (q.length < 8) { say(note, 'Type a little more, so there is a thread to pull.'); $('#q').focus(); return; }
  const b = $('#traceBtn'); b.disabled = true; say(note, 'Checking whether Claude can search from here...'); const got = await late(sampling, 12000); b.disabled = false; say(note, '');
  if (!got || got === 'late' || !got.lim || !got.lim.webSearch) { say(note, 'Live search is not available to you on this page. The two steps below do the same job in any assistant that can search the web.'); openManual(); return; }
  working(q); ctl = new AbortController(); const mine = ctl;
  try { const r = await got.s(Trace.prompt(q, kind()), { webSearch: true, signal: mine.signal, onText: ({ text }) => progress(text) }); if (mine.signal.aborted) return; settle(Trace.objects(r.text), q, { mode: 'search', sources: r.sources || [] }, r.truncated); }
  catch (e) { if (e.code === 'cancelled' || mine.signal.aborted) return; if (e.code === 'refused') return ending('declined', q); home(WHY[e.code] || 'The search stopped before it finished. Nothing was saved. You can try again.'); if (/not_granted|web_search|sampling|capab|declared/.test(e.code)) openManual(); }
  finally { if (ctl === mine) ctl = null; }
}
function home(t) { S.view = 'home'; go('bring'); show('home'); say('#askNote', t); $('#bring').scrollIntoView(); }
function working(q) {
  show('tracing'); history.replaceState(null, '', '#tracing'); scrollTo(0, 0); const st = stage({ words: Knit.wordsFrom(q), motif: 'sheep', wool: 'sand' }, { big: true }); sweater = st.s; sweater.tail = false; sweater.p = 1; S.guessLive = null;
  const opts = ['Who said it', 'When it happened', 'The numbers', 'The exact words', 'Nothing, it feels true'], box = h('div', { class: 'opts' }, opts.map((o, i) => h('button', { type: 'button', onclick: e => { S.guessLive = ['who', 'when', 'numbers', 'wording', 'none'][i]; box.querySelectorAll('button').forEach(b => b.classList.toggle('main', b === e.currentTarget)); } }, o)));
  $('#tracing').replaceChildren(h('div', { class: 'band grey', style: 'padding-top:0' }, h('div', { class: 'play' }, st.el, h('div', { class: 'panel' }, h('p', { class: 'claim' }, q), h('ul', { class: 'steps', id: 'steps', 'aria-live': 'polite' }, h('li', {}, 'Asking Claude to search. This can take a few minutes.')), h('p', { class: 'guess', style: 'margin-top:14px;color:var(--ink)' }, 'While it looks: which part feels shakiest to you?'), box, h('div', { class: 'acts' }, h('button', { type: 'button', onclick: () => { ctl && ctl.abort(); ctl = null; home('Stopped. Nothing was kept.'); } }, 'Stop'))))));
}
let shown = 0; function progress(text) { const s = Trace.steps(text), ul = $('#steps'); if (!ul) return; while (ul.children.length - 1 < s.length) ul.append(h('li', {}, s[ul.children.length - 1])); const writing = /"outcome"/.test(text); if (writing && !ul.querySelector('.w')) ul.append(h('li', { class: 'w' }, 'Knitting what it found into a tree.')); const knitTo = Math.min(.96, writing ? .8 : .12 + s.length * .09); if (1 - sweater.p < knitTo) sweater.to(1 - knitTo, ms(900)); }
function settle(objs, q, trust, cut) {
  const raw = objs.filter(o => o.outcome || o.nodes).pop(); if (raw && raw.claim && trust.mode === 'pasted') q = String(raw.claim);
  const r = Trace.normalise(raw, q, trust); if (r.type !== 'case') return ending(cut && r.type === 'broken' ? 'cut' : r.type, q);
  const c = r.case; c.file = { ...raw, claim: c.claim }; S.live = c; let hunch = -2; if (S.guessLive === 'none') hunch = -1; else if (S.guessLive) { const i = c.parts.findIndex(p => p.about === S.guessLive); hunch = i; if (i < 0) hunch = -2; }
  const resume = S.guessLive ? { hunch, skipHunch: true } : {}; S.guessLive = null; history.replaceState(null, '', '#yours'); open(c, resume); if (resume.skipHunch) { S.i = -1; c.asked = true; pull(); }
}
const END = { declined: [['This one is not', 'ours to unravel.'], 'It looks like it is about a private person, or meant to hurt someone. Pull the Thread is for stories that belong to everyone. Try a famous quote, a study or a fact you have always repeated.'], unclear: [['There is no thread', 'to hold on to yet.'], 'That did not look like a quote, a study, a fact or a story. Try writing it the way people usually say it.'],
  cold: [['The thread runs out here.', 'That is a real finding.'], 'The search did not return a page we could show you as evidence, so there is no origin to report. It may be a family saying, something very new, or something nobody has written down. If you know an older copy, you are ahead of the search.'], cut: [['The yarn got tangled.', 'Nothing was kept.'], 'The answer was cut short before it was complete. Trying again often works.'], broken: [['The yarn got tangled.', 'Nothing was kept.'], 'The answer did not come back in a form this page can draw. Trying again often works.'] };
function ending(type, q) { const [hd, t] = END[type] || END.broken; show('tracing'); history.replaceState(null, '', '#tracing'); scrollTo(0, 0); const u = h('div', { class: 'under', style: 'position:relative;left:auto;width:100%;top:0;max-width:420px;margin:0 auto' }); u.innerHTML = Exhibits.html('none'); const coldArt = type === 'cold' ? u : '';
  $('#tracing').replaceChildren(h('div', { class: 'band grey', style: 'padding-top:0' }, h('div', { class: 'play', style: coldArt ? '' : 'grid-template-columns:1fr' }, coldArt, h('div', { class: 'panel' }, type === 'declined' ? '' : h('p', { class: 'guess' }, q), two('h2', hd), h('p', { class: 'text' }, t), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'main', onclick: () => go('bring') }, 'Try another'), h('button', { type: 'button', onclick: () => go('home') }, 'All sweaters')))))); }
$('#ask').addEventListener('submit', e => { e.preventDefault(); trace(); });
$('#copyBrief').onclick = async () => { const q = $('#q').value.trim(); say('#briefNote', await copy(Trace.brief(q, kind())) ? (q ? 'Copied.' : 'Copied, with a blank for your text.') : 'Copying is blocked here.'); };
/* the shelf: everyone's stories */
function hangers() {
  const bare = () => { const x = $('#heroStage .hanger').cloneNode(true); x.querySelector('.nape').remove(); return x; }, empty = () => h('button', { type: 'button', class: 'empty', onclick: sendOne }, h('div', { class: 'stage' }, bare()), h('span', { class: 't1' }, h('b', {}, 'Empty hanger')), h('span', { class: 't' }, 'Your story could hang here.'));
  const card = e => { const st = stage(e.knit || { words: Knit.wordsFrom(e.claim), motif: 'sheep', wool: 'sand' }); return h('button', { type: 'button', 'data-shelf': e.id, onclick: () => go('c-' + e.id) }, st.el, h('span', { class: 't1' }, h('b', {}, e.title), h('span', { class: 'k' }, e.kind)), ...Shelf.badges(e).map(b => h('span', { class: 'chip ' + (e.stage === 'checked' ? 'documented' : 'likely') }, b)), h('span', { class: 't' }, 'Sent in by ' + e.sender)); };
  const n = shelf.stories.length; $('#shelf').replaceChildren(...shelf.stories.map(card), ...Array.from({ length: n < 4 ? 4 - n : 1 }, empty));
}
const pop = (...k) => { const d = $('#sheet'); d.replaceChildren(h('div', { class: 'dlg' }, ...k)); if (!d.open) d.showModal(); d.scrollTop = 0; }, closer = t => h('button', { type: 'button', onclick: () => $('#sheet').close() }, t || 'Close');
function sendOne() {
  if (S.live) return send(S.live);
  pop(h('h3', {}, 'Send a story to the shelf'), h('p', {}, 'A story needs its trail before it can hang here. You can start in two ways.'), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'main', onclick: () => { $('#sheet').close(); go('bring'); $('#q').focus({ preventScroll: true }); } }, 'Trace it here first'), h('button', { type: 'button', onclick: () => { $('#sheet').close(); openManual(); go('bring'); $('#caseFile').focus({ preventScroll: true }); } }, 'I have a finished trace'), closer()));
}
function send(c) {
  const file = JSON.stringify(c.file), f = Shelf.form(shelf, c, file), msg = h('p', { class: 'note', role: 'status' }), must = h('p', { class: 'fine' }, 'Please send only stories that belong to everyone. Nothing about a private person, and nothing meant to hurt someone. What you send is shared under CC BY 4.0.');
  if (!shelf.open) return pop(h('h3', {}, 'The shelf opens soon'), h('p', {}, 'Stories can be sent in once this project is public on GitHub. Until then, keep your trace: copy the case file and save it somewhere safe. This page can open it again.'), h('div', { class: 'acts' }, copyBtn('Copy the case file', () => file, 'main'), saver ? h('button', { type: 'button', onclick: async () => { try { await saver.save({ filename: 'my-thread.json', data: file }); say(msg, 'Saved.'); } catch (e) { if (e.code !== 'declined') say(msg, 'It could not be saved here. Copy it instead.'); } } }, 'Save it as a file') : '', closer()), msg, must);
  pop(h('h3', {}, 'Send this to the shelf'), h('p', {}, 'It hangs there as a candidate, with your GitHub name, until someone else has checked it.'), h('ol', { class: 'todo' }, h('li', {}, 'Open your sources once more. Does each one say what the trace says it does?'), h('li', {}, f.fits ? 'Open the form on GitHub. Your trace is already filled in.' : 'Open the form on GitHub. Your trace is copied for you, so paste it into the box called “The trace”.'), h('li', {}, 'Send the form. It needs a free GitHub account.')),
    h('div', { class: 'acts' }, h('a', { class: 'go', href: f.url, target: '_blank', rel: 'noopener noreferrer', onclick: async () => { if (!f.fits) say(msg, await copy(file) ? 'Your trace is copied. Paste it into the form.' : 'Copying is blocked here. Use the button beside this one.'); } }, 'Open the form'), copyBtn('Copy the case file', () => file), closer()), msg, must);
}
$('#sendOne').onclick = sendOne;
$('#caseFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 300000) return say('#pasteNote', 'That file is too big to be a case file.'); $('#paste').value = await f.text(); $('#usePaste').click(); };
$('#usePaste').onclick = () => { const t = $('#paste').value, objs = Trace.objects(t); if (!objs.some(o => o.outcome || o.nodes)) { say('#pasteNote', 'That does not hold a finished trace. Paste the whole answer, from the first curly bracket to the last.'); return; } say('#pasteNote', ''); S.guessLive = null; settle(objs, $('#q').value.trim() || 'Your thread', { mode: 'pasted' }); };
addEventListener('keydown', e => { if (S.view !== 'case' || $('#sheet').open || e.target.closest('input,textarea,button,a,summary')) return; if (e.key === 'ArrowDown' && !S.done && S.i >= 0 && !asking()) { e.preventDefault(); pull(); } });

/* sharing one story, one clue, or the whole trace. On the public site each has a small page of its own, made by tools/share-pages.mjs, so that its preview names the story. */
const shareable = c => !c.live || !!c.shelf;
function address(id, part) {
  const pages = self.claude ? shelf.open && shelf.site : document.documentElement.dataset.pages && location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
  return pages ? pages + id + '/' + (part ? part + '/' : '') : self.claude ? '' : location.href.split('#')[0] + '#' + id + (part ? '-' + part : '');
}
function share1(i) {
  const c = S.c, n = c.pulls.length, touch = !self.claude && navigator.share && matchMedia('(pointer:coarse)').matches;
  const row = (t, d, part) => { const u = address(c.id, part); return h('li', {}, h('div', {}, h('b', {}, t), h('p', {}, d), u ? h('p', { class: 'addr' }, u.replace(/^https:\/\//, '')) : ''), u ? h('div', { class: 'acts' }, copyBtn('Copy link', () => u, 'main'), touch ? h('button', { type: 'button', onclick: () => navigator.share({ title: c.title, url: u }).catch(() => {}) }, 'Send') : '') : ''); };
  const clue = i >= 0 ? row('Just this clue', `Clue ${i + 1} of ${n}. From there they can start over or keep pulling.`, 'clue-' + (i + 1)) : '', all = row('The whole story', 'It starts with their own hunch, and nothing is given away.');
  pop(h('h3', {}, 'Share ' + c.title), address(c.id) ? '' : h('p', {}, 'Links to single stories start working once this project is public.'), h('ul', { class: 'shares' }, clue, all, row('The trace and its sources', 'It opens on the family tree, so it gives the ending away.', 'trace')), h('div', { class: 'acts' }, closer()));
}

/* start, and come back to the same place when a new version reloads the page */
const snap = () => ({ q: $('#q').value, paste: $('#paste').value.slice(0, 60000), kind: kind(), view: S.view, hash: location.hash, i: S.i, hunch: S.hunch, said: S.said, done: S.done, live: S.live });
async function start(d) {
  try { const r = await fetch('community/index.json'), s = r.ok && await r.json(); if (!s || !Array.isArray(s.stories)) throw 0; shelf = s; hangers(); } catch { $('#community').hidden = true; }
  try { const r = await fetch('cases/index.json'); index = await r.json(); rack(); } catch { $('#rack').append(h('p', {}, 'The sweaters did not load. Check your connection and reload the page.')); }
  if (d && d.q != null) { $('#q').value = d.q; $('#paste').value = d.paste || ''; const k = document.querySelector(`input[value="${d.kind}"]`); if (k) k.checked = true; S.live = d.live || null; const at = (d.hash || '').slice(1), { id } = place(at); if (d.view === 'case' && id) { const c = id === 'yours' ? S.live : await load(id).catch(() => null); if (c) { history.replaceState(null, '', '#' + at); open(c, { i: d.i, hunch: d.hunch, said: d.said || {}, done: d.done }); return; } } }
  route();
}
const hot = self.claude && claude.hot; if (hot && hot.snapshot) hot.snapshot(snap); if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
self.PTT = { S, open, pull, finish, settle, working, progress, ending }; // for tests
}
