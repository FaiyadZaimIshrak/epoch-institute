// Writes the Mythology section's two index pages (13 Dec 2026), as make-kind-indexes.js writes the other kinds':
//   /mythology/  every tradition with a page, by region: its emblem, its span and how many of its figures have pages
//   /god/        every god and divine being, by tradition and A to Z, with buttons for rank (Kids mode: those marked for
//                children only)
// The head and foot come from the built /encyclopedia/wars, with enc-page.js, which draws the header.
//   node scripts/tools/make-mythology-indexes.js [--check]
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), SITE = 'https://the-epoch-institute.org';
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const SD = new Function(read('shared-data.js').replace(/^const /gm, 'var ') + ';return {EMPIRES, PROFILE_KINDS, REGIONS, toSlug, profileUrl, profileSpanText}')();
const DF = path.join(R, 'scripts', 'myth', 'deities.js');
const MY = fs.existsSync(DF) ? new Function(fs.readFileSync(DF, 'utf8') + ';return {DEITIES, MYTH_TRADITIONS}')() : { DEITIES: [], MYTH_TRADITIONS: {} };
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const T = read('encyclopedia/wars'), h1 = T.indexOf('</head>'), m0 = T.indexOf('<main'), m1 = T.indexOf('</main>');
if (h1 < 0 || m0 < 0 || m1 < 0) throw new Error('encyclopedia/wars is not built');
const head0 = T.slice(0, h1), tail = T.slice(m1);
const oldTitle = (head0.match(/<title>([^<]*)<\/title>/) || [])[1], oldDesc = (head0.match(/<meta name="description" content="([^"]*)">/) || [])[1];
const thumb = name => fs.existsSync(path.join(R, 'logos', 'thumbs', name + '.png')) ? '<img src="/logos/thumbs/' + encodeURIComponent(name).replace(/'/g, '%27') + '.png" alt="" loading="lazy" width="44" height="44">' : '<span class="ph ph-place" aria-hidden="true"></span>';
function headFor(title, description, url, crumb) {
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: crumb, item: url }] },
    { '@type': 'CollectionPage', name: title, description, url, isPartOf: { '@type': 'WebSite', name: 'The Epoch Institute', url: SITE + '/' } }] };
  const h = head0.split(esc(oldTitle)).join(esc(title)).split(oldTitle).join(esc(title)).split(oldDesc).join(esc(description)).split(SITE + '/encyclopedia/wars').join(url)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>');
  if (h.includes('Wars of History') || !h.includes('<link rel="canonical" href="' + url + '">')) throw new Error(url + ': the head still holds the template\'s words');
  if (title.length > 70) throw new Error('title over 70: ' + title);
  if (description.length > 160 || description.length < 70) throw new Error(url + ': description length ' + description.length);
  return h;
}
const pages = [];
// ── /mythology/ ──
const trads = SD.EMPIRES.filter(e => e.kind === 'mythology');
const idOf = {}; for (const [k, v] of Object.entries(MY.MYTH_TRADITIONS)) idOf[v] = k;
const count = {}; for (const d of MY.DEITIES) count[d.tradition] = (count[d.tradition] || 0) + 1;
if (trads.length) {
  const nGods = trads.reduce((s, e) => s + (count[idOf[e.name]] || 0), 0);
  const title = 'Mythology: ' + trads.length + ' Traditions and ' + nGods.toLocaleString('en-GB') + ' Gods and Divine Beings';
  const description = 'The sacred stories of ' + trads.length + ' traditions, with a page for each of ' + nGods.toLocaleString('en-GB') + ' gods, demigods and divine beings and their relation trees.';
  const regions = SD.REGIONS.filter(r => trads.some(e => e.region === r));
  const groups = regions.map(r => { const g = trads.filter(e => e.region === r).sort((a, b) => a.name.localeCompare(b.name));
    return '<section class="ref-group" id="' + SD.toSlug(r.replace(/&/g, 'and')) + '"><h2>' + esc(r) + ' <span class="n">' + g.length + '</span></h2><ul class="enc-seealso">' +
      g.map(e => '<li' + (e.kids ? '' : ' data-kids="0"') + '><a href="' + SD.profileUrl(e) + '">' + thumb(e.name) + '<span><span class="nm">' + esc(e.name) + '</span><span class="tp">' + esc(SD.profileSpanText(e)) + ' · ' + (count[idOf[e.name]] || 0).toLocaleString('en-GB') + ' figures</span></span></a></li>').join('') + '</ul></section>'; });
  const main = '<main id="main" class="enc-page ref-page">\n<div class="enc-wrap">\n' +
    '<nav class="ref-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Mythology</li></ol></nav>\n' +
    '<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Mythology</h1><p class="ref-lede">The sacred stories of ' + trads.length + ' traditions: where they come from, how their worlds began, who their gods are and how they were worshipped. Each tradition has its family tree and a page for every one of its gods, demigods and other divine beings, ' + nGods.toLocaleString('en-GB') + ' in all, each with its own relations.</p>' +
    '<p class="ref-note">Mythology here means a people\'s sacred stories, never falsehood. The living traditions are told as their believers hold them, and no tradition is ranked above another. <a href="/god/">All gods and divine beings, A to Z</a>.</p></header>\n' +
    (regions.length > 1 ? '<nav class="ref-letters hs-regions" aria-label="Regions">' + regions.map(r => '<a href="#' + SD.toSlug(r.replace(/&/g, 'and')) + '">' + esc(r) + '</a>').join('') + '</nav>\n' : '') +
    groups.join('\n') + '\n</div>\n';
  pages.push(['mythology/index', headFor(title, description, SITE + '/mythology/', 'Mythology') + '</head>\n<body data-nav="mythology">\n\n\n' + main + tail]);
}
// ── /god/ ──
if (MY.DEITIES.length) {
  const D = MY.DEITIES, n = D.length, tn = id => MY.MYTH_TRADITIONS[id] || id;
  const RANKS = ['Primordial being', 'God', 'Goddess', 'Titan', 'Giant', 'Demigod', 'Hero', 'Spirit', 'Angel', 'Demon', 'Divine being'];
  const RW = { 'Primordial being': 'Primordial beings', God: 'Gods', Goddess: 'Goddesses', Titan: 'Titans', Giant: 'Giants', Demigod: 'Demigods', Hero: 'Heroes', Spirit: 'Spirits', Angel: 'Angels', Demon: 'Demons', 'Divine being': 'Other beings' };
  const used = [...new Set(D.map(d => d.tradition))].sort((a, b) => tn(a).localeCompare(tn(b)));
  const title = 'Gods and Divine Beings: ' + n.toLocaleString('en-GB') + ' Figures of ' + used.length + ' Mythologies';
  const description = n.toLocaleString('en-GB') + ' gods, goddesses, demigods, heroes and spirits of ' + used.length + ' traditions, each with a page of its family, stories, worship and depiction.';
  const groups = used.map(t => { const g = D.filter(d => d.tradition === t).sort((a, b) => a.name.localeCompare(b.name));
    return '<section class="ref-group kx-fic" id="' + esc(t) + '"><h2>' + (SD.EMPIRES.some(e => e.kind === 'mythology' && e.name === tn(t)) ? '<a href="/mythology/' + SD.toSlug(tn(t)) + '">' + esc(tn(t)) + '</a>' : esc(tn(t))) + ' <span class="n">' + g.length + '</span></h2><ul class="gd-list">' +
      g.map(d => '<li data-r="' + SD.toSlug(d.form) + '"' + (d.kids ? '' : ' data-kids="0"') + '><a href="' + SD.profileUrl(d) + '">' + esc(d.name) + '</a> <span>' + esc(d.form) + '</span></li>').join('') + '</ul></section>'; });
  const JS = '<script>(function(){var bs=document.querySelectorAll(".kx-forms button");for(var i=0;i<bs.length;i++)bs[i].addEventListener("click",function(){var f=this.getAttribute("data-f");' +
    'for(var j=0;j<bs.length;j++)bs[j].setAttribute("aria-pressed",bs[j]===this?"true":"false");var li=document.querySelectorAll("main .kx-fic li");for(var k=0;k<li.length;k++)li[k].hidden=!!f&&li[k].getAttribute("data-r")!==f;' +
    'var g=document.querySelectorAll("main .kx-fic");for(var m=0;m<g.length;m++)g[m].hidden=!g[m].querySelector("li:not([hidden])");whole()});' +
    // front-door round (21 Dec 2026): the page was seventy screens long. A tradition with more than 48 figures shows its
    // first 36 until "Show all"; a rank button shows every list whole. Without scripts everything is listed.
    'function whole(){var c=document.querySelectorAll("main .gd-list.is-cut");for(var i=0;i<c.length;i++)c[i].classList.remove("is-cut");var r=document.querySelectorAll("main .gd-more");for(var j=0;j<r.length;j++)r[j].parentNode.removeChild(r[j])}' +
    'var u=document.querySelectorAll("main .kx-fic .gd-list");for(var q=0;q<u.length;q++)(function(ul){var n=ul.children.length;if(n<=48)return;ul.classList.add("is-cut");var p=document.createElement("p");p.className="profile-more-row gd-more";' +
    'var b=document.createElement("button");b.type="button";b.className="profile-more";b.textContent="Show all "+n;b.addEventListener("click",function(){ul.classList.remove("is-cut");p.parentNode.removeChild(p)});p.appendChild(b);ul.parentNode.appendChild(p)})(u[q])})();</script>\n';
  const main = '<main id="main" class="enc-page ref-page">\n<div class="enc-wrap">\n' +
    '<nav class="ref-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/mythology/">Mythology</a></li><li aria-current="page">Gods and divine beings</li></ol></nav>\n' +
    '<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Gods and Divine Beings</h1><p class="ref-lede">' + n.toLocaleString('en-GB') + ' figures of ' + used.length + ' traditions, tradition by tradition and A to Z. Each page tells who the figure is, their family with its relation tree, their stories, their worship and how they were shown.</p></header>\n' +
    (used.length > 1 ? '<nav class="ref-letters hs-regions" aria-label="Traditions">' + used.map(t => '<a href="#' + esc(t) + '">' + esc(tn(t)) + '</a>').join('') + '</nav>\n' : '') +
    '<p class="kx-forms" role="group" aria-label="Show one kind of figure"><button type="button" data-f="" aria-pressed="true">All</button>' + RANKS.filter(r => D.some(d => d.form === r)).map(r => '<button type="button" data-f="' + SD.toSlug(r) + '" aria-pressed="false">' + esc(RW[r]) + '</button>').join('') + '</p>\n' +
    groups.join('\n') + '\n</div>\n' + JS;
  pages.push(['god/index', headFor(title, description, SITE + '/god/', 'Gods and divine beings') + '</head>\n<body data-nav="mythology">\n\n\n' + main + tail]);
}
let bad = 0, written = 0; const CHECK = process.argv.includes('--check');
for (const [f, page] of pages) {
  const p = path.join(R, f), same = fs.existsSync(p) && fs.readFileSync(p, 'utf8') === page;
  if (CHECK) { if (!same) { console.log('out of date: /' + f.replace(/index$/, '')); bad++; } continue; }
  if (!same) { fs.writeFileSync(p, page); written++; }
}
if (CHECK) { console.log(bad ? bad + ' mythology index pages out of date' : 'mythology index pages up to date'); process.exit(bad ? 1 : 0); }
console.log(pages.length + ' mythology index pages, ' + written + ' written');
