// The picture credits and licences, in one place (6 Dec 2026; the user: "Remove CC0 or any credit symbols explicitly.
// Generally credit them somewhere else", choosing one credits page over credits under the pictures). No page of the
// site prints a credit or a licence label under a picture any more; every footer links "Picture credits", which on an
// entry or state page goes straight to its own picture's line (shared-nav.js creditsHref). This tool writes:
//   /credits/            what comes from where: maps, data, texts, fonts, code, the emblems; and the lists below
//   /credits/a … /z, /credits/other   every picture of the encyclopedia (e-<slug>) and of the state pages (s-<id>),
//                        by the first letter of its address: the name, the author, the licence and its Commons page
//   /credits/ladders     the rank pictures of the social ladders that are no entry's (scripts/society-pictures.tsv)
//   /credits/texts       the editions of the speeches, songs and quotations, with their translators and licences
// Every other picture on the site (profiles' sections, "Did you know?", games, the home page, Kids stories, posters) is
// an encyclopedia entry's picture, listed under the entry's name. The pages are noindex and in no sitemap. The head and
// foot are those of the built /encyclopedia/wars (as make-kind-indexes.js). build-pages.ps1 runs this after the entry
// pages; run it yourself after pictures change without a build.
//   node scripts/tools/make-credits.js [--check]
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dec = s => String(s || '').replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const ev = (file, name) => new Function(read(file).replace(/^\s*const /gm, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return ' + name)();
const SITE = 'https://the-epoch-institute.org', CHECK = process.argv.includes('--check');
const fmt = n => n.toLocaleString('en-GB');

// a licence, linked to its text where it is a Creative Commons licence
function lic(l) {
  l = dec(l).trim(); if (!l) return 'licence not recorded';
  let m = l.match(/^CC0\b/i);
  if (m) return '<a href="https://creativecommons.org/publicdomain/zero/1.0/" rel="noopener">' + esc(l) + '</a>';
  m = l.match(/^CC[ -]BY((?:-(?:SA|NC|ND))*)[ -](\d\.\d)/i);
  if (m) return '<a href="https://creativecommons.org/licenses/by' + m[1].toLowerCase() + '/' + m[2] + '/" rel="noopener">' + esc(l) + '</a>';
  return esc(l);
}
const row = (id, name, href, artist, licence, source) => '<li id="' + id + '">' + (href ? '<a href="' + href + '">' + esc(name) + '</a>' : '<b>' + esc(name) + '</b>') + ' ' +
  '<span class="cr-d">' + esc(dec(artist) || 'Unknown author') + ' · ' + lic(licence) + (source ? ' · <a href="' + esc(source) + '" rel="noopener">source</a>' : '') + '</span></li>';
const letterOf = s => { const c = String(s).charAt(0).toLowerCase(); return c >= 'a' && c <= 'z' ? c : 'other'; };
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('').concat('other');

// ── the pictures ──
const ENC = ev('encyclopedia-data.js', 'ENCYCLOPEDIA');
const ents = ENC.filter(e => e.img && fs.existsSync(path.join(R, e.img.replace(/^\//, ''))));
const POL = JSON.parse(read('data/polities.json')), PNAME = new Map(POL.nodes.map(n => [n.id, n.n]));
const states = [];
for (const f of fs.readdirSync(path.join(R, 'data/states')).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(read('data/states/' + f));
  for (const [id, v] of Object.entries(d)) if (v.img && fs.existsSync(path.join(R, v.img.replace(/^\//, ''))) && PNAME.has(id)) states.push({ id, name: PNAME.get(id), cr: v.cr || {} });
}
const byL = {}; for (const L of LETTERS) byL[L] = { e: [], s: [] };
for (const e of ents) byL[letterOf(e.slug)].e.push(e);
for (const s of states) byL[letterOf(s.id)].s.push(s);
const cmp = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });

// the ladders' own rank pictures
const SOCNAME = {};
for (const f of fs.readdirSync(path.join(R, 'scripts/societies')).filter(f => f.endsWith('.txt'))) { const m = read('scripts/societies/' + f).match(/^name:\s*(.+)$/m); if (m) SOCNAME[f.replace(/\.txt$/, '')] = m[1].trim(); }
const socRows = read('scripts/society-pictures.tsv').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.split('\t'))
  .filter(c => c.length >= 6 && c[3] && fs.existsSync(path.join(R, 'images/societies/' + c[0] + '-' + c[1] + '.jpg')));

// ── the texts ──
const SPEECHES = ev('speeches-data.js', 'SPEECHES'), SPT = new Map(SPEECHES.map(s => [s.slug, s]));
const speechRows = [];
for (const f of fs.readdirSync(path.join(R, 'data/speech-texts')).filter(f => f.endsWith('.json')).sort()) {
  const t = JSON.parse(read('data/speech-texts/' + f)), slug = f.replace(/\.json$/, ''), s = SPT.get(slug); if (!s) continue;
  speechRows.push('<li><span class="cr-n"><a href="/speeches/' + slug + '">' + esc(s.title) + '</a></span> <span class="cr-d">' + (t.url ? '<a href="' + esc(t.url) + '" rel="noopener">' + esc(t.source || 'source') + '</a>' : esc(t.source || '')) +
    (t.credit ? ', ' + esc(t.credit) : '') + '. ' + esc(t.licence || '') + '</span></li>');
}
const SONGS = JSON.parse(read('scripts/songs/songs.json')), SGT = new Map(SONGS.map(s => [s.slug, s]));
const PART = { orig: 'Original', rom: 'Romanized', en: 'English' }, songRows = [];
for (const s of SONGS.slice().sort((a, b) => a.title.localeCompare(b.title))) {
  const f = path.join(R, 'data/song-texts', s.slug + '.json'); if (!fs.existsSync(f)) continue;
  const t = JSON.parse(fs.readFileSync(f, 'utf8')), bits = [];
  for (const k of ['orig', 'rom', 'en']) {
    const p = t.parts && t.parts[k]; if (!p) continue;
    if (p.own) { bits.push(PART[k] + ': the Institute’s own'); continue; }
    const l = String(p.licence || ''), lab = /^CC/.test(l) ? lic(l) : /United States/.test(s.status || '') ? 'public domain in the United States' : 'public domain';
    bits.push(PART[k] + ': ' + esc(p.credit || '') + ', from ' + (p.url ? '<a href="' + esc(p.url) + '" rel="noopener">' + esc(p.source || 'source') + '</a>' : esc(p.source || '')) + '; ' + lab);
  }
  if (bits.length) songRows.push('<li><span class="cr-n"><a href="/songs/' + s.slug + '">' + esc(s.title) + '</a></span> <span class="cr-d">' + bits.join('. ') + '.</span></li>');
}
const quoteWorks = new Map();
for (const file of ['data/quotes.json', 'data/quotes-words.json']) {
  if (!fs.existsSync(path.join(R, file))) continue;
  for (const q of JSON.parse(read(file))) {
    const k = [q.work, q.credit, q.source, q.licence].join('|'); if (quoteWorks.has(k)) continue;
    quoteWorks.set(k, '<li><span class="cr-n">' + esc(q.work || '') + '</span> <span class="cr-d">' + (q.credit ? esc(q.credit) + '; ' : '') + (q.url ? '<a href="' + esc(q.url) + '" rel="noopener">' + esc(q.source || 'source') + '</a>' : esc(q.source || '')) + (q.licence ? ' · ' + lic(q.licence) : '') + '</span></li>');
  }
}

// ── the pages ──
const T = read('encyclopedia/wars'), h1 = T.indexOf('</head>'), m0 = T.indexOf('<main'), m1 = T.indexOf('</main>');
if (h1 < 0 || m0 < 0 || m1 < 0) throw new Error('encyclopedia/wars is not built');
const head0 = T.slice(0, h1), tail = T.slice(m1);
const oldTitle = (head0.match(/<title>([^<]*)<\/title>/) || [])[1], oldDesc = (head0.match(/<meta name="description" content="([^"]*)">/) || [])[1];
if (!oldTitle || !oldDesc) throw new Error('title or description of the template not found');
function page(rel, h, title, description, crumbs, body) {
  const url = SITE + '/credits/' + rel;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }].concat(rel ? [{ '@type': 'ListItem', position: 2, name: 'Picture credits', item: SITE + '/credits/' }, { '@type': 'ListItem', position: 3, name: h, item: url }] : [{ '@type': 'ListItem', position: 2, name: 'Picture credits', item: url }]) },
    { '@type': 'WebPage', name: title, description, url, isPartOf: { '@type': 'WebSite', name: 'The Epoch Institute', url: SITE + '/' } }] };
  const head = head0.split(esc(oldTitle)).join(esc(title)).split(oldTitle).join(esc(title)).split(oldDesc).join(esc(description))
    .split(SITE + '/encyclopedia/wars').join(url)
    .replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex, follow">')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>');
  if (head.includes('Wars of History') || !head.includes('<link rel="canonical" href="' + url + '">') || !head.includes('noindex')) throw new Error(rel + ': the head still holds the template\'s words');
  const main = '<main id="main" class="enc-page ref-page cr-page" data-no-toc>\n<div class="enc-wrap">\n' +
    '<nav class="ref-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li>' + (rel ? '<li><a href="/credits/">Picture credits</a></li>' : '') + '<li aria-current="page">' + esc(crumbs) + '</li></ol></nav>\n' + body + '\n</div>\n';
  return head + '</head>\n<body data-nav="about">\n\n\n' + main + tail;
}
const nav = (here) => '<nav class="ref-letters cr-letters" aria-label="Pictures by letter">' + LETTERS.map(L => L === here ? '<span aria-current="page">' + (L === 'other' ? '0–9' : L.toUpperCase()) + '</span>' : '<a href="/credits/' + L + '">' + (L === 'other' ? '0–9' : L.toUpperCase()) + '</a>').join('') + '</nav>\n';
const out = {};
for (const L of LETTERS) {
  const e = byL[L].e.sort((a, b) => a.slug < b.slug ? -1 : 1), s = byL[L].s.sort((a, b) => a.id < b.id ? -1 : 1), lab = L === 'other' ? '0–9' : L.toUpperCase();
  const h = 'Picture credits: ' + lab;
  out[L] = page(L, h, h + ' — The Epoch Institute', 'Authors, licences and sources of the pictures of the encyclopedia entries and state pages whose address begins with ' + (L === 'other' ? 'a number' : lab) + '.', lab,
    '<header class="ref-head"><h1 class="research-title">' + esc(h) + '</h1><p class="ref-lede">The ' + fmt(e.length + s.length) + ' pictures of the encyclopedia entries and state pages whose address begins with ' + (L === 'other' ? 'a number' : '“' + lab + '”') +
    ', each with its author, its licence and its page on Wikimedia Commons. A picture shown elsewhere on the site (a profile, a game, the home page) is the picture of the entry of the same name.</p></header>\n' + nav(L) +
    (e.length ? '<section class="ref-group"><h2>Encyclopedia <span class="n">' + fmt(e.length) + '</span></h2><ul class="cr-list">' + e.map(x => row('e-' + x.slug, x.name, '/encyclopedia/' + x.slug, (x.credit || {}).artist, (x.credit || {}).licence, (x.credit || {}).source)).join('') + '</ul></section>\n' : '') +
    (s.length ? '<section class="ref-group"><h2>States <span class="n">' + fmt(s.length) + '</span></h2><ul class="cr-list">' + s.map(x => row('s-' + x.id, x.name, '/state/' + x.id, x.cr.a, x.cr.l, x.cr.s)).join('') + '</ul></section>\n' : ''));
}
const socBy = {}; for (const c of socRows) (socBy[c[0]] = socBy[c[0]] || []).push(c);
out.ladders = page('ladders', 'Picture credits: the social ladders', 'Picture Credits: the Social Ladders — The Epoch Institute', 'Authors, licences and sources of the pictures of the ranks of the social ladders that are no encyclopedia entry’s picture.', 'Social ladders',
  '<header class="ref-head"><h1 class="research-title">Picture credits: the social ladders</h1><p class="ref-lede">The ' + fmt(socRows.length) + ' pictures of ranks on the <a href="/societies/">social ladders</a> (and in Order the Ranks) that are not an encyclopedia entry’s picture, cropped by the Institute from the files named. The other ranks show their entry’s picture, credited under <a href="/credits/a">A to Z</a>.</p></header>\n' +
  Object.keys(socBy).sort((a, b) => (SOCNAME[a] || a).localeCompare(SOCNAME[b] || b)).map(k => '<section class="ref-group" id="' + k + '"><h2><a href="/societies/' + k + '">' + esc(SOCNAME[k] || k) + '</a></h2><ul class="cr-list">' +
    socBy[k].sort((a, b) => a[1] - b[1]).map(c => row('r-' + k + '-' + c[1], c[2], '', c[4], c[5], 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(c[3].replace(/ /g, '_')))).join('') + '</ul></section>').join('\n'));
out.texts = page('texts', 'Credits: speeches, songs and quotations', 'Credits: Speeches, Songs and Quotations — The Epoch Institute', 'The editions the Institute prints its speeches, song texts and quotations from, with their translators and licences.', 'Texts',
  '<header class="ref-head"><h1 class="research-title">Credits: speeches, songs and quotations</h1><p class="ref-lede">The words of speeches, songs and quotations are never typed: they are imported from the editions below, which each page names and links beside the words. Here are those editions with their translators and licences.</p></header>\n' +
  '<section class="ref-group" id="speeches"><h2>Great Speeches <span class="n">' + speechRows.length + '</span></h2><ul class="cr-list">' + speechRows.join('') + '</ul></section>\n' +
  '<section class="ref-group" id="songs"><h2>Songs in History <span class="n">' + songRows.length + '</span></h2><ul class="cr-list">' + songRows.join('') + '</ul><p class="ref-note">Lyrics shown from Genius appear in Genius’s own frame under its terms, and performances are YouTube’s, from the channels each song page names: the Institute copies neither.</p></section>\n' +
  '<section class="ref-group" id="quotations"><h2>Quotations <span class="n">' + quoteWorks.size + ' editions</span></h2><p class="ref-note">The editions behind <a href="/encyclopedia/quotations">the quotations</a> and the games Who Said It? and Quote Cipher.</p><ul class="cr-list">' + [...quoteWorks.values()].join('') + '</ul></section>');
const nPics = ents.length + states.length + socRows.length;
out[''] = page('', 'Picture credits', 'Picture Credits and Licences — The Epoch Institute', 'Who made the pictures, maps, fonts and code the Institute uses, under which licences, and where the texts it prints come from.', 'Picture credits',
  '<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Picture credits</h1><p class="ref-lede">The pictures on this site are not credited under each one: their authors, licences and sources are all here. Every one of the ' + fmt(nPics) + ' pictures comes from <a href="https://commons.wikimedia.org/" rel="noopener">Wikimedia Commons</a> under a free licence or in the public domain. To reuse one, follow its licence and give its credit. The Institute’s own texts and data are under the licences set out in <a href="/terms">Terms and licences</a>.</p></header>\n' +
  '<section class="ref-group" id="pictures"><h2>Pictures</h2><p>The encyclopedia’s pictures and the state pages’ pictures, by the first letter of their address. A picture shown anywhere else on the site (in a profile, a game, a reading path, the home page or a Kids story) is the picture of the encyclopedia entry of the same name: its picture is linked to that entry. On an entry or state page, “Picture credits” at the foot of the page goes to that page’s own picture.</p>' + nav('') +
  '<ul class="cr-more"><li><a href="/credits/ladders">The social ladders</a>: the ' + fmt(socRows.length) + ' rank pictures that are no entry’s</li><li><a href="/credits/texts">Speeches, songs and quotations</a>: the editions their words come from</li></ul></section>\n' +
  '<section class="ref-group" id="emblems"><h2>Emblems and posters</h2><p>The profiles’ emblems are drawn by the Institute, or cut from a picture listed here (a portrait or a flag from the entry or state page of the same name). The share posters are drawn by the Institute from the pictures listed here.</p></section>\n' +
  '<section class="ref-group" id="maps"><h2>Maps and data</h2><ul class="cr-more"><li>Outlines of the land and the countries: <a href="https://www.naturalearthdata.com/" rel="noopener">Natural Earth</a>, public domain.</li><li>Positions of states and places, birthplaces, families, dates checked against it: <a href="https://www.wikidata.org/" rel="noopener">Wikidata</a>, CC0.</li><li id="borders">The borders of states on the atlas: Cliopatria, by James Bennett, Edward Mutch and Edward Chalstrey for the <a href="https://seshat-db.com/" rel="noopener">Seshat Global History Databank</a> (<a href="https://doi.org/10.5281/zenodo.14714684" rel="noopener">version 0.2.2</a>; <i>Scientific Data</i> 12, 2025), under <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>. The Institute simplified the shapes and matched them to the states of its register.</li><li>Encyclopedia entries are adapted from Wikipedia articles, under <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener">CC BY-SA 4.0</a>; each entry names its article under “Sources”.</li><li>Chinese characters and their readings: the Unicode Consortium’s Unihan database, under the Unicode licence.</li></ul></section>\n' +
  '<section class="ref-group" id="fonts"><h2>Fonts and code</h2><ul class="cr-more"><li>Crimson Pro, Cinzel, Source Sans 3, Nunito, Baloo 2 and the Noto Sans fonts of the ancient scripts, under the <a href="https://openfontlicense.org/" rel="noopener">SIL Open Font License 1.1</a> (the licence texts are in /fonts).</li><li>The globes are drawn with d3-array and d3-geo, and the Power Curves with d3, by Mike Bostock and contributors, under the ISC licence.</li></ul></section>\n' +
  '<section class="ref-group" id="news"><h2>Headlines</h2><p>The headlines and thumbnails of History Now belong to the publishers named with each headline.</p></section>');

let written = 0, bad = 0; const dir = path.join(R, 'credits'); if (!CHECK && !fs.existsSync(dir)) fs.mkdirSync(dir);
const ht = '# Written by scripts/tools/make-credits.js: the pages in this folder are extensionless HTML.\n<FilesMatch "^[a-z0-9-]+$">\n  ForceType text/html\n</FilesMatch>\n';
const files = Object.assign({ '.htaccess': ht }, ...Object.entries(out).map(([k, v]) => ({ [k || 'index']: v })));
for (const [name, text] of Object.entries(files)) {
  const f = path.join(dir, name), same = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === text;
  if (CHECK) { if (!same) { console.log('out of date: /credits/' + name); bad++; } continue; }
  if (!same) { fs.writeFileSync(f, text); written++; }
}
if (!CHECK) for (const f of fs.readdirSync(dir)) if (!(f in files)) { fs.unlinkSync(path.join(dir, f)); console.log('removed /credits/' + f); }
if (CHECK) { console.log(bad ? bad + ' credits pages out of date: run node scripts/tools/make-credits.js' : 'credits pages up to date'); process.exit(bad ? 1 : 0); }
console.log('credits: ' + fmt(ents.length) + ' entry pictures, ' + fmt(states.length) + ' state pictures, ' + socRows.length + ' rank pictures, ' + speechRows.length + ' speeches, ' + songRows.length + ' songs, ' + quoteWorks.size + ' quotation editions; ' + written + ' files written');
