// The torchlit wall (wall.js): carvings in the empty margins of a page that glow under the pointer's light.
// The rule this test guards first: no carving and no caption may ever stand on or behind anything the page shows.
// It reads every line of text, picture, control and box of the page by its own means (not wall.js's) at every
// screen of the page, and compares them with every carving's box. Then: the light, the caption, the click, the
// switch, Kids mode, reduced motion, a page that changes height, and that nothing moves. And the frieze, the band of
// carvings above the footer that every page has on every device: its room is there from the start, a phone asks for
// the files only as it nears, the light crosses it with the scroll, a tap names a carving and a second opens it.
const fs = require('fs'), path = require('path'), ROOT = process.argv[2];
const { serve, edge } = require(ROOT + '/scripts/tools/lib.js');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 420) : '')); if (!c) fails++; };
const PAGES = ['/', '/encyclopedia/battle-of-hastings', '/encyclopedia/newgrange', '/empire/roman-empire', '/life/napoleon', '/state/duchy-of-bavaria', '/today-in-history/', '/songs/',
  '/discover', '/paths/', '/essays/the-number-in-the-name', '/countries/france', '/centuries/14th-century', '/god/zeus', '/myths/', '/about', '/research', '/profiles', '/encyclopedia/',
  '/worlds/roman', '/work/parthenon', '/battle/battle-of-hastings', '/people/', '/today', '/method', '/speeches/', '/societies/ancient-rome', '/mythology/greek-mythology', '/new', '/credits/',
  '/games', '/quiz', '/governance', '/compare', '/atlas', '/timeline'];

// everything the page shows on the screen just now, read independently of wall.js
function pageRects() {
  const out = [], vh = innerHeight, wall = document.querySelector('.wall'), fixed = new WeakMap();
  function isFixed(el) { if (!el || el === document.body) return false; if (fixed.has(el)) return fixed.get(el); const v = getComputedStyle(el).position === 'fixed' || isFixed(el.parentElement); fixed.set(el, v); return v; }
  function seen(c) { return c && c !== 'transparent' && !/,\s*0\)$/.test(c); }
  // the part of the screen an element's ancestors let through: a box that scrolls or cuts off hides the rest
  const clips = new WeakMap();
  function clipOf(el) {
    if (!el || el === document.body || el === document.documentElement) return [-1e9, -1e9, 1e9, 1e9];
    if (clips.has(el)) return clips.get(el);
    let c = clipOf(el.parentElement).slice(); const cs = getComputedStyle(el);
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || cs.contain === 'strict' || cs.contain === 'paint' || cs.contentVisibility === 'auto') { const r = el.getBoundingClientRect(); if (cs.overflowX !== 'visible' || cs.contain !== 'none') { c[0] = Math.max(c[0], r.left); c[2] = Math.min(c[2], r.right); } if (cs.overflowY !== 'visible' || cs.contain !== 'none') { c[1] = Math.max(c[1], r.top); c[3] = Math.min(c[3], r.bottom); } }
    clips.set(el, c); return c;
  }
  function push(l, t, r, b, what, el) { const c = clipOf(el.parentElement); l = Math.max(l, c[0]); t = Math.max(t, c[1]); r = Math.min(r, c[2]); b = Math.min(b, c[3]); if (r - l > 0.5 && b - t > 0.5) out.push([l, t, r, b, what]); }
  for (const el of document.body.querySelectorAll('*')) {
    if ((wall && wall.contains(el)) || el.closest('.wall-frieze') || /wall-(light|ring|glow)/.test(el.className && el.className.baseVal === undefined ? el.className : '') || el.closest('.wall-light')) continue;
    if (/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(el.tagName)) continue;
    const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || r.width < 1 || r.height < 1) continue;
    if (el.checkVisibility && !el.checkVisibility()) continue;                 // inside a folded details, or otherwise not drawn
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || isFixed(el)) continue;
    const tag = el.tagName.toUpperCase(), what = tag + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : '');
    if (/^(IMG|CANVAS|VIDEO|IFRAME|INPUT|BUTTON|SELECT|TEXTAREA|HR|SVG|TABLE)$/.test(tag)) push(r.left, r.top, r.right, r.bottom, what, el);
    else if (seen(cs.backgroundColor) || cs.backgroundImage !== 'none') push(r.left, r.top, r.right, r.bottom, 'ground of ' + what, el);
    for (const n of el.childNodes) if (n.nodeType === 3 && /\S/.test(n.nodeValue)) { const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 0.5 && q.height > 0.5) { const c = clipOf(el), l = Math.max(q.left, c[0]), tp = Math.max(q.top, c[1]), rr = Math.min(q.right, c[2]), bb = Math.min(q.bottom, c[3]); if (rr - l > 0.5 && bb - tp > 0.5) out.push([l, tp, rr, bb, 'text "' + n.nodeValue.trim().slice(0, 28) + '"']); } }
  }
  return out;
}
// carvings on the screen that touch something of the page
function clashes() {
  const R = (0, eval)('(' + window.__pageRects + ')')(), sx = scrollX, sy = scrollY, bad = [], W = document.documentElement.clientWidth;
  for (const a of epochWall.items()) {
    const x0 = a.x - sx, y0 = a.y - sy, x1 = x0 + a.w, y1 = y0 + a.h;
    if (y1 < 0 || y0 > innerHeight) continue;
    if (x0 < 0 || x1 > W) bad.push(a.id + ' off the page ' + Math.round(x0) + '..' + Math.round(x1));
    for (const r of R) if (Math.min(x1, r[2]) - Math.max(x0, r[0]) > 1 && Math.min(y1, r[3]) - Math.max(y0, r[1]) > 1) { bad.push(a.id + ' on ' + r[4]); break; }
  }
  return bad;
}

