// make-border-globes.js [--check]: the lands of states in the middle year of every century, drawn as the two hemispheres
// of the site's world maps (MapWorld in build-pages.ps1: viewBox 20400 x 10000, the western globe round 5000, 5000 on
// 115 W, the eastern round 15400, 5000 on 65 E, radius 4900), as one shared picture a century: maps/globes/b<year>.svg.
// The century pages lay it over the land, under the dots. The shapes are the atlas's (maps/borders/, written by
// scripts/borders/make-borders.js from Cliopatria), coloured as the atlas colours them (by the state), projected with
// d3-geo (/d3-geo.js) and simplified to what a map of about 500 pixels a globe can show; clipped to the land of
// maps/globe-land.js (the land the globes draw), with a line only where two states meet (the border files' shared arcs,
// each once), as the atlas draws them since 18 Dec 2026. Run after make-borders.js.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const R = path.join(__dirname, '..', '..'), B = path.join(R, 'maps', 'borders'), OUT = path.join(R, 'maps', 'globes');
const CHECK = process.argv.includes('--check');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(R, 'd3-geo.js'), 'utf8'), ctx);
const d3 = ctx.d3;
vm.runInContext(fs.readFileSync(path.join(B, 'index.js'), 'utf8') + ';this.I = BORDERS_INDEX', ctx);
const IDX = ctx.I, FIRST = IDX[0][0], LAST = IDX[IDX.length - 1][1];
const HUE = ['#5b8def', '#3fb6a8', '#7cb35b', '#c9a84c', '#d9853b', '#d0605e', '#c065b5', '#8a74d6'];   // atlas.js BDHUE
const hue = k => { let h = 0; for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) | 0; return Math.abs(h) % HUE.length; };
function chunk(y) {
  const en = IDX.find(e => y >= e[0] && y <= e[1]); if (!en) return null;
  let got = null; ctx.EPOCH_BORDERS = (s, d) => { got = d; d.src = '/maps/borders/c' + en[0] + '.js?v=' + en[2]; };
  vm.runInContext(fs.readFileSync(path.join(B, 'c' + en[0] + '.js'), 'utf8'), ctx);
  return got;
}
function ring(fl) {
  const r = []; for (let i = 0; i < fl.length; i += 2) r.push([fl[i] / 100, fl[i + 1] / 100]);
  r.push(r[0]);
  if (d3.geoArea({ type: 'Polygon', coordinates: [r] }) > 2 * Math.PI) r.reverse();
  return r;
}
// Douglas-Peucker on a closed list of points
function simplify(p, tol) {
  if (p.length < 4) return p;
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1;
  const st = [[0, p.length - 1]], t2 = tol * tol;
  while (st.length) {
    const [a, b] = st.pop(); let mx = 0, mi = -1;
    const ax = p[a][0], ay = p[a][1], dx = p[b][0] - ax, dy = p[b][1] - ay, L = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      let t = L ? ((p[i][0] - ax) * dx + (p[i][1] - ay) * dy) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = p[i][0] - ax - t * dx, ey = p[i][1] - ay - t * dy, d = ex * ex + ey * ey;
      if (d > mx) { mx = d; mi = i; }
    }
    if (mx > t2) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return Math.abs(s / 2); };
