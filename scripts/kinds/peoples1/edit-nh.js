// The editor's changes to the Native Hawaiians draft: the settlement date is disputed in the article (c. 1000-1200 CE in the
// lede; a 3rd-century Marquesan arrival and Tahitians around 1300 in its origins section), so it is stated as a fact nowhere;
// the section text keeps both accounts as theories.   node edit-nh.js
const fs = require('fs'), f = __dirname + '/out/native-hawaiians.json'; const d = JSON.parse(fs.readFileSync(f, 'utf8'));
const P = [
  [', whose ancestors settled the islands by canoe around 1000–1200 CE, formed', ', whose ancestors settled the islands by canoe, formed'],
  ['Polynesian voyagers settled the Hawaiian Islands around 1000–1200 CE, and the settlers', 'Polynesian voyagers settled the Hawaiian Islands, and the settlers'],
  ['Settlement around 1000–1200 CE (a 3rd-century arrival from the Marquesas is another theory); ', 'Settlement by Polynesian voyagers (its date is disputed); '],
  ['the Hawaiian Islands, settled by voyagers around 1000–1200 CE', 'the Hawaiian Islands, settled by Polynesian voyagers'],
];
let t = JSON.stringify(d);
for (const [a, b] of P) { const ja = JSON.stringify(a).slice(1, -1), jb = JSON.stringify(b).slice(1, -1); if (!t.includes(ja)) throw new Error('not found: ' + a); t = t.split(ja).join(jb); }
const e = JSON.parse(t);
e.ev = e.ev.filter((x) => !/^c\. 1000/.test(x[0]));
e.start = 1000; e.circa = true; e.span = 'settlement date disputed; a living people';
fs.writeFileSync(f, JSON.stringify(e, null, 2) + '\n');
console.log(e.ev.length + ' events; ' + (JSON.stringify(e).match(/1000–1200/g) || []).length + ' mentions of 1000–1200 left (in the section text)');
