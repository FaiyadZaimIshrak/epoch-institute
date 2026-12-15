// Writes scripts/myth/deities.js from the checked god pages (scripts/myth/src/<slug>.json, one per figure; DEITY-GUIDE.md).
// The file is read only by generator.html (which adds the gods to its EMPIRES in memory) and by the builder, so the
// public shared-data.js stays small. Rebuilt whole on every run, so it is always what the sources say.
//   node scripts/myth/merge-deities.js [--check]
// A figure of rank "mortal" gets no page: it goes to scripts/myth/mortals.json, for the encyclopedia entries.
// The name of a page is the figure's usual name; of figures sharing one, the best known keeps it and the others take
// their article's bracket ("Pallas (Giant)"), so that toSlug(name) is the ledger's slug; where even that is not enough
// (a shared name across traditions, "Danu (Hinduism)") the row carries its own slug.
const fs = require('fs'), path = require('path');
const opt = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const R = path.join(__dirname, '..', '..'), S = opt('src') || path.join(__dirname, 'src');   // --src=<dir> --out=<file>: a preview from a wave's out folder
const tsv = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t')) : [];
const SD = new Function(fs.readFileSync(path.join(R, 'shared-data.js'), 'utf8').replace(/^const /gm, 'var ') + ';return {EMPIRES, toSlug, REGIONS}')();
const RANKS = { primordial: 'Primordial being', god: 'God', goddess: 'Goddess', titan: 'Titan', giant: 'Giant', demigod: 'Demigod', hero: 'Hero', spirit: 'Spirit', angel: 'Angel', demon: 'Demon', being: 'Divine being' };
const REL = new Set(['parent', 'child', 'spouse', 'sibling', 'created-by', 'created', 'born-from', 'identified-with', 'aspect-of', 'rival', 'servant-of', 'companion']);
const led = {}; for (const r of tsv(path.join(__dirname, 'ledger.tsv'))) led[r[5]] = { tradition: r[0], title: r[1], q: r[2], editions: +r[3], slug: r[5], state: r[6] };
const trad = {}; for (const r of tsv(path.join(__dirname, 'traditions.tsv'))) trad[r[0]] = r[1];
// a relation's other figure, as the writer named it, resolved to a ledger row: the same tradition first, then any; of
// several rows with that name, the best known (a name in brackets, "Pallas (Giant)", matches its own row only)
const foldN = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(the|a|an) /i, '').replace(/[‘’']/g, "'").toLowerCase().trim();
const byN = {}; for (const r of Object.values(led)) for (const k of new Set([foldN(r.title), foldN(r.title.replace(/\s*\([^)]*\)$/, ''))])) (byN[k] = byN[k] || []).push(r);
function resolve(n, t) { const c = byN[foldN(n)] || []; if (!c.length) return ''; const same = c.filter(r => r.tradition === t), pool = same.length ? same : c; return pool.slice().sort((a, b) => b.editions - a.editions)[0].slug; }
const taken = new Set(SD.EMPIRES.map(e => e.name));   // a god's name must not be a profile's
const rows = [], INFO = {}, PROF = {}, GL = {}, FA = {}, RELS = {}, mortals = [], bad = [];
const files = fs.existsSync(S) ? fs.readdirSync(S).filter(f => f.endsWith('.json')).sort() : [];
for (const f of files) {
  const slug = f.slice(0, -5), L = led[slug]; let s;
  try { s = JSON.parse(fs.readFileSync(path.join(S, f), 'utf8')); } catch (e) { bad.push(slug + ': not JSON'); continue; }
  if (s.skip) continue;
  if (!L) { bad.push(slug + ': not in the ledger'); continue; }
  if (s.rank === 'mortal') { mortals.push({ slug, title: L.title, tradition: L.tradition, name: s.name, who: s.sections && s.sections.who, family: s.sections && s.sections.family, sections: s.sections || {}, was: s.was || '', role: s.role || '', relations: s.relations || [] }); continue; }
  if (!RANKS[s.rank]) { bad.push(slug + ': rank ' + s.rank); continue; }
  if (!s.sections || !s.sections.who) { bad.push(slug + ': no "who" section'); continue; }
  // the name: the writer's, when it gives the ledger's slug; else the title (with its bracket), else the slug kept on the row
  let name = s.name && SD.toSlug(s.name) === slug ? s.name : (SD.toSlug(L.title) === slug ? L.title : (s.name || L.title));
  // a name another profile has (the Trojan prince Paris, the city of Paris) takes the article's title, else " (mythology)"; the address stays
  if (taken.has(name)) name = L.title !== name && !taken.has(L.title) ? L.title : name + ' (mythology)';
  if (taken.has(name)) { bad.push(slug + ': the name "' + name + '" is a profile already'); continue; }
  taken.add(name);
  const row = { name, region: s.region, kind: 'deity', form: RANKS[s.rank], tradition: L.tradition, start: s.start == null ? null : s.start, end: s.end == null ? null : s.end };
  if (s.circa) row.circa = true; if (s.span) row.span = s.span; row.kids = s.kids ? 1 : 0;
  if (SD.toSlug(name) !== slug) row.slug = slug;
  if (!SD.REGIONS.some(r => r === s.region || r.name === s.region || r.id === s.region)) bad.push(slug + ': region ' + s.region);
  rows.push(row);
  INFO[name] = s.info || '';
  PROF[name] = Object.assign({}, s.sections, { summary: s.summary || '', references: s.references || [] });
  GL[name] = { t: s.t || [], dyk: s.dyk || '', ev: s.ev || [] };
  FA[name] = s.facts || {};
  const rel = (s.relations || []).filter(x => Array.isArray(x) && x.length >= 4 && REL.has(x[1]));
  if (rel.length !== (s.relations || []).length) bad.push(slug + ': ' + ((s.relations || []).length - rel.length) + ' relations of an unknown kind or shape');
  // a relation whose version says "not the …" ("Laomedon, son of Heracles (not the Trojan king)") is never joined to the namesake
  RELS[name] = rel.map(x => { const o = { o: x[0], r: x[1], v: x[2] || '', q: x[3] }, t = /\bnot the\b/i.test(x[2] || '') ? '' : resolve(x[0], L.tradition); if (t) o.s = t; return o; });
}
if (bad.length) { console.error(bad.length + ' problems:\n  ' + bad.join('\n  ')); process.exit(1); }
const J = JSON.stringify;
const out = '// Written by scripts/myth/merge-deities.js from scripts/myth/src: the Mythology section\'s gods. Read by generator.html\n' +
  '// and the builder only. Do not edit by hand.\n' +
  'var DEITIES = ' + J(rows) + ';\nvar DEITY_INFO = ' + J(INFO) + ';\nvar DEITY_PROFILES = ' + J(PROF) + ';\nvar DEITY_GLANCE = ' + J(GL) +
  ';\nvar DEITY_FACTS = ' + J(FA) + ';\nvar DEITY_RELATIONS = ' + J(RELS) + ';\nvar MYTH_TRADITIONS = ' + J(trad) + ';\n';
const of = opt('out') || path.join(__dirname, 'deities.js');
if (process.argv.includes('--check')) { const same = fs.existsSync(of) && fs.readFileSync(of, 'utf8') === out; console.log(same ? 'deities.js up to date' : 'deities.js out of date'); process.exit(same ? 0 : 1); }
fs.writeFileSync(of, out);
if (!opt('out')) fs.writeFileSync(path.join(__dirname, 'mortals.json'), J(mortals, null, 1));
const by = {}; for (const r of rows) by[r.tradition] = (by[r.tradition] || 0) + 1;
console.log(rows.length + ' god pages, ' + mortals.length + ' mortals for entries; ' + Object.entries(by).map(([k, v]) => k + ' ' + v).join(', '));
