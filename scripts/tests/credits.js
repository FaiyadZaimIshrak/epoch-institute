// Picture credits (6 Dec 2026): no page prints a credit or licence label under a picture; /credits/ lists every
// picture of the encyclopedia and the state pages, the ladders' own rank pictures and the texts' editions; the footer's
// "Picture credits" goes from an entry or state page to its own picture's line, which exists.
const R = process.argv[2], fs = require('fs'), path = require('path'), cp = require('child_process');
const { serve, edge } = require(R + '/scripts/tools/lib.js');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const chk = cp.spawnSync(process.execPath, [path.join(R, 'scripts/tools/make-credits.js'), '--check'], { encoding: 'utf8' });
  ok('the credits pages are up to date', chk.status === 0, (chk.stdout + chk.stderr).trim().split('\n').pop());
  // no credit under a picture: a sample of every kind of page that shows pictures
  const SAMPLE = ['encyclopedia/battle-of-hastings', 'encyclopedia/augustus', 'empire/roman-empire', 'life/julius-caesar', 'culture/maya-civilization',
    'religion/zoroastrianism', 'societies/zulu-kingdom', 'essays/young-conquerors', 'atlas', 'about', 'kids', 'dataset'].filter(f => fs.existsSync(path.join(R, f)));
  const CREDIT = /class="(?:profile-section-fig-credit|dyk-cr|kid-tale-cr|soc-credit|soc-pic-cr|essay-credit|atl-credit)"|<figcaption>Image: |\(CC0\)|>CC BY[-A-Z]* \d\.\d</;
  const left = SAMPLE.filter(f => CREDIT.test(read(f).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')));
  ok('no credit or licence label under the pictures of ' + SAMPLE.length + ' pages', SAMPLE.length >= 10 && !left.length, left);
  const st = fs.readdirSync(path.join(R, 'state')).find(f => /<figure class="st-fig">/.test(read('state/' + f)));
  ok('a state page\'s picture has no caption of credits', st && !/<figure class="st-fig">[^]*?<figcaption>/.test(read('state/' + st).split('</figure>')[0] + '</figure>'), st);
  // the lists
  const ENC = new Function(read('encyclopedia-data.js').replace(/^\s*const /gm, 'var ') + ';return ENCYCLOPEDIA')();
  const pics = ENC.filter(e => e.img && fs.existsSync(path.join(R, e.img.replace(/^\//, ''))));
  const L = s => { const c = s.charAt(0); return c >= 'a' && c <= 'z' ? c : 'other'; }, pages = {};
  const missing = pics.filter(e => !(pages[L(e.slug)] = pages[L(e.slug)] || read('credits/' + L(e.slug))).includes('<li id="e-' + e.slug + '">'));
  ok('every entry picture has its line (' + pics.length + ')', pics.length > 20000 && !missing.length, missing.slice(0, 5).map(e => e.slug));
  const idx = read('credits/index'), tx = read('credits/texts'), lad = read('credits/ladders');
  ok('the index names maps, data, fonts and code, and is noindex', /Natural Earth/.test(idx) && /Wikidata/.test(idx) && /Open Font License/.test(idx) && /d3-geo/.test(idx) && /noindex, follow/.test(idx));
  ok('the texts page lists speeches, songs and quotations', (tx.match(/href="\/speeches\//g) || []).length > 100 && (tx.match(/href="\/songs\//g) || []).length > 200 && /id="quotations"/.test(tx));
  ok('the ladders page lists the rank pictures', (lad.match(/<li id="r-/g) || []).length > 200);
  ok('served and deployed', /\|credits\|/.test(read('.htaccess')) && /\bcredits\b[^)\n]*\)/.test(read('scripts/deploy.sh')) && /ForceType text\/html/.test(read('credits/.htaccess')) && read('scripts/check-site.ps1').includes("'credits'"));
  // the footer link, in a browser
  const srv = await serve(8877), b = await edge();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await ctx.addInitScript(() => localStorage.setItem('epoch-consent', 'no'));
  for (const [url, want] of [['/encyclopedia/battle-of-hastings', '/credits/b#e-battle-of-hastings'], ['/state/' + st, '/credits/' + L(st) + '#s-' + st], ['/about', '/credits/']]) {
    await p.goto('http://localhost:8877' + url, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(600);
    const href = await p.evaluate(() => { const a = [...document.querySelectorAll('.footer-legal a')].find(x => x.textContent === 'Picture credits'); return a && a.getAttribute('href'); });
    ok('the footer of ' + url + ' links ' + want, href === want, href);
  }
  await p.goto('http://localhost:8877/credits/b#e-battle-of-hastings', { waitUntil: 'load' }); await p.waitForTimeout(500);
  const t = await p.evaluate(() => { const li = document.getElementById('e-battle-of-hastings'), r = li && li.getBoundingClientRect(); return li && { top: r.top, h: innerHeight, link: !!li.querySelector('a[href^="https://commons.wikimedia.org/"]'), lic: /·/.test(li.textContent) }; });
  ok('the line of the picture is shown, with its author, licence and Commons page', t && t.top >= 0 && t.top < t.h && t.link && t.lic, t);
  ok('no script errors', !errs.length, errs);
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
