// What a reader told the welcome (localStorage epoch-prefs {i: subjects, lv: level}) and where it shows: the home page's
// row becomes "For You" (twelve cards of their subjects, their level first, drawn before the first paint), /discover
// opens on a "For you" chip, the games start on the level's difficulty, the passport says it and carries it in the
// backup code. Without answers, and in Kids mode, everything is as it was. And the header's search field on wide screens.
const fs = require('fs'), ROOT = process.argv[2];
const { serve, edge } = require(ROOT + '/scripts/tools/lib.js');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
(async () => {
  const srv = await serve(8881), b = await edge(), errs = [], base = 'http://localhost:8881';
  const ctxOf = async (store, o) => {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1366, height: 800 } }, o || {}));
    await ctx.addInitScript("try{if(!localStorage.getItem('t-init')){localStorage.setItem('t-init','1');localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic');localStorage.setItem('epoch-welcome','{\"c\":\"prefs\",\"d\":1}');localStorage.setItem('epoch-start-seen','1');var s=" + JSON.stringify(store || {}) + ";for(var k in s)localStorage.setItem(k,typeof s[k]==='string'?s[k]:JSON.stringify(s[k]));}}catch(e){}");
    return ctx;
  };
  const open = async (ctx, url, wait) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(url + ' ' + e)); await p.goto(base + url, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(wait || 1500); return p; };
  const row = p => p.evaluate(() => ({ title: document.getElementById('dc-title').textContent, line: (function () { var y = document.getElementById('hdc-you'); return y && !y.hidden ? y.textContent.trim() : ''; })(), cards: [].map.call(document.querySelectorAll('#hdc-row a'), a => a.getAttribute('href')), labels: [].map.call(document.querySelectorAll('#hdc-row i'), i => i.textContent) }));
  const POOL = JSON.parse(/var P = (\[\[.*?\]\]), d = /.exec(fs.readFileSync(ROOT + '/index', 'utf8'))[1]), byUrl = {}; POOL.forEach(c => { byUrl[c[2]] = c; });
  const cover = {}; POOL.forEach(c => { for (const x of c[4]) cover[x + c[5]] = (cover[x + c[5]] || 0) + 1; });
  ok('the pool has cards for every subject at every level', 'pswfmaig'.split('').every(x => [1, 2, 3].every(l => (cover[x + l] || 0) >= 3)) && POOL.length <= 260, [POOL.length, cover]);

  // ── the home page ──
  let ctx = await ctxOf(), p = await open(ctx, '/'), r0 = await row(p);
  ok('without answers the row is Look Around, twelve cards of the first 84', r0.title === 'Look Around' && !r0.line && r0.cards.length === 12 && r0.cards.every(u => POOL.slice(0, 84).some(c => c[2] === u)), r0.title);
  await ctx.close();
  ctx = await ctxOf({ 'epoch-prefs': { i: ['m', 'w'], lv: 1, ts: 1 } }); p = await open(ctx, '/');
  let r = await row(p), mine = r.cards.map(u => byUrl[u]);
  ok('with answers it is For You, and says what it was picked for', r.title === 'For You' && /myths and legends, wars and battles/.test(r.line) && /Change/.test(r.line), [r.title, r.line]);
  ok('twelve different cards, every one of a chosen subject, half of each', r.cards.length === 12 && new Set(r.cards).size === 12 && mine.every(c => c && /[mw]/.test(c[4])) && mine.filter(c => c[4].indexOf('m') >= 0).length === 6, mine.map(c => c && c[0] + ':' + c[4] + c[5]));
  ok('the reader\u2019s level comes first', mine.filter(c => c[5] === 1).length >= 10, mine.map(c => c[5]).join(''));
  const cls = await p.evaluate(() => new Promise(res => { let v = 0; try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) v += e.value; })).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} setTimeout(() => res(Math.round(v * 1000) / 1000), 500); }));
  ok('nothing moves as it is drawn', cls < 0.02, cls);
  await p.evaluate(() => document.getElementById('hdc-you').scrollIntoView({ block: 'center' })); await p.click('#hdc-you button'); await p.waitForTimeout(900);
  const dlg = await p.evaluate(() => ({ open: !!document.querySelector('.wl-dlg'), picked: [].filter.call(document.querySelectorAll('.wl-chip'), x => x.getAttribute('aria-pressed') === 'true').map(x => x.getAttribute('data-k')).join('') }));
  await p.click('.wl-chip[data-k="m"]'); await p.click('.wl-chip[data-k="w"]'); await p.click('.wl-chip[data-k="i"]'); await p.click('.wl-next'); await p.waitForTimeout(300);
  const r2 = await row(p);
  ok('Change opens the questions with the answers; new answers redraw the row at once', dlg.open && dlg.picked === 'wm' && /inventions and everyday life/.test(r2.line) && r2.cards.every(u => byUrl[u] && byUrl[u][4].indexOf('i') >= 0), [dlg, r2.line]);
  await ctx.close();
  ctx = await ctxOf({ 'epoch-prefs': { i: [], lv: 3, ts: 1 } }); p = await open(ctx, '/'); r = await row(p);
  ok('a level alone also picks: less often told cards from every subject', r.title === 'For You' && /^Picked for what you like\./.test(r.line) && r.cards.filter(u => byUrl[u][5] === 3).length >= 10, [r.line, r.cards.map(u => byUrl[u][5]).join('')]);
  await ctx.close();
  ctx = await ctxOf({ 'epoch-prefs': { i: ['w'], lv: 2, ts: 1 }, 'epoch-kids': '1' }); p = await open(ctx, '/'); r = await row(p);
  ok('Kids mode keeps the row everyone sees', r.title === 'Look Around' && !r.line && r.cards.join() === r0.cards.join(), r.title);
  await ctx.close();

  // ── /discover ──
  ctx = await ctxOf({ 'epoch-prefs': { i: ['m'], lv: 2, ts: 1 } }); p = await open(ctx, '/discover', 2500);
  let d = await p.evaluate(() => ({ chip: (function () { var c = document.querySelector('#dc-kinds .dc-chip'); return [c.textContent, c.getAttribute('aria-pressed')]; })(), count: document.getElementById('dc-count').textContent, n: epochDiscover.list().length, subj: epochDiscover.list().every(c => c[9].indexOf('m') >= 0), lv: epochDiscover.list().slice(0, 20).map(c => c[10]).join(''), k: epochDiscover.state.k, q: location.search }));
  ok('Discover opens on For you: only their subjects, their level first', d.chip.join() === 'For you,true' && /picked for what you like/.test(d.count) && d.n > 30 && d.subj && /^2{20}$/.test(d.lv) && d.k === 'you' && d.q === '', d);
  await p.click('#dc-kinds [data-k=""]'); await p.waitForTimeout(300);
  let d2 = await p.evaluate(() => ({ n: epochDiscover.list().length, q: location.search, count: document.getElementById('dc-count').textContent }));
  ok('Everything shows the whole wall and the address remembers it', d2.n > d.n * 5 && d2.q === '?k=all' && /to look through/.test(d2.count), d2);
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  ok('?k=all stays Everything after a reload', await p.evaluate(() => epochDiscover.state.k === '' && document.querySelector('#dc-kinds [data-k=""]').getAttribute('aria-pressed') === 'true'));
  await ctx.close();
  ctx = await ctxOf(); p = await open(ctx, '/discover', 2500);
  ok('without answers Discover has no such chip', await p.evaluate(() => !document.querySelector('.dc-chip-you') && epochDiscover.state.k === '' && epochDiscover.list().length > 1000 && epochDiscover.list()[0].length === 11));
  await ctx.close();

  // ── the games' first level ──
  const lvl = async (store) => { const c = await ctxOf(store), q = await open(c, '/games#pairs', 2200); const v = await q.evaluate(() => [].map.call(document.querySelectorAll('.gm-seg[data-for="pairs"], .gm-seg[data-for="order"], .gm-seg[data-for="words"]'), s => (s.querySelector('[aria-pressed="true"]') || { getAttribute() { return '?'; } }).getAttribute('data-v')).join()); await c.close(); return v; };
  const g0 = await lvl(), g1 = await lvl({ 'epoch-prefs': { i: [], lv: 1, ts: 1 } }), g3 = await lvl({ 'epoch-prefs': { i: [], lv: 3, ts: 1 } }), gs = await lvl({ 'epoch-prefs': { i: [], lv: 3, ts: 1 }, 'epoch-games': { 'lvl-pairs': 8 } }), gk = await lvl({ 'epoch-prefs': { i: [], lv: 3, ts: 1 }, 'epoch-kids': '1' });
  ok('games start in the middle, easy for a newcomer, hard for a keen reader', g0 === '8,5,easy' && g1 === '6,4,easy' && g3 === '10,6,hard', [g0, g1, g3]);
  ok('a level the reader chose wins, and Kids mode starts easy whatever the answers', gs === '8,6,hard' && gk === '6,4,easy', [gs, gk]);

  // ── the passport ──
  ctx = await ctxOf({ 'epoch-prefs': { i: ['p', 'g'], lv: 3, ts: 1 } }); p = await open(ctx, '/passport', 2000);
  let you = await p.evaluate(() => document.getElementById('pass-you').textContent);
  await p.click('#pass-export'); await p.waitForTimeout(300);
  const code = await p.evaluate(() => document.getElementById('pass-code').value), back = JSON.parse(Buffer.from(code.slice(7), 'base64').toString('utf8'));
  ok('the passport says what the reader told us, and the backup code carries it', /you like people, maps and places; you read a lot of history\. Change/.test(you) && JSON.parse(back['epoch-prefs']).lv === 3, [you, back['epoch-prefs']]);
  await ctx.close();
  ctx = await ctxOf(); p = await open(ctx, '/passport', 2000); you = await p.evaluate(() => document.getElementById('pass-you').textContent);
  await p.click('#pass-you button'); await p.waitForTimeout(900);
  ok('without answers it offers the two questions', /Tell us what you like/.test(you) && /Answer two questions/.test(you) && await p.evaluate(() => !!document.querySelector('.wl-dlg')), you);
  await ctx.close();

  // ── Next to read leans to the chosen subjects ──
  const nr = async (store) => { const c = await ctxOf(store), q = await open(c, '/life/julius-caesar', 3500); const v = await q.evaluate(() => (window.epochNextRead || []).map(x => [x.h, Math.round(x.score * 10) / 10])); await c.close(); return v; };
  const n0 = await nr(), n1 = await nr({ 'epoch-prefs': { i: ['w'], lv: 2, ts: 1 } });
  ok('Next to read still offers three pages, and battles sooner to a reader who chose them', n0.length === 3 && n1.length === 3 && n1.filter(x => /^\/battle\//.test(x[0])).length >= n0.filter(x => /^\/battle\//.test(x[0])).length, [n0, n1]);

  // ── the header's search field ──
  ctx = await ctxOf({}, { viewport: { width: 1920, height: 900 } }); p = await open(ctx, '/encyclopedia/battle-of-hastings');
  let sb = await p.evaluate(() => { const bt = document.getElementById('nav-search-btn').getBoundingClientRect(), l = document.querySelector('.nav-search-lbl'), links = document.querySelector('.nav-links').getBoundingClientRect(), nm = document.getElementById('nav-search-btn').getAttribute('aria-label'); return { w: Math.round(bt.width), lbl: getComputedStyle(l).display !== 'none' && l.textContent, clear: Math.round(bt.left - links.right), in: bt.right <= innerWidth, nm: nm }; });
  await p.click('#nav-search-btn'); await p.waitForTimeout(500);
  const opened = await p.evaluate(() => { const s = document.querySelector('.site-search'); return !!s && !s.hidden; });
  ok('on a wide screen the header shows a search field that opens the search', sb.w >= 250 && /Search people/.test(sb.lbl) && sb.clear >= 12 && sb.in && sb.nm === 'Search the site' && opened, [sb, opened]);
  await ctx.close();
  ctx = await ctxOf(); p = await open(ctx, '/encyclopedia/battle-of-hastings');
  sb = await p.evaluate(() => { const bt = document.getElementById('nav-search-btn').getBoundingClientRect(); return { w: Math.round(bt.width), lbl: getComputedStyle(document.querySelector('.nav-search-lbl')).display }; });
  ok('at 1366 px it is the round button as before', sb.w <= 40 && sb.lbl === 'none', sb);
  await ctx.close();
  ctx = await ctxOf({ 'epoch-kids': '1' }, { viewport: { width: 1920, height: 900 } }); p = await open(ctx, '/encyclopedia/battle-of-hastings');
  sb = await p.evaluate(() => getComputedStyle(document.querySelector('.nav-search-lbl')).display);
  ok('Kids mode keeps its own header', sb === 'none', sb); await ctx.close();

  ok('no script errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
