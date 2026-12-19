// seats-from-shapes.js [--write]: a better approximate place for the register states that have no known seat (data/geo.json
// source 9: the centre of a present-day country) but do have a recorded border shape (maps/borders/). The place is the
// point deepest inside the state's largest shape (the pole of inaccessibility, as Mapbox's polylabel finds it), taken from
// the shape nearest the middle of the state's own years. It is kept only where it lies in one of the state's present-day
// countries (maps/globe-land.js), as fetch-geo.ps1 keeps a Wikidata point; the rest are listed for reading.
// --write puts the kept places into scripts/geo-borders.tsv (read by scripts/fetch-geo.ps1 as source 5, "within its
// recorded borders") and into data/geo.json. Source 5 stays an APPROXIMATE place everywhere (a ring on the atlas, no
// year-page or world-map dot), as 9 is: it says where the state's lands were, never where its seat stood.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..', '..'), B = path.join(R, 'maps', 'borders'), WRITE = process.argv.includes('--write');
const c = {}; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(B, 'index.js'), 'utf8') + ';this.I = BORDERS_INDEX', c);
const shapes = {};   // register id -> [{from, to, carried, rings}]
c.EPOCH_BORDERS = (start, d) => { d.r.forEach(x => { if (!x[1]) return; (shapes[x[1]] = shapes[x[1]] || []).push({ from: x[2], to: x[3], carried: x[5] != null, rings: x[4].map(i => d.g[i]) }); }); };
for (const [a] of c.I) vm.runInContext(fs.readFileSync(path.join(B, 'c' + a + '.js'), 'utf8'), c);
const geoF = path.join(R, 'data/geo.json'), geo = JSON.parse(fs.readFileSync(geoF, 'utf8'));
const REG = {}; JSON.parse(fs.readFileSync(path.join(R, 'data/polities.json'), 'utf8')).nodes.forEach(n => { REG[n.id] = n; });
const lc = {}; vm.createContext(lc); vm.runInContext(fs.readFileSync(path.join(R, 'maps/globe-land.js'), 'utf8') + ';this.G = ATLAS_GLOBE', lc);
const LAND = lc.G;
const toSlug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// a ring of hundredths [lng, lat, …] as points in degrees
const pts = fl => { const p = []; for (let i = 0; i < fl.length; i += 2) p.push([fl[i] / 100, fl[i + 1] / 100]); return p; };
function inside(x, y, P) { let ins = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
function area(P) { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] + P[i][0]) * (P[j][1] - P[i][1]); return Math.abs(a / 2); }
// distance (in degrees, longitude scaled by the cosine of the latitude) from a point to the ring's edge
function edgeDist(x, y, P, k) {
  let m = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const ax = P[j][0] * k, ay = P[j][1], bx = P[i][0] * k, by = P[i][1], px = x * k, py = y;
    const dx = bx - ax, dy = by - ay, t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
    m = Math.min(m, Math.hypot(px - (ax + t * dx), py - (ay + t * dy)));
  }
  return m;
}
// polylabel: cells over the ring's box, split where a better point could lie, to a precision of 0.01 degree
function polylabel(P) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const k = Math.cos((y0 + y1) / 2 * Math.PI / 180), w = x1 - x0, h = y1 - y0, size = Math.min(w, h);
  if (!size) return [x0, y0];
  const cell = (x, y, hs) => { const d = (inside(x, y, P) ? 1 : -1) * edgeDist(x, y, P, k); return { x, y, hs, d, max: d + hs * Math.SQRT2 }; };
  const q = []; let best = cell(x0 + w / 2, y0 + h / 2, 0);
  for (let x = x0; x < x1; x += size) for (let y = y0; y < y1; y += size) q.push(cell(x + size / 2, y + size / 2, size / 2));
  let guard = 0;
  while (q.length && guard++ < 200000) {
    q.sort((a, b) => b.max - a.max); const c2 = q.shift();
    if (c2.d > best.d) best = c2;
    if (c2.max - best.d <= 0.01) continue;
    const hs = c2.hs / 2; q.push(cell(c2.x - hs, c2.y - hs, hs), cell(c2.x + hs, c2.y - hs, hs), cell(c2.x - hs, c2.y + hs, hs), cell(c2.x + hs, c2.y + hs, hs));
  }
  return [best.x, best.y];
}
// the present-day country under a point: the smallest outline of globe-land.js that holds it
function countryAt(x, y) {
  let best = null, ba = Infinity;
  LAND.rings.forEach((fl, i) => { const P = pts(fl); if (!inside(x, y, P)) return; const a = area(P); if (a < ba) { ba = a; best = LAND.cty[i]; } });
  return best;
}

const kept = [], other = [];
for (const [id, list] of Object.entries(shapes)) {
  const g = geo[id], n = REG[id]; if (!g || g[2] !== 9 || !n) continue;
  const s = n.s, e = n.e == null ? 2024 : n.e, mid = (s + e) / 2;
  // the recorded shape nearest the middle of its years (a carried shape only if there is no other)
  const own = list.filter(x => !x.carried), pool = own.length ? own : list;
  const sh = pool.slice().sort((a, b) => Math.abs((a.from + a.to) / 2 - mid) - Math.abs((b.from + b.to) / 2 - mid))[0];
  const P = sh.rings.map(pts).sort((a, b) => area(b) - area(a))[0];
  const [x, y] = polylabel(P);
  if (!inside(x, y, P)) { other.push([id, n.n, 'the point fell outside its shape']); continue; }
  const cty = countryAt(x, y), mo = (n.mo || []).map(toSlug);
  const lat = Math.round(y * 1000) / 1000, lng = Math.round(x * 1000) / 1000;
  if (!cty || (mo.length && !mo.includes(cty))) { other.push([id, n.n, lat + ',' + lng + ' lies in ' + (cty || 'no country') + ', not in ' + (n.mo || []).join(', ')]); continue; }
  kept.push([id, lat, lng, n.n, sh.from + '-' + sh.to]);
}
kept.sort((a, b) => a[0] < b[0] ? -1 : 1);
console.log(kept.length + ' approximate states placed within their recorded borders; ' + other.length + ' left at the country centre:');
for (const o of other) console.log('  ' + o.join('\t'));
if (process.argv.includes('--show')) for (const k of kept) console.log('  ' + k.join('\t'));
if (WRITE) {
  const head = '# id\tlat\tlng\tstate\tthe shape\'s years. Approximate places within the state\'s recorded borders (Cliopatria), written by\n' +
    '# scripts/borders/seats-from-shapes.js --write for states with no known seat; read by scripts/fetch-geo.ps1 as source 5.\n';
  fs.writeFileSync(path.join(R, 'scripts/geo-borders.tsv'), head + kept.map(k => k.join('\t')).join('\n') + '\n');
  // geo.json is one line per state; only those rows change
  let t = fs.readFileSync(geoF, 'utf8'), m = 0;
  for (const [id, lat, lng] of kept) {
    const re = new RegExp('("' + id.replace(/[-]/g, '\\-') + '":\\[)[^\\]]*\\]');
    if (!re.test(t)) throw new Error('not found in geo.json: ' + id);
    t = t.replace(re, (all, a) => a + lat + ',' + lng + ',5]'); m++;
  }
  JSON.parse(t); fs.writeFileSync(geoF, t); console.log('written: scripts/geo-borders.tsv, data/geo.json (' + m + ' rows)');
}
