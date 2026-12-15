// The Mythology section's second harvest (14 Dec 2026): the events, places, objects, beings, terms and texts the god pages
// name, which have neither a god page nor an encyclopedia entry. Stage by stage, cached in %LOCALAPPDATA%\epoch-tools\myth\terms\:
//   node scripts/myth/terms.js links   the article links of every written figure (ledger "written" and "entry" rows) and of
//                                      the tradition pages' articles (links.json; 50 titles a request, resumable)
//   node scripts/myth/terms.js count   keeps a link only where the page's own text names it (the title without its bracket),
//                                      drops figures, existing entries and the profiles' own subjects, and counts the pages
//                                      and traditions naming each (count.json)
//   node scripts/myth/terms.js canon   resolves every counted title to its article (redirects), folds their counts and drops
//                                      what is a figure or an entry under its real title (count-raw.json keeps the first)
//   node scripts/myth/terms.js wd      Wikidata item, classes and editions of every candidate named on 2+ pages, or on one
//                                      page and in the ledger's skips (wd-terms.json)
//   node scripts/myth/terms.js list    cands.tsv: tradition, title, kind (from the classes: kinds.tsv), pages, editions,
//                                      classes, the pages naming it; for the editor to read
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), M = path.join(process.env.LOCALAPPDATA || '', 'epoch-tools', 'myth'), W = path.join(M, 'terms');
fs.mkdirSync(W, { recursive: true });
const UA = { 'User-Agent': 'EpochInstitute/1.0 (the-epoch-institute.org)' }, sleep = ms => new Promise(r => setTimeout(r, ms));
const stage = process.argv[2];
const tsv = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t')) : [];
const J = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d;
const ledger = tsv(path.join(R, 'scripts/myth/ledger.tsv'));
const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

async function api(params) {
  const u = 'https://en.wikipedia.org/w/api.php?format=json&formatversion=2&' + Object.entries(params).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  for (let t = 0; t < 8; t++) {
    let r; try { r = await fetch(u, { headers: UA }); } catch (e) { await sleep(10000); continue; }
    if (r.status === 429 || r.status >= 500) { const ra = +(r.headers.get('retry-after') || 30); console.error('wait', r.status, ra); await sleep(ra * 1000); continue; }
    return r.json();
  }
  throw new Error('api failed');
}
// the article titles of the tradition pages (their saved sources start with "Title: ")
function tradTitles() {
  const d = path.join(M, 'traditions', 'src'), out = [];
  if (!fs.existsSync(d)) return out;
  for (const f of fs.readdirSync(d)) {
    const txt = fs.readFileSync(path.join(d, f), 'utf8');
    for (const m of txt.matchAll(/^Title: (.+)$/gm)) out.push([f.replace(/\.txt$/, ''), m[1].trim()]);
  }
  return out;
}

