// The torchlit wall: turns scripts/wall.tsv into /wall-data.js, the shapes wall.js draws in the margins of a page.
//
//   node scripts/tools/make-wall.js [--check] [--names] [--sheet=<file.html>]
//
// Writing is baked into outlines here, so no reader needs a font for cuneiform or hieroglyphs: the words of a
// "scribe:" line come from the samples of Write in Ancient Scripts (data/scribe, converted by scribe.js itself), the
// letters of a "cps:" line from their code points (--names prints every Unicode name, to be read), and the outlines
// from the Noto fonts (SIL Open Font Licence) in EPOCH_WALL/fonts, read with fontkit (EPOCH_WALL/node_modules; by
// default %LOCALAPPDATA%\epoch-tools\wall). Drawings are scripts/tools/wall-draw.js. The tool stops on a line whose
// page does not exist. It stamps WALL_DATA_SRC in wall.js and WALL_SRC in shared-nav.js.
//   --check  fails when wall-data.js is not what the list and the fonts give (needs the fonts)
//   --stamps fails when a ?v= address is not that of the file as it stands (needs no fonts: check-site.ps1 runs it)
//   --sheet  writes a contact sheet: every item as baked, and beside it the same words set by the browser
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const HOME = process.env.EPOCH_WALL || path.join(process.env.LOCALAPPDATA || '', 'epoch-tools', 'wall');
const args = process.argv.slice(2), CHECK = args.includes('--check'), NAMES = args.includes('--names');
const SHEET = (args.find(a => a.startsWith('--sheet=')) || '').slice(8);
// the addresses the pages load the two files by: the first ten digits of each file's SHA-1 (line ends as committed)
function vOf(src) { return crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, src), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 10); }
const STAMPS = [['wall.js', /WALL_DATA_SRC = '[^']*'/, 'WALL_DATA_SRC', 'wall-data.js'], ['shared-nav.js', /WALL_SRC = '[^']*'/, 'WALL_SRC', 'wall.js']];
function stampOf(s) { return s[2] + " = '/" + s[3] + '?v=' + vOf(s[3]) + "'"; }
if (args.includes('--stamps')) {
  const bad = STAMPS.filter(s => !fs.readFileSync(path.join(ROOT, s[0]), 'utf8').includes(stampOf(s))).map(s => s[2] + ' in ' + s[0] + ' is not the address of ' + s[3] + ' as it stands');
  if (bad.length) { console.log(bad.join('; ') + ': run node scripts/tools/make-wall.js'); process.exit(1); }
  console.log('wall: the addresses are current'); process.exit(0);
}
const fontkit = require(path.join(HOME, 'node_modules', 'fontkit'));
const { Pen, draw } = require('./wall-draw.js');
const Scribe = require(path.join(ROOT, 'scribe.js'));
const U = 4;                                    // path units to a pixel at natural size

