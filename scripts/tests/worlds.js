// Worlds of History (/worlds/, /worlds/<slug>; Dec 2026): the built pages, no browser. Every world of scripts/worlds.tsv has
// its page and a card on the index; each holds at least three profiles and forty entries; every address it links is a page
// of the site; no entry stands in a world whose years it misses by more than 200; the profiles' "Part of" table matches
// the pages; the slogans keep their rules; the pages are up to date, served, deployed, in the sitemap and the search.
const fs = require('fs'), path = require('path'), cp = require('child_process'), R = process.argv[2];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const W = []; let cur = null;
for (const l of read('scripts/worlds.tsv').split(/\r?\n/)) { if (!l || l[0] === '#') continue; const p = l.split('\t');
  if (p[0][0] === '@') { cur = { slug: p[0].slice(1), title: p[1] }; W.push(cur); } else if (p[0] === 'span') cur.span = [+p[1], +p[2]]; else if (p[0] === 'motto') cur.motto = p[1]; else if (p[0] === 'source') cur.source = p.slice(1).join('\t').trim(); }
ok('worlds.tsv names at least eight worlds, each with a span and a line', W.length >= 8 && W.every(w => w.span && w.motto), W.length);
ok('a slogan is at most 60 characters; a motto names where it is recorded', W.every(w => w.source || w.motto.length <= 60), W.filter(w => !w.source && w.motto.length > 60).map(w => w.slug));
const SPAN = {}; for (const f of fs.readdirSync(path.join(R, 'data', 'spans'))) Object.assign(SPAN, JSON.parse(read('data/spans/' + f)));
const exists = h => { h = h.split('#')[0].split('?')[0]; if (!h || h === '/') return true; const p = path.join(R, h.replace(/^\//, '')); return fs.existsSync(h.endsWith('/') ? path.join(p, 'index') : p); };
const thin = [], dead = [], far = [], missing = [], pages = {};
for (const w of W) { const f = 'worlds/' + w.slug; if (!fs.existsSync(path.join(R, f))) { missing.push(w.slug); continue; } const p = read(f); pages[w.slug] = p;
  const m = p.match(/<p class="wd-meta">[^<]*· (\d+) profiles · (\d+) entries<\/p>/); if (!m || +m[1] < 3 || +m[2] < 40) thin.push(w.slug + ' ' + (m ? m[1] + '/' + m[2] : '?'));
  const main = p.slice(p.indexOf('<main'), p.indexOf('</main>'));
  for (const x of main.matchAll(/href="(\/[^"]*)"/g)) if (!/^\/(atlas|journeys|inventions|kids|games)\b/.test(x[1]) && !exists(x[1])) dead.push(w.slug + ': ' + x[1]);
  for (const x of main.matchAll(/<li(?: class="wd-rough")?><a href="\/encyclopedia\/([a-z0-9-]+)">/g)) { const s = SPAN[x[1]]; if (!s || typeof s[0] !== 'number') continue; const a = s[0], b = typeof s[1] === 'number' ? s[1] : s[0]; if (b < w.span[0] - 200 || a > w.span[1] + 200) far.push(w.slug + ': ' + x[1] + ' ' + a); } }
ok('a page for every world', !missing.length, missing);
ok('every world holds at least three profiles and forty entries', !thin.length, thin);
ok('every address a world page links is a page of the site', !dead.length, dead.slice(0, 8));
ok('no entry stands in a world whose years it misses by more than 200', !far.length, far.slice(0, 8));
const idx = read('worlds/index');
ok('the index has a card for every world', W.every(w => idx.includes('class="wd-card" href="/worlds/' + w.slug + '"')) && (idx.match(/class="wd-card"/g) || []).length === W.length);
const WL = new Function(read('scripts/world-links.js').replace(/^const /m, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + '\n;return WORLD_LINKS')();
const SD = new Function(read('shared-data.js').replace(/^\s*const /gm, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + '\n;return {EMPIRES, profileUrl}')();
const byUrl = {}; for (const e of SD.EMPIRES) byUrl[SD.profileUrl(e)] = e.name;
const chips = [];
for (const w of W) { const p = pages[w.slug] || '', sec = p.slice(p.indexOf('id="profiles"'), p.indexOf('</section>', p.indexOf('id="profiles"')));
  for (const x of sec.matchAll(/<li><a href="(\/[a-z]+\/[a-z0-9-]+)">/g)) { const n = byUrl[x[1]]; if (!n || !(WL[n] || []).some(l => l[0] === w.slug)) chips.push(w.slug + ': ' + x[1]); } }
ok('every profile a world shows has the world in its "Part of" line (world-links.js)', !chips.length, chips.slice(0, 6));
const gen = read('generator.html');
ok('the profile template reads the table', gen.includes('scripts/world-links.js') && gen.includes('WORLD_LINKS[name]'));
const kids = read('css/pages.css').includes('html[data-kids="1"] .wd-rough');
ok('Kids mode hides the wars and battles of a world', kids && Object.values(pages).some(p => p.includes('class="wd-rough"')));
const node = process.execPath; let up = true; try { cp.execFileSync(node, [path.join(R, 'scripts', 'tools', 'make-worlds.js'), '--check'], { stdio: 'pipe' }); } catch (e) { up = false; }
ok('the pages are up to date with the data', up);
const sm = read('sitemaps/pages.xml'), sp = read('search-pages.js');
ok('served, deployed, in the sitemap and the search', read('.htaccess').includes('|credits|worlds|') && read('worlds/.htaccess').includes('ForceType text/html') && /credits worlds\)/.test(read('scripts/deploy.sh')) &&
  sm.includes('org/worlds/<') && W.every(w => sm.includes('org/worlds/' + w.slug + '<')) && sp.includes('"/worlds/"'), [sm.includes('org/worlds/<'), sp.includes('"/worlds/"')]);
const nav = read('shared-nav.js');
ok('the Places menu leads to them, and Connections stays in the footer', nav.includes("'/worlds/', 'Worlds of History'") && nav.includes("places: [['/connections', 'Connections']]"));
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
