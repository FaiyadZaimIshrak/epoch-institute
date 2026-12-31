// The Language Research Prize 2027 (31 Dec 2026): the hand page /language-research-prize, with the notice, the dates and the two forms,
// and /language-research-prize-rules once its text exists. Head and foot come from /privacy (as make-method.js), so the snippets are the
// site's own.
//   node scripts/tools/make-prize.js [--check] [--wording=<file>]
// THE TEXT is the owner's, word for word: scripts/prize/prize-2027.html (and scripts/prize/rules-2027.html, same form,
// when the owner has sent the rules). Never reword it; a change comes from them.
// THE WORDING AROUND IT (W below: the forms' labels and messages, the lines of each stage, what is kept) was drafted by
// the editor and approved by the owner as one list: --wording=<file> writes that list again, with the handler's own
// messages read from send.php. It adds no fact to the text: dates, limits and addresses are the text's.
// The days (UTC) are also in send.php (PRIZE), which refuses a form outside them, and in index (the home notice):
// scripts/tests/prize.js fails when they differ. The paper deadline is 10 February 2027 wherever it is shown.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), R = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : ''; };
const CHECK = process.argv.includes('--check');
const SITE = 'https://the-epoch-institute.org', RESEARCH = 'research@the-epoch-institute.org';

// ── the days (UTC) ──────────────────────────────────────────────────────────────────────────────────────────────────
const DAYS = { regFrom: '2027-01-05', regTo: '2027-01-20', paperFrom: '2027-01-21', paperTo: '2027-02-10', talksFrom: '2027-02-16', talksTo: '2027-02-17', finalists: '2027-02-18', results: '2027-02-21' };
const TRACKS = [['change', 'How languages change'], ['bangla', 'Bangla and the languages of Bangladesh'], ['culture', 'Language and culture'], ['oral', 'Oral tradition, folklore and literature'],
  ['contact', 'Languages in contact'], ['endangered', 'Endangered languages'], ['identity', 'Language, identity and power'], ['scripts', 'Scripts and writing']];

