/* exhibits.js: what waits underneath each sweater. Small scenes built from the evidence itself, each with its ink painting.
   Every drawing shares one viewBox (240 by 250) and hangs its type on the same left edge. Text is set in the page's own font. */
const Exhibits = (() => {
  const t = (x, y, s, o = 'class="sm"') => `<text x="${x}" y="${y}" ${o}>${s}</text>`;
  const big = 'class="big"', b = 'class="b"', end = ' text-anchor="end"', mid = ' text-anchor="middle"', ink = '#24211e';
  const wrap = (label, body) => `<svg viewBox="0 0 240 250" role="img" aria-label="${label}">${body}</svg>`;
  const ink2 = (name, x, y, w, flip) => `<image href="${Ink.url(name)}" x="${flip ? -x - w : x}" y="${y}" width="${w}" height="${w}"${flip ? ' transform="scale(-1 1)"' : ''}/>`;
  const ln = (d, w = 2, c = ink, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
  const X = {
    monkeys: () => wrap('The 1967 study: two monkeys and a plastic cup',
      t(14, 24, 'Two monkeys.', big) + t(14, 46, 'One plastic cup.', big) + ink2('monkey', -8, 58, 124, 1) + ink2('monkey', 124, 58, 124) + `<path d="M111 148h19l-3 24h-13Z" fill="${ink}"/>` +
      t(14, 204, 'Wisconsin, 1967', b) + t(14, 224, 'No ladder. No bananas. No water.')),
    schmich: () => wrap('A newspaper column by Mary Schmich dated June 1, 1997, with a pigeon in front of it',
      `<path d="M14 6H226V244H14Z" fill="#fff" stroke="${ink}" stroke-width="1.500"/>` + t(26, 27, 'Sunday, June 1, 1997') + t(214, 27, '4C', 'class="sm"' + end) + ln('M26 37H214', 1.5) +
      ['Advice, like youth,', 'probably just wasted', 'on the young'].map((s, i) => t(26, 62 + i * 21, s, 'class="big" style="font-size:19px"')).join('') + t(26, 132, 'Mary Schmich', 'class="by"') +
      [0, 1, 2, 3, 4, 5, 6, 7].map(i => ln(`M28 ${152 + i * 11}H${i === 7 ? 76 : 112}`, 3.4, '#d3d1ce')).join('') + ink2('pigeon', 116, 126, 128)),
    frog: () => wrap('A frog leaping out of a pan. Goltz’s brainless frog died at 56 degrees, his whole frog at 42, and the slowly warmed frog near 38. Water boils at 100.',
      t(14, 24, 'Nobody boiled.', big) + `<path d="M34 112H134V134Q134 146 122 146H46Q34 146 34 134Z" fill="#fff" stroke="${ink}" stroke-width="2.400"/>` + ln('M134 118h34', 5) + ln('M35 122q8-5 16 0t16 0 16 0 16 0 16 0 18 0', 2) + ln('M78 106q8-26 44-30', 2, ink, 'stroke-dasharray="1 7"') + ink2('frog', 118, 20, 124) +
      [['38 °C', 'Slowest heat, 1875'], ['42 °C', 'Whole frog, 1869'], ['56 °C', 'Frog with no brain'], ['100 °C', 'Water boils']].map(([d, n], i) => t(14, 177 + i * 21, d, b) + t(72, 177 + i * 21, n)).join('')),
    rats: () => wrap('Average swims reported in the 1957 paper: minutes in cool water, about sixty hours in warm water',
      t(14, 24, 'Same paper, 1957.', big) + ink2('rat', 62, 20, 120) + `<path d="M15 92q9-6 18 0t18 0 18 0 18 0 17 0 18 0 18 0 18 0 17 0 17 0 17 0 18 0V134H15Z" fill="#d3d1ce"/>` + ln('M15 92q9-6 18 0t18 0 18 0 18 0 17 0 18 0 18 0 18 0 17 0 17 0 17 0', 2.4) + ln('M14 62V134H226V62', 2.4) +
      t(14, 162, 'Cool water', b) + `<path d="M14 170h2.500v10H14Z" fill="${ink}"/>` + t(24, 180, '10 to 15 minutes') + t(14, 208, 'Water at 95 °F', b) + `<path d="M14 216H226v10H14Z" fill="${ink}"/>` + t(14, 244, 'about 60 hours')),
    bamboo: () => { const h = [[.66, '0.66'], [1.85, '1.85'], [4, '4.0'], [6.7, '6.7'], [7.9, '7.9']];
      return wrap('Measured average heights of bamboo seedlings over five years: 0.66, 1.85, 4.0, 6.7 and 7.9 metres, beside a painted bamboo',
        t(14, 24, 'Nothing was hidden.', big) + t(14, 42, 'Seedling height in metres, by year') + ink2('panda', -14, 46, 112) + h.map(([v, l], i) => { const x = 28 + i * 45, H = v * 17; let s = `<rect x="${x - 4.5}" y="${216 - H}" width="9" height="${H}" fill="#fff" stroke="${ink}" stroke-width="2"/>`; for (let y = 216 - 15; y > 216 - H + 5; y -= 15) s += ln(`M${x - 6} ${y}h12`); if (H > 40) s += `<g fill="${ink}"><path d="M${x + 5} ${232 - H}q11-9 17-3q-7 8-17 3M${x - 5} ${246 - H}q-10-7-15-1q7 7 15 1"/></g>`; return s + t(x, 210 - H, l, b + mid) + t(x, 234, 'Year ' + (i + 1), 'style="font-size:12px"' + mid); }).join('') + ln('M10 216H230', 2.4) ); },
    zebra: () => wrap('After lions came close, collared zebras moved four to five kilometres and settled within 36 hours, not minutes',
      t(14, 24, 'Not minutes.', big) + ink2('zebra', 112, 8, 138) + ln('M22 140H132', 2.6, ink, 'stroke-dasharray="1 8"') + `<circle cx="22" cy="140" r="7" fill="${ink}"/>` + t(14, 120, 'Lion nearby', b) + t(14, 164, '4 to 5 km away') +
      `<path d="M14 186H226v10H14Z" fill="${ink}"/>` + t(14, 218, 'Under 36 hours', b) + t(14, 238, '192 night encounters, Zimbabwe')),
    hell: () => wrap('Two friends talking, 1943',
      t(14, 24, '“I’m going through hell!”', 'class="big" style="font-size:18px"') + ink2('friends', -14, 30, 168) + `<path d="M128 50H230V158H140L122 172L128 154Z" fill="${ink}"/>` + ['“Well, keep', 'on going.', 'That is no', 'place to', 'stop!”'].map((x, i) => t(139, 74 + i * 18, x, 'class="big w" style="font-size:16px"')).join('') +
      t(14, 214, 'Two friends, October 30, 1943', b) + t(14, 234, 'No Churchill in the room')),
    fourier: () => wrap('Summer 1794: order of 19 June, order of 11 July, Robespierre falls 27 July, Fourier free 11 August',
      t(14, 24, 'Summer 1794.', big) + ln('M22 54V204', 2.4) + [['19 June', 'First arrest order'], ['11 July', 'Ordered back into custody'], ['27 July', 'Robespierre falls'], ['11 August', 'Fourier is free']].map(([d, n], i) => `<circle cx="22" cy="${54 + i * 50}" r="6.500" fill="${i === 3 ? '#fff' : ink}" stroke="${ink}" stroke-width="2.400"/>` + t(42, 55 + i * 50, d, b) + t(42, 73 + i * 50, n)).join('') + ink2('cat', 128, 140, 116)),
    none: () => wrap('A half-painted sheep: no origin found', ink2('sheep-wash', 40, 4, 160) + t(14, 196, 'The thread runs', big) + t(14, 218, 'out here.', big) + t(14, 240, 'For now.'))
  };
  return { html: id => (X[id] ? X[id]() : null), has: id => !!X[id] };
})();
if (typeof module !== 'undefined') module.exports = Exhibits;
