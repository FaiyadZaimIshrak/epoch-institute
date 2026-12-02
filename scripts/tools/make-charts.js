// The data findings (2 Dec 2026): charts drawn from the register and the encyclopedia, for the three essays on Ibn
// Khaldun (15-17) and the hand page /findings ("What the Data Shows"), which gathers them with the open data behind them.
//   node scripts/tools/make-charts.js [--check]
// Every number is computed here from the data, as scripts/tools/essay-numbers-4.js and -5.js compute the essays'
// figures (the same rules, so a chart and its essay agree). The charts are inline SVG coloured by the site's tokens
// (--cat-0 for the data, --muted for a model or reference line, --gold for Ibn Khaldun's own figure), so they follow
// the theme, the looks and Kids mode; each has a table of its numbers ("The numbers"), and shared-nav.js initCharts
// shows a tooltip for [data-tip] marks. An essay holds a chart between <!-- chart:<name> --> and <!-- /chart -->;
// the tool rewrites what stands between. /findings takes its head and foot from /privacy (as make-method.js does).
// Re-run it, then a build, after the register or the family data change much; --check fails if anything would change.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const CHECK = process.argv.includes('--check');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const p1 = x => (Math.round(x * 10) / 10).toFixed(1), fmt = n => n.toLocaleString('en-GB');
const r1 = n => Math.round(n * 10) / 10;

// ── the data ─────────────────────────────────────────────────────────────────
const P = JSON.parse(rd('data/polities.json')), B = Object.fromEntries(P.nodes.map(n => [n.id, n]));
const span = n => n.e - n.s - (n.s < 0 && n.e > 0 ? 1 : 0);   // as essay-numbers-4.js: no year 0
const ENDED4 = P.nodes.filter(n => typeof n.s === 'number' && typeof n.e === 'number' && n.e < 2025);
const DYN = new Set(['kingdom', 'sultanate', 'emirate', 'khanate', 'caliphate', 'empire', 'principality', 'duchy']);
const MON = ENDED4.filter(n => DYN.has(n.t)).map(span).filter(x => x > 0), MONMEAN = mean(MON);
const ALLL = ENDED4.map(span).filter(x => x > 0);
const survival = [];
for (let t = 0; t <= 1000; t += 10) survival.push([t, 100 * MON.filter(x => x > t).length / MON.length, 100 * Math.exp(-t / MONMEAN)]);

// conquests, as essay-numbers-5.js 16
let CQ = P.links.filter(l => l.r === 'conquered-by' && B[l.s] && B[l.t]).map(l => { const a = B[l.s], c = B[l.t], y = l.f != null ? l.f : a.e; return { a, c, y, ca: y - c.s, aa: y - a.s }; });
CQ = CQ.filter(l => !(l.ca < 0 || l.aa < 0 || (typeof l.c.e === 'number' && l.y > l.c.e + 1)));
const ENDED5 = P.nodes.filter(n => typeof n.e === 'number' && n.e < 2025 && n.e > n.s);
const ENDBY = new Set(CQ.filter(l => typeof l.a.e === 'number' && Math.abs(l.a.e - l.y) <= 2).map(l => l.a.id));
const hazard = [0, 50, 100, 200, 300, 500].map(t => { const at = ENDED5.filter(n => n.e - n.s > t), k = at.filter(n => n.e - n.s <= t + 50 && ENDBY.has(n.id)).length; return [t, 100 * k / at.length, at.length, k]; });
const FR = CQ.filter(l => typeof l.c.e === 'number' && l.c.e < 2025 && l.c.e > l.c.s).map(l => (l.y - l.c.s) / (l.c.e - l.c.s));
const thirds = [['First third', FR.filter(f => f < 1 / 3).length], ['Middle third', FR.filter(f => f >= 1 / 3 && f < 2 / 3).length], ['Last third', FR.filter(f => f >= 2 / 3).length]].map(([k, n]) => [k, 100 * n / FR.length, n]);
const YOUNGER = 100 * CQ.filter(l => l.ca < l.aa).length / CQ.length;

