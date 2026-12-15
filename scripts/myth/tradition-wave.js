// Makes a writers' folder for tradition pages (13 Dec 2026), as wave.js does for gods.
//   node scripts/myth/tradition-wave.js <wave dir> <tradition>=<slug>:<article file>[+<article file>…] …
// e.g. norse=norse-mythology:norse-mythology  egyptian=egyptian-mythology:egyptian-mythology+egyptian-deities
// Article files are read from %LOCALAPPDATA%\epoch-tools\myth\traditions\src\<name>.txt and joined into wp\<slug>.txt.
// figures-<slug>.tsv lists the tradition's figures already written (scripts/myth/src: name TAB rank), so the writer can
// name them by their full names. batch-1.tsv: slug TAB page name TAB tradition TAB region.
'use strict';
const fs = require('fs'), path = require('path');
const W = path.join(process.env.LOCALAPPDATA, 'epoch-tools', 'myth');
const dir = process.argv[2], specs = process.argv.slice(3);
const tsv = f => fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t'));
const names = {}; for (const r of tsv(path.join(__dirname, 'traditions.tsv'))) names[r[0]] = r[1];
const region = {}; for (const r of tsv(path.join(__dirname, 'regions.tsv'))) region[r[0]] = r[1];
const src = path.join(__dirname, 'src');
const figs = {}; for (const f of fs.readdirSync(src)) { try { const o = JSON.parse(fs.readFileSync(path.join(src, f), 'utf8')); (figs[o.tradition] = figs[o.tradition] || []).push([o.name, o.rank || '']); } catch (e) {} }
for (const d of ['wp', 'out']) fs.mkdirSync(path.join(dir, d), { recursive: true });
const batch = [];
for (const s of specs) {
  const m = /^([a-z-]+)=([a-z0-9-]+):(.+)$/.exec(s); if (!m) { console.log('bad spec', s); continue; }
  const [, trad, slug, files] = m;
  const text = files.split('+').map(f => fs.readFileSync(path.join(W, 'traditions', 'src', f + '.txt'), 'utf8')).join('\n\n=== The next article ===\n\n');
  fs.writeFileSync(path.join(dir, 'wp', slug + '.txt'), text);
  const list = (figs[trad] || []).sort((a, b) => a[0].localeCompare(b[0]));
  fs.writeFileSync(path.join(dir, 'figures-' + slug + '.tsv'), list.map(r => r.join('\t')).join('\n') + '\n');
  batch.push([slug, names[trad] || trad, trad, region[trad] || ''].join('\t'));
  console.log(slug, list.length, 'figures');
}
fs.writeFileSync(path.join(dir, 'batch-1.tsv'), batch.join('\n') + '\n');
