// Myths and Conspiracies (Dec 2026): where each myth is shown beside its subject.
//   node scripts/tools/make-myth-links.js [--check]
// Reads the myth profiles (EMPIRES kind myth), scripts/kinds/myths1/about.tsv (the editor's: a myth's source slug, then
// the entries of its subject, or p:<profile name>) and each source's name (scripts/kinds/src/<slug>.json). Writes
//   scripts/myth-links.js   MYTH_LINKS {profile name: [[myth address slug, myth name, verdict]]}: generator.html's
//                           "Myths about this" chips after a profile's legacy section (the profile whose own entry,
//                           ENC_LINKS.self, is a subject entry, or the profile named with p:). Regenerate the profiles after.
//   scripts/myth-entries.tsv entry slug, myth address slug, myth name, verdict: build-pages.ps1's "Myths about this" on the
//                           subject's entry page (a myth's own entry, self.tsv, gets its "Full profile" link instead).
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const SD = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return {EMPIRES, toSlug}')();
const LINKS = new Function(rd('encyclopedia-links.js') + ';return ENC_LINKS')();
const ENC = new Function(rd('encyclopedia-data.js') + ';return ENCYCLOPEDIA')();
const SLUGS = new Set(ENC.map(e => e.slug));
const MYTHS = SD.EMPIRES.filter(e => e.kind === 'myth'), byName = {}; for (const m of MYTHS) byName[m.name] = m;
const ownProfile = {}; for (const [p, s] of Object.entries(LINKS.self || {})) { const e = SD.EMPIRES.find(x => x.name === p); if (e && e.kind !== 'myth') ownProfile[s] = p; }
const PROF = new Set(SD.EMPIRES.map(e => e.name));
const links = {}, ent = [], bad = [];
for (const l of rd('scripts/kinds/myths1/about.tsv').split(/\r?\n/)) {
  if (!l || l[0] === '#') continue;
  const [src, list] = l.split('\t'); const f = path.join(R, 'scripts', 'kinds', 'src', src + '.json');
  if (!fs.existsSync(f)) { bad.push('no source ' + src); continue; }
  const name = JSON.parse(fs.readFileSync(f, 'utf8')).name, m = byName[name]; if (!m) { bad.push('no myth profile ' + name); continue; }
  const row = [SD.toSlug(name), name, m.verdict];
  for (const x of (list || '').split(',').map(s => s.trim()).filter(Boolean)) {
    let p = null;
    if (x.startsWith('p:')) { p = x.slice(2); if (!PROF.has(p)) { bad.push(src + ': no profile ' + p); continue; } }
    else { if (!SLUGS.has(x)) { bad.push(src + ': no entry ' + x); continue; } ent.push([x].concat(row).join('\t')); p = ownProfile[x]; }
    if (p) (links[p] = links[p] || []).some(r => r[0] === row[0]) || links[p].push(row);
  }
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
// each myth as the question readers type (scripts/kinds/myths1/questions.tsv): MYTH_Q, read by generator.html for the myth's
// meta description and the line under its title
const MQ = {}; for (const l of rd('scripts/kinds/myths1/questions.tsv').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const [n, q] = l.split('\t'); if (!byName[n]) { console.error('questions.tsv: no myth ' + n); process.exit(1); } if (!/\?$/.test(q || '')) { console.error('questions.tsv: not a question: ' + n); process.exit(1); } MQ[n] = q; }
for (const m of MYTHS) if (!MQ[m.name]) { console.error('questions.tsv: no question for ' + m.name); process.exit(1); }
for (const k of Object.keys(links)) links[k].sort((a, b) => a[1].localeCompare(b[1]));
const js = '// Myths and Conspiracies told about a profile (written by scripts/tools/make-myth-links.js)\nvar MYTH_LINKS = {\n' +
  Object.keys(links).sort().map(k => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(links[k])).join(',\n') + '\n};\n' +
  'var MYTH_Q = ' + JSON.stringify(MQ, null, 1) + ';\n';
const tsv = '# entry slug, myth address slug, myth name, verdict (written by scripts/tools/make-myth-links.js)\n' + ent.sort().join('\n') + '\n';
const out = [['scripts/myth-links.js', js], ['scripts/myth-entries.tsv', tsv]];
if (process.argv.includes('--check')) { const old = out.filter(([f, t]) => !fs.existsSync(path.join(R, f)) || rd(f) !== t); if (old.length) { console.log('out of date: ' + old.map(o => o[0]).join(', ')); process.exit(1); } console.log('myth links up to date'); process.exit(0); }
for (const [f, t] of out) fs.writeFileSync(path.join(R, f), t);
console.log('myth links: ' + Object.keys(links).length + ' profiles, ' + ent.length + ' entry lines');
