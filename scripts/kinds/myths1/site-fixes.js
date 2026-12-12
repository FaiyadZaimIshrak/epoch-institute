// Corrections to the Institute's own pages found by the check of loosely researched history (Myths and Conspiracies,
// Dec 2026): each [file, page, old, new, myth source slug, why]. The old text must occur exactly once in its file; a fix
// already applied (new text present, old absent) is skipped, so the script can be run again. Writes the record
// scripts/kinds/myths1/corrections.tsv, which make-method.js lists on /corrections.
//   node scripts/kinds/myths1/site-fixes.js
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..', '..');
const F = [
  ['empire-profiles.js', '/empire/hammadid-emirate', 'who later brought the Arabic numerals to Europe', 'who later brought the Hindu–Arabic numerals to Europe',
    'arabic-numerals', 'The numerals were devised by Indian mathematicians; Arab scholars took them up and passed them on.'],
  ['empire-profiles.js', '/ideology/capitalism', 'and their Indo-Arabic numerals, which eased bookkeeping,', 'and the Hindu–Arabic numerals they had taken up from India, which eased bookkeeping,',
    'arabic-numerals', 'The numerals were not the Arabs\' own invention.'],
  ['scripts/entry-more/c.json', '/encyclopedia/capitalism', 'and their use of Indo-Arabic numerals facilitated bookkeeping', 'and their use of the Hindu–Arabic numerals, taken up from India, facilitated bookkeeping',
    'arabic-numerals', 'The numerals were not the Arabs\' own invention.'],
  ['empire-profiles.js', '/life/george-washington', 'The biography that Mason Locke Weems wrote in 1809', 'The biography that Mason Locke Weems first published in 1800',
    'cherry-tree', 'Weems\'s biography first appeared in 1800; 1809 is the date of a later edition.'],
  ['scripts/entry-more/b.json', '/encyclopedia/bantu-peoples', 'The Monomotapa kings built the Great Zimbabwe complex, ancestral to the Shona.', 'Great Zimbabwe was built by ancestors of the Shona; the Mutapa kingdom rose after its decline.',
    'great-zimbabwe-builders', 'Great Zimbabwe was built from the 11th century; the Mutapa state came after it.'],
  ['scripts/entry-more/i.json', '/encyclopedia/impi', 'designed the short stabbing spear, the iklwa,', 'is credited with introducing the short stabbing spear, the iklwa, though he probably did not invent it,',
    'shaka-and-the-iklwa', 'The spear was known before Shaka; he is credited with making it the Zulu army\'s weapon.'],
  ['scripts/entry-more/a.json', '/encyclopedia/absolute-monarchy', 'and Louis XIV is said to have proclaimed L\'état, c\'est moi.', 'and the saying L\'état, c\'est moi, often attributed to Louis XIV, is apocryphal.',
    'letat-cest-moi', 'The words are first found in an essay of 1818; no record of the king saying them exists.'],
  ['scripts/entry-more/m.json', '/encyclopedia/mali-empire', 'where his gifts and spending of gold caused significant inflation in Egypt.', 'where his gifts and spending of gold were said by Arab writers to have lowered its value in Egypt, though historians now doubt that the effect was large or lasting.',
    'mansa-musa-wealth', 'The lasting inflation rests on one chain of Arabic reports; recent study finds prices within their usual range.'],
  ['scripts/entry-more/h.json', '/encyclopedia/house-of-wisdom', 'Accounts say books were thrown into the Tigris until it ran black with ink.', 'A 16th-century account says books were thrown into the Tigris until it ran black with ink, though large libraries in Baghdad were open again within two years.',
    'tigris-ran-black', 'The black river is a much later description; Baghdad\'s libraries were not destroyed as a whole.'],
  ['scripts/entry-more/t.json', '/encyclopedia/tlacaelel', 'In 1484 Tlacaelel dedicated the seventh reconstruction of the Templo Mayor', 'In 1487 Tlacaelel dedicated the seventh reconstruction of the Templo Mayor',
    'aztec-sacrifice-numbers', 'The Templo Mayor was rededicated in 1487.'],
  ['empire-profiles.js', '/empire/second-polish-republic', 'by the 18th Lancers near Krojanty on 1 September, which wiped out a German infantry formation.', 'by the 18th Pomeranian Uhlans near Krojanty on 1 September, which dispersed a German infantry formation.',
    'polish-cavalry-charge', 'The charge dispersed the German infantry; it did not destroy it.'],
];
const log = [], files = {};
for (const [f, page, a, b, src, why] of F) {
  const t = files[f] !== undefined ? files[f] : (files[f] = fs.readFileSync(path.join(R, f), 'utf8'));
  // the store's JSON escapes an apostrophe nowhere and a quotation mark as \": compare in the file's own form
  const A = f.endsWith('.json') ? JSON.stringify(a).slice(1, -1) : a, B = f.endsWith('.json') ? JSON.stringify(b).slice(1, -1) : b;
  const n = t.split(A).length - 1;
  if (n === 0 && t.includes(B)) { log.push([page, a, b, src, why]); continue; }
  if (n !== 1) throw new Error(f + ': found ' + n + ' times: ' + a);
  files[f] = t.replace(A, () => B); log.push([page, a, b, src, why]);
}
for (const [f, t] of Object.entries(files)) fs.writeFileSync(path.join(R, f), t);
fs.writeFileSync(path.join(__dirname, 'corrections.tsv'), '# page, old, new, myth (scripts/kinds/src), why (written by site-fixes.js)\n' + log.map(r => r.join('\t')).join('\n') + '\n');
console.log(log.length + ' corrections');