// ── the wording around the text (drafted; approved as a list) ───────────────────────────────────────────────────────
const W = {
  title: 'Language Research Prize 2027',
  desc: 'A free international research competition for International Mother Language Day, 21 February 2027. Two categories, eight tracks; registration 5 to 20 January.',
  alt: 'Poster of the Language Research Prize 2027 by The Epoch Institute: the Shaheed Minar, the Martyrs\u2019 Monument in Dhaka, before a red globe that carries the word for \u201clanguage\u201d in many languages and scripts, with the Bangla words \u201cAmar Ekushey\u201d.',
  stage: {
    pre: 'Registration opens on 5 January 2027.',
    register: 'Registration is open until 20 January 2027.',
    paper: 'Registration has closed. The paper form is open: full papers are due on 10 February 2027.',
    judging: 'The papers are in. Finalist interviews are held online on 16 to 17 February 2027.',
    interviews: 'Finalist interviews are being held online, 16 to 17 February 2027.',
    finalists: 'The finalists were announced on 18 February 2027. Results follow on 21 February 2027.',
    results: 'Results and ceremony: today, 21 February 2027.',
    over: 'The Language Research Prize 2027 ended with its results on 21 February 2027.',
  },
  stageGo: { register: 'Register', paper: 'Send your paper' },
  utc: 'The days are counted in UTC: a form opens at 00:00 UTC on its first day and closes at 24:00 UTC on its last.',
  reg: {
    h: 'Register',
    intro: 'Registration is free. You will need your paper\u2019s title, a summary (abstract) of up to 300 words, and a photo or scan of a student ID or of another document that shows your date of birth. Each person may enter once.',
    before: 'Registration opens on 5 January 2027. The form will appear here.',
    after: 'Registration closed on 20 January 2027.',
    name: 'Full name', email: 'Email', country: 'Country', category: 'Category',
    open: 'Open (age 18 and over)', young: 'Young Scholars (ages 15 to 18)',
    catHint: 'Aged 18? Choose Young Scholars if you are still at secondary school, otherwise Open.',
    track: 'Track', trackNone: 'Choose a track', paperTitle: 'Paper title',
    abstract: 'Summary (abstract)', abstractHint: 'Up to 300 words, in English.', count: '{n} of 300 words',
    school: 'School or university', optional: 'optional',
    id: 'Proof of age',
    idHint: 'A photo or scan of your student ID, or of another document that shows your date of birth (JPG, PNG or PDF). Cover any ID number before you take the photo: we need only your name, your school if it is shown, and your date of birth. It goes to the research team by email, is used only to confirm your category, and is deleted by 28 February 2027.',
    guardian: 'Parent or guardian',
    guardianIntro: 'Young Scholars enter with the consent of a parent or guardian. Give their name and their own email address.',
    guardianNoJs: 'For Young Scholars only. Leave this part empty if you are entering the Open category.',
    gName: 'Parent\u2019s or guardian\u2019s full name', gEmail: 'Parent\u2019s or guardian\u2019s email',
    consent: 'I am this entrant\u2019s parent or guardian. I agree to their entering the Language Research Prize 2027, and to The Epoch Institute holding the details on this form for the competition.',
    declare: 'I declare that the paper I will submit is my own original work, and that the details I have given here are true.',
    submit: 'Register',
    doneTitle: 'You are registered',
    doneText: 'Your reference is {ref}. Please keep it. A confirmation is on its way to {email}. The paper form opens on this page on 21 January 2027, and the full paper is due on 10 February 2027.',
  },
  paper: {
    h: 'Send your paper',
    intro: 'For everyone who registered by 20 January 2027. Use the email address you registered with. If you send a second file, it replaces the first.',
    limits: 'Open: 3000 to 6000 words. Young Scholars: 1500 to 3000 words. Papers are written in English.',
    blind: 'Judging is blind. The file itself must not contain your name: not on the title page, not in a header or footer, and not in the file\u2019s properties.',
    before: 'The paper form opens on 21 January 2027, for everyone who has registered. It will appear here.',
    after: 'Papers were due on 10 February 2027. The form has closed.',
    email: 'Email you registered with', paperTitle: 'Paper title', track: 'Track', category: 'Category',
    file: 'Your paper', fileHint: 'A Word (.docx) or PDF file, 10 MB at most.',
    declare: 'I declare that this paper is my own original work.',
    submit: 'Send the paper',
    doneTitle: 'Your paper has arrived',
    doneText: 'It is filed under your reference, {ref}. A confirmation is on its way to {email}. Finalists are announced on 18 February 2027.',
  },
  keepH: 'What we keep, and for how long',
  keep: ['Your registration and your paper go by email to the Institute\u2019s research team at ' + RESEARCH + '.',
    'The website itself keeps a copy of each form for 30 days, without the proof of age, and a list holding only each entry\u2019s reference, email address, category and track, so that a paper can be matched to its registration.',
    'Proof-of-age files are deleted by 28 February 2027. Registrations, abstracts, the details of parents and guardians, and papers that are not published are deleted by 31 May 2027. Winning and highly commended papers are published with their authors\u2019 names.',
    'To see, correct or withdraw your entry at any time, write to ' + RESEARCH + '. More on the <a href="/privacy#forms">Privacy page</a>.'],
  sending: 'Sending\u2026',
  err: {
    name: 'Please give your full name.', email: 'Please give a valid email address.', country: 'Please give your country.', category: 'Please choose a category.',
    track: 'Please choose a track.', title: 'Please give your paper\u2019s title.', abstract: 'Please write your summary.', long: 'Your summary is {n} words long; the limit is 300.',
    id: 'Please attach your proof of age.', idType: 'The proof of age must be a JPG or PNG picture or a PDF.', idBig: 'That file is too large (5 MB at most). A smaller photo or scan will do.',
    gName: 'Please give the name of a parent or guardian.', gEmail: 'Please give the parent\u2019s or guardian\u2019s own email address.', gSame: 'The parent\u2019s or guardian\u2019s email must be their own, not yours.',
    consent: 'A parent or guardian must agree: please tick their consent.', declare: 'Please tick the declaration.',
    file: 'Please attach your paper.', fileType: 'The paper must be a Word (.docx) or PDF file.', fileBig: 'That file is too large (10 MB at most).',
    fix: 'Please check the marked fields.',
    net: 'The form could not be sent. Check your connection and try again, or write to ' + RESEARCH + '.',
    tail: 'If the problem stays, write to ' + RESEARCH + '.',
  },
};

// ── the owner's text ────────────────────────────────────────────────────────────────────────────────────────────────
function parts(file) {
  const src = read(file).replace(/^<!--[\s\S]*?-->\s*/, ''), out = [];
  for (const blk of src.split(/^== /m).slice(1)) {
    const nl = blk.indexOf('\n'), [id, h] = blk.slice(0, nl).split('|').map(s => s.trim());
    out.push({ id, h: h || '', body: blk.slice(nl + 1).trim() });
  }
  return out;
}
const TEXT = parts('scripts/prize/prize-2027.html'), part = id => { const p = TEXT.find(x => x.id === id); if (!p) throw new Error('prize-2027.html has no section "' + id + '"'); return p; };

