// The New Year look (Dec 2026): with Seasonal chosen (nothing stored) it is on from 31 December to 2 January by the
// reader's own clock, in place of winter; a stored look wins; the fireworks canvas runs and its switch turns it off and
// is remembered; never under reduced motion; the home page's New Year line shows with the coming year and is hidden
// outside those days; the look's colours are the palette of shared.css; no script errors.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x) : '')); if (!c) fails++; };
// a local time (no Z): the look follows the reader's own clock
const clock = d => "Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super('" + d + "'); } static now() { return new Date().getTime(); } };";
(async () => {
  const srv = await serve(8793), b = await edge(); const base = 'http://localhost:8793';
  const errs = [];
  async function page(init, opts) {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 900 } }, opts || {}));
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-welcome','{\"c\":\"skip\"}')}catch(e){}");
    if (init) await ctx.addInitScript(init);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); return p;
  }
  const get = p => p.evaluate(() => ({ skin: document.documentElement.getAttribute('data-skin'),
    bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), fw: !!document.querySelector('.fw-canvas'),
    snow: !!document.querySelector('.snow-canvas'), ny: (document.getElementById('home-newyear') || {}).hidden,
    year: (document.getElementById('ny-year') || {}).textContent }));

  // 31 December, late evening, nothing stored: the New Year look, fireworks, and the home page's line for the coming year
  let p = await page(clock('2027-12-31T22:30:00') + "localStorage.setItem('epoch-theme','dark')");
  await p.goto(base + '/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  let s = await get(p);
  ok('31 December: the New Year look', s.skin === 'newyear' && s.bg === '#0a0915', s);
  ok('fireworks run', s.fw, s);
  ok('the home page wishes a happy 2028', s.ny === false && s.year === ' 2028', s);
  await p.screenshot({ path: path.join(out, 'newyear-home-dark.png') });
  await p.click('#theme-toggle');
  ok('the panel offers the fireworks switch', await p.isVisible('#look-fw'));
  await p.uncheck('#look-fw'); await p.waitForTimeout(150);
  ok('switched off, the fireworks stop', !(await get(p)).fw && await p.evaluate(() => localStorage.getItem('epoch-fireworks')) === 'off');
  await p.check('#look-fw'); await p.waitForTimeout(150); ok('and start again', (await get(p)).fw);
  await p.click('[data-th="light"]'); await p.waitForTimeout(300); s = await get(p);
  ok('light side', s.skin === 'newyear' && s.bg === '#f7f3ea', s);
  await p.keyboard.press('Escape');
  await p.screenshot({ path: path.join(out, 'newyear-home-light.png') });
  await p.goto(base + '/encyclopedia/hogmanay', { waitUntil: 'commit' });
  ok('the head snippet sets it before the first paint', await p.evaluate(() => document.documentElement.getAttribute('data-skin')) === 'newyear');
  await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, 'newyear-entry-light.png') });
  await p.context().close();

  // this winter (to 21 February 2027) the Language Research Prize's notice stands in the greeting's place; the look is still the New Year's
  p = await page(clock('2026-12-31T22:30:00')); await p.goto(base + '/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(800); s = await get(p);
  ok('31 December 2026: the New Year look, and the prize notice in the greeting\'s place', s.skin === 'newyear' && s.ny === true && await p.evaluate(() => document.getElementById('home-prize').hidden === false), s); await p.context().close();

  // 2 January: still New Year (the coming year is this year now); 3 January: winter again; 30 December: winter
  for (const [d, want, line] of [['2028-01-02T09:00:00', 'newyear', ' 2028'], ['2028-01-03T09:00:00', 'winter', null], ['2027-12-30T23:30:00', 'winter', null]]) {
    p = await page(clock(d)); await p.goto(base + '/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(800); s = await get(p);
    ok(d.slice(0, 10) + ': ' + want, s.skin === want && (line ? s.ny === false && s.year === line : s.ny === true) && !(want !== 'newyear' && s.fw), s);
    await p.context().close();
  }
  // a stored look wins over the season
  p = await page(clock('2028-01-01T12:00:00') + "localStorage.setItem('epoch-skin','marble')");
  await p.goto(base + '/encyclopedia/hogmanay', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(700); s = await get(p);
  ok('a stored look wins on 1 January', s.skin === 'marble' && !s.fw, s);
  await p.context().close();
  // reduced motion: the look, no fireworks
  p = await page(clock('2028-01-01T12:00:00'), { reducedMotion: 'reduce' });
  await p.goto(base + '/encyclopedia/hogmanay', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(700); s = await get(p);
  ok('reduced motion: the look without fireworks', s.skin === 'newyear' && !s.fw, s);
  await p.context().close();
  // a phone
  p = await page(clock('2027-12-31T23:50:00'), { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await p.goto(base + '/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500);
  ok('phone: nothing wider than the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.screenshot({ path: path.join(out, 'newyear-home-phone.png') });
  await p.context().close();

  ok('no script errors', errs.length === 0, errs.slice(0, 3));
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
