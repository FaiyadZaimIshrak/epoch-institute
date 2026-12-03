// Encyclopedia entries for the profiles of the thin-regions wave (3 Dec 2026) that had none, as make-kind-entries.js does
// for the idea kinds: written ONLY from each profile's checked summary (its first sentences, at most ~420 characters),
// dated by the profile's span, added as text at the end of scripts/added-entries.json "entries" (kindEntry "thin1"; a
// re-run adds only those not there yet), applied by apply-added-entries.ps1.   node scripts/kinds/thin1/make-entries.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..', '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const SD = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return {EMPIRES, profileSpanText}')();
const P = new Function(rd('empire-profiles.js').replace(/^\s*const /m, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return EMPIRE_PROFILES')();
const ED = rd('encyclopedia-data.js');
// profile name: [slug, type, subtype, link patterns [[text, mode]]] (mode 0 exact, 2 either-case first letter)
const ROWS = {
  'Rustamid imamate': ['rustamid-imamate', 'polity', 'imamate', [['Rustamid imamate', 2], ['Rustamid dynasty', 2], ['Rustamids', 0]]],
  'Hammadid emirate': ['hammadid-emirate', 'polity', 'emirate', [['Hammadid emirate', 2], ['Hammadid dynasty', 2], ['Hammadids', 0]]],
  'Wattasid Sultanate': ['wattasid-sultanate', 'polity', 'sultanate', [['Wattasid Sultanate', 2], ['Wattasid dynasty', 2], ['Wattasids', 0]]],
  'Ottoman Egypt': ['ottoman-egypt', 'polity', 'province', [['Ottoman Egypt', 0], ['Egypt Eyalet', 0]]],
  'Yaxchilan': ['yaxchilan', 'polity', 'city-state', [['Yaxchilan', 0], ['Yaxchilán', 0]]],
  'Sicán': ['sican', 'polity', 'state', [['Sicán culture', 2], ['Sican culture', 2], ['Lambayeque culture', 2]]],
  'Te Rauparaha': ['te-rauparaha', 'person', 'chief', [['Te Rauparaha', 0]]],
  'Hongi Hika': ['hongi-hika', 'person', 'chief', [['Hongi Hika', 0]]],
};
function lede(t) {
  const ends = [...t.matchAll(/[.!?](?=\s+[A-Z“"(])/g)].map(m => m.index + 1).filter(i => !/(\b[A-Z]|\bc|\bSt)\.$/.test(t.slice(Math.max(0, i - 4), i)));
  let cut = ends.find(i => i > 160) || t.length; for (const i of ends) if (i <= 420) cut = Math.max(cut, i); else break;
  return t.slice(0, cut).trim();
}
const out = [];
for (const [name, [slug, type, subtype, links]] of Object.entries(ROWS)) {
  const e = SD.EMPIRES.find(x => x.name === name); if (!e) throw new Error('no profile ' + name);
  const p = P[name]; if (!p || !p.summary) throw new Error('no summary ' + name);
  if (new RegExp('slug:\\s*"' + slug + '"').test(ED) && !JSON.parse(rd('scripts/added-entries.json')).entries.some(x => x.slug === slug)) throw new Error('the encyclopedia has an entry ' + slug);
  const span = e.points ? (a => a[0] < 0 ? -a[0] + ' BCE' : String(a[0]))([e.points[0][0]]) + '–' + e.points[e.points.length - 1][0] : SD.profileSpanText(e);
  out.push({ slug, name, type, subtype, dates: span, desc: lede(String(p.summary).replace(/<[^>]+>/g, '')), links, kindEntry: 'thin1' });
}
const AE = path.join(R, 'scripts', 'added-entries.json'); let txt = fs.readFileSync(AE, 'utf8'); const A = JSON.parse(txt), nl = txt.includes('\r\n') ? '\r\n' : '\n';
const add = out.filter(o => !A.entries.some(x => x.slug === o.slug));
if (add.length) { const i = txt.indexOf(nl + ' ],' + nl + ' "patterns": ['); if (i < 0) throw new Error('end of entries not found');
  txt = txt.slice(0, i) + add.map(o => ',' + nl + JSON.stringify(o, null, 1).split('\n').map(l => '  ' + l).join(nl)).join('') + txt.slice(i);
  if (JSON.parse(txt).entries.length !== A.entries.length + add.length) throw new Error('count'); fs.writeFileSync(AE, txt); }
console.log(add.length + ' entries added to scripts/added-entries.json (' + (out.length - add.length) + ' were there)');
for (const o of add) console.log(' ', o.slug.padEnd(22), o.dates.padEnd(14), o.desc.slice(0, 110));
