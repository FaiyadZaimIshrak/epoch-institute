// Speed round of 21 Dec 2026: what keeps a page quick, so a later change does not quietly bring the weight back.
//   a profile page asks for no shared-data.js (192 KB compressed that no profile page used), and its search and
//     Surprise me still work (they read /search-profiles.js);
//   the home page asks for the Daily Quiz's three files only after it has loaded, the quiz then mounts, nothing moves;
//   a click on a link is not held (until then every click waited 180 ms for a fade), and the change of page is the
//     browser's own cross-fade (@view-transition), never under reduced motion;
//   the looks' start-up work (snow, the browser bar's colour) still happens, after the first paint.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
(async () => {
  const srv = await serve(8842), b = await edge(), base = 'http://localhost:8842', errs = [];
  const open = async (url, o) => {
    o = o || {}; const ctx = await b.newContext({ viewport: o.phone ? { width: 390, height: 800 } : { width: 1400, height: 900 }, isMobile: !!o.phone, hasTouch: !!o.phone, reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-welcome','{\"c\":\"skip\",\"d\":1}');" + (o.skin ? "localStorage.setItem('epoch-skin','" + o.skin + "');" : "localStorage.setItem('epoch-skin','classic');") +
      "}catch(e){} window.__cls=0; try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(!e.hadRecentInput)window.__cls+=e.value})}).observe({type:'layout-shift',buffered:true})}catch(e){}");
    const p = await ctx.newPage(), reqs = []; p.on('request', r => reqs.push(r.url().replace(base, ''))); p.on('pageerror', e => errs.push(url + ' ' + e));
    await p.goto(base + url, { waitUntil: o.until || 'load' }); p.reqs = reqs; return p;
  };

  // ── profile pages ──
  for (const url of ['/empire/roman-empire', '/god/zeus', '/life/napoleon', '/myths/vikings-wore-horned-helmets']) {
    const p = await open(url); await p.waitForTimeout(2500);
    const i = await p.evaluate(() => ({ menu: document.querySelectorAll('#site-nav a').length, data: typeof EMPIRES !== 'undefined', foot: !!document.querySelector('footer a'), bar: !!document.getElementById('read-progress') }));
    ok(url + ': no shared-data.js is asked for, and the page is whole', !p.reqs.some(r => /shared-data\.js/.test(r)) && !i.data && i.menu > 50 && i.foot, { menu: i.menu, data: i.data, asked: p.reqs.filter(r => /shared-data/.test(r)) });
    if (url === '/empire/roman-empire') {
      const found = await p.evaluate(() => new Promise(r => { setTimeout(() => r(['timeout']), 8000); loadSearchData(() => r(siteSearch('abbasid caliphate').slice(0, 4).map(x => x.href))); }));
      ok('the header search finds a profile from a profile page', found.includes('/empire/abbasid-caliphate'), found);
      const stats = await p.evaluate(() => { const el = document.getElementById('empire-stats-panel'); return el ? el.innerText.length : -1; });
      ok('the scores panel is drawn', stats > 40, stats);
      await p.evaluate(() => { window.scrollTo(0, 2500); }); await p.waitForTimeout(400);
      const bar = await p.evaluate(() => getComputedStyle(document.getElementById('read-progress')).transform);
      ok('the reading-progress line follows the scroll', /matrix\(0\.\d/.test(bar), bar);
      // Surprise me: off to another page (a profile needs /search-profiles.js, which is fetched on the press)
      let went = false; for (let k = 0; k < 4 && !went; k++) {
        await p.evaluate(() => { Math.random = () => 0.2; (document.querySelector('[data-surprise]') || document.getElementById('nav-surprise-btn')).click(); });
        try { await p.waitForURL(u => !/roman-empire/.test(u.pathname), { timeout: 6000 }); went = true; } catch (e) {}
      }
      ok('Surprise me opens another profile', went && /^\/(empire|religion|language|culture|movement|government|ideology|work|life|city|battle|fiction|myths|mythology)\//.test(new URL(p.url()).pathname), p.url().replace(base, ''));
    }
    await p.context().close();
  }

  // ── the home page ──
  for (const phone of [false, true]) {
    const W = phone ? 'phone: ' : 'desktop: ';
    const p = await open('/', { phone }); await p.waitForTimeout(6000);
    const i = await p.evaluate(() => { const nav = performance.getEntriesByType('navigation')[0], rs = performance.getEntriesByType('resource');
      const at = n => { const e = rs.filter(r => r.name.indexOf(n) >= 0)[0]; return e ? Math.round(e.startTime) : -1; };
      return { load: Math.round(nav.loadEventStart), dcl: Math.round(nav.domContentLoadedEventStart), data: at('/shared-data.js'), home: at('/home-data.js'), quiz: at('/quiz.js'), navjs: at('/shared-nav.js'),
        mounted: document.getElementById('quiz').innerText.length, title: (document.getElementById('quiz-title') || {}).textContent, cls: +window.__cls.toFixed(4), menu: document.querySelectorAll('#site-nav a').length,
        tags: [].map.call(document.querySelectorAll('script[src]'), s => s.getAttribute('src')).filter(s => /shared-data|home-data|quiz\.js/.test(s) && !document.head.contains(document.querySelector('script[src="' + s + '"]'))) }; });
    ok(W + 'the quiz files are not in the page: they are asked for after it has loaded', i.data >= i.load && i.home >= i.load && i.quiz >= i.load && i.navjs < i.load && !i.tags.length, i);
    ok(W + 'the quiz mounts when they have come, and nothing on the page moves', i.mounted > 20 && /Daily Quiz/.test(i.title || '') && i.cls < 0.01 && i.menu > 50, { mounted: i.mounted, title: i.title, cls: i.cls });
    await p.context().close();
  }
  { // a reader who goes straight down to the quiz gets its files at once (before the load event's idle moment)
    const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); const p = await ctx.newPage();
    await p.route('**/images/**', r => setTimeout(() => r.continue().catch(() => {}), 4000));   // pictures hold the load event back
    await p.goto(base + '/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(300);
    await p.evaluate(() => document.getElementById('quiz').scrollIntoView()); await p.waitForTimeout(2500);
    const i = await p.evaluate(() => ({ loaded: performance.getEntriesByType('navigation')[0].loadEventStart > 0, mounted: document.getElementById('quiz').innerText.length }));
    ok('scrolled to before the page has loaded, the quiz comes at once', i.mounted > 20, i);
    await ctx.close();
  }

  // ── a click is not held; the change of page is the browser's ──
  {
    const p = await open('/encyclopedia/napoleon'); await p.waitForTimeout(1200);
    const i = await p.evaluate(() => { window.addEventListener('click', e => { window.__dp = e.defaultPrevented; e.preventDefault(); });
      const a = [].filter.call(document.querySelectorAll('main a[href^="/encyclopedia/"]'), x => x.offsetParent)[0]; a.click();
      const vt = []; for (const s of document.styleSheets) { try { (function walk(rs, m) { for (const r of rs) { if (r.constructor.name === 'CSSViewTransitionRule') vt.push(m + '|' + r.cssText.replace(/\s+/g, ' ')); else if (r.cssRules && r.media) walk(r.cssRules, r.conditionText); } })(s.cssRules, ''); } catch (e) {} }
      return { held: window.__dp, cls: document.body.className, vt: vt, sup: typeof CSSViewTransitionRule !== 'undefined' }; });
    ok('a click on a link is not held back, and the page does not fade out', i.held === false && !/page-leaving|page-entering/.test(i.cls), { held: i.held, cls: i.cls });
    ok('the change of page is the browser\'s own cross-fade, only without reduced motion', !i.sup || (i.vt.length === 1 && /no-preference/.test(i.vt[0]) && /navigation: auto/.test(i.vt[0])), i.vt);
    await p.context().close();
  }
  { // a real click goes to the next page (with the cross-fade on), and the next page is whole
    const p = await open('/encyclopedia/napoleon'); await p.waitForTimeout(1200);
    const to = await p.evaluate(() => [].filter.call(document.querySelectorAll('.enc-desc a[href^="/encyclopedia/"], main p a[href^="/encyclopedia/"]'), x => x.offsetParent)[0].getAttribute('href'));
    await p.click('main a[href="' + to + '"] >> visible=true'); await p.waitForURL(u => u.pathname === to, { timeout: 8000 }); await p.waitForTimeout(1500);
    const i = await p.evaluate(() => ({ menu: document.querySelectorAll('#site-nav a').length, op: getComputedStyle(document.body).opacity, tf: getComputedStyle(document.body).transform }));
    ok('the next page is there, whole and fully drawn', i.menu > 50 && i.op === '1' && i.tf === 'none', i);
    await p.context().close();
  }

  // ── the looks still start, after the first paint ──
  {
    const p = await open('/encyclopedia/napoleon', { skin: 'winter' }); await p.waitForTimeout(1500);
    const i = await p.evaluate(() => { const c = document.querySelector('.snow-canvas'), m = document.querySelector('meta[name="theme-color"]');
      return { snow: !!c && c.width > 100, meta: m && m.getAttribute('content'), bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), media: m && m.hasAttribute('media') }; });
    ok('winter look: the snow falls and the browser bar takes the page\'s colour', i.snow && i.meta === i.bg && !i.media, i);
    const q = await open('/encyclopedia/napoleon', { skin: 'winter', reduce: true }); await q.waitForTimeout(1200);
    ok('under reduced motion: no snow', await q.evaluate(() => !document.querySelector('.snow-canvas')));
    await p.context().close(); await q.context().close();
  }
  // ── nothing moves at start on a slow phone (the Listen button's row has its room from the first paint) ──
  for (const url of ['/encyclopedia/napoleon', '/empire/roman-empire', '/state/kingdom-of-kandy', '/today-in-history/july-14']) {
    const ctx = await b.newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-welcome',JSON.stringify({c:'skip',d:1}))}catch(e){} window.__cls=0; try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(!e.hadRecentInput)window.__cls+=e.value})}).observe({type:'layout-shift',buffered:true})}catch(e){}");
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.goto(base + url, { waitUntil: 'load' }); await p.waitForTimeout(3500);
    const i = await p.evaluate(() => ({ cls: +window.__cls.toFixed(4), row: !!document.querySelector('.listen-row'), speech: 'speechSynthesis' in window }));
    ok(url + ': a slowed phone, nothing moves at start', i.cls < 0.005 && (i.row || !i.speech), i);
    await ctx.close();
  }
  ok('no script error on any page', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
