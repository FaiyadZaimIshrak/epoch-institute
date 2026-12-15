// Moves files and wave lines from old page addresses to new ones (13 Dec 2026): the ledger's slugs had dropped letters
// toSlug cannot fold (Óðr was o-r); harvest.js now writes them out (odr), and this carries the work already on disk across.
//   node scripts/myth/rename-slugs.js [<renames.tsv>] [--skip=n01,n02]
// renames.tsv: old slug TAB new slug (default %LOCALAPPDATA%\epoch-tools\myth\slug-renames.tsv). Renames the saved article
// (wp\<old>.txt), the fetch lists' first column, and in every wave folder not skipped (a wave whose writers are still at
// work): batch-*.tsv and list.tsv lines, wp\, desc\ and out\ files. Safe to run again: a file already moved is left alone.
'use strict';
const fs = require('fs'), path = require('path');
const W = path.join(process.env.LOCALAPPDATA, 'epoch-tools', 'myth');
const arg = process.argv.slice(2).filter(a => !a.startsWith('--'));
const skip = new Set(((process.argv.find(a => a.startsWith('--skip=')) || '').slice(7)).split(',').filter(Boolean));
const map = {}; for (const l of fs.readFileSync(arg[0] || path.join(W, 'slug-renames.tsv'), 'utf8').split(/\r?\n/)) { const r = l.split('\t'); if (r[0] && r[1]) map[r[0]] = r[1]; }
let moved = 0, lines = 0;
const mv = (dir, ext) => { if (!fs.existsSync(dir)) return; for (const [o, n] of Object.entries(map)) { const a = path.join(dir, o + ext), b = path.join(dir, n + ext); if (fs.existsSync(a) && !fs.existsSync(b)) { fs.renameSync(a, b); moved++; } } };
const relist = f => { if (!fs.existsSync(f)) return; const t = fs.readFileSync(f, 'utf8'); const u = t.split('\n').map(l => { const i = l.indexOf('\t'); const k = i < 0 ? l : l.slice(0, i); return map[k] ? (lines++, map[k] + l.slice(k.length)) : l; }).join('\n'); if (u !== t) fs.writeFileSync(f, u); };
mv(path.join(W, 'wp'), '.txt');
for (const f of fs.readdirSync(W).filter(f => /^fetch-.*\.tsv$/.test(f))) relist(path.join(W, f));
for (const d of fs.readdirSync(path.join(W, 'waves'))) {
  if (skip.has(d)) continue;
  const dir = path.join(W, 'waves', d); if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir).filter(f => /^(batch-\d+|list)\.tsv$/.test(f))) relist(path.join(dir, f));
  mv(path.join(dir, 'wp'), '.txt'); mv(path.join(dir, 'desc'), '.txt'); mv(path.join(dir, 'out'), '.json');
}
console.log('files moved', moved, 'lines changed', lines);
