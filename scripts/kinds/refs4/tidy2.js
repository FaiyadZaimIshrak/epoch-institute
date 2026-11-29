// the editor's tidying of the references written from refs4/picks2.tsv
const fs = require('fs'), path = require('path'), f = path.join(__dirname, '..', '..', '..', 'empire-profiles.js'); let t = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (t.split(a).length !== 2) throw new Error('not once: ' + a); t = t.replace(a, () => b); };
rep('"Fatton, Robert., Black consciousness', '"Robert Fatton, Black consciousness');
rep('(Philadelphia, PA: University of Pennsylvania Museum of Archaeology and Anthropology, 2006)', '(University of Pennsylvania Museum of Archaeology and Anthropology, 2006)');
rep("\"Henry Gravrand, La civilisation sereer, (''Pangool'', 1990)\"", '"Henry Gravrand, La civilisation sereer: Pangool (1990)"');
fs.writeFileSync(f, t);
