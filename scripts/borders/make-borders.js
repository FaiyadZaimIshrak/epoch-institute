// make-borders.js [--src=<cliopatria.geojson>] [--check]: the shapes of states through time for the atlas globe, from
// Cliopatria (Seshat Global History Databank, CC BY 4.0; SOURCE.md) and the editor's matching (scripts/borders-match.tsv,
// written by match.js). Writes maps/borders/c<century>.js (coarse rings: every row alive in that century) and
// maps/borders/c<century>-f.js (the same rows' fine rings, loaded only when the globe is zoomed in), and
// maps/borders/index.js (BORDERS_INDEX: the centuries and a hash of each file, for ?v=). A century's index is
// Math.floor(year / 100): -34 holds 3400-3301 BCE, 20 holds 2000-2099.
// What is kept: POLITY rows only (a name in brackets is a composite that repeats its members' shapes; RELATION rows are
// alliances); polities the editor marked "x" are left out. A row takes the candidate state alive in its own years (within
// GAP years); a row of a polity the editor matched by hand takes its first state even when the years differ more.
// Rings: the outer ring of each polygon (holes are left out: a hole is another state's land, drawn over it), simplified
// by Douglas-Peucker in degrees (coarse 0.12, fine 0.025), in hundredths of a degree as maps/globe-land.js.
// --check writes nothing and fails when a file would change. It stops on a file over BUDGET bytes gzipped.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const R = path.join(__dirname, '..', '..');
const WORK = path.join(process.env.LOCALAPPDATA || '', 'epoch-tools', 'cliopatria');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const SRC = arg('src', path.join(WORK, 'cliopatria.geojson')), CHECK = process.argv.includes('--check');
const OUT = path.join(R, 'maps', 'borders'), GAP = 25, COARSE = +arg('coarse', 0.12), FINE = +arg('fine', 0.025), BUDGET = +arg('budget', 560) * 1024;

const REG = JSON.parse(fs.readFileSync(path.join(R, 'data/polities.json'), 'utf8')).nodes;
const byId = {}; REG.forEach(n => { byId[n.id] = n; });
const match = {};
for (const l of fs.readFileSync(path.join(R, 'scripts/borders-match.tsv'), 'utf8').split(/\r?\n/)) {
  if (!l || l.startsWith('#')) continue;
  const c = l.split('\t'); match[c[0]] = { ids: c[5] === '-' ? [] : c[5].split('|'), rule: c[6] };
}
const apart = (a, b, n) => { const e = n.e == null ? 2025 : n.e; return Math.max(0, n.s - b, a - e); };
const overlap = (a, b, n) => { const e = n.e == null ? 2025 : n.e; return Math.max(0, Math.min(b, e) - Math.max(a, n.s)); };
function stateFor(name, from, to) {
  const m = match[name]; if (!m || !m.ids.length) return '';
  const near = m.ids.map(id => byId[id]).filter(n => n && apart(from, to, n) <= GAP)
    .sort((x, y) => overlap(from, to, y) - overlap(from, to, x) || apart(from, to, x) - apart(from, to, y));
  if (near.length) return near[0].id;
  return m.rule === 'manual' ? m.ids[0] : '';
}