// generations, as essay-numbers-5.js 17
const ed = rd('encyclopedia-data.js'), E = {};
for (const m of ed.matchAll(/^  \{slug:"([^"]+)",name:("(?:[^"\\]|\\.)*"),type:"([a-z]+)"(.*)$/gm)) { const d = /dates:("(?:[^"\\]|\\.)*")/.exec(m[4]); E[m[1]] = { dates: d ? JSON.parse(d[1]) : '' }; }
const two = (d, pre) => { const m = new RegExp('^' + pre + '(?:c\\. )?(\\d{1,4})( BCE)?\\s*[–-]\\s*(?:c\\. )?(\\d{1,4})( BCE| CE)?$').exec((d || '').trim()); if (!m) return null;
  let a = +m[1], b = +m[3]; if (m[4] === ' BCE') { b = -b; a = -a; } else if (m[2]) a = -a; return b > a ? [a, b] : null; };
const life = d => { const l = two(d, ''); return l && l[1] - l[0] <= 110 ? l : null; };
const FAM = rd('scripts/entry-family.tsv').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.split('\t')).filter(r => r[0] === 'p' && r[3] !== 'm');
const GAPS = []; for (const r of FAM) { const a = E[r[1]] && life(E[r[1]].dates), b = E[r[2]] && life(E[r[2]].dates); if (a && b) { const g = b[0] - a[0]; if (g >= 12 && g <= 80) GAPS.push(g); } }
const BINS = [[12, 19, 'Under 20'], [20, 24, '20–24'], [25, 29, '25–29'], [30, 34, '30–34'], [35, 39, '35–39'], [40, 44, '40–44'], [45, 49, '45–49'], [50, 80, '50 or more']];
const gapBins = BINS.map(([a, b, k]) => { const n = GAPS.filter(g => g >= a && g <= b).length; return [k, 100 * n / GAPS.length, n]; });

// kinds of state, as essay-numbers-4.js
const byT = {}; for (const n of ENDED4) { const x = span(n); if (x >= 0) (byT[n.t] = byT[n.t] || []).push(x); }
const LABEL = { 'prince-bishopric': 'Prince-bishoprics', 'imperial-city': 'Imperial free cities', 'city-state': 'City-states', county: 'Counties', 'tribal-confederation': 'Tribal confederations',
  'princely-state': 'Princely states', empire: 'Empires', chiefdom: 'Chiefdoms', sultanate: 'Sultanates', kingdom: 'Kingdoms', 'nomadic-confederation': 'Nomadic confederations',
  principality: 'Principalities', duchy: 'Duchies', theocracy: 'Theocracies', khanate: 'Khanates', emirate: 'Emirates', colony: 'Colonies', other: 'Others', protectorate: 'Protectorates', republic: 'Republics' };
const kinds = Object.entries(byT).filter(e => e[1].length >= 40).map(([t, L]) => [LABEL[t] || t, med(L), L.length]).sort((a, b) => b[1] - a[1]);

// the power curves, as essay-numbers-5.js 17
const sd = rd('shared-data.js'), EMPIRES = new Function(sd.replace(/^\s*(const|let) /gm, 'var ') + '; return EMPIRES;')();
const CV = EMPIRES.filter(e => !e.kind && !e.id && e.points && e.points.length >= 4 && e.points[e.points.length - 1][0] < 2025).map(e => {
  const p = e.points; let k = 0; for (let i = 1; i < p.length; i++) if (p[i][1] > p[k][1]) k = i;
  let half = null; for (let i = k + 1; i < p.length; i++) if (p[i][1] <= p[k][1] / 2) { half = p[i][0] - p[k][0]; break; }
  return { rise: p[k][0] - p[0][0], half }; });
const RISE = med(CV.map(c => c.rise)), HALF = med(CV.filter(c => c.half != null).map(c => c.half));

