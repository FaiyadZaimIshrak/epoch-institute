// Makes a writers' wave folder for the Mythology section (13 Dec 2026), as scripts/entries/more-list.js does for the
// entries' longer texts.
//   node scripts/myth/wave.js <wave dir> <tradition> [--n=24] [--batch=12] [--only=slug,slug] [--from=<article dir>]
// Takes the next open rows of scripts/myth/ledger.tsv for the tradition whose article is saved (in --from, by default
// %LOCALAPPDATA%\epoch-tools\myth\wp) and writes <wave dir>/list.tsv, batch-N.tsv (slug, Wikipedia title, tradition,
// region), wp/<slug>.txt (a long article as its lead and the opening of each section, 4,500 words at most: the checks
// read this same copy), desc/<slug>.txt (the encyclopedia's entry where one exists) and an empty out/.
const fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), opt = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const [dir, trad] = args;
if (!dir || !trad) { console.error('usage: wave.js <wave dir> <tradition> [--n=] [--batch=] [--only=]'); process.exit(1); }
function pageWave() {
  // a tradition's own page: <wave dir>/batch-1.tsv, wp/<page slug>.txt (the articles of --articles=a.txt,b.txt joined, each
  // cut as the gods' are) and figures.tsv (the tradition's figures of the ledger, best known first)
  const REG2 = {}; for (const l of fs.readFileSync(path.join(__dirname, 'regions.tsv'), 'utf8').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const [t, r] = l.split('\t'); REG2[t] = r; }
  const names = {}; for (const l of fs.readFileSync(path.join(__dirname, 'traditions.tsv'), 'utf8').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const c = l.split('\t'); names[c[0]] = c[1]; }
  const name = names[trad], slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  for (const d of ['wp', 'out']) fs.mkdirSync(path.join(dir, d), { recursive: true });
  const arts = (opt('articles') || '').split(',').filter(Boolean).map(f => fs.readFileSync(f, 'utf8'));
  if (!arts.length) { console.error('--articles= needed'); process.exit(1); }
  fs.writeFileSync(path.join(dir, 'wp', slug + '.txt'), arts.map((a, i) => (i ? '\n\n=== The next article\n' : '') + excerptP(a)).join(''));
  const led = fs.readFileSync(path.join(__dirname, 'ledger.tsv'), 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t')).filter(c => c[0] === trad).sort((a, b) => +b[3] - +a[3]);
  fs.writeFileSync(path.join(dir, 'figures.tsv'), '# the figures of ' + name + ' in the section, best known first (' + led.length + ')\n' + led.map(c => c[1].replace(/\s*\([^)]*\)$/, '')).join('\n') + '\n');
  fs.writeFileSync(path.join(dir, 'batch-1.tsv'), [slug, name, trad, REG2[trad]].join('\t') + '\n');
  console.log('page ' + name + ' (' + slug + '): ' + led.length + ' figures');
}
const N = +opt('n') || 24, B = +opt('batch') || 12, only = opt('only') ? opt('only').split(',') : null;
const FROM = opt('from') || path.join(process.env.LOCALAPPDATA, 'epoch-tools', 'myth', 'wp');
const REG = {}; for (const l of fs.readFileSync(path.join(__dirname, 'regions.tsv'), 'utf8').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const [t, r] = l.split('\t'); REG[t] = r; }
if (!REG[trad]) { console.error('no region for ' + trad + ' in regions.tsv'); process.exit(1); }
const CAPW = +opt('cap') || 9000;   // gods' articles: their genealogies stand deep in them, so a long cap (the entries' was 4,500)
const words = s => (s.match(/\S+/g) || []).length;
const SKIPSEC = /^(see also|references|notes|footnotes|citations|sources|bibliography|further reading|external links|gallery|works cited|explanatory notes|in popular culture|in fiction|filmography|discography|in modern culture|popular culture|modern depictions|in media)$/i;
function excerptP(a) { return excerpt(a); }
function excerpt(art) {
  const lines = art.split('\n'), head = lines.slice(0, 3).join('\n'), body = lines.slice(3).join('\n');
  if (words(body) <= CAPW) return art;
  const CAP = CAPW, parts = body.split(/\n(?====? [^=])/), out = []; let total = 0;
  const take = (text, max) => { const ps = text.split(/\n+/).filter(p => p.trim()); let n = 0, keep = []; for (const p of ps) { if (/^=+ .* =+$/.test(p.trim())) { keep.push(p); continue; } const w = words(p); if (n && n + w > max) break; keep.push(p); n += w; if (n >= max) break; } return [keep.join('\n\n'), n]; };
  const lead = take(parts[0], 800); out.push(lead[0]); total += lead[1];
  let skipping = false; const secs = [];
  for (const s of parts.slice(1)) { const m = s.match(/^(===?) (.*?) ===?/); if (m && m[1] === '==') skipping = SKIPSEC.test(m[2]); if (!skipping) secs.push(s); }
  const each = Math.max(40, Math.min(400, Math.floor((CAP - total) / Math.max(1, secs.length))));
  for (const s of secs) { const t = take(s, each); out.push(t[0]); total += t[1]; }
  return head + '\n' + out.join('\n\n') + '\n\n[The article continues: this is its lead and the opening of each section.]\n';
}
if (process.argv.includes('--page')) { pageWave(); process.exit(0); }
const rows = fs.readFileSync(path.join(__dirname, 'ledger.tsv'), 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t'))
  .map(c => ({ trad: c[0], title: c[1], item: c[2], ed: +c[3], slug: c[5], state: c[6] }));
// figures already handed to another wave folder (beside this one) are not handed out again until they are gathered
const busy = new Set(); const WV = path.dirname(path.resolve(dir));
for (const w of fs.existsSync(WV) ? fs.readdirSync(WV) : []) { const lf = path.join(WV, w, 'list.tsv'); if (path.join(WV, w) !== path.resolve(dir) && fs.existsSync(lf)) for (const l of fs.readFileSync(lf, 'utf8').split(/\r?\n/)) if (l) busy.add(l.split('\t')[0]); }
// an article that redirects to another figure's own article ("Artemis Tauropolos" to Artemis) is that figure: the row is
// recorded as a skip in the ledger, never written twice
const byTitle = {}; for (const r of rows) byTitle[r.title] = r.slug;
const dupes = {};
for (const r of rows) { if (r.trad !== trad || r.state !== 'open') continue; const f = path.join(FROM, r.slug + '.txt'); if (!fs.existsSync(f)) continue;
  const t = (fs.readFileSync(f, 'utf8').match(/^Title: (.*)$/m) || [])[1]; if (t && t !== r.title && byTitle[t] && byTitle[t] !== r.slug) dupes[r.slug] = 'redirects to ' + t + ', the page of ' + byTitle[t];
  else if (t && t !== r.title && /^(List|Lists|Meanings) of /.test(t)) dupes[r.slug] = 'redirects to ' + t + ', a list, not one figure'; }
if (Object.keys(dupes).length) { const L = path.join(__dirname, 'ledger.tsv'), ls = fs.readFileSync(L, 'utf8').split(/\r?\n/);
  for (let i = 0; i < ls.length; i++) { if (!ls[i] || ls[i][0] === '#') continue; const c = ls[i].split('\t'); if (dupes[c[5]]) { while (c.length < 8) c.push(''); c[6] = 'skip'; c[7] = dupes[c[5]]; ls[i] = c.join('\t'); console.log('skip ' + c[5] + ': ' + dupes[c[5]]); } }
  fs.writeFileSync(L, ls.join('\n')); for (const r of rows) if (dupes[r.slug]) r.state = 'skip'; }
const pick = rows.filter(r => r.trad === trad && (only ? only.includes(r.slug) : r.state === 'open' && !busy.has(r.slug)) && fs.existsSync(path.join(FROM, r.slug + '.txt'))).slice(0, only ? 1e9 : N);
if (only) for (const s of only) if (!pick.some(r => r.slug === s)) console.error('not taken (not in the ledger for ' + trad + ', or no article): ' + s);
const E = new Function(fs.readFileSync(path.join(R, 'encyclopedia-data.js'), 'utf8') + ';return ENCYCLOPEDIA')(), by = {}, byName = {};
for (const e of E) { by[e.slug] = e; (byName[e.name.toLowerCase()] = byName[e.name.toLowerCase()] || []).push(e); }
for (const d of ['desc', 'wp', 'out']) fs.mkdirSync(path.join(dir, d), { recursive: true });
// a person or group entry is the figure's own only when its text speaks of myth, legend, gods or heroes (the Métis people
// have the address "metis", the philosopher Plato "plato")
const MYTHIC = /\b(myth|mytholog|legend|god|goddess|deity|deities|hero|heroine|epic|saga|folklore|folk religion|spirit|demigod|nymph)/i;
const list = []; let nd = 0;
pick.forEach((r, i) => {
  const art = fs.readFileSync(path.join(FROM, r.slug + '.txt'), 'utf8');
  fs.writeFileSync(path.join(dir, 'wp', r.slug + '.txt'), excerpt(art));
  const base = r.title.replace(/\s*\([^)]*\)$/, '').toLowerCase();
  // an entry by name only where the title has no bracket: "Harmonia (nymph)" is not the goddess Harmonia's entry
  // and only an entry of the figure's kind: gods are entries of type idea, groups of group; a person only for a title without
  // a bracket ("Medea" has the address of the city Medea's entry, "Plato (mythology)" that of the philosopher)
  const fits = x => x && (x.type === 'idea' || (['person', 'group'].includes(x.type) && MYTHIC.test(x.desc)));
  const e0 = by[r.slug] || (!/\(/.test(r.title) && (byName[base] || []).length === 1 ? byName[base][0] : null), e = fits(e0) ? e0 : null;
  if (e) { nd++; fs.writeFileSync(path.join(dir, 'desc', r.slug + '.txt'), 'Name: ' + e.name + '\nType: ' + e.type + (e.dates ? '\nDates: ' + e.dates : '') + (e.aka && e.aka.length ? '\nAlso: ' + [].concat(e.aka).join('; ') : '') + '\nEntry: ' + e.slug + '\n\n' + e.desc + '\n'); }
  list.push([r.slug, r.title, trad, REG[trad], Math.floor(i / B) + 1]);
});
fs.writeFileSync(path.join(dir, 'list.tsv'), list.map(l => l.join('\t')).join('\n') + '\n');
const nb = Math.ceil(list.length / B);
for (let b = 1; b <= nb; b++) fs.writeFileSync(path.join(dir, 'batch-' + b + '.tsv'), list.filter(l => l[4] === b).map(l => l.slice(0, 4).join('\t')).join('\n') + '\n');
console.log(list.length + ' figures in ' + nb + ' batches; ' + nd + ' with an encyclopedia entry');
