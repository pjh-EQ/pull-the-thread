// Makes one small page for every link that can be shared: a story, each of its clues, and its trace.
// A link preview never sees the part of an address after #, so each of these needs a page to carry its title and picture.
// Usage, after copying the site into a folder: node tools/share-pages.mjs _site
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const out = process.argv[2]; if (!out || !existsSync(join(out, 'index.html'))) { console.error('Give the folder that holds the copied site.'); process.exit(1); }
const json = f => JSON.parse(readFileSync(join(out, f), 'utf8')), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const shelf = json('community/index.json'), site = shelf.site; if (!/^https:\/\/[\w.-]+\/([\w.-]+\/)*$/.test(site || '')) { console.error('community/index.json needs "site": the public address, ending in a slash.'); process.exit(1); }
const tags = (title, text, url, pic, alt) => `<meta property="og:type" content="website"><meta property="og:site_name" content="Pull the Thread"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${site}art/share/${pic}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="627"><meta property="og:image:alt" content="${esc(alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="description" content="${esc(text)}">`;
let n = 0;
function page(path, title, text, hash, pic, alt) {
  const url = site + path + '/', home = '../'.repeat(path.split('/').length) + '#' + hash; mkdirSync(join(out, path), { recursive: true }); n++;
  writeFileSync(join(out, path, 'index.html'), `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1">${tags(title, text, url, pic, alt)}<link rel="canonical" href="${esc(url)}"></head>\n<body style="font:18px/1.5 sans-serif;margin:40px"><p><a id="go" href="${esc(home)}">Open ${esc(title)}</a></p><script>location.replace(document.getElementById('go').href)</script></body></html>\n`);
}
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/, seen = new Set(['art', 'audio', 'cases', 'community', 'css', 'js']);
function story(id, title, claim, clues) { // nothing here gives the ending away
  if (!ID.test(id) || seen.has(id)) throw Error('This story needs another id: ' + id); seen.add(id);
  const pic = existsSync(join(out, 'art/share', id + '.png')) ? id : 'home', ask = 'Which detail feels wrong to you? Pull the thread and see where it began.', alt = pic === 'home' ? 'A row of knitted sweaters' : `A knitted sweater that is starting to unravel, for ${title}`;
  page(id, `Fact or fiction? ${title}`, `${claim} ${ask}`, id, pic, alt);
  page(id + '/trace', `${title}: the trace and its sources`, 'The family tree of this story, from its root to today, with every source we opened.', id + '-trace', pic, alt);
  for (let i = 1; i <= clues; i++) page(`${id}/clue-${i}`, `${title}: clue ${i} of ${clues}`, `${claim} Someone pulled the thread and sent you a clue.`, `${id}-clue-${i}`, pic, alt);
}
for (const c of json('cases/index.json')) story(c.id, c.title, c.claim, json(`cases/${c.id}.json`).pulls.length);
for (const e of shelf.stories) story('c-' + e.id, e.title, 'A story from the community shelf.', 0);
const f = join(out, 'index.html'), html = readFileSync(f, 'utf8'), made = html.replace('<html lang="en"', '<html lang="en" data-pages="1"').replace('<meta name="viewport"', tags('Pull the Thread', 'Eight stories everyone repeats, each one a knitted sweater. Start with your hunch, pull, and watch it unravel back to where it began.', site, 'home', 'Knitted sweaters, one for each story') + '<meta name="viewport"');
if (!made.includes('data-pages') || !made.includes('og:title')) { console.error('index.html has changed shape, so the tags did not go in.'); process.exit(1); }
// A phone may keep an old file for a while. Each script, style and sound gets an address that changes whenever its content does, so a new page never runs an old script or plays an old guitar.
const mark = path => createHash('sha256').update(readFileSync(join(out, path))).digest('hex').slice(0, 8), sound = join(out, 'js/sound.js');
writeFileSync(sound, readFileSync(sound, 'utf8').replace(/get\('([\w-]+\.mp3)'\)/g, (_, file) => `get('${file}?v=${mark('audio/' + file)}')`));
const stamped = made.replace(/(src|href)="((?:js|css)\/[\w.-]+)"/g, (_, at, path) => `${at}="${path}?v=${mark(path)}"`);
writeFileSync(f, stamped); console.log(`${n} pages to share`);
