// The subject's main page, and state pages told in more detail (12 Dec 2026; the built pages, no browser).
// An entry whose subject has a profile, or a state page of its own, names it in a box under its title (a.enc-main),
// not in a line at its foot; every state of scripts/state-more/ shows its longer text with the article it follows.
const fs = require('fs'), path = require('path'), R = process.argv[2];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
// entries of profiled subjects (ENC_LINKS.self: profile name -> entry slug)
const EL = new Function(read('encyclopedia-links.js').replace(/^\s*const /gm, 'var ') + ';return ENC_LINKS')();
const self = Object.entries(EL.self || {}).filter(([, slug]) => fs.existsSync(path.join(R, 'encyclopedia', slug)));
const box = slug => { const s = read('encyclopedia/' + slug), m = s.match(/<a class="enc-main" href="([^"]+)">/); return { s, href: m && m[1], at: m ? s.indexOf(m[0]) : -1, desc: s.indexOf('class="enc-desc"') }; };
const bad = [], foot = [];
for (const [, slug] of self) { const b = box(slug); if (!b.href || b.at > b.desc || !fs.existsSync(path.join(R, b.href.replace(/^\//, '')))) bad.push(slug); if (/>Full profile: /.test(b.s)) foot.push(slug); }
ok('every entry of a profiled subject names its profile above the description', self.length > 900 && !bad.length, [self.length, bad.slice(0, 6)]);
ok('no entry keeps the old foot line', !foot.length, foot.slice(0, 6));
const pat = box('pataliputra');
ok('Pataliputra points to its city profile, with its emblem', pat.href === '/city/pataliputra' && /enc-main"[^>]*><img src="\/logos\/thumbs\//.test(pat.s.slice(pat.at, pat.at + 200)), pat.href);
// state pages told in more detail
const SM = {}; for (const f of fs.readdirSync(path.join(R, 'scripts', 'state-more'))) Object.assign(SM, JSON.parse(read('scripts/state-more/' + f)));
const ids = Object.keys(SM), miss = [];
for (const id of ids) {
  const p = path.join(R, 'state', id); if (!fs.existsSync(p)) { miss.push(id + ' (no page)'); continue; }
  const s = fs.readFileSync(p, 'utf8'), sec = (s.match(/<section class="st-deep enc-more">([\s\S]*?)<\/section>/) || [])[1] || '';
  const heads = [...sec.matchAll(/<h2 class="st-deep-h">([^<]+)<\/h2>/g)].map(m => m[1]);
  if (heads.length !== SM[id].s.length || !sec.includes('This account follows the Wikipedia article') || /\b(undefined|NaN)\b/.test(sec)) miss.push(id);
}
ok('every state told in more detail shows its sections and its source', ids.length >= 70 && !miss.length, [ids.length, miss.slice(0, 6)]);
const md = read('state/gwalior-state');
ok('the longer text stands under the state\'s own history and is gold-linked', md.indexOf('class="st-deep') > md.indexOf('<h2>Origins</h2>') && /<section class="st-deep[\s\S]*?class="enc-link"/.test(md));
const css = read('shared.css');
ok('styled, and hidden in Kids mode as the entries\' longer texts are', /\.enc-main \{/.test(css) && /\.st-text \.st-deep-h \{/.test(css) && /\[data-kids="1"\] \.enc-more \{ display: none; \}/.test(css));
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
