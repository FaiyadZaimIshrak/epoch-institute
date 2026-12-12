// The weekly social kit (Dec 2026): seven ready-to-post Facebook and Instagram posts for the week from a Monday, made
// only of what the site already holds (its posters, its anniversaries, myths, lives, songs, country histories and the
// latest release note), written OUTSIDE the repository for the owner to post by hand (nothing is posted automatically).
//   node scripts/social/make-kit.js [--week=yyyy-mm-dd] [--out=<folder>]   (default: next Monday; Documents\epoch-social)
// For each day: <n>-<what>-facebook.jpg (the 1200 x 630 poster), <n>-<what>-instagram.jpg (1080 x 1080, drawn in headless
// Edge from the poster: EPOCH_PW = a folder with playwright-core), and in posts.md the captions with links tagged for
// Analytics (utm_source=facebook|instagram, utm_medium=social, utm_campaign=kit-<monday>). discord.md holds the week's
// question, ready to paste into the Debate Room. docs/SOCIAL.md says how the kit is used.
const fs = require('fs'), path = require('path'), os = require('os'), R = path.join(__dirname, '..', '..');
const rd = f => fs.readFileSync(path.join(R, f), 'utf8'), has = f => fs.existsSync(path.join(R, f));
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const SITE = 'https://the-epoch-institute.org';
const day0 = (() => { if (arg('week')) return new Date(arg('week') + 'T00:00:00Z'); const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7)); return d; })();
if (day0.getUTCDay() !== 1) throw new Error('--week must be a Monday');
const WEEK = day0.toISOString().slice(0, 10), OUT = arg('out') || path.join(os.homedir(), 'Documents', 'epoch-social', WEEK);
fs.mkdirSync(OUT, { recursive: true });
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const dayOf = i => { const d = new Date(day0); d.setUTCDate(d.getUTCDate() + i); return d; };
const nice = d => d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()].replace(/^./, c => c.toUpperCase());
const link = (p, src) => { const h = p.indexOf('#'), base = h >= 0 ? p.slice(0, h) : p, hash = h >= 0 ? p.slice(h) : '';   // the tags before any #
  return SITE + base + (base.includes('?') ? '&' : '?') + 'utm_source=' + src + '&utm_medium=social&utm_campaign=kit-' + WEEK + hash; };
