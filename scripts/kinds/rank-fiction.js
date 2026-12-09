// History in Fiction and Art (Dec 2026): ranks candidate works, 50 titles a request (rank-cultures.js asks one at a time,
// and Wikipedia's throttling made that a minute a title).
//   node scripts/kinds/rank-fiction.js <cands.txt> <out.tsv>
// cands.txt: "Title | region | form" a line, "#" lines skipped. Columns written: title, region, form, sitelinks (Wikipedia
// language editions, from Wikidata), length (bytes of the article), entry (an encyclopedia entry of the work exists),
// resolved (the title after redirects; a disambiguation page is marked DISAMBIG), score = 10·log10(sitelinks+1) +
// 5·log10(length+1). The editor chooses from it with floors by region and form.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const UA = { 'User-Agent': 'EpochInstitute/1.0 (the-epoch-institute.org)' }, sleep = ms => new Promise(r => setTimeout(r, ms));
const [listF, out] = process.argv.slice(2); if (!out) { console.error('usage: rank-fiction.js <cands.txt> <out.tsv>'); process.exit(1); }
const want = fs.readFileSync(listF, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'))
  .map(l => { const [t, r, f] = l.split('|').map(s => s.trim()); return { t, r: r || '', f: f || '' }; });
const ed = fs.readFileSync(path.join(R, 'encyclopedia-data.js'), 'utf8');
async function api(url) {
  for (let i = 0; i < 8; i++) {
    const r = await fetch(url, { headers: UA });
    if (r.status === 429) { const w = +(r.headers.get('retry-after') || 10); console.error('429, waiting ' + w + ' s'); await sleep(w * 1000 + 1000); continue; }
    return r.json();
  }
  throw new Error('429 ' + url);
}
(async () => {
  const by = {};
  for (let i = 0; i < want.length; i += 50) {
    const chunk = want.slice(i, i + 50);
    const j = await api('https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=info|pageprops&ppprop=wikibase_item|disambiguation&titles=' + encodeURIComponent(chunk.map(c => c.t).join('|')));
    const norm = {}; for (const n of j.query.normalized || []) norm[n.from] = n.to;
    const red = {}; for (const n of j.query.redirects || []) red[n.from] = n.to;
    const pages = {}; for (const p of j.query.pages) pages[p.title] = p;
    for (const c of chunk) { let t = norm[c.t] || c.t; t = red[t] || t; by[c.t] = { title: t, page: pages[t] || { missing: true } }; }
    await sleep(2000);
  }
  const qids = [...new Set(Object.values(by).map(x => x.page.pageprops && x.page.pageprops.wikibase_item).filter(Boolean))], sl = {};
  for (let i = 0; i < qids.length; i += 50) {
    const j = await api('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks&ids=' + qids.slice(i, i + 50).join('|'));
    for (const [q, e] of Object.entries(j.entities)) sl[q] = Object.keys(e.sitelinks || {}).filter(k => k.endsWith('wiki') && k !== 'commonswiki').length;
    await sleep(2000);
  }
  const rows = want.map(c => {
    const x = by[c.t], p = x.page, q = p.pageprops && p.pageprops.wikibase_item;
    const sitelinks = sl[q] || 0, length = p.length || 0;
    const name = x.title.replace(/\s*\([^)]*\)$/, ''), entry = ed.includes('name:"' + name + '"') || ed.includes('"name":"' + name + '"');
    const res = p.missing ? 'MISSING' : (p.pageprops && 'disambiguation' in p.pageprops) ? 'DISAMBIG' : (x.title !== c.t ? x.title : '');
    return { ...c, sitelinks, length, entry, res, score: 10 * Math.log10(sitelinks + 1) + 5 * Math.log10(length + 1) };
  }).sort((a, b) => b.score - a.score);
  fs.writeFileSync(out, 'title\tregion\tform\tsitelinks\tlength\tentry\tscore\tresolved\n' + rows.map(r => [r.t, r.r, r.f, r.sitelinks, r.length, r.entry ? 1 : 0, r.score.toFixed(2), r.res].join('\t')).join('\n') + '\n');
  console.log('written ' + out + ' (' + rows.length + ' rows; ' + rows.filter(r => r.res === 'MISSING' || r.res === 'DISAMBIG').length + ' missing or disambiguation)');
})().catch(e => { console.error(e); process.exit(1); });
