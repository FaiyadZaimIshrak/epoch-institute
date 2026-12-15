// Gathers the figures sorted from a reference work's names (13 Dec 2026) and finds their Wikipedia articles.
//   node scripts/myth/ref-merge.js <dir of sorted-*.tsv> [--out=<file>]
// A sorted line is: old name TAB status (have | new) TAB modern name TAB tradition TAB kind TAB evidence (refs/mar/SORT.md).
// For every "new" modern name (and its old spellings) it asks Wikipedia, 50 titles a request, for the article of the name,
// "<name> (mythology)", "(deity)", "(god)", "(goddess)" and "(legend)", redirects followed, disambiguation pages refused,
// and gives each found article's Wikidata item. Written to <out> (default <dir>/ref-new.tsv):
//   modern name TAB tradition TAB kind TAB found title TAB item TAB in the ledger already? TAB old names TAB evidence
// A name found nowhere is listed with an empty title, for the editor. Nothing is added to the ledger here: the editor
// copies the rows to keep into scripts/myth/ledger-add.tsv.
'use strict';
const fs = require('fs'), path = require('path');
const dir = process.argv[2], out = (process.argv.find(a => a.startsWith('--out=')) || '').slice(6) || path.join(dir, 'ref-new.tsv');
const UA = { 'User-Agent': 'EpochInstitute-myth/1.0 (research tool)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[ʻʼ’'`]/g, '').toLowerCase().replace(/\s*\([^)]*\)\s*$/, '').trim();
const tsv = f => fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t'));

const ledger = tsv(path.join(__dirname, 'ledger.tsv'));
const byItem = new Set(ledger.map(r => r[2])), byName = new Set(ledger.map(r => fold(r[1])));

const want = new Map();   // folded modern name -> {name, trad, kind, old:Set, ev}
for (const f of fs.readdirSync(dir).filter(f => /^sorted-.*\.tsv$/.test(f)).sort()) {
  for (const r of tsv(path.join(dir, f))) {
    if (r[1] !== 'new' || !r[2]) continue;
    const k = fold(r[2]);
    if (byName.has(k)) continue;
    const w = want.get(k) || { name: r[2].trim(), trad: r[3], kind: r[4], old: new Set(), ev: r[5] || '' };
    w.old.add(r[0].trim()); want.set(k, w);
  }
}
console.log('new names', want.size);

const get = async u => { for (let i = 0; ; i++) { const r = await fetch(u, { headers: UA }); if (r.status === 429 || r.status >= 500) { await sleep(20000); continue; } return r.json(); } };
(async () => {
  // the candidate titles of each name, best first
  const SUF = [' (mythology)', ' (deity)', ' (god)', ' (goddess)', ' (legend)', ' (folklore)', ''];   // a bare name last: it is often a namesake
  const cands = []; for (const [k, w] of want) for (const n of [w.name, ...w.old]) for (const s of SUF) cands.push([k, n + s]);
  const found = {};   // asked title -> {title, item, dis}
  const titles = [...new Set(cands.map(c => c[1]))];
  for (let i = 0; i < titles.length; i += 50) {
    const b = titles.slice(i, i + 50);
    const j = await get('https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageprops|description&ppprop=wikibase_item|disambiguation&redirects=1&titles=' + encodeURIComponent(b.join('|')));
    // follow each asked title forward: normalised, then redirected, to the page it lands on
    const fwd = {}; for (const x of (j.query.normalized || [])) fwd[x.from] = x.to; for (const x of (j.query.redirects || [])) fwd[x.from] = x.to;
    const pages = {}; for (const p of Object.values(j.query.pages || {})) if (p.missing === undefined && p.pageprops) pages[p.title] = p;
    for (const t of b) { let x = t; for (let n = 0; n < 4 && fwd[x]; n++) x = fwd[x]; const p = pages[x]; if (p) found[t] = { title: p.title, item: p.pageprops.wikibase_item || '', dis: p.pageprops.disambiguation !== undefined, d: p.description || '' }; }
    process.stdout.write('.');
    await sleep(1500);
  }
  console.log();
  const rows = [];
  for (const [k, w] of want) {
    let hit = null;
    for (const n of [w.name, ...w.old]) { for (const s of SUF) { const f = found[n + s]; if (f && !f.dis) { hit = f; break; } } if (hit) break; }
    rows.push([w.name, w.trad, w.kind, hit ? hit.title : '', hit ? hit.item : '', hit ? hit.d : '', hit && (byItem.has(hit.item) || byName.has(fold(hit.title))) ? 'in ledger' : '', [...w.old].join(' | '), w.ev.replace(/\t/g, ' ')]);
  }
  rows.sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));
  fs.writeFileSync(out, '# modern name\ttradition\tkind\tWikipedia title\titem\tdescription\tin ledger\told names\tevidence\n' + rows.map(r => r.join('\t')).join('\n') + '\n');
  console.log('found', rows.filter(r => r[3]).length, 'of which in ledger', rows.filter(r => r[6]).length, 'not found', rows.filter(r => !r[3]).length, '->', out);
})();

