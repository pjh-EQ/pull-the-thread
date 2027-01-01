/* report.js: the parts people take away. Plain text to copy, a self-contained page to save, and a picture to share. */
const Report = (() => {
  const LINK = { documented: 'Documented', likely: 'Likely', unproven: 'Unproven' };
  const READ = { source: 'read at the source', secondhand: 'known second-hand', found: 'found by search, not read in full' };
  const plain = l => LINK[l] || l;
  const q = t => /^“.*”$/.test(t) ? t : `“${t}”`; // no doubled quote marks
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const readAs = (c, s) => c.shelf ? (c.shelf.stage === 'checked' ? 'opened by the checker' : 'sent in, not checked') : c.pasted ? 'pasted in, not checked' : READ[s.read] || '';
  const banner = c => c.shelf ? Shelf.line(c.shelf) + ' ' + c.method : c.live ? (c.pasted ? 'PASTED IN, NOT CHECKED. ' : 'FIRST PASS. ') + c.method : 'Researched on ' + c.researched + '. ' + c.method;
  const nums = c => new Map(c.sources.map((s, i) => [s.id, i + 1]));
  function text(c) {
    const n = nums(c), ref = a => a && a.length ? ' [' + a.map(x => n.get(x)).filter(Boolean).join(', ') + ']' : '', L = [];
    L.push('THE AUTOPSY OF A STORY: ' + c.title, 'From Pull the Thread', '', 'As people tell it: ' + c.claim, 'Usually credited to: ' + c.credited, 'Verdict: ' + c.verdict.label + '. ' + c.verdict.line, '', banner(c), '');
    if (c.original) L.push(c.live && !c.found ? 'THE STRONGEST LEAD (NOT SETTLED)' : 'THE ORIGINAL', [c.original.name, c.original.date, c.original.place].filter(Boolean).join('. '), c.original.really + ref(c.original.src), '');
    if (c.parts.length) L.push('EACH DETAIL, CHECKED', ...c.parts.map(p => `- ${p.t}: ${plain(p.status)}. ${p.truth}${ref(p.src)}`), '');
    L.push('FAMILY TREE', ...c.nodes.map(x => { const p = c.nodes.find(y => y.id === x.from); return `- ${x.date}: ${x.title}. ${p ? `From ${q(p.title)} (${plain(x.link).toLowerCase()} link).` : `Starting point (${plain(x.link).toLowerCase()}).`}${x.change ? ' Changed: ' + x.change + '.' : ''}${ref(x.src)}`; }), '');
    if (c.findings.length) L.push('FINDINGS', ...c.findings.map(f => `- ${f.claim} Confidence: ${f.conf}. ${f.evidence}${ref(f.src)}`), '');
    if (c.wonder) L.push('DID YOU KNOW', c.wonder.head.join(' '), c.wonder.text + ref(c.wonder.src), '');
    if (c.open.length) L.push('STILL OPEN', ...c.open.map(o => '- ' + o), '');
    L.push('SOURCES', ...c.sources.map((s, i) => `${i + 1}. ${s.title} (${readAs(c, s)})${s.url ? '\n   ' + s.url : ''}`), '', 'Pull the Thread, created by Peter Jin Hong, humans+AI.');
    return L.join('\n');
  }
  function html(c) {
    const body = text(c).split('\n'), out = []; let list = false;
    body.forEach((l, i) => { const li = l.startsWith('- '); if (li && !list) out.push('<ul>'); if (!li && list) out.push('</ul>'); list = li;
      if (i === 0) out.push(`<h1>${esc(l)}</h1>`); else if (li) out.push(`<li>${esc(l.slice(2))}</li>`); else if (/^[A-Z ,]{6,}$/.test(l)) out.push(`<h2>${esc(l.charAt(0) + l.slice(1).toLowerCase())}</h2>`); else if (/^ {3}https:/.test(l)) out.push(`<p class="u"><a href="${esc(l.trim())}">${esc(l.trim())}</a></p>`); else if (l) out.push(`<p>${esc(l)}</p>`); });
    return `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.title)}: the autopsy</title><style>body{font:17px/1.5 "Helvetica Neue",Helvetica,Arial,sans-serif;color:#161513;background:#fff;max-width:44em;margin:0 auto;padding:28px 18px}h1{font-size:36px;line-height:1.05;letter-spacing:-.035em}h2{font-size:21px;margin:30px 0 8px;border-top:2px solid #161513;padding-top:10px}p{margin:0 0 9px}li{margin-bottom:7px}.u{margin:-6px 0 10px 20px;font-size:14px;overflow-wrap:anywhere}</style>${out.join('\n')}</html>`;
  }
  function lines(q, s, w) { const out = []; let l = ''; for (const x of String(s).split(' ')) { const t = l ? l + ' ' + x : x; if (q.measureText(t).width > w && l) { out.push(l); l = x; } else l = t; } if (l) out.push(l); return out; }
  function fit(q, s, w, font, size, min, max) { for (; ; size -= 2) { q.font = font.replace('$', size); const L = lines(q, s, w); if (L.length <= max || size <= min) return { L: L.slice(0, max).map((x, i) => i === max - 1 && L.length > max ? x.replace(/\W*\s*\S*$/, '') + '…' : x), size }; } }
  function picture(c, knit, make, pal) { // 1080 by 1350, ready for a phone or a post
    const cv = make ? make(1080, 1350) : Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), q = cv.getContext('2d'), serif = '600 $px "Inter Tight", Helvetica, Arial, sans-serif', sans = '400 $px "Inter Tight", Helvetica, Arial, sans-serif', bold = serif;
    q.fillStyle = '#fff'; q.fillRect(0, 0, 1080, 1350); q.fillStyle = '#d3d1ce'; q.fillRect(0, 0, 1080, 560); if ('letterSpacing' in q) q.letterSpacing = '-1px';
    const sw = make ? make(10, 10) : document.createElement('canvas'), S = new Knit.Sweater(sw, knit, make ? { createCanvas: () => make(10, 10) } : {}); S.p = .3; S.size(560, 1); q.drawImage(sw, 80, 50); if (pal) q.drawImage(pal, 610, 110, 450, 450);
    let y = 640; const put = (r, x, lh, col) => { q.fillStyle = col; r.L.forEach(l => { q.fillText(l, x, y); y += r.size * lh; }); };
    put(fit(q, c.claim, 920, serif, 46, 30, 5), 80, 1.2, '#161513'); y += 26;
    q.fillStyle = '#161513'; q.fillRect(80, y - 24, 920, 3); y += 34;
    const head = c.original && (!c.live || c.found) ? [c.original.name.replace(/,? “.*$/, ''), c.original.date].filter(Boolean).join(', ') : 'No origin found, for now';
    q.font = bold.replace('$', 30); q.fillStyle = '#5b5955'; q.fillText(c.original && (!c.live || c.found) ? 'Pull the thread and you reach' : 'We pulled the thread', 80, y); y += 52;
    put(fit(q, head, 920, serif, 50, 32, 3), 80, 1.15, '#161513'); y += 12;
    put(fit(q, c.verdict.line, 920, sans, 32, 26, 4), 80, 1.35, '#161513');
    q.font = bold.replace('$', 26); q.fillStyle = '#5b5955'; q.fillText((c.shelf ? (c.shelf.stage === 'checked' ? 'Checked by the community.  ' : 'A candidate, not checked yet.  ') : c.live ? 'A first pass, not checked in full.  ' : '') + 'Pull the Thread', 80, 1300);
    return cv;
  }
  return { text, html, picture, plain, readAs, nums, q };
})();
if (typeof module !== 'undefined') module.exports = Report;
