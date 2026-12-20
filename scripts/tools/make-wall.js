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
const U = 5;                                    // path units to a pixel at natural size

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
function finish(fill, stroke, sw, target) {
  const all = (fill || []).concat(stroke || []), b = box(all), pad = Math.max(2, sw);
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
  if (m[0] === 'draw') { const fn = draw[m[1]]; if (!fn) die(id + ': no drawing ' + m[1]); const dr = fn(); it = finish(dr.f ? dr.f.c : null, dr.s ? dr.s.c : null, dr.sw || 1.6, +o.w || 0); }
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
