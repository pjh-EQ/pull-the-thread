// Checks every case file: node tools/check-cases.mjs
import { readFileSync } from 'node:fs';
const dir = new URL('../cases/', import.meta.url), read = f => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const GRADE = ['documented', 'likely', 'unproven'], ROLE = ['origin', 'version', 'deadend', 'correction', 'living'];
let bad = 0;
for (const { id } of read('index.json')) {
  const c = read(id + '.json'), out = [], say = m => out.push(m), ids = new Set(c.sources.map(s => s.id));
  const need = (o, keys, at) => keys.forEach(k => { if (o[k] === undefined || o[k] === '') say(`${at}: "${k}" is missing`); });
  const refs = (a, at, must = true) => { if (must && !(a && a.length)) say(`${at}: no source`); (a || []).forEach(s => ids.has(s) || say(`${at}: source ${s} is not listed`)); };
  const grade = (g, at) => GRADE.includes(g) || say(`${at}: unknown grade "${g}"`);
  need(c, ['id', 'kind', 'title', 'claim', 'credited', 'verdict', 'parts', 'pulls', 'asks', 'original', 'nodes', 'versions', 'wonder', 'findings', 'open', 'method', 'sources', 'knit', 'researched'], 'case');
  if (c.id !== id) say('the id does not match the file name');
  c.parts.forEach((p, i) => { need(p, ['t', 'about', 'truth'], `part ${i}`); grade(p.status, `part ${i}`); });
  c.pulls.forEach((p, i) => { need(p, ['kind', 'head', 'text'], `pull ${i}`); grade(p.status, `pull ${i}`); refs(p.src, `pull ${i}`, p.status !== 'unproven'); });
  Object.entries(c.asks).forEach(([k, a]) => { if (!c.pulls[k]) say(`guess ${k}: no such pull`); if (!a.options[a.right]) say(`guess ${k}: the right answer is not an option`); });
  const seen = new Set();
  c.nodes.forEach(n => { const at = `node ${n.id}`; need(n, ['date', 'title', 'text'], at); ROLE.includes(n.role) || say(`${at}: unknown role`); grade(n.link, at); [n.from, ...(n.also || []).map(a => a.from)].forEach(p => { if (p && !seen.has(p)) say(`${at}: its parent ${p} must come first`); }); refs(n.src, at, n.link !== 'unproven'); seen.add(n.id); });
  refs(c.original.src, 'original'); refs(c.wonder.src, 'wonder'); c.findings.forEach((f, i) => { need(f, ['claim', 'evidence', 'conf'], `finding ${i}`); refs(f.src, `finding ${i}`, f.conf !== 'Low'); });
  c.sources.forEach(s => { need(s, ['title', 'read'], `source ${s.id}`); if (s.url && !/^https?:\/\//.test(s.url)) say(`source ${s.id}: not a web address`); });
  console.log(out.length ? `✗ ${id}\n  ${out.join('\n  ')}` : `✓ ${id}: ${c.pulls.length} pulls, ${c.nodes.length} versions in the tree, ${c.sources.length} sources`); bad += out.length;
}
console.log(bad ? `${bad} to fix` : 'All cases pass'); process.exitCode = bad ? 1 : 0;
