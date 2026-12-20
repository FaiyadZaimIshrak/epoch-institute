// The welcome (welcome.js, tour.js, shared-nav.js initWelcome): a first-time visitor is offered a tour and two questions,
// in a small corner card on a reading page and in the home page's own banner; the answers stay in the browser
// (epoch-welcome, epoch-prefs); the weekly letter is asked inside the questions and once more later in a small card
// (epoch-nl-ask: twice at most, a fortnight apart). Never in Kids mode, never twice, never over the cookie bar on a phone.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
(async () => {
  const srv = await serve(8878), b = await edge(), errs = [], base = 'http://localhost:8878', posts = [];
  const DAY = Math.floor(Date.now() / 864e5), ENTRY = '/encyclopedia/battle-of-hastings';
  // store: what the browser holds before the first page (set once, so a reload keeps what the page wrote)
  const ctxOf = async (store, o) => {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1280, height: 800 } }, o || {}));
    await ctx.addInitScript("try{if(!localStorage.getItem('t-init')){localStorage.setItem('t-init','1');localStorage.setItem('epoch-skin','classic');var s=" + JSON.stringify(store || {}) + ";for(var k in s)localStorage.setItem(k,typeof s[k]==='string'?s[k]:JSON.stringify(s[k]));}}catch(e){}");
    await ctx.route('**/send.php', r => { posts.push(r.request().postData()); r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
    return ctx;
  };
  const open = async (ctx, url) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(url + ' ' + e)); await p.goto(base + url, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1800); return p; };
  const down = async (p, part) => { await p.evaluate(f => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f), part); await p.waitForTimeout(1500); };
  const ls = (p, k) => p.evaluate(key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return localStorage.getItem(key); } }, k);
  const has = (p, sel) => p.evaluate(s => { const n = document.querySelector(s); return !!n && n.getBoundingClientRect().height > 0 && !n.hidden; }, sel);
  const rect = (p, sel) => p.evaluate(s => { const n = document.querySelector(s); if (!n) return null; const r = n.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; }, sel);
  const field = (post, name) => { const m = new RegExp('name="' + name + '"\\r\\n\\r\\n([^\\r]*)').exec(post || ''); return m ? m[1] : (new URLSearchParams(post || '').get(name) || ''); };
  const apart = (a, c) => !a || !c || a.b <= c.t || c.b <= a.t || a.r <= c.l || c.r <= a.l;

  // ── a first visit to an entry, desktop ──
  let ctx = await ctxOf(), p = await open(ctx, ENTRY);
  ok('nothing is shown on arrival', !(await has(p, '.wl-card')) && !(await has(p, '.wl-back')));
  await down(p, 0.3);
  let card = await rect(p, '.wl-card.wl-welcome'), bar = await rect(p, '#consent-bar'), col = await rect(p, '.enc-desc, .ref-page p');
  ok('past a quarter of the page the card comes, in a corner', !!card && card.r <= 1280 && card.b <= 800 && card.r - card.l <= 340, card);
  ok('the card and the cookie bar do not overlap', !!bar && apart(card, bar), [card, bar]);
  const cls = await p.evaluate(() => new Promise(res => { let v = 0; try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) v += e.value; })).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} setTimeout(() => res(Math.round(v * 1000) / 1000), 400); }));
  ok('the card moves nothing on the page', cls < 0.02, cls);
  await p.click('.wl-card [data-welcome="tour"]'); await p.waitForTimeout(900);
  let w = await ls(p, 'epoch-welcome');
  ok('Take the tour: the choice is kept and the card goes', w && w.c === 'tour' && w.d === DAY && !(await has(p, '.wl-card')), w);
  let tour = await p.evaluate(() => { const r = document.querySelector('.tr-root'); return r ? { n: r.querySelector('.tr-n').textContent, t: r.querySelector('.tr-t').textContent, back: r.querySelector('.tr-back').disabled, focus: document.activeElement.className, modal: r.querySelector('.tr-box').getAttribute('aria-modal') } : null; });
  ok('the tour opens on search, step 1 of 6, focus on Next', tour && tour.n === '1 of 6' && /Search/.test(tour.t) && tour.back && tour.focus === 'tr-next' && tour.modal === 'true', tour);
  const rings = [];
  for (let i = 0; i < 6; i++) {
    rings.push(await p.evaluate(() => { const g = document.querySelector('.tr-ring').getBoundingClientRect(), bx = document.querySelector('.tr-box').getBoundingClientRect(); return { ring: g.width > 20 && g.height > 20 && g.top < 80, boxIn: bx.left >= 0 && bx.right <= innerWidth && bx.top >= 0 && bx.bottom <= innerHeight, clear: bx.top >= g.bottom || bx.bottom <= g.top, t: document.querySelector('.tr-t').textContent }; }));
    if (i < 5) { await p.keyboard.press(i % 2 ? 'ArrowRight' : 'Enter'); await p.waitForTimeout(250); }
  }
  ok('each step rings a control of the header and its caption stands clear of it, on screen', rings.every(r => r.ring && r.boxIn && r.clear) && new Set(rings.map(r => r.t)).size === 6, rings.map(r => [r.t, r.ring, r.boxIn, r.clear]));
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200);
  const backTo = await p.evaluate(() => document.querySelector('.tr-n').textContent);
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
  const last = await p.evaluate(() => document.querySelector('.tr-next').textContent);
  await p.click('.tr-next'); await p.waitForTimeout(700);
  ok('Back goes back; the last step says Finish and leads to the questions', backTo === '5 of 6' && last === 'Finish' && !(await has(p, '.tr-root')) && await has(p, '.wl-dlg'), [backTo, last]);

  // ── the questions ──
  let q = await p.evaluate(() => ({ step: document.querySelector('.wl-step').textContent, t: document.querySelector('.wl-t').textContent, chips: document.querySelectorAll('.wl-chip').length, focus: document.activeElement.id, modal: document.querySelector('.wl-dlg').getAttribute('aria-modal') }));
  ok('first: what do you like, eight subjects', q.step === 'Step 1 of 3' && /like/.test(q.t) && q.chips === 8 && q.focus === 'wl-t' && q.modal === 'true', q);
  await p.click('.wl-chip[data-k="p"]'); await p.click('.wl-chip[data-k="m"]'); await p.click('.wl-chip[data-k="w"]'); await p.click('.wl-chip[data-k="w"]');
  for (let i = 0; i < 14; i++) await p.keyboard.press('Tab');
  const trapped = await p.evaluate(() => !!document.activeElement.closest('.wl-dlg'));
  await p.click('.wl-next'); await p.waitForTimeout(250);
  await p.click('.wl-level[data-lv="1"]');
  const lvl = await p.evaluate(() => [].map.call(document.querySelectorAll('.wl-level'), x => x.getAttribute('aria-checked')).join());
  await p.click('.wl-next'); await p.waitForTimeout(250);
  ok('the keyboard stays inside the questions; then the level', trapped && lvl === 'true,false,false', [trapped, lvl]);
  q = await p.evaluate(() => ({ t: document.querySelector('.wl-t').textContent, input: !!document.querySelector('.wl-nl-form input[type="email"]'), no: document.querySelector('.wl-next').textContent }));
  ok('then the letter, with a way past it', /letter/.test(q.t) && q.input && q.no === 'No thanks', q);
  await p.fill('.wl-nl-form input', 'not-an-address'); await p.click('.wl-nl-form button'); await p.waitForTimeout(250);
  const bad = await p.evaluate(() => document.querySelector('.wl-msg').textContent);
  await p.fill('.wl-nl-form input', 'reader@example.org'); await p.click('.wl-nl-form button'); await p.waitForTimeout(2400);
  const lastPost = posts[posts.length - 1], sent = [field(lastPost, 'kind'), field(lastPost, 'email'), field(lastPost, 'source')].join(' ');
  ok('a bad address is refused; a good one is posted with what the reader chose', /check/.test(bad) && posts.length === 1 && sent === 'newsletter reader@example.org welcome|pm|lv1', [bad, sent]);
  q = await p.evaluate(() => ({ t: document.querySelector('.wl-t').textContent, links: [].map.call(document.querySelectorAll('.wl-starts a'), a => a.getAttribute('href')) }));
  const prefs = await ls(p, 'epoch-prefs'), nl = await ls(p, 'epoch-nl');
  ok('the last screen links the chosen subjects; the answers are kept in the browser', /all set/.test(q.t) && q.links.join() === '/life/,/mythology/,/paths/' && prefs && prefs.i.join('') === 'pm' && prefs.lv === 1 && prefs.ts > 0 && String(nl) === '1', [q, prefs, nl]);
  await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  ok('Escape closes the questions', !(await has(p, '.wl-back')));
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1800); await down(p, 0.6);
  ok('a second visit shows nothing: no welcome, and no letter card to a subscriber', !(await has(p, '.wl-card')));
  // the Display panel keeps both ways in
  await p.evaluate(() => window.scrollTo(0, 0)); await p.click('#theme-toggle'); await p.waitForTimeout(400);
  const you = await p.evaluate(() => [].map.call(document.querySelectorAll('#look-you button'), x => x.textContent).join('|'));
  await p.click('#look-you [data-welcome="prefs"]'); await p.waitForTimeout(700);
  const again = await p.evaluate(() => ({ dlg: !!document.querySelector('.wl-dlg'), menu: document.getElementById('look-menu').hidden, picked: [].filter.call(document.querySelectorAll('.wl-chip'), x => x.getAttribute('aria-pressed') === 'true').map(x => x.getAttribute('data-k')).join(''), steps: (document.querySelector('.wl-step') || {}).textContent, look: !!document.getElementById('look-you') }));
  ok('Display → What you like opens the questions with the answers kept, and no letter step for a subscriber', you === 'What you like|Take the tour' && again.dlg && again.menu && again.picked === 'pm' && again.steps === 'Step 1 of 2', [you, again]);
  await ctx.close();

  // ── skipping, and the pages that never ask ──
  ctx = await ctxOf({ 'epoch-consent': 'no' }); p = await open(ctx, '/empire/roman-empire'); await down(p, 0.3);
  const before = await has(p, '.wl-card.wl-welcome');
  await p.click('.wl-card .wl-x'); await p.waitForTimeout(400); w = await ls(p, 'epoch-welcome');
  ok('the X skips it for good', before && !(await has(p, '.wl-card')) && w && w.c === 'skip', w);
  await p.close(); p = await open(ctx, ENTRY); await down(p, 0.6);
  ok('skipped today: neither card on the next page', !(await has(p, '.wl-card'))); await ctx.close();
  ctx = await ctxOf({ 'epoch-consent': 'no' }); p = await open(ctx, '/games'); await down(p, 0.5);
  const games = await has(p, '.wl-card'); await p.close();
  p = await open(ctx, '/encyclopedia/'); await down(p, 0.5);
  ok('game and index pages never show the card', !games && !(await has(p, '.wl-card'))); await ctx.close();
  ctx = await ctxOf({ 'epoch-consent': 'no', 'epoch-kids': '1' }); p = await open(ctx, ENTRY); await down(p, 0.4);
  const kidsCard = await has(p, '.wl-card'); await p.close();
  p = await open(ctx, '/'); const kidsBanner = await has(p, '#home-start-banner');
  await p.click('#theme-toggle'); await p.waitForTimeout(300);
  const kidsYou = await p.evaluate(() => { const n = document.getElementById('look-you'); return !n || n.hidden; });
  ok('Kids mode: no card, no home banner, no welcome buttons in Display', !kidsCard && !kidsBanner && kidsYou, [kidsCard, kidsBanner, kidsYou]); await ctx.close();

  // ── the home page: the banner in its own markup ──
  ctx = await ctxOf({ 'epoch-consent': 'no' }); p = await open(ctx, '/');
  let ban = await p.evaluate(() => { const n = document.getElementById('home-start-banner'); return { shown: !!n && !n.hidden, btns: [].map.call(n.querySelectorAll('[data-welcome]'), x => x.getAttribute('data-welcome')).join() }; });
  await down(p, 0.5);
  ok('the home page offers the tour and the questions in its banner, and no card besides', ban.shown && ban.btns === 'tour,prefs,skip' && !(await has(p, '.wl-card')), ban);
  await p.evaluate(() => document.getElementById('home-start-banner').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  await p.click('#home-start-banner [data-welcome="prefs"]'); await p.waitForTimeout(800);
  w = await ls(p, 'epoch-welcome');
  ok('Tell us what you like opens the questions and the banner goes', await has(p, '.wl-dlg') && !(await has(p, '#home-start-banner')) && w && w.c === 'prefs', w);
  await p.click('.wl-dlg .wl-x'); await p.waitForTimeout(200);
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500);
  ok('the banner does not come back', !(await has(p, '#home-start-banner'))); await ctx.close();

  // ── /start#tour and the footer ──
  ctx = await ctxOf({ 'epoch-consent': 'no' }); p = await open(ctx, '/start#tour'); await p.waitForTimeout(800);
  const st = await has(p, '.tr-root'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  const stGone = !(await has(p, '.tr-root')) && !(await has(p, '.wl-dlg'));
  const foot = await p.evaluate(() => !!document.querySelector('footer a[href="/start#tour"]')), btn = await has(p, '.fp-tour[data-welcome="tour"]');
  ok('/start#tour starts the tour, Escape ends it without questions; the footer and /start link it', st && stGone && foot && btn, [st, stGone, foot, btn]); await ctx.close();

  // ── a phone ──
  ctx = await ctxOf({}, { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); p = await open(ctx, ENTRY); await down(p, 0.3);
  const waits = !(await has(p, '.wl-card')) && await has(p, '#consent-bar');
  await p.click('#consent-bar [data-consent="no"]'); await p.waitForTimeout(5200);
  card = await rect(p, '.wl-card.wl-welcome'); const tab = await rect(p, '.tab-bar');
  ok('on a phone the card waits for the cookie answer, then stands above the phone bar', waits && !!card && !!tab && card.b <= tab.t && card.l >= 0 && card.r <= 390, [waits, card, tab]);
  await p.click('.wl-card [data-welcome="tour"]'); await p.waitForTimeout(900);
  tour = await p.evaluate(() => { const r = document.querySelector('.tr-root'); if (!r) return null; const g = r.querySelector('.tr-ring').getBoundingClientRect(), bx = r.querySelector('.tr-box').getBoundingClientRect(); return { n: r.querySelector('.tr-n').textContent, ringLow: g.top > innerHeight - 90, boxIn: bx.left >= 0 && bx.right <= innerWidth && bx.bottom <= g.top }; });
  ok('the phone tour has five steps and starts at the phone bar', tour && tour.n === '1 of 5' && tour.ringLow && tour.boxIn, tour);
  await p.click('.tr-skip'); await p.waitForTimeout(300);
  ok('Skip the tour ends it, with no questions after', !(await has(p, '.tr-root')) && !(await has(p, '.wl-back')));
  await p.evaluate(() => window.epochWelcome.questions()); await p.waitForTimeout(400);
  const sheet = await rect(p, '.wl-dlg'), wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok('the questions fit a phone', !!sheet && sheet.l >= 0 && sheet.r <= 390 && sheet.b <= 800 && wide <= 0, [sheet, wide]); await ctx.close();

  // ── the letter card, later ──
  const reader = (extra) => Object.assign({ 'epoch-consent': 'no', 'epoch-start-seen': '1', 'epoch-welcome': { c: 'skip', d: DAY - 3 }, 'epoch-seen': ['/empire/roman-empire', '/encyclopedia/rome', '/life/julius-caesar'], 'epoch-visits': [DAY - 3, DAY] }, extra || {});
  ctx = await ctxOf(reader()); p = await open(ctx, ENTRY); await down(p, 0.3);
  const early = await has(p, '.wl-card'); await down(p, 0.6);
  let ask = await ls(p, 'epoch-nl-ask'); const nlc = await p.evaluate(() => { const n = document.querySelector('.wl-card.wl-nl'); return n ? { t: n.querySelector('.wl-card-t').textContent, input: !!n.querySelector('input[type="email"]') } : null; });
  ok('a returning reader, half way down a page, is asked once in a small card', !early && nlc && /letter/i.test(nlc.t) && nlc.input && ask && ask.n === 1 && ask.d === DAY, [early, nlc, ask]);
  await p.click('.wl-card .wl-x'); await p.waitForTimeout(300);
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1800); await down(p, 0.6);
  ok('closed: not asked again that day', !(await has(p, '.wl-card'))); await ctx.close();
  ctx = await ctxOf(reader({ 'epoch-nl-ask': { n: 1, d: DAY - 15 } })); p = await open(ctx, ENTRY); await down(p, 0.6);
  const second = await has(p, '.wl-card.wl-nl'); ask = await ls(p, 'epoch-nl-ask');
  const n0 = posts.length; await p.fill('.wl-card input', 'later@example.org'); await p.click('.wl-card button[type="submit"]'); await p.waitForTimeout(600);
  const sent2 = field(posts[posts.length - 1], 'source');
  ok('a fortnight on it asks a second time, and a sign-up there is posted', second && ask.n === 2 && posts.length === n0 + 1 && sent2 === 'card' && String(await ls(p, 'epoch-nl')) === '1', [second, ask, sent2]); await ctx.close();
  ctx = await ctxOf(reader({ 'epoch-nl-ask': { n: 2, d: DAY - 40 } })); p = await open(ctx, ENTRY); await down(p, 0.6);
  const third = await has(p, '.wl-card'); await ctx.close();
  ctx = await ctxOf(reader({ 'epoch-nl': '1' })); p = await open(ctx, ENTRY); await down(p, 0.6);
  ok('never a third time, and never to a subscriber', !third && !(await has(p, '.wl-card'))); await ctx.close();

  // ── reduced motion ──
  ctx = await ctxOf({ 'epoch-consent': 'no' }, { reducedMotion: 'reduce' }); p = await open(ctx, ENTRY); await down(p, 0.3);
  const still = await p.evaluate(() => { const n = document.querySelector('.wl-card'); return n ? getComputedStyle(n).transitionDuration : null; });
  await p.click('.wl-card [data-welcome="tour"]'); await p.waitForTimeout(800);
  const still2 = await p.evaluate(() => { const n = document.querySelector('.tr-ring'); return n ? getComputedStyle(n).transitionDuration : null; });
  ok('under reduced motion the card and the ring do not glide', still !== null && parseFloat(still) < 0.01 && still2 !== null && parseFloat(still2) < 0.01, [still, still2]); await ctx.close();

  ok('no script errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
