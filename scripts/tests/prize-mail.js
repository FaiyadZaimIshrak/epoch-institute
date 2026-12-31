// send.php and the Language Research Prize 2027: the two kinds (prize-register, prize-paper) under local PHP, with
// EPOCH_MAIL_TEST (messages are written as .eml files) and the day named by the field _prizeday, which the handler
// honours only there. What is accepted and refused, the windows, the proof of age (required, in the mail only), one
// entry per address, a paper only from a registered address, the attachment's name, the note to the entrant and none
// to the guardian, and the limits counted apart from the other forms'.
//   node scripts/tests/prize-mail.js <repo> <php.exe> [port]
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const R = process.argv[2], PHP = process.argv[3], port = +process.argv[4] || 8937;
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 320) : '')); if (!c) fails++; };
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(600, 7)]);
const DOCX = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(900, 3)]);
const PDF = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(700, 5)]);
const words = n => Array.from({ length: n }, (_, i) => 'word' + (i % 17)).join(' ');
const src = fs.readFileSync(path.join(R, 'send.php'), 'utf8');

(async () => {
  for (const round of ['entries', 'limits']) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prize-mail-'));
    const srv = spawn(PHP, ['-S', 'localhost:' + port, '-t', R], { env: Object.assign({}, process.env, { EPOCH_MAIL_TEST: dir }), stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 1300));
    const post = async (o, files) => {
      const fd = new FormData();
      for (const k of Object.keys(o)) fd.append(k, o[k]);
      for (const [field, name, data] of files || []) fd.append(field, new Blob([data]), name);
      const r = await fetch('http://localhost:' + port + '/send.php', { method: 'POST', headers: { Origin: 'http://localhost:' + port, Accept: 'application/json' }, body: fd });
      let j = {}; try { j = await r.json(); } catch (e) {}
      return { s: r.status, j, e: j.error || '' };
    };
    const plain = o => fetch('http://localhost:' + port + '/send.php', { method: 'POST', headers: { Origin: 'http://localhost:' + port, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString() }).then(r => r.status);
    const reg = (i, more) => Object.assign({ kind: 'prize-register', _prizeday: '2027-01-10', name: 'Entrant Number ' + i, email: 'Entrant' + i + '@Example.org', country: 'Bangladesh', category: 'open',
      track: 'bangla', title: 'A paper on Sylheti, number ' + i, abstract: words(120), school: '', declaration: 'yes' }, more || {});
    const young = (i, more) => reg(i, Object.assign({ category: 'young', guardian_name: 'Guardian Of ' + i, guardian_email: 'guardian' + i + '@example.org', guardian_consent: 'yes' }, more || {}));
    const paper = (i, more) => Object.assign({ kind: 'prize-paper', _prizeday: '2027-01-25', email: 'entrant' + i + '@example.org', title: 'A paper on Sylheti, number ' + i, category: 'open', track: 'bangla', declaration: 'yes' }, more || {});
    const ID = [['id', 'my student card.png', PNG]];
    const emls = () => fs.readdirSync(dir).filter(f => /\.eml$/.test(f)).map(f => ({ f, t: fs.readFileSync(path.join(dir, f), 'latin1') }));
    const bodyOf = e => { const m = /Content-Transfer-Encoding: base64\r\n(?:[A-Za-z-]+: [^\r\n]*\r\n)*\r\n([A-Za-z0-9+/=\r\n]+)/.exec(e.t); return m ? Buffer.from(m[1].replace(/\s+/g, ''), 'base64').toString('utf8') : ''; };
    const priv = (...p) => path.join(dir, 'private', ...p);
    try {
      if (round === 'entries') {
        // ── the windows ──
        const early = await post(reg(1, { _prizeday: '2027-01-04' }), ID), late = await post(reg(1, { _prizeday: '2027-01-21' }), ID);
        ok('registration is refused before 5 January and after 20 January', early.s === 403 && /opens on 5 January 2027/.test(early.e) && late.s === 403 && /closed on 20 January 2027/.test(late.e), [early, late]);
        const first = await post(reg(1, { _prizeday: '2027-01-05' }), ID), last = await post(reg(2, { _prizeday: '2027-01-20' }), ID);
        ok('and accepted on its first and its last day', first.s === 200 && last.s === 200, [first, last]);

        // ── a good registration ──
        const ref = first.j.ref || '', all = emls(), toTeam = all.filter(e => /-prize-register-/.test(e.f)), conf = all.filter(e => /-prize-confirm-/.test(e.f));
        ok('the answer carries the entry\u2019s reference', /^LRP27-[A-HJ-NP-Z2-9]{6}$/.test(ref) && first.j.ok === true && last.j.ref !== ref, first.j);
        const m1 = toTeam.find(e => e.t.includes(ref)) || { t: '' }, b1 = bodyOf(m1);
        ok('it goes to research@ with the reference and category as its subject, never the name', /^To: research@the-epoch-institute\.org\r\n/.test(m1.t) && new RegExp('Subject: Language Research Prize: registration: ' + ref + ' \\(Open\\)').test(m1.t) && !/Subject:[^\r\n]*Entrant/.test(m1.t), m1.t.slice(0, 200));
        ok('the mail names every field by its name, and the track and category in words', /Full name: Entrant Number 1/.test(b1) && /Track: Bangla and the languages of Bangladesh/.test(b1) && /Category: Open/.test(b1) && /Abstract:\nword0 word1/.test(b1) && /Reference: LRP27-/.test(b1) && !/Parent or guardian/.test(b1), b1.slice(0, 400));
        ok('the proof of age is attached under the reference, not under the name it came with', m1.t.includes('filename="' + ref + '-proof-of-age.png"') && !/student card/.test(m1.t) && /Delete it by 28 February 2027/.test(b1), (m1.t.match(/filename="[^"]+"/) || [])[0]);
        const inbox = fs.readdirSync(priv('inbox')).map(d => fs.readdirSync(priv('inbox', d))).reduce((a, b) => a.concat(b), []);
        ok('the website keeps the text of the form and no copy of the proof of age', inbox.filter(f => /prize-register.*\.txt$/.test(f)).length === 2 && !inbox.some(f => /proof-of-age|\.png$/.test(f)), inbox);
        const list = fs.readFileSync(priv('prize', 'registrations.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t'));
        ok('the private list holds reference, address, category and track, and nothing else', list.length === 2 && list[0][0] === ref && list[0][1] === 'entrant1@example.org' && list[0][2] === 'open' && list[0][3] === 'bangla' && list[0].length === 5 && !/Entrant Number/.test(list.join()), list[0]);
        const c1 = conf.find(e => /^To: Entrant1@Example\.org\r\n/.test(e.t)) || { t: '' }, cb = bodyOf(c1);
        ok('one confirmation goes to the entrant, in fixed words', conf.length === 2 && c1.t.includes('you are registered (' + ref + ')') && /Full paper due: 10 February 2027/.test(cb) && /must not contain your name/.test(cb) && !/Entrant Number|Sylheti/.test(cb), cb.slice(0, 300));

        // ── what is refused ──
        const R = {};
        R.noName = await post(reg(3, { name: '' }), ID);
        R.long = await post(reg(3, { abstract: words(301) }), ID);
        R.noId = await post(reg(3));
        R.idType = await post(reg(3), [['id', 'card.txt', Buffer.from('my card')]]);
        R.idFake = await post(reg(3), [['id', 'card.png', Buffer.from('this is not a picture at all')]]);
        R.noDeclare = await post(reg(3, { declaration: '' }), ID);
        R.badTrack = await post(reg(3, { track: 'cooking' }), ID);
        R.badCat = await post(reg(3, { category: 'veterans' }), ID);
        R.noGuardian = await post(reg(3, { category: 'young' }), ID);
        R.sameEmail = await post(young(3, { guardian_email: 'ENTRANT3@example.org' }), ID);
        R.noConsent = await post(young(3, { guardian_consent: '' }), ID);
        const st = Object.keys(R).map(k => k + ':' + R[k].s).join(' ');
        ok('refused: no name, 301 words, no proof of age, a wrong or false file, no declaration, an unknown track or category', R.noName.s === 400 && /Full name/.test(R.noName.e) && R.long.s === 400 && /301 words/.test(R.long.e) && R.noId.s === 400 && /proof of age/.test(R.noId.e) &&
          R.idType.s === 415 && R.idFake.s === 415 && /not what its name says/.test(R.idFake.e) && R.noDeclare.s === 400 && /declaration/.test(R.noDeclare.e) && R.badTrack.s === 400 && R.badCat.s === 400, st);
        ok('a Young Scholar needs a guardian\u2019s name, their own email and their consent', R.noGuardian.s === 400 && /parent or guardian/i.test(R.noGuardian.e) && R.sameEmail.s === 400 && /their own/.test(R.sameEmail.e) && R.noConsent.s === 400 && /consent/.test(R.noConsent.e), [R.noGuardian.e, R.sameEmail.e, R.noConsent.e]);
        ok('exactly 300 words pass', (await post(reg(4, { abstract: words(300) }), [['id', 'card.pdf', PDF]])).s === 200);
        const before = emls().length, y = await post(young(5), [['id', 'IMG_0042.JPG', Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(500, 9)])]]), after = emls();
        const my = after.find(e => /-prize-register-/.test(e.f) && e.t.includes(y.j.ref || '?')) || { t: '' }, yb = bodyOf(my);
        ok('a Young Scholar is accepted with the guardian named in the mail to research@', y.s === 200 && /\(Young Scholars\)/.test(my.t) && /Parent or guardian: Guardian Of 5/.test(yb) && /guardian5@example\.org/.test(yb) && /Consent of the parent or guardian: ticked/.test(yb), yb.slice(0, 300));
        ok('and nothing is sent to the guardian', after.length === before + 2 && !after.some(e => /^To: [^\r\n]*guardian/i.test(e.t)), after.length - before);
        const open6 = await post(reg(6, { guardian_name: 'Someone Else', guardian_email: 'else@example.org', guardian_consent: 'yes' }), ID);
        const m6 = bodyOf(emls().find(e => e.t.includes(open6.j.ref || '?') && /-prize-register-/.test(e.f)) || { t: '' });
        ok('guardian fields sent with an Open entry are not kept', open6.s === 200 && m6 !== '' && !/Someone Else|else@example/.test(m6), m6.slice(0, 120));
        const dup = await post(reg(1, { title: 'Another try' }), ID), dup2 = await post(reg(1, { email: 'entrant1@example.org' }), ID);
        ok('a second registration from one address is refused, whatever its capitals', dup.s === 409 && /already registered/.test(dup.e) && /research@the-epoch-institute\.org/.test(dup.e) && dup2.s === 409, [dup, dup2.s]);
        const pot = emls().length, hp = await post(reg(7, { _gotcha: 'http://spam.example' }), ID);
        ok('the hidden field: thanked, nothing sent, nothing listed', hp.s === 200 && emls().length === pot && !/entrant7/.test(fs.readFileSync(priv('prize', 'registrations.tsv'), 'utf8')), hp);

        // ── the paper ──
        const P = {};
        P.early = await post(paper(1, { _prizeday: '2027-01-20' }), [['file', 'paper.docx', DOCX]]);
        P.late = await post(paper(1, { _prizeday: '2027-02-11' }), [['file', 'paper.docx', DOCX]]);
        P.stranger = await post(paper(99), [['file', 'paper.docx', DOCX]]);
        P.noFile = await post(paper(1));
        P.txt = await post(paper(1), [['file', 'paper.txt', Buffer.from('my paper')]]);
        P.fake = await post(paper(1), [['file', 'paper.pdf', DOCX]]);
        P.noDeclare = await post(paper(1, { declaration: '' }), [['file', 'paper.docx', DOCX]]);
        ok('the paper form is shut before 21 January and after 10 February', P.early.s === 403 && /opens on 21 January 2027/.test(P.early.e) && P.late.s === 403 && /due on 10 February 2027/.test(P.late.e), [P.early.e, P.late.e]);
        ok('a paper from an address that never registered is refused', P.stranger.s === 404 && /no registration/.test(P.stranger.e) && /research@/.test(P.stranger.e), P.stranger);
        ok('refused: no file, a text file, a file that is not what it says, no declaration', P.noFile.s === 400 && /attach your paper/.test(P.noFile.e) && P.txt.s === 415 && P.fake.s === 415 && P.noDeclare.s === 400, [P.noFile.s, P.txt.s, P.fake.s, P.noDeclare.s]);
        const n0 = emls().length, p1 = await post(paper(1, { _prizeday: '2027-01-21' }), [['file', 'Entrant Number 1 - final paper.docx', DOCX]]), e1 = emls();
        const pm = e1.filter(e => /-prize-paper-/.test(e.f)).pop() || { t: '' }, pb = bodyOf(pm);
        ok('a paper is accepted under the registration\u2019s reference', p1.s === 200 && p1.j.ref === ref && e1.length === n0 + 2 && new RegExp('Subject: Language Research Prize: paper: ' + ref + ' \\(Open\\)').test(pm.t), [p1, e1.length - n0]);
        ok('its file is renamed to the reference, so the name gives nothing away', pm.t.includes('filename="' + ref + '.docx"') && !/final paper/.test(pm.t) && /check that the file holds no name/.test(pb), (pm.t.match(/filename="[^"]+"/) || [])[0]);
        const kept = fs.readdirSync(priv('inbox')).map(d => fs.readdirSync(priv('inbox', d))).reduce((a, b) => a.concat(b), []).filter(f => /prize-paper/.test(f));
        ok('the website keeps the paper for 30 days under the reference', kept.some(f => f.endsWith('-' + ref + '.docx')) && !kept.some(f => /final paper|Entrant/.test(f)), kept);
        const p2 = await post(paper(1, { _prizeday: '2027-02-10', track: 'scripts', category: 'young' }), [['file', 'v2.pdf', PDF]]), pb2 = bodyOf(emls().find(e => /-prize-paper-/.test(e.f) && e.t.includes('filename="' + ref + '.pdf"')) || { t: '' });
        ok('a second paper on the last day replaces the first, and a changed track or category is flagged', p2.s === 200 && /This replaces the paper sent under the same reference/.test(pb2) && /registered in the category Open; this form says Young Scholars/.test(pb2) && /registered in the track "Bangla and the languages of Bangladesh"; this form says "Scripts and writing"/.test(pb2), pb2.slice(-420));
        const mine = emls().filter(e => /-prize-confirm-/.test(e.f) && /^To: [^\r\n]*entrant1@example\.org/i.test(e.t));
        ok('an address gets at most two confirmations a day', mine.length === 2 && mine.some(e => e.t.includes('your paper has arrived (' + ref + ')')), mine.map(e => (/Subject: [^\r\n]+/.exec(e.t) || [])[0]));
        const text = emls().map(e => e.t + bodyOf(e)).join('\n') + Object.keys(P).map(k => P[k].e).join(' ');
        ok('no message or mail speaks of an extension', !/exten(d|sion)/i.test(text) && !/exten(d|sion)/i.test(src.slice(src.indexOf('const PRIZE ='), src.indexOf('const MAX_ID'))), null);
        const ghost = await plain({ kind: 'prize-register', _prizeday: '2027-01-10', name: 'No File', email: 'nofile@example.org', country: 'India', category: 'open', track: 'oral', title: 'T', abstract: 'A summary.', declaration: 'yes' });
        ok('a form posted without scripts and without a file is sent back', ghost === 400, ghost);
        // the private lists go by themselves once 31 May 2027 has passed (any message sent after it clears them)
        const may = await plain({ kind: 'contact', topic: 'other', name: 'Reader', email: 'reader@example.org', message: 'A message in May.', _prizeday: '2027-05-31' }), there = fs.existsSync(priv('prize', 'registrations.tsv'));
        const june = await plain({ kind: 'contact', topic: 'other', name: 'Reader', email: 'reader@example.org', message: 'A message in June.', _prizeday: '2027-06-01' });
        ok('the private lists are kept to 31 May 2027 and deleted after it', may === 200 && there && june === 200 && !fs.existsSync(priv('prize')), [may, there, june, fs.existsSync(priv('prize'))]);
      } else {
        // ── the limits: the prize's own, apart from the other forms' ──
        const c = []; for (let i = 0; i < 6; i++) c.push(await plain({ kind: 'contact', topic: 'other', name: 'Reader', email: 'reader' + i + '@example.org', message: 'A message, number ' + i + '.' }));
        const r = []; for (let i = 1; i <= 21; i++) r.push((await post(reg(100 + i), ID)).s);
        ok('a sender who has used up the general limit can still register', c.join() === '200,200,200,200,200,429' && r[0] === 200, [c, r[0]]);
        ok('one sender: twenty prize messages in ten minutes, the twenty-first refused', r.slice(0, 20).every(s => s === 200) && r[20] === 429, r.join(' '));
        const m = /const PRIZE_LIMITS = \[\[600, (\d+)\], \[86400, (\d+)\]\];/.exec(src), t = /const PRIZE_DAY_TOTAL = (\d+);/.exec(src), g = /const LIMITS = \[\[600, (\d+)\], \[86400, (\d+)\]\];/.exec(src), gt = /const DAY_TOTAL = (\d+);/.exec(src);
        ok('the limits are the ones proposed: 20 and 60 a sender and 2,000 a day for the prize; 5, 30 and 300 for the rest', m && +m[1] === 20 && +m[2] === 60 && t && +t[1] === 2000 && g && +g[1] === 5 && +g[2] === 30 && gt && +gt[1] === 300, [m && m.slice(1), t && t[1], g && g.slice(1), gt && gt[1]]);
      }
    } finally { srv.kill(); await new Promise(r => setTimeout(r, 400)); }
  }
  // the days are the same in the three places that hold them
  const tool = fs.readFileSync(path.join(R, 'scripts', 'tools', 'make-prize.js'), 'utf8'), home = fs.readFileSync(path.join(R, 'index'), 'utf8');
  const days = ['2027-01-05', '2027-01-20', '2027-01-21', '2027-02-10', '2027-02-21'];
  ok('send.php, make-prize.js and the home page hold the same days', days.slice(0, 4).every(d => src.includes("'" + d + "'") && tool.includes("'" + d + "'")) && tool.includes("'2027-02-21'") && ['2027-01-05', '2027-01-20', '2027-02-10', '2027-02-21', '2027-02-28'].every(d => home.includes("'" + d + "'")), days);
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