const FONTS = {
  oldpersian: 'NotoSansOldPersian-Regular', cuneiform: 'NotoSansCuneiform-Regular', hieroglyphs: 'NotoSansEgyptianHieroglyphs-Regular',
  linearb: 'NotoSansLinearB-Regular', runic: 'NotoSansRunic-Regular', brahmi: 'NotoSansBrahmi-Regular', oldturkic: 'NotoSansOldTurkic-Regular',
  phoenician: 'NotoSansPhoenician-Regular', imperialaramaic: 'NotoSansImperialAramaic-Regular', syriac: 'NotoSansSyriac',
  greek: 'NotoSerif', arabic: 'NotoNaskhArabic', perso: 'NotoNaskhArabic', square: 'NotoSerifHebrew', han: 'NotoSerifTC', tc: 'NotoSerifTC',
  devanagari: 'NotoSerifDevanagari', ugaritic: 'NotoSansUgaritic-Regular', cherokee: 'NotoSansCherokee', kr: 'NotoSerifKR',
  ethiopic: 'NotoSansEthiopic', glagolitic: 'NotoSansGlagolitic-Regular', gothic: 'NotoSansGothic-Regular', phaistos: 'NotoSansSymbols2-Regular',
  lineara: 'NotoSansLinearA-Regular', tamil: 'NotoSerifTamil', armenian: 'NotoSerifArmenian', georgian: 'NotoSerifGeorgian',
  mongolian: 'NotoSansMongolian-Regular', coptic: 'NotoSansCoptic-Regular', cinzel: 'Cinzel', maya: 'NotoSansMayanNumerals-Regular', serif: 'NotoSerif'
};
const WGHT = { NotoSerifTC: 500, NotoSerifKR: 500, Cinzel: 500, NotoSerif: 500 };
const cache = {}, PLAIN = {};
function font(key) {
  const name = FONTS[key]; if (!name) throw new Error('no font for "' + key + '"');
  if (!cache[name]) {
    let f = fontkit.openSync(path.join(HOME, 'fonts', name + '.ttf'));
    if (f.variationAxes && Object.keys(f.variationAxes).length) { const v = {}; for (const a in f.variationAxes) v[a] = a === 'wght' ? (WGHT[name] || 400) : f.variationAxes[a].default; f = f.getVariation(v); }
    cache[name] = f;
  }
  return cache[name];
}
function die(m) { console.error('make-wall: ' + m); process.exit(1); }

