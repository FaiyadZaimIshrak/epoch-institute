// The picture of each profile's "Did you know?" box (4 Dec 2026, the presentation round): the first encyclopedia entry the
// fact links (read from the built profile page) whose picture is not already on the page (a section picture, the
// profile's own entry, which is the emblem of lives, works, cities and battles) and is no map, flag, arms or logo by its
// Commons file name; failing that the profile's home picture (home-data.js HOME_PICS) under the same rules, never one
// hidden from the featured rotation. scripts/dyk-pics-manual.tsv (profile TAB entry slug, or "-" for none) is the
// editor's and wins; scripts/dyk-pics-refuse.tsv (profile TAB entry slug) lists pictures refused by eye for a profile. Writes scripts/dyk-pics.js (DYK_PICS {profile: {slug, name, img, artist, licence, source}}), read by
// generator.html: regenerate the profiles after a run.
//   node scripts/tools/make-dyk-pics.js [--sheet=<file.html>]   (the sheet: every pick, for reading by eye)
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), rd = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const ev = (file, name) => new Function(rd(file).replace(/^\s*const /gm, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return ' + name)();
const SD = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return {EMPIRES, profileUrl}')();
const ENC = ev('encyclopedia-data.js', 'ENCYCLOPEDIA'), BY = new Map(ENC.map((e) => [e.slug, e]));
const SEC = ev('empire-section-images.js', 'SECTION_IMAGES'), HOME = ev('home-data.js', 'HOME_PICS');
const SELF = new Map(rd('scripts/kinds/self.tsv').split(/\r?\n/).filter(Boolean).map((l) => l.split('\t')));
const MANUAL = new Map((fs.existsSync(path.join(R, 'scripts/dyk-pics-manual.tsv')) ? rd('scripts/dyk-pics-manual.tsv') : '')
  .split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split('\t')));
const REFUSE = new Set((fs.existsSync(path.join(R, 'scripts/dyk-pics-refuse.tsv')) ? rd('scripts/dyk-pics-refuse.tsv') : '')
  .split(/\r?\n/).filter((l) => l && !l.startsWith('#')));
// never shown as a picture: figures and events whose pictures may depict Muhammad or Ali (as the section pictures' rule)
const NEVER = new Set(['muhammad', 'ali-ibn-abi-talib', 'husayn-ibn-ali', 'hasan-ibn-ali', 'fatima', 'battle-of-uhud', 'battle-of-badr', 'companions-of-the-prophet']);
const BADFILE = /map|flag|coat[_ %-]?of[_ %-]?arms|arms_of|locator|location|orthographic|satellite|logo|emblem_of|seal_of|\.svg|_svg|diagram|chart|plan_of/i;
// only kinds whose pictures show the thing of the past itself: people who have died (a present-day photograph of the living
// is no picture of history), works, sites, events and deities; never a city, region, river, people or term (present-day
// views, maps and generic objects)
const FIT = /^(person\/|work\/|place\/site|event\/|idea\/deity)/;
const dead = (d) => /\d\s*(BCE|CE)?\s*[–-]\s*(c\.\s*)?\d|\bd\.\s*(c\.\s*)?\d|\bdied\b|\bfl\.|\br\./.test(d || '');
const fit = (e) => FIT.test(e.type + '/' + (e.subtype || '')) && (e.type !== 'person' || dead(e.dates)) &&
  (e.type !== 'event' || /\.jpe?g$/i.test((e.credit && e.credit.source) || ''));   // an event's PNG or SVG is mostly a map
const fileOf = (e) => decodeURIComponent(((e.credit && e.credit.source) || '').replace(/^.*\/File:/, ''));
const out = {}, why = {}; let nLink = 0, nHome = 0, nNone = 0, nMan = 0;
for (const p of SD.EMPIRES) {
  const name = p.name, url = SD.profileUrl(p), file = path.join(R, url.replace(/^\//, ''));
  if (!fs.existsSync(file)) { nNone++; continue; }
  const html = fs.readFileSync(file, 'utf8'), m = html.match(/<aside class="empire-dyk">([\s\S]*?)<\/aside>/);
  const used = new Set(Object.values(SEC[name] || {}).map((x) => x && x.slug).filter(Boolean));
  const own = SELF.get(name); if (own) used.add(own);
  const ok = (slug) => { const e = BY.get(slug); return e && e.img && !used.has(slug) && !REFUSE.has(name + '\t' + slug) && !NEVER.has(slug) && !BADFILE.test(fileOf(e)) && fit(e) ? e : null; };
  let pick = null, src = '';
  if (MANUAL.has(name)) { const s = MANUAL.get(name); nMan++; if (s === '-') continue; pick = BY.get(s); src = 'manual'; if (!pick || !pick.img) throw new Error('manual: no picture for ' + s); }
  if (!pick && m) {
    for (const [, slug] of (m[1].replace(/<figure[\s\S]*?<\/figure>/, '').matchAll(/href="\/encyclopedia\/([^"#?]+)"/g))) { const e = ok(slug); if (e) { pick = e; src = 'fact'; break; } }
  }
  if (!pick) { const h = HOME[name]; if (h && h.img && !h.hide && h.slug) { const e = ok(h.slug); if (e) { pick = e; src = 'home'; } } }
  if (!pick) { nNone++; continue; }
  if (src === 'fact') nLink++; else if (src === 'home') nHome++;
  const c = pick.credit || {};
  out[name] = { slug: pick.slug, name: pick.name, img: pick.img, artist: c.artist || '', licence: c.licence || '', source: c.source || '' };
  why[name] = src;
}
fs.writeFileSync(path.join(R, 'scripts', 'dyk-pics.js'), '// dyk-pics.js - the picture of each profile\'s "Did you know?" box, written by scripts/tools/make-dyk-pics.js from the\n' +
  '// entries the fact names (else the profile\'s home picture), never one already on the page. Read by generator.html; not deployed.\nvar DYK_PICS = ' +
  JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"') + ';\n');
console.log(Object.keys(out).length + ' pictures: ' + nLink + ' from the fact, ' + nHome + ' home pictures, ' + nMan + ' set by hand; ' + nNone + ' profiles without');
const sheet = (process.argv.find((a) => a.startsWith('--sheet=')) || '').slice(8);
if (sheet) {
  const css = '<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:6px;font:11px Arial;background:#181818;color:#eee;display:flex;flex-wrap:wrap;gap:3px}.c{width:150px;height:150px;position:relative}.c img{width:150px;height:112px;object-fit:cover;object-position:center 25%;display:block}.c b{position:absolute;left:0;top:0;background:#000c;padding:0 3px}.c i{display:block;font-style:normal;font-size:10px;line-height:11px;height:36px;overflow:hidden}</style>';
  const R2 = R.replace(/\\/g, '/'); let k = 0;
  fs.writeFileSync(sheet, css + Object.entries(out).map(([n, x]) => '<div class="c"><img src="file:///' + R2 + x.img + '"><b>' + (++k) + '</b><i>' + n.replace(/</g, '&lt;') + ': ' + x.name.replace(/</g, '&lt;') + ' (' + why[n] + ')</i></div>').join(''));
  fs.writeFileSync(sheet.replace(/\.html$/, '.tsv'), Object.entries(out).map(([n, x], i) => (i + 1) + '\t' + n + '\t' + x.slug + '\t' + why[n]).join('\n') + '\n');
}
