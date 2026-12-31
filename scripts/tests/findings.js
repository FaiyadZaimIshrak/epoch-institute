// What the Data Shows (/findings) and the charts of the Khaldun essays (2 Dec 2026): the charts are up to date with the
// data (make-charts.js --check), each has its table of numbers, the essays carry theirs, the figures a chart shows are the
// figures its essay states, a tooltip appears on hover and on focus, and no page is wider than a phone.
const R = process.argv[2], fs = require('fs'), path = require('path'), cp = require('child_process');
const { serve, edge } = require(R + '/scripts/tools/lib.js');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const chk = cp.spawnSync(process.execPath, [path.join(R, 'scripts/tools/make-charts.js'), '--check'], { encoding: 'utf8' });
  ok('the charts are up to date with the data', chk.status === 0, (chk.stdout + chk.stderr).trim().split('\n').pop());
  const page = read('findings');
  ok('six charts on /findings, each with its table', (page.match(/<figure class="dchart"/g) || []).length === 6 && (page.match(/<details class="dchart-data">/g) || []).length === 6);
  ok('served, deployed, styled, searchable, in the Read menu (and so the footer)', /\|findings[|)]/.test(read('.htaccess')) && /\bfindings\b[^\n]*\)  # line 10/.test(read('scripts/deploy.sh')) && fs.existsSync(path.join(R, 'css/findings.css')) &&
    read('search-pages.js').includes('/findings') && read('shared-nav.js').includes("'/findings', 'What the Data Shows'"));
  const e15 = read('essays/the-number-in-the-name'), e16 = read('essays/young-conquerors'), e17 = read('essays/three-generations'), e18 = read('essays/how-states-end');
  ok('each essay carries its charts', /id="dc-survival"/.test(e15) && /id="dc-thirds"/.test(e16) && /id="dc-hazard"/.test(e16) && /id="dc-gaps"/.test(e17) && /id="dc-endings"/.test(e18));
  ok('the charts show the essays\' figures', /67\.6%/.test(e15) && /41\.7%/.test(e16) && /4\.7%/.test(e16) && /The mean is 32\.9 years and the median 31/.test(e17) && /<td>51\.7%<\/td>/.test(e18) && /<td>19\.2%<\/td>/.test(e18));
  const srv = await serve(8876), b = await edge();
  for (const [w, url] of [[1280, '/findings'], [390, '/findings'], [390, '/essays/young-conquerors']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await ctx.addInitScript(() => localStorage.setItem('epoch-consent', 'no'));
    await p.goto('http://localhost:8876' + url, { waitUntil: 'load' }); await p.waitForTimeout(400);
    const fig = p.locator(url === '/findings' ? '#dc-survival' : '#dc-hazard');
    await fig.scrollIntoViewIfNeeded();
    const mark = url === '/findings' ? fig.locator('rect.dc-hit').nth(10) : fig.locator('path.dc-bar').nth(2);
    await mark.hover({ force: true }); await p.waitForTimeout(150);
    const t = await fig.evaluate(f => { const tip = f.querySelector('.dchart-tip'); return tip && !tip.hidden ? tip.textContent : null; });
    ok(w + ' ' + url + ': a tooltip on hover', !!t && (url === '/findings' ? /^After 100 years: \d+\.\d% still standing/.test(t) : /^Reached 100 years/.test(t)), t);
    if (url !== '/findings') { await p.mouse.move(1, 1); await fig.locator('path.dc-bar').nth(0).focus(); await p.waitForTimeout(100);
      ok(w + ' ' + url + ': a tooltip on focus', await fig.evaluate(f => !f.querySelector('.dchart-tip').hidden)); }
    ok(w + ' ' + url + ': no script error, nothing wider than the screen', !errs.length && !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), errs);
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