// the schedule: the text's six lines, each with its days (so the page can say where today falls)
const SCHED_DAYS = [[DAYS.regFrom, DAYS.regFrom], [DAYS.regTo, DAYS.regTo], [DAYS.paperTo, DAYS.paperTo], [DAYS.talksFrom, DAYS.talksTo], [DAYS.finalists, DAYS.finalists], [DAYS.results, DAYS.results]];
function schedule() {
  const lines = part('schedule').body.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (lines.length !== SCHED_DAYS.length) throw new Error('the schedule has ' + lines.length + ' lines; ' + SCHED_DAYS.length + ' are expected');
  return '<ol class="pz-dates">' + lines.map((l, i) => {
    const c = l.indexOf(':'); if (c < 0) throw new Error('a schedule line without a colon: ' + l);
    const [from, to] = SCHED_DAYS[i];
    return '<li data-from="' + from + '" data-to="' + to + '"><time datetime="' + from + '">' + esc(l.slice(0, c)) + '</time><span class="pz-dates-sep">: </span><span class="pz-dates-what">' + esc(l.slice(c + 1).trim()) + '</span></li>';
  }).join('') + '</ol>';
}

// ── the forms ───────────────────────────────────────────────────────────────────────────────────────────────────────
const countries = [...new Set(JSON.parse(read('data/land.json')).countries.map(c => c.n))].sort((a, b) => a.localeCompare(b));
const req = '<span class="form-required" aria-hidden="true">*</span>';
const fld = (id, label, input, o) => '<div class="pz-field' + (o && o.cls ? ' ' + o.cls : '') + '"><label class="form-label" for="' + id + '">' + label + (o && o.opt ? ' <span class="pz-opt">(' + W.reg.optional + ')</span>' : ' ' + req) + '</label>' +
  input + (o && o.hint ? '<p class="form-hint" id="' + id + '-hint">' + o.hint + '</p>' : '') + '<p class="ct-err" id="' + id + '-err" role="alert" hidden></p></div>';
const trackSelect = (id, hintId) => '<select class="form-input form-select" id="' + id + '" name="track" required><option value="">' + W.reg.trackNone + '</option>' + TRACKS.map(([k, n]) => '<option value="' + k + '">' + esc(n) + '</option>').join('') + '</select>';
const cats = (pre, hint) => '<fieldset class="pz-field pz-cats"><legend class="form-label">' + W.reg.category + ' ' + req + '</legend>' +
  '<label class="pz-radio"><input type="radio" name="category" value="open" required> <span>' + W.reg.open + '</span></label>' +
  '<label class="pz-radio"><input type="radio" name="category" value="young"> <span>' + W.reg.young + '</span></label>' +
  (hint ? '<p class="form-hint">' + W.reg.catHint + '</p>' : '') + '<p class="ct-err" id="' + pre + '-category-err" role="alert" hidden></p></fieldset>';
const tick = (id, name, text) => '<div class="pz-field pz-tick"><label class="pz-check" for="' + id + '"><input type="checkbox" id="' + id + '" name="' + name + '" value="yes" required> <span>' + text + '</span></label><p class="ct-err" id="' + id + '-err" role="alert" hidden></p></div>';
const hp = '<input type="text" name="_gotcha" class="ct-hp" tabindex="-1" autocomplete="off" aria-hidden="true">';
const doneBox = id => '<div class="ct-done pz-done" id="' + id + '" tabindex="-1" hidden><span class="ct-done-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><h3 class="ct-done-title"></h3><p class="ct-done-text"></p></div>';

