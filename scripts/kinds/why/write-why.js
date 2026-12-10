// write-why.js <work folder> [--dry]: gathers the reasons behind the "Historical analysis" scores (out/<n>.json, checked by
// check-why.js) into scripts/stats-why.js (STATS_WHY {profile: [[label, score, sentence] x 8]}, read by generator.html), and
// applies the score changes the editor accepted, scripts/kinds/why/changes.tsv (profile TAB key TAB new score TAB reason),
// to epoch-stats.js: the score, the overall (moved by the change over eight, to one decimal) and every rank (by overall,
// highest first; ties keep their old order). The editor's sentence fixes are scripts/kinds/why/fixes.json
// [[profile, key, old text, new text]], each matching once. A profile without a file keeps no reasons (its page shows none).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..', '..', '..');
const work = process.argv[2]; if (!work) { console.error('usage: write-why.js <work> [--dry]'); process.exit(1); }
const dry = process.argv.includes('--dry');
const statsFile = path.join(R, 'epoch-stats.js');
let st = fs.readFileSync(statsFile, 'utf8');
const c = { document: { addEventListener() {} }, window: {} }; vm.createContext(c);
vm.runInContext(st + ';this.S = EMPIRE_STATS_BY_NAME; this.D = STAT_DIMENSIONS', c);
const S = c.S, D = c.D;
const LABEL = { militaryPower: 'Military', territorialReach: 'Territory', economicStrength: 'Economy', tradeNetworks: 'Trade',
  administrativeSophistication: 'Administration', culturalIntellectualOutput: 'Culture', institutionalLongevity: 'Longevity',
  historicalInfluence: 'Influence' };
const q = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
// the editor's accepted changes
const chf = path.join(__dirname, 'changes.tsv'), changes = {};
if (fs.existsSync(chf)) for (const l of fs.readFileSync(chf, 'utf8').split('\n')) {
  if (!l.trim() || l.startsWith('#')) continue;
  const [n, k, v] = l.split('\t'); if (!S[n] || !(k in S[n].stats) || !/^\d+$/.test(v)) throw new Error('changes.tsv: ' + l);
  (changes[n] = changes[n] || {})[k] = +v;
}
let moved = 0;
for (const n of Object.keys(changes)) {
  const e = S[n]; let delta = 0;
  for (const [k, v] of Object.entries(changes[n])) { delta += v - e.stats[k]; e.stats[k] = v; moved++; }
  e.overall = Math.round((e.overall + delta / 8) * 10) / 10;
}
const order = Object.keys(S).sort((a, b) => S[b].overall - S[a].overall || S[a].rank - S[b].rank);
order.forEach((n, i) => { S[n].rank = i + 1; });
// rewrite each entry's head and stats line in place
let edited = 0;
for (const n of Object.keys(S)) {
  const e = S[n], head = '  ' + q(n) + ': { rank:';
  const i = st.indexOf(head); if (i < 0) throw new Error('not found in epoch-stats.js: ' + n);
  const j = st.indexOf('} }', i); if (j < 0) throw new Error('no end: ' + n);
  const old = st.slice(i, j + 3);
  const tags = old.match(/tags:\[[^\]]*\]/)[0];
  const neu = head + e.rank + ', overall:' + e.overall.toFixed(1) + ', ' + tags + ',\n    stats:{ ' +
    D.map(d => d.key + ':' + e.stats[d.key]).join(', ') + ' } }';
  if (neu !== old) { st = st.slice(0, i) + neu + st.slice(j + 3); edited++; }
}
st = st.replace(/\/\/ \d+ entries sorted by overall score descending; rank = position in list \(1-indexed\)/,
  '// ' + order.length + ' entries; rank = place by overall score, highest first (scripts/kinds/why/write-why.js keeps it)');
// the sentences
const fxf = path.join(__dirname, 'fixes.json'), fixes = fs.existsSync(fxf) ? JSON.parse(fs.readFileSync(fxf, 'utf8')) : [];
const list = fs.readFileSync(path.join(work, 'list.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t'));
const out = {}; let missing = 0;
for (const [n, name] of list) {
  const f = path.join(work, 'out', n + '.json');
  if (!fs.existsSync(f)) { missing++; continue; }
  const o = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (o.name !== name) throw new Error(f + ': name ' + o.name);
  for (const [p, k, a, b] of fixes) if (p === name) {
    const s = o.why[k]; if (!s || s.split(a).length !== 2) throw new Error('fix does not match once: ' + p + ' ' + k + ' ' + a);
    o.why[k] = s.replace(a, () => b);
  }
  out[name] = D.map(d => [LABEL[d.key], S[name].stats[d.key], o.why[d.key].trim()]);
}
const js = '// stats-why.js — the reasons behind each profile\'s "Historical analysis" scores: [label, score, the facts of the\n' +
  '// profile it rests on]. Written by scripts/kinds/why/write-why.js from the writers\' sentences (WHY-GUIDE.md); read by\n' +
  '// generator.html. Do not edit by hand.\nvar STATS_WHY = {\n' +
  Object.keys(out).map(n => '  ' + JSON.stringify(n) + ': ' + JSON.stringify(out[n])).join(',\n') + '\n};\n';
console.log(Object.keys(out).length + ' profiles with reasons, ' + missing + ' without; ' + moved + ' scores changed; ' + edited + ' entries of epoch-stats.js rewritten');
if (!dry) { fs.writeFileSync(path.join(R, 'scripts', 'stats-why.js'), js); fs.writeFileSync(statsFile, st); }
