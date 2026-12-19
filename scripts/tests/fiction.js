// History in Fiction and Art (Dec 2026): every work of EMPIRES has its page with the six sections, an emblem, its form,
// its years and the years it tells; its own entry links it; the title carries the years; /fiction/ lists every work by the
// age it tells and narrows to one form; Kids mode lists only the works marked for children and puts a note on the others;
// a profile the work tells shows "In fiction and art"; no film still, poster or cover is used (pictures only on paintings).
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), fs = require('fs'), R = process.argv[2], out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const SD = new Function(read('shared-data.js').replace(/^\s*const /gm, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + '\n;return {EMPIRES, PROFILE_KINDS, profileUrl, toSlug}')();
  const works = SD.EMPIRES.filter(e => e.kind === 'fiction'), K = SD.PROFILE_KINDS.fiction;
  ok('the kind exists with six sections and five facts, and ' + works.length + ' works', K && K.sections.length === 6 && K.facts.length === 5 && works.length >= 60);
  ok('every work has a form, its years in words and the years it tells', works.every(e => e.form && e.span && Array.isArray(e.setIn) && e.setIn[0] <= e.setIn[1]), works.filter(e => !e.form || !e.span || !e.setIn).map(e => e.name));
  const bad = [];
  for (const e of works) { const u = SD.profileUrl(e), f = path.join(R, u);
    if (!fs.existsSync(f)) { bad.push('no page ' + u); continue; } const h = fs.readFileSync(f, 'utf8');
    for (const s of K.sections) if (!h.includes('class="profile-section-block" id="' + s[0] + '"')) bad.push(u + ' lacks ' + s[0]);
    if (!fs.existsSync(path.join(R, 'logos', 'thumbs', e.name + '.png'))) bad.push('no emblem ' + e.name);
    const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || ''; if (!/The Real History/.test(t) || t.length > 70) bad.push(u + ' title ' + t);
    if (!e.kids && !h.includes('data-kids-work="0"')) bad.push(u + ' no Kids mark'); }
  ok('every work has its page, six sections, an emblem, a title with "The Real History" and the Kids mark', !bad.length, bad.slice(0, 6));
  ok('a title carries the years where the name has none', /<title>Braveheart \(1995\): The Real History, Fact and Fiction/.test(read('fiction/braveheart')) && /<title>Julius Caesar \(play, c\. 1599\)/.test(read('fiction/julius-caesar-play')));
  const ent = read('encyclopedia/braveheart');
  ok('the work\'s own entry links its profile', /href="\/fiction\/braveheart"/.test(ent));
  const FL = new Function(read('scripts/fiction-links.js') + ';return FICTION_LINKS')();
  ok('"In fiction and art" on a profile the work tells', FL['Roman Empire'] && FL['Roman Empire'].some(l => l[0] === 'gladiator-2000-film') && /In fiction and art[\s\S]{0,400}\/fiction\/gladiator-2000-film/.test(read('empire/roman-empire')), FL['Roman Empire']);
  const idx = read('fiction/index');
  ok('/fiction/ lists every work, grouped by age, with form buttons', works.every(e => idx.includes('href="' + SD.profileUrl(e) + '"')) && /class="kx-forms"/.test(idx) && /id="ancient"/.test(idx) && /id="twentieth"/.test(idx));
  ok('served, deployed and in the menu', /battle\|fiction(\|[a-z|]+)?\)\$ \/\$1\//.test(read('.htaccess')) && fs.existsSync(path.join(R, 'fiction', '.htaccess')) && /battle fiction ([a-z]+ )*logos/.test(read('scripts/deploy.sh')) && /\/fiction\/', 'Fiction and Art'/.test(read('shared-nav.js')));
  const srv = await serve(8846), b = await edge(), errs = [], base = 'http://localhost:8846';
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const phone = vp.width < 500, ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone }); await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic')}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); const V = vp.width + ': ';
    await p.goto(base + '/fiction/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1000);
    const all = await p.evaluate(() => document.querySelectorAll('main .kx-fic li:not([hidden])').length);
    await p.click('.kx-forms button[data-f="painting"]'); await p.waitForTimeout(200);
    const pt = await p.evaluate(() => ({ shown: [...document.querySelectorAll('main .kx-fic li')].filter(l => !l.hidden).map(l => l.dataset.form), wide: document.documentElement.scrollWidth - innerWidth }));
    ok(V + '/fiction/ narrows to paintings', all >= 60 && pt.shown.length >= 5 && pt.shown.every(f => f === 'painting') && pt.wide <= 0, { all, n: pt.shown.length, wide: pt.wide });
    await p.screenshot({ path: path.join(out, 'fiction-' + vp.width + '-index.png') });
    await p.goto(base + '/fiction/gladiator-2000-film', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
    const g = await p.evaluate(() => ({ h1: (document.querySelector('h1') || {}).textContent, secs: document.querySelectorAll('.profile-section-block').length, ff: !!document.getElementById('facts'), wide: document.documentElement.scrollWidth - innerWidth }));
    ok(V + 'a work\'s page: title, six sections with Fact & Fiction, nothing wider than the screen', /Gladiator/.test(g.h1) && g.secs === 6 && g.ff && g.wide <= 0, g);
    await p.screenshot({ path: path.join(out, 'fiction-' + vp.width + '-work.png') });
    await p.evaluate(() => localStorage.setItem('epoch-kids', '1'));
    await p.goto(base + '/fiction/schindlers-list', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
    const kd = await p.evaluate(() => (document.querySelector('.kd-note') || {}).textContent || '');
    ok(V + 'Kids mode: a work for grown-ups carries its note', /made for grown-ups/.test(kd), kd);
    await p.goto(base + '/fiction/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(800);
    const kl = await p.evaluate(() => [...document.querySelectorAll('main .kx-fic li')].filter(l => l.offsetParent).map(l => l.dataset.kids || '1'));
    ok(V + 'Kids mode: /fiction/ lists only the works marked for children', kl.length >= 1 && kl.every(x => x === '1'), kl.length);
    await ctx.close();
  }
  ok('no script errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
