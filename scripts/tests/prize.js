// /language-research-prize, the Language Research Prize 2027 (scripts/tools/make-prize.js, prize.js): the approved text word for word and
// in its order; the stage by the day (UTC; ?prizeday= previews one), the form that is open and no other; the live count,
// the guardian's fields, the checks before sending, the thank-you and the failure; the About menu and the footer; a phone;
// nothing moves while the page loads. With EPOCH_PHP set, the forms are sent to the real handler under local PHP (with
// EPOCH_MAIL_TEST); without it the handler's answers are stood in for. The home page's notice is in front-door.js, the
// handler itself in prize-mail.js.
const R = process.argv[2], out = process.argv[3] || require('os').tmpdir();
const { serve, edge } = require(R + '/scripts/tools/lib.js'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 320) : '')); if (!c) fails++; };
const PORT = 8846, PHPPORT = 8847, base = 'http://localhost:' + PORT, PHP = process.env.EPOCH_PHP || '';
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(600, 7)]);
const DOCX = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(900, 3)]);
const norm = s => s.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/[\u2018\u2019']/g, "'").replace(/[\u201c\u201d"]/g, '"').replace(/\s+/g, ' ').trim();

(async () => {
  const srv = await serve(PORT), b = await edge(), errs = [], posts = [];
  let php = null, mailDir = '';
  if (PHP) { mailDir = fs.mkdtempSync(path.join(os.tmpdir(), 'prize-page-')); php = spawn(PHP, ['-S', 'localhost:' + PHPPORT, '-t', R], { env: Object.assign({}, process.env, { EPOCH_MAIL_TEST: mailDir }), stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1300)); }
  let answer = null;   // a stand-in answer for the next post: { status, body } or 'abort'
  const open = async (url, o) => {
    o = o || {};
    const ctx = await b.newContext({ viewport: o.vp || { width: 1366, height: 860 }, isMobile: !!o.phone, hasTouch: !!o.phone, colorScheme: o.dark ? 'dark' : 'light' });
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic');localStorage.setItem('epoch-welcome','{\"c\":\"skip\"}');localStorage.setItem('epoch-wall','off');" + (o.init || '') + "}catch(e){}" +
      "window.__cls=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch(e){}");
    await ctx.route('**/send.php', async r => {
      const req = r.request(); posts.push((req.postDataBuffer() || Buffer.alloc(0)).toString('latin1'));
      if (answer === 'abort') { answer = null; return r.abort(); }
      if (answer) { const a = answer; answer = null; return r.fulfill({ status: a.status, contentType: 'application/json', body: JSON.stringify(a.body) }); }
      if (php) { const res = await r.fetch({ url: 'http://localhost:' + PHPPORT + '/send.php' }); return r.fulfill({ response: res }); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"ref":"LRP27-TEST42"}' });
    });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(url + ' ' + e)); await p.goto(base + url, { waitUntil: 'load' }); await p.waitForTimeout(o.wait || 900); return p;
  };
  const shown = (p, sel) => p.evaluate(s => { const n = document.querySelector(s); if (!n) return null; const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden'; }, sel);

  // ── the page as written ──
  let p = await open('/language-research-prize?prizeday=2027-01-10');
  const page = await p.evaluate(() => {
    const q = s => document.querySelector(s), secs = [].map.call(document.querySelectorAll('main section'), s => ({ id: s.id, h: (s.querySelector('h2') || {}).textContent || '', text: s.innerText }));
    const img = q('.pz-poster img'), meta = n => (q('meta[property="' + n + '"],meta[name="' + n + '"]') || {}).content || '';
    return { h1: [].map.call(document.querySelectorAll('h1'), h => h.textContent), lede: (q('.ref-lede') || {}).textContent || '', secs, alt: img ? img.alt : '', src: img ? img.getAttribute('src') : '', nat: img ? img.naturalWidth : 0, above: !!img && img.getBoundingClientRect().bottom <= q('h1').getBoundingClientRect().top && img.getBoundingClientRect().width > 600,
      first: q('main').firstElementChild.nextElementSibling ? [].map.call(q('main').children, c => c.className.split(' ')[0] || c.tagName).slice(0, 4) : [], og: meta('og:image'), tw: meta('twitter:image'), ogAlt: meta('og:image:alt'), title: document.title, desc: meta('description'),
      canon: (q('link[rel="canonical"]') || {}).href, robots: meta('robots'), ld: [].map.call(document.querySelectorAll('script[type="application/ld+json"]'), s => { try { return JSON.parse(s.textContent)['@graph'].map(g => g['@type']); } catch (e) { return ['BAD']; } }),
      text: q('main').textContent, nav: document.body.getAttribute('data-nav'), wide: document.documentElement.scrollWidth - innerWidth, cls: window.__cls };
  });
  const srcText = fs.readFileSync(path.join(R, 'scripts', 'prize', 'prize-2027.html'), 'utf8').replace(/^<!--[\s\S]*?-->\s*/, '');
  const src = srcText.split(/^== /m).slice(1).map(blk => { const nl = blk.indexOf('\n'), [id, h] = blk.slice(0, nl).split('|').map(s => s.trim()); return { id, h: h || '', body: blk.slice(nl + 1).trim() }; });
  ok('one title, the approved opening line, and the sections in the brief\u2019s order', page.h1.join('|') === 'Language Research Prize 2027' && norm(page.lede) === norm(src[0].body) &&
    page.secs.map(s => s.id).join() === 'what,history,submissions,prizes,categories,tracks,schedule,register,paper,judging,partners,write', page.secs.map(s => s.id).join());
  const ids = { about: 'what', 1952: 'history' }, missing = [];
  for (const s of src.slice(1)) {
    const sec = page.secs.find(x => x.id === (ids[s.id] || s.id)), have = sec ? norm(sec.text) : '';
    if (!sec || sec.h !== s.h) { missing.push(s.id + ': heading'); continue; }
    if (s.id === 'schedule') { for (const l of s.body.split('\n')) { const i = l.indexOf(': '); if (!new RegExp(norm(l.slice(0, i)) + ' ?:? ?' + norm(l.slice(i + 2)).replace(/[()]/g, '\\$&')).test(have)) missing.push('schedule: ' + l); } continue; }
    for (const piece of s.body.split(/<\/p>|<\/li>/)) { const t = norm(piece); if (t && !have.includes(t)) missing.push(s.id + ': ' + t.slice(0, 60)); }
  }
  ok('every sentence of the approved text is on the page, word for word, under its own heading', !missing.length, missing.slice(0, 4));
  ok('the facts: free, English, both word limits, eight tracks, the rubric, both addresses', /Entry is free/.test(page.text) && /3000 to 6000 words/.test(page.text) && /1500 to 3000 words/.test(page.text) && (page.secs.find(s => s.id === 'tracks').text.match(/:/g) || []).length >= 8 &&
    /originality: 25%/.test(page.text) && /sources: 25%/.test(page.text) && /reasoning: 20%/.test(page.text) && /structure: 15%/.test(page.text) && /Significance: 15%/.test(page.text) && /research@the-epoch-institute\.org/.test(page.text) && /outreach@the-epoch-institute\.org/.test(page.text));
  const whole = fs.readFileSync(path.join(R, 'language-research-prize'), 'utf8') + fs.readFileSync(path.join(R, 'prize.js'), 'utf8');
  ok('the paper deadline is 10 February wherever it is shown, and no extension is spoken of', /10 February 2027/.test(page.text) && !/exten(d|sion)/i.test(whole.replace(/ext\(|extension of the file/g, '')) && !/1[1-9] February 2027[^.]*\bdue\b/.test(page.text), null);
  ok('the poster heads the page with real alt text, and is the share picture', page.above && /lrp-2027/.test(page.src) && page.nat >= 300 && page.alt.length > 60 && /Shaheed Minar/.test(page.alt) && /\/images\/og\/page-prize\.jpg$/.test(page.og) && page.og === page.tw && page.ogAlt.length > 60 &&
    fs.existsSync(path.join(R, 'images', 'og', 'page-prize.jpg')) && fs.existsSync(path.join(R, 'images', 'prize', 'lrp-2027.jpg')), [page.above, page.nat, page.src, page.og, page.alt]);
  ok('head: title, description, canonical, indexable, breadcrumb and event data', /^Language Research Prize 2027/.test(page.title) && page.desc.length >= 70 && page.desc.length <= 160 && page.canon === 'https://the-epoch-institute.org/language-research-prize' && /index, follow/.test(page.robots) && page.ld.join().includes('BreadcrumbList') && page.ld.join().includes('Event') && page.nav === 'prize', [page.title, page.desc.length, page.canon, page.ld]);
  ok('nothing moved while it loaded, and it is no wider than the window', page.cls < 0.01 && page.wide <= 0, [page.cls, page.wide]);
  await p.screenshot({ path: path.join(out, 'prize-register-1366.png'), fullPage: true });

  // ── the About menu and the footer ──
  const nav = await p.evaluate(() => { const a = [].map.call(document.querySelectorAll('#site-nav a[href="/language-research-prize"]'), x => x.textContent.trim()), f = document.querySelector('footer');
    return { menu: a, menuNews: [].some.call(document.querySelectorAll('#site-nav .nav-mega a'), x => /Newsletter/.test(x.textContent)), foot: !!f.querySelector('.footer-links a[href="/language-research-prize"]'), footNews: !!f.querySelector('form[data-nl], .footer-newsletter form, form.footer-nl, input[type=email]'),
      active: !!document.querySelector('#site-nav [aria-current], #site-nav .active') }; });
  ok('the About menu has the prize where Newsletter stood; the footer links the prize and keeps its newsletter form', nav.menu.some(t => /^Language Research Prize/.test(t)) && !nav.menuNews && nav.foot && nav.footNews, nav);
  await p.context().close();

  // ── the stage by the day ──
  const want = [['2027-01-04', 'pre', 0, 0], ['2027-01-05', 'register', 1, 0], ['2027-01-20', 'register', 1, 0], ['2027-01-21', 'paper', 0, 1], ['2027-02-10', 'paper', 0, 1], ['2027-02-11', 'judging', 0, 0],
    ['2027-02-16', 'interviews', 0, 0], ['2027-02-17', 'interviews', 0, 0], ['2027-02-18', 'finalists', 0, 0], ['2027-02-20', 'finalists', 0, 0], ['2027-02-21', 'results', 0, 0], ['2027-02-22', 'over', 0, 0]], got = [];
  p = await open('/language-research-prize?prizeday=2027-01-04');
  for (const [d, stage, reg, pap] of want) {
    await p.goto(base + '/language-research-prize?prizeday=' + d, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(250);
    const s = await p.evaluate(() => { const vis = n => !!n && n.getBoundingClientRect().height > 0, m = document.getElementById('main');
      return { stage: m.getAttribute('data-stage'), lines: [].filter.call(document.querySelectorAll('[class*="pz-st-"]'), vis).map(n => n.textContent.trim()), reg: vis(document.getElementById('pz-reg')), pap: vis(document.getElementById('pz-pap')),
        notes: [].filter.call(document.querySelectorAll('.pz-closed'), vis).map(n => n.textContent.trim()), marked: [].filter.call(document.querySelectorAll('.pz-dates li'), li => getComputedStyle(li).borderLeftColor !== getComputedStyle(document.querySelector('.pz-dates li:nth-child(5)')).borderLeftColor || false).length }; });
    const good = s.stage === stage && s.lines.length === 1 && s.reg === !!reg && s.pap === !!pap && s.notes.length === (reg || pap ? 1 : 2);
    got.push(d + ' ' + s.stage + (good ? '' : ' WRONG ' + JSON.stringify(s)));
    if (stage === 'pre') ok('before 5 January: no form, and each place says when its form opens', good && /opens on 5 January 2027/.test(s.lines[0]) && /opens on 5 January 2027/.test(s.notes[0]) && /opens on 21 January 2027/.test(s.notes[1]), s);
    if (d === '2027-02-11') ok('from 11 February: both forms closed, the paper\u2019s place says papers were due on 10 February', good && s.notes.some(n => /Registration closed on 20 January 2027/.test(n)) && s.notes.some(n => /due on 10 February 2027/.test(n)), s);
  }
  ok('each day shows its own stage and only the form that is open', got.every(g => !/WRONG/.test(g)), got.filter(g => /WRONG/.test(g)).slice(0, 2).concat(got.length));
  await p.context().close();
  p = await open('/language-research-prize'); const today = await p.evaluate(() => ({ day: document.getElementById('main').getAttribute('data-day'), utc: new Date().toISOString().slice(0, 10) }));
  ok('without a preview the day is today\u2019s, in UTC', today.day === today.utc, today); await p.context().close();

  // ── registration ──
  p = await open('/language-research-prize?prizeday=2027-01-10#register');
  const start = await p.evaluate(() => ({ count: document.getElementById('pzr-count').textContent, guardian: document.getElementById('pzr-guardian').getBoundingClientRect().height, tracks: document.querySelectorAll('#pzr-track option').length - 1,
    fields: [].map.call(document.querySelectorAll('#pz-reg [name]'), n => n.name).filter((n, i, a) => a.indexOf(n) === i).sort().join(), action: document.getElementById('pz-reg').getAttribute('action'), enc: document.getElementById('pz-reg').enctype,
    keep: document.querySelector('.pz-keep').textContent, btnBg: getComputedStyle(document.getElementById('pzr-go')).backgroundImage, hint: document.querySelector('#pz-reg').textContent }));
  ok('the form asks for the listed fields and no others', start.fields === ['kind', '_gotcha', 'name', 'email', 'country', 'school', 'category', 'track', 'title', 'abstract', 'id', 'guardian_name', 'guardian_email', 'guardian_consent', 'declaration'].sort().join() && start.tracks === 8 && start.action === '/send.php' && start.enc === 'multipart/form-data', start.fields);
  ok('it says what is kept and for how long, and its button is flat', /28 February 2027/.test(start.keep) && /31 May 2027/.test(start.keep) && /30 days/.test(start.keep) && /research@the-epoch-institute\.org/.test(start.keep) && start.btnBg === 'none', [start.keep.slice(0, 80), start.btnBg]);
  await p.fill('#pzr-abstract', 'one two  three\nfour'); const c4 = await p.textContent('#pzr-count');
  await p.fill('#pzr-abstract', Array.from({ length: 301 }, (_, i) => 'w' + i).join(' ')); const c301 = await p.evaluate(() => ({ t: document.getElementById('pzr-count').textContent, over: document.getElementById('pzr-count').classList.contains('is-over') }));
  ok('the abstract\u2019s words are counted as they are typed, and 301 is marked', start.count === '0 of 300 words' && c4 === '4 of 300 words' && c301.t === '301 of 300 words' && c301.over, [start.count, c4, c301]);
  await p.check('#pz-reg input[name="category"][value="young"]'); const gy = await shown(p, '#pzr-guardian');
  await p.check('#pz-reg input[name="category"][value="open"]'); const go = await shown(p, '#pzr-guardian');
  ok('the guardian\u2019s fields show for Young Scholars only', start.guardian === 0 && gy === true && go === false, [start.guardian, gy, go]);
  const n0 = posts.length; await p.click('#pzr-go'); await p.waitForTimeout(300);
  const e1 = await p.evaluate(() => ({ errs: [].filter.call(document.querySelectorAll('#pz-reg .form-error, #pz-reg [id$="-err"]'), n => !n.hidden && n.textContent.trim()).map(n => n.textContent.trim()), focus: document.activeElement.id }));
  ok('an unfinished form is not sent: each fault is named and the first field takes the focus', posts.length === n0 && e1.errs.some(t => /full name/.test(t)) && e1.errs.some(t => /301 words/.test(t)) && e1.errs.some(t => /proof of age/.test(t)) && e1.errs.some(t => /declaration/.test(t)) && e1.focus === 'pzr-name', e1);
  const fillReg = async (email, cat) => {
    await p.fill('#pzr-name', 'Test Entrant'); await p.fill('#pzr-email', email); await p.fill('#pzr-country', 'Bangladesh'); await p.check('#pz-reg input[name="category"][value="' + cat + '"]');
    await p.selectOption('#pzr-track', 'bangla'); await p.fill('#pzr-title', 'Kinship terms in Sylheti'); await p.fill('#pzr-abstract', 'A short summary of the paper, for the test.');
    await p.setInputFiles('#pzr-id', { name: 'student-card.png', mimeType: 'image/png', buffer: PNG }); await p.check('#pzr-declare');
  };
  await fillReg('test.entrant@example.org', 'young'); await p.click('#pzr-go'); await p.waitForTimeout(300);
  const e2 = await p.evaluate(() => [].filter.call(document.querySelectorAll('#pz-reg [id$="-err"]'), n => !n.hidden && n.textContent.trim()).map(n => n.textContent.trim()));
  await p.fill('#pzr-gname', 'A Parent'); await p.fill('#pzr-gemail', 'TEST.entrant@example.org'); await p.check('#pzr-consent'); await p.click('#pzr-go'); await p.waitForTimeout(300);
  const e3 = await p.evaluate(() => [].filter.call(document.querySelectorAll('#pz-reg [id$="-err"]'), n => !n.hidden && n.textContent.trim()).map(n => n.textContent.trim()));
  ok('a Young Scholar cannot send without a guardian\u2019s name, own email and consent', posts.length === n0 && e2.some(t => /name of a parent or guardian/.test(t)) && e2.some(t => /consent/.test(t)) && e3.some(t => /their own, not yours/.test(t)), [e2, e3]);

  // the handler says no: the reason and the address are shown, and the form can be sent again
  answer = { status: 409, body: { ok: false, error: 'This email address is already registered, and each person may enter once. To change your entry, write to research@the-epoch-institute.org.' } };
  await p.fill('#pzr-gemail', 'a.parent@example.org'); await p.click('#pzr-go'); await p.waitForTimeout(700);
  const f1 = await p.evaluate(() => ({ err: document.getElementById('pzr-err').textContent, hidden: document.getElementById('pzr-err').hidden, btn: document.getElementById('pzr-go').disabled, label: document.getElementById('pzr-go').textContent, form: !document.getElementById('pz-reg').hidden }));
  ok('a refusal shows the handler\u2019s reason with research@, and the form stays', posts.length === n0 + 1 && /already registered/.test(f1.err) && /research@the-epoch-institute\.org/.test(f1.err) && !f1.hidden && !f1.btn && f1.label === 'Register' && f1.form, f1);
  answer = 'abort'; await p.click('#pzr-go'); await p.waitForTimeout(700); const f2 = await p.textContent('#pzr-err');
  ok('a failed connection says so, with research@', /could not be sent/.test(f2) && /research@the-epoch-institute\.org/.test(f2), f2);
  answer = { status: 500, body: { ok: false, error: 'Your entry could not be sent.' } }; await p.click('#pzr-go'); await p.waitForTimeout(700); const f3 = await p.textContent('#pzr-err');
  ok('a reason without the address gets it added', /could not be sent\. If the problem stays, write to research@the-epoch-institute\.org/.test(f3), f3);

  // sent
  await p.click('#pzr-go'); await p.waitForTimeout(php ? 1800 : 700);
  const sent = posts[posts.length - 1], d1 = await p.evaluate(() => { const b = document.getElementById('pzr-done'); return { shown: !b.hidden && b.getBoundingClientRect().height > 0, title: b.querySelector('.ct-done-title').textContent, text: b.querySelector('.ct-done-text').textContent, form: document.getElementById('pz-reg').hidden }; });
  const fld = n => new RegExp('name="' + n + '"\\r\\n\\r\\n([^\\r]*)').exec(sent);
  ok('the form posts its fields and the file to /send.php', fld('kind')[1] === 'prize-register' && fld('category')[1] === 'young' && fld('track')[1] === 'bangla' && fld('guardian_name')[1] === 'A Parent' && fld('guardian_consent')[1] === 'yes' && fld('declaration')[1] === 'yes' && /name="id"; filename="student-card\.png"/.test(sent) && fld('_prizeday')[1] === '2027-01-10', sent.replace(/[^\x20-\x7e]/g, ' ').slice(0, 200));
  ok('the thank-you gives the reference, the address and what happens next', d1.shown && d1.form && d1.title === 'You are registered' && /LRP27-[A-Z0-9]{6}/.test(d1.text) && /test\.entrant@example\.org/.test(d1.text) && /21 January 2027/.test(d1.text) && /10 February 2027/.test(d1.text), d1);
  await p.screenshot({ path: path.join(out, 'prize-registered.png') });
  const ref = (/LRP27-[A-Z0-9]{6}/.exec(d1.text) || [''])[0];
  if (php) {
    const eml = fs.readdirSync(mailDir).filter(f => /\.eml$/.test(f)).map(f => fs.readFileSync(path.join(mailDir, f), 'latin1'));
    ok('under PHP: the handler took the form: a mail to research@ with the proof of age, a confirmation to the entrant, none to the guardian', eml.length === 2 && eml.some(t => /^To: research@/.test(t) && t.includes(ref + '-proof-of-age.png')) && eml.some(t => /^To: test\.entrant@example\.org/.test(t)) && !eml.some(t => /^To: a\.parent/.test(t)), eml.map(t => t.slice(0, 60)));
  }
  await p.context().close();

  // an Open entry sends no guardian fields, even if they were typed before the category was changed
  p = await open('/language-research-prize?prizeday=2027-01-12#register');
  await p.check('#pz-reg input[name="category"][value="young"]'); await p.fill('#pzr-gname', 'Typed Then Left'); await p.fill('#pzr-gemail', 'left@example.org');
  await fillReg('open.entrant@example.org', 'open'); await p.click('#pzr-go'); await p.waitForTimeout(php ? 1800 : 700);
  const sentOpen = posts[posts.length - 1], dOpen = await p.evaluate(() => !document.getElementById('pzr-done').hidden);
  ok('an Open entry sends no guardian fields', dOpen && !/guardian_name|Typed Then Left|left@example/.test(sentOpen), sentOpen.replace(/[^\x20-\x7e]/g, ' ').slice(0, 120));
  await p.context().close();

  // ── the paper ──
  p = await open('/language-research-prize?prizeday=2027-01-25#paper');
  const pf = await p.evaluate(() => ({ fields: [].map.call(document.querySelectorAll('#pz-pap [name]'), n => n.name).filter((n, i, a) => a.indexOf(n) === i).sort().join(), blind: (document.querySelector('.pz-blind') || {}).textContent || '', accept: document.getElementById('pzp-file').accept, sec: document.getElementById('paper').textContent, reg: document.getElementById('pz-reg').getBoundingClientRect().height }));
  ok('the paper form asks for the listed fields, says the file must not hold the name, and takes .docx or .pdf', pf.fields === ['kind', '_gotcha', 'email', 'title', 'category', 'track', 'file', 'declaration'].sort().join() && /must not contain your name/.test(pf.blind) && /\.docx/.test(pf.accept) && /\.pdf/.test(pf.accept) && !/\.doc(,|$)/.test(pf.accept) && /3000 to 6000 words/.test(pf.sec) && /1500 to 3000 words/.test(pf.sec) && pf.reg === 0, pf.fields + ' ' + pf.accept);
  const m0 = posts.length; await p.click('#pzp-go'); await p.waitForTimeout(300);
  await p.fill('#pzp-email', 'test.entrant@example.org'); await p.fill('#pzp-title', 'Kinship terms in Sylheti'); await p.check('#pz-pap input[name="category"][value="young"]'); await p.selectOption('#pzp-track', 'bangla'); await p.check('#pzp-declare');
  await p.setInputFiles('#pzp-file', { name: 'paper.txt', mimeType: 'text/plain', buffer: Buffer.from('a paper') }); await p.click('#pzp-go'); await p.waitForTimeout(300);
  const pe = await p.evaluate(() => [].filter.call(document.querySelectorAll('#pz-pap [id$="-err"]'), n => !n.hidden && n.textContent.trim()).map(n => n.textContent.trim()));
  ok('an empty paper form, or a file of another kind, is not sent', posts.length === m0 && pe.some(t => /Word \(\.docx\) or PDF/.test(t)), pe);
  await p.setInputFiles('#pzp-file', { name: 'Test Entrant paper.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: DOCX }); await p.click('#pzp-go'); await p.waitForTimeout(php ? 1800 : 700);
  const d2 = await p.evaluate(() => { const b = document.getElementById('pzp-done'); return { shown: !b.hidden, title: b.querySelector('.ct-done-title').textContent, text: b.querySelector('.ct-done-text').textContent }; });
  ok('a paper is sent and thanked, under the registration\u2019s reference', posts.length === m0 + 1 && d2.shown && d2.title === 'Your paper has arrived' && (php ? d2.text.includes(ref) : /LRP27-/.test(d2.text)) && /18 February 2027/.test(d2.text), d2);
  if (php) {
    const stranger = await open('/language-research-prize?prizeday=2027-01-25#paper');
    await stranger.fill('#pzp-email', 'nobody@example.org'); await stranger.fill('#pzp-title', 'T'); await stranger.check('#pz-pap input[name="category"][value="open"]'); await stranger.selectOption('#pzp-track', 'oral'); await stranger.check('#pzp-declare');
    await stranger.setInputFiles('#pzp-file', { name: 'p.docx', mimeType: 'application/octet-stream', buffer: DOCX }); await stranger.click('#pzp-go'); await stranger.waitForTimeout(1500);
    const se = await stranger.textContent('#pzp-err'); ok('under PHP: a paper from an address that never registered is refused in words', /no registration under this email address/.test(se) && /research@/.test(se), se); await stranger.context().close();
  }
  await p.context().close();

  // ── a phone, the dark theme, Kids mode ──
  for (const [d, name] of [['2027-01-10', 'register'], ['2027-01-25', 'paper'], ['2027-02-19', 'finalists']]) {
    p = await open('/language-research-prize?prizeday=' + d, { vp: { width: 390, height: 844 }, phone: true, init: "localStorage.setItem('epoch-theme','dark');" });
    const ph = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, cls: window.__cls, over: [].filter.call(document.querySelectorAll('main *'), n => n.getBoundingClientRect().right > innerWidth + 1 && n.getBoundingClientRect().width > 0).length, small: [].filter.call(document.querySelectorAll('main input:not([type=checkbox]):not([type=radio]):not([type=file]), main select, main textarea'), n => n.getBoundingClientRect().height > 0 && parseFloat(getComputedStyle(n).fontSize) < 16).length }));
    ok('phone, ' + name + ': nothing wider than 390 px, nothing moves, fields are 16 px', ph.wide <= 0 && ph.over === 0 && ph.cls < 0.01 && ph.small === 0, ph);
    await p.screenshot({ path: path.join(out, 'prize-' + name + '-390-dark.png'), fullPage: true }); await p.context().close();
  }
  p = await open('/language-research-prize?prizeday=2027-01-10', { init: "localStorage.setItem('epoch-kids','1');" });
  const kid = await p.evaluate(() => ({ kids: document.documentElement.getAttribute('data-kids'), text: document.getElementById('main').textContent, wide: document.documentElement.scrollWidth - innerWidth }));
  ok('Kids mode: the page reads as any page, with no prompt to pay and no Discord', kid.kids === '1' && !/Discord|Ko-fi|Support the Institute/i.test(kid.text) && kid.wide <= 0, kid.wide); await p.context().close();

  // ── without scripts: both forms stand and post to the handler ──
  const ctx = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1366, height: 860 } }), q = await ctx.newPage(); await q.goto(base + '/language-research-prize', { waitUntil: 'load' });
  const nojs = await q.evaluate(() => ({ reg: document.getElementById('pz-reg').getBoundingClientRect().height, pap: document.getElementById('pz-pap').getBoundingClientRect().height, guardian: document.getElementById('pzr-guardian').getBoundingClientRect().height, method: document.getElementById('pz-pap').method, action: document.getElementById('pz-pap').getAttribute('action') }));
  ok('without scripts both forms and the guardian\u2019s fields are there, posting to /send.php', nojs.reg > 200 && nojs.pap > 100 && nojs.guardian > 0 && nojs.method === 'post' && nojs.action === '/send.php', nojs); await ctx.close();

  // ── the page is registered where a root page must be ──
  const has = (f, re) => re.test(fs.readFileSync(path.join(R, f), 'utf8'));
  ok('registered: .htaccess, deploy.sh, split-css, the sitemap, the search, llms.txt, the release note', has('.htaccess', /FilesMatch[^\n]*\|language-research-prize\|/) && has('scripts/deploy.sh', / language-research-prize\b/) && has('scripts/split-css.js', /'language-research-prize'/) && fs.existsSync(path.join(R, 'css', 'language-research-prize.css')) && has('.htaccess', /RewriteRule \^prize\(-rules\)\?\$ \/language-research-prize\$1 \[R=301,L\]/) && !fs.existsSync(path.join(R, 'prize')) &&
    has('scripts/build-pages.ps1', /'\/language-research-prize'/) && has('llms.txt', /\/language-research-prize\b/) && has('scripts/whats-new.tsv', /Language Research Prize 2027 added\t\tLanguage Research Prize 2027\|\/language-research-prize\tfeature/) && has('privacy', /id="forms"/) && has('privacy', /28 February 2027/) && has('privacy', /31 May 2027/));
  ok('no script errors', !errs.length, errs.slice(0, 3));
  if (php) { php.kill(); await new Promise(r => setTimeout(r, 300)); }
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
