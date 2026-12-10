// check-why.js <work folder> [--batch=batch-N.tsv] [--all]: checks the writers' reasons (WHY-GUIDE.md) against their
// packs: every key, 14-38 words, no words about the source or the score, no hype, no dashes as punctuation, BCE/CE,
// British spelling, and every proper name and number found in the pack. Prints "clean" when nothing is wrong.
'use strict';
const fs = require('fs'), path = require('path');
const work = process.argv[2]; if (!work) { console.error('usage: check-why.js <work> [--batch=f] [--all]'); process.exit(1); }
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=').slice(1).join('=');
const KEYS = ['militaryPower', 'territorialReach', 'economicStrength', 'tradeNetworks', 'administrativeSophistication',
  'culturalIntellectualOutput', 'institutionalLongevity', 'historicalInfluence'];
const BAN = /\b(scores?d?|rated|rating|this profile|the profile|the text|the article|the pack|mighty|glorious|unparalleled|remarkable|vast|legendary|iconic|unprecedented|pivotal|testament|tapestry|undeniabl[ey]|truly)\b/i;
const OK_CAPS = new Set(['BCE', 'CE', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']);
const fileOf = f => path.isAbsolute(f) ? f : path.join(work, f);
let rows;
if (arg('batch')) rows = fs.readFileSync(fileOf(arg('batch')), 'utf8').trim().split('\n');
else rows = fs.readFileSync(path.join(work, 'list.tsv'), 'utf8').trim().split('\n');
const fold = s => s.normalize('NFC').replace(/[’‘]/g, "'");
const nums = s => s.replace(/(\d),(?=\d{3})/g, '$1');
const bad = [];
for (const r of rows) {
  const [n, name] = r.split('\t');
  const pk = JSON.parse(fs.readFileSync(path.join(work, 'pack', n + '.json'), 'utf8'));
  const of = path.join(work, 'out', n + '.json');
  if (!fs.existsSync(of)) { if (!process.argv.includes('--all')) bad.push(n + ' ' + name + ': no file'); continue; }
  let o; try { o = JSON.parse(fs.readFileSync(of, 'utf8')); } catch (e) { bad.push(n + ': not JSON: ' + e.message); continue; }
  if (o.name !== name) bad.push(n + ': name "' + o.name + '" is not "' + name + '"');
  const src = fold(pk.text + ' ' + pk.name + ' ' + pk.region + ' ' + pk.years), srcN = nums(src);
  for (const k of KEYS) {
    const s = o.why && o.why[k];
    if (typeof s !== 'string' || !s.trim()) { bad.push(n + ' ' + k + ': missing'); continue; }
    const t = fold(s.trim()), w = t.split(/\s+/).length, at = n + ' ' + k + ': ';
    if (w < 14 || w > 38) bad.push(at + w + ' words');
    if (!/[.]$/.test(t)) bad.push(at + 'does not end with a full stop');
    const m = t.match(BAN); if (m) bad.push(at + 'word "' + m[0] + '"');
    if (/\s[–—-]\s|—/.test(t)) bad.push(at + 'a dash as punctuation');
    if (/\b(BC|AD)\b/.test(t)) bad.push(at + 'BC/AD (write BCE/CE)');
    if (/\?/.test(t)) bad.push(at + 'a question');
    if (/\b(is|are|was|were) (named|recorded|mentioned|listed|given)\b|\bnames? no\b|\bnot (named|recorded|mentioned)\b|\bthe record\b/i.test(t)) bad.push(at + 'speaks of what the record names or omits: state the facts, and a limit only as a fact of the past (WHY-GUIDE.md)');
    const ize = t.match(/\b\w+(iz(e|es|ed|ing|ation|ations))\b/i);
    if (ize && !/^(size|seize|prize|capsize|maize|assize)/i.test(ize[0]) && !(/^\p{Lu}/u.test(ize[0]) && src.includes(ize[0]))) bad.push(at + 'American spelling "' + ize[0] + '"');
    const words = t.split(/\s+/);
    words.forEach((x, i) => {
      const y = x.replace(/^[("'«]+|[)"'»,.;:!]+$/g, '').replace(/'s$/, '');
      if (!/^\p{Lu}/u.test(y) || OK_CAPS.has(y)) return;
      if (i === 0 || /[.:;]$/.test(words[i - 1])) return;
      for (const part of y.split(/[-–]/)) if (part && /^\p{Lu}/u.test(part) && !src.includes(part)) bad.push(at + 'name "' + part + '" not in the pack');
    });
    for (const d of nums(t).match(/\d[\d.]*/g) || []) { const v = d.replace(/\.$/, ''); if (!srcN.includes(v)) bad.push(at + 'number ' + v + ' not in the pack'); }
  }
  const ch = o.change || {};
  for (const [k, v] of Object.entries(ch)) {
    if (!KEYS.includes(k)) { bad.push(n + ' change: unknown key ' + k); continue; }
    if (!Array.isArray(v) || !Number.isInteger(v[0]) || v[0] < 1 || v[0] > 10 || typeof v[1] !== 'string') { bad.push(n + ' change ' + k + ': must be [score, "reason"]'); continue; }
    const cur = pk.scores[k];
    if (v[0] === cur) bad.push(n + ' change ' + k + ': the same as now');
    if (Math.abs(v[0] - cur) > 3) bad.push(n + ' change ' + k + ': more than three away');
  }
}
console.log(bad.length ? bad.join('\n') : 'clean');
