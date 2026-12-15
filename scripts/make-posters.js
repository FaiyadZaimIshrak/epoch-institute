'use strict';
// The share posters: images/og/*.jpg, 1200x630, the pictures that Facebook, Messenger, WhatsApp, X and the rest show
// when a page of the site is shared. Drawn by scripts/posters/poster.html from the site's own data and pages:
//   profiles   images/og/<slug>.jpg            emblem, picture (home-data.js HOME_PICS), dates, rise-and-fall curve
//   days       images/og/day-<month>-<day>.jpg  the day's events and its picture (data/days)
//   countries  images/og/country-<slug>.jpg     the country lit up on its map (from the country page)
//   centuries  images/og/century-<slug>.jpg     the world map of the century, its counts and great powers
//   speeches   images/og/speech-<slug>.jpg      the key passage and the speaker's portrait
//   songs      images/og/song-<slug>.jpg        the title, its own name, the first lines of its words
//   paths      images/og/path-<slug>.jpg        the path's pictures
//   societies  images/og/society-<slug>.jpg    the social ladder: its pictures and ranks (data/societies)
//   pages      images/og/page-<name>.jpg, images/og/default.jpg   the main sections
// Usage: node scripts/make-posters.js [profiles|days|countries|centuries|speeches|songs|paths|societies|pages ...] [--only=a,b] [--out=dir]
// (no kind: all of them; --only: posters whose file name contains one of the words; --out: write there instead,
// for a look before replacing; --dump=file.json: write the jobs and stop, for another driver of poster.html).
// Writes a poster only when its bytes changed. Needs Node and Playwright: once,
//   npm install --prefix scripts playwright-core
// (scripts/node_modules, git-ignored; on Windows it drives the installed Edge, so no browser is downloaded).
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2), opt = {};
args.filter(a => a.startsWith('--')).forEach(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); opt[m[1]] = m[2] || true; });
const KINDS = args.filter(a => !a.startsWith('--'));
const OUT = opt.out ? path.resolve(opt.out) : path.join(ROOT, 'images', 'og');
const ONLY = opt.only ? String(opt.only).split(',') : null;

