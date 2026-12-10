// stats-pack.js <work folder> [--per=15]: the packs for the reasons behind the "Historical analysis" scores
// (epoch-stats.js). Each profile with scores gets its scores, tags, span, region and its own text as plain words (the six
// sections and summary of empire-profiles.js, the takeaways, "Did you know?" and key events of empire-glance.js, the key
// facts of empire-facts.js). Writes <work>/pack/<n>.json (one per profile, n = its place in the list), <work>/batch-N.tsv
// (the profiles of each writer: n TAB name) and <work>/list.tsv. The writers answer in <work>/out/<n>.json.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..', '..', '..');
const work = process.argv[2]; if (!work) { console.error('usage: stats-pack.js <work> [--per=15]'); process.exit(1); }
const per = +((process.argv.find(a => a.startsWith('--per=')) || '=15').split('=')[1]);
const c = { document: { addEventListener() {} }, window: {} }; vm.createContext(c);
const run = (f, tail) => vm.runInContext(fs.readFileSync(path.join(R, f), 'utf8') + ';' + tail, c);
run('epoch-stats.js', 'this.S = EMPIRE_STATS_BY_NAME; this.D = STAT_DIMENSIONS');
run('empire-profiles.js', 'this.P = EMPIRE_PROFILES');
run('empire-glance.js', 'this.G = GLANCE');
run('empire-facts.js', 'this.F = EMPIRE_FACTS');

run('shared-data.js', 'this.E = EMPIRES; this.span = profileSpanText');
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const names = Object.keys(c.S).sort((a, b) => c.S[a].rank - c.S[b].rank);
fs.mkdirSync(path.join(work, 'pack'), { recursive: true }); fs.mkdirSync(path.join(work, 'out'), { recursive: true });
const list = [];
names.forEach((n, i) => {
  const e = c.E.find(x => x.name === n) || {}, p = c.P[n] || {}, g = c.G[n] || {}, f = c.F[n] || {};
  const text = [];
  for (const k of Object.keys(p)) text.push('## ' + k + '\n' + plain(p[k]));
  if (g.t) text.push('## takeaways\n' + g.t.map(plain).join('\n'));
  if (g.dyk) text.push('## did you know\n' + plain(g.dyk));
  if (g.ev) text.push('## key events\n' + g.ev.map(x => plain(x[0]) + ': ' + plain(x[1])).join('\n'));
  const fx = Object.entries(f).filter(x => x[1]).map(x => x[0] + ': ' + plain(x[1]));
  if (fx.length) text.push('## key facts\n' + fx.join('\n'));
  let sp = ''; try { sp = c.span(e); } catch (er) { sp = ''; }
  const pk = { n: i + 1, name: n, region: e.region || '', years: sp, scores: c.S[n].stats, overall: c.S[n].overall, tags: c.S[n].tags, text: text.join('\n\n') };
  fs.writeFileSync(path.join(work, 'pack', (i + 1) + '.json'), JSON.stringify(pk, null, 1));
  list.push((i + 1) + '\t' + n);
});
fs.writeFileSync(path.join(work, 'list.tsv'), list.join('\n') + '\n');
let b = 0; for (let i = 0; i < list.length; i += per) fs.writeFileSync(path.join(work, 'batch-' + (++b) + '.tsv'), list.slice(i, i + per).join('\n') + '\n');
console.log(list.length + ' profiles, ' + b + ' batches of ' + per);
