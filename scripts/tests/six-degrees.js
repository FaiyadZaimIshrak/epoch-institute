// Six Degrees (games.js SixD): a game ended with "Show a route" is not scored: no stars and no score to share, a heading
// that says what the reader sees, how far they got, the route, and a way on to an earlier puzzle. A game won keeps its
// stars and Share. Every route the game reveals follows the links of the entries it passes through.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), fs = require('fs'), R = process.argv[2], out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const D = new Function(read('sixdeg-data.js') + ';return SIXD')(), cache = {};
  const get = s => { const c = s.slice(0, 2); if (!cache[c]) cache[c] = JSON.parse(read('data/sixdeg/' + c + '.json')); return cache[c][s]; };
  const broken = []; D.p.forEach((p, i) => { for (let k = 0; k + 1 < p[3].length; k++) { const e = get(p[3][k]); if (!e || !e[3].some(l => l[0] === p[3][k + 1])) broken.push('#' + (i + 1)); } });
  ok('every revealed route follows the links (' + D.p.length + ' puzzles)', !broken.length, broken.slice(0, 5));
  const srv = await serve(8848), b = await edge(), errs = [], base = 'http://localhost:8848';
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const phone = vp.width < 500, ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone });
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic')}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); const V = vp.width + ': ';
    await p.goto(base + '/games#six', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.gm-six-l', { timeout: 15000 });
    await p.click('.gm-six-l'); await p.waitForSelector('.gm-six-give', { timeout: 10000 });
    await p.click('.gm-six-give'); await p.waitForTimeout(600);
    const r = await p.evaluate(() => { const c = document.querySelector('#six-done .gm-done-card'); return { t: (c.querySelector('.gm-done-t') || {}).textContent, stars: !!c.querySelector('.gm-stars'), share: !!c.querySelector('button.gm-share'), more: (c.querySelector('a.gm-six-more') || {}).getAttribute ? c.querySelector('a.gm-six-more').getAttribute('href') : null, far: /How far you got, 1 step/.test(document.getElementById('six-board').textContent), trails: document.querySelectorAll('#six-board .gm-six-trail').length, wide: document.documentElement.scrollWidth - innerWidth }; });
    ok(V + 'a route shown: its own heading, no stars, no score to share, how far the reader got, the route, a link on', r.t === 'Here is the way through' && !r.stars && !r.share && r.more === '/past-games#six' && r.far && r.trails === 2 && r.wide <= 0, r);
    await p.screenshot({ path: path.join(out, 'six-' + vp.width + '-shown.png') });
    await ctx.close();
  }
  ok('no script errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
