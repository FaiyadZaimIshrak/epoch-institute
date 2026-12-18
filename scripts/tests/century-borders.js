// Borders on the century maps (18 Dec 2026; scripts/tools/make-border-globes.js, build-pages.ps1 "century pages",
// world-turn.js): every century page listed in scripts/border-globes.tsv lays its picture maps/globes/b<year>.svg (with
// the picture's hash) over the land, carries data-bd for the turning globe and names the year in its key; the picture
// loads; turned into one globe, the map draws the territories itself and keeps them while it turns; the states the
// borders brought into the register (wave ms3) have their pages and are drawn.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const fs = require('fs'), path = require('path'), vm = require('vm'), R = process.argv[2], out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const slugOf = y => { const n = Math.abs(y) / 100 + 0.5, s = n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'; return n + s + '-century' + (y < 0 ? '-bce' : ''); };
(async () => {
  // the files: every row's picture, page and border file
  const rows = fs.readFileSync(path.join(R, 'scripts/border-globes.tsv'), 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.split('\t'));
  let bad = [];
  for (const [mid, yr, n, hash, src] of rows) {
    const pic = path.join(R, 'maps/globes/b' + mid + '.svg'), page = path.join(R, 'centuries', slugOf(+mid)), bd = path.join(R, src.replace(/\?.*$/, ''));
    if (!fs.existsSync(pic) || !fs.existsSync(bd) || !fs.existsSync(page)) { bad.push(mid + ': missing file'); continue; }
    const html = fs.readFileSync(page, 'utf8');
    if (!html.includes('href="/maps/globes/b' + mid + '.svg?v=' + hash + '"')) bad.push(mid + ': picture not on its page');
    if (!html.includes('data-bd="' + src.replace(/&/g, '&amp;') + '|' + yr + '"')) bad.push(mid + ': data-bd');
    if (!/<i class="k-b"><\/i>Lands in /.test(html)) bad.push(mid + ': key');
  }
  ok(rows.length + ' century pages carry their border picture, data-bd and key', rows.length >= 50 && !bad.length, bad.slice(0, 5));
  // wave ms3: East Germany and the Free City of Danzig in the register, drawn and with their pages
  const c = {}; vm.createContext(c); const got = {};
  c.EPOCH_BORDERS = (s, d) => d.r.forEach(x => { if (x[1]) got[x[1]] = (got[x[1]] || 0) + 1; });
  for (const f of ['c1950.js', 'c1975.js', 'c1925.js']) vm.runInContext(fs.readFileSync(path.join(R, 'maps/borders', f), 'utf8'), c);
  ok('East Germany and the Free City of Danzig (1920-1939) are drawn', got['german-democratic-republic'] > 0 && got['free-city-of-danzig-1920-1939'] > 0, [got['german-democratic-republic'], got['free-city-of-danzig-1920-1939']]);
  for (const f of ['state/german-democratic-republic', 'state/free-city-of-danzig-1920-1939', 'encyclopedia/free-city-of-danzig'])
    ok(f + ' is built', fs.existsSync(path.join(R, f)) && /<h1/.test(fs.readFileSync(path.join(R, f), 'utf8')));
  // in the browser: the picture loads; turned, the globe draws the territories and keeps them as it turns
  const srv = await serve(8842), b = await edge(), errs = [], base = 'http://localhost:8842';
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const phone = vp.width < 500, W = vp.width + ': ', ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone });
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic')}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    for (const pg of ['/centuries/14th-century', '/centuries/20th-century']) {
      const loads = []; p.on('response', r => { if (/\/maps\/globes\/b-?\d+\.svg/.test(r.url())) loads.push(r.status()); });
      await p.goto(base + pg, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.wt-go');
      await p.evaluate(() => document.querySelector('svg.map-globes').scrollIntoView({ block: 'center' })); await p.waitForTimeout(900);
      ok(W + pg + ' the border picture loads', loads.length > 0 && loads.every(s => s === 200), loads);
      await p.evaluate(() => document.querySelector('.wt-go').scrollIntoView({ block: 'center' })); await p.click('.wt-go');
      await p.waitForSelector('svg.map-globes.is-turning g.map-bd path', { timeout: 20000 }).catch(() => {});
      await p.waitForTimeout(500);
      const t = await p.evaluate(() => { const g = document.querySelector('svg.map-globes g.map-bd'); if (!g) return null; const ps = [...g.querySelectorAll('path')]; return { n: ps.length, drawn: ps.filter(e => (e.getAttribute('d') || '').length > 50).length, after: g.previousElementSibling && g.previousElementSibling.getAttribute('class') }; });
      ok(W + pg + ' turned, the globe draws the territories over the land', t && t.n > 0 && t.drawn > 0 && t.after === 'map-land', t);
      const before = await p.evaluate(() => [...document.querySelectorAll('svg.map-globes g.map-bd path')].map(e => e.getAttribute('d')).join('').length);
      await p.click('.wt-row [data-wt="30"]'); await p.click('.wt-row [data-wt="30"]'); await p.waitForTimeout(300);
      const after = await p.evaluate(() => [...document.querySelectorAll('svg.map-globes g.map-bd path')].map(e => e.getAttribute('d')).join('').length);
      ok(W + pg + ' the territories turn with the globe', after > 0 && after !== before, [before, after]);
      if (!phone && pg === '/centuries/14th-century') await p.screenshot({ path: path.join(out, 'century-borders-turned.png') });
      await p.click('.wt-row [data-wt="back"]'); await p.waitForTimeout(250);
      ok(W + pg + ' back to two hemispheres with the picture', await p.evaluate(() => !document.querySelector('svg.map-globes g.map-bd') && !!document.querySelector('svg.map-globes image.map-bd')));
      if (!phone && pg === '/centuries/14th-century') { await p.evaluate(() => document.querySelector('figure.cen-map').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); await (await p.$('figure.cen-map')).screenshot({ path: path.join(out, 'century-borders.png') }); }
    }
    await ctx.close();
  }
  ok('no script errors', errs.length === 0, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
