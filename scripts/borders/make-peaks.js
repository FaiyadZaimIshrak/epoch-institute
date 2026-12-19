// make-peaks.js [--check]: "Territory at its height" for the state and empire profiles. For each polity profile whose
// register state has borders (maps/borders/, make-borders.js), the shape it held in its peak year (the highest point of
// its power curve, EMPIRES points; the nearest year that has a shape when the peak has none), projected on the shared
// grid globe nearest the shape (maps/globes/g*.svg, as scripts/lib/geo.cs Ortho and OrthoRing: R 4900 round 5000), with
// a square view round it. Writes scripts/borders-peak.js (BORDERS_PEAK {profile: {y, id, g, vb, d, s}}, read by
// generator.html: regenerate the profiles after it changes).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R0 = path.join(__dirname, '..', '..'), B = path.join(R0, 'maps', 'borders'), CHECK = process.argv.includes('--check');
const c = { document: { addEventListener() {} }, window: {} }; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(R0, 'shared-data.js'), 'utf8') + ';this.E = EMPIRES; this.url = profileUrl', c);
vm.runInContext(fs.readFileSync(path.join(B, 'index.js'), 'utf8') + ';this.I = BORDERS_INDEX', c);
const byId = {};   // register id -> [{from, to, rings}]
c.EPOCH_BORDERS = (start, d) => d.r.forEach(x => { if (x[1] && x[5] == null) (byId[x[1]] = byId[x[1]] || []).push({ from: x[2], to: x[3], rings: x[4].map(i => d.g[i]) }); });
for (const [a] of c.I) vm.runInContext(fs.readFileSync(path.join(B, 'c' + a + '.js'), 'utf8'), c);
const REG = JSON.parse(fs.readFileSync(path.join(R0, 'data/polities.json'), 'utf8')).nodes, regByUrl = {}; REG.forEach(n => { if (n.p) regByUrl[n.p] = n.id; });
const geo = JSON.parse(fs.readFileSync(path.join(R0, 'data/geo.json'), 'utf8'));

const D = Math.PI / 180, RAD = 4900, OX = 5000, OY = 5000;
function ortho(lng, lat, l0, p0) { const l = (lng - l0) * D, p = lat * D, q = p0 * D, cp = Math.cos(p); return [cp * Math.sin(l), Math.cos(q) * Math.sin(p) - Math.sin(q) * cp * Math.cos(l), Math.sin(q) * Math.sin(p) + Math.cos(q) * cp * Math.cos(l)]; }
function arc(o, a0, a1) { let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const k = Math.floor(Math.abs(d) / (3 * D)); for (let i = 1; i <= k; i++) { const a = a0 + d * i / (k + 1); o.push(OX + RAD * Math.cos(a), OY - RAD * Math.sin(a)); } }
function orthoRing(fl, l0, p0) {   // as geo.cs OrthoRing: the near side, closed along the limb
  const n = fl.length / 2, x = [], y = [], cc = []; let vis = 0;
  for (let i = 0; i < n; i++) { const q = ortho(fl[2 * i] / 100, fl[2 * i + 1] / 100, l0, p0); x.push(q[0]); y.push(q[1]); cc.push(q[2]); if (q[2] >= 0) vis++; }
  if (!vis) return null;
  const o = [];
  if (vis === n) for (let i = 0; i < n; i++) o.push(OX + RAD * x[i], OY - RAD * y[i]);
  else {
    let haveExit = false, haveFirst = false, exitA = 0, firstA = 0;
    const m = (fl[0] === fl[2 * n - 2] && fl[1] === fl[2 * n - 1]) ? n - 1 : n;
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m, a = cc[i] >= 0, b = cc[j] >= 0;
      if (a) o.push(OX + RAD * x[i], OY - RAD * y[i]);
      if (a === b) continue;
      const t = cc[i] / (cc[i] - cc[j]); let qx = x[i] + t * (x[j] - x[i]), qy = y[i] + t * (y[j] - y[i]); const len = Math.hypot(qx, qy);
      if (len < 1e-12) continue; qx /= len; qy /= len; const ang = Math.atan2(qy, qx);
      if (a) { o.push(OX + RAD * qx, OY - RAD * qy); haveExit = true; exitA = ang; }
      else { if (haveExit) { arc(o, exitA, ang); haveExit = false; } else if (!haveFirst) { haveFirst = true; firstA = ang; } o.push(OX + RAD * qx, OY - RAD * qy); }
    }
    if (haveExit && haveFirst) arc(o, exitA, firstA);
    if (o.length < 6) return null;
  }
  return o;
}
function gridNear(lng, lat) {   // as build-pages.ps1 GlobeNear
  const gla = lat >= 45 ? 60 : lat >= 15 ? 30 : lat >= -15 ? 0 : -30;
  let glo = Math.floor(lng / 30 + 0.5) * 30; if (glo < 0) glo += 360; if (glo >= 360) glo -= 360;
  return ['g' + String(glo).padStart(3, '0') + (gla > 0 ? 'n' + gla : gla < 0 ? 's' + (-gla) : '00'), glo > 180 ? glo - 360 : glo, gla];
}

