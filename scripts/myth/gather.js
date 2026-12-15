// Gathers a wave's checked god pages into scripts/myth/src and records them in the ledger (13 Dec 2026).
//   node scripts/myth/gather.js <wave dir> [--drop=slug,slug]
// Runs check-deities.js on the wave; a draft with faults is left where it is (listed as held), every clean one is copied
// to scripts/myth/src/<slug>.json, and its ledger row becomes "written" (a page), "entry" (a mortal: an encyclopedia entry)
// or "skip" (with the writer's reason in the eighth column). --drop: drafts the editor refuses (held, with "editor").
const fs = require('fs'), path = require('path'), cp = require('child_process');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), opt = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const dir = args[0], drop = new Set((opt('drop') || '').split(',').filter(Boolean));
const out = cp.spawnSync(process.execPath, [path.join(__dirname, 'check-deities.js'), dir, '--quiet'], { encoding: 'utf8' }).stdout;
const faulty = new Set([...out.matchAll(/^== (\S+)$/gm)].map(m => m[1]));
if (/wrong way round/.test(out)) { console.log(out.split('\n').filter(l => /wrong way round/.test(l)).join('\n')); console.log('mend the relations written backwards first'); process.exit(1); }
const L = path.join(__dirname, 'ledger.tsv'), lines = fs.readFileSync(L, 'utf8').split(/\r?\n/), at = {};
lines.forEach((l, i) => { if (l && l[0] !== '#') at[l.split('\t')[5]] = i; });
const S = path.join(__dirname, 'src'); fs.mkdirSync(S, { recursive: true });
const n = { written: 0, entry: 0, skip: 0, held: 0 };
for (const f of fs.readdirSync(path.join(dir, 'out')).filter(f => f.endsWith('.json'))) {
  const slug = f.slice(0, -5); if (at[slug] === undefined) { console.log('not in the ledger: ' + slug); continue; }
  if (faulty.has(slug) || drop.has(slug)) { n.held++; console.log('held: ' + slug + (drop.has(slug) ? ' (editor)' : '')); continue; }
  const d = JSON.parse(fs.readFileSync(path.join(dir, 'out', f), 'utf8'));
  const c = lines[at[slug]].split('\t'); while (c.length < 8) c.push('');
  if (d.skip) { c[6] = 'skip'; c[7] = String(d.skip).replace(/\s+/g, ' '); n.skip++; }
  else { c[6] = d.rank === 'mortal' ? 'entry' : 'written'; c[7] = ''; n[c[6]]++; fs.copyFileSync(path.join(dir, 'out', f), path.join(S, f)); }
  lines[at[slug]] = c.join('\t');
}
fs.writeFileSync(L, lines.join('\n'));
console.log(n.written + ' pages, ' + n.entry + ' mortals for entries, ' + n.skip + ' skips, ' + n.held + ' held');
