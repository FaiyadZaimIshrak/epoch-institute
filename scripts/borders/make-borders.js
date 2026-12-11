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
// Years with no shape for a state the register has alive: Cliopatria leaves some states out for a few years (Mexico in
// 1913-1919, Mongolia in 1920-1921) or starts or ends their record a year or more away from the register's dates (the
// Mali Empire from 1236, the Sokoto Caliphate from 1805). On the map the land went blank and came back. Such years carry
// the nearest recorded shape: a spell inside a state's record up to FILL_IN years (the shape before it), before its first
// or after its last shape up to FILL_EDGE years; never where another drawn state holds half the land or more in those
// years. A carried row keeps the year its shape was recorded (k), which the atlas names in the tooltip.
const FILL_IN = 50, FILL_EDGE = 25, filled = { inside: 0, edge: 0, years: 0 };
{
  const pts = r => {   // up to 144 points inside a row's coarse rings, for the coverage test
    const all = []; let b = [1e9, 1e9, -1e9, -1e9];
    for (const fl of r.c) for (let i = 0; i < fl.length; i += 2) { b[0] = Math.min(b[0], fl[i]); b[1] = Math.min(b[1], fl[i + 1]); b[2] = Math.max(b[2], fl[i]); b[3] = Math.max(b[3], fl[i + 1]); }
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const x = b[0] + (b[2] - b[0]) * (i + .5) / 12, y = b[1] + (b[3] - b[1]) * (j + .5) / 12; if (r.c.some(fl => inFlat(x, y, fl))) all.push([x, y]); }
    return all;
  };
  const box = r => r.bb || (r.bb = r.c.reduce((b, fl) => { for (let i = 0; i < fl.length; i += 2) { b[0] = Math.min(b[0], fl[i]); b[1] = Math.min(b[1], fl[i + 1]); b[2] = Math.max(b[2], fl[i]); b[3] = Math.max(b[3], fl[i + 1]); } return b; }, [1e9, 1e9, -1e9, -1e9]));
  const held = (p, a, b, self) => {   // the most of the points another drawn state holds in any of the years a..b (every tenth)
    let most = 0;
    for (let y = a; ; y = Math.min(b, y + 10)) {
      const alive = rows.filter(o => o !== self && o.id !== self.id && o.from <= y && o.to >= y);
      let n = 0;
      for (const q of p) if (alive.some(o => { const bb = box(o); return q[0] >= bb[0] && q[0] <= bb[2] && q[1] >= bb[1] && q[1] <= bb[3] && o.c.some(fl => inFlat(q[0], q[1], fl)); })) n++;
      most = Math.max(most, p.length ? n / p.length : 1);
      if (y >= b || most >= 0.5) break;
    }
    return most;
  };
  const by = {}; rows.forEach(r => { if (r.id) (by[r.id] = by[r.id] || []).push(r); });
  const add = [];
  for (const [id, rs] of Object.entries(by)) {
    const n = byId[id]; if (!n) continue;
    const s = n.s, e = n.e == null ? 2024 : Math.min(n.e, 2024);
    rs.sort((x, y) => x.from - y.from || y.to - x.to);
    const carry = (r, a, b, kind) => {
      if (b < a || a < s || b > e) return;
      if (held(pts(r), a, b, r) >= 0.5) return;
      add.push({ name: r.name, id, from: a, to: b, c: r.c, f: r.f, k: kind === 'before' ? r.from : r.to });
      filled[kind === 'inside' ? 'inside' : 'edge']++; filled.years += b - a + 1;
    };
    // inside: from the end of the shape reached so far to the next shape's start
    let last = rs[0];
    for (let i = 1; i < rs.length; i++) {
      const r = rs[i];
      if (r.from > last.to + 1 && r.from - last.to - 1 <= FILL_IN) {
        const groups = rs.filter(o => o.from <= last.to && o.to >= last.to);   // every shape of the state in its last year (a state of several rows)
        for (const g of groups) carry(g, last.to + 1, r.from - 1, 'inside');
      }
      if (r.to > last.to) last = r;
    }
    const first = rs[0].from, end = Math.max(...rs.map(r => r.to));
    if (s < first && first - s <= FILL_EDGE) for (const g of rs.filter(o => o.from === first)) carry(g, s, first - 1, 'before');
    if (e > end && e - end <= FILL_EDGE) for (const g of rs.filter(o => o.to === end)) carry(g, end + 1, e, 'after');
  }
  rows.push(...add);
}
function inFlat(x, y, fl) { let c = false; for (let i = 0, j = fl.length - 2; i < fl.length; j = i, i += 2) { const xi = fl[i], yi = fl[i + 1], xj = fl[j], yj = fl[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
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
  const coarse = 'EPOCH_BORDERS(' + a + ',' + JSON.stringify({ n: names, g: C.tab, r: here.map((r, i) => r.k == null ? [nm(r.name), r.id, r.from, r.to, C.refs[i]] : [nm(r.name), r.id, r.from, r.to, C.refs[i], r.k]) }) + ');\n';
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
console.log(rows.length + ' rows drawn (' + linked + ' linked to a state), skipped ' + JSON.stringify(skipped) + '; carried over ' + JSON.stringify(filled) + '; ' +
  index.length + ' chunks; ' + changed + (CHECK ? ' files out of date' : ' files written'));
if (process.argv.includes('--report')) console.log(report.join('\n'));
if (CHECK && changed) process.exit(1);
