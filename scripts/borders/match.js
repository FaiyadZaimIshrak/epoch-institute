// match.js [--src=<cliopatria.geojson>] [--report=<file>]: gives every polity of Cliopatria (the Seshat Global History
// Databank's borders, CC BY 4.0; see SOURCE.md) the id of a state of the Institute's register (data/polities.json), so its
// shapes can be drawn as that state's. Rules, in order (the first that answers wins):
//   manual  scripts/borders-manual.tsv (Cliopatria name TAB register id, or "-" for none): the editor's, always wins
//   qid     the polity's Wikidata item is a register state's item (scripts/geo-qids.tsv); of several, the one whose years
//           overlap most
//   entry   the item is the confirmed article of an entry (entry-wikidata.tsv "same") that is a profile's own entry
//           (ENC_LINKS.self) or names one state page (data/enc-states.json "p")
//   name    the folded name equals a register state's name or other name, and their years overlap by half the shorter
// A match by "name" is a guess: the report lists them for reading. Writes scripts/borders-match.tsv (name, item, first
// year, last year, rows, register id or -, rule) and the report (default <work>/match-report.txt).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..', '..');
const WORK = path.join(process.env.LOCALAPPDATA || '', 'epoch-tools', 'cliopatria');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const SRC = arg('src', path.join(WORK, 'cliopatria.geojson')), REPORT = arg('report', path.join(WORK, 'match-report.txt'));
const tsv = f => fs.readFileSync(path.join(R, f), 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.split('\t'));
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^the /, '').replace(/[^a-z0-9]+/g, ' ').trim();

// the register
const REG = JSON.parse(fs.readFileSync(path.join(R, 'data/polities.json'), 'utf8')).nodes;
const byId = {}; REG.forEach(n => { byId[n.id] = n; });
const qidReg = {}; for (const [id, q] of tsv('scripts/geo-qids.tsv')) if (q && byId[id]) (qidReg[q] = qidReg[q] || []).push(id);
const nameReg = {}; REG.forEach(n => { [n.n].concat(n.a ? String(n.a).split(/;\s*|,\s*/) : []).forEach(x => { const k = fold(x); if (k) (nameReg[k] = nameReg[k] || []).push(n.id); }); });
// entries: confirmed items, profiles' own entries, entries that name one state
const entQid = {}; for (const r of tsv('scripts/entry-wikidata.tsv')) if (r[2] && r[4] === 'same') (entQid[r[2]] = entQid[r[2]] || []).push(r[0]);
const c = {}; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(R, 'encyclopedia-links.js'), 'utf8') + ';this.L = ENC_LINKS', c);
const selfProf = {}; for (const [prof, slug] of Object.entries(c.L.self || {})) selfProf[slug] = prof;
const profReg = {}; REG.forEach(n => { if (n.p) profReg[n.p] = n.id; });
const profUrl = {}; { const sd = { document: { addEventListener() {} }, window: {} }; vm.createContext(sd); vm.runInContext(fs.readFileSync(path.join(R, 'shared-data.js'), 'utf8') + ';this.E = EMPIRES; this.u = profileUrl', sd); sd.E.forEach(e => { profUrl[e.name] = sd.u(e); }); }
const encStates = JSON.parse(fs.readFileSync(path.join(R, 'data/enc-states.json'), 'utf8'));
const entState = {}; for (const [slug, v] of Object.entries(encStates.p || {})) { const id = Array.isArray(v) ? v[0] : v; if (byId[id]) entState[slug] = id; }
const manual = {}; if (fs.existsSync(path.join(R, 'scripts/borders-manual.tsv'))) for (const [n, id] of tsv('scripts/borders-manual.tsv')) manual[n] = id;