// ── laying words out ──────────────────────────────────────────────────────────────────────────────────────────────
// a run of glyphs as absolute commands in pixels (y down, baseline at 0), with its advance
function run(f, str, em) {
  let r; const s = em / f.unitsPerEm, out = []; let x = 0;
  try { r = f.layout(str); }
  catch (e) {            // fontkit cannot read a table of this font: the signs one by one, which is right only for scripts that do not join
    if (!PLAIN[f.postscriptName]) { PLAIN[f.postscriptName] = 1; console.warn('  (' + f.postscriptName + ': set sign by sign, fontkit could not shape it: ' + e.message + ')'); }
    const gs = f.glyphsForString(str); r = { glyphs: gs, positions: gs.map(g => ({ xAdvance: g.advanceWidth, xOffset: 0, yOffset: 0 })) };
  }
  r.glyphs.forEach((g, i) => {
    const p = r.positions[i], ox = x + p.xOffset, oy = p.yOffset;
    g.path.commands.forEach(c => {
      const a = c.args, k = c.command;
      if (k === 'moveTo') out.push(['M', (ox + a[0]) * s, -(oy + a[1]) * s]);
      else if (k === 'lineTo') out.push(['L', (ox + a[0]) * s, -(oy + a[1]) * s]);
      else if (k === 'quadraticCurveTo') out.push(['Q', (ox + a[0]) * s, -(oy + a[1]) * s, (ox + a[2]) * s, -(oy + a[3]) * s]);
      else if (k === 'bezierCurveTo') out.push(['C', (ox + a[0]) * s, -(oy + a[1]) * s, (ox + a[2]) * s, -(oy + a[3]) * s, (ox + a[4]) * s, -(oy + a[5]) * s]);
      else if (k === 'closePath') out.push(['Z']);
    });
    x += p.xAdvance;
  });
  if (!out.length) die('nothing drawn for "' + str + '": the font lacks it');
  r.glyphs.forEach(g => { if (g.id === 0) die('a sign of "' + str + '" is not in ' + f.postscriptName); });
  return { c: out, adv: x * s };
}
function box(cmds) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  cmds.forEach(k => { for (let i = 1; i < k.length; i += 2) { if (k[i] < x0) x0 = k[i]; if (k[i] > x1) x1 = k[i]; if (k[i + 1] < y0) y0 = k[i + 1]; if (k[i + 1] > y1) y1 = k[i + 1]; } });
  return [x0, y0, x1, y1];
}
function shift(cmds, dx, dy) { return cmds.map(k => { const o = [k[0]]; for (let i = 1; i < k.length; i += 2) { o.push(k[i] + dx, k[i + 1] + dy); } return o; }); }
function scaleBy(cmds, s) { return cmds.map(k => { const o = [k[0]]; for (let i = 1; i < k.length; i++) o.push(k[i] * s); return o; }); }
const DIV = /[ \u16EB\u205A]|\uD800\uDFD0|\uD802\uDD1F/;          // a space, the runic and Old Turkic dividers, the Old Persian and Phoenician ones
function words(str) { const out = []; let cur = ''; for (const ch of str) { if (DIV.test(ch)) { if (cur) out.push([cur, ch]); cur = ''; } else cur += ch; } if (cur) out.push([cur, '']); return out; }
// words into n balanced lines; each line keeps the dividers between its own words
function lines(f, str, em, n) {
  const ws = words(str); if (n <= 1 || ws.length <= 1) return [ws.map((w, i) => w[0] + (i < ws.length - 1 ? w[1] : '')).join('')];
  const wd = ws.map(w => run(f, w[0], em).adv), total = wd.reduce((a, b) => a + b, 0), out = []; let cur = [], acc = 0, k = 1;
  ws.forEach((w, i) => {
    cur.push(i); acc += wd[i];
    const left = ws.length - 1 - i, need = n - k;
    if (k < n && (acc >= total * k / n - wd[i] * 0.35 || left <= need) && left >= need && left > 0) { out.push(cur); cur = []; k++; }
  });
  if (cur.length) out.push(cur);
  return out.map(ix => ix.map((i, j) => ws[i][0] + (j < ix.length - 1 ? ws[i][1] : '')).join(''));
}
function stack(rows, gap) {       // rows of commands, centred on one another
  let out = [], y = 0; const bs = rows.map(box), W = Math.max.apply(null, bs.map(b => b[2] - b[0]));
  rows.forEach((r, i) => { const b = bs[i]; out = out.concat(shift(r, (W - (b[2] - b[0])) / 2 - b[0], y - b[1])); y += b[3] - b[1] + gap; });
  return out;
}
// hieroglyphs in groups: two low signs stand one over the other, as the carvers set them
function hiero(f, str, em) {
  const gl = []; for (const ch of str) { if (ch === ' ') { gl.push(null); continue; } const r = run(f, ch, em), b = box(r.c); gl.push({ c: shift(r.c, -b[0], -b[3]), w: b[2] - b[0], h: b[3] - b[1] }); }
  let out = [], x = 0; const H = em * 0.96, sp = em * 0.12;
  for (let i = 0; i < gl.length; i++) {
    const g = gl[i]; if (!g) { x += em * 0.42; continue; }
    const n = gl[i + 1];
    if (n && g.h <= em * 0.5 && n.h <= em * 0.5 && g.h + n.h + em * 0.07 <= H) {
      const w = Math.max(g.w, n.w), tot = g.h + n.h + em * 0.07, top = -(H + tot) / 2;
      out = out.concat(shift(g.c, x + (w - g.w) / 2, top + g.h), shift(n.c, x + (w - n.w) / 2, top + tot)); x += w + sp; i++;
    } else { out = out.concat(shift(g.c, x, -(H - g.h) / 2)); x += g.w + sp; }
  }
  return out;
}
function textItem(f, str, o, isHiero) {
  const em = +o.em || 36; let fill, stroke = null, sw = 0;
  if (o.vert) {
    const chars = Array.from(str), cols = +o.cols || 1, per = Math.ceil(chars.length / cols); fill = [];
    chars.forEach((ch, i) => { const r = run(f, ch, em), col = Math.floor(i / per), row = i % per; fill = fill.concat(shift(r.c, (cols - 1 - col) * em * 1.3 + (em - r.adv) / 2, row * em * 1.1 + em * 0.88)); });
  } else if (isHiero) {
    const cart = o.cart, inner = cart ? Array.from(str).filter(ch => !/\uD80C[\uDF79-\uDF7B]/.test(ch)).join('') : str;
    fill = hiero(f, inner, em);
    if (cart) {
      const b = box(fill), pad = em * 0.2, x0 = b[0] - pad * 1.5, x1 = b[2] + pad * 1.5, y0 = b[1] - pad, y1 = b[3] + pad, r = (y1 - y0) / 2 * 0.86, p = new Pen();
      p.M(x0 + r, y0).L(x1 - r, y0).arc(x1 - r, y0 + r, r, -Math.PI / 2, 0, true).L(x1, y1 - r).arc(x1 - r, y1 - r, r, 0, Math.PI / 2, true).L(x0 + r, y1).arc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, true).L(x0, y0 + r).arc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, true).Z();
      p.line(x1 + em * 0.14, y0 - 1, x1 + em * 0.14, y1 + 1);
      stroke = p.c; sw = Math.max(1.5, em * 0.05);
    }
  } else {
    const rows = lines(f, str, em, +o.rows || 1).map(s => run(f, s, em).c);
    fill = rows.length > 1 ? stack(rows, em * (o.gap ? +o.gap : 0.3)) : rows[0];
  }
  if (o.turn) { fill = fill.map(k => { const q = [k[0]]; for (let i = 1; i < k.length; i += 2) q.push(-k[i + 1], k[i]); return q; }); }
  return { fill: fill, stroke: stroke, sw: sw };
}

