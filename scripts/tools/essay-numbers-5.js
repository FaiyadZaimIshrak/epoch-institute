// The figures of Research Series essays 16 and 17 (1 Dec 2026), the second and third of the essays on Ibn Khaldun:
// 16 "Young Conquerors": the ages of both sides at each conquest the register records (data/polities.json links
//    "conquered-by"); 17 "Three Generations": the gaps between parents and children, the reigns and the family trees
//    of the ruling houses (scripts/entry-family.tsv, entry-houses.tsv, the entries' dates).
// Every figure the essays quote comes from this output.   node scripts/tools/essay-numbers-5.js 16|17
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const which = process.argv[2];
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const pct = (n, d) => (100 * n / d).toFixed(1) + '%';

if (which === '16') {
  const P = JSON.parse(rd('data/polities.json')), B = Object.fromEntries(P.nodes.map(n => [n.id, n]));
  const all = P.links.filter(l => l.r === 'conquered-by' && B[l.s] && B[l.t]);
  // a conquest: the conquered state a, the conqueror c, the year (the link's, else the conquered state's last year)
  let L = all.map(l => { const a = B[l.s], c = B[l.t], y = l.f != null ? l.f : a.e; return { a, c, y, ca: y - c.s, aa: y - a.s }; });
  const bad = L.filter(l => l.ca < 0 || l.aa < 0 || (typeof l.c.e === 'number' && l.y > l.c.e + 1));
  L = L.filter(l => !bad.includes(l));
  console.log('conquests recorded: ' + all.length + '; left out because the year lies outside the conqueror\'s own years: ' + bad.length + '; used: ' + L.length);
  const rep = (label, S) => {
    console.log('\n' + label + ': ' + S.length + ' conquests');
    console.log('  the conqueror the younger state: ' + pct(S.filter(l => l.ca < l.aa).length, S.length) + '; the older: ' + pct(S.filter(l => l.ca > l.aa).length, S.length) + '; the same age: ' + S.filter(l => l.ca === l.aa).length);
    console.log('  median age of the conqueror ' + med(S.map(l => l.ca)) + ' years, of the conquered ' + med(S.map(l => l.aa)));
    console.log('  made in the conqueror\'s first 50 years: ' + pct(S.filter(l => l.ca <= 50).length, S.length) + '; first 120: ' + pct(S.filter(l => l.ca <= 120).length, S.length) + '; the conquered in its own first 120: ' + pct(S.filter(l => l.aa <= 120).length, S.length));
  };
  rep('All', L);
  rep('Both states with firm years', L.filter(l => !l.a.x && !l.c.x));
  rep('Either state with approximate years', L.filter(l => l.a.x || l.c.x));
  rep('Before 1500', L.filter(l => l.y < 1500)); rep('From 1500', L.filter(l => l.y >= 1500));
  rep('Without the Roman Republic', L.filter(l => l.c.id !== 'roman-republic'));
  for (const r of ['Egypt & North Africa', 'Islamic Caliphates & Middle East', 'Central & East Asia', 'South & Southeast Asia', 'Sub-Saharan Africa', 'Americas', 'Ancient Near East', 'Europe']) rep('The conquered in ' + r, L.filter(l => l.a.b === r));
  const by = {}; L.forEach(l => (by[l.c.id] = by[l.c.id] || []).push(l)); const C = Object.values(by);
  const first = C.map(x => Math.min(...x.map(l => l.ca)));
  console.log('\nconquerors: ' + C.length + '; with three or more conquests ' + C.filter(x => x.length >= 3).length);
  console.log('  age at the first conquest recorded: median ' + med(first) + ' years; within 50 years ' + pct(first.filter(a => a <= 50).length, C.length) + '; within 120 ' + pct(first.filter(a => a <= 120).length, C.length));
  const place = S => S.filter(l => typeof l.c.e === 'number' && l.c.e < 2025 && l.c.e > l.c.s).map(l => (l.y - l.c.s) / (l.c.e - l.c.s));
  const thirds = (label, fr) => console.log('  ' + label + ': ' + fr.length + ' conquests by conquerors that have ended; in the first third of the conqueror\'s life ' + pct(fr.filter(f => f < 1 / 3).length, fr.length) + ', the middle third ' + pct(fr.filter(f => f >= 1 / 3 && f < 2 / 3).length, fr.length) + ', the last third ' + pct(fr.filter(f => f >= 2 / 3).length, fr.length) + '; median place ' + (100 * med(fr)).toFixed(0) + '%');
  thirds('all', place(L)); thirds('firm years on both sides', place(L.filter(l => !l.a.x && !l.c.x))); thirds('without the Roman Republic', place(L.filter(l => l.c.id !== 'roman-republic')));
  const C3 = C.filter(x => x.length >= 3 && typeof x[0].c.e === 'number' && x[0].c.e < 2025 && x[0].c.e > x[0].c.s), m3 = C3.map(x => med(x.map(l => (l.y - l.c.s) / (l.c.e - l.c.s))));
  console.log('  ended conquerors with three or more conquests: ' + C3.length + '; most of their conquests in the first half of their life: ' + pct(m3.filter(f => f < 0.5).length, C3.length) + '; in the first third: ' + pct(m3.filter(f => f < 1 / 3).length, C3.length));
  // does age bring conquest? of the states that reached an age, the share conquered within fifty more years
  const ended = P.nodes.filter(n => typeof n.e === 'number' && n.e < 2025 && n.e > n.s);
  const endBy = new Set(L.filter(l => typeof l.a.e === 'number' && Math.abs(l.a.e - l.y) <= 2).map(l => l.a.id));
  console.log('\nconquests that fall in the conquered state\'s last two years: ' + pct(L.filter(l => typeof l.a.e === 'number' && Math.abs(l.a.e - l.y) <= 2).length, L.length));
  console.log('ended states: ' + ended.length + '; ended by a recorded conquest: ' + endBy.size + ' (' + pct(endBy.size, ended.length) + '); their median life ' + med([...endBy].map(id => B[id].e - B[id].s)) + ' years; the others\' ' + med(ended.filter(n => !endBy.has(n.id)).map(n => n.e - n.s)));
  let s = 'of the states that reached an age, conquered within 50 more years:';
  for (const t of [0, 50, 100, 200, 300, 500]) { const at = ended.filter(n => n.e - n.s > t); s += ' at ' + t + ': ' + pct(at.filter(n => n.e - n.s <= t + 50 && endBy.has(n.id)).length, at.length) + ' of ' + at.length + ';'; }
  console.log(s);
  console.log('\nsome conquerors (years, conquests recorded, the conqueror\'s age at them, how often the younger, the median age of the conquered):');
  for (const id of ['rashidun-caliphate', 'umayyad-caliphate', 'almoravid-empire', 'almohad-caliphate', 'seljuk-empire', 'ayyubid-empire', 'mongol-empire', 'timurid-empire', 'macedonian-empire', 'inca-empire', 'spanish-empire', 'ottoman-empire', 'roman-republic', 'roman-empire', 'russian-empire', 'kingdom-of-france']) {
    const x = by[id]; if (!x) { console.log('  ' + id + ': none'); continue; }
    const ag = x.map(l => l.ca).sort((a, b) => a - b);
    console.log('  ' + B[id].n + ' (' + B[id].s + ' to ' + B[id].e + '): ' + x.length + ' conquests at ages ' + ag[0] + ' to ' + ag[ag.length - 1] + ', median ' + med(ag) + '; the younger in ' + x.filter(l => l.ca < l.aa).length + '; median age of the conquered ' + med(x.map(l => l.aa)));
  }
  console.log('the Mongol Empire\'s conquests: ' + by['mongol-empire'].slice().sort((a, b) => a.y - b.y).map(l => l.a.n + ' ' + l.y + ' (the Mongol Empire aged ' + l.ca + ', the conquered ' + l.aa + ')').join('; '));
  const top = C.slice().sort((a, b) => b.length - a.length).slice(0, 12).map(x => x[0].c.n + ' ' + x.length); console.log('most conquests: ' + top.join(', '));
}

