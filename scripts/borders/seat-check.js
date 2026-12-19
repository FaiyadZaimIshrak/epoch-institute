// seat-check.js [--all]: for each register state drawn with a shape (maps/borders/), is its seat (data/geo.json, the
// atlas's dot) inside one of its shapes? Lists the states whose seat lies far outside all of them (the distance to the
// nearest vertex, km): the sign of a wrong match (a namesake, the wrong state of the same Wikidata item) or of a seat
// the register places badly. Approximate seats (source 9) are left out. Read every line it prints.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..', '..'), B = path.join(R, 'maps', 'borders');
const c = {}; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(B, 'index.js'), 'utf8') + ';this.I = BORDERS_INDEX', c);
const shapes = {};   // register id -> [{from, to, rings}]
c.EPOCH_BORDERS = (start, d) => { d.r.forEach(x => { if (!x[1]) return; (shapes[x[1]] = shapes[x[1]] || []).push({ n: d.n[x[0]], from: x[2], to: x[3], rings: x[4].map(i => d.g[i]) }); }); };
for (const [a] of c.I) vm.runInContext(fs.readFileSync(path.join(B, 'c' + a + '.js'), 'utf8'), c);
const geo = JSON.parse(fs.readFileSync(path.join(R, 'data/geo.json'), 'utf8'));
const REG = {}; JSON.parse(fs.readFileSync(path.join(R, 'data/polities.json'), 'utf8')).nodes.forEach(n => { REG[n.id] = n; });
function inside(lng, lat, fl) {
  let ins = false;
  for (let i = 0, j = fl.length - 2; i < fl.length; j = i, i += 2) {
    const xi = fl[i] / 100, yi = fl[i + 1] / 100, xj = fl[j] / 100, yj = fl[j + 1] / 100;
    if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
const km = (a, b, c2, d) => { const r = Math.PI / 180, x = Math.sin((d - b) * r / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin((c2 - a) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(x))); };
let n = 0, ok = 0; const far = [];
for (const [id, list] of Object.entries(shapes)) {
  const g = geo[id]; if (!g || g[2] === 9 || g[2] === 5) continue;
  const lat = g[0], lng = g[1]; n++;
  // seen once in any of its shapes counts (the seat may have moved; the register gives one)
  if (list.some(s => s.rings.some(fl => inside(lng, lat, fl)))) { ok++; continue; }
  let best = Infinity, bn = '';
  for (const s of list) for (const fl of s.rings) for (let i = 0; i < fl.length; i += 2) { const d = km(lng, lat, fl[i] / 100, fl[i + 1] / 100); if (d < best) { best = d; bn = s.n; } }
  far.push([Math.round(best), id, REG[id] ? REG[id].n : id, bn]);
}
far.sort((a, b) => b[0] - a[0]);
console.log(n + ' states with a shape and a known seat; seat inside a shape: ' + ok + ' (' + Math.round(ok / n * 100) + '%)');
const show = process.argv.includes('--all') ? far : far.filter(x => x[0] > 150);
console.log(show.map(x => x[0] + ' km\t' + x[1] + '\t' + x[2] + '\t<- ' + x[3]).join('\n'));
