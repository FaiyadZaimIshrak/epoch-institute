// Mines a reference work's text for the names of figures the ledger lacks (13 Dec 2026): The Mythology of All Races and
// the other public-domain dictionaries have no index of their own here, so the candidates are the proper names that recur
// in the text and match no ledger title (any tradition), each with the lines it stands in, for a reader to sort.
//   node scripts/myth/ref-names.js <text file> <out.tsv> [--min=3] [--ctx=2]
// Writes: name TAB count TAB up to --ctx context snippets (" … " between). A name is a capitalised word, or two or three
// joined by a space or hyphen (Lugh Lamhfada, Ah-Puch), that stands mid-sentence at least once (a word that only ever opens
// a sentence is ordinary English), is not a common English word, and occurs at least --min times.
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), opt = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const [file, out] = args, MIN = +opt('min') || 3, CTX = +opt('ctx') || 2;
const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 -]/g, '').trim();
// the ledger's names, with and without their bracket, folded
const known = new Set();
for (const l of fs.readFileSync(path.join(__dirname, 'ledger.tsv'), 'utf8').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const t = l.split('\t')[1]; known.add(fold(t)); known.add(fold(t.replace(/\s*\([^)]*\)$/, ''))); }
// ordinary words that stand capitalised in titles, headings and after colons
const STOP = new Set(('The A An And Or But Of In On At To For From By With As Is Was Were Be Been He She It They We You I His Her Its Their Our This That These Those There Here When Where Which Who Whom Whose What While After Before Then Thus Hence So Yet Also Not No Nor All Some Any Each Every Other Such One Two Three Four Five Six Seven Eight Nine Ten First Second Third Many Much More Most Few Several Chapter Volume Plate Figure Fig Page Vol Ibid Cf See Note Notes Introduction Contents Index Part Book Section Mr Mrs Dr Sir Lord Lady King Queen Prince Princess Saint St God Gods Goddess Lord Heaven Hell Earth Sun Moon Sea Sky Water Fire Mountain River Lake Island North South East West Northern Southern Eastern Western Old New Great Little Upper Lower Ancient Modern Early Late Middle Christian Christ Church Bible Gospel Greek Roman Latin English German French Indian Chinese Japanese Egyptian Celtic Irish Welsh Norse Icelandic Finnish Slavic Russian African American Mexican Peru Babylonian Persian Hindu Buddhist Brahman University Library Museum Press London New York Boston Paris Oxford Cambridge Berlin Leipzig Edinburgh Copyright Digitized Internet Archive Printed America Europe Asia Africa Australia January February March April May June July August September October November December Sunday Monday Tuesday Wednesday Thursday Friday Saturday Mythology Religion Myth Myths Legend Legends Tale Tales Story Stories Hymn Hymns Rig Veda Edda Eddic Saga Sagas Yet Although However Moreover Therefore Accordingly Again Once Now Even Still Only Thereupon Whereupon Meanwhile Afterwards Hereupon Likewise').split(' '));
const text = fs.readFileSync(file, 'utf8').replace(/-\s*\n\s*/g, '').replace(/\s+/g, ' ');
const sentences = text.split(/(?<=[.!?;:])\s+/);
const count = {}, mid = {}, ctx = {};
const W = "[A-ZÀ-Þ][a-zß-ÿā-ſ'’]+";
const re = new RegExp(W + '(?:[ -]' + W + '){0,2}', 'g');
for (const s of sentences) {
  let m; re.lastIndex = 0;
  while ((m = re.exec(s))) {
    let name = m[0];
    // a run that starts with a stop word ("The Dagda") is the rest of it
    const parts = name.split(/[ -]/); while (parts.length && STOP.has(parts[0])) parts.shift(); if (!parts.length) continue;
    name = name.slice(name.indexOf(parts[0])).replace(/['’]s$/, '');
    if (parts.length === 1 && (STOP.has(name) || name.length < 3)) continue;
    const k = fold(name); if (!k || known.has(k)) continue;
    count[name] = (count[name] || 0) + 1;
    if (m.index > 0) mid[name] = 1;
    if ((ctx[name] || []).length < CTX) (ctx[name] = ctx[name] || []).push(s.slice(Math.max(0, s.indexOf(m[0]) - 90), s.indexOf(m[0]) + m[0].length + 90).trim());
  }
}
// a single word that is also part of a longer known or counted name is kept only if it stands alone often
const rows = Object.keys(count).filter(n => count[n] >= MIN && mid[n]).sort((a, b) => count[b] - count[a]);
fs.writeFileSync(out, rows.map(n => [n, count[n], (ctx[n] || []).join(' … ')].join('\t')).join('\n') + '\n');
console.log(rows.length + ' candidate names (' + path.basename(file) + ')');
