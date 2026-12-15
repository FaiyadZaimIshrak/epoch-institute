// Previews god and tradition pages before they join the site (13 Dec 2026): renders them with generator.html's own
// buildPage in headless Edge from a wave's out folder and tradition sources, writes them to <out dir>/god and
// <out dir>/mythology, and takes screenshots at 1280 and 390 px. Nothing in the repository changes.
//   node scripts/myth/preview.js <out dir> --gods=<wave out dir>[,<another>] [--trad=<scripts/kinds/src/x.json>,…] [--shots=zeus,greek-mythology]
const fs = require('fs'), path = require('path'), http = require('http'), cp = require('child_process');
const { edge, ROOT } = require('../tools/lib.js');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), opt = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const OUT = path.resolve(args[0]); fs.mkdirSync(path.join(OUT, 'god'), { recursive: true }); fs.mkdirSync(path.join(OUT, 'mythology'), { recursive: true });
// the gods: a staged src folder of every wave out given, then merge-deities.js --src --out
const stage = path.join(OUT, 'src'); fs.rmSync(stage, { recursive: true, force: true }); fs.mkdirSync(stage);
for (const d of (opt('gods') || '').split(',').filter(Boolean)) for (const f of fs.readdirSync(d)) if (f.endsWith('.json')) fs.copyFileSync(path.join(d, f), path.join(stage, f));
const dj = path.join(OUT, 'deities.js');
cp.execFileSync(process.execPath, [path.join(__dirname, 'merge-deities.js'), '--src=' + stage, '--out=' + dj], { stdio: 'inherit' });
const trads = (opt('trad') || '').split(',').filter(Boolean).map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.json': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((req, rsp) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  let f = p === '/scripts/myth/deities.js' ? dj : /^\/(god|mythology)\//.test(p) ? path.join(OUT, p) : path.join(ROOT, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index');
  if (!fs.existsSync(f)) { rsp.writeHead(404); return rsp.end(); }
  rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'text/html; charset=utf-8' }); fs.createReadStream(f).pipe(rsp);
});
(async () => {
  await new Promise(r => srv.listen(8791, 'localhost', r));
  const b = await edge(); const ctx = b.contexts()[0] || await b.newContext(); const pg = await ctx.newPage();
  pg.on('pageerror', e => console.log('PAGE ERROR ' + e.message)); pg.on('console', m => { if (m.type() === 'error') console.log('CONSOLE ' + m.text()); });
  await pg.goto('http://localhost:8791/generator.html', { waitUntil: 'load' });
  const pages = await pg.evaluate(trads => {
    for (const t of trads) {
      const row = { name: t.name, region: t.region, kind: 'mythology', start: t.start, end: t.end }; if (t.circa) row.circa = true; if (t.span) row.span = t.span; row.kids = t.kids ? 1 : 0;
      EMPIRES.push(row); EMPIRE_INFO[t.name] = t.info; EMPIRE_PROFILES[t.name] = Object.assign({}, t.sections, { summary: t.summary, references: t.references || [] });
      GLANCE[t.name] = { t: t.t, dyk: t.dyk, ev: t.ev }; EMPIRE_FACTS[t.name] = t.facts;
    }
    PT.reset();
    return EMPIRES.filter(e => e.kind === 'deity' || e.kind === 'mythology').map(e => [profileUrl(e), buildPage(e)]);
  }, trads);
  for (const [u, h] of pages) fs.writeFileSync(path.join(OUT, u), h);
  console.log(pages.length + ' pages written to ' + OUT);
  const shots = (opt('shots') || '').split(',').filter(Boolean);
  for (const s of shots) {
    const u = pages.map(p => p[0]).find(x => x.endsWith('/' + s)); if (!u) { console.log('no page ' + s); continue; }
    for (const [w, h] of [[1280, 900], [390, 844]]) {
      await pg.setViewportSize({ width: w, height: h }); await pg.goto('http://localhost:8791' + u, { waitUntil: 'load' }); await pg.waitForTimeout(600);
      await pg.evaluate(() => { try { localStorage.setItem('epoch-consent', 'no'); } catch (e) {} document.querySelectorAll('.consent-bar').forEach(x => x.remove()); });
      await pg.screenshot({ path: path.join(OUT, s + '-' + w + '.png'), fullPage: true });
      const tb = await pg.$$('.pt-box'); for (let i = 0; i < tb.length; i++) await tb[i].screenshot({ path: path.join(OUT, s + '-tree' + i + '-' + w + '.png') });
    }
    console.log('shots of ' + u);
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
