// Which pages stopped being shown? (30 Dec 2026, after the fall of 16 December: of the pages with real readers, most
// went to about zero impressions overnight while the site's total clicks hid it behind a few new pages.)
//   node scripts/tools/gsc-lost.js <before export> <after export> [--base=<export>] [--out=<after folder>/lost.md]
//                                  [--clicks=5] [--rate=1] [--top=30]
// (never write the report into the repository: it is public). Each folder is a Search Console Performance export
// (Pages.csv, Chart.csv). "Before" is the period that ends where the trouble starts, e.g. the 28 days to 16 Dec.
//   - "After" may be an export of the days that follow (two 28-day exports back to back): then the figures are exact.
//   - Or "after" may be a longer export that CONTAINS the before period (three months to 28 Dec). Then --base names
//     an export that ends inside the before period (three months to 7 Dec), and a page's clicks in the days after the
//     before period are ESTIMATED: after - base - the share of "before" that fell on the days past the base's end
//     (that share is read from the before export's Chart.csv, so it is the site's, not the page's: a page whose days
//     ran differently is misjudged by a few clicks; read the lists, not single figures).
// A page counts as having had real readers with --clicks or more clicks and a click rate of --rate per cent or more
// in the before period (rank trackers leave impressions and no clicks). Outcome by clicks a day after against before:
// gone under 0.2, less under 0.6, kept under 1.6, up from there. Pages.csv holds only the 1,000 pages with most
// clicks, so a page missing from the after export is counted apart, never as gone.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const args = process.argv.slice(2), opt = (k, d) => { const a = args.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const [BEF, AFT] = args.filter(a => !a.startsWith('--')), BASE = opt('base', ''), OUT = opt('out', '');
const MINC = +opt('clicks', 5), MINR = +opt('rate', 1) / 100, TOP = +opt('top', 30);
if (!BEF || !AFT) { console.error('usage: gsc-lost.js <before folder> <after folder> [--base=<folder>] [--out=file.md]'); process.exit(1); }
function csv(t) { const rows = []; let row = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; } else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; if (row.length > 1 || row[0]) rows.push(row); row = []; } else f += c; } if (f || row.length) { row.push(f); rows.push(row); } return rows; }
const num = s => +String(s || '').replace(/[%,\s]/g, '') || 0;
const short = u => u.replace(/^https?:\/\/(www\.)?the-epoch-institute\.org/, '') || '/';
function load(dir) {
  const read = n => { const f = path.join(dir, n); return fs.existsSync(f) ? csv(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')) : []; };
  const pg = read('Pages.csv'), ch = read('Chart.csv');
  if (!pg.length || !ch.length) { console.error('no Pages.csv or Chart.csv in ' + dir); process.exit(1); }
  const h = pg[0].map(x => x.trim().toLowerCase()), col = k => h.findIndex(x => x.startsWith(k));
  const pages = new Map();
  for (const x of pg.slice(1)) { const k = short(x[0]), o = pages.get(k) || { c: 0, i: 0, pw: 0 }, i = num(x[col('impressions')]); o.c += num(x[col('clicks')]); o.i += i; o.pw += num(x[col('position')]) * i; pages.set(k, o); }
  for (const o of pages.values()) o.p = o.i ? o.pw / o.i : 0;
  const days = ch.slice(1).map(x => ({ d: x[0], c: num(x[1]), i: num(x[2]), p: num(x[4]) })).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.d));
  return { pages, days, from: days[0].d, to: days[days.length - 1].d, clicks: days.reduce((s, x) => s + x.c, 0) };
}
const b = load(BEF), a = load(AFT), base = BASE ? load(BASE) : null;
const L = [], say = s => L.push(s);
let est, afterDays, exact;
if (a.from > b.to) { exact = true; afterDays = a.days.length; est = u => { const n = a.pages.get(u); return n ? n.c : null; }; }
else {
  if (!base) { console.error('the after export (' + a.from + ' to ' + a.to + ') contains the before period (' + b.from + ' to ' + b.to + '): name with --base an export that ends inside the before period'); process.exit(1); }
  if (base.to < b.from || base.to >= b.to) { console.error('--base must end inside the before period; it ends ' + base.to); process.exit(1); }
  exact = false; afterDays = a.days.filter(x => x.d > b.to).length;
  const f = b.days.filter(x => x.d > base.to).reduce((s, x) => s + x.c, 0) / Math.max(1, b.clicks);   // the share of "before" past the base's end
  const g = base.days.filter(x => x.d >= a.from).reduce((s, x) => s + x.c, 0) / Math.max(1, base.clicks); // the share of the base the after export still holds
  est = u => { const n = a.pages.get(u); if (!n) return null; const o = base.pages.get(u); return n.c - (o ? o.c * g : 0) - b.pages.get(u).c * f; };
}
if (!afterDays) { console.error('the after export has no days past ' + b.to); process.exit(1); }
// what the site knows of a page
let more = {}; try { more = require('../entries/more-store').readAll(); } catch (e) {}
let smore = {}; const sd = path.join(R, 'scripts', 'state-more'); if (fs.existsSync(sd)) for (const f of fs.readdirSync(sd)) if (f.endsWith('.json')) Object.assign(smore, JSON.parse(fs.readFileSync(path.join(sd, f), 'utf8')));
let src = {}; try { src = JSON.parse(fs.readFileSync(path.join(R, 'scripts', 'entry-sources.json'), 'utf8')); } catch (e) {}
const gods = new Set(fs.existsSync(path.join(R, 'god')) ? fs.readdirSync(path.join(R, 'god')) : []);
const seen = new Map(); try { for (const l of fs.readFileSync(path.join(R, 'scripts', 'first-seen.tsv'), 'utf8').split(/\r?\n/)) { const p = l.split('\t'); if (p[1]) seen.set(p[0], p[1]); } } catch (e) {}
const kindOf = u => { const s = u.replace(/^\/|\/$/g, '').split('/'); return !s[0] ? 'home' : s.length > 1 ? s[0] : 'root pages'; };
const has = u => { const m = u.match(/^\/(encyclopedia|state)\/([^/]+)$/); if (!m) return {}; return m[1] === 'state' ? { longer: !!smore[m[2]] } : { longer: !!more[m[2]], sources: !!(src[m[2]] && src[m[2]].w && src[m[2]].w.length), twin: gods.has(m[2]) }; };
const bin = r => r < 0.2 ? 'gone' : r < 0.6 ? 'less' : r < 1.6 ? 'kept' : 'up', BINS = ['gone', 'less', 'kept', 'up'];
const rows = []; let unlisted = 0;
for (const [u, v] of b.pages) {
  if (v.c < MINC || v.c / Math.max(1, v.i) < MINR) continue;
  const e = est(u); if (e === null) { unlisted++; continue; }
  const r = (e / afterDays) / (v.c / b.days.length);
  rows.push({ u, k: kindOf(u), before: v.c, after: Math.round(e), r, p: v.p, o: bin(r), h: has(u) });
}
const perDay = (days, lo, hi) => { const x = days.filter(d => d.d >= lo && d.d <= hi); return x.length ? (x.reduce((s, d) => s + d.c, 0) / x.length).toFixed(0) : '-'; };
say('# Pages that stopped being shown: ' + b.from + ' to ' + b.to + ' against the ' + afterDays + ' days after, to ' + a.to + '\n');
say((exact ? 'Figures after are the export\'s own.' : 'Figures after are estimates (see the head of scripts/tools/gsc-lost.js): read the lists, not single figures.') + ' Clicks a day, whole site: ' + perDay(b.days, b.from, b.to) + ' before, ' + perDay(a.days, b.to < a.from ? a.from : nextDay(b.to), a.to) + ' after.\n');
function nextDay(d) { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); }
say('## Pages with real readers before (' + MINC + '+ clicks, click rate ' + (MINR * 100) + '%+): ' + rows.length + (unlisted ? '; ' + unlisted + ' more are not in the after export\'s 1,000 pages' : '') + '\n');
say('| Section | Pages | Gone | Less | Kept | Up |\n|---|---|---|---|---|---|');
const cnt = list => BINS.map(o => list.filter(x => x.o === o).length).join(' | ');
say('| **All** | ' + rows.length + ' | ' + cnt(rows) + ' |');
const kinds = [...new Set(rows.map(x => x.k))].sort((x, y) => rows.filter(r => r.k === y).length - rows.filter(r => r.k === x).length);
for (const k of kinds) { const l = rows.filter(x => x.k === k); say('| ' + k + ' | ' + l.length + ' | ' + cnt(l) + ' |'); }
say('\n## What the outcomes have in common (entries only)\n\n| Outcome | Entries | With the longer text | With sources | With a god page of the same name | Position before | Clicks before |\n|---|---|---|---|---|---|---|');
for (const o of BINS) { const l = rows.filter(x => x.o === o && x.k === 'encyclopedia'); if (!l.length) continue; const n = f => l.filter(f).length; say('| ' + o + ' | ' + l.length + ' | ' + n(x => x.h.longer) + ' | ' + n(x => x.h.sources) + ' | ' + n(x => x.h.twin) + ' | ' + (l.reduce((s, x) => s + x.p, 0) / l.length).toFixed(1) + ' | ' + (l.reduce((s, x) => s + x.before, 0) / l.length).toFixed(1) + ' |'); }
const line = x => '| ' + x.u + ' | ' + x.before + ' | ' + x.after + ' | ' + x.p.toFixed(1) + ' | ' + [x.h.longer ? 'longer text' : '', x.h.sources ? 'sources' : '', x.h.twin ? 'god page too' : ''].filter(Boolean).join(', ') + ' |';
const HEAD = '| Page | Clicks before (' + b.days.length + ' days) | Clicks after (' + afterDays + ' days) | Position before | Has |\n|---|---|---|---|---|';
say('\n## Gone: the ' + TOP + ' with most clicks before\n\n' + HEAD); for (const x of rows.filter(x => x.o === 'gone').sort((x, y) => y.before - x.before).slice(0, TOP)) say(line(x));
say('\n## Kept or up: the ' + TOP + ' with most clicks after\n\n' + HEAD); for (const x of rows.filter(x => x.o === 'kept' || x.o === 'up').sort((x, y) => y.after - x.after).slice(0, TOP)) say(line(x));
// pages by age: how much of what the after export gained belongs to pages first built since the before period began
if (seen.size) {
  const age = {}; let tot = 0;
  for (const [u, n] of a.pages) { const o = exact ? null : base.pages.get(u); const g = exact ? n.c : n.c - (o ? o.c : 0); if (g <= 0) continue; const d = seen.get(u) || ''; const k = !d ? 'first built before November or not recorded' : d >= b.to.slice(0, 8) + '01' && d > base_end() ? 'first built after ' + base_end() : 'first built earlier'; age[k] = (age[k] || 0) + g; tot += g; }
  say('\n## Clicks ' + (exact ? 'after' : 'since ' + nextDay(base.to)) + ', by the age of the page (listed pages: ' + tot + ' clicks)\n\n| Pages | Clicks | Share |\n|---|---|---|');
  for (const k of Object.keys(age).sort((x, y) => age[y] - age[x])) say('| ' + k + ' | ' + age[k] + ' | ' + (100 * age[k] / tot).toFixed(0) + '% |');
}
function base_end() { return exact ? b.to : base.to; }
say('\n## The days round the break\n\n| Day | Clicks | Impressions | Position |\n|---|---|---|---|');
const all = new Map(); for (const d of b.days) all.set(d.d, d); for (const d of a.days) all.set(d.d, d);
const brk = new Date(b.to + 'T00:00:00Z'); for (const d of [...all.values()].sort((x, y) => x.d < y.d ? -1 : 1)) { const t = (new Date(d.d + 'T00:00:00Z') - brk) / 864e5; if (t >= -9 && t <= 14) say('| ' + d.d + ' | ' + d.c + ' | ' + d.i + ' | ' + d.p + ' |'); }
const md = L.join('\n') + '\n'; console.log(md);
if (OUT) { if (path.resolve(OUT).startsWith(path.resolve(R))) { console.error('not written: the repository is public'); process.exit(1); } fs.writeFileSync(OUT, md); console.error('written ' + OUT); }
