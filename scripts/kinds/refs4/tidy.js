// the editor's tidying of the references written from refs4/picks.tsv: names turned, publishers' slips, a chapter dropped
const fs = require('fs'), path = require('path'), f = path.join(__dirname, '..', '..', '..', 'empire-profiles.js'); let t = fs.readFileSync(f, 'utf8');
const E = t.includes('\r\n') ? '\r\n' : '\n';
const rep = (a, b) => { if (t.split(a).length !== 2) throw new Error('not once: ' + a); t = t.replace(a, () => b); };
rep('"Worden, Nigel, Cape Town', '"Nigel Worden, Cape Town');
rep('"Mino, Yutaka, The Great Eastern Temple', '"Yutaka Mino, The Great Eastern Temple');
rep('([New York] Humanities Press, 1967)', '(Humanities Press, 1967)');
rep('(Hayklut Society, 1900)', '(Hakluyt Society, 1900)');
rep("(McGuill-Queen's University Press, 1976)", "(McGill-Queen's University Press, 1976)");
rep("(Martin's Press, 2003)", "(St. Martin's Press, 2003)");
rep('Modern Cracow (Northern Illinois University Press, 2010)",' + E + '    "Sebastian Sobecki, Cracow, Europe: A Literary History, 1348–1418, ed. David Wallace (Oxford University Press, 2016)"', 'Modern Cracow (Northern Illinois University Press, 2010)"');
fs.writeFileSync(f, t);
