// The figures of Research Series essay 15, "The Number in the Name" (30 Nov 2026): how long the states of the register
// lasted, set beside Ibn Khaldun's 120 years and beside the curve a constant rate of endings would give (e to the
// minus t over the mean), and where the peak of a power curve falls in a state's life. Every figure the essay quotes
// comes from this output.   node scripts/tools/essay-numbers-4.js
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const P = JSON.parse(rd('data/polities.json'));
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const pct = (n, d) => (100 * n / d).toFixed(1) + '%';
const span = n => n.e - n.s - (n.s < 0 && n.e > 0 ? 1 : 0); // no year 0
function report(label, nodes) {
  const L = nodes.map(span).filter(x => x > 0), m = mean(L), md = med(L);
  console.log('\n' + label + ': ' + L.length + ' ended states');
  console.log('  mean life ' + m.toFixed(1) + ' years, median ' + md + ' years; mean x ln 2 = ' + (m * Math.LN2).toFixed(1));
  console.log('  ended within 120 years: ' + pct(L.filter(x => x <= 120).length, L.length) + '; within 100: ' + pct(L.filter(x => x <= 100).length, L.length) +
    '; between 80 and 160: ' + pct(L.filter(x => x >= 80 && x <= 160).length, L.length));
  console.log('  outlived the mean life: ' + pct(L.filter(x => x > m).length, L.length) + ' (a constant rate of endings gives 1/e = 36.8%)');
  console.log('  outlived twice the mean: ' + pct(L.filter(x => x > 2 * m).length, L.length) + ' (1/e squared = 13.5%); three times: ' + pct(L.filter(x => x > 3 * m).length, L.length) + ' (5.0%)');
  let row = '  still standing after';
  for (const t of [25, 50, 100, 200, 300, 500, 1000]) row += ' ' + t + ' y: ' + pct(L.filter(x => x > t).length, L.length) + ' (curve ' + (100 * Math.exp(-t / m)).toFixed(1) + '%);';
  console.log(row);
  // of those that reached a given age, the share that ended within the next 50 years
  let hz = '  of those that reached the age, ended within 50 more years:';
  for (const t of [0, 50, 100, 200, 300, 500]) { const at = L.filter(x => x > t); hz += ' at ' + t + ': ' + pct(at.filter(x => x <= t + 50).length, at.length) + ' of ' + at.length + ';'; }
  console.log(hz);
}
const all = P.nodes.filter(n => typeof n.s === 'number'), ended = all.filter(n => typeof n.e === 'number' && n.e < 2025);
console.log('register: ' + P.nodes.length + ' states; with a first year ' + all.length + '; ended ' + ended.length + '; standing today ' + (all.length - ended.length));
report('All ended states', ended);
report('Ended states with firm dates (not marked approximate)', ended.filter(n => !n.x));
report('Ended states founded 1000 CE or later', ended.filter(n => n.s >= 1000));
report('Ended states founded before 1000 CE', ended.filter(n => n.s < 1000));
const DYN = new Set(['kingdom', 'sultanate', 'emirate', 'khanate', 'caliphate', 'empire', 'principality', 'duchy']);
report('Ended monarchies (kingdom, empire, sultanate, emirate, khanate, caliphate, principality, duchy)', ended.filter(n => DYN.has(n.t)));
const byT = {}; ended.forEach(n => (byT[n.t] = byT[n.t] || []).push(span(n)));
console.log('\nmedian life by kind: ' + Object.entries(byT).filter(e => e[1].length >= 40).sort((a, b) => med(b[1]) - med(a[1])).map(e => e[0] + ' ' + med(e[1]) + ' (' + e[1].length + ')').join(', '));

// the power curves
const sd = rd('shared-data.js'), EMPIRES = new Function(sd.replace(/^\s*(const|let) /gm, 'var ') + '; return EMPIRES;')();
const C = EMPIRES.filter(e => !e.kind && e.points && e.points.length >= 4);
const done = C.filter(e => e.points[e.points.length - 1][0] < 2025);
console.log('\npower curves: ' + C.length + ' states and empires; ended ' + done.length);
const rows = done.map(e => { const p = e.points.map(q => ({ year: q[0], power: q[1] })), a = p[0].year, z = p[p.length - 1].year; let pk = p[0]; for (const q of p) if (q.power > pk.power) pk = q;
  return { n: e.name, life: z - a, rise: pk.year - a, fall: z - pk.year, f: (pk.year - a) / (z - a), id: !!e.id }; }).filter(r => r.life > 0);
const fr = rows.map(r => r.f);
console.log('  peak falls at ' + (100 * med(fr)).toFixed(0) + '% of the life (median); mean ' + (100 * mean(fr)).toFixed(0) + '%');
console.log('  peak in the first half of the life: ' + pct(rows.filter(r => r.f < 0.5).length, rows.length) + '; in the first third: ' + pct(rows.filter(r => r.f < 1 / 3).length, rows.length) + '; in the last third: ' + pct(rows.filter(r => r.f > 2 / 3).length, rows.length));
console.log('  years from first point to peak: median ' + med(rows.map(r => r.rise)) + '; from peak to end: median ' + med(rows.map(r => r.fall)));
console.log('  the fall longer than the rise: ' + pct(rows.filter(r => r.fall > r.rise).length, rows.length));
const emp = rows.filter(r => !r.id);
console.log('  the ' + emp.length + ' ended empires: peak at ' + (100 * med(emp.map(r => r.f))).toFixed(0) + '% of the life (median); rise median ' + med(emp.map(r => r.rise)) + ' years, fall median ' + med(emp.map(r => r.fall)) + '; life median ' + med(emp.map(r => r.life)) + ', mean ' + mean(emp.map(r => r.life)).toFixed(0));
console.log('  empires that ended within 120 years: ' + emp.filter(r => r.life <= 120).map(r => r.n + ' ' + r.life).join(', '));
for (const nm of ['Almoravid Empire', 'Hafsid Sultanate', 'Ayyubid Empire', 'Fatimid Caliphate', 'Mamluk Sultanate', 'Almohad Caliphate', 'Marinid Sultanate', 'Timurid Empire', 'Umayyad Caliphate', 'Mongol Empire', 'Seljuk Empire', 'Roman Empire', 'Yuan Dynasty'])
  { const r = rows.find(x => x.n === nm); console.log('  ' + nm + ': ' + (r ? 'life ' + r.life + ', rise ' + r.rise + ', fall ' + r.fall : 'no ended curve of that name')); }
