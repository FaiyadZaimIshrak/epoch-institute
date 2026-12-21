// On this page (shared-nav.js): the row of a long page's sections under the header. Away at the top, there once the
// reader is past the first section, the section in view marked, a tap jumps; none on short pages, the home page or
// where a profile's side list shows; nothing on the page moves when it appears.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
(async () => {
  const srv = await serve(8816), b = await edge(), errs = [], base = 'http://localhost:8816';
  for (const vp of [{ width: 1366, height: 800 }, { width: 390, height: 800 }]) {
    const phone = vp.width < 500, W = vp.width + ': ';
    const open = async (url, kids) => {
      const ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone });
      await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic');" + (kids ? "localStorage.setItem('epoch-kids','1');" : '') + "}catch(e){} window.__cls=0; try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(!e.hadRecentInput)window.__cls+=e.value})}).observe({type:'layout-shift',buffered:true})}catch(e){}");
      const p = await ctx.newPage(); p.on('pageerror', e => errs.push(url + ' ' + e)); await p.goto(base + url, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500); return p;
    };
    const st = p => p.evaluate(() => { const n = document.querySelector('.page-toc'), s = window.epochPageToc ? epochPageToc.state() : null; return { nav: !!n && !n.hidden, on: !!n && n.classList.contains('is-on'), vis: n ? getComputedStyle(n).visibility : '', links: n ? n.querySelectorAll('a').length : 0, cur: n && n.querySelector('[aria-current]') ? n.querySelector('[aria-current]').textContent : '', top: n ? Math.round(n.getBoundingClientRect().top) : null, navBottom: Math.round(document.getElementById('site-nav').getBoundingClientRect().bottom), heads: s ? s.heads.length : 0, wide: document.documentElement.scrollWidth - innerWidth, cls: +window.__cls.toFixed(4) }; });
    // a long entry: a side list on a wide screen (there from the top), the row elsewhere
    let p = await open('/encyclopedia/napoleon'); let s = await st(p);
    const rail = vp.width >= 1300, cls0 = s.cls;
    if (rail) {
      const g = await p.evaluate(() => { const n = document.querySelector('.toc-rail .page-toc'); if (!n) return null; const r = n.getBoundingClientRect(), h1 = document.querySelector('main h1').getBoundingClientRect(), col = document.querySelector('.enc-wrap').getBoundingClientRect(), txt = [].map.call(n.querySelectorAll('a'), a => a.getBoundingClientRect().right); return { left: Math.round(r.left), right: Math.round(Math.max.apply(null, txt)), top: Math.round(r.top), h1: Math.round(h1.top), col: Math.round(col.left), st: epochPageToc.state() }; });
      ok(W + 'entry: the side list is there from the top, left of the column and clear of it', !!g && s.on && g.st.rail && g.left >= 8 && g.right <= g.col - 8 && Math.abs(g.top - g.h1) < 140 && s.links >= 5 && s.wide <= 0, g);
      ok(W + 'entry: the pages around it stand under the sections', !!g && g.st.around.length >= 2 && g.st.around.every(x => /^\/(centuries|countries|worlds|today-in-history|years)\//.test(x[0])), g && g.st.around);
    } else ok(W + 'entry: nothing shown at the top of the page', !s.on && s.vis !== 'visible', s);
    await p.evaluate(() => { const h = document.querySelectorAll('main h2')[1]; window.scrollTo(0, h.getBoundingClientRect().top + scrollY - 150); }); await p.waitForTimeout(1500); s = await st(p);
    ok(W + (rail ? 'entry: scrolled, the list stays in view under the header, the section marked' : 'entry: past the first section the row is there, under the header, the section marked'), s.on && s.vis === 'visible' && s.links >= 5 && (rail ? s.top >= s.navBottom && s.top < s.navBottom + 60 : s.top === s.navBottom) && !!s.cur && s.wide <= 0, s);
    ok(W + 'entry: nothing moved when it appeared', s.cls - cls0 < 0.005, [cls0, s.cls]);
    await p.screenshot({ path: path.join(out, 'toc-' + vp.width + '-entry.png') });
    const target = await p.evaluate(() => { const a = document.querySelectorAll('.page-toc a:not([data-top])')[2]; a.click(); return a.getAttribute('href').slice(1); }); await p.waitForTimeout(2500);
    const at = await p.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(), n = document.querySelector('.page-toc').getBoundingClientRect(); return [Math.round(r.top), Math.round(n.bottom), document.querySelector('.page-toc [aria-current]').getAttribute('href').slice(1)]; }, target);
    ok(W + 'entry: a tap goes to the section, clear of the header' + (rail ? '' : ' and the row') + ', and marks it', (rail ? at[0] >= s.navBottom : at[0] >= at[1]) && at[0] < 400 && at[2] === target, at);
    await p.click('.page-toc a[data-top]'); await p.waitForTimeout(1200); s = await st(p); ok(W + 'entry: Top goes back' + (rail ? '' : ' and the row leaves'), (rail || !s.on) && (await p.evaluate(() => scrollY)) < 5, s);
    if (rail) {   // the lower half of an entry: a map beside its text, quotations in two columns
      const lay = await p.evaluate(() => { const w = document.querySelector('.enc-where'), q = document.querySelector('.enc-quotes ul'), o = {}; if (w) { const t = w.querySelector('h2').getBoundingClientRect(), m = w.querySelector('.enc-loc').getBoundingClientRect(); o.map = [Math.round(t.right), Math.round(m.left), Math.round(m.top - t.top)]; } if (q) { const xs = {}; [].forEach.call(q.children, li => { xs[Math.round(li.getBoundingClientRect().left)] = 1; }); o.cols = Object.keys(xs).length; o.n = q.children.length; } return o; });
      ok(W + 'entry: the map stands beside its text, and quotations from other pages in two columns', (!lay.map || (lay.map[1] > lay.map[0] - 320 && lay.map[2] < 40)) && (!lay.cols || lay.n < 2 || lay.cols === 2) && (!!lay.map || !!lay.cols), lay);
    }
    await p.context().close();
    // the way on: Next to read also at the foot of a day and of a world
    for (const u of ['/today-in-history/october-14', '/worlds/roman']) {
      p = await open(u); await p.waitForTimeout(2800); const nr = await p.evaluate(() => { const b = document.querySelector('.next-read'); return b ? b.querySelectorAll('li a').length : 0; });
      ok(W + u + ': Next to read', nr >= 2, nr); await p.context().close();
    }
    // a profile: the side list on wide screens, the row elsewhere
    p = await open('/empire/roman-empire'); await p.evaluate(() => window.scrollTo(0, 2500)); await p.waitForTimeout(600); s = await st(p);
    ok(W + (vp.width >= 1300 ? 'profile: the side list, no row' : 'profile: the row on a phone'), vp.width >= 1300 ? !s.on && s.heads === 0 : s.on && s.links >= 6 && s.wide <= 0, s);
    if (phone) await p.screenshot({ path: path.join(out, 'toc-' + vp.width + '-profile.png') });
    await p.context().close();
    // a country history, a short state page, the home page
    p = await open('/countries/france'); await p.evaluate(() => window.scrollTo(0, 3000)); await p.waitForTimeout(600); s = await st(p); ok(W + 'country history: the row', s.on && s.links >= 5 && s.wide <= 0, s); await p.context().close();
    p = await open('/'); await p.evaluate(() => window.scrollTo(0, 3000)); await p.waitForTimeout(600); s = await st(p); ok(W + 'home page: none', !s.nav && !s.on, s); await p.context().close();
    p = await open('/games'); await p.evaluate(() => window.scrollTo(0, 600)); await p.waitForTimeout(500); s = await st(p); ok(W + 'games: none', !s.on, s); await p.context().close();
    // Kids mode: the folded story's sections join when it is opened
    p = await open('/empire/roman-empire', true); await p.evaluate(() => window.scrollTo(0, 1500)); await p.waitForTimeout(600); const k0 = await st(p);
    const opened = await p.evaluate(() => { const bt = document.querySelector('.kd-story button, button.kd-story, .kd-story'); if (bt) bt.click(); return !!bt; }); await p.waitForTimeout(700); await p.evaluate(() => window.scrollTo(0, 3000)); await p.waitForTimeout(600); const k1 = await st(p);
    ok(W + 'Kids mode: no errors, and the row follows the opened story', k1.wide <= 0 && (!opened || k1.heads >= k0.heads), [opened, k0.heads, k1.heads, k1.on]); await p.context().close();
  }
  // an open menu draws over the row (21 Dec 2026: the row stood above the header's panels and covered the top of a menu)
  { const ctx = await b.newContext({ viewport: { width: 1280, height: 700 } }); await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-welcome','{\"c\":\"skip\"}')}catch(e){}");
    const p = await ctx.newPage(); await p.goto(base + '/profiles?kind=myth', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2200); await p.evaluate(() => scrollTo({ top: 900, behavior: 'instant' })); await p.waitForTimeout(900);
    await (await p.$$('#site-nav .nav-parent-btn'))[3].hover(); await p.waitForTimeout(600);
    const m = await p.evaluate(() => { const row = document.querySelector('.page-toc.is-on'), first = document.querySelector('.nav-group-wrap.open .nav-mega a'); if (!row || !first) return { row: !!row, first: !!first };
      const r = first.getBoundingClientRect(), rb = row.getBoundingClientRect(), top = document.elementFromPoint(r.left + 20, r.top + 10); return { row: getComputedStyle(row).visibility, rowBox: [Math.round(rb.top), Math.round(rb.bottom)], itemTop: Math.round(r.top), menuOnTop: !!(top && top.closest('.nav-mega')) }; });
    ok('an open menu draws over the row, its first item in full', m.row === 'visible' && m.itemTop < m.rowBox[1] && m.menuOnTop, m); await ctx.close(); }
  ok('no script errors', errs.length === 0, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
