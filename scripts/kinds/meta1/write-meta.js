// Gathers out-1..4.json (with the editor's changes) into scripts/profile-meta.js.   node scripts/kinds/meta1/write-meta.js scripts/kinds/meta1   (run in the repository)
const fs = require('fs'), W = process.argv[2]; let all = [];
for (let b = 1; b <= 4; b++) all = all.concat(JSON.parse(fs.readFileSync(W + '/out-' + b + '.json', 'utf8')));
const EDIT = { 'Babylonian Empire': { description: 'Under Hammurabi, a small Amorite city-state, Babylon, became master of Mesopotamia and issued a Code of 282 laws.' },
  'Benin Empire': { description: 'The Benin Empire was an Edo kingdom in southern Nigeria whose royal guilds made the Benin Bronzes.' },
  'Ghana Empire': { alt: '' },
  'Roman Empire': { description: 'Augustus made Rome a monarchy in 27 BCE. Its Western half ended when Odoacer deposed Romulus Augustulus in 476.' } };
for (const x of all) Object.assign(x, EDIT[x.name] || {});
const o = {}; for (const x of all) { o[x.name] = { d: x.description }; if (x.alt) o[x.name].alt = x.alt; }
fs.writeFileSync('scripts/profile-meta.js', '// profile-meta.js - search descriptions (and, for a few, the other name readers search for) of the 94 empire profiles,\n' +
  '// written from each profile\'s own words (3 Dec 2026). Read by generator.html; not deployed.\nvar PROFILE_META = ' + JSON.stringify(o, null, 1).replace(/\n /g, '\n  ') + ';\n');
console.log(Object.keys(o).length + ' profiles; alt: ' + all.filter(x => x.alt).map(x => x.name + ' = ' + x.alt).join('; '));
for (const x of all) if (x.description.length > 115) console.log('long', x.name, x.description.length);
