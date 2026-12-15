// Figures that lead to one Wikipedia article (13 Dec 2026): the ledger holds a row per Wikidata item, and two items can
// share an article (Amphion and Zethus; Inanna and Ishtar; a redirect to a list). One page per article.
//   node scripts/myth/dedupe.js [--write]
// Reads the "Title:" line of every saved article (%LOCALAPPDATA%\epoch-tools\myth\wp\<slug>.txt). Of rows sharing a
// title, the one already written (or entered) is kept, else the one whose slug is the title's, else the best known; the
// others become "skip" with "same article as <slug>". A row whose article is a list ("List of …") becomes "skip" too.
// Rows sharing a title that are BOTH already written are only reported: the editor decides which page stays.
'use strict';
const fs = require('fs'), path = require('path');
const W = path.join(process.env.LOCALAPPDATA, 'epoch-tools', 'myth'), LF = path.join(__dirname, 'ledger.tsv');
const write = process.argv.includes('--write');
const text = fs.readFileSync(LF, 'utf8').split('\n');
const rows = text.map(l => (l && l[0] !== '#') ? l.split('\t') : null);
const toSlug = new Function(fs.readFileSync(path.join(__dirname, '..', '..', 'shared-data.js'), 'utf8').replace(/^const /gm, 'var ') + ';return toSlug')();
const byTitle = {};
for (const r of rows) {
  if (!r) continue;
  const f = path.join(W, 'wp', r[5] + '.txt'); if (!fs.existsSync(f)) continue;
  const m = /^Title: (.*)$/m.exec(fs.readFileSync(f, 'utf8').slice(0, 600)); if (!m) continue;
  (byTitle[m[1].trim()] = byTitle[m[1].trim()] || []).push(r);
}
let skipped = 0, lists = 0; const both = [];
const done = r => r[6] === 'written' || r[6] === 'entry';
for (const [t, rs] of Object.entries(byTitle)) {
  if (/^Lists? of /.test(t)) { for (const r of rs) if (r[6] === 'open') { r[6] = 'skip'; r[7] = 'only an item of the article "' + t + '"'; lists++; } continue; }
  if (rs.length < 2) continue;
  const made = rs.filter(done);
  if (made.length > 1) both.push(t + ': ' + made.map(r => r[5]).join(', '));
  const base = toSlug(t.replace(/\s*\([^)]*\)\s*$/, ''));
  const keep = made[0] || rs.find(r => r[5] === base || r[5] === toSlug(t)) || rs.slice().sort((a, b) => b[3] - a[3])[0];
  for (const r of rs) if (r !== keep && r[6] === 'open') { r[6] = 'skip'; r[7] = 'same article as ' + keep[5]; skipped++; }
}
console.log('same article:', skipped, 'list items:', lists);
if (both.length) console.log('written twice for one article (editor):\n  ' + both.join('\n  '));
if (write) fs.writeFileSync(LF, text.map((l, i) => rows[i] ? rows[i].join('\t') : l).join('\n'));
