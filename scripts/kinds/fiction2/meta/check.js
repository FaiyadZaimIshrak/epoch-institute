// node check.js <batch.json> <out.json>: flags each description that breaks the brief (JOB-DESC.md).
const fs = require('fs');
const [bf, of] = process.argv.slice(2);
const batch = JSON.parse(fs.readFileSync(bf, 'utf8')), out = JSON.parse(fs.readFileSync(of, 'utf8'));
const STOCK = /\b(legendary|iconic|remarkable|renowned|storied|fascinating|pivotal|testament|tapestry|vibrant|rich history|explore|discover|learn|this page|profile|unparalleled|unrivalled|unmatched|magnificent|splendid|glorious)\b/i;
const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
let bad = 0;
if (out.length !== batch.length) { console.log('COUNT: ' + out.length + ' objects for ' + batch.length + ' empires'); bad++; }
batch.forEach((b, i) => {
  const o = out[i] || {}, d = String(o.description || ''), f = [];
  if (o.name !== b.name) f.push('name "' + o.name + '" is not "' + b.name + '"');
  if (d.length < 95 || d.length > 112) f.push('length ' + d.length);
  if (!/\.$/.test(d)) f.push('no full stop at the end');
  if (/—| – |;/.test(d)) f.push('dash or semicolon');
  if (/\b(BC|AD)\b/.test(d)) f.push('BC/AD');
  if (/[?!]/.test(d)) f.push('question or exclamation');
  const m = d.match(STOCK); if (m) f.push('stock word: ' + m[0]);
  if (/\b(civiliz|center|defense|organiz|recogniz|realiz|honor|color|favor|labor)/i.test(d)) f.push('American spelling');
  const src = fold([b.name, b.years, b.region, b.teaser, b.takeaways.join(' '), b.didYouKnow, (b.events || []).join(' '), JSON.stringify(b.facts), b.summary].join(' '));
  for (const n of d.match(/\d[\d,]*/g) || []) if (!src.includes(n.replace(/,$/, ''))) f.push('number not in the pack: ' + n);
  const words = d.split(/\s+/); words.forEach((w, k) => { const c = w.replace(/^[^\p{L}]+|[^\p{L}'’-]+$/gu, '').replace(/['’]s$/, '');
    if (!c || !/^\p{Lu}/u.test(c) || k === 0 || /[.:]$/.test(words[k - 1])) return; if (/^(BCE|CE|It|Its)$/.test(c)) return;
    if (!src.includes(fold(c))) f.push('name not in the pack: ' + c); });
  if (o.alt) { if (!src.includes(fold(o.alt))) f.push('alt not in the pack: ' + o.alt); if (/^the /i.test(o.alt)) f.push('alt starts with "the"'); }
  if (f.length) { bad++; console.log(b.name + ' (' + d.length + '): ' + f.join('; ')); }
});
console.log(bad ? bad + ' to fix' : 'clean: ' + out.length);