// ── drawing ──────────────────────────────────────────────────────────────────
const W = 640;
const num = x => String(Math.round(x * 10) / 10);
let SEQ = 0;
function figure(name, cap, svg, key, table, note) {
  const id = 'dc-' + name;
  return '<figure class="dchart" id="' + id + '">\n<figcaption id="' + id + '-c">' + esc(cap) + '</figcaption>\n' + (key || '') +
    '<div class="dchart-plot">' + svg.replace('<svg ', '<svg role="img" aria-labelledby="' + id + '-c" ') + '</div>\n' +
    (note ? '<p class="dchart-note">' + note + '</p>\n' : '') +
    '<details class="dchart-data"><summary>The numbers</summary><div class="essay-table-wrap"><table class="essay-table"><caption>' + esc(cap) + '</caption>' + table + '</table></div></details>\n</figure>';
}
const tbl = (head, rows) => '<thead><tr>' + head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody>';
// a bar with its data end rounded (4 px) and its foot on the baseline
function bar(x, y, w, h, tip, horiz) {
  const r = Math.min(4, w / 2, h);
  const d = horiz
    ? 'M' + num(x) + ' ' + num(y) + 'H' + num(x + h - r) + 'Q' + num(x + h) + ' ' + num(y) + ' ' + num(x + h) + ' ' + num(y + r) + 'V' + num(y + w - r) + 'Q' + num(x + h) + ' ' + num(y + w) + ' ' + num(x + h - r) + ' ' + num(y + w) + 'H' + num(x) + 'Z'
    : 'M' + num(x) + ' ' + num(y + h) + 'V' + num(y + r) + 'Q' + num(x) + ' ' + num(y) + ' ' + num(x + r) + ' ' + num(y) + 'H' + num(x + w - r) + 'Q' + num(x + w) + ' ' + num(y) + ' ' + num(x + w) + ' ' + num(y + r) + 'V' + num(y + h) + 'Z';
  return '<path class="dc-bar" tabindex="0" d="' + d + '" data-tip="' + esc(tip) + '"/>';
}
// vertical bars: rows [label, value, tip], y from 0 to ymax (per cent), refs [{at: index boundary, label}]
function vbars(rows, ymax, ystep, xTitle, refs) {
  const H = 300, L = 52, Rm = 16, T = 22, Bm = 58, pw = W - L - Rm, ph = H - T - Bm, slot = pw / rows.length, bw = Math.min(56, slot * 0.62);
  const Y = v => T + ph - v / ymax * ph;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">';
  for (let v = 0; v <= ymax + 1e-9; v += ystep) s += '<line class="dc-grid" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + num(Y(v)) + '" y2="' + num(Y(v)) + '"/><text class="dc-t" x="' + (L - 8) + '" y="' + num(Y(v) + 4) + '" text-anchor="end">' + v + '%</text>';
  for (const ref of refs || []) { const x = L + ref.at * slot; s += '<line class="dc-annl" x1="' + num(x) + '" x2="' + num(x) + '" y1="' + T + '" y2="' + (T + ph) + '"/><text class="dc-ann" x="' + num(x + (ref.left ? -6 : 6)) + '" y="' + (T + 12) + '"' + (ref.left ? ' text-anchor="end"' : '') + '>' + esc(ref.label) + '</text>'; }
  rows.forEach(([k, v, tip], i) => {
    const cx = L + slot * (i + 0.5), x = cx - bw / 2, y = Y(v);
    s += bar(x, y, bw, T + ph - y, tip) + '<text class="dc-v" x="' + num(cx) + '" y="' + num(y - 7) + '" text-anchor="middle">' + p1(v) + '%</text>' +
      '<text class="dc-t" x="' + num(cx) + '" y="' + (T + ph + 20) + '" text-anchor="middle">' + esc(k) + '</text>';
  });
  s += '<line class="dc-axis" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + (T + ph) + '" y2="' + (T + ph) + '"/>';
  if (xTitle) s += '<text class="dc-t" x="' + num(L + pw / 2) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(xTitle) + '</text>';
  return s + '</svg>';
}
// horizontal bars: rows [label, value, tip, valueText], x from 0 to xmax
function hbars(rows, xmax, xstep, xTitle) {
  const row = 30, L = 196, Rm = 64, T = 10, Bm = 46, H = T + rows.length * row + Bm, pw = W - L - Rm;
  const X = v => L + v / xmax * pw;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">';
  for (let v = 0; v <= xmax + 1e-9; v += xstep) s += '<line class="dc-grid" x1="' + num(X(v)) + '" x2="' + num(X(v)) + '" y1="' + T + '" y2="' + (T + rows.length * row) + '"/><text class="dc-t" x="' + num(X(v)) + '" y="' + (T + rows.length * row + 18) + '" text-anchor="middle">' + v + '</text>';
  rows.forEach(([k, v, tip, vt], i) => {
    const y = T + i * row + 6, h = row - 12;
    s += '<text class="dc-t" x="' + (L - 10) + '" y="' + num(y + h / 2 + 4) + '" text-anchor="end">' + esc(k) + '</text>' + bar(L, y, h, X(v) - L, tip, true) +
      '<text class="dc-v" x="' + num(X(v) + 6) + '" y="' + num(y + h / 2 + 4) + '">' + esc(vt) + '</text>';
  });
  s += '<line class="dc-axis" x1="' + L + '" x2="' + L + '" y1="' + T + '" y2="' + (T + rows.length * row) + '"/>';
  if (xTitle) s += '<text class="dc-t" x="' + num(L + pw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(xTitle) + '</text>';
  return s + '</svg>';
}

// ── the charts ───────────────────────────────────────────────────────────────
const CH = {};
{ // the survival of ended monarchies against the curve of e
  const H = 320, L = 52, Rm = 20, T = 18, Bm = 52, pw = W - L - Rm, ph = H - T - Bm, X = t => L + t / 1000 * pw, Y = v => T + ph - v / 100 * ph;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">';
  for (const v of [0, 25, 50, 75, 100]) s += '<line class="dc-grid" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + num(Y(v)) + '" y2="' + num(Y(v)) + '"/><text class="dc-t" x="' + (L - 8) + '" y="' + num(Y(v) + 4) + '" text-anchor="end">' + v + '%</text>';
  for (let t = 0; t <= 1000; t += 200) s += '<text class="dc-t" x="' + num(X(t)) + '" y="' + (T + ph + 20) + '" text-anchor="middle">' + t + '</text>';
  s += '<line class="dc-axis" x1="' + L + '" x2="' + (W - Rm) + '" y1="' + (T + ph) + '" y2="' + (T + ph) + '"/>';
  s += '<text class="dc-t" x="' + num(L + pw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">Years since the state\'s first year</text>';
  s += '<line class="dc-annl" x1="' + num(X(120)) + '" x2="' + num(X(120)) + '" y1="' + T + '" y2="' + (T + ph) + '"/><text class="dc-ann" x="' + num(X(120) + 6) + '" y="' + (T + 12) + '">Ibn Khaldun\'s 120 years</text>';
  const line = (i, cls) => '<path class="' + cls + '" d="' + survival.map(([t, ...v], k) => (k ? 'L' : 'M') + num(X(t)) + ' ' + num(Y(v[i]))).join('') + '"/>';
  s += line(1, 'dc-ref') + line(0, 'dc-s0');
  s += '<line class="dc-guide" x1="0" x2="0" y1="' + T + '" y2="' + (T + ph) + '"/><circle class="dc-dot" r="5" cx="0" cy="0"/>';
  const bw = pw / (survival.length - 1);
  for (const [t, o, c] of survival) s += '<rect class="dc-hit" x="' + num(X(t) - bw / 2) + '" y="' + T + '" width="' + num(bw) + '" height="' + ph + '" data-gx="' + num(X(t)) + '" data-gy="' + num(Y(o)) + '" data-tip="' + esc('After ' + t + ' years: ' + p1(o) + '% still standing; the curve of e gives ' + p1(c) + '%') + '"/>';
  s += '</svg>';
  const key = '<ul class="dc-key"><li><i></i>Ended monarchies of the register still standing</li><li><i class="dc-key-ref"></i>A steady rate of endings: e<sup>−age ÷ ' + Math.round(MONMEAN) + '</sup></li></ul>\n';
  CH.survival = figure('survival', 'How many of the register\'s ' + fmt(MON.length) + ' ended monarchies were still standing at each age, beside the curve a steady rate of endings would give', s, key,
    tbl(['Age in years', 'Still standing', 'The curve of e'], survival.filter(([t]) => [25, 50, 100, 120, 200, 300, 400, 500, 750, 1000].includes(t) || t === 120).map(([t, o, c]) => [String(t), p1(o) + '%', p1(c) + '%'])),
    'The mean life of these monarchies is ' + Math.round(MONMEAN) + ' years. Where the two lines meet, states end at the same rate whatever their age.');
}
CH.hazard = figure('hazard', 'Of the states that reached each age, the share conquered within the next fifty years', vbars(hazard.map(([t, v, n, k]) => [String(t), v, 'Reached ' + t + ' years: ' + fmt(n) + ' states; ' + fmt(k) + ' (' + p1(v) + '%) conquered within fifty more']), 10, 2, 'Age reached, in years'),
  '', tbl(['Age reached', 'States that reached it', 'Conquered within fifty more years', 'Share'], hazard.map(([t, v, n, k]) => [String(t), fmt(n), fmt(k), p1(v) + '%'])),
  'If age made states easier to conquer, the bars would rise from left to right.');
CH.thirds = figure('thirds', 'When in a conqueror\'s life its conquests fell: ' + fmt(FR.length) + ' conquests by states that have since ended', vbars(thirds.map(([k, v, n]) => [k, v, fmt(n) + ' conquests (' + p1(v) + '%) in the ' + k.toLowerCase() + ' of the conqueror\'s life']), 50, 10, 'Part of the conqueror\'s life'),
  '', tbl(['Part of the conqueror\'s life', 'Conquests', 'Share'], thirds.map(([k, v, n]) => [k, fmt(n), p1(v) + '%'])),
  'In ' + p1(YOUNGER) + '% of all ' + fmt(CQ.length) + ' conquests the conqueror was the younger state.');
CH.gaps = figure('gaps', 'Years between the births of a father and his child: ' + fmt(GAPS.length) + ' pairs in the encyclopedia', vbars(gapBins.map(([k, v, n]) => [k, v, fmt(n) + ' pairs (' + p1(v) + '%) with ' + (k === 'Under 20' ? 'under 20 years' : k === '50 or more' ? '50 years or more' : k + ' years') + ' between the births']), 30, 10, 'Years between the births',
  [{ at: 5, label: 'Ibn Khaldun\'s 40' }]),
  '', tbl(['Years between the births', 'Pairs', 'Share'], gapBins.map(([k, v, n]) => [k, fmt(n), p1(v) + '%'])),
  'The mean is ' + p1(mean(GAPS)) + ' years and the median ' + med(GAPS) + '.');
CH.kinds = figure('kinds', 'The median life of the register\'s ended states, by kind (kinds with forty or more)', hbars(kinds.map(([k, m, n]) => [k, m, k + ': ' + fmt(n) + ' ended, median life ' + m + ' years', String(Math.round(m))]), 600, 100, 'Median life in years'),
  '', tbl(['Kind of state', 'Ended states', 'Median life in years'], kinds.map(([k, m, n]) => [k, fmt(n), String(m)])),
  'The register begins a new state at each change of regime, so a republic proclaimed in a revolution and ended a year or two later counts as one: that is why republics stand last.');

{ // how states ended, by the age of the end (essay 18; the rule is essay-numbers-6.js ending()), the two great waves of
  // consolidation left out (the princely states of India; the mergers of 1802-1806 in the Holy Roman Empire)
  const { ending } = require('./essay-numbers-6.js');
  const wave = n => n.t === 'princely-state' || (n.e >= 1802 && n.e <= 1806 && ending(n) === 'merged');
  const EN = P.nodes.filter(n => typeof n.e === 'number' && n.e < 2025 && n.e >= n.s && !wave(n));
  const PER = [['Before 500', -4000, 500], ['500–999', 500, 1000], ['1000–1499', 1000, 1500], ['1500–1799', 1500, 1800], ['1800–1899', 1800, 1900], ['1900 on', 1900, 2025]];
  const SER = [['conquered', 'Conquered', 'dc-s0'], ['merged', 'Merged into another state', 'dc-s2'], ['succeeded', 'Followed by one successor', 'dc-s3']];
  const rows = PER.map(([k, a, b]) => { const S = EN.filter(n => n.e >= a && n.e < b), c = {}; S.forEach(n => { const x = ending(n); c[x] = (c[x] || 0) + 1; });
    return [k, S.length, SER.map(([key]) => 100 * (c[key] || 0) / S.length), 100 * (c['broke apart'] || 0) / S.length, 100 * (c.none || 0) / S.length]; });
  const H = 320, L = 52, Rm = 150, T = 18, Bm = 52, pw = W - L - Rm, ph = H - T - Bm, slot = pw / (PER.length - 1), X = i => L + i * slot, Y = v => T + ph - v / 60 * ph;
  let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">';
  for (const v of [0, 20, 40, 60]) s += '<line class="dc-grid" x1="' + L + '" x2="' + (L + pw) + '" y1="' + num(Y(v)) + '" y2="' + num(Y(v)) + '"/><text class="dc-t" x="' + (L - 8) + '" y="' + num(Y(v) + 4) + '" text-anchor="end">' + v + '%</text>';
  PER.forEach(([k], i) => { s += '<text class="dc-t" x="' + num(X(i)) + '" y="' + (T + ph + 20) + '" text-anchor="middle">' + esc(k) + '</text>'; });
  s += '<line class="dc-axis" x1="' + L + '" x2="' + (L + pw) + '" y1="' + (T + ph) + '" y2="' + (T + ph) + '"/>';
  s += '<text class="dc-t" x="' + num(L + pw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">When the state ended</text>';
  s += '<line class="dc-guide" x1="0" x2="0" y1="' + T + '" y2="' + (T + ph) + '"/>';
  // direct labels at the right end, moved apart where two lines end close together
  const ends = SER.map(([, nm], j) => ({ nm, y: Y(rows[rows.length - 1][2][j]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 18) ends[i].y = ends[i - 1].y + 18;
  SER.forEach(([, nm, cls], j) => {
    s += '<path class="' + cls + '" d="' + rows.map((r, i) => (i ? 'L' : 'M') + num(X(i)) + ' ' + num(Y(r[2][j]))).join('') + '"/>';
    rows.forEach((r, i) => { s += '<circle class="dc-mk ' + cls + 'm" r="4.5" cx="' + num(X(i)) + '" cy="' + num(Y(r[2][j])) + '"/>'; });
    const e = ends.find(x => x.nm === nm); s += '<text class="dc-v" x="' + num(X(PER.length - 1) + 10) + '" y="' + num(e.y + 4) + '">' + esc(nm.split(' ')[0] === 'Followed' ? 'Successor' : nm.split(' ')[0]) + ' ' + p1(rows[rows.length - 1][2][j]) + '%</text>';
  });
  rows.forEach((r, i) => { s += '<rect class="dc-hit" x="' + num(X(i) - slot / 2) + '" y="' + T + '" width="' + num(slot) + '" height="' + ph + '" data-gx="' + num(X(i)) + '" data-gy="' + num(Y(r[2][0])) + '" data-tip="' +
    esc(r[0] + ', ' + fmt(r[1]) + ' states: conquered ' + p1(r[2][0]) + '%, merged ' + p1(r[2][1]) + '%, followed by one successor ' + p1(r[2][2]) + '%, broke apart ' + p1(r[3]) + '%, nothing recorded ' + p1(r[4]) + '%') + '"/>'; });
  s += '<circle class="dc-dot" r="5" cx="0" cy="0"/></svg>';
  const key = '<ul class="dc-key">' + SER.map(([, nm, cls]) => '<li><i class="' + cls + 'k"></i>' + esc(nm) + '</li>').join('') + '</ul>\n';
  CH.endings = figure('endings', 'How the register\'s ended states came to their end, by when they ended (' + fmt(EN.length) + ' states)', s, key,
    tbl(['When the state ended', 'States', 'Conquered', 'Merged', 'One successor', 'Broke apart', 'Nothing recorded'], rows.map(r => [r[0], fmt(r[1]), p1(r[2][0]) + '%', p1(r[2][1]) + '%', p1(r[2][2]) + '%', p1(r[3]) + '%', p1(r[4]) + '%'])),
    'Left out: the ' + fmt(P.nodes.filter(n => typeof n.e === 'number' && n.e < 2025 && n.e >= n.s && wave(n)).length) + ' states of two great waves of consolidation, the princely states of India and the states merged in the Holy Roman Empire in 1802–1806, which would otherwise make mergers look far more common after 1800.');
}

// ── the essays ───────────────────────────────────────────────────────────────
const ESSAYS = { 'scripts/essays/15-the-number-in-the-name.html': ['survival'], 'scripts/essays/16-young-conquerors.html': ['thirds', 'hazard'], 'scripts/essays/17-three-generations.html': ['gaps'], 'scripts/essays/18-how-states-end.html': ['endings'] };
const writes = [];
for (const [f, names] of Object.entries(ESSAYS)) {
  let t = rd(f), t0 = t;
  for (const n of names) {
    const rx = new RegExp('<!-- chart:' + n + ' -->[\\s\\S]*?<!-- /chart -->');
    if (!rx.test(t)) throw new Error(f + ': no <!-- chart:' + n + ' --> … <!-- /chart --> block');
    t = t.replace(rx, () => '<!-- chart:' + n + ' -->\n' + CH[n] + '\n<!-- /chart -->');
  }
  if (t !== t0) writes.push([f, t]);
}

// ── /findings ────────────────────────────────────────────────────────────────
const Pv = rd('privacy'), head0 = Pv.slice(0, Pv.indexOf('</head>')), foot = Pv.slice(Pv.indexOf('</main>'));
const url = 'https://the-epoch-institute.org/findings', title = 'What the Data Shows: Findings from the Register of States', name = 'What the Data Shows';
const desc = 'How long states last, how they end, who conquers whom and how long a generation is: findings from ' + fmt(P.nodes.length) + ' states, with charts and the data behind them.';
if (desc.length > 160) throw new Error('description over 160: ' + desc.length);
const head = head0
  .replace(/<title>[^<]*<\/title>/, () => '<title>' + esc(title) + ' — The Epoch Institute</title>')
  .replace(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + esc(desc) + '">')
  .replace(/<link rel="canonical" href="[^"]*">/, () => '<link rel="canonical" href="' + url + '">')
  .replace(/<meta property="og:title" content="[^"]*">/, () => '<meta property="og:title" content="' + esc(name) + ' — The Epoch Institute">')
  .replace(/<meta property="og:description" content="[^"]*">/, () => '<meta property="og:description" content="' + esc(desc) + '">')
  .replace(/<meta property="og:url" content="[^"]*">/, () => '<meta property="og:url" content="' + url + '">')
  .replace(/<meta name="twitter:title" content="[^"]*">/, () => '<meta name="twitter:title" content="' + esc(name) + ' — The Epoch Institute">')
  .replace(/<meta name="twitter:description" content="[^"]*">/, () => '<meta name="twitter:description" content="' + esc(desc) + '">')
  .replace('href="/css/privacy.css"', 'href="/css/findings.css"')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://the-epoch-institute.org/' }, { '@type': 'ListItem', position: 2, name: 'Research Series', item: 'https://the-epoch-institute.org/research-series' }, { '@type': 'ListItem', position: 3, name }] },
    { '@type': 'CollectionPage', name, url, description: desc, isBasedOn: 'https://the-epoch-institute.org/dataset', publisher: { '@type': 'Organization', name: 'The Epoch Institute', url: 'https://the-epoch-institute.org/' } }] }) + '</script>');
for (const [what, ok] of [['title', head.includes('<title>' + esc(title))], ['canonical', head.includes('canonical" href="' + url + '"')], ['css', head.includes('/css/findings.css')]])
  if (!ok) throw new Error('/privacy\'s head has changed: make-charts.js no longer fits it (' + what + ')');
const tile = (n, t) => '<div class="fd-tile"><p class="fd-n">' + n + '</p><p class="fd-t">' + t + '</p></div>';
const sec = (id, h2, body) => '<section class="fd-sec" id="' + id + '"><h2 class="ref-sec-title">' + h2 + '</h2>' + body + '</section>';
const ESS = s => '<p class="fd-more"><a href="/essays/' + s[0] + '">Read the essay: ' + s[1] + ' →</a></p>';
const main = '<main id="main" class="fd-page ref-page legal-page">\n<div class="ws-wrap ws-guide">\n' +
  '<nav class="ref-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/research-series">Research Series</a></li><li aria-current="page">What the Data Shows</li></ol></nav>\n' +
  '<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">What the Data Shows</h1><p class="ref-lede">The Institute keeps a register of ' + fmt(P.nodes.length) +
  ' states with their years and their ties to one another, power curves for its empires and states, and family relations for the people of its encyclopedia. Set side by side, they answer questions that no single history can. These are the findings so far, each drawn from the data and told at length in an essay.</p></header>\n' +
  '<div class="fd-tiles">' + tile(p1(100 * MON.filter(x => x > MONMEAN).length / MON.length) + '%', 'of ended monarchies outlived their mean life of ' + Math.round(MONMEAN) + ' years; a steady rate of endings gives 36.8%') +
  tile(p1(YOUNGER) + '%', 'of ' + fmt(CQ.length) + ' recorded conquests were made by the younger state') + tile(med(GAPS) + ' years', 'between the births of a father and his child, the median of ' + fmt(GAPS.length) + ' pairs') +
  tile(Math.round(RISE) + ' years', 'for the median empire to go from its first year to its peak; ' + HALF + ' more for its strength to halve') + '</div>\n' +
  sec('steady', 'States end at a steady rate', '<p>A state that has lasted three centuries is in no more danger of ending than one founded last year. Across the register\'s ended monarchies the share still standing falls along the curve of the number e, the curve of anything that ends at a constant rate, to within a percentage point at every age. Ibn Khaldun\'s 120 years for a dynasty is close to the common case; his idea that dynasties age is not what the record shows.</p>' + CH.survival + ESS(['the-number-in-the-name', 'The Number in the Name'])) +
  sec('conquest', 'Conquerors are young; the old are not easier prey', '<p>States conquer early in their lives: most of a conqueror\'s recorded conquests fall in the first third of its life, and in most conquests the conqueror is the younger state. But a state that has reached an old age is conquered no more often in the next fifty years than a young one.</p>' + CH.thirds + CH.hazard + ESS(['young-conquerors', 'Young Conquerors'])) +
  sec('generation', 'A generation is about thirty-one years', '<p>Ibn Khaldun counted a dynasty in three generations of forty years. Among the fathers and children of the encyclopedia, most of them rulers and their kin, the gap between births is about thirty-one years, and it has hardly changed in three thousand years. Ruling houses commonly outlast three generations by far; the rise of an empire to its peak is where his 120 years fits best.</p>' + CH.gaps + ESS(['three-generations', 'Three Generations'])) +
  sec('ending', 'How states end: less often by conquest', '<p>Before 500 about half of the states whose end the register records were conquered; since 1900 about a fifth. More and more states end by turning into another: a revolution, a new constitution or independence, with a successor recorded in the same years. How a state ended is also tied to what it was: chiefdoms, emirates and khanates were mostly conquered, counties, prince-bishoprics and free cities mostly merged into larger states.</p>' + CH.endings + ESS(['how-states-end', 'How States End'])) +
  sec('kinds', 'How long kinds of state last', '<p>Not every kind of state lasts alike. Small, rooted polities that a larger order protected, the prince-bishoprics and free cities of the Holy Roman Empire and the city-states, outlast kingdoms and empires; colonies and protectorates, made and unmade by others, last least.</p>' + CH.kinds) +
  sec('data', 'The data behind the findings', '<p>Every figure here is computed from the Institute\'s own data, which anyone may download and check: the <a href="/dataset">register of states and their connections, and the power curves</a>, under CC BY 4.0. The register is a record of states as the sources name them, and its years are often conventions; where a finding depends on that, its essay says so. A pattern across thousands of states describes the crowd and never the fate of one: each state\'s own history is on its page.</p>' +
  '<p>The findings are discussed in the <a href="/research-series">Research Series</a>, where three essays put the claims of <a href="/life/ibn-khaldun">Ibn Khaldun</a> to this data.</p>') +
  '\n</div>';
const page = head + '</head>\n<body data-nav="series">\n' + main + '\n' + foot;
let old = ''; try { old = rd('findings'); } catch (e) {}
if (old !== page) writes.push(['findings', page]);
// the figures, for the record
console.log('monarchies ' + MON.length + ', mean ' + r1(MONMEAN) + '; conquests ' + CQ.length + ', younger ' + p1(YOUNGER) + '%; hazard ' + hazard.map(h => h[0] + ':' + p1(h[1])).join(' ') +
  '; thirds ' + thirds.map(t => p1(t[1])).join('/') + '; gaps ' + GAPS.length + ' mean ' + p1(mean(GAPS)) + ' median ' + med(GAPS) + '; rise ' + RISE + ', half ' + HALF + '; kinds ' + kinds.length);
if (CHECK) { if (writes.length) { console.error('out of date: ' + writes.map(w => w[0]).join(', ')); process.exit(1); } console.log('up to date'); }
else for (const [f, t] of writes) { fs.writeFileSync(path.join(R, f), t); console.log('written: ' + f); }