// ── data ─────────────────────────────────────────────────────────────────────────────────────────────────────────
function read(f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }
const ctx = { console }; vm.createContext(ctx);
function load(f) { vm.runInContext(read(f).replace(/^(const|let) /mg, 'var '), ctx, { filename: f }); }
['shared-data.js', 'home-data.js', 'speeches-data.js', 'reading-paths.js', 'encyclopedia-data.js'].forEach(load);
const { EMPIRES, EMPIRE_INFO, HOME_PICS, HOME_COUNTS, SPEECHES, READING_PATHS, ENCYCLOPEDIA } = ctx;
// the scores (epoch-stats.js also wires its radar to the page: run apart, with a stand-in page)
const sctx = { document: { addEventListener() {} }, window: {} }; vm.createContext(sctx); vm.runInContext(read('epoch-stats.js'), sctx, { filename: 'epoch-stats.js' });
const EMPIRE_STATS_BY_NAME = sctx.EMPIRE_STATS_BY_NAME;
const ENC = {}; ENCYCLOPEDIA.forEach(e => { ENC[e.slug] = e; });
const POL = JSON.parse(read('data/polities.json'));
const BYPROF = {}; POL.nodes.forEach(n => { if (n.p) BYPROF[n.p] = n; });
const exists = f => fs.existsSync(path.join(ROOT, f.replace(/^\//, '')));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function jpegSize(f) {   // [w, h] of a JPEG (its SOF marker)
  try {
    const b = fs.readFileSync(path.join(ROOT, f.replace(/^\//, '')));
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xFF) { i++; continue; }
      const m = b[i + 1]; if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
      const len = b.readUInt16BE(i + 2);
      if ((m >= 0xC0 && m <= 0xC3) || (m >= 0xC5 && m <= 0xC7) || (m >= 0xC9 && m <= 0xCB) || (m >= 0xCD && m <= 0xCF)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + len;
    }
  } catch (e) {}
  return null;
}
// an entry's picture: the 800 px game picture where there is one, else the encyclopedia's
function picOf(slug, top) {
  const e = ENC[slug]; if (!e || !e.img) return null;
  const big = '/images/games/' + slug + '.jpg', src = exists(big) ? big : e.img, sz = jpegSize(src);
  return { src, w: sz && sz[0], h: sz && sz[1], top, credit: creditOf(e) };
}
function creditOf(e) {
  const c = e && e.credit; if (!c) return '';
  // (some artists' names came through twice: "Unknown authorUnknown author")
  return 'Picture: ' + [String(c.artist || '').replace(/^(.{3,}?)\1$/, '$1'), c.licence].filter(Boolean).join(' · ').replace(/\s+/g, ' ');
}
const text = s => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#8217;/g, '’').replace(/&#8211;/g, '–').replace(/&rarr;/g, '→').replace(/\s+/g, ' ').trim();
const grab = (html, re) => { const m = re.exec(html); return m ? m[1] : ''; };
function firstSentence(t, max) {
  const m = String(t || '').match(/^.+?[a-z0-9)’']{2}[.!?](?=\s|$)/); let s = m ? m[0] : String(t || '');
  if (max && s.length > max) s = s.slice(0, s.lastIndexOf(' ', max - 1)) + '…';
  return s;
}
const yr = y => y < 0 ? (-y) + ' BCE' : y + ' CE';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ── jobs ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const JOBS = { profiles: [], days: [], countries: [], centuries: [], speeches: [], songs: [], paths: [], societies: [], essays: [], months: [], pages: [] };

// profiles kept out of the home page's featured rotation (scripts/home-pictures.tsv "hide") get no emblem on the poster
// a Mythology tradition's poster (Dec 2026) shows the picture of its best-known god whose entry has one (Wikipedia
// editions in scripts/myth/ledger.tsv; the god's entry through scripts/kinds/self.tsv)
const MYTHPIC = {};
if (fs.existsSync(path.join(ROOT, 'scripts/myth/deities.js'))) {
  const mc = {}; vm.createContext(mc); vm.runInContext(read('scripts/myth/deities.js'), mc, { filename: 'deities.js' });
  const ed = {}; read('scripts/myth/ledger.tsv').split(/\r?\n/).forEach(l => { const c = l.split('\t'); if (c[5]) ed[c[5]] = +c[3] || 0; });
  const self = {}; read('scripts/kinds/self.tsv').split(/\r?\n/).forEach(l => { const c = l.split('\t'); if (c[1]) self[c[0]] = c[1]; });
  const best = {};
  mc.DEITIES.forEach(d => { const sl = self[d.name], e = sl && ENC[sl], n = ed[d.slug || ctx.toSlug(d.name)] || 0; if (!e || !e.img) return;
    const t = mc.MYTH_TRADITIONS[d.tradition]; if (!best[t] || n > best[t][1]) best[t] = [sl, n]; });
  Object.keys(best).forEach(t => { MYTHPIC[t] = best[t][0]; });
}
const HIDDEN = {}; read('scripts/home-pictures.tsv').split(/\r?\n/).forEach(l => { const c = l.split('\t'); if (c[2] && /\bhide\b/.test(c[2])) HIDDEN[c[0]] = 1; });
EMPIRES.forEach(e => {
  const slug = ctx.toSlug(e.name), url = ctx.profileUrl(e), html = exists(url) ? read(url.slice(1)) : '';
  const node = BYPROF[url], type = node && node.t && node.t !== 'other' ? node.t.replace(/-/g, ' ') : ctx.profileSubtype(e).toLowerCase();
  const period = text(grab(html, /Period<\/span><span class="info-stat-val">(.*?)<\/span>/)), dur = text(grab(html, /Duration<\/span><span class="info-stat-val">(.*?)<\/span>/));
  const region = text(grab(html, /<p class="profile-detail-region">(.*?)<\/p>/)) || e.region;
  const hp = HOME_PICS[e.name], pic = hp && hp.slug ? picOf(hp.slug, hp.top) : e.kind === 'mythology' && MYTHPIC[e.name] ? picOf(MYTHPIC[e.name], 25) : null;
  const logo = HIDDEN[e.name] ? null : ['/logos-src/' + e.name + '.png', '/logos/' + e.name + '.png'].find(exists);
  const pts = e.points || [], from = pts.length ? yr(pts[0][0]) : '', last = pts.length ? pts[pts.length - 1][0] : 0;
  const pk = e.kind && ctx.PROFILE_KINDS[e.kind];
  if (pk && !pk.chart) {
    // a religion or language: its kind and region (the page header already reads "Religion · <region>"), its span as
    // a band on the timeline of recorded history instead of a power curve
    const c = s => s ? 'c. ' : '';
    // a culture's or movement's Period row is its own sentence on the period ("c. 1500 BCE to around the turn of the
    // Common Era: Early Nok …"): the poster gives the span instead, and the teaser keeps its room
    const own = (pk.facts || []).some(r => r[0] === 'period');
    JOBS.profiles.push({ kind: 'profile', file: slug + '.jpg', name: e.name, kicker: region === e.region ? pk.single + ' · ' + region : region,
      // a myth's poster gives its verdict under the claim, never the claim alone (a poster travels without its page)
      sub: e.kind === 'myth' ? 'Verdict: ' + esc(e.verdict) : esc(own ? ctx.profileSpanText(e) : (period || ctx.profileSpanText(e))), tease: firstSentence(EMPIRE_INFO[e.name], 170), emblem: logo ? encodeURI(logo) : '',
      pic: pic ? { src: pic.src, w: pic.w, h: pic.h, top: pic.top } : null, points: [],
      span: e.span ? [e.start, e.end == null ? 2025 : e.end, e.span, ''] : [e.start, e.end == null ? 2025 : e.end, c(e.circa) + yr(e.start), e.end == null ? 'today' : c(e.endCirca) + yr(e.end)],
      url: 'the-epoch-institute.org' + url, credit: pic ? pic.credit : '' });
    return;
  }
  JOBS.profiles.push({ kind: 'profile', file: slug + '.jpg', name: e.name, kicker: region + ' · ' + type.replace(/\b\w/g, c => c.toUpperCase()),
    sub: esc(period || (from + ' – ' + yr(last))) + (dur ? ' <span style="color:#a1957f">· ' + esc(dur.replace(/yrs$/, 'years')) + '</span>' : ''),
    tease: firstSentence(EMPIRE_INFO[e.name], 170), emblem: logo ? encodeURI(logo) : '', pic: pic ? { src: pic.src, w: pic.w, h: pic.h, top: pic.top } : null,
    points: pts, from, to: last >= 2025 && node && node.e == null ? 'today' : yr(last), url: 'the-epoch-institute.org' + url, credit: pic ? pic.credit : '' });
});

fs.readdirSync(path.join(ROOT, 'data/days')).filter(f => /^\d\d-\d\d\.json$/.test(f)).sort().forEach(f => {
  const d = JSON.parse(read('data/days/' + f)), mo = +f.slice(0, 2), day = +f.slice(3, 5), title = day + ' ' + MONTHS[mo - 1];
  const slug = MONTHS[mo - 1].toLowerCase() + '-' + day, evs = d.events || [];
  const pic = d.pic ? picOf(d.pic[1]) : null, who = d.pic && ENC[d.pic[1]];
  JOBS.days.push({ kind: 'day', file: 'day-' + slug + '.jpg', title, day: String(day), month: MONTHS[mo - 1], kicker: 'On this day in history', total: evs.length,
    events: evs.slice(0, 5).map(e => ({ y: String(Math.abs(e.year)), era: e.year < 0 ? 'BCE' : '', t: e.title })),
    pic: pic && { src: pic.src, w: pic.w, h: pic.h, top: 25 }, cap: who ? esc(who.name) : '', url: 'the-epoch-institute.org/today-in-history/' + slug, credit: pic ? pic.credit : '' });
});

fs.readdirSync(path.join(ROOT, 'countries')).filter(f => /^[a-z0-9-]+$/.test(f) && f !== 'index').sort().forEach(slug => {
  const html = read('countries/' + slug), lede = text(grab(html, /<header class="ref-head cty-head">[\s\S]*?<p class="ref-lede">([\s\S]*?)<\/p>/));
  const map = grab(html, /(<svg class="map map-cty"[\s\S]*?<\/svg>)/);
  const n = (re) => { const m = re.exec(lede); return m ? m[1] : null; };
  const st = n(/^([\d,]+) recorded states?/), pr = n(/(\d+) of them (?:has|have) a full profile/) || n(/(\d+) (?:has|have) a full profile/), ru = n(/(\d+) outside powers? ruled here/);
  const stats = [st && [st, 'recorded states'], pr && [pr, pr === '1' ? 'full profile' : 'full profiles'], ru && [ru, ru === '1' ? 'power ruled here' : 'powers ruled here']].filter(Boolean);
  const range = grab(lede, /(from .*? to [^.]*?)\./) || (grab(lede, /(from [^.]*?\))\./) ? grab(lede, /(from [^.]*?\))\./) + ' onwards' : '');
  JOBS.countries.push({ kind: 'country', file: 'country-' + slug + '.jpg', title: text(grab(html, /<h1[^>]*>(.*?)<\/h1>/)), kicker: text(grab(html, /<p class="cty-kicker">(.*?)<\/p>/)),
    map, stats, tease: range ? range.charAt(0).toUpperCase() + range.slice(1) + '.' : firstSentence(lede, 160), url: 'the-epoch-institute.org/countries/' + slug });
});

fs.readdirSync(path.join(ROOT, 'centuries')).filter(f => /^[a-z0-9-]+$/.test(f) && f !== 'index').forEach(slug => {
  const html = read('centuries/' + slug), lede = text(grab(html, /<header class="ref-head cen-head">[\s\S]*?<p class="ref-lede">([\s\S]*?)<\/p>/));
  const m = /^(\d+)(?:st|nd|rd|th)-century(-bce)?$/.exec(slug), c = +m[1];
  const sub = m[2] ? (c * 100 - 1) + '–' + ((c - 1) * 100 || 1) + ' BCE' : ((c - 1) * 100 || 1) + '–' + (c * 100 - 1) + ' CE';
  const ex = /([\d,]+) recorded states existed/.exec(lede), fo = /([\d,]+) were founded/.exec(lede), en = /([\d,]+) came to an end/.exec(lede);
  const stats = [ex && [ex[1], 'states existed'], fo && [fo[1], 'were founded'], en && [en[1], 'came to an end']].filter(Boolean);
  // the great powers: the profile links of the page's powers list, as emblems
  const sec = grab(html, /(<h2 class="ref-sec-title">Great powers[\s\S]*?<\/section>)/) || '';
  const powers = [], seen = {};
  (sec.match(/href="\/empire\/[a-z0-9-]+"/g) || []).forEach(h => {
    const u = h.slice(6, -1), e = EMPIRES.find(x => ctx.profileUrl(x) === u);
    if (e && !seen[u] && powers.length < 4) { seen[u] = 1; const lg = '/logos/thumbs/' + e.name + '.png'; if (exists(lg)) powers.push(encodeURI(lg)); }
  });
  JOBS.centuries.push({ kind: 'century', file: 'century-' + slug + '.jpg', title: text(grab(html, /<h1[^>]*>(.*?)<\/h1>/)).replace(/\bcentury\b/, 'Century'), kicker: text(grab(html, /<p class="cty-kicker">(.*?)<\/p>/)),
    sub, stats, powers, map: grab(html, /(<svg class="map map-world[^"]*"[\s\S]*?<\/svg>)/), url: 'the-epoch-institute.org/centuries/' + slug });
});

SPEECHES.forEach(s => {
  const pic = picOf(s.speakerSlug, 18), para = s.kind === 'paraphrase';
  JOBS.speeches.push({ kind: 'speech', file: 'speech-' + s.slug + '.jpg', kicker: 'Great speeches · ' + s.display, quote: para ? s.excerpt : s.excerpt, para,
    by: s.speaker, what: s.title, pic: pic && { src: pic.src, top: 18 }, url: 'the-epoch-institute.org/speeches/' + s.slug, credit: pic ? pic.credit : '' });
});

// songs (Nov 2026): song-<slug>.jpg, from scripts/songs/songs.json (written by make-data.js): the title, its own name and
// date, the first lines of the printed words (never a withheld song's, nor one under a caution note), else the story's
// first line
const SONGS = JSON.parse(read('scripts/songs/songs.json'));
SONGS.forEach(s => {
  const loc = String(s.local || '').split(' / ')[0].trim(), lang = (s.langs && s.langs[0] && s.langs[0].code) || '';
  const own = loc && loc.toLowerCase() !== String(s.title).toLowerCase() ? loc : '';
  const big = own && /[^\u0000-ɏḀ-ỿ]/.test(own) && [...own].length <= 8 ? own : '';
  const d0 = String(s.date || ''), d1 = d0.split(/;s*/)[0];
  const when = s.undated ? 'date unknown' : d0.length <= 40 ? d0 : d1.length <= 44 ? d1 : (s.year < 0 ? 'c. ' + (-s.year) + ' BCE' : 'c. ' + s.year);
  const chips = [...(s.types || []).slice(0, 2), ...(s.langs || []).map(l => l.name).slice(0, 2), s.region].filter(Boolean);
  let lines = [], en = [];
  // nor words under a licence that asks for credit (the three ETCSL texts, CC BY-NC-SA): a poster has no room for the credit line
  const lic = s.text && s.text.parts ? Object.keys(s.text.parts).some(k => /CC BY/i.test(String(s.text.parts[k].licence || ''))) : false;
  const t = s.text && !s.withheld && !s.caution && !lic ? s.text.parts : null;
  if (t && t.orig) {
    lines = t.orig.stanzas.flat().filter(l => l.trim()).slice(0, 4);
    if (lang !== 'en' && s.text.aligned && t.en) en = t.en.stanzas.flat().filter(l => l.trim()).slice(0, 4);
  }
  JOBS.songs.push({ kind: 'song', file: 'song-' + s.slug + '.jpg', kicker: 'Songs in history · ' + String(s.culture).split(/;s*/)[0], title: s.title, chips,
    sub: [own, when].filter(Boolean).join(' · '), lang, big, lines, en, tease: s.kid || firstSentence(text(s.story), 220),
    url: 'the-epoch-institute.org/songs/' + s.slug });
});

// as the path pages' strips (build-pages.ps1 PathThumbs): one picture per Commons file (two entries can share one),
// maps, plans and diagrams last (PicIsChart, read from the file's Commons address)
const ENC_SRC = {}; ENCYCLOPEDIA.forEach(e => { if (e.img && e.credit && e.credit.source) ENC_SRC[e.img] = e.credit.source; });
const isChart = src => /\.svg$/i.test(src) || /(?<![a-z])(map|maps|mapa|carte|karte|locator|location|diagram|plan|territory|territories|extent)(?![a-z])/i.test(src);
READING_PATHS.forEach(p => {
  const all = [], seen = {};
  p.steps.forEach(st => { if (!st.img) return; const src = ENC_SRC[st.img] || '', key = src || st.img; if (seen[key]) return; seen[key] = 1; all.push({ src: st.img, top: 25, chart: isChart(src) }); });
  const pics = all.filter(x => !x.chart).concat(all.filter(x => x.chart)).slice(0, 6).map(x => ({ src: x.src, top: x.top }));
  JOBS.paths.push({ kind: 'mosaic', file: 'path-' + p.slug + '.jpg', kicker: 'Reading path · ' + p.steps.length + ' stops', title: p.title, tease: p.tagline, pics,
    chips: p.steps.slice(0, 5).map(st => st.name.length > 30 ? st.name.slice(0, st.name.lastIndexOf(' ', 28)) + '…' : st.name),
    url: 'the-epoch-institute.org/paths/' + p.slug, credit: 'Pictures: Wikimedia Commons, credited on the page' });
});

// the social ladders (data/societies/<slug>.json, written by build-pages.ps1): the society's picture and its ranks'
// pictures, full size (the data names the 112 px copies), and its ranks from the top. An even number of pictures (6, 4
// or 2): the mosaic has two columns below six, and an odd count left a hole in the grid
const fullPic = p => p ? p.replace('/thumbs/', '/') : p;
// a rank as a chip: its own name first, the English one in brackets while the chip stays short ("Pipiltin (Nobles)")
const socChip = t => !t.loc ? t.name : t.one ? t.loc : (t.loc + ' (' + t.name + ')').length <= 30 ? t.loc + ' (' + t.name + ')' : t.loc;
const SOCS = fs.existsSync(path.join(ROOT, 'data', 'societies')) ? fs.readdirSync(path.join(ROOT, 'data', 'societies')).filter(f => f.endsWith('.json')).map(f => JSON.parse(read('data/societies/' + f))) : [];
SOCS.forEach(d => {
  const all = [d.img].concat(d.tiers.map(t => t.pic)).filter(Boolean).map(fullPic).filter((p, i, a) => a.indexOf(p) === i);
  const pics = all.slice(0, all.length >= 6 ? 6 : all.length >= 4 ? 4 : all.length >= 2 ? 2 : 1).map(src => ({ src, top: 25 }));
  JOBS.societies.push({ kind: 'mosaic', file: 'society-' + d.slug + '.jpg', kicker: 'Social ladder · ' + d.period.replace(/\s*\(.*\)\s*$/, ''), title: 'Social Hierarchy of ' + d.of, tease: (d.title || '').split(/:\s*/)[1] || '',
    pics, chips: d.tiers.slice(0, 6).map(socChip), url: 'the-epoch-institute.org/societies/' + d.slug, credit: 'Pictures: Wikimedia Commons, credited on the page' });
});
// the essays of the Research Series (essay-<slug>.jpg, 26 Nov 2026): the essay's own picture, then the home pictures of
// the profiles it lists, an even number so the mosaic has no hole; title and subtitle from the source's header
const evenPics = a => a.slice(0, a.length >= 6 ? 6 : a.length >= 4 ? 4 : a.length >= 2 ? 2 : 1);
const PROFBYSLUG = {}; EMPIRES.forEach(e => { PROFBYSLUG[ctx.toSlug(e.name)] = e; });
fs.readdirSync(path.join(ROOT, 'scripts', 'essays')).filter(f => /^\d\d-[a-z0-9-]+\.html$/.test(f)).sort().forEach(f => {
  const hd = {}; (/^<!--([\s\S]*?)-->/.exec(read('scripts/essays/' + f)) || ['', ''])[1].split(/\r?\n/).forEach(l => { const k = /^([a-z]+):\s*(.*)$/.exec(l.trim()); if (k) hd[k[1]] = k[2]; });
  const slug = f.slice(3, -5), no = +f.slice(0, 2), seen = {}, all = [];
  const push = s => { const p = s && picOf(s, 25); if (p && !seen[p.src]) { seen[p.src] = 1; all.push({ src: p.src, top: 25 }); } };
  push(String(hd.picture || '').split('|')[0]);
  String(hd.profiles || '').split(',').map(s => s.trim()).filter(Boolean).forEach(s => { const e = PROFBYSLUG[s], hp = e && !HIDDEN[e.name] && HOME_PICS[e.name]; if (hp && hp.slug) push(hp.slug); });
  JOBS.essays.push({ kind: 'mosaic', file: 'essay-' + slug + '.jpg', kicker: 'Research Series · Essay ' + no, title: hd.title, tease: hd.subtitle || '', pics: evenPics(all),
    url: 'the-epoch-institute.org/essays/' + slug, credit: 'Pictures: Wikimedia Commons, credited on the site' });
});
// the months in history (month-<name>.jpg): the first pictures of the built page's best-known events, full size; no maps,
// no picture on more than two months' posters (Napoleon and Washington led most of them), and not those of MONSKIP
// (looked at on contact sheets: a present-day leader, Stalin)
const MONSKIP = { 'barack-obama': 1, 'joseph-stalin': 1 }, MONUSED = {};
MONTHS.forEach(mo => {
  const slug = mo.toLowerCase(); if (!exists('/today-in-history/' + slug)) return;
  const html = read('today-in-history/' + slug), seen = {}, all = [];
  (html.match(/src="\/images\/encyclopedia\/thumbs\/[a-z0-9-]+\.jpg"/g) || []).forEach(s => { const sl = s.slice(s.lastIndexOf('/') + 1, -5), p = picOf(sl, 25), cs = ENC[sl] && ENC[sl].credit && ENC[sl].credit.source || '';
    if (p && !seen[p.src] && !MONSKIP[sl] && !isChart(cs) && (MONUSED[sl] || 0) < 2 && all.length < 6) { seen[p.src] = 1; MONUSED[sl] = (MONUSED[sl] || 0) + 1; all.push({ src: p.src, top: 25 }); } });
  JOBS.months.push({ kind: 'mosaic', file: 'month-' + slug + '.jpg', kicker: 'This month in history', title: mo + ' in History', tease: 'The best-known events of the month, its festivals and songs, and the people born and died in it, day by day.',
    pics: evenPics(all), chips: ['Events', 'Festivals', 'Born and died', 'Calendar'], url: 'the-epoch-institute.org/today-in-history/' + slug, credit: 'Pictures: Wikimedia Commons, credited on the page' });
});
// the main sections
const fmt = n => Number(n).toLocaleString('en-GB');
const EMB = EMPIRES.filter(e => !e.id).map(e => '/logos/thumbs/' + e.name + '.png').filter(exists).map(encodeURI);
const pick = (slugs) => slugs.map(s => picOf(s, 25)).filter(Boolean).map(p => ({ src: p.src, top: p.top }));
const GAMEPICS = fs.readdirSync(path.join(ROOT, 'images/games')).filter(f => f.endsWith('.jpg')).map(f => f.slice(0, -4));
const nStates = POL.nodes.length;
function page(name, j) { JOBS.pages.push(Object.assign({ file: name === 'default' ? 'default.jpg' : 'page-' + name + '.jpg', url: 'the-epoch-institute.org' }, j)); }
page('default', { kind: 'tiles', tiles: EMB.slice(0, 96), kicker: 'Historical & societal research', title: 'The Epoch Institute', sub: 'Histories of states, empires and civilisations',
  chips: [EMPIRES.length + ' profiles', fmt(HOME_COUNTS.entries) + ' encyclopedia entries', fmt(nStates) + ' states', '365 days in history'] });
page('profiles', { kind: 'tiles', tiles: EMB.slice(0, 96), kicker: 'Profiles', title: 'States and empires', sub: EMPIRES.length + ' profiles, from Elam to the present', chips: ['Rise and fall', 'Key events', 'Emblems', 'Sources'], url: 'the-epoch-institute.org/profiles' });
page('games', { kind: 'mosaic', pics: pick(['great-wall-of-china', 'cleopatra-vii', 'rosetta-stone', 'bayeux-tapestry', 'borobudur', 'napoleon']), kicker: 'History games', title: 'Play with the past',
  tease: 'Ten games built from real pictures and real dates, with a daily crossword, Connections, Who Said It? and Daily Ten for everyone.', chips: ['Crossword', 'Connections', 'Who Said It?', 'Emblem Pairs', 'Globe Hunt', 'Which Came First?', 'Picture Puzzle', 'Word Hunt', 'Guess the Year'], url: 'the-epoch-institute.org/games' });
const DECKS = (read('flashcards').match(/data-deck="/g) || []).length, CARDS = (read('flashcards').match(/data-n="(\d+)"/g) || []).reduce((a, m) => a + +m.slice(8, -1), 0);
page('flashcards', { kind: 'mosaic', pics: pick(['confucius', 'akbar', 'code-of-hammurabi', 'charlemagne', 'elizabeth-i', 'mansa-musa']), kicker: 'Flashcards', title: 'Learn a few cards a day',
  tease: fmt(CARDS) + ' cards in ' + DECKS + ' decks: the words of history, the faces of every century, the capitals and the turning points of the profiles.', chips: ['Glossary', 'Faces of the past', 'Capitals', 'Key events', 'Reading paths'], url: 'the-epoch-institute.org/flashcards' });
page('quiz', { kind: 'mosaic', pics: pick(['genghis-khan', 'machu-picchu', 'mansa-musa', 'hagia-sophia', 'joan-of-arc', 'confucius']), kicker: 'History quiz', title: 'A new puzzle every day',
  tease: 'Four clues, one answer: a profile, a person, an event, a place, an idea or a work.', url: 'the-epoch-institute.org/quiz' });
page('speeches', { kind: 'mosaic', pics: pick(SPEECHES.map(s => s.speakerSlug)).filter((p, i, a) => a.findIndex(q => q.src === p.src) === i).slice(0, 6), kicker: 'Great speeches', title: 'The words that moved history',
  tease: SPEECHES.length + ' speeches from King Wu of Zhou to Reagan: the setting, the key passage and what followed.', url: 'the-epoch-institute.org/speeches/' });
page('write', { kind: 'mosaic', pics: pick(['rosetta-stone', 'behistun-inscription', 'edicts-of-ashoka', 'linear-b', 'mesha-stele', 'cyrus-cylinder']), kicker: 'Write in ancient scripts', title: 'Write like a scribe',
  tease: 'Cuneiform, hieroglyphs, Linear B, runes, Brahmi and more: twelve languages of the past, every sign with its sound.', chips: ['12 languages', '18 scripts', 'Save it as a picture'], url: 'the-epoch-institute.org/write' });
page('faiths', { kind: 'mosaic', pics: pick(['borobudur', 'golden-temple', 'dome-of-the-rock', 'hagia-sophia', 'angkor-wat', 'pyramid-of-the-sun']), kicker: 'Faith maps', title: 'How the religions spread',
  tease: 'Eighteen religions on a turning globe, century by century: where each began, how it spread and where it last lived on.', chips: ['18 religions', 'On a globe', 'Compare two faiths'], url: 'the-epoch-institute.org/faiths' });
page('paths', { kind: 'mosaic', pics: READING_PATHS.slice(0, 6).map(p => p.steps.find(s => s.img)).filter(Boolean).map(s => ({ src: s.img, top: 25 })), kicker: 'Reading paths', title: 'Themed routes through history',
  tease: READING_PATHS.length + ' paths through the profiles and the encyclopedia, each stop with a reason to read it.', url: 'the-epoch-institute.org/paths/' });
page('encyclopedia', { kind: 'mosaic', pics: pick(['julius-caesar', 'battle-of-hastings', 'great-pyramid-of-giza', 'confucius', 'hagia-sophia', 'joan-of-arc']), kicker: 'Encyclopedia', title: 'The Encyclopedia',
  tease: fmt(HOME_COUNTS.entries) + ' entries on the people, events, places and ideas of the past, ' + fmt(HOME_COUNTS.images) + ' of them with pictures.', url: 'the-epoch-institute.org/encyclopedia/' });
page('today', { kind: 'mosaic', pics: pick(['julius-caesar', 'storming-of-the-bastille', 'hagia-sophia', 'elizabeth-i', 'magna-carta', 'genghis-khan']), kicker: 'Today in history', title: 'On this day',
  tease: 'What happened on every day of the year, from the ancient world to the present.', chips: ['365 days', 'Anniversaries', 'International days'], url: 'the-epoch-institute.org/today-in-history/' });
const KIDSDOORS = read('scripts/kids-corner.tsv').split(/\r?\n/).filter(l => l.startsWith('@')).map(l => l.split('\t')[3]).filter(Boolean);
page('kids', { kind: 'mosaic', theme: 'kids', pics: pick(KIDSDOORS).slice(0, 6), kicker: 'Kids corner', title: 'History for young explorers',
  tease: 'Pictures, facts and games about the past, made for young readers.', chips: ['Fact of the day', 'Sixteen themes', 'Games and a crossword'], url: 'the-epoch-institute.org/kids' });
const mapOf = c => (JOBS.centuries.find(j => j.file === 'century-' + c + '.jpg') || JOBS.centuries[0] || {}).map;
page('atlas', { kind: 'century', map: mapOf('16th-century'), kicker: 'The atlas', title: 'The world in any year', sub: '3500 BCE to today', stats: [[fmt(nStates), 'states'], ['5,500', 'years']], powers: [], url: 'the-epoch-institute.org/atlas' });
page('states', { kind: 'century', map: mapOf('13th-century'), kicker: 'States', title: 'Every recorded state', sub: 'Kingdoms, empires, republics and chiefdoms', stats: [[fmt(nStates), 'states'], [fmt(POL.links.length), 'relations']], powers: [], url: 'the-epoch-institute.org/state/' });
page('countries', { kind: 'century', map: mapOf('19th-century'), kicker: 'Country histories', title: 'Each land through time', sub: 'The states that rose and fell where countries are today', stats: [[String(JOBS.countries.length), 'countries']], powers: [], url: 'the-epoch-institute.org/countries/' });
page('centuries', { kind: 'century', map: mapOf('5th-century-bce'), kicker: 'Centuries', title: 'One century at a time', sub: 'From the 30th century BCE to the 21st', stats: [[String(JOBS.centuries.length), 'centuries']], powers: [], url: 'the-epoch-institute.org/centuries/' });
const CURVED = ['Achaemenid Empire', 'Roman Empire', 'Abbasid Caliphate', 'Mongol Empire', 'Ottoman Empire', 'British Empire']
  .map(n => EMPIRES.find(e => e.name === n)).filter(Boolean);
page('explorer', { kind: 'curves', lines: CURVED.map(e => ({ name: e.name, points: e.points, color: e.color || '#c9a84c' })), from: -650, to: 2020,
  ticks: [[-500, '500 BCE'], [1, '1 CE'], [500, '500'], [1000, '1000'], [1500, '1500'], [2000, '2000']],
  kicker: 'Empire explorer', title: 'Rise and fall compared', sub: 'The power curves of ' + EMPIRES.filter(e => e.points).length + ' states and empires on one time line', url: 'the-epoch-institute.org/explorer' });
// the race's first race as race.js scores it: each curve times the state's weight (the mean of four scores) over ten,
// in the race's colours for the dark theme
const RACERS = ['Roman Empire', 'Han Dynasty', 'Parthian Empire', 'Kushan Empire'].map(n => EMPIRES.find(e => e.name === n)).filter(Boolean);
const weight = e => { const s = EMPIRE_STATS_BY_NAME[e.name] && EMPIRE_STATS_BY_NAME[e.name].stats; return s ? (s.militaryPower + s.territorialReach + s.economicStrength + s.historicalInfluence) / 4 : 4; };
page('race', { kind: 'curves', abs: 10, lines: RACERS.map((e, k) => ({ name: e.name, points: e.points.map(p => [p[0], p[1] * weight(e) / 10]), color: ['#3987e5', '#c98500', '#d55181', '#008300'][k] })),
  from: -260, to: 490, ticks: [[-200, '200 BCE'], [1, '1 CE'], [200, '200 CE'], [400, '400 CE']],
  kicker: 'The rise and fall race', title: 'Who led, and when?', sub: 'Race any four of ' + EMPIRES.filter(e => e.points).length + ' states and empires, year by year', url: 'the-epoch-institute.org/race' });
page('societies', { kind: 'mosaic', pics: SOCS.map(x => x.img && { src: fullPic(x.img), top: 25 }).filter(Boolean).slice(0, 6), kicker: 'Social ladders', title: 'From emperor to enslaved',
  tease: 'How ' + SOCS.length + ' societies ranked their people: who stood where, how many they were, and how people rose or fell.', chips: ['Born into history', 'Compare two societies', 'Order the Ranks'], url: 'the-epoch-institute.org/societies/' });
const INVN = read('scripts/inventions.tsv').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')).length;
page('inventions', { kind: 'mosaic', pics: pick(['antikythera-mechanism', 'quipu', 'oracle-bone-script', 'astrolabe', 'voltaic-pile', 'x-ray']), kicker: 'Inventions tree', title: 'What led to what',
  tease: INVN + ' inventions and discoveries, from stone tools to the World Wide Web: what each was built on, what it led to, and who made it first.', chips: ['Trace the road', 'By civilisation', 'Eleven lanes'], url: 'the-epoch-institute.org/inventions' });
page('governance', { kind: 'mosaic', pics: pick(['roman-senate', 'prince-elector', 'landsgemeinde', 'westminster-system', 'kurultai', 'louis-xiv']), kicker: 'Forms of government', title: 'Who should rule?',
  tease: 'Twenty forms of government, from the chiefdom and the city-state to monarchy, democracy and dictatorship: how each works, and the case for and against it.', chips: ['20 forms', 'Aristotle’s six', 'Compared'], url: 'the-epoch-institute.org/governance' });
const SONGN = fs.readdirSync(path.join(ROOT, 'scripts', 'songs')).filter(f => f.endsWith('.txt')).length;
page('songs', { kind: 'mosaic', pics: pick(['cantigas-de-santa-maria', 'god-save-the-king', 'amir-khusrau', 'griots', 'nine-songs', 'book-of-psalms']), kicker: 'Songs in history', title: 'The songs that came down to us',
  tease: SONGN + ' hymns, anthems, laments and folk songs handed down through history: who made them, what they say, and their words in English.', chips: ['Words and meaning', 'Romanized', 'Listen'], url: 'the-epoch-institute.org/songs/' });
page('connections', { kind: 'tiles', tiles: EMB.slice(0, 96), kicker: 'Connections', title: 'The states as a network', sub: 'Who ruled, succeeded and conquered whom', url: 'the-epoch-institute.org/connections' });
page('start', { kind: 'tiles', tiles: EMB.slice(0, 96), kicker: 'Find your way in', title: 'Where should you start?', sub: 'Four questions, and reading paths that suit you', url: 'the-epoch-institute.org/start' });

// ── render ───────────────────────────────────────────────────────────────────────────────────────────────────────
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/scripts/posters/poster.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'text/html' }); fs.createReadStream(f).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
function playwright() {   // from scripts/node_modules, EPOCH_PW (a folder whose node_modules has it, as scripts/tools/lib.js), else wherever Node finds it
  for (const m of ['playwright', 'playwright-core']) for (const paths of [[__dirname], process.env.EPOCH_PW ? [process.env.EPOCH_PW] : null, null]) {
    try { return require(paths ? require.resolve(m, { paths }) : m); } catch (e) {}
  }
  throw new Error('Playwright not found: npm install --prefix scripts playwright-core');
}
async function launch() {
  const pw = playwright();
  if (process.platform === 'win32') {
    try { return await pw.chromium.launch({ channel: 'msedge' }); } catch (e) {}
    // Edge 156 hands its start to a second process and the first exits, which closes Playwright's pipe: start it with a
    // debugging port instead (a port outlives the hand-over) and end it with Browser.close
    const exe = path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft', 'Edge', 'Application', 'msedge.exe');
    if (fs.existsSync(exe)) {
      const port = 9400 + Math.floor(Math.random() * 500), ud = path.join(require('os').tmpdir(), 'posters-edge-' + port);
      require('child_process').spawn(exe, ['--headless', '--no-first-run', '--disable-sync', '--hide-scrollbars', '--remote-debugging-port=' + port, '--user-data-dir=' + ud, 'about:blank'], { stdio: 'ignore' });
      for (let i = 0; i < 40; i++) {
        await new Promise(r => setTimeout(r, 250));
        try {
          const b = await pw.chromium.connectOverCDP('http://127.0.0.1:' + port), close = b.close.bind(b);
          // and remove its profile folder (about 0.5 GB each; Edge holds the files for a moment after closing)
          b.close = async () => { try { await (await b.newBrowserCDPSession()).send('Browser.close'); } catch (e) {} try { await close(); } catch (e) {} await new Promise(r => setTimeout(r, 500)); try { fs.rmSync(ud, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); } catch (e) {} };
          return b;
        } catch (e) {}
      }
    }
  }
  return pw.chromium.launch();
}
// the same poster rasterised a hair differently (the rotated emblem fields vary by a few levels from run to run):
// every pixel within 40 of 255 of the old one, where any real change of words or picture moves some by far more
function nearlySame(pg, oldBuf, buf) {
  // an old file that will not decode (a run stopped mid-write) counts as changed
  return pg.evaluate(async ([a, b]) => { try {
    const load = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });
    const [x, y] = await Promise.all([load(a), load(b)]);
    if (x.width !== y.width || x.height !== y.height) return false;
    const c = document.createElement('canvas'); c.width = x.width; c.height = x.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(x, 0, 0); const p = g.getImageData(0, 0, c.width, c.height).data;
    g.drawImage(y, 0, 0); const q = g.getImageData(0, 0, c.width, c.height).data;
    for (let i = 0; i < p.length; i++) if (Math.abs(p[i] - q[i]) > 40) return false;
    return true;
  } catch (e) { return false; } }, ['data:image/jpeg;base64,' + oldBuf.toString('base64'), 'data:image/jpeg;base64,' + buf.toString('base64')]);
}
(async () => {
  const list = (KINDS.length ? KINDS : Object.keys(JOBS)).flatMap(k => { if (!JOBS[k]) throw new Error('unknown kind ' + k); return JOBS[k]; })
    .filter(j => !ONLY || ONLY.some(w => j.file.includes(w)));
  if (opt.dump) { fs.writeFileSync(path.resolve(String(opt.dump)), JSON.stringify(list)); console.log('jobs: ' + list.length + ' → ' + opt.dump); return; }
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), browser = await launch();
  const pg = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
  let wrote = 0, same = 0, n = 0;
  for (const job of list) {
    await pg.evaluate(j => window.render(j), job);
    const warn = await pg.evaluate(() => window.check());
    if (warn.length) console.log('  ' + job.file + ': ' + warn.join(', '));
    const buf = await pg.screenshot({ type: 'jpeg', quality: 84, animations: 'disabled' });
    const f = path.join(OUT, job.file), old = fs.existsSync(f) ? fs.readFileSync(f) : null;
    if (old && (Buffer.compare(old, buf) === 0 || await nearlySame(pg, old, buf))) same++; else { fs.writeFileSync(f, buf); wrote++; }
    if (++n % 50 === 0) console.log(n + ' / ' + list.length);
  }
  await browser.close(); srv.close();
  console.log('posters: ' + list.length + ' drawn, ' + wrote + ' written, ' + same + ' unchanged → ' + path.relative(ROOT, OUT));
})().catch(e => { console.error(e); process.exit(1); });
