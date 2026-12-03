// Adds the search lines of the 160 state profiles whose teaser had been cut with "…" (3 Dec 2026) to
// scripts/profile-meta.js, after the 94 empires of meta1.   node scripts/kinds/meta2/write-meta.js scripts/kinds/meta2
// (run in the repository, after meta1/write-meta.js; the writers' files out-1..7.json, the editor's changes in EDIT)
const fs = require('fs'), path = require('path'), W = process.argv[2], F = 'scripts/profile-meta.js';
let all = [];
for (let b = 1; b <= 7; b++) all = all.concat(JSON.parse(fs.readFileSync(path.join(W, 'out-' + b + '.json'), 'utf8')));
const EDIT = {
  'Hellenic Republic': { description: 'The Hellenic Republic restored democracy in Greece after the junta fell in 1974 and joined the European Communities in 1981.' },
  'Hunnic Empire': { description: 'The Hunnic Empire was a steppe confederation that drove the Goths into the Roman Empire and invaded Gaul and Italy.' },
  'Vandal Kingdom': { description: 'The Vandal Kingdom, founded by Gaiseric in Roman Africa, took Carthage in 439, sacked Rome in 455 and fell in 534.' },
  'United Provinces of the Río de la Plata': { description: 'Born of the May Revolution of 1810, the United Provinces of the Río de la Plata declared independence in 1816.' },
  'Kingdom of Iberia': { alt: '' },
};
for (const x of all) Object.assign(x, EDIT[x.name] || {});
const t0 = fs.readFileSync(F, 'utf8'), M = new Function(t0 + ';return PROFILE_META')();
for (const x of all) { if (M[x.name] && !M[x.name].state) throw new Error('already an empire line: ' + x.name); M[x.name] = { d: x.description }; if (x.alt) M[x.name].alt = x.alt; }
fs.writeFileSync(F, '// profile-meta.js - search descriptions (and, for a few, the other name readers search for) of the 94 empire profiles\n' +
  '// (scripts/kinds/meta1) and of the 160 state profiles whose teaser ran over the length a search engine shows\n' +
  '// (scripts/kinds/meta2), written from each profile\'s own words (3 Dec 2026). Read by generator.html; not deployed.\nvar PROFILE_META = ' +
  JSON.stringify(M, null, 1).replace(/\n /g, '\n  ') + ';\n');
console.log(Object.keys(M).length + ' profiles in all; ' + all.length + ' state lines; alt: ' + all.filter(x => x.alt).map(x => x.name + ' = ' + x.alt).join('; '));
for (const x of all) if (x.description.length > 115) console.log('long', x.name, x.description.length);
