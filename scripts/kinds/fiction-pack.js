// History in Fiction and Art (Dec 2026): the pack of the Institute's own pages on the real history a work tells, the
// second source a writer may use (FICTION-GUIDE.md). The editor names the subjects in the wave's list.tsv:
//   slug TAB Wikipedia title TAB name TAB region TAB form TAB subjects
// subjects separated by " | ": an entry slug ("commodus") or a profile ("p:Roman Empire").
//   node scripts/kinds/fiction-pack.js <list.tsv> <out dir> [slugs …]
// Writes <out dir>/<slug>.md: for each entry its name, dates, description and longer text ("told in more detail"); for
// each profile its years, info, facts, takeaways, key events, summary and sections. Stops on an unknown subject.
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '..', '..');
const argv = process.argv.slice(2), WP2 = (argv.find(a => a.startsWith('--wp2=')) || '').slice(6);
const [list, out, ...only] = argv.filter(a => !a.startsWith('--'));
if (!out) { console.error('usage: fiction-pack.js <list.tsv> <out dir> [--wp2=<dir>] [slugs …]'); process.exit(1); }
// "w:Title": where the site has no page on a central subject, its Wikipedia article (saved by fetch-articles.js into
// <wp2>/<slug of the title>.txt) is put into the pack instead, marked as such
const tslug = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const b = {};
for (const f of ['shared-data.js', 'empire-profiles.js', 'empire-glance.js', 'empire-facts.js'])
  vm.runInNewContext(fs.readFileSync(path.join(R, f), 'utf8') + '\n;for (const k of ["EMPIRES","EMPIRE_INFO","EMPIRE_PROFILES","GLANCE","EMPIRE_FACTS","PROFILE_KINDS"]) { try { this[k] = eval(k); } catch (e) {} }', b);
const ed = {}; vm.runInNewContext(fs.readFileSync(path.join(R, 'encyclopedia-data.js'), 'utf8') + '\n;this.X = ENCYCLOPEDIA;', ed);
const ENT = {}; for (const x of ed.X) if (x) ENT[x.slug] = x;
const MORE = require('../entries/more-store.js').readAll();
const plain = h => String(h || '').replace(/\[\[e:[^|\]]*\|([^\]]*)\]\]/g, '$1').replace(/<\/(p|li)>/g, '\n').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&#8217;|&rsquo;/g, '’').replace(/&#8212;|&mdash;/g, '—').replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/g, ' ')
  .replace(/[ \t]+/g, ' ').replace(/\n\s*/g, '\n').trim();
fs.mkdirSync(out, { recursive: true });
const bad = []; let n = 0;
for (const l of fs.readFileSync(list, 'utf8').split(/\r?\n/)) {
  if (!l.trim() || l.startsWith('#')) continue;
  const [slug, , name, , form, subj] = l.split('\t'); if (only.length && !only.includes(slug)) continue;
  let md = '# The real history behind ' + name + ' (' + form + ')\n\nThe Institute\'s own pages on the people, places and events it tells.\n';
  for (const s of String(subj || '').split('|').map(x => x.trim()).filter(Boolean)) {
    if (s.startsWith('w:')) {
      const f = path.join(WP2, tslug(s.slice(2)) + '.txt'); if (!WP2 || !fs.existsSync(f)) { bad.push(slug + ': no saved article ' + s); continue; }
      md += '\n\n## Wikipedia article: ' + s.slice(2) + ' (the site has no page of its own on this)\n\n' + fs.readFileSync(f, 'utf8').replace(/^Source: .*\nTitle: .*\n+/, '').trim() + '\n';
    } else if (s.startsWith('p:')) {
      const pn = s.slice(2), e = b.EMPIRES.find(x => x.name === pn); if (!e) { bad.push(slug + ': no profile ' + pn); continue; }
      const p = b.EMPIRE_PROFILES[pn] || {}, g = b.GLANCE[pn] || {}, fx = b.EMPIRE_FACTS[pn] || {}, k = b.PROFILE_KINDS[e.kind || 'polity'];
      md += '\n\n## Profile: ' + pn + ' (' + (e.span || ((e.start < 0 ? -e.start + ' BCE' : e.start) + ' to ' + (e.end == null ? 'today' : e.end < 0 ? -e.end + ' BCE' : e.end))) + ')\n\n' + plain(b.EMPIRE_INFO[pn]) + '\n';
      if (Object.keys(fx).length) md += '\n' + Object.entries(fx).map(([a, v]) => '- ' + a + ': ' + plain(v)).join('\n') + '\n';
      md += '\nTakeaways:\n' + (g.t || []).map(t => '- ' + plain(t)).join('\n') + '\n\nKey events:\n' + (g.ev || []).map(v => '- ' + plain(v[0]) + ': ' + plain(v[1])).join('\n') + '\n';
      md += '\nSummary: ' + plain(p.summary) + '\n';
      const secs = k ? k.sections.map(x => x[0]) : Object.keys(p).filter(x => x !== 'summary' && x !== 'references');
      for (const sk of secs) if (p[sk]) md += '\n### ' + sk + '\n' + plain(p[sk]) + '\n';
    } else {
      const x = ENT[s]; if (!x) { bad.push(slug + ': no entry ' + s); continue; }
      md += '\n\n## Entry: ' + x.name + (x.dates ? ' (' + x.dates + ')' : '') + '\n\n' + plain(x.desc) + '\n';
      for (const [h, ps] of MORE[s] || []) md += '\n### ' + h + '\n' + ps.map(plain).join('\n') + '\n';
    }
  }
  fs.writeFileSync(path.join(out, slug + '.md'), md); n++;
}
if (bad.length) { console.error(bad.length + ' unknown subjects:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log(n + ' packs in ' + out);
