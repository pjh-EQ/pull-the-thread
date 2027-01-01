/* shelf.js: stories sent in by other people. What each stage means, in words, and where the form is.
   A story is a candidate until someone other than its sender has opened every source and the project's owner has approved it. */
const Shelf = (() => {
  const day = d => { const x = new Date(d + 'T12:00:00Z'); return isNaN(x) ? '' : x.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); };
  const how = k => k.by === 'claude' ? 'with Claude, run by ' + k.who : 'by ' + k.who;
  const full = e => (e.checks || []).filter(k => k.opened === k.of && k.of > 0);
  const badges = e => e.stage !== 'checked' ? ['Candidate'] : [full(e).some(k => k.by === 'people') && 'Checked by people', full(e).some(k => k.by === 'claude') && 'Checked with Claude'].filter(Boolean);
  function line(e) { // one honest sentence or three about who did what
    const from = `Sent in by ${e.sender}${e.sent ? ' on ' + day(e.sent) : ''}.`; if (e.stage !== 'checked') return `Candidate. ${from} ` + ((e.checks || []).length ? 'Checking has started but is not finished. ' : 'No check has been approved yet. ') + 'Open its sources before you trust it.';
    return `${from} Checked ${full(e).map(k => `${how(k)} on ${day(k.on)} (${k.opened} of ${k.of} sources opened)`).join(', and ')}. Approved by ${e.approved.who}.`; }
  const issue = (s, e) => s.open && e.issue ? `https://github.com/${s.repo}/issues/${Number(e.issue)}` : '';
  function form(s, c, file) { // the form on GitHub, filled in as far as an address can carry
    const q = new URLSearchParams({ template: 'send-a-thread.yml', title: 'Thread: ' + c.title, claim: c.claim }); const long = new URLSearchParams(q); long.set('trace', file); const fits = long.toString().length < 6000; return { url: `https://github.com/${s.repo}/issues/new?${fits ? long : q}`, fits }; }
  return { line, badges, issue, form, full, day };
})();
if (typeof module !== 'undefined') module.exports = Shelf;
