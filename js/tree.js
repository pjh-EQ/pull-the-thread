/* tree.js: lays out a family tree of versions and draws it with right angles and tight rounded bends.
   Nodes arrive oldest first: {id, from, also:[{from, link}], date, title, role, link}. Pure layout is separate from drawing so it can be tested. */
const Tree = (() => {
  const MAX = 6; // more lanes than this and the tree stops being readable on a phone
  function layout(nodes) { // draw every second parent if there is room, else only the documented ones, else none
    let L; for (const keep of [() => true, m => m.link === 'documented', () => false]) { L = place(nodes, keep); if (L.lanes <= MAX) break; } return L;
  }
  function place(nodes, keep) {
    const ix = new Map(nodes.map((n, i) => [n.id, i])), N = nodes.length;
    const kids = nodes.map(() => []), depth = Array(N).fill(1);
    nodes.forEach((n, i) => { if (n.from != null && ix.has(n.from)) kids[ix.get(n.from)].push(i); });
    for (let i = N - 1; i >= 0; i--) for (const k of kids[i]) depth[i] = Math.max(depth[i], 1 + depth[k]);
    const heir = kids.map(ks => ks.length ? ks.reduce((a, b) => depth[b] > depth[a] ? b : a) : -1); // the longest line goes straight on
    const lane = Array(N).fill(0), busy = []; // busy[lane] = [[from, to], ...]
    const merges = []; nodes.forEach((n, i) => (n.also || []).forEach(a => { if (ix.has(a.from) && ix.get(a.from) < i) merges.push({ p: ix.get(a.from), c: i, link: a.link }); }));
    const extra = merges.filter(m => !keep(m)); for (const m of extra) merges.splice(merges.indexOf(m), 1);
    const end = i => { let j = i; while (heir[j] >= 0) j = heir[j]; return Math.max(j, ...merges.filter(m => m.p === j).map(m => m.c)); }; // a lane stays reserved until its last merge
    const free = (l, a, b) => !(busy[l] || []).some(([x, y]) => a <= y && b >= x);
    const take = (l, a, b) => (busy[l] = busy[l] || []).push([a, b]);
    for (let i = 0; i < N; i++) {
      const p = nodes[i].from != null && ix.has(nodes[i].from) ? ix.get(nodes[i].from) : -1;
      if (p >= 0 && heir[p] === i) { lane[i] = lane[p]; continue; }
      const a = p >= 0 ? p : i, b = end(i), base = p >= 0 ? lane[p] : 0; let best = -1;
      for (let d = 0; best < 0; d++) for (const l of [base + d, base - d]) if (l >= 0 && best < 0 && free(l, a, b)) best = l;
      lane[i] = best; take(best, a, b);
    }
    const drawn = [], noted = [...extra];
    for (const m of merges) (heir[m.p] < 0 && lane[m.p] !== lane[m.c] ? drawn : noted).push(m); // others are named on the card instead
    const edges = []; nodes.forEach((n, i) => { const p = ix.get(n.from); if (n.from != null && p != null) edges.push({ p, c: i, link: n.link, merge: false }); });
    drawn.forEach(m => edges.push({ ...m, merge: true }));
    // wide screens: let neighbours in time share a row when nothing would cross a card
    const row = Array(N).fill(0), inRow = []; let R = -1;
    const clash = set => { const at = j => set.includes(j); for (const e of edges) { const hr = e.merge ? e.c : e.p; if (!at(hr) || lane[e.p] === lane[e.c]) continue; const [lo, hi] = [Math.min(lane[e.p], lane[e.c]), Math.max(lane[e.p], lane[e.c])]; if (set.some(j => j !== hr && lane[j] >= lo && lane[j] <= hi)) return true; } return false; };
    for (let i = 0; i < N; i++) {
      const cur = inRow[R] || [], linked = cur.some(j => edges.some(e => e.p === j && e.c === i)) || cur.some(j => lane[j] === lane[i]);
      if (R >= 0 && cur.length && !linked && !clash([...cur, i])) cur.push(i); else inRow[++R] = [i]; row[i] = R;
    }
    return { lane, row, lanes: Math.max(...lane) + 1, rows: R + 1, edges, noted, kids };
  }
  const NS = 'http://www.w3.org/2000/svg', r = 9;
  const INK = { documented: '#1f7a4d', likely: '#8a6500', unproven: '#a32020' }, DASH = { documented: '', likely: '9 7', unproven: '1 7' };
  const cap = x => (x >= 0 ? 1 : -1);
  function pathFor(e, a, b) { // a and b: {x, y, top, bottom, left, right}
    if (Math.abs(a.x - b.x) < 1) return `M${a.x} ${a.bottom}V${b.top}`;
    const d = cap(b.x - a.x);
    return e.merge ? `M${a.x} ${a.bottom}V${b.y - r}Q${a.x} ${b.y} ${a.x + d * r} ${b.y}H${d > 0 ? b.left : b.right}` : `M${d > 0 ? a.right : a.left} ${a.y}H${b.x - d * r}Q${b.x} ${a.y} ${b.x} ${a.y + r}V${b.top}`;
  }
  function draw(svg, edges, box) {
    svg.replaceChildren(); const halo = [], line = [];
    for (const e of edges) { const d = pathFor(e, box[e.p], box[e.c]); for (const [w, arr] of [[9, halo], [3, line]]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); if (w === 9) p.setAttribute('class', 'halo'); else p.setAttribute('stroke', INK[e.link] || INK.unproven); p.setAttribute('stroke-width', w); if (w === 3) { p.setAttribute('stroke-linecap', 'round'); if (DASH[e.link]) p.setAttribute('stroke-dasharray', DASH[e.link]); } arr.push(p); } }
    // straight runs first, then each bend with a halo so crossings read like yarn passing over yarn
    edges.map((e, i) => i).sort((a, b) => (Math.abs(box[edges[a].p].x - box[edges[a].c].x) > 1) - (Math.abs(box[edges[b].p].x - box[edges[b].c].x) > 1)).forEach(i => svg.append(halo[i], line[i]));
  }
  return { layout, draw, INK, DASH };
})();
if (typeof module !== 'undefined') module.exports = Tree;
