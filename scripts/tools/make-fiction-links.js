// History in Fiction and Art (Dec 2026): for each profile, the works of the kind that tell its history, shown as "In
// fiction and art" chips after its legacy or impact section (generator.html, FICTION_LINKS).
//   node scripts/tools/make-fiction-links.js [--check]
// A work tells a profile's history when the editor named the profile among its subjects (scripts/kinds/fiction*/list.tsv,
// "p:<name>"), or when the work's own text links the profile's own entry (ENC_LINKS.self, and the entry's "empires" list,
// which link-scan.js writes). Writes scripts/fiction-links.js {profile: [[slug, title, "Film, 2000"]]}, oldest work first.
// Run it after link-scan.js, then regen-profiles.ps1.
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '..', '..');
const b = {}; vm.runInNewContext(fs.readFileSync(path.join(R, 'shared-data.js'), 'utf8') + '\n;this.E = EMPIRES; this.slug = toSlug;', b);
const ed = {}; vm.runInNewContext(fs.readFileSync(path.join(R, 'encyclopedia-data.js'), 'utf8') + '\n;this.X = ENCYCLOPEDIA;', ed);
const L = new Function(fs.readFileSync(path.join(R, 'encyclopedia-links.js'), 'utf8') + ';return ENC_LINKS')();
const FORMWORD = { novel: 'Novel', play: 'Play', film: 'Film', series: 'Television series', opera: 'Opera', musical: 'Musical', painting: 'Painting', comic: 'Comic', epic: 'Epic' };
const works = b.E.filter(e => e.kind === 'fiction'), byName = {}; for (const e of b.E) byName[e.name] = e;
const tells = {};   // work name -> Set of profile names
for (const w of works) tells[w.name] = new Set();
// the editor's subjects
for (const d of fs.readdirSync(path.join(R, 'scripts', 'kinds')).filter(d => /^fiction\d+$/.test(d))) {
  const f = path.join(R, 'scripts', 'kinds', d, 'list.tsv'); if (!fs.existsSync(f)) continue;
  for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    if (!l || l.startsWith('#')) continue; const c = l.split('\t'); if (!tells[c[2]]) continue;
    for (const s of String(c[5] || '').split(' | ')) if (s.startsWith('p:') && byName[s.slice(2)]) tells[c[2]].add(s.slice(2));
  }
}
// the profiles whose own entry the work's text links
const ownOf = {}; for (const [p, s] of Object.entries(L.self || {})) if (byName[p] && byName[p].kind !== 'fiction') (ownOf[s] = ownOf[s] || []).push(p);
// … but only where the years the work tells (setIn) meet the profile's own years, give or take ten: a work's reception
// or legacy names later people too (Richard III's legacy names Lincoln's assassin, an actor of the play)
const span = e => { const s = e.start, t = e.end == null ? 2025 : e.end; return [Math.min(s, t), Math.max(s, t)]; };
// languages, faiths, ideologies, forms of government, great works, lives and cities are named in passing ("Latin", "the Quran"): they come
// in only as the editor's subjects
const TOLD = new Set(['polity', 'battle', 'culture', 'movement']);   // lives and cities only as subjects: they are named in passing (a premiere in London)
const meets = (w, p) => { const a = byName[w].setIn, b = span(byName[p]); return TOLD.has(byName[p].kind || 'polity') && a && a[0] <= b[1] + 10 && b[0] <= a[1] + 10; };
for (const x of ed.X) if (x && ownOf[x.slug]) for (const m of x.empires || []) { const n = typeof m === 'string' ? m : m.name; if (tells[n]) for (const p of ownOf[x.slug]) if (meets(n, p)) tells[n].add(p); }
const out = {};
for (const w of works.slice().sort((a, b) => a.start - b.start || a.name.localeCompare(b.name)))
  for (const p of [...tells[w.name]].sort()) (out[p] = out[p] || []).push([b.slug(w.name), w.name, FORMWORD[w.form] + ', ' + (w.span || w.start)]);
const sorted = {}; for (const k of Object.keys(out).sort()) sorted[k] = out[k];
const text = '// History in Fiction and Art: for each profile, the works that tell its history (written by scripts/tools/make-fiction-links.js)\nvar FICTION_LINKS = ' + JSON.stringify(sorted, null, 0).replace(/\],"/g, '],\n  "').replace(/^\{/, '{\n  ').replace(/\}$/, '\n}') + ';\n';
const f = path.join(R, 'scripts', 'fiction-links.js');
if (process.argv.includes('--check')) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === text; console.log(ok ? 'fiction-links.js up to date' : 'fiction-links.js out of date: run node scripts/tools/make-fiction-links.js'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(f, text);
console.log(Object.keys(sorted).length + ' profiles get works; ' + works.length + ' works');