if (which === '17') {
  const ed = rd('encyclopedia-data.js'), E = {};
  for (const m of ed.matchAll(/^  \{slug:"([^"]+)",name:("(?:[^"\\]|\\.)*"),type:"([a-z]+)"(.*)$/gm)) { const d = /dates:("(?:[^"\\]|\\.)*")/.exec(m[4]); E[m[1]] = { slug: m[1], name: JSON.parse(m[2]), type: m[3], dates: d ? JSON.parse(d[1]) : '' }; }
  // a plain lifespan ("1332–1406", "c. 100 – 44 BCE", "63 BCE – 14 CE") and a plain reign ("r. 1451–1481")
  const two = (d, pre) => { const m = new RegExp('^' + pre + '(?:c\\. )?(\\d{1,4})( BCE)?\\s*[–-]\\s*(?:c\\. )?(\\d{1,4})( BCE| CE)?$').exec((d || '').trim()); if (!m) return null;
    let a = +m[1], b = +m[3]; if (m[4] === ' BCE') { b = -b; a = -a; } else if (m[2]) a = -a; return b > a ? [a, b] : null; };
  const life = d => { const l = two(d, ''); return l && l[1] - l[0] <= 110 ? l : null; }, reign = d => { const l = two(d, 'r\\. '); return l && l[1] - l[0] <= 90 ? l : null; };
  const people = Object.values(E).filter(e => e.type === 'person');
  console.log('person entries: ' + people.length + '; with a plain lifespan ' + people.filter(e => life(e.dates)).length + '; dated by a reign ' + people.filter(e => reign(e.dates)).length);
  const F = rd('scripts/entry-family.tsv').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.split('\t')), par = F.filter(r => r[0] === 'p');
  console.log('parent and child pairs: ' + par.length + ' (father ' + par.filter(r => r[3] === 'f').length + ', mother ' + par.filter(r => r[3] === 'm').length + ')');
  const fg = [], mg = [];
  for (const r of par) { const a = E[r[1]] && life(E[r[1]].dates), b = E[r[2]] && life(E[r[2]].dates); if (a && b) { const g = b[0] - a[0]; if (g >= 12 && g <= 80) (r[3] === 'm' ? mg : fg).push(g); } }
  const gl = (label, g) => console.log('  ' + label + ': ' + g.length + ' pairs with both lifespans; mean gap between the births ' + mean(g).toFixed(1) + ' years, median ' + med(g) + '; 40 years or more: ' + pct(g.filter(x => x >= 40).length, g.length) + '; under 30: ' + pct(g.filter(x => x < 30).length, g.length));
  gl('father and child', fg); gl('mother and child', mg);
  for (const [a, b] of [[-4000, 600], [600, 1500], [1500, 2100]]) { const g = []; for (const r of par) { if (r[3] === 'm') continue; const x = E[r[1]] && life(E[r[1]].dates), y = E[r[2]] && life(E[r[2]].dates); if (x && y && x[0] >= a && x[0] < b) { const d = y[0] - x[0]; if (d >= 12 && d <= 80) g.push(d); } } console.log('  fathers born ' + a + ' to ' + b + ': ' + g.length + ' pairs, mean ' + mean(g).toFixed(1) + ', median ' + med(g)); }
  const rg = people.map(e => reign(e.dates)).filter(Boolean).map(r => r[1] - r[0]);
  console.log('reigns: ' + rg.length + ' people dated by a reign; mean ' + mean(rg).toFixed(1) + ' years, median ' + med(rg) + '; 40 years or more: ' + pct(rg.filter(x => x >= 40).length, rg.length));
  // father to child, both reigning: the gap between the starts of the reigns
  const sg = []; for (const r of par) { const a = E[r[1]] && reign(E[r[1]].dates), b = E[r[2]] && reign(E[r[2]].dates); if (a && b && b[0] >= a[0] && b[0] - a[0] <= 90) sg.push(b[0] - a[0]); }
  console.log('  a parent and a child both dated by reigns: ' + sg.length + ' pairs; from the parent\'s accession to the child\'s: mean ' + mean(sg).toFixed(1) + ' years, median ' + med(sg));
  // the houses
  const H = rd('scripts/entry-houses.tsv').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.split('\t')).map(r => ({ h: r[0], m: r[1].split('|') }));
  console.log('\nruling houses: ' + H.length + ' with ' + H.reduce((n, h) => n + h.m.length, 0) + ' members in the encyclopedia');
  const kids = {}; for (const r of par) (kids[r[1]] = kids[r[1]] || []).push(r[2]);
  const rows = [];
  for (const h of H) {
    const S = new Set(h.m), memo = {}, depth = x => { if (memo[x]) return memo[x]; memo[x] = 1; let d = 1; for (const k of kids[x] || []) if (S.has(k)) d = Math.max(d, 1 + depth(k)); return memo[x] = d; };
    let dep = 0; for (const x of h.m) dep = Math.max(dep, depth(x));
    const ys = []; for (const x of h.m) { const e = E[x]; if (!e) continue; const l = life(e.dates) || reign(e.dates); if (l) ys.push(l); }
    rows.push({ h: h.h, name: E[h.h] ? E[h.h].name : h.h, n: h.m.length, dep, dated: ys.length, span: ys.length >= 3 ? Math.max(...ys.map(y => y[1])) - Math.min(...ys.map(y => y[0])) : null });
  }
  const D = rows.map(r => r.dep);
  console.log('  the longest line of parent and child inside a house (generations): median ' + med(D) + '; ' + [2, 3, 4, 5, 6, 8, 10].map(k => k + ' or more: ' + D.filter(d => d >= k).length + ' (' + pct(D.filter(d => d >= k).length, D.length) + ')').join('; '));
  const SP = rows.filter(r => r.span != null);
  console.log('  houses with three or more dated members: ' + SP.length + '; from the first dated member\'s birth or accession to the last one\'s death: median ' + med(SP.map(r => r.span)) + ' years, mean ' + mean(SP.map(r => r.span)).toFixed(0) + '; 120 years or less: ' + pct(SP.filter(r => r.span <= 120).length, SP.length) + '; over 200: ' + pct(SP.filter(r => r.span > 200).length, SP.length) + '; over 300: ' + pct(SP.filter(r => r.span > 300).length, SP.length));
  // do houses "age"? of the houses that reached a span, the share that ended within 100 more years
  let s = '  of the houses whose dated members span more than a number of years, the share whose span ends within 100 more:';
  for (const t of [0, 100, 200, 300, 400]) { const at = SP.filter(r => r.span > t); s += ' ' + t + ': ' + pct(at.filter(r => r.span <= t + 100).length, at.length) + ' of ' + at.length + ';'; }
  console.log(s);
  console.log('  the longest lines: ' + rows.slice().sort((a, b) => b.dep - a.dep).slice(0, 14).map(r => r.name + ' ' + r.dep + ' (' + r.n + ' members, ' + r.span + ' years)').join('; '));
  console.log('  slugs: ' + rows.filter(r => r.dep >= 8 || /ayyub|hafs|marin|nasr|ottoman|borjigin/.test(r.h)).map(r => r.h).join(', '));
  // the power curves: how long the rise takes, and how fast strength halves after the peak
  const sd = rd('shared-data.js'), EMPIRES = new Function(sd.replace(/^\s*(const|let) /gm, 'var ') + '; return EMPIRES;')();
  const cv = EMPIRES.filter(e => !e.kind && e.points && e.points.length >= 4 && e.points[e.points.length - 1][0] < 2025).map(e => {
    const p = e.points; let k = 0; for (let i = 1; i < p.length; i++) if (p[i][1] > p[k][1]) k = i;
    let half = null; for (let i = k + 1; i < p.length; i++) if (p[i][1] <= p[k][1] / 2) { half = p[i][0] - p[k][0]; break; }
    return { emp: !e.id, rise: p[k][0] - p[0][0], life: p[p.length - 1][0] - p[0][0], half }; });
  for (const [label, S] of [['all ended curves', cv], ['the ended empires', cv.filter(c => c.emp)]])
    console.log('\n' + label + ': ' + S.length + '; from the first year to the peak: median ' + med(S.map(c => c.rise)) + ' years; peak reached within 120 years: ' + pct(S.filter(c => c.rise <= 120).length, S.length) +
      '; whole life 120 years or less: ' + pct(S.filter(c => c.life <= 120).length, S.length) + '; from the peak to half strength: median ' + med(S.filter(c => c.half != null).map(c => c.half)) + ' years (' + S.filter(c => c.half != null).length + ' curves)');
  console.log('  houses of the Islamic west and east that Ibn Khaldun knew: ' + rows.filter(r => /umayy|abbas|almohad|almorav|marin|hafs|ayyub|timur|ottoman|osman|nasr|fatim|seljuk|ghazn|idris|aghlab|zirid|zayyan|mamluk|ilkhan|borjigin|abbadid/.test(r.h)).map(r => r.name + ': ' + r.n + ' members, line ' + r.dep + ', ' + r.span + ' years').join('; '));
}