const regForm = '<form class="pz-form" id="pz-reg" action="/send.php" method="POST" enctype="multipart/form-data" novalidate>' +
  '<input type="hidden" name="kind" value="prize-register">' +
  '<div class="pz-row">' + fld('pzr-name', W.reg.name, '<input class="form-input" id="pzr-name" name="name" type="text" autocomplete="name" maxlength="100" required>') +
    fld('pzr-email', W.reg.email, '<input class="form-input" id="pzr-email" name="email" type="email" autocomplete="email" maxlength="254" required>') + '</div>' +
  '<div class="pz-row">' + fld('pzr-country', W.reg.country, '<input class="form-input" id="pzr-country" name="country" type="text" list="pz-countries" autocomplete="country-name" maxlength="100" required>') +
    fld('pzr-school', W.reg.school, '<input class="form-input" id="pzr-school" name="school" type="text" autocomplete="organization" maxlength="200">', { opt: 1 }) + '</div>' +
  '<datalist id="pz-countries">' + countries.map(c => '<option value="' + esc(c) + '">').join('') + '</datalist>' +
  cats('pzr', true) +
  fld('pzr-track', W.reg.track, trackSelect('pzr-track')) +
  fld('pzr-title', W.reg.paperTitle, '<input class="form-input" id="pzr-title" name="title" type="text" maxlength="300" required>') +
  '<div class="pz-field"><label class="form-label" for="pzr-abstract">' + W.reg.abstract + ' ' + req + '</label><textarea class="form-input form-textarea pz-abstract" id="pzr-abstract" name="abstract" rows="9" aria-describedby="pzr-abstract-hint pzr-count" required></textarea>' +
    '<p class="form-hint pz-count-row"><span id="pzr-abstract-hint">' + W.reg.abstractHint + '</span> <span class="pz-count" id="pzr-count" aria-live="polite"></span></p><p class="ct-err" id="pzr-abstract-err" role="alert" hidden></p></div>' +
  fld('pzr-id', W.reg.id, '<input class="pz-file" id="pzr-id" name="id" type="file" accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf" aria-describedby="pzr-id-hint" required>', { hint: W.reg.idHint }) +
  '<fieldset class="pz-guardian" id="pzr-guardian"><legend class="form-label">' + W.reg.guardian + '</legend><p class="form-hint pz-guardian-intro">' + W.reg.guardianIntro + '</p><p class="form-hint pz-nojs">' + W.reg.guardianNoJs + '</p>' +
    '<div class="pz-row">' + fld('pzr-gname', W.reg.gName, '<input class="form-input" id="pzr-gname" name="guardian_name" type="text" maxlength="100">') +
      fld('pzr-gemail', W.reg.gEmail, '<input class="form-input" id="pzr-gemail" name="guardian_email" type="email" maxlength="254">') + '</div>' +
    tick('pzr-consent', 'guardian_consent', W.reg.consent).replace(' required>', '>') + '</fieldset>' +
  tick('pzr-declare', 'declaration', W.reg.declare) + hp +
  '<p class="ct-err pz-form-err" id="pzr-err" role="alert" hidden></p>' +
  '<button type="submit" class="pz-btn" id="pzr-go">' + W.reg.submit + '</button></form>' + doneBox('pzr-done');

const paperForm = '<form class="pz-form" id="pz-pap" action="/send.php" method="POST" enctype="multipart/form-data" novalidate>' +
  '<input type="hidden" name="kind" value="prize-paper">' +
  fld('pzp-email', W.paper.email, '<input class="form-input" id="pzp-email" name="email" type="email" autocomplete="email" maxlength="254" required>') +
  fld('pzp-title', W.paper.paperTitle, '<input class="form-input" id="pzp-title" name="title" type="text" maxlength="300" required>') +
  cats('pzp', false) +
  fld('pzp-track', W.paper.track, trackSelect('pzp-track')) +
  fld('pzp-file', W.paper.file, '<input class="pz-file" id="pzp-file" name="file" type="file" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" aria-describedby="pzp-file-hint" required>', { hint: W.paper.fileHint }) +
  tick('pzp-declare', 'declaration', W.paper.declare) + hp +
  '<p class="ct-err pz-form-err" id="pzp-err" role="alert" hidden></p>' +
  '<button type="submit" class="pz-btn" id="pzp-go">' + W.paper.submit + '</button></form>' + doneBox('pzp-done');

// ── the page ────────────────────────────────────────────────────────────────────────────────────────────────────────
const P = read('privacy'), head0 = P.slice(0, P.indexOf('</head>')), foot0 = P.slice(P.indexOf('</main>'));
const hash = f => crypto.createHash('md5').update(read(f).replace(/\r\n/g, '\n')).digest('hex').slice(0, 8);
function head(slug, title, desc, ld, image) {
  const url = SITE + '/' + slug, full = title + ' \u2014 The Epoch Institute', t = full.length <= 70 ? full : title;
  let h = head0
    .replace(/<title>[^<]*<\/title>/, () => '<title>' + esc(t) + '</title>')
    .replace(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + esc(desc) + '">')
    .replace(/<link rel="canonical" href="[^"]*">/, () => '<link rel="canonical" href="' + url + '">')
    .replace(/<meta property="og:title" content="[^"]*">/, () => '<meta property="og:title" content="' + esc(t) + '">')
    .replace(/<meta property="og:description" content="[^"]*">/, () => '<meta property="og:description" content="' + esc(desc) + '">')
    .replace(/<meta property="og:url" content="[^"]*">/, () => '<meta property="og:url" content="' + url + '">')
    .replace('href="/css/privacy.css"', 'href="/css/' + slug + '.css"')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }) + '</script>');
  if (image) h = h.replace(/\/images\/og\/default\.jpg/g, image[0]).replace('<meta property="og:image:height" content="630">', '<meta property="og:image:height" content="' + image[1] + '">\n<meta property="og:image:alt" content="' + esc(W.alt) + '">');
  for (const [what, ok] of [['title', h.includes('<title>' + esc(t) + '</title>')], ['canonical', h.includes('canonical" href="' + url + '"')], ['css', h.includes('/css/' + slug + '.css')], ['description', h.includes('name="description" content="' + esc(desc) + '"')],
    ['og:url', h.includes('og:url" content="' + url + '"')], ['json-ld', h.includes('"@graph"')], ['image', !image || (h.includes('og:image" content="' + SITE + image[0]) && h.includes('twitter:image" content="' + SITE + image[0]) && h.includes('og:image:alt'))]])
    if (!ok) throw new Error('/privacy\'s head has changed: make-prize.js no longer fits it (' + what + ' of /' + slug + ')');
  return h;
}
const foot = (extra) => { if (!/initNav\('privacy'\)/.test(foot0)) throw new Error('/privacy\'s foot has changed'); return foot0.replace("initNav('privacy')", "initNav('prize')").replace('<script src="/shared-nav.js"></script>', '<script src="/shared-nav.js"></script>' + (extra || '')); };
const crumb = name => ({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name }] });
const sec = (id, h2, html, cls) => '<section class="ws-guide-sec' + (cls ? ' ' + cls : '') + '" id="' + id + '">' + (h2 ? '<h2 class="ref-sec-title">' + h2 + '</h2>' : '') + html + '</section>';
const hasRules = fs.existsSync(path.join(R, 'scripts', 'prize', 'rules-2027.html'));

