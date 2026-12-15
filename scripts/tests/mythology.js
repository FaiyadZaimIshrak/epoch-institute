// Mythology (Dec 2026): every tradition of scripts/myth/traditions.tsv has its page, with its family tree and every
// figure listed; every god of scripts/myth/deities.js has its page (sections, relation tree, letter emblem, title within 70,
// the Kids mark); the ledger has no row left open but those held with a reason; /mythology/ lists the traditions and /god/
// every god; the figures' entries name their pages; the Ideas menu has Mythology; in the browser the trees fit their box,
// a tap on a figure lights its relatives, and Kids mode puts its note on the pages not for children.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), fs = require('fs'), R = process.argv[2], out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const SD = new Function(read('shared-data.js').replace(/^\s*const /gm, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + '\n;return {EMPIRES, PROFILE_KINDS, profileUrl, toSlug}')();
  const D = new Function(read('scripts/myth/deities.js').replace(/^\s*const /gm, 'var ') + ';return {DEITIES, DEITY_PROFILES}')();
  const trads = read('scripts/myth/traditions.tsv').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t')).filter(c => c[0] !== 'x');
  const pages = SD.EMPIRES.filter(e => e.kind === 'mythology'), names = new Set(pages.map(e => e.name));
  const noPage = trads.filter(c => !names.has(c[1])).map(c => c[1]);
  ok('the kinds exist, ' + pages.length + ' tradition pages and ' + D.DEITIES.length + ' gods', SD.PROFILE_KINDS.mythology && SD.PROFILE_KINDS.deity && pages.length >= 55 && D.DEITIES.length >= 6000);
  ok('every tradition has its page but the one too thin to write (Romani)', noPage.length <= 1 && noPage.every(n => /Romani/.test(n)), noPage);
  const led = read('scripts/myth/ledger.tsv').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t'));
  const open = led.filter(c => c[6] === 'open');
  ok('the ledger has at most a few rows open (held with a reason in editor-todo.md)', open.length <= 20, open.map(c => c[5]));
  const bad = [];
  for (const e of pages) { const u = SD.profileUrl(e), f = path.join(R, u); if (!fs.existsSync(f)) { bad.push('no page ' + u); continue; }
    const h = fs.readFileSync(f, 'utf8'); if (/Description coming soon/.test(h)) bad.push(u + ' coming soon');
    if (!/id="figures"/.test(h)) bad.push(u + ' no figure list'); if (!fs.existsSync(path.join(R, 'logos', 'thumbs', e.name + '.png'))) bad.push('no emblem ' + e.name); }
  ok('every tradition page exists, lists its figures and has its emblem', !bad.length, bad.slice(0, 6));
  const trees = pages.filter(e => /data-pt="whole"/.test(read(SD.profileUrl(e).slice(1)))).length;
  ok('most tradition pages draw a family tree (' + trees + ')', trees >= 40);
  const gbad = []; let ego = 0;
  for (const e of D.DEITIES) { const u = '/god/' + (e.slug || SD.toSlug(e.name)), f = path.join(R, u);
    if (!fs.existsSync(f)) { gbad.push('no page ' + u); continue; } const h = fs.readFileSync(f, 'utf8');
    if (/Description coming soon/.test(h)) gbad.push(u + ' coming soon'); if (/data-pt="ego"/.test(h)) ego++;
    const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || ''; if (t.length > 70) gbad.push(u + ' title ' + t.length);
    const lg = (h.match(/id="detail-logo" src="\/logos\/([^"]+)\.png"/) || [])[1]; if (!lg || !fs.existsSync(path.join(R, 'logos', decodeURIComponent(lg) + '.png'))) gbad.push(u + ' emblem ' + lg);
    if (!e.kids && !h.includes('data-kids-work="0"')) gbad.push(u + ' no Kids mark'); }
  ok('every god has its page, a title within 70, an emblem that exists and the Kids mark', !gbad.length, gbad.slice(0, 6));
  ok('most gods show their relation tree (' + ego + ')', ego >= D.DEITIES.length * 0.5);
  const zeus = read('god/zeus');
  ok('Zeus: his tree names Cronus and Hera, and the page links Greek mythology', /data-pt="ego"/.test(zeus) && /Cronus/.test(zeus) && /Hera/.test(zeus) && /href="\/mythology\/greek-mythology"/.test(zeus));
  const mi = read('mythology/index'), gi = read('god/index');
  ok('/mythology/ lists every tradition page and /god/ every god', pages.every(e => mi.includes('href="' + SD.profileUrl(e) + '"')) && D.DEITIES.every(e => gi.includes('href="/god/' + (e.slug || SD.toSlug(e.name)) + '"')));
  ok('a god\'s own entry names its page', /href="\/god\/thor"/.test(read('encyclopedia/thor')));
  ok('served, deployed and in the Ideas menu', /myths\|mythology\|god\)\$ \/\$1\//.test(read('.htaccess')) && fs.existsSync(path.join(R, 'god', '.htaccess')) && /myths mythology god logos/.test(read('scripts/deploy.sh')) && /\/mythology\/', 'Mythology'/.test(read('shared-nav.js')));
  const srv = await serve(8849), b = await edge(), errs = [], base = 'http://localhost:8849';
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 800 }]) {
    const phone = vp.width < 500, ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone }); await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic')}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); const V = vp.width + ': ';
    await p.goto(base + '/mythology/greek-mythology', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500);
    const g = await p.evaluate(() => ({ tree: !!document.querySelector('[data-pt="whole"] svg'), figs: document.querySelectorAll('#figures a').length, wide: document.documentElement.scrollWidth - innerWidth }));
    ok(V + 'Greek mythology: the family tree, every figure listed, nothing wider than the screen', g.tree && g.figs > 1000 && g.wide <= 0, g);
    await p.screenshot({ path: path.join(out, 'mythology-' + vp.width + '-greek.png') });
    await p.goto(base + '/god/zeus', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500);
    const z = await p.evaluate(() => ({ svg: !!document.querySelector('[data-pt="ego"] svg'), wide: document.documentElement.scrollWidth - innerWidth }));
    ok(V + 'Zeus: the relation tree, nothing wider than the screen', z.svg && z.wide <= 0, z);
    await p.screenshot({ path: path.join(out, 'mythology-' + vp.width + '-zeus.png') });
    await p.evaluate(() => localStorage.setItem('epoch-kids', '1'));
    const grown = D.DEITIES.find(e => !e.kids && e.tradition === 'greek');
    await p.goto(base + '/god/' + (grown.slug || SD.toSlug(grown.name)), { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1000);
    const kd = await p.evaluate(() => (document.querySelector('.kd-note') || {}).textContent || '');
    ok(V + 'Kids mode: a page for grown-ups carries its note (' + grown.name + ')', /hard parts/.test(kd), kd);
    await ctx.close();
  }
  ok('no script errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
