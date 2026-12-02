// The figures of Research Series essay 18, "How States End" (2 Dec 2026): the manner in which each ended state of the
// register (data/polities.json) came to its end, read from the relations recorded around its last year. Every figure
// the essay quotes comes from this output; scripts/tools/make-charts.js draws its chart by the same rule (ending()).
//   node scripts/tools/essay-numbers-6.js
// The rule, in this order: CONQUERED, a "conquered-by" link dated within two years of the state's last year;
// MERGED, a "merged-into" link so dated; BROKE APART, two or more states recorded as its successors, or as split from
// it, beginning within two years of its end; FOLLOWED BY A SUCCESSOR, one such state; else NOTHING RECORDED.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const P = JSON.parse(fs.readFileSync(path.join(R, 'data/polities.json'), 'utf8')), B = Object.fromEntries(P.nodes.map(n => [n.id, n]));
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const pct = (n, d) => (100 * n / d).toFixed(1) + '%';
const out = {}, inn = {}; for (const l of P.links) { (out[l.s] = out[l.s] || []).push(l); (inn[l.t] = inn[l.t] || []).push(l); }
const near = (y, e) => y != null && Math.abs(y - e) <= 2;
function ending(n) {
  const e = n.e, o = out[n.id] || [], i = inn[n.id] || [];
  if (o.some(l => l.r === 'conquered-by' && near(l.f != null ? l.f : e, e))) return 'conquered';
  if (o.some(l => l.r === 'merged-into' && near(l.f != null ? l.f : e, e))) return 'merged';
  const next = i.filter(l => (l.r === 'successor-of' || l.r === 'split-from') && B[l.s] && Math.abs(B[l.s].s - e) <= 2);
  if (next.some(l => l.r === 'split-from') || next.filter(l => l.r === 'successor-of').length > 1) return 'broke apart';
  if (next.length) return 'succeeded';
  return 'none';
}
module.exports = { ending };
if (require.main !== module) return;
const CATS = ['conquered', 'merged', 'broke apart', 'succeeded', 'none'];
const ended = P.nodes.filter(n => typeof n.e === 'number' && n.e < 2025 && n.e >= n.s);
const tab = (label, S) => { const c = {}; S.forEach(n => { const k = ending(n); c[k] = (c[k] || 0) + 1; }); console.log(label.padEnd(36) + String(S.length).padStart(5) + '  ' + CATS.map(k => k + ' ' + pct(c[k] || 0, S.length)).join(' | ')); };
console.log('ended states: ' + ended.length);
tab('All', ended); tab('Firm years', ended.filter(n => !n.x)); tab('Approximate years', ended.filter(n => n.x));
console.log('\nby the year of the end');
for (const [a, b] of [[-4000, 500], [500, 1000], [1000, 1500], [1500, 1800], [1800, 1900], [1900, 2025]]) tab((a < 0 ? 'before ' + b : a + ' to ' + (b - 1)), ended.filter(n => n.e >= a && n.e < b));
console.log('\nby region'); for (const r of [...new Set(P.nodes.map(n => n.b))]) tab(r, ended.filter(n => n.b === r));
console.log('\nby kind (40 or more ended; the 95 empires apart: their own links in the register are few)');
const kinds = {}; ended.forEach(n => (kinds[n.t] = kinds[n.t] || []).push(n));
for (const [t, S] of Object.entries(kinds).filter(e => e[1].length >= 40).sort((a, b) => b[1].length - a[1].length)) tab(t, S);
// what came before the end: subordination to any state, recorded as starting more than two years before it
const SUB = new Set(['vassal-of', 'tributary-to', 'protectorate-of', 'part-of', 'province-of', 'personal-union-with', 'colony-of']);
const sub = n => (out[n.id] || []).some(l => SUB.has(l.r) && (l.f == null || l.f < n.e - 2));
console.log('\nunder another state (vassal, tributary, protectorate, province, colony, part, personal union) at some time before the end:');
for (const k of CATS) { const S = ended.filter(n => ending(n) === k); console.log('  ' + k + ': ' + pct(S.filter(sub).length, S.length) + ' of ' + S.length); }
// the lives of the states by their manner of ending
console.log('\nmedian life by manner of ending: ' + CATS.map(k => k + ' ' + med(ended.filter(n => ending(n) === k).map(n => n.e - n.s))).join(', ') + '; all ' + med(ended.map(n => n.e - n.s)));
// the conquerors: how long they lasted after the conquest
const CQ = []; for (const n of ended) { const l = (out[n.id] || []).find(l => l.r === 'conquered-by' && near(l.f != null ? l.f : n.e, n.e)); if (l && B[l.t]) CQ.push({ n, c: B[l.t], y: l.f != null ? l.f : n.e }); }
const after = CQ.filter(x => typeof x.c.e === 'number' && x.c.e < 2025).map(x => x.c.e - x.y);
console.log('\nconquests that ended a state: ' + CQ.length + '; the conqueror has itself ended in ' + after.length + '; of those it ended within 50 years in ' + pct(after.filter(k => k <= 50).length, after.length) + ', within 100 in ' + pct(after.filter(k => k <= 100).length, after.length) + '; median ' + med(after) + ' years after');
const back = CQ.filter(x => (inn[x.n.id] || []).some(l => l.r === 'successor-of' && B[l.s] && B[l.s].s > x.n.e + 2));
console.log('conquered states that the register gives a successor founded later (a revival or restoration): ' + back.length + ' (' + pct(back.length, CQ.length) + '): ' + back.slice(0, 10).map(x => x.n.n + ' (' + x.n.e + ')').join(', '));
// successor states: born at another's end
const succ = new Set(); for (const n of ended) (inn[n.id] || []).filter(l => (l.r === 'successor-of' || l.r === 'split-from') && B[l.s] && Math.abs(B[l.s].s - n.e) <= 2).forEach(l => succ.add(l.s));
const sE = [...succ].map(id => B[id]).filter(n => typeof n.e === 'number' && n.e < 2025 && n.e >= n.s);
console.log('\nstates that began at another\'s end: ' + succ.size + '; ended ' + sE.length + ', median life ' + med(sE.map(n => n.e - n.s)) + ' years; still standing ' + (succ.size - sE.length));
// the merged: into what
const mg = ended.filter(n => ending(n) === 'merged'), into = {}; mg.forEach(n => { const l = (out[n.id] || []).find(l => l.r === 'merged-into' && near(l.f != null ? l.f : n.e, n.e)); if (l && B[l.t]) into[l.t] = (into[l.t] || 0) + 1; });
console.log('merged into, most often: ' + Object.entries(into).sort((a, b) => b[1] - a[1]).slice(0, 10).map(e => B[e[0]].n + ' ' + e[1]).join(', '));
const mgYears = {}; mg.forEach(n => mgYears[n.e] = (mgYears[n.e] || 0) + 1); console.log('the years with most mergers: ' + Object.entries(mgYears).sort((a, b) => b[1] - a[1]).slice(0, 8).map(e => e[0] + ' ' + e[1]).join(', '));
console.log('\nby the year of the end, the two great waves of consolidation left out (the princely states of India, 1947-1950; the mediatised and secularised states of the Holy Roman Empire, 1802-1806):');
const wave = n => n.t === 'princely-state' || (n.e >= 1802 && n.e <= 1806 && ending(n) === 'merged');
console.log('  left out: ' + ended.filter(wave).length);
for (const [a, b] of [[-4000, 500], [500, 1000], [1000, 1500], [1500, 1800], [1800, 1900], [1900, 2025]]) tab('  ' + (a < 0 ? 'before ' + b : a + ' to ' + (b - 1)), ended.filter(n => !wave(n) && n.e >= a && n.e < b));
for (const [a, b] of [[-4000, 1500], [1500, 1900], [1900, 2025]]) tab('  firm years, ' + (a < 0 ? 'before ' + b : a + ' to ' + (b - 1)), ended.filter(n => !wave(n) && !n.x && n.e >= a && n.e < b));
