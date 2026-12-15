// The Mythology section's ledger (13 Dec 2026; plan: every god, demigod and divine being of every tradition that has its own
// English Wikipedia article). Stage by stage, each cached in %LOCALAPPDATA%\epoch-tools\myth\:
//   node scripts/myth/harvest.js wd        Wikidata: every item that is a deity (Q178885 and its subclasses) or a
//                                          mythological Greek character (Q22988604), with an English article: wd.json
//   node scripts/myth/harvest.js classes   the classes found, with counts, for the editor to map to traditions (classes.tsv)
//   node scripts/myth/harvest.js cats      the English categories of every article (cats.json; 50 titles a request)
//   node scripts/myth/harvest.js crawl [--skip=greek]  walks the categories of crawl-roots.tsv (crawl-members.json)
//   node scripts/myth/harvest.js crawlwd   the walked articles Wikidata lacks: items, editions, classes (crawl.json)
//   node scripts/myth/harvest.js ledger    assigns each figure a tradition (scripts/myth/classes-map.tsv first, then the
//                                          article's categories by scripts/myth/traditions.tsv) and writes
//                                          scripts/myth/ledger.tsv; prints what is left unassigned
// Fictional deities (classes or narrative universes of fiction: games, novels, comics) are left out.
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), W = path.join(process.env.LOCALAPPDATA || '', 'epoch-tools', 'myth');
fs.mkdirSync(W, { recursive: true });
const UA = { 'User-Agent': 'EpochInstitute/1.0 (the-epoch-institute.org)' }, sleep = ms => new Promise(r => setTimeout(r, ms));
const stage = process.argv[2];
const tsv = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t')) : [];

async function sparql(q) {
  for (let t = 0; t < 4; t++) {
    const r = await fetch('https://query.wikidata.org/sparql?query=' + encodeURIComponent(q), { headers: { ...UA, Accept: 'application/sparql-results+json' } });
    if (r.ok) return (await r.json()).results.bindings;
    console.error('sparql', r.status); await sleep(20000);
  }
  throw new Error('sparql failed');
}

