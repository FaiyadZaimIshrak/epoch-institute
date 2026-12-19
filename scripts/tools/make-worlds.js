// Worlds of History (Dec 2026): one page per civilisation, people or power (/worlds/<slug>) and their index (/worlds/),
// gathering what the site already holds on each: its profiles of every kind, its rulers and ruling houses, the entries
// that belong to it, the register's states in its line, a globe of their seats, and the paths, essays, ladders, songs,
// speeches, journeys, inventions and quotations that touch it. Nothing is retold: the page only gathers and links. The
// worlds are defined by hand in scripts/worlds.tsv (its head gives the fields).
// An entry joins a world when (1) it is linked mostly by the world's "d" profiles (half or more of the profiles that
// name it), (2) its name, other names or first sentence match the world's "k" pattern (name and other names only for
// "kn"), (3) it is a ruling house of "h" or one of its members, (4) it is a ruler of a "d" state (STATE_RULERS), or
// (5) it is listed on a "+" line; an entry of (1) or (2) whose years lie wholly outside the world's span, by more than
// 50 years, is left out, and so is every "-" entry. A profile of any kind whose own entry joins the world is shown too.
// Head, header and foot are those of the built /encyclopedia/wars (as make-kind-indexes.js), so build-pages.ps1 runs
// this after the entry pages. It also writes scripts/world-links.js (WORLD_LINKS {profile name: [[slug, title,
// motto]]}: generator.html's "Part of" line) and scripts/world-entries.tsv (entry slug TAB world slugs: the entries'
// meta line, written by the builder).
//   node scripts/tools/make-worlds.js [--check] [--show=<slug>]   (--show prints a world's members for reading)
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const SITE = 'https://the-epoch-institute.org', CHECK = process.argv.includes('--check');
const SHOW = (process.argv.find(a => a.startsWith('--show=')) || '').slice(7);
const SD = new Function(read('shared-data.js').replace(/^\s*const /gm, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + '\n;return {EMPIRES, REGIONS, PROFILE_KINDS, profileUrl, profileSpanText, profileSpan, toSlug}')();
const ENC = new Function(read('encyclopedia-data.js') + '\n;return ENCYCLOPEDIA')();
const LINKS = new Function(read('encyclopedia-links.js') + '\n;return ENC_LINKS')();
const IDX = new Function(read('search-index.js') + '\n;return SEARCH_INDEX')();
const tbl = (f, v) => new Function(read(f).replace(/^\s*const /gm, 'var ') + '\n;return ' + v)();
const RULERS = tbl('scripts/state-rulers.js', 'STATE_RULERS'), SOC = tbl('scripts/society-links.js', 'SOCIETY_LINKS');
const ESSAYS = tbl('scripts/essay-links.js', 'ESSAY_LINKS'), SONGS = tbl('scripts/song-links.js', 'SONG_LINKS');
const JOURNEYS = tbl('scripts/journey-links.js', 'JOURNEY_LINKS'), INVENT = tbl('scripts/invention-links.js', 'INVENTION_LINKS');
const PATHS = tbl('reading-paths.js', 'READING_PATHS'), SPEECHES = tbl('speeches-data.js', 'SPEECHES');
const HOME = tbl('home-data.js', 'HOME_PICS');
const POL = JSON.parse(read('data/polities.json')), GEO = JSON.parse(read('data/geo.json'));
const QUOTES = JSON.parse(read('data/quotes.json')).concat(fs.existsSync(path.join(R, 'data/quotes-words.json')) ? JSON.parse(read('data/quotes-words.json')) : []);
const SPAN = {}; for (const f of fs.readdirSync(path.join(R, 'data', 'spans'))) Object.assign(SPAN, JSON.parse(read('data/spans/' + f)));
const HOUSES = {}; for (const l of read('scripts/entry-houses.tsv').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const p = l.split('\t'); HOUSES[p[0]] = p[1].split('|'); }
const TREES = new Set(read('scripts/family-trees.tsv').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t')[0]));
const KIDS = { celts: 'The Celts', africa: 'Africa’s Great Kingdoms', americas: 'Aztecs, Maya and Inca', vikings: 'Vikings', rome: 'Ancient Rome', greece: 'Ancient Greece', egypt: 'Ancient Egypt', china: 'Ancient China', japan: 'Samurai and Old Japan', india: 'India’s Golden Ages', islamic: 'The Islamic Golden Age', mesopotamia: 'Ancient Mesopotamia', mongols: 'The Mongol Empire', persia: 'Ancient Persia', byzantium: 'The Byzantine Empire', ottomans: 'The Ottoman Empire', knights: 'Knights and Castles', pacific: 'Islands and Ocean Voyagers', 'silk-road': 'The Silk Road', renaissance: 'The Renaissance', industrial: 'The Industrial Revolution' };
const BY = {}; for (const e of ENC) BY[e.slug] = e;
const W8 = {}; for (const r of IDX) W8[r[0]] = [+r[4] || 0, +r[5] || 0];
const PROF = {}; for (const e of SD.EMPIRES) PROF[e.name] = e;
const SELF = LINKS.self || {}, SELFOF = {}; for (const n in SELF) SELFOF[SELF[n]] = n;
const ROUGH = /^(battle|siege|war|campaign|revolt|revolution|crisis|massacre)$/;
const yr = y => y < 0 ? -y + ' BCE' : String(y);
const ABBR = /(^|[\s(])(c|ca|fl|r|b|d|St|Jr|Sr|Mr|Dr|vs?|[A-Z])$/;   // no sentence ends after an abbreviation or an initial
const first = d => { d = String(d || ''); const re = /[.!?]["”’)]?\s+(?=[A-Z"“])/g; let m; while ((m = re.exec(d))) { if (!ABBR.test(d.slice(0, m.index))) return d.slice(0, m.index + 1); } return d; };
const thumbOf = s => fs.existsSync(path.join(R, 'images', 'encyclopedia', 'thumbs', s + '.jpg')) ? '/images/encyclopedia/thumbs/' + s + '.jpg' : '';
const logo = n => fs.existsSync(path.join(R, 'logos', 'thumbs', n + '.png')) ? '/logos/thumbs/' + encodeURIComponent(n).replace(/'/g, '%27') + '.png' : '';

// ---- the worlds
const WORLDS = []; let cur = null;
for (const l of read('scripts/worlds.tsv').split(/\r?\n/)) {
  if (!l.trim() || l[0] === '#') continue; const p = l.split('\t');
  if (p[0][0] === '@') { cur = { slug: p[0].slice(1), title: p[1], region: p[2], kids: p[3] && p[3] !== '-' ? p[3] : '', motto: '', source: '', pic: '', intro: '', label: '', span: null, d: [], p: [], h: [], k: [], kn: [], r: [], add: [], del: [] }; WORLDS.push(cur); continue; }
  if (!cur) throw new Error('worlds.tsv: a line before the first world: ' + l);
  const v = p.slice(1).join('\t').trim(), list = v ? v.split('|').map(x => x.trim()).filter(Boolean) : [];
  switch (p[0]) {
    case 'motto': cur.motto = v; break; case 'pic': cur.pic = v; break; case 'source': cur.source = v; break; case 'intro': cur.intro = v; break; case 'label': cur.label = v; break;
    case 'span': cur.span = [+p[1], +p[2]]; break; case 'd': cur.d.push(...list); break; case 'p': cur.p.push(...list); break; case 'h': cur.h.push(...list); break;
    case 'k': cur.k.push(new RegExp(v)); break; case 'kn': cur.kn.push(new RegExp(v)); break; case 'r': cur.r.push(...list); break;
    case '+': cur.add.push(...list); break; case '-': cur.del.push(...list); break;
    default: throw new Error('worlds.tsv: unknown field ' + p[0] + ' in ' + cur.slug);
  }
}
const fault = (w, m) => { throw new Error('worlds.tsv @' + w.slug + ': ' + m); };
for (const w of WORLDS) {
  if (!/^[a-z0-9-]+$/.test(w.slug)) fault(w, 'bad slug');
  if (!SD.REGIONS.includes(w.region)) fault(w, 'unknown region ' + w.region);
  if (w.kids && !KIDS[w.kids]) fault(w, 'unknown Kids theme ' + w.kids);
  if (!w.motto || !w.intro || !w.label || !w.span || !(w.span[0] < w.span[1])) fault(w, 'motto, intro, label and span are needed');
  if (!w.source && w.motto.length > 60) fault(w, 'a slogan over 60 characters');
  if (/—|--/.test(w.motto + w.intro + w.label)) fault(w, 'a dash as punctuation');
  for (const n of w.d.concat(w.p)) if (!PROF[n]) fault(w, 'no profile ' + n);
  for (const s of w.h) if (!HOUSES[s] || !BY[s]) fault(w, 'no ruling house ' + s);
  for (const s of w.add) if (!BY[s]) fault(w, 'no entry ' + s);
  if (w.pic && /^logo:/.test(w.pic)) { const n = w.pic.slice(5); if (!PROF[n] || !fs.existsSync(path.join(R, 'logos', n + '.png'))) fault(w, 'no profile emblem ' + n); }
  else if (w.pic && !(BY[w.pic] && BY[w.pic].img && fs.existsSync(path.join(R, BY[w.pic].img.replace(/^\//, ''))))) fault(w, 'no picture of the entry ' + w.pic);
  for (const s of w.del) if (!BY[s] && !POL.nodes.some(n => n.id === s)) fault(w, 'no entry or register state ' + s);
  for (const id of w.r) if (!POL.nodes.some(n => n.id === id)) fault(w, 'no register state ' + id);
}
if (new Set(WORLDS.map(w => w.slug)).size !== WORLDS.length) throw new Error('worlds.tsv: a slug twice');

// ---- members
const inSpan = (s, w) => { const sp = SPAN[s]; if (!sp || typeof sp[0] !== 'number') return true; const a = sp[0], b = typeof sp[1] === 'number' ? sp[1] : sp[0]; return b >= w.span[0] - 50 && a <= w.span[1]; };
const dated = s => SPAN[s] && typeof SPAN[s][0] === 'number';
function gather(w) {
  const D = new Set(w.d), DP = new Set(w.d.concat(w.p)), why = {}, add = (s, r) => { if (BY[s] && !why[s]) why[s] = r; };
  for (const e of ENC) {
    const em = e.empires || [], ms = em.filter(m => D.has(m.name)).length;
    if (ms && ms * 2 >= em.length && inSpan(e.slug, w)) add(e.slug, 'profiles');
    const names = [e.name].concat(e.aka || []), byName = w.kn.concat(w.k).some(re => names.some(n => re.test(n)));
    // a match in the first sentence alone ("a town in Poland") takes an undated entry only when a profile of the world names it
    const bySent = !byName && w.k.some(re => re.test(first(e.desc))) && (dated(e.slug) || em.some(m => DP.has(m.name)));
    if ((byName || bySent) && inSpan(e.slug, w)) add(e.slug, 'name');
  }
  for (const h of w.h) { add(h, 'house'); for (const s of HOUSES[h]) if (inSpan(s, w)) add(s, 'house'); }
  for (const n of w.d) for (const r of RULERS[n] || []) if (inSpan(r[0], w)) add(r[0], 'ruler');
  for (const s of w.add) add(s, 'added');
  for (const s of w.del) delete why[s];
  // the profiles: d and p, then those whose own entry joined (any kind), each once
  const profs = []; const seen = new Set(); const take = n => { if (!seen.has(n) && PROF[n]) { seen.add(n); profs.push(PROF[n]); } };
  w.d.forEach(take); w.p.forEach(take);
  // a life or a battle whose own entry joined, and whose years begin inside the world's span
  for (const s of Object.keys(why)) { const e = SELFOF[s] && PROF[SELFOF[s]]; if (e && /^(life|battle)$/.test(e.kind || '') && SD.profileSpan(e)[0] >= w.span[0] && SD.profileSpan(e)[0] <= w.span[1]) take(e.name); }
  for (const e of profs) { const s = SELF[e.name]; if (s) delete why[s]; }   // a profile's own entry is shown as the profile
  return { why, profs };
}

// ---- the register: the states of the d profiles and the r ids, and the states linked to them within the span
function states(w, profs) {
  const urls = new Set(profs.map(SD.profileUrl)), roots = new Set(w.r);
  for (const n of POL.nodes) if (n.p && w.d.some(d => SD.profileUrl(PROF[d]) === n.p)) roots.add(n.id);
  const near = n => typeof n.s === 'number' && (n.e == null ? 2025 : n.e) >= w.span[0] && n.s <= w.span[1];
  const out = new Map(); for (const n of POL.nodes) if (roots.has(n.id)) out.set(n.id, n);
  const byId = {}; for (const n of POL.nodes) byId[n.id] = n;
  for (const l of POL.links) { const a = byId[l.s], b = byId[l.t]; if (!a || !b || l.r === 'conquered-by') continue;
    if (roots.has(a.id) && near(b)) out.set(b.id, b); if (roots.has(b.id) && near(a)) out.set(a.id, a); }
  for (const n of POL.nodes) if (near(n) && w.kn.concat(w.k).some(re => re.test(n.n))) out.set(n.id, n);
  return [...out.values()].filter(n => !(n.p && urls.has(n.p)) && !w.del.includes(n.id)).sort((a, b) => (a.s - b.s) || a.n.localeCompare(b.n));
}

// ---- page parts
const GROUPS = [['person', 'People'], ['conflict', 'Wars, battles and treaties'], ['event', 'Events'], ['place', 'Places and monuments'], ['group', 'Peoples, states and houses'], ['work', 'Works and objects'], ['idea', 'Faith, ideas and institutions']];
const groupOf = e => (e.tags && e.tags.length) ? 'conflict' : ({ person: 'person', event: 'event', place: 'place', group: 'group', polity: 'group', work: 'work' })[e.type] || 'idea';
const PH = { conflict: 'conflict', person: 'person', event: 'event', place: 'place', group: 'group', polity: 'polity', work: 'work', institution: 'institution', term: 'term', idea: 'idea', factor: 'factor' };
const rough = e => (e.tags || []).some(t => ROUGH.test(t));
const entryLi = e => { const t = thumbOf(e.slug), k = (e.tags && e.tags.length) ? 'conflict' : (PH[e.type] || 'term');
  return '<li' + (rough(e) ? ' class="wd-rough"' : '') + '><a href="/encyclopedia/' + e.slug + '">' + (t ? '<img src="' + t + '" alt="" loading="lazy" width="44" height="44">' : '<span class="ph ph-' + k + '" aria-hidden="true"></span>') +
    '<span><span class="nm">' + esc(e.name) + '</span>' + (e.dates ? '<span class="tp">' + esc(e.dates) + '</span>' : '') + '</span></a></li>'; };
const profLi = e => { const t = logo(e.name); return '<li><a href="' + SD.profileUrl(e) + '">' + (t ? '<img src="' + t + '" alt="" loading="lazy" width="44" height="44">' : '<span class="ph ph-place" aria-hidden="true"></span>') +
  '<span><span class="nm">' + esc(e.name) + '</span><span class="tp">' + esc(SD.PROFILE_KINDS[e.kind || 'polity'] ? (SD.PROFILE_KINDS[e.kind || 'polity'].single || '') : '') + ' · ' + esc(SD.profileSpanText(e)) + '</span></span></a></li>'; };
const fold = (items, n, what) => items.length <= n ? items.join('') : items.slice(0, n).join('') + '</ul><details class="wd-more"><summary>Show all ' + items.length + ' ' + esc(what) + '</summary><ul class="enc-seealso">' + items.slice(n).join('') + '</ul></details><ul class="enc-seealso wd-after">';
const EE = (lng, lat) => { const D = Math.PI / 180, east = Math.cos((lng - 65) * D) >= 0, l = (lng - (east ? 65 : -115)) * D, p = lat * D;
  return [Math.round((east ? 15400 : 5000) + 4900 * Math.cos(p) * Math.sin(l)), Math.round(5000 - 4900 * Math.sin(p))]; };
function globe(w, regs, profs) {
  const pts = []; const add = (lat, lng, href, name) => { const q = EE(lng, lat); pts.push([q, href, name]); };
  for (const n of regs) { const g = GEO[n.id]; if (g && g[2] !== 9 && g[2] !== 5) add(g[0], g[1], n.p || '/state/' + n.id, n.n); }
  for (const e of profs) { if ((e.kind || 'polity') !== 'polity') continue; const n = POL.nodes.find(x => x.p === SD.profileUrl(e)); const g = n && GEO[n.id]; if (g && g[2] !== 9 && g[2] !== 5) add(g[0], g[1], SD.profileUrl(e), e.name); }
  if (pts.length < 3) return '';
  const mid = Math.round((w.span[0] + Math.min(w.span[1], 2025)) / 2);
  return '<figure class="cen-map kx-map wd-map"><svg class="map map-world map-globes" viewBox="0 0 20400 10000" role="group" aria-label="The world as two globes: the seats of the states of ' + esc(w.title) + '"><image href="/maps/globes/west.svg" x="0" y="0" width="10000" height="10000"/><image href="/maps/globes/east.svg" x="10400" y="0" width="10000" height="10000"/>' +
    '<path class="map-dot-bg" d="' + pts.map(p => 'M' + p[0][0] + ' ' + p[0][1] + 'h0').join('') + '"/>' +
    pts.map(p => '<a href="' + p[1] + '"><title>' + esc(p[2]) + '</title><path class="map-dot-p" d="M' + p[0][0] + ' ' + p[0][1] + 'h0"/></a>').join('') +
    '</svg><figcaption>Where its states had their seats: ' + pts.length + ' places; choose a dot to open the state. <a href="/atlas?year=' + mid + '">Open the atlas in ' + esc(yr(mid)) + '</a>.</figcaption></figure>\n'; }
function timeline(w, profs) {
  const rows = profs.map(e => [e, SD.profileSpan(e)]).filter(r => r[1] && typeof r[1][0] === 'number').sort((a, b) => a[1][0] - b[1][0]);
  if (rows.length < 2) return '';
  const a = Math.min(w.span[0], ...rows.map(r => r[1][0])), b = Math.max(Math.min(w.span[1], 2025), ...rows.map(r => Math.min(r[1][1] == null ? 2025 : r[1][1], 2025)));
  const pc = y => (100 * (y - a) / (b - a)).toFixed(2);
  return '<section class="wd-sec" id="through-time"><h2>Through time</h2><div class="wd-tl" role="list">' + rows.map(([e, s]) => { const e1 = Math.min(s[1] == null ? 2025 : s[1], 2025);
    return '<a role="listitem" class="wd-tl-row" href="' + SD.profileUrl(e) + '"><span class="wd-tl-nm">' + esc(e.name) + ' <span class="tp">' + esc(SD.profileSpanText(e)) + '</span></span><span class="wd-tl-track"><span class="wd-tl-bar" style="left:' + pc(s[0]) + '%;width:' + Math.max(0.8, pc(e1) - pc(s[0])).toFixed(2) + '%"></span></span></a>'; }).join('') +
    '<div class="wd-tl-axis" aria-hidden="true"><span>' + esc(yr(a)) + '</span><span>' + esc(yr(b)) + '</span></div></div></section>\n'; }
function more(w, profs, members) {
  const names = new Set(w.d), urls = new Set(profs.map(SD.profileUrl)), mem = new Set(members), out = [], seen = new Set();
  const put = (href, title, kind) => { if (seen.has(href)) return; seen.add(href); out.push('<li><a href="' + href + '"><span class="wd-k">' + esc(kind) + '</span><span class="nm">' + esc(title) + '</span></a></li>'); };
  for (const p of PATHS) { const hits = (p.steps || []).filter(s => urls.has(s.href) || mem.has(String(s.href).replace('/encyclopedia/', ''))).length; if (hits >= 2 || (hits && hits * 4 >= (p.steps || []).length)) put('/paths/' + p.slug, p.title, 'Reading path'); }
  for (const n of names) for (const x of ESSAYS[n] || []) put(x[0], x[1], 'Essay');
  for (const n of names) for (const x of SOC[n] || []) put(x[0], 'The social ladder of ' + x[1], 'Social ladder');
  for (const n of names) for (const x of SONGS[n] || []) put('/songs/' + x[0], x[1], 'Song');
  const dUrls = new Set(w.d.map(n => SD.profileUrl(PROF[n])));
  for (const s of SPEECHES) if ((mem.has(s.speakerSlug) || (s.empire && dUrls.has(String(s.empire).split('|')[0]))) && s.year >= w.span[0] - 50 && s.year <= w.span[1] + 50) put('/speeches/' + s.slug, s.title, 'Speech');
  for (const n of names) for (const x of JOURNEYS[n] || []) put('/journeys?j=' + x[0], x[1], 'Journey');
  for (const n of names) for (const x of INVENT[n] || []) put('/inventions?focus=' + x[0], x[1], 'Invention');
  const qs = [...new Set(QUOTES.map(q => q.speaker).filter(s => mem.has(s) || (SELFOF[s] && names.has(SELFOF[s]))))];
  for (const s of qs) if (BY[s]) put('/encyclopedia/' + s + '#in-their-words', 'In their words: ' + BY[s].name, 'Quotations');
  if (w.kids) { put('/kids#t-' + w.kids, KIDS[w.kids], 'Kids corner'); put('/games#words-' + w.kids, 'Word Hunt: ' + KIDS[w.kids], 'Game'); }
  return out; }

// ---- the template
const T = read('encyclopedia/wars'), h1 = T.indexOf('</head>'), m0 = T.indexOf('<main'), m1 = T.indexOf('</main>');
if (h1 < 0 || m0 < 0 || m1 < 0) throw new Error('encyclopedia/wars is not built');
const head0 = T.slice(0, h1), tail = T.slice(m1);
const oldTitle = (head0.match(/<title>([^<]*)<\/title>/) || [])[1], oldDesc = (head0.match(/<meta name="description" content="([^"]*)">/) || [])[1];
if (!oldTitle || !oldDesc) throw new Error('title or description of the template not found');
const headOf = (title, description, url, crumbs, type) => {
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: SITE + c[1] })) },
    { '@type': type, name: title, description, url, isPartOf: { '@type': 'WebSite', name: 'The Epoch Institute', url: SITE + '/' } }] };
  const h = head0.split(esc(oldTitle)).join(esc(title)).split(oldTitle).join(esc(title)).split(oldDesc).join(esc(description))
    .split(SITE + '/encyclopedia/wars').join(url)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>');
  if (h.includes('Wars of History') || !h.includes('<link rel="canonical" href="' + url + '">')) throw new Error(url + ': the head still holds the template\'s words');
  return h; };
const cutDesc = s => { if (s.length <= 160) return s; const c = s.slice(0, 158); return c.slice(0, c.lastIndexOf(' ')).replace(/[,;:]$/, '') + '.'; };
const crumbs = t => '<nav class="ref-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li>' + (t ? '<li><a href="/worlds/">Worlds of History</a></li><li aria-current="page">' + esc(t) + '</li>' : '<li aria-current="page">Worlds of History</li>') + '</ol></nav>\n';
const mottoHtml = w => '<p class="wd-motto">' + (w.source ? '“' + esc(w.motto) + '”' : esc(w.motto)) + '</p>' + (w.source ? '<p class="wd-src">' + esc(w.source) + '</p>' : '');
const pics = profs => { const out = []; const seen = new Set();
  for (const e of profs) { const h = HOME[e.name]; if (!h || !h.img || h.hide || seen.has(h.img)) continue; if (!fs.existsSync(path.join(R, h.img.slice(1)))) continue; seen.add(h.img); out.push('<a href="' + SD.profileUrl(e) + '"><img src="' + h.img + '" alt="' + esc(h.name || e.name) + '" loading="lazy" width="240" height="160"><span>' + esc(e.name) + '</span></a>'); if (out.length === 5) break; }
  return out.length >= 3 ? '<div class="wd-pics">' + out.join('') + '</div>\n' : ''; };

const LINKSOUT = {}, ENTRYOUT = {}, CARDS = [], pages = {};
for (const w of WORLDS) {
  const { why, profs } = gather(w), members = Object.keys(why).map(s => BY[s]).sort((a, b) => (W8[b.slug] || [0])[0] - (W8[a.slug] || [0])[0] || (W8[b.slug] || [0, 0])[1] - (W8[a.slug] || [0, 0])[1] || a.name.localeCompare(b.name));
  const regs = states(w, profs), extra = more(w, profs, members.map(e => e.slug));
  if (SHOW === w.slug) {
    console.log('== ' + w.title + ': ' + profs.length + ' profiles, ' + members.length + ' entries, ' + regs.length + ' register states');
    console.log('PROFILES: ' + profs.map(e => e.name).join(' | '));
    for (const [g, gl] of GROUPS) { const l = members.filter(e => groupOf(e) === g); if (l.length) console.log('\n' + gl.toUpperCase() + ' (' + l.length + '): ' + l.map(e => e.name + ' [' + (e.dates || '-') + ', ' + why[e.slug] + ']').join(' | ')); }
    console.log('\nSTATES: ' + regs.map(n => n.n + ' (' + n.s + '-' + n.e + ')').join(' | '));
    console.log('\nREAD: ' + extra.map(x => x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).join(' | '));
  }
  if (profs.length < 3 || members.length < 40) fault(w, 'thin: ' + profs.length + ' profiles, ' + members.length + ' entries');
  const yrs = yr(w.span[0]) + ' to ' + (w.span[1] >= 2025 ? 'today' : yr(w.span[1]));
  const title0 = w.title + ': ' + (w.source ? w.motto : w.motto), title = title0.length <= 70 ? title0 : (w.title + ': History, Rulers, Places and Works').length <= 70 ? w.title + ': History, Rulers, Places and Works' : w.title;
  const d1 = w.title + ', ' + yrs + ': ' + profs.length + ' profiles, ' + members.length + ' encyclopedia entries, its rulers, ruling houses and states, gathered in one place with a globe of their seats.';
  const description = cutDesc(d1.length <= 160 ? d1 : d1.replace(' with a globe of their seats', ''));
  const url = SITE + '/worlds/' + w.slug;
  const main0 = profs.find(e => w.d.includes(e.name)) || profs[0];
  let body = '';
  body += '<header class="ref-head wd-head"><span class="hero-ornament"></span><h1 class="research-title">' + esc(w.title) + '</h1>' + mottoHtml(w) +
    '<p class="wd-meta">' + esc(yrs) + ' · ' + esc(w.region) + ' · ' + profs.length + ' profiles · ' + members.length + ' entries</p></header>\n' + pics(profs) +
    '<div class="wd-intro"><p class="ref-lede">' + esc(w.intro) + '</p><p class="wd-label">' + esc(w.label) + '</p>' +
    '<p class="wd-start">Start here: <a href="' + SD.profileUrl(main0) + '">' + esc(main0.name) + ' &rarr;</a></p></div>\n';
  body += globe(w, regs, profs) + timeline(w, profs);
  // profiles by kind
  const kinds = {}; for (const e of profs) (kinds[e.kind || 'polity'] = kinds[e.kind || 'polity'] || []).push(e);
  const KL = { polity: 'States and empires', culture: 'Peoples and cultures', life: 'Great lives', city: 'Cities', battle: 'Battles', fiction: 'In fiction and art', myth: 'Myths and conspiracies', work: 'Great works', religion: 'Faiths', language: 'Languages', movement: 'Movements', ideology: 'Ideologies', government: 'Forms of government' };
  body += '<section class="wd-sec" id="profiles"><h2>Profiles</h2>' + Object.keys(KL).filter(k => kinds[k]).map(k => '<h3>' + esc(KL[k]) + ' <span class="n">' + kinds[k].length + '</span></h3><ul class="enc-seealso">' + kinds[k].sort((a, b) => SD.profileSpan(a)[0] - SD.profileSpan(b)[0]).map(profLi).join('') + '</ul>').join('') + '</section>\n';
  // rulers and houses
  const rulOf = n => (RULERS[n] || []).filter(r => BY[r[0]] && inSpan(r[0], w));
  const rul = w.d.filter(n => rulOf(n).length).map(n => '<h3><a href="' + SD.profileUrl(PROF[n]) + '">' + esc(n) + '</a></h3><ul class="wd-chips">' + rulOf(n).map(r => '<li><a href="/encyclopedia/' + r[0] + '">' + esc(BY[r[0]].name) + (r[2] ? ' <span class="tp">' + esc(r[2]) + '</span>' : '') + '</a></li>').join('') + '</ul>');
  const hs = w.h.map(h => '<li><a href="/encyclopedia/' + h + (TREES.has(h) ? '#family-tree' : '') + '">' + esc(BY[h].name) + ' <span class="tp">' + HOUSES[h].length + ' members' + (TREES.has(h) ? ', family tree' : '') + '</span></a></li>');
  if (rul.length || hs.length) body += '<section class="wd-sec" id="rulers"><h2>Rulers and ruling houses</h2>' + (hs.length ? '<ul class="wd-chips wd-houses">' + hs.join('') + '</ul>' : '') + rul.join('') + '<p class="ref-note">The rulers the encyclopedia holds, not complete lists of kings.</p></section>\n';
  // entries by group
  body += '<section class="wd-sec" id="entries"><h2>From the encyclopedia</h2>';
  for (const [g, gl] of GROUPS) { const l = members.filter(e => groupOf(e) === g); if (!l.length) continue;
    body += '<h3 id="e-' + g + '">' + esc(gl) + ' <span class="n">' + l.length + '</span></h3><ul class="enc-seealso">' + fold(l.map(entryLi), 12, gl.toLowerCase()) + '</ul>'; }
  body += '<p class="ref-note">The best known first. An entry belongs here when the profiles of this world are the pages that name it, when its own text places it here, or when it is one of the rulers or ruling houses above.</p></section>\n';
  // the register
  if (regs.length) body += '<section class="wd-sec" id="states"><h2>The states on record <span class="n">' + regs.length + '</span></h2><ul class="wd-chips">' + regs.map(n => '<li><a href="' + (n.p || '/state/' + n.id) + '">' + esc(n.n) + ' <span class="tp">' + esc(yr(n.s)) + (n.e != null ? '&ndash;' + esc(yr(n.e)) : '&ndash;') + '</span></a></li>').join('') + '</ul><p class="ref-note">From the <a href="/state/">States Register</a>: the states of this world and those tied to them by rule, lineage or alliance in its years.</p></section>\n';
  if (extra.length) body += '<section class="wd-sec" id="more"><h2>Read, listen and play</h2><ul class="wd-more-list">' + extra.join('') + '</ul></section>\n';
  const others = WORLDS.filter(o => o !== w).map(o => '<a href="/worlds/' + o.slug + '">' + esc(o.title) + '</a>').join(' · ');
  body += '<p class="ref-note kx-others">Other worlds: ' + others + '. <a href="/worlds/">All Worlds of History</a>.</p>\n';
  const main = '<main id="main" class="enc-page ref-page wd-page">\n<div class="enc-wrap">\n' + crumbs(w.title) + body + '</div>\n';
  pages['worlds/' + w.slug] = headOf(title, description, url, [['Home', '/'], ['Worlds of History', '/worlds/'], [w.title, '/worlds/' + w.slug]], 'CollectionPage') + '</head>\n<body data-nav="worlds">\n\n\n' + main + tail;
  for (const e of profs) (LINKSOUT[e.name] = LINKSOUT[e.name] || []).push([w.slug, w.title, w.motto]);
  for (const e of members) (ENTRYOUT[e.slug] = ENTRYOUT[e.slug] || []).push(w.slug);
  // the card's picture, chosen by eye (worlds.tsv "pic"): an entry's picture, cropped as the card crops it, or a profile's
  // emblem ("logo:<profile name>": a flag, arms, coin or map, shown whole on the card's surface); else the main profile's
  // home picture
  const emb = /^logo:/.test(w.pic || '');
  const pic = emb ? '/logos/' + encodeURIComponent(w.pic.slice(5)).replace(/'/g, '%27') + '.png' : w.pic ? '/' + BY[w.pic].img.replace(/^\//, '') : HOME[main0.name] && !HOME[main0.name].hide && HOME[main0.name].img;
  CARDS.push([w, '<li><a class="wd-card" href="/worlds/' + w.slug + '">' + (pic ? '<img' + (emb ? ' class="wd-card-emb"' : '') + ' src="' + pic + '" alt="" loading="lazy" width="320" height="200">' : '') + '<span class="wd-card-t">' + esc(w.title) + '</span><span class="wd-card-m">' + esc(w.motto) + '</span><span class="tp">' + esc(yrs) + ' · ' + profs.length + ' profiles · ' + members.length + ' entries</span></a></li>']);
}
// the index
{
  const n = WORLDS.length, title = 'Worlds of History: ' + n + ' Civilisations, Peoples and Powers';
  const description = 'Each World of History gathers one civilisation, people or power: its profiles, rulers and ruling houses, its states on a globe and its encyclopedia entries.';
  const regions = SD.REGIONS.filter(r => CARDS.some(c => c[0].region === r));
  const body = '<header class="ref-head"><span class="hero-ornament"></span><h1 class="research-title">Worlds of History</h1><p class="ref-lede">Each world gathers what the Institute holds on one civilisation, people or power: its profiles of every kind, its rulers and ruling houses, its states on the globe and through time, the entries that belong to it, and the paths, essays, songs and games that touch it. The names are the groupings historians use, not fixed borders: a page can belong to more than one world.</p></header>\n' +
    regions.map(r => '<section class="ref-group" id="' + SD.toSlug(r.replace(/&/g, 'and')) + '"><h2>' + esc(r) + ' <span class="n">' + CARDS.filter(c => c[0].region === r).length + '</span></h2><ul class="wd-cards">' + CARDS.filter(c => c[0].region === r).map(c => c[1]).join('') + '</ul></section>').join('\n') + '\n';
  const main = '<main id="main" class="enc-page ref-page wd-page wd-index">\n<div class="enc-wrap">\n' + crumbs('') + body + '</div>\n';
  pages['worlds/index'] = headOf(title, description, SITE + '/worlds/', [['Home', '/'], ['Worlds of History', '/worlds/']], 'CollectionPage') + '</head>\n<body data-nav="worlds">\n\n\n' + main + tail;
}
pages['worlds/.htaccess'] = '# written by scripts/tools/make-worlds.js: the world pages are extensionless HTML\nForceType text/html\nDirectoryIndex index\n';
pages['scripts/world-links.js'] = '// Written by scripts/tools/make-worlds.js. Read by generator.html: the Worlds of History each profile belongs to [slug, title, motto].\nconst WORLD_LINKS = ' + JSON.stringify(LINKSOUT) + ';\nif (typeof module !== \'undefined\') module.exports = WORLD_LINKS;\n';
pages['scripts/world-entries.tsv'] = '# Written by scripts/tools/make-worlds.js: entry slug TAB the worlds it belongs to (|-separated). Read by build-pages.ps1.\n' + Object.keys(ENTRYOUT).sort().map(s => s + '\t' + ENTRYOUT[s].join('|')).join('\n') + '\n';
let bad = 0, written = 0;
for (const [f, t] of Object.entries(pages)) { const p = path.join(R, f), now = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
  if (now === t) continue; if (CHECK) { console.log('out of date: ' + f); bad++; continue; }
  fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); written++; }
if (!CHECK) for (const f of fs.readdirSync(path.join(R, 'worlds'))) if (!pages['worlds/' + f]) { fs.unlinkSync(path.join(R, 'worlds', f)); console.log('removed worlds/' + f); }
if (CHECK) { console.log(bad ? bad + ' world files out of date: run node scripts/tools/make-worlds.js' : 'world pages up to date'); process.exit(bad ? 1 : 0); }
console.log(WORLDS.length + ' worlds; ' + written + ' files written');