(async () => {
  const srv = await serve(8887), b = await edge(), errs = [], base = 'http://localhost:8887';
  const INIT = "try{if(!localStorage.getItem('t-init')){localStorage.setItem('t-init','1');localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic');localStorage.setItem('epoch-welcome','{\"c\":\"skip\",\"d\":1}');var S=window.__store||{};for(var k in S)localStorage.setItem(k,S[k]);}}catch(e){}";
  const ctxOf = async (o, store) => { const ctx = await b.newContext(Object.assign({ viewport: { width: 1536, height: 860 } }, o || {})); await ctx.addInitScript('window.__store=' + JSON.stringify(store || {}) + ';' + INIT); await ctx.addInitScript('window.__pageRects=' + JSON.stringify(pageRects.toString())); return ctx; };
  const open = async (ctx, url) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(url + ' ' + e)); await p.goto(base + url, { waitUntil: 'load' }); return p; };
  const ready = p => p.waitForFunction(() => window.epochWall && epochWall.state().data && !epochWall.state().stale, null, { timeout: 12000 }).then(() => true, () => false);

  // ── the data ──
  const D = new Function(fs.readFileSync(path.join(ROOT, 'wall-data.js'), 'utf8') + ';return WALL_DATA')();
  const missing = D.i.filter(it => { const f = path.join(ROOT, it[9].split('#')[0]); return !fs.existsSync(f) || fs.statSync(f).isDirectory(); }).map(it => it[0]);
  ok('every carving opens a page that exists', D.i.length >= 70 && !missing.length, [D.i.length, missing]);
  ok('they are of many kinds, each with a label and a shape', D.k.length >= 7 && D.i.every(it => it[7] && (it[4] || it[5]) && it[2] > 20 && it[3] > 20), D.k);
  ok('the list and the baked file name the same carvings', (() => { const ids = fs.readFileSync(path.join(ROOT, 'scripts/wall.tsv'), 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t')[0]); return ids.join() === D.i.map(it => it[0]).join(); })());
  const vOf = f => require('crypto').createHash('sha1').update(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 10);
  ok('each file is loaded by the address of what it holds now', fs.readFileSync(path.join(ROOT, 'shared-nav.js'), 'utf8').includes("WALL_SRC = '/wall.js?v=" + vOf('wall.js') + "'") && fs.readFileSync(path.join(ROOT, 'wall.js'), 'utf8').includes("WALL_DATA_SRC = '/wall-data.js?v=" + vOf('wall-data.js') + "'"));

  // ── nothing on or behind the page's own things: every page, every screen, three widths, both themes ──
  const seenIds = new Set(); let total = 0, withWall = 0;
  for (const [w, theme] of [[1366, 'dark'], [1536, 'light'], [1920, 'dark']]) {
    const ctx = await ctxOf({ viewport: { width: w, height: 860 } }, { 'epoch-theme': theme }); let bad = [], counts = [], extra = [];
    for (const url of PAGES) {
      const p = await open(ctx, url); if (!(await ready(p))) { bad.push(url + ' no wall'); await p.close(); continue; }
      const info = await p.evaluate(() => ({ n: epochWall.items().length, ids: epochWall.items().map(a => a.id), ys: epochWall.items().map(a => a.y), h: document.documentElement.scrollHeight, bh: Math.ceil(document.body.getBoundingClientRect().bottom + scrollY), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      counts.push(info.n); total += info.n; if (info.n) withWall++; info.ids.forEach(i => seenIds.add(i));
      const fzi = await p.evaluate(() => { const f = document.querySelector('.wall-frieze'), ft = document.getElementById('site-footer'); if (!f || !ft) return 'no band'; const r = f.getBoundingClientRect(), its = epochWall.items().filter(a => a.frieze); if (!its.length) return 'an empty band'; if (Math.abs(r.bottom - ft.getBoundingClientRect().top) > 1) return 'the band is not right above the footer'; const sx = scrollX, sy = scrollY; for (const a of its) if (a.x - sx < r.left + 4 || a.x + a.w - sx > r.right - 4 || a.y - sy < r.top + 4 || a.y + a.h - sy > r.bottom - 30) return a.id + ' leaves the band'; for (let i = 1; i < its.length; i++) if (its[i].x < its[i - 1].x + its[i - 1].w + 20) return its[i].id + ' crowds its neighbour'; return ''; });
      if (fzi) extra.push(url + ': ' + fzi);
      if (url === '/' && w === 1366 && (await p.evaluate(() => epochWall.items().filter(a => !a.frieze).length)) < 4) extra.push('the home page has no carvings in its narrow margins at 1366 px');
      if (/^\/(atlas|timeline)$/.test(url) && (await p.evaluate(() => epochWall.state().full || epochWall.items().some(a => !a.frieze)))) extra.push(url + ' (a canvas tool) has carvings beside its own drawing');
      if (info.sw > info.cw) extra.push(url + ' is wider than the window');
      if (info.h > info.bh + 2) extra.push(url + ' is ' + (info.h - info.bh) + ' px longer than its own content');
      { const at = {}; info.ids.forEach((id, i) => { (at[id] = at[id] || []).push(info.ys[i]); }); for (const id in at) { const v = at[id].sort((a, b) => a - b); for (let i = 1; i < v.length; i++) if (v[i] - v[i - 1] < 2000) { extra.push(url + ' shows ' + id + ' twice within ' + Math.round(v[i] - v[i - 1]) + ' px'); break; } } }
      for (let y = 0; y < info.h; y += 760) {
        await p.evaluate(v => scrollTo({ top: v, behavior: 'instant' }), y); await p.waitForTimeout(60);
        // what the scroll brought in (a box at the foot of the page) is told to the wall within two frames: wait for them, then for the new layout
        await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30)))));
        await p.waitForFunction(() => !epochWall.state().stale, null, { timeout: 5000 }).catch(() => {});
        const c = await p.evaluate(clashes); c.forEach(x => bad.push(url + ' @' + y + ': ' + x));
      }
      await p.close();
    }
    ok('at ' + w + ' px (' + theme + ') no carving touches text, a picture, a control or a box, on any screen of ' + PAGES.length + ' pages', !bad.length, bad.length ? bad.slice(0, 6) : counts);
    ok('at ' + w + ' px the page is no wider or longer for it, no carving stands twice, and every page has its frieze in order', !extra.length, extra.slice(0, 5));
    await ctx.close();
  }
  ok('what is shown is varied, and every page has a wall: most of the carvings appear across the pages', seenIds.size >= 80 && withWall === PAGES.length * 3, [seenIds.size, withWall, total]);

  // ── the light, the caption, the click ──
  let ctx = await ctxOf(), p = await open(ctx, '/encyclopedia/battle-of-hastings'); await ready(p);
  const quiet = await p.evaluate(() => ({ lit: epochWall.items().filter(a => a.lit).length, on: document.querySelector('.wall-light').classList.contains('is-on'), hidden: document.querySelector('.wall').getAttribute('aria-hidden'), tab: [].every.call(document.querySelectorAll('.wall-it'), a => a.tabIndex === -1 && a.getAttribute('aria-hidden') === 'true'), text: document.querySelector('.wall').textContent }));
  ok('before the pointer moves the light rests on one carving in view', quiet.on && quiet.lit >= 1, quiet);
  ok('the wall is hidden from screen readers, the keyboard and the page\u2019s text', quiet.hidden === 'true' && quiet.tab && quiet.text === '', quiet);
  const tgt = await p.evaluate(() => { const a = epochWall.items().find(x => !x.frieze && x.y > 140 && x.y + x.h < innerHeight - 20 && x.ok !== false); return a; });
  await p.mouse.move(tgt.x + tgt.w / 2 - 160, tgt.y + 200); await p.mouse.move(tgt.x + tgt.w / 2, tgt.y + 20, { steps: 8 }); await p.waitForTimeout(500);
  const lit = await p.evaluate(id => { const a = epochWall.items().find(x => x.id === id), el = [].find.call(document.querySelectorAll('.wall-it'), e => e.getAttribute('data-ga-src') === id); const cap = el.querySelector('.wall-cap'), l = el.querySelector('.wall-l');
    return { lit: a.lit, cap: a.cap, capOp: +getComputedStyle(cap).opacity, layer: l ? +getComputedStyle(l).opacity : -1, label: getComputedStyle(cap, '::before').content, pe: getComputedStyle(el).pointerEvents, light: document.querySelector('.wall-light').style.transform, under: document.elementFromPoint(a.x + a.w / 2, a.y - scrollY + 20) === el || el.contains(document.elementFromPoint(a.x + a.w / 2, a.y - scrollY + 20)) }; }, tgt.id);
  ok('the pointer\u2019s light makes a carving glow and names it', lit.lit && lit.cap && lit.capOp > 0.9 && lit.layer > 0.9 && lit.label.length > 4 && /translate3d/.test(lit.light), lit);
  ok('a lit carving can be pressed', lit.pe === 'auto' && lit.under, lit);
  await p.mouse.move(700, 400, { steps: 4 }); await p.waitForTimeout(300);
  const away = await p.evaluate(id => { const a = epochWall.items().find(x => x.id === id); return { lit: a.lit, dim: document.querySelector('.wall-light').classList.contains('is-dim') }; }, tgt.id);
  ok('away from it the carving goes dark again, and over the text the light is dimmed', !away.lit && away.dim, away);
  await p.mouse.move(tgt.x + tgt.w / 2, tgt.y + 20, { steps: 6 }); await p.waitForTimeout(300);
  // The page grows a moment after it has loaded (Next to read, Was this page useful?): the wall then hides and is laid
  // out again, and a carving may stand elsewhere than where it was first found. So the click goes to the carving where
  // it stands once the wall is at rest and the carving is lit under the pointer (a click in the moment between met
  // the page, not the carving: one run in four, 21 Dec 2026).
  let hit = null; const tried = [];
  for (let k = 0; k < 6 && !hit; k++) {
    await p.waitForFunction(() => !epochWall.state().stale, null, { timeout: 8000 }).catch(() => {});
    const c = await p.evaluate(id => epochWall.items().find(x => x.id === id && !x.frieze && x.y > 140 && x.y + x.h < innerHeight - 20) || epochWall.items().find(x => !x.frieze && x.y > 140 && x.y + x.h < innerHeight - 20 && x.ok !== false), tgt.id);
    if (!c) { tried.push('no carving in view'); await p.waitForTimeout(500); continue; }
    await p.mouse.move(c.x + c.w / 2 - 40, c.y + 80); await p.mouse.move(c.x + c.w / 2, c.y + 20, { steps: 5 });
    const lit = await p.waitForFunction(t => { const a = epochWall.items().find(x => x.id === t.id); return a && a.lit && !epochWall.state().stale && a.x === t.x && a.y === t.y; }, c, { timeout: 2500 }).then(() => true, () => false);
    tried.push(c.id + '@' + c.x + ',' + c.y + (lit ? ' lit' : ' not lit')); if (lit) hit = c;
  }
  const aim = hit || tgt;
  await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 8000 }).catch(() => {}), p.mouse.click(aim.x + aim.w / 2, aim.y + 20)]);
  const went = p.url().replace(base, '');
  ok('a click opens the carving\u2019s page', !!hit && (went === aim.link || went.split('#')[0] === aim.link.split('#')[0]), [went, aim.link, tried]);
  await p.close();

  // ── the frieze under the pointer ──
  p = await open(ctx, '/encyclopedia/battle-of-hastings'); await ready(p);
  for (let k = 0; k < 3; k++) { await p.evaluate(() => { const f = document.querySelector('.wall-frieze'); scrollTo({ top: f.getBoundingClientRect().top + scrollY - innerHeight * 0.5, behavior: 'instant' }); }); await p.waitForTimeout(700); await ready(p); }
  const fa = await p.evaluate(() => { const its = epochWall.items().filter(a => a.frieze), a = its[Math.floor(its.length / 2)]; return { id: a.id, x: a.x - scrollX + a.w / 2, y: a.y - scrollY + a.h / 2, link: a.link, n: its.length }; });
  await p.mouse.move(fa.x - 200, fa.y - 120); await p.mouse.move(fa.x, fa.y, { steps: 8 }); await p.waitForTimeout(500);
  const fl = await p.evaluate(id => { const a = epochWall.items().find(x => x.id === id), c = document.querySelector('.wall-fcap'); return { lit: a.lit, cap: a.cap, on: c.classList.contains('is-on'), op: +getComputedStyle(c).opacity, label: getComputedStyle(c, '::before').content, dim: document.querySelector('.wall-light').classList.contains('is-dim'), text: document.querySelector('.wall-frieze').textContent }; }, fa.id);
  ok('in the frieze the light makes a carving glow, and the band\u2019s own line names it', fa.n >= 4 && fl.lit && fl.cap && fl.on && fl.op > 0.9 && fl.label.length > 4 && !fl.dim && fl.text === '', [fa.n, fl]);
  await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 8000 }).catch(() => {}), p.mouse.click(fa.x, fa.y)]);
  const went2 = p.url().replace(base, '');
  ok('and a click opens its page', went2 === fa.link || went2.split('#')[0] === fa.link.split('#')[0], [went2, fa.link]);
  await p.close();

  // ── nothing moves; a click on bare ground sends a ring; a page that grows is laid out again ──
  p = await open(ctx, '/encyclopedia/newgrange');
  await p.evaluate(() => { window.__cls = 0; try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} });
  await ready(p); await p.waitForTimeout(600);
  const free = await p.evaluate(() => { const a = epochWall.items().find(x => x.y > 140 && x.y + x.h < innerHeight - 40); return a ? { x: a.x + a.w / 2, y: a.y + a.h + 40, id: a.id } : null; });
  await p.mouse.move(free.x, free.y - 200); await p.mouse.move(free.x, free.y, { steps: 5 }); await p.waitForTimeout(200); await p.mouse.click(free.x, free.y); await p.waitForTimeout(120);
  const ring = await p.evaluate(() => ({ ring: !!document.querySelector('.wall-ring'), cls: window.__cls, url: location.pathname }));
  ok('a click on bare ground sends a ring of light and goes nowhere', ring.ring && ring.url === '/encyclopedia/newgrange', ring);
  ok('nothing on the page moves for the wall', ring.cls < 0.005, ring.cls);
  await p.waitForTimeout(1500);
  const before = await p.evaluate(() => ({ n: epochWall.items().length, h: document.documentElement.scrollHeight }));
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 't-grow'; d.style.cssText = 'height:900px;background:#234;margin:20px -400px'; d.textContent = 'A wide box that was not there before'; const m = document.querySelector('main'); m.insertBefore(d, m.children[1] || null); });
  const wasStale = await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r({ stale: epochWall.state().stale, op: getComputedStyle(document.querySelector('.wall')).opacity })))));
  await ready(p); await p.waitForTimeout(200);
  let bad2 = []; const h2 = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h2; y += 760) { await p.evaluate(v => scrollTo({ top: v, behavior: 'instant' }), y); await p.waitForTimeout(60); (await p.evaluate(clashes)).forEach(x => bad2.push('@' + y + ' ' + x)); }
  ok('when the page grows the wall is hidden at once', wasStale.stale && wasStale.op === '0', wasStale);
  ok('and laid out again clear of the new box, the page no longer than its content', !bad2.length && h2 >= before.h + 900 && h2 <= before.h + 960, [bad2.slice(0, 4), before.h, h2]);
  await p.evaluate(() => { document.getElementById('t-grow').remove(); scrollTo({ top: 0, behavior: 'instant' }); }); await p.waitForTimeout(700); await ready(p);
  const h3 = await p.evaluate(() => document.documentElement.scrollHeight);
  ok('when it shrinks again no empty length is left behind', Math.abs(h3 - before.h) <= 2, [before.h, h3]);

  // ── the switch in the Display panel ──
  await p.click('#theme-toggle'); await p.waitForTimeout(150);
  const sw = await p.evaluate(() => { const l = document.querySelector('.look-wall'); return { shown: l && !l.hidden, checked: document.getElementById('look-wall').checked }; });
  await p.click('#look-wall'); await p.waitForTimeout(200);
  const off = await p.evaluate(() => ({ wall: !!document.querySelector('.wall'), light: !!document.querySelector('.wall-light'), band: !!document.querySelector('.wall-frieze'), key: localStorage.getItem('epoch-wall'), on: epochWall.state().on }));
  ok('the Display panel has a switch for it, on by default; off takes the wall and the frieze away and is remembered', sw.shown && sw.checked && !off.wall && !off.light && !off.band && off.key === 'off' && !off.on, [sw, off]);
  await p.click('#look-wall'); await p.waitForTimeout(300); await ready(p);
  const back = await p.evaluate(() => ({ wall: !!document.querySelector('.wall'), key: localStorage.getItem('epoch-wall'), n: epochWall.items().length, band: epochWall.items().filter(a => a.frieze).length }));
  ok('on brings both back', back.wall && back.key === null && back.n > 0 && back.band > 0, back);
  await p.evaluate(() => window.setKidsMode && window.setKidsMode(true)); await p.waitForTimeout(300);
  const kids = await p.evaluate(() => { const f = document.querySelector('.wall-frieze'); return { wall: !!document.querySelector('.wall'), light: !!document.querySelector('.wall-light'), band: f ? getComputedStyle(f).display + ':' + f.children.length : 'none:0' }; });
  ok('switching Kids mode on removes it, the frieze too', !kids.wall && !kids.light && kids.band === 'none:0', kids);
  await p.close(); await ctx.close();

  // ── where it never shows ──
  const never = async (name, o, store, url) => {
    const c = await ctxOf(o, store), q = await open(c, url || '/encyclopedia/battle-of-hastings'); const asked = []; q.on('request', r => { if (/wall(-data)?\.js/.test(r.url())) asked.push(r.url()); });
    await q.waitForTimeout(2600);
    const r = await q.evaluate(() => { const f = document.querySelector('.wall-frieze'); return { wall: !!document.querySelector('.wall'), lib: !!window.epochWall, scripts: [].filter.call(document.scripts, s => /wall/.test(s.src)).length, band: f ? f.offsetHeight : 0 }; });
    ok(name + ': no wall, and its files are not even asked for', !r.wall && !r.lib && !r.scripts && !asked.length && (store && store.__band ? r.band > 100 : !r.band), r); await c.close();
  };
  await never('in Kids mode', {}, { 'epoch-kids': '1' });
  await never('under reduced motion', { reducedMotion: 'reduce' });
  await never('on a phone, while the foot of the page is far', { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }, { __band: '1' });
  await never('on a narrow window, while the foot of the page is far', { viewport: { width: 900, height: 800 } }, { __band: '1' });
  await never('in the high-contrast look', {}, { 'epoch-skin': 'contrast' });
  await never('once switched off', {}, { 'epoch-wall': 'off' });

  // ── a phone: the frieze alone, asked for as it nears, lit by the scroll and by a finger ──
  {
    const c = await ctxOf({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), q = await open(c, '/encyclopedia/newgrange');
    await q.evaluate(() => { window.__cls = 0; try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} });
    await q.waitForTimeout(800);
    const h0 = await q.evaluate(() => document.documentElement.scrollHeight);
    await q.evaluate(() => { const f = document.querySelector('.wall-frieze'); scrollTo({ top: f.getBoundingClientRect().top + scrollY - innerHeight + 60, behavior: 'instant' }); });
    const came = await ready(q); await q.waitForTimeout(400);
    await q.evaluate(() => scrollBy({ top: 90, behavior: 'instant' })); await q.waitForTimeout(400);
    const ph = await q.evaluate(() => { const s = epochWall.state(), its = epochWall.items(), f = document.querySelector('.wall-frieze').getBoundingClientRect(); return { full: s.full, n: its.length, band: its.every(a => a.frieze), lit: its.filter(a => a.lit).length, on: document.querySelector('.wall-light').classList.contains('is-on'), light: s.light, top: Math.round(f.top), cls: window.__cls, h: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }; });
    const cl = await q.evaluate(clashes);
    ok('on a phone the frieze comes as its place nears: carvings in the band only, nothing touched, the page no longer or wider, nothing moved', came && !ph.full && ph.n >= 2 && ph.band && !cl.length && Math.abs(ph.h - h0) <= 2 && ph.sw <= ph.cw && ph.cls < 0.005, [ph, cl.slice(0, 3), h0]);
    ok('the light crosses the band as it is scrolled through', ph.on && ph.lit >= 1 && ph.light[1] > ph.top, ph);
    const l1 = ph.light[0]; await q.evaluate(() => scrollBy({ top: 160, behavior: 'instant' })); await q.waitForTimeout(400);
    const l2 = await q.evaluate(() => epochWall.state().light[0]);
    ok('and moves along it with the scroll', l2 > l1 + 20, [l1, l2]);
    const t = await q.evaluate(() => { const a = epochWall.items().find(x => !x.cap); return { id: a.id, x: a.x - scrollX + a.w / 2, y: a.y - scrollY + a.h / 2, link: a.link }; });
    await q.touchscreen.tap(t.x, t.y); await q.waitForTimeout(500);
    const t1 = await q.evaluate(id => { const a = epochWall.items().find(x => x.id === id), c = document.querySelector('.wall-fcap'); return { lit: a.lit, cap: a.cap, on: c.classList.contains('is-on'), url: location.pathname }; }, t.id);
    ok('a first tap lights a carving and names it without leaving the page', t1.lit && t1.cap && t1.on && t1.url === '/encyclopedia/newgrange', t1);
    await Promise.all([q.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 8000 }).catch(() => {}), q.touchscreen.tap(t.x, t.y)]);
    const went3 = q.url().replace(base, '');
    ok('a second tap opens its page', went3 === t.link || went3.split('#')[0] === t.link.split('#')[0], [went3, t.link]);
    await c.close();
  }
  // ── the reader is already at the foot of a page when the frieze is filled: nothing moves ──
  {
    const c = await ctxOf({ viewport: { width: 1536, height: 900 } }), q = await open(c, '/support');
    await q.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await q.evaluate(() => { window.__cls = 0; try { new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); } catch (e) {} });
    const r = await ready(q); await q.waitForTimeout(500);
    const s = await q.evaluate(() => ({ cls: window.__cls, n: epochWall.items().filter(a => a.frieze).length, seen: document.querySelector('.wall-frieze').getBoundingClientRect().top < innerHeight }));
    ok('with the foot of the page on screen the frieze is filled and nothing moves', r && s.n >= 4 && s.seen && s.cls < 0.005, s); await c.close();
  }

  // ── the other looks: lit, and still clear ──
  for (const skin of ['winter', 'illuminated', 'marble']) {
    const c = await ctxOf({ viewport: { width: 1600, height: 860 } }, { 'epoch-skin': skin }), q = await open(c, '/life/napoleon'); const r = await ready(q);
    const cl = r ? await q.evaluate(clashes) : ['no wall']; const col = r ? await q.evaluate(() => { const a = document.querySelector('.wall-it'); return a ? getComputedStyle(a).color : ''; }) : '';
    // the winter look snows: wait for its canvas over the whole window, lay the wall out again as a reader's scrolling would, and the carvings must still light
    let glow = { lit: true };
    if (r) {
      if (skin === 'winter') { await q.waitForSelector('.snow-canvas', { state: 'attached', timeout: 8000 }).catch(() => {}); await q.evaluate(() => epochWall.relayout()); await q.waitForTimeout(300); }
      const t = await q.evaluate(() => epochWall.items().find(x => !x.frieze && x.y > 140 && x.y + x.h < innerHeight - 20));
      await q.mouse.move(t.x + t.w / 2 - 120, t.y + 160); await q.mouse.move(t.x + t.w / 2, t.y + 20, { steps: 6 }); await q.waitForTimeout(400);
      glow = await q.evaluate(id => { const a = epochWall.items().find(x => x.id === id); return { lit: a.lit, cap: a.cap, snow: !!document.querySelector('.snow-canvas') }; }, t.id);
    }
    ok('in the ' + skin + ' look it shows in the look\u2019s own gold, touches nothing and lights under the pointer' + (skin === 'winter' ? ', snow or no snow' : ''), r && !cl.length && /rgb/.test(col) && glow.lit && (skin !== 'winter' || glow.snow), [cl.slice(0, 3), col, glow]); await c.close();
  }

  // ── something shown after the wall was laid out ──
  // The home page's turning globe is a canvas that is in the page hidden and shown when it has drawn. When the wall
  // came first (the globe's script late), the carvings beside the still globe stayed on the canvas (21 Dec 2026): the
  // wall now sees a hidden attribute taken off, and goes and is laid out again when the thing stands on a carving.
  {
    const c2 = await ctxOf(), q = await c2.newPage(); q.on('pageerror', e => errs.push('/ late globe ' + e));
    await q.route('**/home-globe.js*', r => setTimeout(() => r.continue().catch(() => {}), 3500));
    await q.goto(base + '/', { waitUntil: 'load' }); await ready(q); await q.waitForTimeout(1500);
    const read = () => q.evaluate(() => { const cv = document.getElementById('home-globe'), c = cv.getBoundingClientRect(), sx = scrollX, sy = scrollY, it = epochWall.items();
      return { globe: !cv.hidden, n: it.length, hero: it.filter(a => !a.frieze && a.y < 940).length, on: cv.hidden ? [] : it.filter(a => !a.frieze && a.x < c.right + sx && a.x + a.w > c.left + sx && a.y < c.bottom + sy && a.y + a.h > c.top + sy).map(a => a.id) }; });
    const first = await read(); await q.waitForFunction(() => !document.getElementById('home-globe').hidden, null, { timeout: 12000 }).catch(() => {}); await q.waitForTimeout(2500); await ready(q);
    const then = await read();
    ok('the home page with a late globe: the wall is there first, and gives way where the globe then stands', !first.globe && first.n > 10 && then.globe && !then.on.length && then.n > 10, { first, then });
    await c2.close();
  }

  ok('no script errors', !errs.length, errs.slice(0, 4));
  await b.close(); srv.close && srv.close();
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