function prizePage() {
  const stageScript = "<script>(function(){var m=document.getElementById('main'),q=/[?&]prizeday=(\\d{4}-\\d\\d-\\d\\d)/.exec(location.search),d=q?q[1]:new Date().toISOString().slice(0,10)," +
    "s=d<'" + DAYS.regFrom + "'?'pre':d<='" + DAYS.regTo + "'?'register':d<='" + DAYS.paperTo + "'?'paper':d<'" + DAYS.talksFrom + "'?'judging':d<='" + DAYS.talksTo + "'?'interviews':d<'" + DAYS.results + "'?'finalists':d==='" + DAYS.results + "'?'results':'over';" +
    "m.className+=' pz-js pz-s-'+s;m.setAttribute('data-stage',s);m.setAttribute('data-day',d)})()</script>";
  const stage = '<div class="pz-now" id="pz-now"><p class="pz-stage" aria-live="polite">' + Object.keys(W.stage).map(k => '<span class="pz-st pz-st-' + k + '">' + W.stage[k] +
    (W.stageGo[k] ? ' <a class="pz-btn pz-btn-sm" href="#' + (k === 'register' ? 'register' : 'paper') + '">' + W.stageGo[k] + '</a>' : '') + '</span>').join('') + '</p></div>';
  const keep = '<details class="pz-keep"><summary>' + W.keepH + '</summary>' + W.keep.map(p => '<p>' + p + '</p>').join('') + '</details>';
  const t = id => part(id);
  const body = [
    sec('what', '', t('about').body),   // not id="about": the About page's hero is styled by that id
    sec('history', t('1952').h, t('1952').body),
    sec('submissions', t('submissions').h, t('submissions').body),
    sec('prizes', t('prizes').h, t('prizes').body),
    sec('categories', t('categories').h, t('categories').body),
    sec('tracks', t('tracks').h, t('tracks').body),
    sec('schedule', t('schedule').h, stage + schedule() + '<p class="form-hint pz-utc">' + W.utc + '</p>'),
    sec('register', W.reg.h, '<p class="pz-closed pz-closed-before">' + W.reg.before + '</p><p class="pz-closed pz-closed-after">' + W.reg.after + '</p>' +
      '<div class="pz-open"><p class="pz-form-intro">' + W.reg.intro + '</p>' + regForm + keep + '</div>', 'pz-enter pz-reg'),
    sec('paper', W.paper.h, '<p class="pz-closed pz-closed-before">' + W.paper.before + '</p><p class="pz-closed pz-closed-after">' + W.paper.after + '</p>' +
      '<div class="pz-open"><p class="pz-form-intro">' + W.paper.intro + '</p><p class="pz-form-intro">' + W.paper.limits + '</p><p class="pz-blind"><b>' + W.paper.blind + '</b></p>' + paperForm + keep.replace('class="pz-keep"', 'class="pz-keep pz-keep-2"') + '</div>', 'pz-enter pz-pap'),
    sec('judging', t('judging').h, t('judging').body + (hasRules ? '<p><a href="/language-research-prize-rules">The rules in full \u2192</a></p>' : '')),
    sec('partners', t('partners').h, t('partners').body),
    sec('write', t('write').h, t('write').body),
  ];
  const main = '<main id="main" class="ws-page ref-page legal-page pz-page" data-no-more>' + stageScript + '\n<div class="ws-wrap ws-guide">\n' +
    '<nav class="ref-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">' + W.title + '</li></ol></nav>\n' +
    '<figure class="pz-poster"><img src="/images/prize/lrp-2027.jpg" srcset="/images/prize/lrp-2027-960.jpg 960w, /images/prize/lrp-2027.jpg 1920w" sizes="(max-width: 900px) 100vw, 820px" width="1920" height="1005" alt="' + esc(W.alt) + '" fetchpriority="high" decoding="async"></figure>\n' +
    '<header class="ref-head"><h1 class="research-title">' + W.title + '</h1><p class="ref-lede">' + esc(part('lede').body) + '</p></header>\n' + body.join('\n') + '\n</div>\n' +
    '<script type="application/json" id="pz-words">' + JSON.stringify({ reg: { count: W.reg.count, doneTitle: W.reg.doneTitle, doneText: W.reg.doneText, submit: W.reg.submit }, paper: { doneTitle: W.paper.doneTitle, doneText: W.paper.doneText, submit: W.paper.submit }, sending: W.sending, err: W.err }).replace(/</g, '\\u003c') + '</script>';
  const ld = [crumb(W.title), { '@type': 'Event', name: W.title, url: SITE + '/language-research-prize', description: W.desc, startDate: DAYS.regFrom, endDate: DAYS.results,
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled', location: { '@type': 'VirtualLocation', url: SITE + '/language-research-prize' },
    image: SITE + '/images/og/page-prize.jpg', isAccessibleForFree: true, inLanguage: 'en', organizer: { '@type': 'Organization', name: 'The Epoch Institute', url: SITE + '/' } }];
  return head('language-research-prize', W.title, W.desc, ld, ['/images/og/page-prize.jpg', 628]) + '</head>\n<body data-nav="prize">\n' + main + '\n' + foot('\n<script src="/prize.js?v=' + hash('prize.js') + '" defer></script>');
}

