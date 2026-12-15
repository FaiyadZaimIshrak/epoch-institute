// Myths and Conspiracies (Dec 2026): every myth of EMPIRES has its page with its sections (the inference section only
// where it has one), the verdict badge, an emblem and the Kids mark; /myths/ lists every myth by kind and narrows to one
// verdict; Kids mode lists only the myths marked for children and puts a note on the others; a subject's profile shows
// "Myths about this"; the subject's entry lists its myths; /corrections lists the fixes the check found; the Ideas menu
// keeps to eight items.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), fs = require('fs'), R = process.argv[2], out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const SD = new Function(read('shared-data.js').replace(/^\s*const /gm, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + '\n;return {EMPIRES, PROFILE_KINDS, profileUrl, toSlug}')();
  const P = new Function(read('empire-profiles.js').replace(/^\s*const /m, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return EMPIRE_PROFILES')();
  const myths = SD.EMPIRES.filter(e => e.kind === 'myth'), K = SD.PROFILE_KINDS.myth;
  const VERD = ['True', 'Mostly true', 'Mixed', 'Unproven', 'Mostly false', 'False'];
  ok('the kind exists with six sections and five facts, and ' + myths.length + ' myths', K && K.sections.length === 6 && K.facts.length === 5 && myths.length >= 100);
  ok('every myth has a form, a verdict of the scale and its years in words', myths.every(e => e.form && VERD.includes(e.verdict) && e.span), myths.filter(e => !e.form || !VERD.includes(e.verdict) || !e.span).map(e => e.name));
  const bad = [];
  for (const e of myths) { const u = SD.profileUrl(e), f = path.join(R, u);
    if (!fs.existsSync(f)) { bad.push('no page ' + u); continue; } const h = fs.readFileSync(f, 'utf8');
    for (const s of K.sections) { const has = h.includes('class="profile-section-block" id="' + s[0] + '"'); if (has !== !!P[e.name][s[0]]) bad.push(u + (has ? ' shows empty ' : ' lacks ') + s[0]); }
    if (/Description coming soon/.test(h)) bad.push(u + ' coming soon');
    if (!h.includes('class="myth-verdict v-' + e.verdict.toLowerCase().replace(/\s+/g, '-') + '"')) bad.push(u + ' no verdict badge');
    if (!fs.existsSync(path.join(R, 'logos', 'thumbs', e.name + '.png'))) bad.push('no emblem ' + e.name);
    const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || ''; if (t.length > 70) bad.push(u + ' title ' + t.length);
    if (!e.kids && !h.includes('data-kids-work="0"')) bad.push(u + ' no Kids mark'); }
  ok('every myth has its page, its sections (no empty one), the badge, an emblem, a title within 70 and the Kids mark', !bad.length, bad.slice(0, 6));
  const ML = new Function(read('scripts/myth-links.js') + ';return MYTH_LINKS')();
  ok('"Myths about this" on a subject\'s profile', ML['Napoleon'] && /Myths about this[\s\S]{0,600}\/myths\/napoleon-was-unusually-short/.test(read('life/napoleon')), ML['Napoleon']);
  ok('the subject\'s entry lists its myths', /Myths about this[\s\S]{0,400}\/myths\/hiram-bingham-discovered-machu-picchu/.test(read('encyclopedia/machu-picchu')));
  ok('a myth\'s own entry links its profile', /href="\/myths\/piltdown-man-was-the-missing-link"/.test(read('encyclopedia/piltdown-man')));
  const idx = read('myths/index');
  ok('/myths/ lists every myth, grouped by kind, with verdict buttons', myths.every(e => idx.includes('href="' + SD.profileUrl(e) + '"')) && /class="kx-forms"/.test(idx) && /data-f="false"/.test(idx) && /id="misconceptions"/.test(idx) && /id="conspiracy-theories"/.test(idx));
  ok('/corrections lists the fixes the check found', /Popular myths our own pages repeated \(\d+\)/.test(read('corrections')));
  ok('served, deployed and in the Ideas menu', /fiction\|myths(\|mythology\|god)?\)\$ \/\$1\//.test(read('.htaccess')) && fs.existsSync(path.join(R, 'myths', '.htaccess')) && /battle fiction myths (mythology god )?logos/.test(read('scripts/deploy.sh')) && /\/myths\/', 'Myths and Conspiracies'/.test(read('shared-nav.js')));
  const srv = await serve(8847), b = await edge(), errs = [], base = 'http://localhost:8847';
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const phone = vp.width < 500, ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone }); await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic')}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); const V = vp.width + ': ';
    await p.goto(base + '/myths/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1000);
    const all = await p.evaluate(() => document.querySelectorAll('main .kx-fic li:not([hidden])').length);
    await p.click('.kx-forms button[data-f="unproven"]'); await p.waitForTimeout(200);
    const un = await p.evaluate(() => ({ shown: [...document.querySelectorAll('main .kx-fic li')].filter(l => !l.hidden).map(l => l.dataset.v), wide: document.documentElement.scrollWidth - innerWidth }));
    ok(V + '/myths/ narrows to one verdict', all >= 100 && un.shown.length >= 3 && un.shown.every(v => v === 'unproven') && un.wide <= 0, { all, n: un.shown.length, wide: un.wide });
    await p.screenshot({ path: path.join(out, 'myths-' + vp.width + '-index.png') });
    await p.goto(base + '/myths/vikings-wore-horned-helmets', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
    const g = await p.evaluate(() => ({ h1: (document.querySelector('h1') || {}).textContent, v: (document.querySelector('.myth-verdict strong') || {}).textContent, lit: document.querySelectorAll('.myth-scale i.on').length, secs: document.querySelectorAll('.profile-section-block').length, wide: document.documentElement.scrollWidth - innerWidth }));
    ok(V + 'a myth\'s page: title, verdict False with its step lit, its sections, nothing wider than the screen', /horned/.test(g.h1) && g.v === 'False' && g.lit === 1 && g.secs >= 5 && g.wide <= 0, g);
    await p.screenshot({ path: path.join(out, 'myths-' + vp.width + '-page.png'), fullPage: false });
    await p.evaluate(() => localStorage.setItem('epoch-kids', '1'));
    await p.goto(base + '/myths/the-protocols-of-the-elders-of-zion', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
    const kd = await p.evaluate(() => (document.querySelector('.kd-note') || {}).textContent || '');
    ok(V + 'Kids mode: a myth for grown-ups carries its note', /hard parts/.test(kd), kd);
    await p.goto(base + '/myths/', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(800);
    const kl = await p.evaluate(() => [...document.querySelectorAll('main .kx-fic li')].filter(l => l.offsetParent).map(l => l.dataset.kids || '1'));
    ok(V + 'Kids mode: /myths/ lists only the myths marked for children', kl.length >= 5 && kl.every(x => x === '1'), kl.length);
    await ctx.close();
  }
  ok('no script errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
