// A world map of two hemispheres turns into one globe (28 Nov 2026; enc-page.js, world-turn.js): the button lies over
// the map and moves nothing; pressed, the map is one square globe with every dot it had, either on its face or hidden
// behind it; arrow keys, the buttons and a drag turn it; links still open; "Two hemispheres" puts the picture back
// exactly. On a century, a year, the countries index (bubbles in links) and the cities index (dots in links).
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), R = process.argv[2], out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
(async () => {
  const srv = await serve(8841), b = await edge(), errs = [], base = 'http://localhost:8841';
  const snap = p => p.evaluate(() => {
    const s = document.querySelector('svg.map-globes'), r = s.getBoundingClientRect(), go = document.querySelector('.wt-go'), g = go && go.getBoundingClientRect();
    let on = 0, off = 0, far = 0;
    s.querySelectorAll('path[d]').forEach(e => { if (/^(M-?\d+ -?\d+h0)+$/.test(e.getAttribute('d')) && e.style.display !== 'none') for (const m of e.getAttribute('d').matchAll(/M(-?\d+) (-?\d+)h0/g)) { on++; if (Math.hypot(+m[1] - 5000, +m[2] - 5000) > 4905) far++; } });
    s.querySelectorAll('circle[cx]').forEach(c => { if (c.classList.contains('map-sphere')) return; const a = c.parentNode.nodeName.toLowerCase() === 'a' ? c.parentNode : c; if (a.style.display === 'none') off++; else { on++; if (Math.hypot(+c.getAttribute('cx') - 5000, +c.getAttribute('cy') - 5000) > 4905) far++; } });
    return { vb: s.getAttribute('viewBox'), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top + scrollY), on, off, far, turning: s.classList.contains('is-turning'), images: s.querySelectorAll('image').length,
      land: (s.querySelector('.map-land') || { getAttribute() { return ''; } }).getAttribute('d').length, label: s.getAttribute('aria-label'), html: s.innerHTML.length,
      go: g ? { hidden: go.hidden, inside: g.left >= r.left && g.right <= r.right && g.bottom <= r.bottom + 1 && g.top >= r.top, text: go.textContent } : null, row: document.querySelectorAll('.wt-row button').length,
      docH: document.documentElement.scrollHeight, wide: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const phone = vp.width < 500, W = vp.width + ': ', ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone });
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic')}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    for (const pg of ['/centuries/14th-century', '/years/1453', '/countries/', '/city/']) {
      await p.goto(base + pg, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('.wt-go'); await p.waitForTimeout(600);
      const a = await snap(p), count = await p.evaluate(() => { const s = document.querySelector('svg.map-globes'); let n = s.querySelectorAll('circle[cx]').length; s.querySelectorAll('path[d]').forEach(e => { n += (e.getAttribute('d').match(/h0/g) || []).length; }); return n; });
      ok(W + pg + ' the button lies inside the map, two hemispheres still', a.go && a.go.inside && !a.go.hidden && a.vb === '0 0 20400 10000' && a.images === (pg.startsWith('/centuries/') ? 3 : 2) && !a.turning, a.go);
      await p.evaluate(() => document.querySelector('.wt-go').scrollIntoView({ block: 'center' })); await p.click('.wt-go'); await p.waitForSelector('svg.map-globes.is-turning', { timeout: 15000 }); await p.waitForTimeout(400);
      const t = await snap(p), v = await p.evaluate(() => null);
      ok(W + pg + ' one square globe with land, every dot on its face or behind it', t.turning && t.images === 0 && Math.abs(t.w - t.h) <= 1 && t.w <= 461 && t.land > 5000 && t.far === 0 && t.on > 0 && t.row === 3 && t.go.hidden && !t.wide && /one globe that turns/.test(t.label), [t.w, t.h, t.on, t.off, t.land, count]);
      // arrow keys and the buttons turn it: other dots come to the face
      await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
      const k = await snap(p); await p.click('.wt-row [data-wt="30"]'); await p.click('.wt-row [data-wt="30"]'); await p.waitForTimeout(250); const k2 = await snap(p);
      ok(W + pg + ' keys and buttons turn it', k.on !== t.on && k2.on !== k.on && k.far === 0 && k2.far === 0, [t.on, k.on, k2.on]);
      if (!phone) {   // a drag with the mouse
        const box = await p.evaluate(() => { const r = document.querySelector('svg.map-globes').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.move(box.x - 60, box.y + 10, { steps: 4 }); await p.mouse.move(box.x - 140, box.y + 20, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(250);
        const d = await snap(p); ok(W + pg + ' a drag turns it and opens nothing', d.on !== k2.on && d.far === 0 && new URL(p.url()).pathname === pg, [k2.on, d.on, p.url()]);
        if (pg === '/years/1453') await p.screenshot({ path: path.join(out, 'world-turn.png') });
      } else if (pg === '/countries/') await p.screenshot({ path: path.join(out, 'world-turn-phone.png') });
      if (pg === '/countries/' || pg === '/city/') {
        const href = await p.evaluate(() => { const a = [...document.querySelectorAll('svg.map-globes a')].find(a => a.style.display !== 'none'); return a ? a.getAttribute('href') : null; });
        ok(W + pg + ' the links are still there', !!href, href);
      }
      await p.click('.wt-row [data-wt="back"]'); await p.waitForTimeout(250); const z = await snap(p);
      ok(W + pg + ' "Two hemispheres" puts the picture back as it was', !z.turning && z.vb === a.vb && z.images === a.images && z.html === a.html && z.label === a.label && z.row === 0 && !z.go.hidden && z.w === a.w && z.h === a.h, [z.html, a.html, z.w, a.w, z.h, a.h]);
    }
    await ctx.close();
  }
  ok('no script errors', errs.length === 0, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