const wk = Math.floor(day0.getTime() / 864e5 / 7);
const SD = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return {EMPIRES, toSlug}')();
const FA = new Function(rd('empire-facts.js').replace(/^\s*const /m, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return EMPIRE_FACTS')();
const MQ = new Function(rd('scripts/myth-links.js') + ';return MYTH_Q')();
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const posts = [];
function post(n, what, title, poster, page, fb, ig) {
  if (!has(poster)) throw new Error('no poster ' + poster);
  posts.push({ n, what, title, poster, page, fb, ig, day: nice(dayOf(n - 1)) });
}

// 1. Monday: the week's roundest anniversary (data/now.json, the site's own list)
const NOW = JSON.parse(rd('data/now.json')).a.filter(a => { const t = Date.parse(a[0] + 'T00:00:00Z'); return t >= day0.getTime() && t < day0.getTime() + 7 * 864e5 && a[5] === 'e'; });
NOW.sort((a, b) => (b[1] % 100 === 0) - (a[1] % 100 === 0) || b[6] - a[6] || b[1] - a[1]);
const an = NOW[0]; if (!an) throw new Error('no anniversary in the week of ' + WEEK);
const anD = new Date(an[0] + 'T00:00:00Z'), anPage = '/today-in-history/' + MONTHS[anD.getUTCMonth()] + '-' + anD.getUTCDate();
post(1, 'anniversary', an[3], 'images/og/day-' + MONTHS[anD.getUTCMonth()] + '-' + anD.getUTCDate() + '.jpg', anPage,
  an[1] + ' years ago this week, on ' + nice(anD) + ' ' + an[2].replace(/ CE$/, '') + ': ' + an[3] + '.\n\nWhat else happened that day, who was born and who died:',
  an[1] + ' years ago this week: ' + an[3] + ' (' + nice(anD) + ' ' + an[2].replace(/ CE$/, '') + ').\n\nThe whole day in history is on our site, link in bio.');

// 2. Tuesday: a myth, as its question (only the claims marked for every reader, never the hateful forgeries)
const MY = SD.EMPIRES.filter(e => e.kind === 'myth' && e.kids && MQ[e.name]); const my = MY[wk % MY.length], mySlug = SD.toSlug(my.name);
const ans = { 'True': 'Yes', 'Mostly true': 'Mostly', 'Mixed': 'Partly', 'Unproven': 'Not proven', 'Mostly false': 'Mostly not', 'False': 'No' }[my.verdict];
const why = strip((FA[my.name] || {}).verdict).replace(/^(True|Mostly true|Mixed|Unproven|Mostly false|False)[.:]\s*/, '');
post(2, 'myth', MQ[my.name], 'images/og/' + mySlug + '.jpg', '/myths/' + mySlug,
  MQ[my.name] + '\n\n' + ans + '. ' + why + '\n\nHow the story began, and how it lives on:',
  MQ[my.name] + '\n\n' + ans + '. ' + why + '\n\nThe full story is in Myths and Conspiracies on our site, link in bio.');

// 3. Wednesday: the daily games
post(3, 'games', 'True or False?', 'images/og/page-games.jpg', '/games#truth',
  'Five claims about the past, the same for everyone today: which are true and which are myths? Share your score in the comments.',
  'Five claims about the past every day: true, or a myth? Play True or False? and the other daily games on our site, link in bio.');

// 4. Thursday: a great life (a life profile with its own poster)
const LI = SD.EMPIRES.filter(e => e.kind === 'life' && has('images/og/' + SD.toSlug(e.name) + '.jpg')); const li = LI[(wk * 7) % LI.length];
const INFO = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return EMPIRE_INFO')();
const first = t => (strip(t).match(/^.+?[a-z0-9)]{2}[.!?](?=\s|$)/) || [strip(t)])[0];
const liT = first(INFO[li.name] || '');
post(4, 'life', li.name, 'images/og/' + SD.toSlug(li.name) + '.jpg', '/life/' + SD.toSlug(li.name),
  liT + ' The rise, the deeds, the critics and the legacy, told in full:',
  liT + '\n\nThe whole life is on our site, link in bio.');

// 5. Friday: the Song of the Day of that Friday (data/days)
const fr = dayOf(4), frK = ('0' + (fr.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + fr.getUTCDate()).slice(-2), so = JSON.parse(rd('data/days/' + frK + '.json')).song;
if (!so) throw new Error('no song of the day for ' + frK);
post(5, 'song', so[1], 'images/og/song-' + so[0] + '.jpg', '/songs/' + so[0],
  'A song from history: ' + so[1] + ' (' + so[3] + '). ' + (so[4] || '') + '\n\nIts story, its words and a performance:',
  'A song from history: ' + so[1] + ' (' + so[3] + ').\n\n' + (so[4] || '') + '\n\nIts story and a performance are on our site, link in bio.');

// 6. Saturday: a country's history on its globe (the country histories with a poster)
const CT = fs.readdirSync(path.join(R, 'images', 'og')).filter(f => /^country-.+\.jpg$/.test(f)).sort(); const ct = CT[(wk * 11) % CT.length], ctSlug = ct.replace(/^country-|\.jpg$/g, '');
const ctName = ((rd('countries/' + ctSlug).match(/<h1[^>]*>([^<]+)<\/h1>/) || [])[1] || ctSlug).replace(/&amp;/g, '&');
post(6, 'country', ctName, 'images/og/' + ct, '/countries/' + ctSlug,
  'Every state that ever stood where ' + ctName.replace(/^(A )?History of /, '') + ' is today, on one globe and one timeline:',
  'Every state that ever stood on this land, on one globe.\n\nThe whole history is on our site, link in bio.');

// 7. Sunday: the latest feature note (scripts/whats-new.tsv)
const WN = rd('scripts/whats-new.tsv').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('\t')).filter(c => c[4] === 'feature')[0];
const wnLink = ((WN[3] || '').split(' ; ')[0] || '').split('|')[1] || '/new';
post(7, 'new', WN[1], 'images/og/default.jpg', wnLink,
  'New at the Institute: ' + WN[1] + '. ' + first(WN[2]) + ' See it here:', 'New at the Institute: ' + WN[1] + '.\n\n' + first(WN[2]) + '\n\nLink in bio.');

// the pictures: the poster as it is for Facebook, a square for Instagram
(async () => {
  for (const p of posts) fs.copyFileSync(path.join(R, p.poster), path.join(OUT, p.n + '-' + p.what + '-facebook.jpg'));
  let squares = false;
  try {
    const pw = require(path.join(process.env.EPOCH_PW || path.join(process.env.LOCALAPPDATA || '', 'epoch-tools', 'pw'), 'node_modules', 'playwright-core'));
    const b = await pw.chromium.launch({ channel: 'msedge' }), pg = await b.newPage({ viewport: { width: 1080, height: 1080 } });
    for (const p of posts) {
      const img = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(R, p.poster)).toString('base64');
      await pg.setContent('<html><body style="margin:0;width:1080px;height:1080px;background:#0b0c10;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Georgia,serif">' +
        '<div style="color:#c9a84c;letter-spacing:.18em;font-size:30px;margin-bottom:40px">THE EPOCH INSTITUTE</div><img src="' + img + '" style="width:1020px;height:auto;border-radius:12px">' +
        '<div style="color:#e8e2d4;font-size:34px;margin-top:44px;padding:0 60px;text-align:center;line-height:1.3">' + p.title.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '</div></body></html>');
      await pg.screenshot({ path: path.join(OUT, p.n + '-' + p.what + '-instagram.jpg'), type: 'jpeg', quality: 88 });
    }
    await b.close(); squares = true;
  } catch (e) { console.log('no squares for Instagram (' + e.message.split('\n')[0] + '): set EPOCH_PW to a folder with playwright-core'); }
  const md = ['# The Epoch Institute: social kit for the week of ' + nice(day0) + ' ' + day0.getUTCFullYear(), '',
    'Post one a day. The pictures are in this folder; the links carry tags so that Analytics shows what each post brought.', '']
    .concat(posts.flatMap(p => ['## ' + p.n + '. ' + p.day + ': ' + p.title, '', '**Facebook** (' + p.n + '-' + p.what + '-facebook.jpg)', '', p.fb, link(p.page, 'facebook'), '',
      '**Instagram** (' + p.n + '-' + p.what + '-instagram.jpg' + (squares ? '' : ', not drawn') + ')', '', p.ig, '', 'Link for the bio this day: ' + link(p.page, 'instagram'), '']));
  fs.writeFileSync(path.join(OUT, 'posts.md'), md.join('\n'));
  fs.writeFileSync(path.join(OUT, 'discord.md'), '**Question of the week** (for #controversial-questions)\n\n' + MQ[my.name] + '\n\nArgue it here, then read the verdict: ' + link('/myths/' + mySlug, 'discord') + '\n');
  console.log('social kit for the week of ' + WEEK + ': ' + posts.length + ' posts' + (squares ? ' with squares' : '') + ' in ' + OUT);
})();