const out = {}; let none = 0;
for (const e of c.E) {
  if (e.kind || !e.points || !e.points.length) continue;
  const id = regByUrl[c.url(e)]; if (!id || !byId[id]) { none++; continue; }
  const peak = e.points.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const rows = byId[id];
  // the rows alive at the peak; else the year of a shape nearest the peak
  let y = Math.round(peak), here = rows.filter(r => r.from <= y && r.to >= y);
  if (!here.length) { const near = rows.slice().sort((a, b) => Math.min(Math.abs(a.from - y), Math.abs(a.to - y)) - Math.min(Math.abs(b.from - y), Math.abs(b.to - y)))[0]; y = Math.abs(near.from - y) < Math.abs(near.to - y) ? near.from : near.to; here = rows.filter(r => r.from <= y && r.to >= y); }
  // the shape's middle (by its points) picks the grid globe
  let sx = 0, sy = 0, sz = 0, np = 0;
  for (const r of here) for (const fl of r.rings) for (let i = 0; i < fl.length; i += 2) { const lng = fl[i] / 100 * D, lat = fl[i + 1] / 100 * D; sx += Math.cos(lat) * Math.cos(lng); sy += Math.cos(lat) * Math.sin(lng); sz += Math.sin(lat); np++; }
  const mlng = Math.atan2(sy, sx) / D, mlat = Math.atan2(sz, Math.hypot(sx, sy)) / D, g = gridNear(mlng, mlat);
  let d = '', x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const r of here) for (const fl of r.rings) {
    const o = orthoRing(fl, g[1], g[2]); if (!o) continue;
    d += 'M' + o.map((v, i) => Math.round(v) + (i % 2 ? (i < o.length - 1 ? 'L' : '') : ' ')).join('').replace(/L$/, '') + 'Z';
    for (let i = 0; i < o.length; i += 2) { if (o[i] < x0) x0 = o[i]; if (o[i] > x1) x1 = o[i]; if (o[i + 1] < y0) y0 = o[i + 1]; if (o[i + 1] > y1) y1 = o[i + 1]; }
  }
  if (!d) continue;
  // a square view round the shape with a margin, never smaller than a quarter of the globe, inside the picture
  let side = Math.max(x1 - x0, y1 - y0) * 1.35; side = Math.min(10000, Math.max(2600, side));
  let vx = (x0 + x1) / 2 - side / 2, vy = (y0 + y1) / 2 - side / 2;
  vx = Math.max(0, Math.min(10000 - side, vx)); vy = Math.max(0, Math.min(10000 - side, vy));
  const seat = geo[id] && geo[id][2] !== 9 && geo[id][2] !== 5 ? (() => { const q = ortho(geo[id][1], geo[id][0], g[1], g[2]); return q[2] > 0 ? [Math.round(OX + RAD * q[0]), Math.round(OY - RAD * q[1])] : null; })() : null;
  out[e.name] = { y, id, g: g[0], vb: [vx, vy, side, side].map(Math.round).join(' '), d, s: seat };
}
const js = '// borders-peak.js: "Territory at its height" for the state and empire profiles, written by scripts/borders/make-peaks.js\n' +
  '// from the borders of Cliopatria (Seshat Global History Databank, CC BY 4.0); read by generator.html. Do not edit by hand.\n' +
  'var BORDERS_PEAK = {\n' + Object.keys(out).sort().map(k => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(out[k])).join(',\n') + '\n};\n';
const f = path.join(R0, 'scripts', 'borders-peak.js'), old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
console.log(Object.keys(out).length + ' profiles with their territory at its height; ' + none + ' polity profiles without borders; ' + Math.round(js.length / 1024) + ' KB' + (old === js ? ', unchanged' : ''));
if (CHECK) process.exit(old === js ? 0 : 1);
if (old !== js) fs.writeFileSync(f, js);