// the polities of Cliopatria
const G = JSON.parse(fs.readFileSync(SRC, 'utf8')).features.filter(f => f.properties.Type === 'POLITY');
const pol = {};
for (const f of G) {
  const p = f.properties, k = p.Name;
  const o = pol[k] = pol[k] || { name: k, q: p.Wikidata, wiki: p.Wikipedia, from: p.FromYear, to: p.ToYear, rows: 0, area: 0 };
  o.from = Math.min(o.from, p.FromYear); o.to = Math.max(o.to, p.ToYear); o.rows++; o.area = Math.max(o.area, p.Area || 0);
  if (o.q !== p.Wikidata) o.q2 = p.Wikidata;
}
const overlap = (a1, a2, b1, b2) => Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));
// years apart: 0 when they overlap; a state of the same item more than GAP years away is another state (Cliopatria's
// Kingdom of Poland of 962-1449 shares its item with the register's of 1916-1918)
const GAP = 25, apart = (o, n) => { const e = n.e == null ? 2025 : n.e; return Math.max(0, n.s - o.to, o.from - e); };
const best = (ids, o) => ids.map(id => byId[id]).filter(n => n && apart(o, n) <= GAP).sort((a, b) => overlap(o.from, o.to, b.s, b.e == null ? 2025 : b.e) - overlap(o.from, o.to, a.s, a.e == null ? 2025 : a.e) || apart(o, a) - apart(o, b))[0];
const out = [], rep = { manual: [], qid: [], entry: [], name: [], none: [], clash: [], far: [] };
for (const o of Object.values(pol).sort((a, b) => a.from - b.from || a.name.localeCompare(b.name))) {
  let id = null, rule = '', ids = [];
  if (o.name in manual) {
    rule = 'manual'; const v = manual[o.name];
    if (v === 'x') ids = ['x']; else if (v !== '-') { ids = v.split('|'); ids.forEach(x => { if (!byId[x]) throw new Error('borders-manual.tsv: no register state ' + x); }); id = (best(ids, o) || byId[ids[0]]).id; }
  }
  if (!rule && qidReg[o.q]) { const n = best(qidReg[o.q], o); if (n) { id = n.id; rule = 'qid'; } }
  if (!rule && entQid[o.q]) for (const slug of entQid[o.q]) {
    const prof = selfProf[slug]; if (prof && profUrl[prof] && profReg[profUrl[prof]] && apart(o, byId[profReg[profUrl[prof]]]) <= GAP) { id = profReg[profUrl[prof]]; rule = 'entry'; break; }
    if (entState[slug] && apart(o, byId[entState[slug]]) <= GAP) { id = entState[slug]; rule = 'entry'; break; }
  }
  if (!rule && nameReg[fold(o.name)]) {
    const n = best(nameReg[fold(o.name)], o);
    if (n) { const ov = overlap(o.from, o.to, n.s, n.e == null ? 2025 : n.e), short = Math.min(o.to - o.from, (n.e == null ? 2025 : n.e) - n.s) || 1; if (ov >= short / 2) { id = n.id; rule = 'name'; } }
  }
  // every state a row of this polity may take: the rule's state, and the others of the same item or name near its years
  if (rule && rule !== 'manual' && id) { ids = [id]; for (const x of (qidReg[o.q] || []).concat(nameReg[fold(o.name)] || [])) if (ids.indexOf(x) < 0 && byId[x] && apart(o, byId[x]) <= GAP && (qidReg[o.q] || []).indexOf(x) >= 0) ids.push(x); }
  const n = id && byId[id];
  const line = o.name + ' (' + o.from + '..' + o.to + ', ' + o.q + ')' + (ids[0] === 'x' ? ' -> not drawn' : n ? ' -> ' + ids.join(' | ') + ' "' + n.n + '" (' + n.s + '..' + (n.e == null ? 'today' : n.e) + ')' : '');
  (rep[rule || 'none']).push(line);
  if (n && apart(o, n) > 0) rep.far.push(line);
  out.push([o.name, o.q, o.from, o.to, o.rows, ids.length ? ids.join('|') : '-', rule || '-'].join('\t'));
}
// two polities given one state with overlapping years
const byReg = {}; out.map(l => l.split('\t')).forEach(r => { if (r[5] !== '-' && r[5] !== 'x' && !r[0].startsWith('(')) (byReg[r[5].split('|')[0]] = byReg[r[5]] || []).push(r); });
for (const [id, rs] of Object.entries(byReg)) for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) if (overlap(+rs[i][2], +rs[i][3], +rs[j][2], +rs[j][3]) > 0) rep.clash.push(id + ': ' + rs[i][0] + ' (' + rs[i][2] + '..' + rs[i][3] + ') and ' + rs[j][0] + ' (' + rs[j][2] + '..' + rs[j][3] + ')');
fs.writeFileSync(path.join(R, 'scripts/borders-match.tsv'), '# Cliopatria polity\tWikidata\tfirst year\tlast year\trows\tregister ids (| between) or - or x\trule (written by scripts/borders/match.js)\n' + out.join('\n') + '\n');
const head = Object.entries(rep).map(([k, v]) => k + ' ' + v.length).join(', ');
fs.writeFileSync(REPORT, head + '\n\n' + Object.entries(rep).map(([k, v]) => '== ' + k + ' (' + v.length + ')\n' + v.join('\n')).join('\n\n') + '\n');
console.log(Object.keys(pol).length + ' polities: ' + head);
