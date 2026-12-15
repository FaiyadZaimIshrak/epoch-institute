// Checks the god pages a wave's writers made (13 Dec 2026), as check-drafts.js checks the other kinds.
//   node scripts/myth/check-deities.js <wave dir> [--batch=batch-N.tsv] [--quiet]
// For every out/<slug>.json of the wave (or of one batch): the keys and their kinds, the rank, the region and tradition
// the batch gave, section lengths, every relation's quote found word for word in wp/<slug>.txt, the voice rules (no dash
// as punctuation, no praise words, no "the article", BCE/CE, British -ise), and every capitalised name and every number
// that stands in neither wp/<slug>.txt nor desc/<slug>.txt. A skip file ({"skip": reason}) is listed, not checked.
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), opt = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const dir = args[0], quiet = process.argv.includes('--quiet');
const list = fs.readFileSync(path.join(dir, opt('batch') || 'list.tsv'), 'utf8').split(/\r?\n/).filter(Boolean).map(l => l.split('\t'));
const RANKS = ['primordial', 'god', 'goddess', 'titan', 'giant', 'demigod', 'hero', 'spirit', 'angel', 'demon', 'being', 'mortal'];
const RELS = ['parent', 'child', 'spouse', 'sibling', 'created-by', 'created', 'born-from', 'identified-with', 'aspect-of', 'rival', 'servant-of', 'companion'];
const SECS = { who: [80, 1200], family: [0, 1300], stories: [0, 2400], worship: [0, 1500], depiction: [0, 1100], legacy: [0, 1100] };
const KEYS = ['name', 'tradition', 'rank', 'region', 'span', 'start', 'end', 'circa', 'kids', 'kid', 'info', 'facts', 't', 'dyk', 'sections', 'relations', 'summary', 'notes'];
const FACTS = ['domains', 'symbols', 'parents', 'consorts', 'children', 'centres', 'equivalents'];
const PRAISE = /\b(famous|famously|iconic|legendary|fascinating|remarkable|renowned|celebrated|beloved|stunning|tapestry|testament to|pivotal|enduring legacy|rich history)\b/i;
const SELF = /\b(the article|this article|the source|this page|the text says|according to the article|wikipedia)\b/i;
// a fold for finding a quote: case, curly quotes, dashes, spaces and accents set aside
const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’ʼ´`]/g, "'").replace(/[“”«»]/g, '"').replace(/[‐-―−]/g, '-').replace(/\s+/g, ' ').toLowerCase().trim();
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ');
let bad = 0, n = 0, skips = 0;
for (const [slug, title, trad, region] of list) {
  const f = path.join(dir, 'out', slug + '.json'), faults = [];
  if (!fs.existsSync(f)) { console.log('MISSING ' + slug); bad++; continue; }
  let d; try { d = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log('BAD JSON ' + slug + ': ' + e.message); bad++; continue; }
  if (d.skip) { skips++; if (!quiet) console.log('skip ' + slug + ': ' + d.skip); continue; }
  n++;
  const wp = fs.readFileSync(path.join(dir, 'wp', slug + '.txt'), 'utf8'), dp = path.join(dir, 'desc', slug + '.txt');
  // a stub article (under 120 words of text) cannot fill the minimum lengths: they are not faults then (14 Dec 2026)
  const stub = words(wp.replace(/^(Source|Title):.*$/gm, "")) < 120;
  const src = wp + '\n' + (fs.existsSync(dp) ? fs.readFileSync(dp, 'utf8') : ''), fsrc = fold(src), fwp = fold(wp);
  for (const k of Object.keys(d)) if (!KEYS.includes(k) && k !== 'was' && k !== 'role') faults.push('unknown key ' + k);
  for (const k of KEYS) if (!(k in d)) faults.push('missing key ' + k);
  if (/[?:"\/\\*<>|]/.test(d.name || '')) faults.push('name has a character a file name cannot hold');
  if (d.tradition !== trad) faults.push('tradition ' + d.tradition + ', batch says ' + trad);
  if (d.region !== region) faults.push('region ' + d.region + ', batch says ' + region);
  if (!RANKS.includes(d.rank)) faults.push('rank ' + d.rank);
  if (typeof d.kids !== 'boolean') faults.push('kids not true/false');
  if (!d.kid || d.kid.length > 140) faults.push('kid line missing or over 140');
  if (d.start != null && typeof d.start !== 'number') faults.push('start not a number');
  if (d.end != null && typeof d.end !== 'number') faults.push('end not a number');
  if (typeof d.start === 'number' && typeof d.end === 'number' && d.end < d.start) faults.push('end before start');
  const info = d.info || ''; if ((words(info) < 15 && !stub) || words(info) > 50) faults.push('info ' + words(info) + ' words');
  if (!Array.isArray(d.t) || !d.t.length || d.t.length > 3) faults.push('t must hold 1-3 takeaways');
  const sum = d.summary || ''; if ((sum.length < 120 && !stub) || sum.length > 500) faults.push('summary ' + sum.length + ' characters');
  const facts = d.facts || {}; for (const k of FACTS) if (typeof facts[k] !== 'string') faults.push('fact ' + k + ' missing'); for (const k of Object.keys(facts)) if (!FACTS.includes(k)) faults.push('unknown fact ' + k);
  const secs = d.sections || {};
  for (const k of Object.keys(SECS)) {
    const t = plain(secs[k]).replace(/\s+/g, ' ').trim(), [lo, hi] = SECS[k];
    if (d.rank === 'mortal' && !d.was && !['who', 'family'].includes(k) && t) faults.push('a mortal has only who and family: ' + k);
    if ((t.length < lo && !stub) || t.length > hi) faults.push(k + ' ' + t.length + ' characters (' + lo + '-' + hi + ')');
    if (secs[k] && !/^<p>[\s\S]*<\/p>$/.test(secs[k].trim())) faults.push(k + ' is not <p> paragraphs');
  }
  for (const k of Object.keys(secs)) if (!SECS[k]) faults.push('unknown section ' + k);
  // relations: shape and quote
  if (!Array.isArray(d.relations)) faults.push('relations not a list');
  else for (const r of d.relations) {
    if (!Array.isArray(r) || r.length !== 4) { faults.push('relation not [other, relation, version, quote]: ' + JSON.stringify(r)); continue; }
    if (!RELS.includes(r[1])) faults.push('relation kind ' + r[1] + ' (' + r[0] + ')');
    if (['parent', 'child'].includes(r[1]) && /grand|great-|uncle|aunt|nephew|niece|cousin|foster|\bstep-?(father|mother|son|daughter|child|parent)|adopt|descendant|ancestor|forebear/i.test(r[2] + ' ' + (r[0] || ''))) faults.push('a ' + r[1] + ' tie that is not one (' + r[2] + '): leave grandparents, uncles, foster and step kin to the text');
    if (!r[3] || !fwp.includes(fold(r[3]))) faults.push('quote not in the article: ' + r[0] + ' ' + r[1] + ': "' + r[3] + '"');
    else if (words(r[3]) > 30) faults.push('quote over 30 words: ' + r[0]);
    if (r[0] && !fsrc.includes(fold(r[0]).replace(/^the /, ''))) faults.push('relation names someone not in the sources: ' + r[0]);
  }
  // voice
  const prose = [info, d.kid, d.dyk, sum, ...(d.t || []), ...Object.values(secs).map(plain), ...Object.values(facts)].join('\n');
  if (/\s[—–]\s|—/.test(prose)) faults.push('a dash as punctuation');
  let m; if ((m = prose.match(PRAISE))) faults.push('praise word: ' + m[0]);
  if ((m = prose.match(SELF))) faults.push('speaks of its source: ' + m[0]);
  if (/\b(\d+|century|millennium|centuries)\s*(BC|AD)\b|\bAD\s*\d+/.test(prose)) faults.push('BC/AD');
  if ((m = prose.match(/\b[a-z]{3,}iz(e|es|ed|ing|ation|ations)\b/g))) { const us = m.filter(w => !/^(size|seize|prize|capsize|maize|baize|sized|seized|prized|sizes|prizes|seizes|seizing|sizing)$/.test(w) && !fsrc.includes(w)); if (us.length) faults.push('American spelling: ' + us.slice(0, 4).join(', ')); }
  if (/\b(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{3,4}/.test(prose)) faults.push('a month-first date');
  // names and numbers not in the sources
  const caps = new Set(), nums = new Set();
  for (const s of prose.split(/(?<=[.!?;:])\s+|\n/)) {
    const ws = s.match(/[\p{Lu}][\p{L}'’-]+/gu) || [], first = (s.trim().match(/^[\p{L}'’-]+/u) || [''])[0];
    for (const w of ws) { if (w === first && ws.indexOf(w) === 0) continue; if (/^(The|A|An|In|On|At|Of|And|But|His|Her|Their|Its|He|She|They|It|BCE|CE|I|II|III|IV|V)$/.test(w)) continue; { const b = fold(w).replace(/['’]s?$/, ''); if (!fsrc.includes(b) && !fsrc.includes(b.replace(/(es|s)$/, ''))) caps.add(w); } }
    for (const x of s.match(/\b\d[\d,]*\b/g) || []) if (!fsrc.includes(x) && !fsrc.includes(x.replace(/,/g, ''))) nums.add(x);
  }
  if (caps.size) faults.push('names not in the sources: ' + [...caps].slice(0, 12).join(', '));
  if (nums.size) faults.push('numbers not in the sources: ' + [...nums].slice(0, 12).join(', '));
  if (faults.length) { bad++; console.log('== ' + slug + '\n  ' + faults.join('\n  ')); } else if (!quiet) console.log('ok ' + slug + ' (' + d.relations.length + ' relations)');
}
// across the wave and the pages already merged: two figures that each name the other as parent, the one they were born
// from or the one that made them (a relation written the wrong way round: "Uranus: [Aphrodite, born-from]")
{
  const PL = ['parent', 'born-from', 'created-by'], claims = [], nm = s => fold(s).replace(/^the /, '');
  const srcDirs = [path.join(dir, 'out'), path.join(__dirname, 'src')];
  for (const d of srcDirs) if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) { if (!f.endsWith('.json')) continue; let j; try { j = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); } catch (e) { continue; } if (!j.relations) continue;
    for (const r of j.relations) if (Array.isArray(r) && PL.includes(r[1]) && !/\bnot the\b/i.test(r[2] || "")) claims.push([nm(j.name), nm(r[0]), r[1], f]); }
  const key = new Set(claims.map(c => c[0] + '>' + c[1]));
  const loops = claims.filter(c => key.has(c[1] + '>' + c[0]) && c[0] < c[1]);
  for (const c of loops) { bad++; console.log('== wrong way round? ' + c[0] + ' and ' + c[1] + ' each call the other its ' + c[2] + ' (' + c[3] + '): "born-from" and "parent" are read from THIS figure: the other is its parent'); }
}
function words(s) { return (String(s || '').match(/\S+/g) || []).length; }
process.exitCode = 0;
console.log(n + ' checked, ' + skips + ' skips, ' + bad + ' with faults');
process.exitCode = bad ? 1 : 0;