// a projection's path as subpaths of points (units of the 2040 x 1000 picture: a tenth of MapWorld's)
function project(geo, lng0, cx) {
  const pr = d3.geoOrthographic().rotate([-lng0, 0]).scale(490).translate([cx, 500]).clipAngle(90).precision(0.3);
  const subs = []; let cur = null;
  d3.geoPath(pr, {
    moveTo(x, y) { cur = [[x, y]]; subs.push(cur); },
    lineTo(x, y) { cur.push([x, y]); },
    closePath() {}, arc() {}, beginPath() {}
  })(geo);
  return subs;
}
function pathD(subs, open, tol, minA) {
  let d = '';
  for (const s0 of subs) {
    const s = simplify(s0, tol || 0.9);
    if (open ? s.length < 2 : (s.length < 4 || area(s) < (minA || 1.5))) continue;   // a ring under about a pixel and a half
    let px = Math.round(s[0][0] * 2), py = Math.round(s[0][1] * 2), seg = 'M' + px / 2 + ' ' + py / 2;
    for (let i = 1; i < s.length; i++) {
      const x = Math.round(s[i][0] * 2), y = Math.round(s[i][1] * 2);
      if (x === px && y === py) continue;
      seg += 'l' + (x - px) / 2 + ' ' + (y - py) / 2; px = x; py = y;
    }
    d += open ? seg : seg + 'z';
  }
  return d.replace(/ -/g, '-');
}
function years() {   // the middle year of every century page (build-pages.ps1 CentMid): ..., -150, -50, 50, 150, ...
  const out = [];
  for (let n = 30; n >= 1; n--) out.push(-((n - 1) * 100 + 50));
  for (let n = 1; n <= 21; n++) out.push((n - 1) * 100 + 50);
  return out;
}
vm.runInContext(fs.readFileSync(path.join(R, 'maps', 'globe-land.js'), 'utf8').replace(/^\s*(var|const|let)\s+ATLAS_GLOBE\s*=/m, 'this.ATLAS_GLOBE ='), ctx);
const LAND = { type: 'MultiPolygon', coordinates: ctx.ATLAS_GLOBE.rings.map(fl => [ring(fl)]) };
const LANDD = pathD(project(LAND, -115, 500), 0, 1.3, 6) + pathD(project(LAND, 65, 1540), 0, 1.3, 6);   // a clip: within about a pixel of the coast is enough
let wrote = 0, same = 0, stale = 0; const made = [], list = [];
for (const mid of years()) {
  if (mid < FIRST) continue;
  const d = chunk(Math.min(mid, LAST)); if (!d) continue;
  // the last century reaches past the data: its picture shows the last year recorded
  const y = Math.min(mid, Math.max(...d.r.map(x => x[3])));
  const g = d.g.map(ring), byCol = [];
  let n = 0; const own = [];
  for (const x of d.r) {
    if (!(x[2] <= y && x[3] >= y)) continue;
    const key = x[1] || d.n[x[0]], k = hue(key); (byCol[k] = byCol[k] || []).push(...x[4].map(i => [g[i]])); n++;
    for (const q of x[4]) for (const a of d.q[q]) { const j = a < 0 ? ~a : a; if (own[j] === undefined) own[j] = key; else if (own[j] !== key) own[j] = true; }
  }
  const shared = []; own.forEach((o, j) => { if (o !== true) return; const fl = d.a[j], l = []; for (let i = 0; i < fl.length; i += 2) l.push([fl[i] / 100, fl[i + 1] / 100]); if (l.length > 1) shared.push(l); });
  if (!n) continue;
  let body = '';
  for (let k = 0; k < HUE.length; k++) {
    if (!byCol[k]) continue;
    const geo = { type: 'MultiPolygon', coordinates: byCol[k] };
    const dd = pathD(project(geo, -115, 500)) + pathD(project(geo, 65, 1540));
    if (dd) body += '<path fill="' + HUE[k] + '" d="' + dd + '"/>';
  }
  const lines = shared.length ? pathD(project({ type: 'MultiLineString', coordinates: shared }, -115, 500), 1) + pathD(project({ type: 'MultiLineString', coordinates: shared }, 65, 1540), 1) : '';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2040 1000" width="2040" height="1000"><defs><clipPath id="l"><path d="' + LANDD + '"/></clipPath></defs>' +
    '<g clip-path="url(#l)"><g fill-opacity=".3">' + body + '</g>' + (lines ? '<path fill="none" stroke="#8c7a4e" stroke-opacity=".8" stroke-width="1.1" stroke-linejoin="round" d="' + lines + '"/>' : '') + '</g></svg>\n';
  const f = path.join(OUT, 'b' + mid + '.svg');
  const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
  made.push('b' + mid + '.svg');
  list.push([mid, y, n, crypto.createHash('sha1').update(svg).digest('hex').slice(0, 8), d.src].join('\t'));
  if (old === svg) { same++; continue; }
  if (CHECK) { stale++; console.log('out of date: maps/globes/b' + mid + '.svg'); continue; }
  fs.writeFileSync(f, svg); wrote++;
  console.log('b' + mid + '.svg: ' + n + ' shapes in ' + y + ', ' + Math.round(svg.length / 1024) + ' KB');
}
// the list the century pages read (build-pages.ps1): middle year, year shown, shapes, hash of the picture
const LP = path.join(R, 'scripts', 'border-globes.tsv');
const ltxt = '# middle year of the century\tyear shown\tshapes\thash of maps/globes/b<middle year>.svg\tthe atlas border file of that year, for world-turn.js (written by scripts/tools/make-border-globes.js)\n' + list.join('\n') + '\n';
if ((fs.existsSync(LP) ? fs.readFileSync(LP, 'utf8') : '') !== ltxt) { if (CHECK) { stale++; console.log('out of date: scripts/border-globes.tsv'); } else fs.writeFileSync(LP, ltxt); }
// pictures of centuries that no longer have shapes
for (const f of fs.readdirSync(OUT)) if (/^b-?\d+\.svg$/.test(f) && !made.includes(f)) { if (CHECK) { stale++; console.log('stale: ' + f); } else { fs.unlinkSync(path.join(OUT, f)); console.log('removed ' + f); } }
console.log('Border globes: ' + made.length + ' centuries, ' + wrote + ' written, ' + same + ' unchanged');
if (CHECK && stale) process.exit(1);
