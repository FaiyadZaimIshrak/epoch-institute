// The stylesheets of css/ are written compact (scripts/split-css.js compact(), 21 Dec 2026). This has the browser read
// every file both ways, compact as committed and plain as shared.css has the rules (split-css.js --plain --out=), and
// compares what it understood: the same rules, in the same order, in the same @media blocks, with the same
// declarations. It also fails when css/ is out of date.
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js');
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const R = process.argv[2];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 400) : '')); if (!c) fails++; };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'epoch-css-'));
  const r = spawnSync(process.execPath, [path.join(R, 'scripts/split-css.js'), '--plain', '--out=' + tmp], { encoding: 'utf8' });
  ok('split-css.js --plain writes the reference files', r.status === 0 && fs.readdirSync(tmp).length > 30, (r.stderr || '').slice(0, 200));
  const c = spawnSync(process.execPath, [path.join(R, 'scripts/split-css.js'), '--check'], { encoding: 'utf8' });
  ok('css/ is up to date with shared.css', c.status === 0, (c.stdout || '').slice(0, 200));
  await serve(8841); const b = await edge(), p = await (await b.newContext()).newPage();
  await p.goto('http://localhost:8841/offline.html', { waitUntil: 'domcontentloaded' });
  const files = fs.readdirSync(tmp).filter(f => f.endsWith('.css')); let bad = [], rules = 0, saved = 0, total = 0;
  for (const f of files) {
    const plain = fs.readFileSync(path.join(tmp, f), 'utf8'), small = fs.readFileSync(path.join(R, 'css', f), 'utf8');
    total += plain.length; saved += plain.length - small.length;
    const d = await p.evaluate(([a, z]) => {
      const read = t => { const s = new CSSStyleSheet(); s.replaceSync(t); const out = []; (function walk(list, ctx) { for (const r of list) {
        if (r.cssRules && r.cssRules.length && (r instanceof CSSMediaRule || r instanceof CSSSupportsRule || (window.CSSContainerRule && r instanceof CSSContainerRule))) walk(r.cssRules, ctx + '|' + r.conditionText);
        else out.push(ctx + ' >> ' + r.cssText); } })(s.cssRules, ''); return out; };
      const A = read(a), Z = read(z); let first = -1; for (let i = 0; i < Math.max(A.length, Z.length); i++) if (A[i] !== Z[i]) { first = i; break; }
      return { n: A.length, m: Z.length, first, a: first < 0 ? '' : String(A[first]).slice(0, 220), z: first < 0 ? '' : String(Z[first]).slice(0, 220) };
    }, [plain, small]);
    rules += d.n; if (d.first >= 0 || d.n !== d.m || !d.n) bad.push([f, d]);
  }
  ok('every file of css/ reads the same compact as plain (' + files.length + ' files, ' + rules + ' rules)', !bad.length, bad.slice(0, 3));
  ok('the compact files are smaller', saved > total * 0.05, Math.round(saved / 1024) + ' KB of ' + Math.round(total / 1024));
  ok('no comment is left inside a rule of css/pages.css', !/\/\*/.test(fs.readFileSync(path.join(R, 'css/pages.css'), 'utf8').split('\n').slice(1).join('\n')));
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(fails ? 1 : 0);
})();
