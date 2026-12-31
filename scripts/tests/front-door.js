// The front door (21 Dec 2026): the home page's order (a short top, the sections as picture tiles, the day, the games, the
// pictures, one box, the letter, the researchers' row), what it links, the one box at a time, and the Discord card's
// two places (under the globe on wide screens; below the day's content on phones; never in Kids mode).
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const fs = require('fs'), path = require('path'), R = process.argv[2];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 420) : '')); if (!c) fails++; };
const clock = d => "Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super('" + d + "'); } static now() { return new Date().getTime(); } };";   // as new-year.js
const BACK = "localStorage.setItem('epoch-welcome','{\"c\":\"skip\"}');";
(async () => {
  const srv = await serve(8881), b = await edge(), errs = [];
  const open = async (vp, init, phone) => { const ctx = await b.newContext({ viewport: vp, isMobile: !!phone, hasTouch: !!phone }); await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');" + (init || '') + "}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('http://localhost:8881/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2600); return p; };
  const look = p => p.evaluate(() => { const vis = e => !!e && e.offsetParent !== null, y = e => Math.round(e.getBoundingClientRect().top + scrollY), q = s => document.querySelector(s);
    const order = ['#hero', '#home-sections', '#tih-title', '#quiz-title', '#home-discover', '#home-ask', '#newsletter-section', '.home-research'].map(s => q(s) ? y(q(s)) : -1);
    const tiles = [...document.querySelectorAll('.hs-tile')].map(a => ({ h: a.getAttribute('href'), img: (a.querySelector('img') || {}).getAttribute ? a.querySelector('img').getAttribute('src') : '', t: a.querySelector('b').textContent, k: a.querySelector('i').textContent, w: Math.round(a.getBoundingClientRect().width), r: +(a.getBoundingClientRect().width / a.getBoundingClientRect().height).toFixed(2) }));
    const firstPic = [q('.hp-poster img'), q('.hs-pic img')].find(i => i && i.getBoundingClientRect().height > 0),   // the event's poster, while it stands, is the page's first picture
       asks = ['home-start-banner', 'home-newyear', 'home-season'].filter(i => vis(document.getElementById(i)));
    const links = [...document.querySelectorAll('main a[href]')].filter(vis).map(a => a.getAttribute('href').split(/[?#]/)[0]);
    const fams = {}; ['.home-section-title', '.home-section-sub', '.newsletter-heading'].forEach(s => document.querySelectorAll(s).forEach(e => { if (vis(e)) { const c = getComputedStyle(e); fams[c.fontFamily.split(',')[0].replace(/["']/g, '') + '|' + c.textTransform] = 1; } }));
    return { order, tiles, firstPic: firstPic ? y(firstPic) : -1, vh: innerHeight, asks, go: [...document.querySelectorAll('.hero-go a')].map(a => a.getAttribute('href')), h1: q('h1').textContent,
      dscTop: vis(q('.home-hero > .home-dsc')), dscLow: vis(q('.home-dsc-low')), dscLowY: q('.home-dsc-low') && vis(q('.home-dsc-low')) ? y(q('.home-dsc-low')) : -1, globeY: y(q('.home-map')), discY: y(q('#home-discover')),
      globe: (() => { const a = q('#hg-link').getBoundingClientRect(), s = q('.home-map svg').getBoundingClientRect(), g = q('.hero-go').getBoundingClientRect(), c = q('.hg-cap').getBoundingClientRect(); return { box: [Math.round(a.width), Math.round(a.height)], disc: Math.round(s.width), goBottom: Math.round(g.bottom), goH: Math.round(g.height), capTop: Math.round(c.top) }; })(),
      links, fams: Object.keys(fams), wide: document.documentElement.scrollWidth - innerWidth, doors: document.querySelectorAll('.hero-doors, .hero-research').length, letter: q('.newsletter-heading').textContent }; });

  // a first-time visitor on a laptop, in December
  let p = await open({ width: 1366, height: 700 }, clock('2026-12-21T10:00:00Z')), v = await look(p);
  ok('the page runs: top, sections, On This Day, the games, the pictures, the one box, the letter, the researchers\' row', v.order.every((t, i) => t >= 0 && (!i || t > v.order[i - 1])), v.order);
  ok('the headline is "Five thousand years of human history", with three ways in and no door cards', v.h1 === 'Five thousand years of human history' && v.go.join() === '/discover,/paths/,/games' && !v.doors, [v.h1, v.go]);
  const missing = v.tiles.filter(t => !fs.existsSync(path.join(R, t.h.replace(/\/$/, '/index').replace(/^\//, ''))) || !t.img || !fs.existsSync(path.join(R, t.img.replace(/^\//, ''))));
  ok('twelve section tiles, each a page of the site with a picture of its own, a name and a count', v.tiles.length === 12 && !missing.length && new Set(v.tiles.map(t => t.img)).size === 12 && v.tiles.every(t => t.t && t.k), missing.length ? missing : v.tiles.map(t => t.t + ': ' + t.k));
  ok('the tiles are a bento: the first one large, two beside it, then three across', v.tiles[0].w > 500 && v.tiles[0].w > v.tiles[3].w * 1.4 && Math.abs(v.tiles[1].w - v.tiles[0].w) < 3 && v.tiles.slice(3).every(t => Math.abs(t.w - v.tiles[3].w) < 3), v.tiles.slice(0, 4).map(t => t.w));
  const want = ['/empire/', '/life/', '/mythology/', '/battle/', '/city/', '/religion/', '/songs/', '/myths/', '/worlds/', '/fiction/', '/atlas', '/inventions', '/discover', '/paths/', '/games', '/research', '/about', '/dataset', '/method', '/teachers/'];
  ok('the page links the sections it used to leave to the menus', want.every(h => v.links.includes(h)), want.filter(h => !v.links.includes(h)));
  ok('first visit: the welcome is the one box shown', v.asks.join() === 'home-start-banner', v.asks);
  ok('the titles of the page are one face, in sentence case', v.fams.length === 1 && /\|none$/.test(v.fams[0]), v.fams);
  ok('the letter says what it is', /weekly letter/i.test(v.letter), v.letter);
  ok('the Discord card stands once, below the pictures and before the letter', !v.dscTop && v.dscLow && v.dscLowY > v.discY && v.dscLowY < v.order[6], [v.dscTop, v.dscLow, v.dscLowY, v.discY, v.order[6]]);
  ok('the globe rises from the foot of the top: a disc wider than its box, the three ways in above it, nothing wider than the screen', v.globe.disc > v.globe.box[0] * 0.8 && v.globe.disc > v.globe.box[1] * 1.5 && v.globe.goBottom < v.globe.capTop && v.wide <= 0, v.globe);
  const cls = await p.evaluate(() => new Promise(res => { let s = 0; try { new PerformanceObserver(l => { l.getEntries().forEach(e => { if (!e.hadRecentInput) s += e.value; }); }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} setTimeout(() => res(+s.toFixed(4)), 600); }));
  ok('nothing moved while the page loaded (CLS under 0.02)', cls < 0.02, cls); await p.context().close();

  // a returning reader: in December the season's box; on 1 January the New Year; in March nothing
  p = await open({ width: 1366, height: 700 }, clock('2026-12-21T10:00:00Z') + BACK); v = await look(p); ok('returning, in December: the season\'s box alone', v.asks.join() === 'home-season', v.asks); await p.context().close();
  p = await open({ width: 1366, height: 700 }, clock('2027-01-01T12:00:00') + BACK); v = await look(p); ok('returning, on 1 January: the New Year alone', v.asks.join() === 'home-newyear', v.asks); await p.context().close();
  p = await open({ width: 1366, height: 700 }, clock('2027-03-10T12:00:00Z') + BACK); v = await look(p); ok('returning, in March: no box, and the page still runs in order', !v.asks.length && v.order.every((t, i) => t >= 0 && (!i || t >= v.order[i - 1])), v.asks); await p.context().close();
  // the Language Research Prize 2027: its poster, notice and Facebook event stand right under the top of the page for every
  // visitor but Kids mode, until the end of 28 February 2027 (UTC); the slot lower down is untouched by it
  const prize = pg => pg.evaluate(() => { const n = document.getElementById('home-prize'), vis = !!n && !n.hidden && n.getBoundingClientRect().height > 0, y = e => e.getBoundingClientRect().top + scrollY, a = n.querySelector('a.hero-cta'), img = n.querySelector('.hp-poster img'), fb = n.querySelector('a.hp-fb');
    return { vis, when: document.getElementById('hp-when').textContent, href: a.getAttribute('href'), bg: getComputedStyle(a).backgroundImage, poster: n.querySelector('.hp-poster').getAttribute('href'), src: img.getAttribute('src'), alt: img.alt.length, w: Math.round(img.getBoundingClientRect().width), fb: fb.href, tab: fb.target + ' ' + fb.rel,
      place: vis ? [y(document.getElementById('hero')) < y(n), y(n) < y(document.getElementById('home-sections')), Math.round(y(n) - (y(document.getElementById('hero')) + document.getElementById('hero').offsetHeight))] : [], wide: document.documentElement.scrollWidth - innerWidth }; });
  for (const [d, line] of [['2026-12-31T12:00:00Z', 'Registration opens on 5 January.'], ['2027-01-05T00:30:00Z', 'Registration is open until 20 January.'], ['2027-01-20T23:30:00Z', 'Registration is open until 20 January.'], ['2027-01-21T00:30:00Z', 'Full papers are due on 10 February.'], ['2027-02-10T23:30:00Z', 'Full papers are due on 10 February.'], ['2027-02-11T00:30:00Z', 'Results on 21 February.'], ['2027-02-21T23:30:00Z', 'Results on 21 February.'], ['2027-02-22T00:30:00Z', 'Results were announced on 21 February.'], ['2027-02-28T23:30:00Z', 'Results were announced on 21 February.']]) {
    p = await open({ width: 1366, height: 700 }, clock(d) + BACK); const w = await prize(p);
    ok('the prize notice, ' + d.slice(0, 10) + ': under the top, with its poster and both links, "' + line + '"', w.vis && w.when === line && w.href === '/language-research-prize' && w.bg === 'none' && w.poster === '/language-research-prize' && /lrp-2027-960\.jpg$/.test(w.src) && w.alt > 60 && w.w > 250 && w.fb === 'https://fb.me/e/iFJtcgHMh' && w.tab === '_blank noopener' && w.place[0] && w.place[1] && w.place[2] < 120, w); await p.context().close();
  }
  p = await open({ width: 1366, height: 700 }, clock('2027-03-01T00:30:00Z') + BACK); let pz = await prize(p); ok('from 1 March 2027 the notice is gone', !pz.vis, pz.vis); await p.context().close();
  p = await open({ width: 1366, height: 700 }, clock('2027-01-10T10:00:00Z')); pz = await prize(p); v = await look(p); ok('a first-time visitor sees the notice too, and the welcome in its own place', pz.vis && v.asks.join() === 'home-start-banner', [pz.vis, v.asks]); await p.context().close();
  p = await open({ width: 1366, height: 700 }, clock('2027-01-10T10:00:00Z') + BACK + "localStorage.setItem('epoch-kids','1');"); pz = await prize(p); ok('Kids mode never shows the notice', !pz.vis, pz.vis); await p.context().close();
  p = await open({ width: 390, height: 844 }, clock('2027-01-10T10:00:00Z') + BACK, true); pz = await prize(p); ok('on a phone the poster spans the box and nothing is wider than the screen', pz.vis && pz.w > 280 && pz.wide <= 0 && pz.place[0] && pz.place[1], pz); await p.context().close();
  // Kids mode: no welcome, no Discord
  p = await open({ width: 1366, height: 700 }, clock('2026-12-21T10:00:00Z') + "localStorage.setItem('epoch-kids','1');"); v = await look(p);
  ok('Kids mode: no welcome and no Discord card; the season\'s box may stand', !v.asks.includes('home-start-banner') && !v.dscTop && !v.dscLow, [v.asks, v.dscTop, v.dscLow]); await p.context().close();

  // a phone
  p = await open({ width: 390, height: 844 }, clock('2026-12-21T10:00:00Z'), true); v = await look(p);
  ok('phone: the first picture comes within a screen and a half (it was two and a half screens down)', v.firstPic > 0 && v.firstPic < v.vh * 1.5, [v.firstPic, v.vh]);
  ok('phone: the first tile spans the screen, the others stand two across; nothing is wider than the screen', v.tiles[0].w > 320 && v.tiles.slice(1).every(t => t.w < 200 && t.w > 150) && v.wide <= 0, [v.tiles[0].w, v.tiles[1].w, v.wide]);
  ok('phone: the three ways in stand on one line, the globe under them', v.globe.goH < 60 && v.globe.goBottom < v.globe.capTop && v.globe.disc > v.globe.box[0], v.globe);
  ok('phone: the Discord card stands below the pictures, before the letter', !v.dscTop && v.dscLow && v.dscLowY > v.discY && v.dscLowY < v.order[6], [v.dscTop, v.dscLow, v.dscLowY, v.discY, v.order[6]]);
  ok('phone: the page runs in the same order', v.order.every((t, i) => t >= 0 && (!i || t > v.order[i - 1])), v.order); await p.context().close();
  // the globe runs through the ages (home-globe.js): the year moves, the slider and the pause button work, a drag turns it
  p = await open({ width: 1366, height: 700 }, clock('2026-12-21T10:00:00Z') + BACK);
  const hg = () => p.evaluate(() => ({ y: document.getElementById('hg-year').textContent, n: +document.getElementById('hg-n').textContent, on: document.getElementById('hg-ctl').classList.contains('is-on'), href: document.getElementById('hg-atlas').getAttribute('href'), link: document.getElementById('hg-link').getAttribute('href'),
    canvas: !!document.querySelector('.home-map canvas:not([hidden])'), still: getComputedStyle(document.querySelector('.home-map svg')).visibility, path: location.pathname }));
  await p.waitForFunction(() => document.getElementById('hg-ctl').classList.contains('is-on') && document.getElementById('hg-year').textContent !== '1000 CE', null, { timeout: 25000 }).catch(() => {});
  let g1 = await hg(); ok('the globe is drawn and the years run on from 1000 CE, with the count of states', g1.canvas && g1.still === 'hidden' && g1.on && /^1\d\d\d CE$/.test(g1.y) && g1.n > 300, g1);
  ok('the way into the atlas carries the year shown', g1.href === '/atlas?year=' + parseInt(g1.y, 10) && g1.link === g1.href, g1);
  await p.evaluate(() => { const r = document.getElementById('hg-range'); r.value = 100; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(700);
  let g2 = await hg(); ok('the slider goes to another age: early in the run it is the third millennium BCE, with few states', / BCE$/.test(g2.y) && parseInt(g2.y, 10) > 1500 && g2.n < 80 && /year=-\d+$/.test(g2.href), g2);
  await p.click('#hg-play'); await p.waitForTimeout(300); const g3 = await hg(); await p.waitForTimeout(1300); const g4 = await hg();
  ok('the pause button holds the year and says what it will do next', g3.y === g4.y && await p.evaluate(() => document.getElementById('hg-play').getAttribute('aria-label')) === 'Let the years run', [g3.y, g4.y]);
  await p.click('#hg-play'); await p.waitForTimeout(1300); const g5 = await hg(); ok('pressed again, the years run on', g5.y !== g4.y, [g4.y, g5.y]);
  const bx = await p.evaluate(() => { const r = document.getElementById('hg-link').getBoundingClientRect(); return [r.left + r.width * 0.8, Math.min(r.top + r.height * 0.5, innerHeight - 30)]; });
  await p.mouse.move(bx[0], bx[1]); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(bx[0] - i * 25, bx[1]); await p.waitForTimeout(16); } await p.mouse.up(); await p.waitForTimeout(500);
  ok('a drag turns the globe and opens nothing', (await hg()).path === '/' && await p.evaluate(() => !String(getSelection())), await hg()); await p.context().close();
  // reduced motion: the still globe of 1000 CE, its count, the way into the atlas; no slider, and the globe's script is never asked for
  { const ctx = await b.newContext({ viewport: { width: 1366, height: 700 }, reducedMotion: 'reduce' }), asked = []; await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');" + BACK + "}catch(e){}");
    const q = await ctx.newPage(); q.on('request', r => { if (/home-globe\.js|home-years\.js/.test(r.url())) asked.push(r.url()); }); await q.goto('http://localhost:8881/', { waitUntil: 'domcontentloaded' }); await q.waitForTimeout(4000);
    const s = await q.evaluate(() => ({ y: document.getElementById('hg-year').textContent, n: +document.getElementById('hg-n').textContent, ctl: getComputedStyle(document.getElementById('hg-ctl')).visibility, hint: getComputedStyle(document.querySelector('.hg-hint')).visibility, svg: getComputedStyle(document.querySelector('.home-map svg')).visibility, canvas: !!document.querySelector('.home-map canvas:not([hidden])'), href: document.getElementById('hg-atlas').getAttribute('href') }));
    ok('reduced motion: the still globe of 1000 CE with its count; no slider, no hint, no script asked for', s.y === '1000 CE' && s.n > 300 && s.ctl === 'hidden' && s.hint === 'hidden' && s.svg === 'visible' && !s.canvas && s.href === '/atlas?year=1000' && !asked.length, [s, asked]); await ctx.close(); }
  ok('no script error', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
