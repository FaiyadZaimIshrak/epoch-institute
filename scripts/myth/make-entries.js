// Encyclopedia entries for the Mythology section (13 Dec 2026): every god page gets its own entry (so the encyclopedia's
// gold links reach the figure and the entry names its page), and every mortal of the stories (rank "mortal") gets an entry
// in place of a page. Written ONLY from the checked sources in scripts/myth/src (info, then the first sentences of "who"
// and "family"); dates are the page's span. A god that has an entry already (type idea, its slug or its name) is not given
// a second one: the pair goes into scripts/kinds/self.tsv, so the page claims its own name.
//   node scripts/myth/make-entries.js [--tradition=greek] [--write]
// Without --write it only reports. With it: new entries are added as text at the end of scripts/added-entries.json
// "entries" (kindEntry "myth-<tradition>"; a re-run adds only those not there yet) and self.tsv gets its new lines; then
// run scripts/apply-added-entries.ps1. Slugs: the ledger's, else "<slug>-mythology", else "<slug>-<tradition>".
// Link patterns are given only where a name cannot mean anything else on the site: two words or more, no bracket, and no
// other entry or row with that text (a single word such as Mars, Pan, Nike or Hebe gets none). Read
// scripts/kinds/pattern-count.js <slugs> before the patterns go live.
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const opt = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3), WRITE = process.argv.includes('--write'), TRAD = opt('tradition');
const E = new Function(rd('encyclopedia-data.js') + ';return ENCYCLOPEDIA')(), bySlug = {}, byName = {};
for (const e of E) { bySlug[e.slug] = e; (byName[e.name.toLowerCase()] = byName[e.name.toLowerCase()] || []).push(e); }
const AE = path.join(R, 'scripts', 'added-entries.json'); let txt = fs.readFileSync(AE, 'utf8'); const A = JSON.parse(txt);
for (const e of A.entries) if (!bySlug[e.slug]) bySlug[e.slug] = e;
const L = new Function(rd('encyclopedia-links.js') + ';return ENC_LINKS')(), PAT = new Set();
for (const row of L.e) for (const p of row[1] || []) PAT.add(String(p[0]).toLowerCase());
const SELF = path.join(R, 'scripts', 'kinds', 'self.tsv'), selfTxt = fs.readFileSync(SELF, 'utf8'), selfHas = new Set(selfTxt.split(/\r?\n/).map(l => l.split('\t')[0]));
const led = {}; for (const l of rd('scripts/myth/ledger.tsv').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const c = l.split('\t'); led[c[5]] = { trad: c[0], title: c[1], q: c[2], slug: c[5] }; }
// an entry already written from the same Wikidata item (entry-wikidata.tsv) is the figure's own, whatever its name (Odin's
// entry is "woden", Shamash's "utu"): a god claims it, a mortal gets no second entry
const byQ = {}; for (const l of rd('scripts/entry-wikidata.tsv').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const c = l.split('\t'); if (/^Q\d+$/.test(c[2]) && bySlug[c[0]] && !(bySlug[c[0]].kindEntry || '').startsWith('myth-')) byQ[c[2]] = bySlug[c[0]]; }
const toSlug = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return toSlug')();
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const sentences = t => t.split(/(?<=[.!?])\s+(?=[A-Z“"(])/).filter(Boolean);
// a person or group entry is the figure's own when its text speaks of myth (Achilles is a person entry; the Métis people are not Metis)
const MYTHIC = /\b(myth|mytholog|legend|god|goddess|deity|deities|hero|heroine|epic|saga|folklore|folk religion|spirit|demigod|nymph)/i;
const S = path.join(__dirname, 'src'), add = [], selfAdd = [], report = { own: 0, entry: 0, mortal: 0, pattern: 0 };
const taken = new Set(Object.keys(bySlug));
for (const f of fs.readdirSync(S).filter(f => f.endsWith('.json')).sort()) {
  const slug = f.slice(0, -5), Lr = led[slug]; if (!Lr) continue; if (TRAD && Lr.trad !== TRAD) continue;
  const d = JSON.parse(fs.readFileSync(path.join(S, f), 'utf8')); if (d.skip) continue;
  const mortal = d.rank === 'mortal';
  // the page's name as merge-deities.js gives it
  const name = d.name && toSlug(d.name) === slug ? d.name : (toSlug(Lr.title) === slug ? Lr.title : (d.name || Lr.title));
  // a god's own entry already there: the ledger slug or the name, of the god's kind
  const sameQ = Lr.q && byQ[Lr.q];
  if (sameQ) { report.own++; if (!mortal && !selfHas.has(name)) selfAdd.push(name + '\t' + sameQ.slug); continue; }
  if (!mortal) {
    const cand = [bySlug[slug]].concat(byName[name.toLowerCase()] || []).filter(e => e && (e.type === 'idea' || (['person', 'group'].includes(e.type) && MYTHIC.test(e.desc || ''))));
    if (cand.length) { report.own++; if (!selfHas.has(name)) selfAdd.push(name + '\t' + cand[0].slug); continue; }
  }
  if (A.entries.some(e => e.kindEntry === 'myth-' + Lr.trad && e.myth === slug)) continue;   // made by an earlier run
  let es = slug; if (taken.has(es)) es = slug + '-mythology'; if (taken.has(es)) es = slug + '-' + Lr.trad; if (taken.has(es)) { console.log('no free slug for ' + slug); continue; }
  taken.add(es);
  const who = sentences(plain(d.sections && d.sections.who)), fam = sentences(plain(d.sections && d.sections.family));
  // a sentence is added only when it says something new (most of its words not already in the text) and is whole
  // (starts with a capital, brackets closed): the page's info and its first section often say the same thing twice
  const words = t => (t.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []);
  const whole = t => /^[\p{Lu}\p{N}“"‘']/u.test(t) && (t.match(/\(/g) || []).length === (t.match(/\)/g) || []).length;
  let desc = plain(d.info);
  for (const s of who.slice(1).concat(fam)) {
    if ((desc + ' ' + s).length > 420) break;
    if (desc.includes(s) || !whole(s)) continue;
    const have = new Set(words(desc)), w = words(s); if (w.length && w.filter(x => have.has(x)).length / w.length >= 0.6) continue;
    desc += ' ' + s;
  }
  if (desc.length < 120 && who[0] && !desc.includes(who[0])) { const have = new Set(words(desc)), w = words(who[0]); if (!(w.length && w.filter(x => have.has(x)).length / w.length >= 0.6)) desc = (who[0] + ' ' + desc).trim(); }
  const base = name.replace(/\s*\([^)]*\)$/, '');
  const links = !/\(/.test(name) && /\s/.test(base) && !PAT.has(base.toLowerCase()) && !(byName[base.toLowerCase()] || []).length ? [[base, 0]] : [];
  if (links.length) report.pattern++;
  add.push({ slug: es, name, type: 'idea', subtype: mortal ? 'mythological figure' : 'deity', ...(d.span ? { dates: d.span } : {}), desc, links, kindEntry: 'myth-' + Lr.trad, myth: slug });
  report[mortal ? 'mortal' : 'entry']++;
  if (!mortal && !selfHas.has(name)) selfAdd.push(name + '\t' + es);
}
console.log(report.own + ' gods with an entry already, ' + report.entry + ' new god entries, ' + report.mortal + ' entries for mortals, ' + report.pattern + ' with a link pattern');
if (!WRITE) { for (const a of add.slice(0, 5)) console.log('  ' + a.slug + ': ' + a.desc.slice(0, 140)); process.exit(0); }
const nl = txt.includes('\r\n') ? '\r\n' : '\n';
if (add.length) { const i = txt.indexOf(nl + ' ],' + nl + ' "patterns": ['); if (i < 0) throw new Error('end of entries not found');
  txt = txt.slice(0, i) + add.map(o => ',' + nl + JSON.stringify(o, null, 1).split('\n').map(l => '  ' + l).join(nl)).join('') + txt.slice(i);
  JSON.parse(txt); fs.writeFileSync(AE, txt); }
if (selfAdd.length) fs.writeFileSync(SELF, selfTxt.replace(/\s*$/, '') + (selfTxt.includes('\r\n') ? '\r\n' : '\n') + selfAdd.join(selfTxt.includes('\r\n') ? '\r\n' : '\n') + (selfTxt.includes('\r\n') ? '\r\n' : '\n'));
console.log(add.length + ' entries added to added-entries.json, ' + selfAdd.length + ' lines to self.tsv');