// ── a drawing cut by hand ─────────────────────────────────────────────────────────────────────────────────────────
// The pen's lines are ruled; a carver's are not. Each run of a line between two corners becomes one groove: bent a
// little, a little off its mark, widest in its middle and pointed at its ends, running on a touch past the corner.
// A ring (a closed line without corners) keeps an even, slightly wavering width. Seeded by the drawing's name.
function rngOf(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
function hashOf(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function flatten(cmds) {          // subpaths of points; a curve is sampled finely enough that no step turns far
  const subs = []; let cur = null, px = 0, py = 0;
  const bez = (p0, p1, p2, p3) => {
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) + Math.hypot(p3[0] - p2[0], p3[1] - p2[1]), n = Math.max(7, Math.ceil(len / 3));
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; cur.p.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); }
  };
  cmds.forEach(k => {
    if (k[0] === 'M') { cur = { p: [[k[1], k[2]]], closed: false }; subs.push(cur); px = k[1]; py = k[2]; }
    else if (k[0] === 'L') { cur.p.push([k[1], k[2]]); px = k[1]; py = k[2]; }
    else if (k[0] === 'Q') { bez([px, py], [px + 2 / 3 * (k[1] - px), py + 2 / 3 * (k[2] - py)], [k[3] + 2 / 3 * (k[1] - k[3]), k[4] + 2 / 3 * (k[2] - k[4])], [k[3], k[4]]); px = k[3]; py = k[4]; }
    else if (k[0] === 'C') { bez([px, py], [k[1], k[2]], [k[3], k[4]], [k[5], k[6]]); px = k[5]; py = k[6]; }
    else if (k[0] === 'Z' && cur) { const a = cur.p[0], b = cur.p[cur.p.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.05) cur.p.push([a[0], a[1]]); cur.closed = true; px = a[0]; py = a[1]; }
  });
  return subs.map(s => { const o = [s.p[0]]; for (let i = 1; i < s.p.length; i++) { const q = o[o.length - 1]; if (Math.hypot(s.p[i][0] - q[0], s.p[i][1] - q[1]) > 0.04) o.push(s.p[i]); } return { p: o, closed: s.closed }; }).filter(s => s.p.length > 1);
}
function turnAt(p, i, j, k) { const a = Math.atan2(p[j][1] - p[i][1], p[j][0] - p[i][0]), b = Math.atan2(p[k][1] - p[j][1], p[k][0] - p[j][0]); let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function runs(sub) {              // cut at the corners
  const p = sub.p, n = p.length, CORNER = 0.62, cuts = [];
  for (let i = 1; i < n - 1; i++) if (Math.abs(turnAt(p, i - 1, i, i + 1)) > CORNER) cuts.push(i);
  let ring = false;
  if (sub.closed) { if (Math.abs(turnAt(p, n - 2, 0, 1)) > CORNER) cuts.unshift(0); else if (!cuts.length) ring = true; }
  if (ring) return [{ p: p, ring: true }];
  if (sub.closed && cuts[0] !== 0) {          // start the walk at a corner, so that no groove is cut in two at the seam
    const c = cuts[0], q = p.slice(c, n - 1).concat(p.slice(0, c + 1)); return runs({ p: q, closed: false });
  }
  const out = []; let a = 0;
  cuts.forEach(c => { if (c > a) out.push({ p: p.slice(a, c + 1) }); a = c; });
  if (a < n - 1) out.push({ p: p.slice(a) });
  return out;
}
function lengthOf(p) { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }
function along(p, L, m) {         // m + 1 points at even steps, each with the way the line runs there
  const out = []; let seg = 1, acc = 0, sl = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
  for (let i = 0; i <= m; i++) {
    const d = L * i / m;
    while (seg < p.length - 1 && acc + sl < d - 1e-9) { acc += sl; seg++; sl = Math.hypot(p[seg][0] - p[seg - 1][0], p[seg][1] - p[seg - 1][1]); }
    const t = sl ? Math.min(1, Math.max(0, (d - acc) / sl)) : 0, a = p[seg - 1], b = p[seg];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / (sl || 1), (b[1] - a[1]) / (sl || 1)]);
  }
  // the way it runs, taken over the neighbours, so that a sampled curve has no facets
  return out.map((q, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(m, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return l > 1e-6 ? [q[0], q[1], dx / l, dy / l] : q; });
}
function carve(cmds, sw, seed, soft) {
  const rnd = rngOf(seed), out = [], TAU = Math.PI * 2;
  const smooth = (tip0, ctrl, tip1) => {       // from one point to another through the middles of the points between
    for (let i = 0; i < ctrl.length; i++) { const c = ctrl[i], e = i === ctrl.length - 1 ? tip1 : [(c[0] + ctrl[i + 1][0]) / 2, (c[1] + ctrl[i + 1][1]) / 2]; out.push(['Q', c[0], c[1], e[0], e[1]]); }
  };
  flatten(cmds).forEach(sub => runs(sub).forEach(r => {
    let p = r.p; const L = lengthOf(p); if (L < 0.6) return;
    let bend = 0; for (let i = 1; i < p.length - 1; i++) bend += Math.abs(turnAt(p, i - 1, i, i + 1));
    const straight = bend < 0.12, wob = soft * Math.min(1.05, 0.22 + L * 0.008), f1 = TAU / (70 + rnd() * 80), f2 = TAU / (26 + rnd() * 26), h1 = rnd() * TAU, h2 = rnd() * TAU, f3 = TAU / (30 + rnd() * 50), h3 = rnd() * TAU;
    if (r.ring) {
      const m = Math.max(8, Math.round(L / 8.5)), q = along(p, L, m).slice(0, m), oa = [], ib = [], grow = 1 + (rnd() - 0.5) * 0.012 * soft;
      let cx = 0, cy = 0; q.forEach(v => { cx += v[0] / m; cy += v[1] / m; });
      q.forEach((v, i) => {
        const s = L * i / m, k = Math.round(L * f1 / TAU) || 1, w = wob * 0.8 * Math.sin(TAU * k * i / m + h1) + wob * 0.35 * Math.sin(TAU * Math.max(2, Math.round(L * f2 / TAU)) * i / m + h2);
        const hw = sw / 2 * (1 + 0.2 * soft * Math.sin(TAU * Math.max(1, Math.round(L * f3 / TAU)) * i / m + h3)), nx = -v[3], ny = v[2];
        const x = cx + (v[0] - cx) * grow + nx * w, y = cy + (v[1] - cy) * grow + ny * w;
        oa.push([x + nx * hw, y + ny * hw]); ib.push([x - nx * hw, y - ny * hw]);
      });
      [oa, ib.reverse()].forEach(c => { const n = c.length, mid = i => [(c[i % n][0] + c[(i + 1) % n][0]) / 2, (c[i % n][1] + c[(i + 1) % n][1]) / 2], s0 = mid(n - 1); out.push(['M', s0[0], s0[1]]); for (let i = 0; i < n; i++) { const e = mid(i); out.push(['Q', c[i][0], c[i][1], e[0], e[1]]); } out.push(['Z']); });
      return;
    }
    // a groove: a touch past each end, a little off its mark
    const over0 = L > 9 ? (rnd() * 1.5 - 0.2) * soft : 0, over1 = L > 9 ? (rnd() * 1.5 - 0.2) * soft : 0;
    const k = straight ? (L < 34 ? 1 : Math.min(6, Math.round(L / 30) + 1)) : Math.max(2, Math.round(L / 8));
    const q = along(p, L, k + 1), ang = straight && L > 6 ? (rnd() - 0.5) * 0.02 * soft * Math.min(1, 40 / L) : 0, mx = (q[0][0] + q[k + 1][0]) / 2, my = (q[0][1] + q[k + 1][1]) / 2, ca = Math.cos(ang), sa = Math.sin(ang);
    const jx = (rnd() - 0.5) * 0.5 * soft, jy = (rnd() - 0.5) * 0.5 * soft;
    const at = i => {
      const v = q[i], s = L * i / (k + 1), t = i / (k + 1), w = (i === 0 || i === k + 1 ? 0.3 : 1) * (wob * 0.75 * Math.sin(s * f1 + h1) + wob * 0.4 * Math.sin(s * f2 + h2));
      let x = v[0] - v[3] * w, y = v[1] + v[2] * w; const rx = x - mx, ry = y - my; x = mx + rx * ca - ry * sa + jx; y = my + rx * sa + ry * ca + jy;
      return [x, y, v[2], v[3], t, s];
    };
    const pts = []; for (let i = 0; i <= k + 1; i++) pts.push(at(i));
    const a = pts[0], b = pts[k + 1], tip0 = [a[0] - a[2] * over0, a[1] - a[3] * over0], tip1 = [b[0] + b[2] * over1, b[1] + b[3] * over1];
    const left = [], right = [], lean = (rnd() - 0.5) * 0.3 * soft;
    for (let i = 1; i <= k; i++) {
      const v = pts[i], prof = k === 1 ? 2.25 : (0.7 + 0.62 * Math.pow(Math.sin(Math.PI * v[4]), 0.5)) * (1 + 0.16 * soft * Math.sin(v[5] * f3 + h3)) * (i === 1 || i === k ? 1.12 : 1);
      const hw = sw / 2 * prof, nx = -v[3], ny = v[2];
      left.push([v[0] + nx * hw * (1 + lean), v[1] + ny * hw * (1 + lean)]); right.push([v[0] - nx * hw * (1 - lean), v[1] - ny * hw * (1 - lean)]);
    }
    out.push(['M', tip0[0], tip0[1]]); smooth(tip0, left, tip1); smooth(tip1, right.reverse(), tip0); out.push(['Z']);
  }));
  return out;
}

