// True or False? (/games#truth, Dec 2026): five statements a day, the same for everyone (UTC; #1 = 12 Dec 2026). A
// false statement is a myth's claim (Myths and Conspiracies, verdict False or Mostly false); a true one is a takeaway of
// a myth page, a checked fact. Each answer shows the verdict, a line of why and the myth's page.
//   node scripts/tools/make-true-false.js [--to=2027-10-31]
// Deals into scripts/true-false.tsv (APPEND only: day number TAB five statement ids), no myth twice in a day, a claim not
// again within 25 days, a fact not within 60; two or three false statements a day. Writes truth-data.js
// (TRUTH {d0, m: [[name, address, verdict, kids, about]], s: {id: [text, 1 true / 0 false, myth index, why]}, p: [[ids]]})
// and stamps its ?v= into /games (TRUTH_SRC). Kids mode deals in the browser from the myths marked for children.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), R = path.join(__dirname, '..', '..');
const rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const SD = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return {EMPIRES, toSlug}')();
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const G = new Function(rd('empire-glance.js').replace(/^\s*const /m, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return GLANCE')();
const FA = new Function(rd('empire-facts.js').replace(/^\s*const /m, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return EMPIRE_FACTS')();
// claims that are no statement (a name of a forgery or a denial) and the hateful ones are never dealt
const NOSTATE = new Set(['The blood libel', 'Holocaust denial', 'The Hitler Diaries', 'The Protocols of the Elders of Zion', 'The curse of the pharaohs']);
const MYTHS = SD.EMPIRES.filter(e => e.kind === 'myth');
// each card says what it is about (the myth's About fact up to its first comma or semicolon), so a fact that names "her"
// or "the wearer" is read in its setting; true and false cards alike carry it
const ABOUT = e => { const t = strip((FA[e.name] || {}).about); const c = t.split(/[;,]/)[0].trim(); return c ? c.charAt(0).toUpperCase() + c.slice(1) : ''; };
const M = MYTHS.map(e => [e.name, '/myths/' + SD.toSlug(e.name), e.verdict, e.kids ? 1 : 0, ABOUT(e)]);
const S = {}, falses = [], trues = [];
MYTHS.forEach((e, i) => {
  const slug = SD.toSlug(e.name), why = strip((FA[e.name] || {}).verdict).replace(/^(True|Mostly true|Mixed|Unproven|Mostly false|False)[.:]\s*/, '');
  if (/^(False|Mostly false)$/.test(e.verdict) && !NOSTATE.has(e.name) && why) { S['f:' + slug] = [e.name + '.', 0, i, why]; falses.push('f:' + slug); }
  (G[e.name] && G[e.name].t || []).forEach((t, k) => { t = strip(t);
    if (t.length > 170 || /\b(claim|myth|legend|the story|this belief|the belief)\b/i.test(t) || NOSTATE.has(e.name)) return;
    // a fact must stand on its own: no pronoun reaching back to the page ("Their dress …", "… contradict it")
    if (/^(It|Its|Their|They|This|These|Those|He|She|His|Her|Both|The two|Such)\b/.test(t) || /\b(it|them|the date given|the claim)\.?$/.test(t)) return;
    S['t:' + slug + ':' + k] = [t, 1, i, 'This is one of the checked facts on the page about the claim: ' + e.name.charAt(0).toLowerCase() + e.name.slice(1) + '.']; trues.push('t:' + slug + ':' + k); });
});
if (falses.length < 40 || trues.length < 120) throw new Error('too few statements: ' + falses.length + ' false, ' + trues.length + ' true');
const DAY0 = Date.UTC(2026, 11, 12), to = (process.argv.find(a => a.startsWith('--to=')) || '--to=2027-10-31').slice(5), LAST = Math.round((Date.parse(to + 'T00:00:00Z') - DAY0) / 864e5) + 1;
const TSV = path.join(R, 'scripts', 'true-false.tsv'); let tsv = fs.existsSync(TSV) ? fs.readFileSync(TSV, 'utf8') : '# True or False? (written by scripts/tools/make-true-false.js; APPEND only): day number TAB five statement ids\n';
const P = []; for (const l of tsv.split(/\r?\n/)) { if (!l || l[0] === '#') continue; const [n, ids] = l.split('\t'); P[+n - 1] = ids.split(' '); }
const missing = P.flat().filter(id => !S[id]); if (missing.length) throw new Error('true-false.tsv names statements no longer dealt: ' + missing.slice(0, 5).join(', '));
let seed = 20261212; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (let i = 0; i < P.length * 7; i++) rnd();
const lastSeen = {}; P.forEach((ids, d) => ids.forEach(id => { lastSeen[id] = d; }));
let added = 0;
for (let d = P.length; d < LAST; d++) {
  const nf = rnd() < 0.5 ? 2 : 3, used = new Set(), day = [];
  const take = (pool, gap, n) => { const ok = pool.filter(id => !(id in lastSeen) || d - lastSeen[id] > gap).filter(id => !used.has(S[id][2]));
    ok.sort((a, b) => (lastSeen[a] ?? -999) - (lastSeen[b] ?? -999) || rnd() - 0.5);   // the longest unseen first
    const pool2 = ok.slice(0, Math.max(n * 6, n)).sort(() => rnd() - 0.5), pickN = [];
    for (const id of pool2) { if (pickN.length === n) break; if (pickN.some(x => S[x][2] === S[id][2])) continue; pickN.push(id); }   // one statement a myth a day
    if (pickN.length < n) throw new Error('day ' + (d + 1) + ': too few statements left'); pickN.forEach(id => { used.add(S[id][2]); day.push(id); lastSeen[id] = d; }); };
  take(falses, 25, nf); take(trues, 60, 5 - nf);
  day.sort(() => rnd() - 0.5); P[d] = day; tsv += (d + 1) + '\t' + day.join(' ') + '\n'; added++;
}
fs.writeFileSync(TSV, tsv);
const used = new Set(P.flat()), SS = {}; for (const id of Object.keys(S)) SS[id] = S[id];   // every statement: Kids mode deals from all of them
const js = '// True or False? (/games#truth): written by scripts/tools/make-true-false.js\nvar TRUTH = ' + JSON.stringify({ d0: '2026-12-12', m: M, s: SS, p: P }) + ';\n';
fs.writeFileSync(path.join(R, 'truth-data.js'), js);
const v = crypto.createHash('sha1').update(js).digest('hex').slice(0, 8);
let g = rd('games'); const re = /var TRUTH_SRC = '\/truth-data\.js\?v=[0-9a-z]+';/;
if (re.test(g)) { g = g.replace(re, "var TRUTH_SRC = '/truth-data.js?v=" + v + "';"); fs.writeFileSync(path.join(R, 'games'), g); } else console.log('(TRUTH_SRC not in /games yet)');
console.log('True or False?: ' + falses.length + ' claims, ' + trues.length + ' facts; ' + P.length + ' days dealt (' + added + ' new), ' + used.size + ' statements used; truth-data.js ' + Math.round(js.length / 1024) + ' KB');