(async () => {
  if (stage === 'links') {
    const lf = path.join(W, 'links.json'), links = J(lf, {});
    const titles = [...new Set(ledger.filter(r => r[6] === 'written' || r[6] === 'entry').map(r => r[1]).concat(tradTitles().map(x => x[1])))];
    const todo = titles.filter(t => !links[t]);
    console.log('titles', titles.length, 'to fetch', todo.length);
    for (let i = 0; i < todo.length; i += 50) {
      const batch = todo.slice(i, i + 50), back = {}, got = {};
      let cont = {};
      for (;;) {
        const j = await api({ action: 'query', prop: 'links', pllimit: 'max', plnamespace: 0, redirects: 1, titles: batch.join('|'), ...cont });
        for (const x of (j.query.normalized || [])) back[x.to] = x.from;
        for (const x of (j.query.redirects || [])) back[x.to] = back[x.from] || x.from;
        for (const p of (j.query.pages || [])) { const t = back[p.title] || p.title; got[t] = (got[t] || []).concat((p.links || []).map(l => l.title)); }
        if (j.continue) cont = j.continue; else break;
        await sleep(300);
      }
      for (const t of batch) links[t] = got[t] || [];
      if (i % 1000 === 0) { fs.writeFileSync(lf, JSON.stringify(links)); console.log(i); }
      await sleep(500);
    }
    fs.writeFileSync(lf, JSON.stringify(links)); console.log('done', Object.keys(links).length);
  } else if (stage === 'count') {
    const links = J(path.join(W, 'links.json'), {});
    // what is already a page or entry: every ledger title (figures, and the skips' titles are kept apart), every entry's
    // confirmed article and every entry name
    const figure = new Set(ledger.filter(r => r[6] !== 'skip').map(r => r[1]));
    const skipped = new Map(ledger.filter(r => r[6] === 'skip').map(r => [r[1], r[7] || '']));
    const entryTitle = new Set(tsv(path.join(R, 'scripts/entry-wikidata.tsv')).map(r => r[1]).filter(Boolean));
    global.window = {}; eval(fs.readFileSync(path.join(R, 'encyclopedia-data.js'), 'utf8') + ';global.ENC=ENCYCLOPEDIA');
    const entryName = new Set(ENC.map(e => fold(e.name)));
    const bySlugTitle = new Map(ledger.map(r => [r[5], r[1]]));
    const out = {};
    const add = (title, page, trad, text) => {
      for (const L of links[title] || []) {
        if (figure.has(L) || entryTitle.has(L) || /^(List|Lists|Index|Outline|Timeline) of /.test(L) || /\(disambiguation\)$/.test(L)) continue;
        const base = L.replace(/ \(.*\)$/, '');
        if (base.length < 3 || entryName.has(fold(base))) continue;
        const esc = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), f0 = esc[0], lc = f0.toLowerCase() !== f0.toUpperCase() ? '[' + f0.toUpperCase() + f0.toLowerCase() + ']' + esc.slice(1) : esc;
        const re = new RegExp('(^|[^\\p{L}])' + lc + '(?![\\p{L}])', 'u');   // the first letter either case: ambrosia, soma
        if (!re.test(text)) continue;
        const o = out[L] = out[L] || { pages: [], trads: {}, skip: skipped.has(L) ? skipped.get(L) || 'skip' : '' };
        if (!o.pages.includes(page)) o.pages.push(page);
        o.trads[trad] = (o.trads[trad] || 0) + 1;
      }
    };
    const dir = path.join(R, 'scripts/myth/src');
    for (const f of fs.readdirSync(dir)) {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), slug = f.replace(/\.json$/, '');
      const text = [j.info, j.summary, j.dyk, ...(j.t || []), ...Object.values(j.facts || {}), ...Object.values(j.sections || {})].join(' ').replace(/<[^>]+>/g, ' ');
      add(bySlugTitle.get(slug) || j.name, slug, j.tradition, text);
    }
    // the tradition pages (profiles of kind mythology in scripts/kinds/src)
    // (the saved sources are not named as the pages are: every page is tested against the links of all of them)
    const tl = '\u0000traditions'; links[tl] = [...new Set(tradTitles().flatMap(([, t]) => links[t] || []))];
    const kd = path.join(R, 'scripts/kinds/src');
    for (const f of fs.readdirSync(kd)) {
      const j = JSON.parse(fs.readFileSync(path.join(kd, f), 'utf8'));
      if (!(j.facts && 'chief' in j.facts && 'afterlife' in j.facts)) continue;   // a tradition page's facts box
      add(tl, 'mythology:' + f.replace(/\.json$/, ''), 'tradition', JSON.stringify(j).replace(/<[^>]+>/g, ' '));
    }
    fs.writeFileSync(path.join(W, 'count.json'), JSON.stringify(out));
    const arr = Object.entries(out);
    console.log('named things', arr.length, '2+ pages', arr.filter(([, o]) => o.pages.length >= 2).length, '5+', arr.filter(([, o]) => o.pages.length >= 5).length);
  } else if (stage === 'canon') {
    // the links are titles as written: resolve each to its article (redirects followed), fold the counts of one article
    // together and drop what is a figure or an entry under its real title (count-raw.json keeps the counts before this)
    const raw = path.join(W, 'count-raw.json'); if (!fs.existsSync(raw)) fs.copyFileSync(path.join(W, 'count.json'), raw);
    const cnt = J(raw, {}), cf = path.join(W, 'canon.json'), canon = J(cf, {});
    // every title: a name linked once as Amrita and once as Amrit is one thing on two pages
    const todo = Object.entries(cnt).filter(([t]) => !(t in canon)).map(([t]) => t);
    console.log('to resolve', todo.length);
    for (let i = 0; i < todo.length; i += 50) {
      const batch = todo.slice(i, i + 50);
      const j = await api({ action: 'query', redirects: 1, titles: batch.join('|') });
      const fwd = {};
      for (const x of (j.query.normalized || [])) fwd[x.from] = x.to;
      for (const x of (j.query.redirects || [])) fwd[x.from] = x.to.replace(/#.*$/, '');
      const missing = new Set((j.query.pages || []).filter(p => p.missing).map(p => p.title));
      for (const t of batch) { let c = t; for (let k = 0; k < 3 && fwd[c]; k++) c = fwd[c]; canon[t] = missing.has(c) ? '' : c; }
      if (i % 1000 === 0) { fs.writeFileSync(cf, JSON.stringify(canon)); console.log(i); }
      await sleep(300);
    }
    fs.writeFileSync(cf, JSON.stringify(canon));
    const figure = new Set(ledger.filter(r => r[6] !== 'skip').map(r => r[1]));
    const skipped = new Map(ledger.filter(r => r[6] === 'skip').map(r => [r[1], r[7] || '']));
    const entryTitle = new Set(tsv(path.join(R, 'scripts/entry-wikidata.tsv')).map(r => r[1]).filter(Boolean));
    global.window = {}; eval(fs.readFileSync(path.join(R, 'encyclopedia-data.js'), 'utf8') + ';global.ENC=ENCYCLOPEDIA');
    const entryName = new Set(ENC.map(e => fold(e.name)));
    const out = {}; let dropped = 0;
    for (const [t, o] of Object.entries(cnt)) {
      if (!(t in canon)) continue;
      const c = canon[t];
      if (!c || figure.has(c) || entryTitle.has(c) || entryName.has(fold(c.replace(/ \(.*\)$/, ''))) || /\(disambiguation\)$|^(List|Lists|Index|Outline|Timeline) of /.test(c)) { dropped++; continue; }
      const n = out[c] = out[c] || { pages: [], trads: {}, skip: skipped.has(c) ? skipped.get(c) || 'skip' : '', as: [] };
      if (t !== c) n.as.push(t);
      for (const p of o.pages) if (!n.pages.includes(p)) n.pages.push(p);
      for (const [k, v] of Object.entries(o.trads)) n.trads[k] = (n.trads[k] || 0) + v;
      if (o.skip && !n.skip) n.skip = o.skip;
    }
    fs.writeFileSync(path.join(W, 'count.json'), JSON.stringify(out));
    console.log('resolved', Object.keys(canon).length, 'dropped as figure/entry/missing', dropped, 'articles', Object.keys(out).length);
  } else if (stage === 'wd') {
    const cnt = J(path.join(W, 'count.json'), {}), wf = path.join(W, 'wd-terms.json'), wd = J(wf, {});
    const todo = Object.entries(cnt).filter(([t, o]) => (o.pages.length >= 2 || o.skip) && (!wd[t] || !('desc' in wd[t]) || (wd[t].q && !wd[t].ed && !wd[t].cls.length))).map(([t]) => t);
    console.log('to look up', todo.length);
    for (let i = 0; i < todo.length; i += 50) {
      const batch = todo.slice(i, i + 50);
      const j = await api({ action: 'query', prop: 'pageprops', ppprop: 'wikibase_item', titles: batch.join('|') });
      const back = {}; for (const x of (j.query.normalized || [])) back[x.to] = x.from;
      const q = {};
      for (const p of (j.query.pages || [])) { const t = back[p.title] || p.title; const it = p.pageprops && p.pageprops.wikibase_item; if (it) q[it] = t; wd[t] = { q: it || '', cls: [], ed: 0, desc: '' }; }
      const ids = Object.keys(q);
      if (ids.length) {
        const u = 'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|sitelinks|descriptions&languages=en&ids=' + ids.join('|');
        let e; for (let t = 0; t < 6; t++) { const r = await fetch(u, { headers: UA }); if (r.ok) { try { e = await r.json(); break; } catch (x) {} } await sleep(20000 * (t + 1)); }
        for (const [id, ent] of Object.entries((e && e.entities) || {})) {
          const t = q[id]; if (!t) continue;
          wd[t].cls = ((ent.claims && ent.claims.P31) || []).map(c => c.mainsnak.datavalue && c.mainsnak.datavalue.value.id).filter(Boolean);
          wd[t].desc = (ent.descriptions && ent.descriptions.en && ent.descriptions.en.value) || '';
          wd[t].ed = Object.keys(ent.sitelinks || {}).filter(k => /wiki$/.test(k) && !/commons|species|meta/.test(k)).length;
        }
      }
      if (i % 500 === 0) { fs.writeFileSync(wf, JSON.stringify(wd)); console.log(i); }
      await sleep(400);
    }
    // the classes' English labels
    const lf = path.join(W, 'class-labels.json'), lab = J(lf, {});
    const cls = [...new Set(Object.values(wd).flatMap(o => o.cls))].filter(c => !lab[c]);
    for (let i = 0; i < cls.length; i += 50) {
      const u = 'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels&languages=en&ids=' + cls.slice(i, i + 50).join('|');
      let e = {}; for (let t = 0; t < 8; t++) { const r = await fetch(u, { headers: UA }); if (r.ok) { try { e = await r.json(); break; } catch (x) {} } await sleep(20000 * (t + 1)); }
      for (const [id, ent] of Object.entries(e.entities || {})) lab[id] = (ent.labels && ent.labels.en && ent.labels.en.value) || id;
      await sleep(400);
    }
    fs.writeFileSync(lf, JSON.stringify(lab)); fs.writeFileSync(wf, JSON.stringify(wd)); console.log('done', Object.keys(wd).length, 'classes', Object.keys(lab).length);
  } else if (stage === 'list') {
    const cnt = J(path.join(W, 'count.json'), {}), wd = J(path.join(W, 'wd-terms.json'), {}), lab = J(path.join(W, 'class-labels.json'), {});
    // kinds.tsv (the editor's): class label TAB kind (event, place, object, being, group, term, text, person, x = not wanted)
    const kinds = new Map(tsv(path.join(R, 'scripts/myth/kinds.tsv')).map(r => [r[0], r[1]]));
    const rows = [], unmapped = {};
    for (const [t, o] of Object.entries(cnt)) {
      const w = wd[t]; if (!w) continue;
      const cl = w.cls.map(c => lab[c] || c);
      const ks = [...new Set(cl.map(c => kinds.get(c)).filter(Boolean))];
      if (!ks.length) for (const c of cl) unmapped[c] = (unmapped[c] || 0) + o.pages.length;
      const trad = Object.entries(o.trads).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', ');
      rows.push([trad, t, ks.join('|') || '?', o.pages.length, w.ed, cl.join('|'), o.skip, o.pages.slice(0, 6).join(' '), (w.desc || '').replace(/\t/g, ' ')]);
    }
    rows.sort((a, b) => b[3] - a[3]);
    fs.writeFileSync(path.join(W, 'cands.tsv'), '# traditions\ttitle\tkind\tpages\teditions\tclasses\tledger skip\tpages naming it\tdescription\n' + rows.map(r => r.join('\t')).join('\n') + '\n');
    const u = Object.entries(unmapped).sort((a, b) => b[1] - a[1]);
    fs.writeFileSync(path.join(W, 'unmapped.tsv'), u.map(([c, n]) => n + '\t' + c).join('\n') + '\n');
    const byK = {}; for (const r of rows) for (const k of r[2].split('|')) byK[k] = (byK[k] || 0) + 1;
    console.log('candidates', rows.length, byK, 'unmapped classes', u.length);
  } else console.log('stages: links, count, wd, list');
})();