// ── packing a shape ───────────────────────────────────────────────────────────────────────────────────────────────
function pack(cmds) {          // absolute pixels → relative path data in whole units
  let d = '', px = 0, py = 0, sx = 0, sy = 0, last = '';
  const R = v => Math.round(v * U);
  function num(a) { let s = ''; a.forEach((v, i) => { s += (i && v >= 0 ? ' ' : '') + v; }); return s; }
  cmds.forEach(k => {
    const c = k[0];
    if (c === 'Z') { d += 'z'; px = sx; py = sy; last = 'z'; return; }
    const pts = []; for (let i = 1; i < k.length; i += 2) pts.push(R(k[i]), R(k[i + 1]));
    const ex = pts[pts.length - 2], ey = pts[pts.length - 1], rel = pts.map((v, i) => v - (i % 2 ? py : px));
    if (c === 'L' && rel[0] === 0 && rel[1] === 0) return;
    const lc = c.toLowerCase(), body = num(rel);
    d += (lc === last && lc !== 'm' ? (body.charAt(0) === '-' ? '' : ' ') : lc) + body;
    last = lc; px = ex; py = ey; if (c === 'M') { sx = ex; sy = ey; }
  });
  return d;
}
function finish(fill, stroke, sw, target, padBy) {
  const all = (fill || []).concat(stroke || []), b = box(all), pad = Math.max(2, sw, padBy || 0);
  let s = target ? (target - 2 * pad) / (b[2] - b[0]) : 1;
  const mv = c => c ? scaleBy(shift(c, -b[0], -b[1]), s).map(k => { const o = [k[0]]; for (let i = 1; i < k.length; i++) o.push(k[i] + pad); return o; }) : null;
  return { w: Math.round(((b[2] - b[0]) * s + 2 * pad) * 10) / 10, h: Math.round(((b[3] - b[1]) * s + 2 * pad) * 10) / 10, f: fill && fill.length ? pack(mv(fill)) : '', s: stroke && stroke.length ? pack(mv(stroke)) : '', sw: Math.round(sw * s * U * 10) / 10 };
}