// Douglas-Peucker on a closed ring of [lng, lat] (degrees, planar: enough for drawing at these tolerances)
function simplify(pts, tol) {
  if (pts.length < 5) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  // a closed ring: split at the point farthest from the first, so the two halves are open lines
  let far = 0, fd = -1; for (let i = 1; i < pts.length - 1; i++) { const d = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  keep[far] = 1;
  const stack = [[0, far], [far, pts.length - 1]], t2 = tol * tol;
  while (stack.length) {
    const [a, b] = stack.pop(); if (b - a < 2) continue;
    const ax = pts[a][0], ay = pts[a][1], dx = pts[b][0] - ax, dy = pts[b][1] - ay, L = dx * dx + dy * dy;
    let md = -1, mi = -1;
    for (let i = a + 1; i < b; i++) {
      let px = pts[i][0] - ax, py = pts[i][1] - ay, d;
      if (L === 0) d = px * px + py * py; else { const t = Math.max(0, Math.min(1, (px * dx + py * dy) / L)); px -= t * dx; py -= t * dy; d = px * px + py * py; }
      if (d > md) { md = d; mi = i; }
    }
    if (md > t2) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((p, i) => keep[i]);
}
function rings(geom, tol) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates, out = [];
  for (const poly of polys) {
    const ring = poly[0]; if (!ring || ring.length < 4) continue;
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (const p of ring) { if (p[0] < minx) minx = p[0]; if (p[0] > maxx) maxx = p[0]; if (p[1] < miny) miny = p[1]; if (p[1] > maxy) maxy = p[1]; }
    if (maxx - minx < tol * 1.5 && maxy - miny < tol * 1.5) continue;   // an islet smaller than the tolerance
    const s = simplify(ring, tol), flat = [];
    let lx = null, ly = null;
    for (const p of s) { const x = Math.round(p[0] * 100), y = Math.round(p[1] * 100); if (x === lx && y === ly) continue; flat.push(x, y); lx = x; ly = y; }
    if (flat.length >= 8) out.push(flat);
  }
  return out;
}

const G = JSON.parse(fs.readFileSync(SRC, 'utf8')).features;
const rows = [], skipped = { composite: 0, relation: 0, hidden: 0, empty: 0 };
for (const f of G) {
  const p = f.properties;
  if (p.Type !== 'POLITY') { skipped.relation++; continue; }
  if (p.Name.startsWith('(')) { skipped.composite++; continue; }
  const m = match[p.Name]; if (m && m.ids[0] === 'x') { skipped.hidden++; continue; }
  const c = rings(f.geometry, COARSE); if (!c.length) { skipped.empty++; continue; }
  rows.push({ name: p.Name, id: stateFor(p.Name, p.FromYear, p.ToYear), from: p.FromYear, to: p.ToYear, c, f: rings(f.geometry, FINE) });
}
rows.sort((a, b) => a.from - b.from || a.name.localeCompare(b.name));

// chunks of time, one coarse and one fine file each: a century before 1500, then shorter where Cliopatria changes yearly
const step = y => y < 1500 ? 100 : y < 1700 ? 50 : y < 2000 ? 25 : 100;
const lo = Math.floor(Math.min(...rows.map(r => r.from)) / 100) * 100, hi = Math.max(...rows.map(r => r.to));
const files = {}, index = [], report = [];
for (let a = lo; a <= hi; a += step(a)) {
  const b = a + step(a) - 1, here = rows.filter(r => r.from <= b && r.to >= a);
  if (!here.length) continue;
  const names = [], ni = {}, nm = n => (n in ni) ? ni[n] : (ni[n] = names.push(n) - 1);
  // every ring once a file: a row lists the rings it is made of (yearly rows of the same state repeat most of them)
  const pack = key => { const tab = [], ti = {}; const refs = here.map(r => r[key].map(ring => { const k = ring.join(','); return (k in ti) ? ti[k] : (ti[k] = tab.push(ring) - 1); })); return { tab, refs }; };
  const C = pack('c'), F = pack('f');
  const coarse = 'EPOCH_BORDERS(' + a + ',' + JSON.stringify({ n: names, g: C.tab, r: here.map((r, i) => [nm(r.name), r.id, r.from, r.to, C.refs[i]]) }) + ');\n';
  const fine = 'EPOCH_BORDERS_FINE(' + a + ',' + JSON.stringify({ g: F.tab, r: F.refs }) + ');\n';
  for (const [file, txt] of [['c' + a + '.js', coarse], ['c' + a + '-f.js', fine]]) {
    const gz = zlib.gzipSync(txt).length;
    if (gz > BUDGET) throw new Error(file + ' is ' + Math.round(gz / 1024) + ' KB gzipped: over the budget');
    files[file] = txt;
  }
  index.push([a, b, crypto.createHash('sha1').update(coarse + fine).digest('hex').slice(0, 8)]);
  report.push(a + '..' + b + '\t' + here.length + ' rows\t' + Math.round(zlib.gzipSync(coarse).length / 1024) + ' KB\t' + Math.round(zlib.gzipSync(fine).length / 1024) + ' KB fine');
}
files['index.js'] = '// Written by scripts/borders/make-borders.js from Cliopatria (Seshat Global History Databank, CC BY 4.0), simplified and\n' +
  '// matched to the Institute\'s register: [first year, last year, hash] of each chunk\'s files (maps/borders/c<first year>.js).\n' +
  'var BORDERS_INDEX = ' + JSON.stringify(index) + ';\n';

let changed = 0;
if (!CHECK) fs.mkdirSync(OUT, { recursive: true });
const old = fs.existsSync(OUT) ? fs.readdirSync(OUT).filter(f => /^c-?\d+(-f)?\.js$|^index\.js$/.test(f)) : [];
for (const [f, txt] of Object.entries(files)) {
  const p = path.join(OUT, f);
  if (fs.existsSync(p) && fs.readFileSync(p, 'utf8') === txt) continue;
  changed++; if (!CHECK) fs.writeFileSync(p, txt);
}
for (const f of old) if (!files[f]) { changed++; if (!CHECK) fs.unlinkSync(path.join(OUT, f)); }
// the atlas asks for the index by its hash (ATLAS_BORDERS_SRC in the page)
{
  const ap = path.join(R, 'atlas'), a0 = fs.readFileSync(ap, 'utf8');
  const a1 = a0.replace(/\/maps\/borders\/index\.js\?v=[0-9a-z]*/, '/maps/borders/index.js?v=' + crypto.createHash('sha1').update(files['index.js']).digest('hex').slice(0, 10));
  if (a1 !== a0) { changed++; if (!CHECK) fs.writeFileSync(ap, a1); }
}
const linked = rows.filter(r => r.id).length;
console.log(rows.length + ' rows drawn (' + linked + ' linked to a state), skipped ' + JSON.stringify(skipped) + '; ' +
  index.length + ' chunks; ' + changed + (CHECK ? ' files out of date' : ' files written'));
if (process.argv.includes('--report')) console.log(report.join('\n'));
if (CHECK && changed) process.exit(1);
