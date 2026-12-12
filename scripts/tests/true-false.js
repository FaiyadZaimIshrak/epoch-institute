// True or False? (/games#truth, Dec 2026): five statements a day, the same for everyone, each from a myth page (a false
// claim or a checked fact), kept after a reload; the finish card has the squares and Share; Kids mode deals only the
// myths marked for children; the game has its tab, lobby card, past-games calendar, My Week column and home card.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), fs = require('fs'), R = process.argv[2], out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const T = new Function(read('truth-data.js') + ';return TRUTH')();
  ok('five statements a day, each from a built myth page, one a myth', T.p.every(d => d.length === 5 && new Set(d.map(id => T.s[id][2])).size === 5) && T.m.every(m => fs.existsSync(path.join(R, m[1].slice(1)))));
  ok('two or three myths and the rest facts each day', T.p.every(d => { const f = d.filter(id => T.s[id][1] === 0).length; return f === 2 || f === 3; }));
  ok('wired: tab, lobby card, past games, My Week, home card', /id="tab-truth"/.test(read('games')) && /data-g="truth"/.test(read('games')) && /k: 'truth'/.test(read('past-games')) && /k: 'truth'/.test(read('weekly')) && /id="home-truth"/.test(read('index')));
  const srv = await serve(8850), b = await edge(), errs = [], base = 'http://localhost:8850';
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 820 }]) {
    const phone = vp.width < 500, ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone });
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic')}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); const V = vp.width + ': ';
    await p.goto(base + '/games#truth', { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.gm-truth-o', { timeout: 15000 });
    const first = await p.evaluate(() => ({ text: document.querySelector('.gm-truth-q blockquote').textContent, about: document.querySelector('.gm-truth-about').textContent }));
    for (let i = 0; i < 5; i++) { await p.click('.gm-truth-o.is-t'); await p.waitForTimeout(150); await p.click('[data-next]'); await p.waitForTimeout(150); }
    const r = await p.evaluate(() => ({ sq: (document.querySelector('#truth-done .gm-daily-sq') || {}).textContent, share: !!document.querySelector('#truth-done button.gm-share'), rev: document.querySelectorAll('.gm-truth-rev li').length, links: [...document.querySelectorAll('.gm-truth-rev a')].map(a => a.getAttribute('href')), wide: document.documentElement.scrollWidth - innerWidth }));
    ok(V + 'five answers, then the squares, Share and the five statements linked to their pages', first.text && first.about && r.sq && [...r.sq].length >= 5 && r.share && r.rev === 5 && r.links.every(h => /^\/myths\//.test(h)) && r.wide <= 0, r);
    await p.screenshot({ path: path.join(out, 'truth-' + vp.width + '.png') });
    await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('#truth-done:not([hidden])', { timeout: 15000 });
    ok(V + 'kept after a reload', await p.evaluate(() => document.querySelectorAll('.gm-truth-rev li').length === 5));
    await p.evaluate(() => { localStorage.setItem('epoch-kids', '1'); }); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForSelector('.gm-truth-o', { timeout: 15000 });
    const k = await p.evaluate(() => { const K = window.epochTruth.state(), D = window.TRUTH; return K.ids.every(id => D.m[D.s[id][2]][3] === 1) && K.ids.length === 5; });
    ok(V + 'Kids mode deals five statements of the myths for children', k);
    await ctx.close();
  }
  ok('no script errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