// ── the list ──────────────────────────────────────────────────────────────────────────────────────────────────────
const UCD = {};
if (NAMES) { const u = path.join(process.env.EPOCH_UCD || path.join(process.env.LOCALAPPDATA || '', 'epoch-tools', 'ucd'), 'UnicodeData.txt'); fs.readFileSync(u, 'utf8').split('\n').forEach(l => { const p = l.split(';'); if (p[1]) UCD[parseInt(p[0], 16)] = p[1]; }); }
const langs = {};
function scribeSample(lang, id, n, o) {
  if (!langs[lang]) langs[lang] = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'scribe', lang + '.json'), 'utf8'));
  const sc = langs[lang].scripts.find(s => s.id === id); if (!sc) die('no script ' + id + ' in ' + lang);
  const sm = sc.samples[n]; if (!sm) die('no sample ' + n + ' of ' + lang + ':' + id);
  return { str: Scribe.written(Scribe.convert(sc, sm[0], o.caps ? { caps: true } : {})), font: sc.font === 'system' ? id : sc.font, cap: sm[1], sc: sc };
}
const KINDS = [], items = [], sheet = [], seen = {};
fs.readFileSync(path.join(ROOT, 'scripts', 'wall.tsv'), 'utf8').split(/\r?\n/).forEach((line, ln) => {
  if (!line.trim() || line.charAt(0) === '#') return;
  const p = line.split('\t'); if (p.length !== 7) die('line ' + (ln + 1) + ': seven fields, tab between');
  const id = p[0], kind = p[1], src = p[2], o = {}, label = p[4].trim(), detail = p[5].trim(), link = p[6].trim();
  if (seen[id]) die('line ' + (ln + 1) + ': ' + id + ' twice'); seen[id] = 1;
  p[3].split(',').forEach(x => { if (!x) return; const q = x.split('='); o[q[0]] = q.length > 1 ? q[1] : 1; });
  if (!label) die(id + ': no label'); if (/[\u2014\u2013]/.test(label + detail)) die(id + ': a dash in the caption');
  const file = path.join(ROOT, link.split('#')[0].replace(/^\//, '')); if (link.charAt(0) !== '/' || !fs.existsSync(file) || fs.statSync(file).isDirectory()) die(id + ': no page ' + link);
  let it, str = '', fkey = '';
  const m = src.split(':');
  if (m[0] === 'draw') {
    const fn = draw[m[1]]; if (!fn) die(id + ': no drawing ' + m[1]); const dr = fn(), sw = dr.sw || 1.6;
    if (o.ruled) it = finish(dr.f ? dr.f.c : null, dr.s ? dr.s.c : null, sw, +o.w || 0);       // as the pen ruled it (for comparing)
    else it = finish((dr.f ? dr.f.c : []).concat(dr.s ? carve(dr.s.c, sw * (dr.cut || 1.18), hashOf(id), dr.soft === undefined ? 1 : dr.soft) : []), null, 0, +o.w || 0, sw);
  }
  else {
    if (m[0] === 'scribe') { const s = scribeSample(m[1], m[2], +m[3], o); str = s.str; fkey = s.font; }
    else if (m[0] === 'cps') { fkey = m[1]; str = m[2].split(' ').map(h => String.fromCodePoint(parseInt(h, 16))).join(''); if (NAMES) console.log(id + ': ' + m[2].split(' ').map(h => UCD[parseInt(h, 16)] || (h === '20' ? '·' : '?? ' + h)).join(' | ')); }
    else if (m[0] === 'text') { fkey = m[1]; str = m.slice(2).join(':'); }
    else die(id + ': source ' + src);
    const t = textItem(font(fkey), str, o, fkey === 'hieroglyphs'); it = finish(t.fill, t.stroke, t.sw, 0);
  }
  if (KINDS.indexOf(kind) < 0) KINDS.push(kind);
  items.push([id, KINDS.indexOf(kind), it.w, it.h, it.f, it.s, it.sw, label, detail, link]);
  sheet.push({ id: id, it: it, str: str, fkey: fkey, o: o, label: label, detail: detail });
});

const body = '// The torchlit wall: shapes for wall.js. Written by scripts/tools/make-wall.js from scripts/wall.tsv; do not edit.\n' +
  '// Outlines of writing are from the Noto fonts (SIL Open Font Licence).\n' +
  'var WALL_DATA = ' + JSON.stringify({ u: U, k: KINDS, i: items }) + ';\n';
const out = path.join(ROOT, 'wall-data.js');
if (SHEET) {
  let h = '<!doctype html><meta charset="utf-8"><style>body{background:#0b0c10;color:#e8e0d0;font:13px/1.4 Segoe UI,sans-serif;margin:16px}' +
    '.g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.c{border:1px solid #333;padding:8px;overflow:hidden}.c svg{display:block;max-width:100%}' +
    '.b{color:#9fb;margin-top:6px;overflow-wrap:anywhere;line-height:1.25}small{color:#aaa;display:block}</style>';
  const used = {}; sheet.forEach(s => { if (s.fkey) used[s.fkey] = 1; });
  h += '<style>' + Object.keys(used).map(k => '@font-face{font-family:"w-' + k + '";src:url("file:///' + path.join(HOME, 'fonts', FONTS[k] + '.ttf').replace(/\\/g, '/') + '")}').join('') + '</style><div class="g">';
  sheet.forEach(s => {
    const it = s.it;
    h += '<div class="c"><b>' + s.id + '</b> ' + it.w + ' × ' + it.h + '<svg width="' + it.w + '" height="' + it.h + '" viewBox="0 0 ' + it.w * U + ' ' + it.h * U + '">' +
      (it.f ? '<path d="' + it.f + '" fill="#e8c97a"/>' : '') + (it.s ? '<path d="' + it.s + '" fill="none" stroke="#e8c97a" stroke-width="' + it.sw + '" stroke-linecap="round" stroke-linejoin="round"/>' : '') + '</svg>' +
      (s.str ? '<div class="b" style="font:' + (WGHT[FONTS[s.fkey]] || 400) + ' ' + Math.min(+s.o.em || 36, 22) + 'px \'w-' + s.fkey + '\'">' + s.str.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>' : '') +
      '<small><b>' + s.label + '</b> ' + s.detail + '</small></div>';
  });
  fs.writeFileSync(SHEET, h + '</div>');
  console.log('sheet: ' + SHEET);
}
const had = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
if (CHECK) { if (had !== body) die('wall-data.js is out of date: run node scripts/tools/make-wall.js'); console.log('wall-data.js is up to date (' + items.length + ' items)'); process.exit(0); }
if (had !== body) fs.writeFileSync(out, body);
const zlib = require('zlib');
console.log(items.length + ' items, ' + KINDS.join(' ') + '; wall-data.js ' + Math.round(body.length / 1024) + ' KB, ' + Math.round(zlib.gzipSync(body).length / 1024) + ' KB compressed');
STAMPS.forEach(s => { const f = path.join(ROOT, s[0]), t = fs.readFileSync(f, 'utf8'), n = t.replace(s[1], stampOf(s)); if (n !== t) fs.writeFileSync(f, n); });