function rulesPage() {
  const RT = parts('scripts/prize/rules-2027.html'), lede = RT.find(x => x.id === 'lede'), title = 'Language Research Prize 2027: Rules';
  const desc = lede ? lede.body.replace(/<[^>]+>/g, '') : 'The rules of the Language Research Prize 2027.';
  if (desc.length > 160) throw new Error('rules-2027.html: the lede is the page\'s description and must fit 160 characters (' + desc.length + ')');
  const main = '<main id="main" class="ws-page ref-page legal-page pz-page" data-no-more>\n<div class="ws-wrap ws-guide">\n' +
    '<nav class="ref-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/language-research-prize">' + W.title + '</a></li><li aria-current="page">Rules</li></ol></nav>\n' +
    '<header class="ref-head"><h1 class="research-title">' + title + '</h1>' + (lede ? '<p class="ref-lede">' + lede.body + '</p>' : '') + '</header>\n' +
    RT.filter(x => x.id !== 'lede').map(x => sec(x.id, x.h, x.body)).join('\n') + '\n</div>';
  return head('language-research-prize-rules', title, desc, [crumb('Rules'), { '@type': 'WebPage', name: title, url: SITE + '/language-research-prize-rules', description: desc }], null) + '</head>\n<body data-nav="prize">\n' + main + '\n' + foot('');
}

