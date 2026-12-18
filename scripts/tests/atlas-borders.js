// Borders on the atlas (maps/borders/, scripts/borders/make-borders.js): the files the index names exist; in 117 the
// Roman Empire's shape holds Rome and its tooltip names it; in 1500 the Ottoman shape holds Ankara; "What was here?"
// names the border that held the place; in 1915 Mexico's border of 1912 is carried over (none recorded for 1913-1919) and the line says so; the Borders switch hides them and is remembered; ?borders=0; the phone; no errors.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), fs = require('fs'), vm = require('vm'), R = process.argv[2], out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
(async () => {
  const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(R, 'maps/borders/index.js'), 'utf8') + ';this.I = BORDERS_INDEX', c);
  ok('every chunk the index names has its two files', c.I.length > 50 && c.I.every(e => fs.existsSync(path.join(R, 'maps/borders/c' + e[0] + '.js')) && fs.existsSync(path.join(R, 'maps/borders/c' + e[0] + '-f.js'))), c.I.length);
  // the files carry shared arcs (18 Dec 2026): each ring is rebuilt from them, and neighbours share their border exactly
  { const cx = {}; vm.createContext(cx); let D = null; cx.EPOCH_BORDERS = (st, d) => { D = d; }; vm.runInContext(fs.readFileSync(path.join(R, 'maps/borders/c1500.js'), 'utf8'), cx);
    const own = []; let shared = 0, bad = 0;
    D.r.forEach(x => { if (!(x[2] <= 1500 && x[3] >= 1500)) return; const k = x[1] || D.n[x[0]]; x[4].forEach(q => D.q[q].forEach(a => { const j = a < 0 ? ~a : a; if (own[j] === undefined) own[j] = k; else if (own[j] !== k) own[j] = true; })); });
    own.forEach(o => { if (o === true) shared++; });
    D.q.forEach((q, i) => { const g = D.g[i]; if (!g || g.length % 2) bad++; });
    ok('the 1500 file: rings rebuilt from arcs, and borders shared between states', D.a.length > 1000 && D.q.length === D.g.length && !bad && shared > 500, { arcs: D.a.length, shared, bad }); }
  const page = fs.readFileSync(path.join(R, 'atlas'), 'utf8');
  ok('the page asks for the index by its hash and credits Cliopatria', /ATLAS_BORDERS_SRC = '\/maps\/borders\/index\.js\?v=[0-9a-f]{10}'/.test(page) && /href="\/credits\/#borders">Cliopatria/.test(page) && fs.readFileSync(path.join(R, 'credits/index'), 'utf8').includes('id="borders"'));
  const srv = await serve(8824), b = await edge(), errs = [], base = 'http://localhost:8824';
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const phone = vp.width < 500, W = vp.width + ': ', ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone });
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic')}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.goto(base + '/atlas?year=117&focus=roman-empire', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(5000);
    let s = await p.evaluate(() => { const A = window.epochAtlas; return { on: A.borders().on, n: A.borders().alive.length, rome: A.bordersAt(12.48, 41.89).map(r => r.id) }; });
    ok(W + '117: shapes drawn, Rome inside the Roman Empire', s.on && s.n > 10 && s.rome.indexOf('roman-empire') === 0, s);
    if (!phone) {
      await p.screenshot({ path: path.join(out, 'atlas-borders-117.png') });
      const pt = await p.evaluate(() => { const c = document.getElementById('atl-globe').getBoundingClientRect(); return [c.left + c.width / 2 - 120, c.top + c.height / 2 + 40]; });
      await p.mouse.move(pt[0], pt[1]); await p.waitForTimeout(400);
      const tipped = await p.evaluate(() => !document.getElementById('atl-tip').hidden && document.getElementById('atl-tip').textContent);
      ok(W + 'a shape answers the pointer with a tooltip', !!tipped, tipped);
    }
    await p.goto(base + '/atlas?year=1500&at=39.93,32.85', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(5000);
    s = await p.evaluate(() => ({ ist: window.epochAtlas.bordersAt(32.85, 39.93).map(r => r.id), line: (document.getElementById('atl-here-in') || {}).textContent || '' }));
    ok(W + '1500: Ankara in the Ottoman shape, and What was here? says so', s.ist[0] === 'ottoman-empire' && /within the borders of Ottoman Empire/.test(s.line), s);
    // a year the source leaves Mexico without a shape (1913-1919): the shape of 1912 is carried, and the line says so
    await p.goto(base + '/atlas?year=1915&at=19.43,-99.13', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(5000);
    s = await p.evaluate(() => ({ mx: window.epochAtlas.bordersAt(-99.13, 19.43).map(r => [r.id, r.k]), line: (document.getElementById('atl-here-in') || {}).textContent || '' }));
    ok(W + '1915: Mexico City inside Mexico, its border as recorded in 1912', s.mx.length && s.mx[0][0] === 'mexico' && s.mx[0][1] === 1912 && /as recorded in 1912/.test(s.line), s);
    await p.goto(base + '/atlas?year=1500&at=39.93,32.85', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(5000);
    await p.click('#atl-borders'); await p.waitForTimeout(300);
    s = await p.evaluate(() => ({ on: window.epochAtlas.borders().on, st: localStorage.getItem('epoch-atlas-borders'), line: document.getElementById('atl-here-in').textContent }));
    ok(W + 'the switch turns them off, remembers it and clears the line', !s.on && s.st === '0' && s.line === '', s);
    await p.goto(base + '/atlas?year=1500', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
    ok(W + 'still off on the next visit', await p.evaluate(() => !window.epochAtlas.borders().on && !document.getElementById('atl-borders').checked));
    await p.evaluate(() => localStorage.removeItem('epoch-atlas-borders'));
    await p.goto(base + '/atlas?year=1500&borders=0', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
    ok(W + '?borders=0 turns them off', await p.evaluate(() => !window.epochAtlas.borders().on));
    ok(W + 'nothing wider than the screen', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0));
    await ctx.close();
  }
  ok('no script errors', errs.length === 0, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
