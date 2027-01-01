// The community shelf. Used by .github/workflows/community.yml, and by hand:
//   node tools/community.mjs EVENT.json      hang a story, or answer /check, /approve or /take-down
//   node tools/community.mjs --verify        check everything on the shelf
// What it prints becomes a comment on the issue.
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), Trace = need('../js/trace.js'), Shelf = need('../js/shelf.js');
const DIR = process.env.SHELF_DIR ? new URL(`file://${process.env.SHELF_DIR}/`) : new URL('../community/', import.meta.url), at = f => new URL(f, DIR);
const read = () => JSON.parse(readFileSync(at('index.json'), 'utf8')), write = s => writeFileSync(at('index.json'), JSON.stringify(s, null, 1) + '\n'), today = () => new Date().toISOString().slice(0, 10);
const open = (raw, checked) => Trace.normalise(raw, raw.claim, { mode: 'community', checked });
const plain = (t, n) => Trace.str(t, n).replace(/[@#`<>[\]*_|]/g, ''); // nothing here may tag a person, link or format

function answers(body) { const out = {}; String(body || '').replace(/\r/g, '').split(/^### /m).slice(1).forEach(p => { const [k, ...v] = p.split('\n'), t = v.join('\n').trim(); out[k.trim()] = t === '_No response_' ? '' : t; }); return out; }

function hang(ev) {
  const s = read(), n = ev.issue.number, a = answers(ev.issue.body), text = (a['The trace'] || '').slice(0, 200000), raw = Trace.flatten(Trace.objects(text).filter(o => o.outcome || o.nodes || o.pulls).pop());
  if (s.stories.some(x => x.issue === n)) return 'This story is already on the shelf.';
  if (!raw) return 'There is no finished trace in this issue yet, so it can’t hang on the shelf. Anyone can trace it on the page and paste the case file here. Then take the **hang it** label off and put it back.';
  raw.claim = Trace.str(a['What do people say?'] || raw.claim, 400); const r = open(raw, false);
  if (r.type !== 'case') return 'This trace has no step that points to a source anyone can open, so it can’t hang on the shelf yet. Every source needs a web address that starts with https.';
  const c = r.case, id = `${n}-${c.title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'story'}`;
  writeFileSync(at(id + '.json'), JSON.stringify(raw, null, 1) + '\n');
  s.stories.unshift({ id, title: c.title, kind: c.kind, claim: c.claim, sender: ev.issue.user.login, sent: String(ev.issue.created_at || today()).slice(0, 10), issue: n, stage: 'candidate', sources: c.sources.length, checks: [] }); write(s);
  return `**${plain(c.title, 60)}** now hangs on the shelf as a candidate.\n\nIt has ${c.sources.length} sources. It moves up when someone other than its sender has opened every one of them. To help, follow \`docs/CHECK-A-THREAD.md\` and say here what you found.`;
}
function command(ev) {
  const s = read(), e = s.stories.find(x => x.issue === ev.issue.number), who = ev.comment.user.login, owner = ev.comment.author_association === 'OWNER', line = ev.comment.body.trim().split('\n')[0];
  const m = line.match(/^\/check (people|claude) (\d{1,3})\/(\d{1,3})(?:\s+(.*))?$/i);
  if (!m && !/^\/(approve|take-down|check)\b/.test(line)) return ''; if (!e) return 'This story is not on the shelf yet. Put the **hang it** label on it first.';
  if (m) {
    const by = m[1].toLowerCase(), opened = +m[2], of = +m[3]; if (who === e.sender) return 'You sent this story in, so someone else has to check it.'; if (of !== e.sources || opened > of) return `This story has ${e.sources} sources, so the check should end in /${e.sources}.`;
    e.checks = e.checks.filter(k => !(k.by === by && k.who === who)).concat({ by, who, on: today(), opened, of, note: plain(m[4] || '', 200) }); write(s);
    return opened === of ? 'That is a full check. It now waits for the owner to approve it with `/approve`.' : `Saved: ${opened} of ${of} sources opened. It stays a candidate until one person has opened all of them.`; }
  if (line.startsWith('/check')) return `Write it like this: \`/check people ${e.sources}/${e.sources}\` if you opened the sources yourself, or \`/check claude ${e.sources}/${e.sources}\` if Claude opened them for you.`;
  if (!owner) return 'Only the project’s owner can do that.';
  if (line.startsWith('/take-down')) { s.stories = s.stories.filter(x => x !== e); write(s); if (/^[a-z0-9-]+$/.test(e.id) && existsSync(at(e.id + '.json'))) unlinkSync(at(e.id + '.json')); return 'This story is off the shelf.'; }
  if (!Shelf.full(e).length) return 'Nobody has opened every source yet, so this stays a candidate.';
  e.stage = 'checked'; e.approved = { who, on: today() }; write(s); return `${Shelf.line(e).replace(/@/g, '')}\n\nIt now hangs as **${Shelf.badges(e).join('** and **')}**.`;
}
export function verify() {
  const s = read(), bad = [], ids = new Set(); s.stories.forEach(e => { const say = m => bad.push(`${e.id}: ${m}`); if (!/^[a-z0-9-]+$/.test(e.id) || ids.has(e.id)) return say('its id is not usable'); ids.add(e.id);
    if (!existsSync(at(e.id + '.json'))) return say('its file is missing'); const raw = JSON.parse(readFileSync(at(e.id + '.json'), 'utf8')), r = open(raw, e.stage === 'checked'); if (r.type !== 'case') return say('its trace cannot be opened'); if (r.case.sources.length !== e.sources) say('the number of sources has changed since it was hung');
    if (!['candidate', 'checked'].includes(e.stage)) say('unknown stage'); if (e.stage === 'checked' && !(e.approved && Shelf.full(e).some(k => k.who !== e.sender && k.of === e.sources))) say('it is marked as checked without a full check and an approval'); });
  console.log(bad.length ? bad.join('\n') : `The shelf is in order: ${s.stories.length} ${s.stories.length === 1 ? 'story' : 'stories'}`); return bad.length;
}
if (process.argv[2] === '--verify') process.exitCode = verify() ? 1 : 0;
else if (process.argv[2]) { const ev = JSON.parse(readFileSync(process.argv[2], 'utf8')), t = ev.comment ? command(ev) : hang(ev); if (t) console.log(t); }
