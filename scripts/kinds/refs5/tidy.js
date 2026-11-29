// the editor's tidying of the references written from refs5/picks.tsv, and Murasaki Shikibu's two, which her article
// lists as plain lines the tool does not read ("Bowring, Richard John (ed). ... in ''The Diary of Lady Murasaki''. (1996). London: Penguin.")
const fs = require('fs'), path = require('path'), f = path.join(__dirname, '..', '..', '..', 'empire-profiles.js'); let t = fs.readFileSync(f, 'utf8');
const E = t.includes('\r\n') ? '\r\n' : '\n';
const rep = (a, b) => { if (t.split(a).length !== 2) throw new Error('not once: ' + a); t = t.replace(a, () => b); };
rep('"P. O\'Meara, The Decembrist Pavel Pestel', '"Patrick O\'Meara, The Decembrist Pavel Pestel');
rep('"Robert, S. Ellwood, Tenrikyo', '"Robert S. Ellwood, Tenrikyo');
rep('"Gardiner, Robert (ed.), Nelson Against Napoleon', '"Robert Gardiner (ed.), Nelson Against Napoleon');
rep('"Sir Isaac Newton, The Mathematical', '"Isaac Newton, The Mathematical');
rep('"John Buckler, Central Greece And The Politics Of Power In The Fourth Century BC', '"John Buckler and Hans Beck, Central Greece and the Politics of Power in the Fourth Century BC');   // the two articles name one author each
rep('The wars of Alexander the Great, 336-323 B.C (Taylor', 'The Wars of Alexander the Great, 336–323 B.C. (Taylor');
const at = t.indexOf(E + '  "Murasaki Shikibu": {'), a = t.indexOf('references: [', at), b = t.indexOf(']', a);
if (at < 0 || t.slice(a + 13, b).trim()) throw new Error('Murasaki Shikibu: not found or has references');
t = t.slice(0, a + 13) + E + ['Richard Bowring (ed.), The Diary of Lady Murasaki (Penguin, 1996)', 'Haruo Shirane, The Bridge of Dreams: A Poetics of "The Tale of Genji" (Stanford University Press, 1987)'].map(x => '    ' + JSON.stringify(x)).join(',' + E) + E + '    ' + t.slice(b);
new Function(t.replace(/^\s*const /gm, 'var '));
fs.writeFileSync(f, t);