// ── the list of drafted wording, for the owner ──────────────────────────────────────────────────────────────────────
function wording() {
  const L = [], add = (h, rows) => { L.push('', '## ' + h, ''); for (const r of rows) L.push('- ' + r); };
  // the handler's own words, in plain sentences; each [sentence, a piece of it that must stand in send.php]
  const php = read('send.php'), plain = h => h.replace(/<[^>]+>/g, '').replace(/&#8217;/g, '\u2019').replace(/&rarr;/g, '\u2192').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const HANDLER = [
    ['Registration opens on 5 January 2027.', 'Registration opens on 5 January 2027.'],
    ['Registration closed on 20 January 2027. Questions: info@the-epoch-institute.org.', 'Registration closed on 20 January 2027.'],
    ['The paper form opens on 21 January 2027.', 'The paper form opens on 21 January 2027.'],
    ['Papers were due on 10 February 2027; the form has closed. Questions: info@the-epoch-institute.org.', 'Papers were due on 10 February 2027; the form has closed.'],
    ['Please fill in: Full name, Email, Country … (the fields that are empty).', "'Please fill in: '"],
    ['Please choose a category.', 'Please choose a category.'], ['Please choose a track.', 'Please choose a track.'],
    ['Please tick the declaration that the work is your own.', 'Please tick the declaration that the work is your own.'],
    ['The abstract is 312 words long; the limit is 300.', " words long; the limit is 300.'"],
    ['Please fill in: Name of a parent or guardian, Email of a parent or guardian.', 'Email of a parent or guardian'],
    ['The email address of the parent or guardian does not look right.', 'The email address of the parent or guardian does not look right.'],
    ['The email address of the parent or guardian must be their own, not the entrant\u2019s.', 'must be their own, not the entrant'],
    ['A parent or guardian must agree: please tick their consent.', 'A parent or guardian must agree: please tick their consent.'],
    ['Please attach your proof of age: a student ID or another document that shows your date of birth.', 'Please attach your proof of age: a student ID or another document that shows your date of birth.'],
    ['Please send a JPG or PNG picture or a PDF. / That file is not what its name says. Please send a JPG or PNG picture or a PDF.', 'a JPG or PNG picture or a PDF'],
    ['Please attach your paper as a Word (.docx) or PDF file.', 'Please attach your paper as a Word (.docx) or PDF file.'],
    ['Please send a Word (.docx) or PDF file. / That file is not what its name says. Please send a Word (.docx) or PDF file.', 'a Word (.docx) or PDF file'],
    ['The file is too large (5 MB at most; a paper: 10 MB). Please email it to research@the-epoch-institute.org instead.', 'The file is too large ('],
    ['This email address is already registered, and each person may enter once. To change your entry, write to research@the-epoch-institute.org.', 'This email address is already registered, and each person may enter once.'],
    ['We found no registration under this email address. Please use the address you registered with, or write to research@the-epoch-institute.org.', 'We found no registration under this email address.'],
    ['Too many messages have come from here today. Please try again later, or write to research@the-epoch-institute.org.', 'Too many messages have come from here today.'],
    ['Your entry could not be sent. Please write to research@the-epoch-institute.org.', "'Your entry'"],
    ['Without scripts, after registering: You are registered for the Language Research Prize 2027. Your reference is LRP27-ABC123. The paper form opens on 21 January 2027, and the full paper is due on 10 February 2027.', 'You are registered for the Language Research Prize 2027. Your reference is '],
    ['Without scripts, after a paper: Your paper for the Language Research Prize 2027 has arrived, under the reference LRP27-ABC123. Finalists are announced on 18 February 2027.', 'Your paper for the Language Research Prize 2027 has arrived, under the reference '],
  ];
  for (const [, needle] of HANDLER) if (!php.includes(needle)) throw new Error('the wording list names a handler message that send.php no longer has: ' + needle);
  const MAILS = [
    ['Subject: Language Research Prize 2027: you are registered (LRP27-ABC123)', 'you are registered ('],
    ['Your registration for the Language Research Prize 2027 has reached The Epoch Institute. / Reference: LRP27-ABC123 / Category: Open / Track: Languages in contact', 'Your registration for the Language Research Prize 2027 has reached The Epoch Institute.'],
    ['What happens next / From 21 January 2027 the paper form is open at https://the-epoch-institute.org/language-research-prize#paper. Send your paper there, with this email address. / Full paper due: 10 February 2027 / Finalist interviews, held online: 16 to 17 February 2027 / Finalists announced: 18 February 2027 / Results: 21 February 2027', 'Send your paper there, with this email address.'],
    ['Judging is blind: the file you send must not contain your name.', 'Judging is blind: the file you send must not contain your name.'],
    ['If this was not you, or you wish to withdraw, write to research@the-epoch-institute.org. / The Epoch Institute / https://the-epoch-institute.org/language-research-prize', 'If this was not you, or you wish to withdraw, write to research@'],
    ['Subject: Language Research Prize 2027: your paper has arrived (LRP27-ABC123)', 'your paper has arrived ('],
    ['Your paper for the Language Research Prize 2027 has reached The Epoch Institute. / Reference, category and track as above.', 'Your paper for the Language Research Prize 2027 has reached The Epoch Institute.'],
    ['Sending another file while the form is open, until the end of 10 February 2027 (UTC), replaces this one. / What happens next: the three dates from the interviews on, and the same closing lines.', 'Sending another file while the form is open, until the end of 10 February 2027 (UTC), replaces this one.'],
  ];
  for (const [, needle] of MAILS) if (!php.includes(needle)) throw new Error('the wording list names a line of the confirmation email that send.php no longer has: ' + needle);
  const home = read('index'), hp = /<div class="home-start-banner home-season home-prize"[\s\S]*?<\/div>\n<\/div>/.exec(home), whens = [...home.matchAll(/'((?:Registration|Full papers|Results)[^']*\.)'/g)].map(m => m[1]);
  const nav = /\['prize', '\/language-research-prize', '([^']+)', '([^']+)'\]/.exec(read('shared-nav.js')), priv = read('privacy');
  const pf = /<p id="prize-forms">[\s\S]*?<\/ul>/.exec(priv), kids = /<h2 class="ref-sec-title">Children<\/h2>([\s\S]*?)<\/section>/.exec(priv);
  const note = read('scripts/whats-new.tsv').split('\n').find(l => /\|\/language-research-prize\t/.test(l));
  add('Search results and sharing', ['Title: ' + W.title, 'Description: ' + W.desc, 'The poster\u2019s description for readers who cannot see it: ' + W.alt]);
  add('The line under the schedule, by the day', Object.keys(W.stage).map(k => '(' + k + ') ' + W.stage[k]).concat(['Button: ' + W.stageGo.register, 'Button: ' + W.stageGo.paper, W.utc]));
  add('Registration form', [W.reg.h, W.reg.intro, 'Before it opens: ' + W.reg.before, 'After it closes: ' + W.reg.after, 'Labels: ' + [W.reg.name, W.reg.email, W.reg.country, W.reg.school + ' (' + W.reg.optional + ')', W.reg.category, W.reg.open, W.reg.young, W.reg.track, W.reg.paperTitle, W.reg.abstract, W.reg.id, W.reg.guardian, W.reg.gName, W.reg.gEmail].join(' / '),
    W.reg.catHint, W.reg.abstractHint + ' ' + W.reg.count, W.reg.idHint, W.reg.guardianIntro, 'Without scripts: ' + W.reg.guardianNoJs, 'Tick (guardian): ' + W.reg.consent, 'Tick (entrant): ' + W.reg.declare, 'Button: ' + W.reg.submit, 'Afterwards: ' + W.reg.doneTitle + '. ' + W.reg.doneText]);
  add('Paper form', [W.paper.h, W.paper.intro, W.paper.limits, W.paper.blind, 'Before it opens: ' + W.paper.before, 'After it closes: ' + W.paper.after, 'Labels: ' + [W.paper.email, W.paper.paperTitle, W.paper.category, W.paper.track, W.paper.file].join(' / '), W.paper.fileHint, 'Tick: ' + W.paper.declare, 'Button: ' + W.paper.submit, 'Afterwards: ' + W.paper.doneTitle + '. ' + W.paper.doneText]);
  add(W.keepH, W.keep.map(s => s.replace(/<[^>]+>/g, '')));
  add('Messages when a field is wrong (shown by the page)', Object.values(W.err).concat([W.sending]));
  add('Messages from the mail handler (send.php), when it sends a form back', HANDLER.map(h => h[0]));
  add('The automatic email to the entrant (from research@; fixed words, with a made-up reference here)', MAILS.map(m => m[0]));
  add('Home page notice, with the poster, right under the top of the page (every visitor but Kids mode, until the end of 28 February 2027)', hp ? [plain(hp[0].replace(/<span class="hp-when"[^>]*><\/span>/, '').replace(/<span class="home-season-links">[\s\S]*$/, '')), 'Second line, by the day: ' + whens.join(' / '), 'Button: ' + plain((/<a class="hero-cta"[^>]*>([\s\S]*?)<\/a>/.exec(hp[0]) || [])[1] || ''), 'Link (to ' + ((/<a class="hp-fb" href="([^"]+)"/.exec(hp[0]) || [])[1] || '?') + '): ' + plain((/<a class="hp-fb"[^>]*>([\s\S]*?)<\/a>/.exec(hp[0]) || [])[1] || '')] : ['(not in index yet)']);
  add('Menu (About), site search and What\u2019s New', [nav ? nav[1] + ': ' + nav[2] : '(not in the menu yet)', 'Search row: ' + W.title, note ? 'Release note: ' + note.split('\t')[1] : '(no release note yet)']);
  add('Privacy page: under \u201cWhat you send us\u201d', pf ? pf[0].split(/<\/p>|<\/li>/).map(plain).filter(Boolean) : ['(not in /privacy yet)']);
  add('Privacy page: \u201cChildren\u201d', kids ? [plain(kids[1])] : ['(not found)']);
  return '# Language Research Prize 2027: the wording drafted around the approved text\n\nEvery line below was written by the editor, not taken from the approved text. Dates, limits and addresses are the text\u2019s own.\n' + L.join('\n') + '\n';
}

// ── write ───────────────────────────────────────────────────────────────────────────────────────────────────────────
if (arg('wording')) { fs.writeFileSync(arg('wording'), wording()); console.log('wording: ' + arg('wording')); }
const pages = [['language-research-prize', prizePage()]]; if (hasRules) pages.push(['language-research-prize-rules', rulesPage()]);
let stale = 0;
for (const [slug, html] of pages) {
  const f = path.join(R, slug), had = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  if (CHECK) { if (had !== html) { console.log('out of date: /' + slug); stale++; } else console.log('/' + slug + ': up to date'); continue; }
  if (had !== html) fs.writeFileSync(f, html);
  console.log('/' + slug + ': ' + Math.round(html.length / 1024) + ' KB' + (had === html ? ' (unchanged)' : ''));
}
if (!hasRules) console.log('/language-research-prize-rules: not written (scripts/prize/rules-2027.html does not exist yet)');
process.exit(stale ? 1 : 0);