(async () => {
  if (stage === 'wd') {
    const roots = ['Q178885', 'Q22988604', 'Q4271324'];   // deity, mythological Greek character, and (since 13 Dec 2026) mythical character, which other traditions' figures fall under
    const out = {};
    for (const root of roots) {
      const rows = await sparql(`SELECT ?item ?title ?links (GROUP_CONCAT(DISTINCT ?cl; separator="|") AS ?cls) (GROUP_CONCAT(DISTINCT ?clLabel; separator="|") AS ?clsL) (GROUP_CONCAT(DISTINCT ?uLabel; separator="|") AS ?univ) WHERE {
        ?item wdt:P31/wdt:P279* wd:${root} .
        ?art schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?title .
        ?item wikibase:sitelinks ?links .
        ?item wdt:P31 ?cl . ?cl rdfs:label ?clLabel . FILTER(LANG(?clLabel) = "en")
        OPTIONAL { ?item wdt:P1080 ?u . ?u rdfs:label ?uLabel . FILTER(LANG(?uLabel) = "en") }
      } GROUP BY ?item ?title ?links`);
      for (const b of rows) {
        const q = b.item.value.split('/').pop();
        const o = out[q] || { q, title: b.title.value, links: +b.links.value, cls: [], univ: [], roots: [] };
        for (const c of (b.clsL.value || '').split('|')) if (c && !o.cls.includes(c)) o.cls.push(c);
        for (const u of (b.univ ? b.univ.value : '').split('|')) if (u && !o.univ.includes(u)) o.univ.push(u);
        o.roots.push(root); out[q] = o;
      }
      console.log(root, rows.length);
      await sleep(5000);
    }
    fs.writeFileSync(path.join(W, 'wd.json'), JSON.stringify(out));
    console.log('items', Object.keys(out).length);
  } else if (stage === 'classes') {
    const wd = JSON.parse(fs.readFileSync(path.join(W, 'wd.json'), 'utf8')), n = {};
    for (const o of Object.values(wd)) for (const c of o.cls) n[c] = (n[c] || 0) + 1;
    const L = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([c, k]) => k + '\t' + c);
    fs.writeFileSync(path.join(W, 'classes.tsv'), L.join('\n') + '\n'); console.log(L.length + ' classes; top:\n' + L.slice(0, 80).join('\n'));
  } else if (stage === 'cats') {
    const wd = JSON.parse(fs.readFileSync(path.join(W, 'wd.json'), 'utf8')), cf = path.join(W, 'cats.json');
    const cats = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf, 'utf8')) : {};
    const todo = Object.values(wd).map(o => o.title).filter(t => !cats[t]);
    console.log('to fetch', todo.length);
    for (let i = 0; i < todo.length; i += 50) {
      const batch = todo.slice(i, i + 50);
      let cont = {}, done = false;
      while (!done) {
        const u = 'https://en.wikipedia.org/w/api.php?action=query&format=json&prop=categories&cllimit=max&clshow=!hidden&redirects=1&titles=' + encodeURIComponent(batch.join('|')) + Object.entries(cont).map(([k, v]) => '&' + k + '=' + encodeURIComponent(v)).join('');
        const r = await fetch(u, { headers: UA }); if (r.status === 429) { await sleep(30000); continue; }
        const j = await r.json(); const back = {};
        for (const x of (j.query.normalized || [])) back[x.to] = x.from;
        for (const x of (j.query.redirects || [])) back[x.to] = back[x.from] || x.from;
        for (const p of Object.values(j.query.pages || {})) { const t = back[p.title] || p.title; cats[t] = (cats[t] || []).concat((p.categories || []).map(c => c.title.replace('Category:', ''))); }
        if (j.continue) cont = j.continue; else done = true;
      }
      for (const t of batch) if (!cats[t]) cats[t] = [];
      if (i % 500 === 0) { fs.writeFileSync(cf, JSON.stringify(cats)); console.log(i); }
      await sleep(600);
    }
    fs.writeFileSync(cf, JSON.stringify(cats)); console.log('done', Object.keys(cats).length);
  } else if (stage === 'crawl') {
    // Wikipedia's own category trees (13 Dec 2026: Wikidata's classes miss figures such as Utnapishtim and Humbaba). The
    // categories walked are crawl-roots.tsv (tradition, category): those whose known members are mostly one tradition's
    // figures. Every article in them is kept with the tradition; resumable (crawl-members.json).
    const skip = new Set(((process.argv.find(a => a.startsWith('--skip=')) || '').slice(7)).split(',').filter(Boolean));
    const mf = path.join(W, 'crawl-members.json'), M = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : { done: [], pages: {} };
    const done = new Set(M.done), roots = tsv(path.join(W, 'crawl-roots.tsv')).filter(r => !skip.has(r[0]) && !done.has(r[1]));
    console.log('categories to walk', roots.length);
    let k = 0;
    for (const [t, cat] of roots) {
      let cont = '';
      for (;;) {
        const u = 'https://en.wikipedia.org/w/api.php?action=query&format=json&list=categorymembers&cmtype=page&cmnamespace=0&cmlimit=500&cmtitle=' + encodeURIComponent('Category:' + cat) + cont;
        const r = await fetch(u, { headers: UA }); if (r.status === 429) { await sleep(20000); continue; }
        const j = await r.json();
        for (const p of (j.query ? j.query.categorymembers : [])) { const o = M.pages[p.title] || (M.pages[p.title] = { t: {}, c: [] }); o.t[t] = (o.t[t] || 0) + 1; if (o.c.length < 6) o.c.push(cat); }
        if (j.continue) cont = '&cmcontinue=' + encodeURIComponent(j.continue.cmcontinue); else break;
      }
      M.done.push(cat);
      if (++k % 25 === 0) { fs.writeFileSync(mf, JSON.stringify(M)); console.log(k, Object.keys(M.pages).length); }
      await sleep(400);
    }
    fs.writeFileSync(mf, JSON.stringify(M)); console.log('done', Object.keys(M.pages).length, 'articles');
  } else if (stage === 'crawlwd') {
    // the crawled articles Wikidata's harvest lacks: their items, editions and classes (crawl.json)
    const wd = JSON.parse(fs.readFileSync(path.join(W, 'wd.json'), 'utf8')), M = JSON.parse(fs.readFileSync(path.join(W, 'crawl-members.json'), 'utf8'));
    const cf = path.join(W, 'crawl.json'), C = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf, 'utf8')) : {};
    for (const r of tsv(path.join(__dirname, 'ledger-add.tsv'))) if (!M.pages[r[0]]) M.pages[r[0]] = { t: { [r[1]]: 99 }, c: [] };
    const have = new Set(Object.values(wd).map(o => o.title).concat(Object.values(C).map(o => o.title)));
    const todo = Object.keys(M.pages).filter(t => !have.has(t) && !/^(List|Lists|Index|Outline|Timeline) of /.test(t));
    console.log('to look up', todo.length);
    const get = async u => { for (;;) { const r = await fetch(u, { headers: UA }); if (r.status === 429) { await sleep(20000); continue; } return r.json(); } };
    for (let i = 0; i < todo.length; i += 50) {
      const batch = todo.slice(i, i + 50);
      const j = await get('https://en.wikipedia.org/w/api.php?action=query&format=json&prop=pageprops&ppprop=wikibase_item&redirects=1&titles=' + encodeURIComponent(batch.join('|')));
      const back = {}; for (const x of (j.query.normalized || [])) back[x.to] = x.from; for (const x of (j.query.redirects || [])) back[x.to] = back[x.from] || x.from;
      const qs = {}; for (const p of Object.values(j.query.pages || {})) if (p.pageprops && p.pageprops.wikibase_item) qs[p.pageprops.wikibase_item] = { title: p.title, from: back[p.title] || p.title };
      const ids = Object.keys(qs).filter(q => !wd[q] && !C[q]);
      if (ids.length) {
        const e = await get('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks|claims&ids=' + ids.join('|'));
        const cl = {};
        for (const q of ids) { const x = e.entities[q]; if (!x) continue; cl[q] = ((x.claims || {}).P31 || []).map(s => s.mainsnak.datavalue && s.mainsnak.datavalue.value.id).filter(Boolean); qs[q].links = Object.keys(x.sitelinks || {}).length; }
        const need = [...new Set(Object.values(cl).flat())], lab = {};
        for (let a = 0; a < need.length; a += 50) { const l = await get('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels&languages=en&ids=' + need.slice(a, a + 50).join('|')); for (const [id, x] of Object.entries(l.entities || {})) lab[id] = x.labels && x.labels.en ? x.labels.en.value : id; }
        for (const q of ids) { const m = M.pages[qs[q].from] || M.pages[qs[q].title] || { t: {}, c: [] }; C[q] = { q, title: qs[q].title, links: qs[q].links || 0, cls: (cl[q] || []).map(c => lab[c] || c), univ: [], roots: ['crawl'], trad: (Object.entries(m.t).sort((a, b) => b[1] - a[1])[0] || [''])[0], ccats: m.c }; }
      }
      if (i % 500 === 0) { fs.writeFileSync(cf, JSON.stringify(C)); console.log(i, Object.keys(C).length); }
      await sleep(500);
    }
    fs.writeFileSync(cf, JSON.stringify(C)); console.log('done', Object.keys(C).length);
  } else if (stage === 'ledger') {
    const wd = JSON.parse(fs.readFileSync(path.join(W, 'wd.json'), 'utf8')), cats = JSON.parse(fs.readFileSync(path.join(W, 'cats.json'), 'utf8'));
    const cmap = {}; for (const r of tsv(path.join(__dirname, 'classes-map.tsv'))) cmap[r[0]] = r[1];   // class label -> tradition | "x" (left out)
    const trad = tsv(path.join(__dirname, 'traditions.tsv')).map(r => ({ id: r[0], name: r[1], re: new RegExp(r[2], 'i') }));
    const FICTION = /fictional|Touhou|Dungeons|Marvel|DC |Warhammer|Tolkien|Middle-earth|Forgotten Realms|Pokémon|anime|manga|video game|novel|comic/i;
    const old = {}; for (const r of tsv(path.join(__dirname, 'ledger.tsv'))) old[r[2]] = r;   // keep states
    const man = {}; for (const r of tsv(path.join(__dirname, 'ledger-manual.tsv'))) man[r[0]] = r[1];   // the editor's, wins
    const added = new Set(); for (const r of tsv(path.join(__dirname, 'ledger-add.tsv'))) { man[r[0]] = r[1]; added.add(r[0]); }   // titles the editor adds
    const rows = [], un = [], out = [];
    // the articles the category walk found and Wikidata's harvest lacks (crawl.json): kept where one of their classes is a
    // being's (a class some harvested figure has, or a word for a being); the rest are listed in crawl-rejected.tsv
    const cfile = path.join(W, 'crawl.json'), crawl = fs.existsSync(cfile) ? Object.values(JSON.parse(fs.readFileSync(cfile, 'utf8'))) : [];
    const BEING = new Set(Object.values(wd).flatMap(o => o.cls)); BEING.delete('human'); BEING.delete('literary character');
    const BEINGW = /deity|god|spirit|character|hero|giant|demon|nymph|creature|being|legendary|mytholog|mythic|kami|loa|orisha|avatar|monster|dragon|serpent|fairy|ghost|yōkai|jötunn/i;
    // a figure's class (a word for a being), and classes that are no figure (works, names, places, ideas, rites): an item
    // whose classes name no being and some non-figure is not a figure, and a walked article must name a being
    const FIG = /deity|\bgods?\b|demigod|goddess|spirit|character|hero|giant|demon|nymph|creature|being|kami|loa\b|orisha|avatar|monster|dragon|serpent|fairy|ghost|yōkai|jötunn|titan|immortal|personification|naiad|centaur|satyr|daemon|dharmapala|\bshen\b|rishi|legendary figure|progenitor|bodhisattva|buddha|\bdevi\b|bogatyr|matrika|\baeon|archon|yazata|asura|deva\b|apsara|yaksha|naga|elf|dwarf|troll|giantess|valkyrie|norn|\bmuses?\b|fury|siren|gorgon|harpy|cyclops|witch|deities|humanoid|rakshasa|thurs\b|ennead|class of fictional entities|uthra|jinn|yaoguai|oni\b|mythical people|mythical entity|class of mythological entities|humanoid species|legendary (human )?figure|trickster|ancestor|culture hero|monarch|king|queen|prince|horse|bird|dog|wolf|snake|animal/i;
    const NONFIG = /literary work|written work|fairy tale|given name|family name|religious concept|\bconcept\b|location|ritual|\blegend\b|urban legend|^word$|^title$|symbol|sculpture|pantheon|mythology by|group of mythologies|^clan$|ethnic group|type of dance|practice|mountain|object|museum|weapon|sword|ship|tree|forest|bridge|festival|temple|text|poem|epic|manuscript|scripture|book|story|tale|myth$|motif|^aspect$|^epithet$/i;
    const fig = c => FIG.test(c) && !NONFIG.test(c), figure = cls => cls.some(fig) || !cls.some(c => NONFIG.test(c));
    const OLDC = /myth|legend|deity|\bgod|goddess|immortal|folklore|spirit|demon|yaoguai/i, MYTHCAT = /mytholog|Journey to the West|Investiture of the Gods|deities|\bgods\b|goddesses/i;
    const MODERN = /comics|manga|anime|animated|film character|television series character|superhero|video game/i;
    const ARTH = /Arthurian|Matter of Britain|Knights of the Round Table|Jack the Giant Killer/i, CELT = /Welsh myth|Legendary Welsh|Welsh folklore|Mabinogi|Celtic (gods|goddesses|deities)|Irish myth/i;
    const catsOf = o => (cats[o.title] || o.ccats || []).join(' | ');
    const keepC = [], rej = [];
    for (const o of crawl) { if (wd[o.q]) continue; (added.has(o.title) || o.cls.some(fig) || (o.cls.some(c => /existence is disputed|fictional human|legendary/.test(c)) && (/myth|folklore|deities|epic|Ramayana|Mahabharata|Shahnameh|heroes/i.test((o.ccats || []).join(' ')) && !/kings|monarchs|rulers|Arthurian|chieftains|Beowulf|saints/i.test((o.ccats || []).join(' ')))) ? keepC : rej).push(o); }
    fs.writeFileSync(path.join(W, 'crawl-rejected.tsv'), rej.sort((a, b) => b.links - a.links).map(o => [o.trad, o.title, o.links, o.cls.join('|'), (o.ccats || []).join(' | ')].join('\t')).join('\n') + '\n');
    for (const o of [...Object.values(wd), ...keepC]) {
      // a class that names a tradition wins (Baal is also a "biblical character"); only an item that nothing places in a
      // tradition is left out for a fiction or "x" class
      let t = man[o.title] || null;
      // a figure the editor or a writer skipped keeps its ledger row and its reason (the record of completeness)
      if (t === 'x') { const p = old[o.q]; if (p && p[6] === 'skip') { const row = [p[0], o.title, o.q, o.links, o.cls.join('|'), 'skip']; if (p[7]) row.push(p[7]); row.keep = p[5]; rows.push(row); } else out.push(o); continue; }
      // modern fiction (comics, anime, films) is never a figure; nor the Arthurian romances' and fairy tales' characters, which
      // are literature, unless a category places them in Welsh or Irish mythology
      if (!t && ((o.cls.some(c => MODERN.test(c)) && !o.cls.some(c => OLDC.test(c)) && !MYTHCAT.test(catsOf(o))) || (ARTH.test(catsOf(o)) && !CELT.test(catsOf(o))))) { o.univ = [...o.univ, 'literature, not mythology']; out.push(o); continue; }
      if (!t && !figure(o.cls) && !(old[o.q] && old[o.q][6] && old[o.q][6] !== 'open')) { o.univ = [...o.univ, 'not a figure']; out.push(o); continue; }
      if (!t) for (const c of o.cls) if (cmap[c] && cmap[c] !== 'x' && cmap[c] !== '-') { t = cmap[c]; break; }
      if (!t && ((!o.trad && o.cls.some(c => FICTION.test(c) || cmap[c] === 'x')) || o.univ.some(u => FICTION.test(u)))) { out.push(o); continue; }
      // a tradition's categories win over the "x" row ("Fictional Vikings" files Sigurd, "Heroes in Norse myths" places him)
      if (!t) { const cs = (cats[o.title] || o.ccats || []).join(' | '); for (const x of trad) if (x.id !== 'x' && x.re.test(cs)) { t = x.id; break; } if (!t && !o.trad && trad.some(x => x.id === 'x' && x.re.test(cs))) t = 'x'; }
      if (!t && o.trad) t = o.trad;   // a walked category's tradition
      if (t === 'x') { out.push(o); continue; }   // the categories place it among Abrahamic or modern constructs (traditions.tsv row x)
      if (!t) { un.push(o); continue; }
      const prev = old[o.q];
      const row = [t, o.title, o.q, o.links, o.cls.join('|'), prev ? prev[6] || prev[5] : 'open']; if (prev && prev[7]) row.push(prev[7]);
      if (prev && prev[6] && prev[6] !== 'open') row.keep = prev[5];   // a page made keeps its address, whatever is added later
      rows.push(row);
    }
    rows.sort((a, b) => a[0].localeCompare(b[0]) || b[3] - a[3]);
    // the page's address: the title without its bracket ("Mars (mythology)" is mars), the tradition added where two figures share one
    const toSlug0 = new Function(fs.readFileSync(path.join(R, 'shared-data.js'), 'utf8').replace(/^const /gm, 'var ') + ';return toSlug')();
    // letters toSlug drops (it keeps only what NFD folds to a-z): written out first, so Óðr is odr, not o-r
    const LET = { 'ð': 'd', 'Ð': 'D', 'þ': 'th', 'Þ': 'Th', 'æ': 'ae', 'Æ': 'Ae', 'ø': 'o', 'Ø': 'O', 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ħ': 'h', 'ß': 'ss', 'œ': 'oe', 'Œ': 'Oe', 'ı': 'i' };
    const toSlug = t => toSlug0(String(t).replace(/[ðÐþÞæÆøØłŁđĐħßœŒı]/g, c => LET[c]));
    const base = r => toSlug(r[1].replace(/\s*\([^)]*\)\s*$/, '')) || toSlug(r[1]), cnt = {};
    for (const r of rows) cnt[base(r)] = (cnt[base(r)] || 0) + 1;
    // the editor's fixed addresses (ledger-slugs.tsv: title TAB slug), for a figure whose plain name is another entry's
    // (the god Elagabalus is elagabal: /encyclopedia/elagabalus is the emperor)
    const fixed = {}; const fsl = path.join(__dirname, 'ledger-slugs.tsv');
    if (fs.existsSync(fsl)) for (const l of fs.readFileSync(fsl, 'utf8').split(/\r?\n/)) { const c = l.split('\t'); if (c[0] && c[1] && c[0][0] !== '#') fixed[c[0]] = c[1]; }
    for (const r of rows) if (fixed[r[1]] && !r.keep) r.keep = fixed[r[1]];
    const used = new Set(rows.filter(r => r.keep).map(r => r.keep));
    // of figures sharing a name, the best known keeps the plain address; the others take their article's bracket
    // ("Achilles (son of Zeus)" is achilles-son-of-zeus), and the tradition only if that still collides
    const top = {}; for (const r of rows) { const b = base(r); if (!top[b] || +r[3] > +top[b][3]) top[b] = r; }
    for (const r of rows) { if (r.keep) { r.splice(5, 0, r.keep); continue; } const b = base(r); let sl = (cnt[b] === 1 || top[b] === r) ? b : toSlug(r[1]); if (sl === b && top[b] !== r) sl = b + '-' + r[0]; let k = sl, i = 2; while (used.has(k)) k = sl + '-' + i++; used.add(k); r.splice(5, 0, k); }
    fs.writeFileSync(path.join(__dirname, 'ledger.tsv'), '# tradition\tWikipedia title\tWikidata item\teditions\tWikidata classes\tslug (/god/<slug>)\tstate (open, written, entry, skip, held)\n' + rows.map(r => r.join('\t')).join('\n') + '\n');
    fs.writeFileSync(path.join(W, 'unassigned.tsv'), un.sort((a, b) => b.links - a.links).map(o => [o.title, o.q, o.links, o.cls.join('|'), (cats[o.title] || []).slice(0, 8).join(' | ')].join('\t')).join('\n') + '\n');
    fs.writeFileSync(path.join(W, 'left-out.tsv'), out.map(o => [o.title, o.q, o.cls.join('|'), o.univ.join('|')].join('\t')).join('\n') + '\n');
    const by = {}; for (const r of rows) by[r[0]] = (by[r[0]] || 0) + 1;
    console.log('ledger', rows.length, 'unassigned', un.length, 'left out (fiction or mapped x)', out.length);
    console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '));
  } else console.log('stages: wd | classes | cats | ledger');
})().catch(e => { console.error(e); process.exit(1); });
