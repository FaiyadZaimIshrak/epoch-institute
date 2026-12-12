// Writes the hand page /discord ("The House on Discord", Dec 2026) from /weekly's head, as make-advent.js does, and from
// scripts/discord.json (the invite, the rooms and their channels). The server's rooms are drawn as the rooms of a house
// (inline SVG); each opens a panel with its channels and a prompt of the day taken from the site's own pages (the myth
// of the day, the day's event, a quotation, an essay, a daily game), so the page also leads into the site. No Discord
// widget or iframe: nothing is fetched from Discord. Kids mode (Discord is for 13 and over) shows a note, not the door.
//   node scripts/tools/make-discord.js [--check]
// It STOPS on an invite that is not discord.gg/… or discord.com/invite/…, a room without channels, or a prompt page that
// is not built. Re-run it after scripts/discord.json changes, after the head snippets change, and after a build (the day
// files' DAYS_V and the myths, essays and quotations it embeds).
const fs = require('fs'), path = require('path'), crypto = require('crypto'), R = path.join(__dirname, '..', '..');
const rd = f => fs.readFileSync(path.join(R, f), 'utf8'), has = p => fs.existsSync(path.join(R, p.replace(/^\//, '')));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const C = JSON.parse(rd('scripts/discord.json'));
if (!/^https:\/\/(discord\.gg\/[A-Za-z0-9-]+|discord\.com\/invite\/[A-Za-z0-9-]+)$/.test(C.invite)) throw new Error('discord.json: the invite must be https://discord.gg/<code> or https://discord.com/invite/<code>');
const ROOMS = C.rooms; for (const r of ROOMS) if (!r.channels || !r.channels.length) throw new Error('discord.json: room ' + r.id + ' has no channels');
const room = id => { const r = ROOMS.find(x => x.id === id); if (!r) throw new Error('discord.json: no room ' + id); return r; };

// ── the prompts of the day, embedded ─────────────────────────────────────────────────────────────────────────────
const SD = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return {EMPIRES, toSlug}')();
const MYTHS = SD.EMPIRES.filter(e => e.kind === 'myth').map(e => [e.name, '/myths/' + SD.toSlug(e.name), e.verdict, e.kids ? 1 : 0]);
for (const m of MYTHS) if (!has(m[1])) throw new Error('not built: ' + m[1]);
const ENC = new Function(rd('encyclopedia-data.js') + ';return ENCYCLOPEDIA')(), NAME = {}; for (const e of ENC) NAME[e.slug] = e.name;
const QUOTES = JSON.parse(rd('data/quotes.json')).filter(q => q.text.length >= 40 && q.text.length <= 150 && NAME[q.speaker] && has('/encyclopedia/' + q.speaker))
  .filter((q, i, a) => a.findIndex(x => x.speaker === q.speaker) === i).map(q => [q.text, NAME[q.speaker], q.speaker]).filter((q, i, a) => i % Math.max(1, Math.floor(a.length / 60)) === 0).slice(0, 60);   // sixty, spread over the pool
const ESSAYS = fs.readdirSync(path.join(R, 'scripts', 'essays')).filter(f => /^\d+-.+\.html$/.test(f)).map(f => {
  const t = (rd('scripts/essays/' + f).match(/^title:\s*(.+)$/m) || [])[1], slug = f.replace(/^\d+-/, '').replace(/\.html$/, '');
  return [t, '/essays/' + slug]; }).filter(e => e[0] && has(e[1]));
const GAMES = [['the Daily Ten', 'first-daily'], ['History Connections', 'conn'], ['the History Crossword', 'cross'], ['Who Said It?', 'said'],
  ['Where Is This Song From?', 'songq'], ['Six Degrees', 'six'], ['the Quote Cipher', 'cipher'], ['Finish the Line', 'line'], ['Whose Life?', 'whose']];
const DAYS_V = (rd('index').match(/DAYS_V = '([0-9a-f]+)'/) || [])[1]; if (!DAYS_V) throw new Error('index: no DAYS_V');
if (MYTHS.length < 50 || QUOTES.length < 30 || ESSAYS.length < 10) throw new Error('too few prompts: ' + [MYTHS.length, QUOTES.length, ESSAYS.length]);

// ── the house: rooms as buttons over a drawn cutaway (viewBox 1000 x 760) ────────────────────────────────────────
// each room: [id, x, y, w, h]; the furniture is drawn in thin gold lines, the window glows when the room is chosen
const PLAN = [['archive', 300, 92, 400, 128], ['library', 130, 232, 360, 150], ['thinking', 510, 232, 360, 150],
  ['common', 130, 394, 360, 150], ['debate', 510, 394, 360, 150], ['lounge', 130, 556, 270, 150], ['entrance', 412, 556, 176, 150], ['latenight', 600, 556, 270, 150]];
const FURN = {   // simple line drawings, relative to the room's top left
  archive: 'M40 98h70v-40h-70zM50 58v-12h50v12M140 98v-56h22v56M170 98v-48h22v48M200 98v-60h22v60M260 70a20 8 0 1 0 40 0a20 8 0 1 0 -40 0M262 74l-6 24h48l-6 -24',
  library: 'M30 128v-92h120v92M30 66h120M30 96h120M42 66v-26M52 66v-22M62 66v-28M76 96v-26M88 96v-22M100 96v-28M114 66v-24M126 96v-26M230 128v-30h70v30M240 98v-14h50v14M252 84v-10',
  thinking: 'M180 40a28 28 0 1 1 0.1 0M168 92h24M170 100h20M172 70c0 -10 16 -10 16 0M60 128v-30l30 -12l30 12v30M260 60l6 -14l6 14l14 2l-10 10l3 14l-13 -7l-13 7l3 -14l-10 -10z',
  common: 'M40 128v-36h120v36M40 92v-16h120v16M60 128v8M140 128v8M220 120h50v-26h-50zM228 94v-10h34v10M300 128v-50M290 78h20',
  debate: 'M60 128v-44h50v44M54 84h62M250 128v-44h50v44M244 84h62M150 70h60M180 70v-26M168 44h24M160 128v-30h40v30',
  lounge: 'M40 128v-34h110v34M40 94v-12a8 8 0 0 1 16 0v12M134 94v-12a8 8 0 0 1 16 0v12M190 60c10 8 10 24 0 32M204 52c16 12 16 36 0 48M218 44c22 16 22 48 0 64',
  entrance: 'M58 150v-96a30 30 0 0 1 60 0v96M88 24v-10M70 100a3 3 0 1 0 0.1 0',
  latenight: 'M60 36h90v66h-90zM105 36v66M60 69h90M128 50a14 14 0 1 0 10 22a11 11 0 1 1 -10 -22M180 60c10 8 10 24 0 32M194 52c16 12 16 36 0 48M208 44c22 16 22 48 0 64',
};
const roomSvg = PLAN.map(([id, x, y, w, h]) => { const r = room(id);
  return `<g class="dsc-room dsc-r-${id}" data-room="${id}" tabindex="0" role="button" aria-label="${esc(r.name)}: ${esc(r.line)}" transform="translate(${x} ${y})">` +
    `<rect class="dsc-wall" width="${w}" height="${h}" rx="6"/><rect class="dsc-glow" width="${w}" height="${h}" rx="6"/>` +
    `<path class="dsc-furn" d="${FURN[id]}"/>` +
    `<text class="dsc-label" x="${w / 2}" y="${h - 14}" text-anchor="middle">${esc(id === 'latenight' ? 'Late Night' : r.name.replace(/^The /, ''))}</text></g>`; }).join('\n');
const SVG = `<svg class="dsc-house" viewBox="0 0 1000 760" role="group" aria-label="The Institute's house: each room is a part of the Discord server">
<defs><linearGradient id="dsc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--dsc-sky-a)"/><stop offset="1" stop-color="var(--dsc-sky-b)"/></linearGradient>
<radialGradient id="dsc-lamp"><stop offset="0" stop-color="var(--gold)" stop-opacity=".95"/><stop offset=".45" stop-color="var(--gold)" stop-opacity=".35"/><stop offset="1" stop-color="var(--gold)" stop-opacity="0"/></radialGradient></defs>
<rect class="dsc-sky" width="1000" height="760" fill="url(#dsc-sky)"/>
<g class="dsc-stars" aria-hidden="true"><circle cx="90" cy="70" r="2"/><circle cx="170" cy="130" r="1.5"/><circle cx="860" cy="60" r="2"/><circle cx="930" cy="150" r="1.4"/><circle cx="780" cy="110" r="1.2"/><circle cx="240" cy="40" r="1.3"/></g>
<path class="dsc-roof" d="M110 226L500 30L890 226z" aria-hidden="true"/><path class="dsc-body" d="M118 226h764v486h-764z" aria-hidden="true"/>
<path class="dsc-ground" d="M0 712h1000v48h-1000z" aria-hidden="true"/><path class="dsc-chimney" d="M760 90h40v80l-40 -20z" aria-hidden="true"/>
${roomSvg}
<g class="dsc-lantern" aria-hidden="true" transform="translate(500 640)"><circle r="46" fill="url(#dsc-lamp)"/><circle class="dsc-lantern-core" r="7"/></g>
</svg>`;

// ── the page ────────────────────────────────────────────────────────────────────────────────────────────────────
const W = rd('weekly'), head0 = W.slice(0, W.indexOf('</head>'));
const T = 'The Epoch Institute on Discord', D = 'Step inside the Institute\'s Discord server: walk its rooms, from the Debate Room and the Library to the Archive, and see what each is for.';
const head = head0
  .replace(/<title>[^<]*<\/title>/, '<title>' + T + ': The House of Debate and History</title>')
  .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(D) + '">')
  .replace('<meta name="robots" content="noindex, follow">', '<meta name="robots" content="index, follow, max-image-preview:large">')
  .replace(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="https://the-epoch-institute.org/discord">')
  .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + T + '">')
  .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(D) + '">')
  .replace(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="https://the-epoch-institute.org/discord">')
  .replace(/\/images\/og\/page-games\.jpg/g, '/images/og/default.jpg')
  .replace('href="/css/weekly.css"', 'href="/css/discord.css"')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://the-epoch-institute.org/' }, { '@type': 'ListItem', position: 2, name: 'Community', item: 'https://the-epoch-institute.org/community' }, { '@type': 'ListItem', position: 3, name: 'Discord', item: 'https://the-epoch-institute.org/discord' }] },
    { '@type': 'WebPage', name: T, url: 'https://the-epoch-institute.org/discord', description: D }] }).replace(/</g, '\\u003c') + '</script>');
if (!/href="\/css\/discord\.css"/.test(head) || !/canonical" href="https:\/\/the-epoch-institute\.org\/discord"/.test(head)) throw new Error('the head of /weekly has changed: make-discord.js no longer fits it');
const chips = r => r.channels.map(c => '<li><span class="dsc-chip' + (c[2] === 'voice' ? ' is-voice' : '') + '">' + (c[2] === 'voice' ? '<span class="dsc-chip-ic" aria-hidden="true">&#128266;</span>' : '<span class="dsc-chip-ic" aria-hidden="true">#</span>') + esc(c[0]) + '</span> <span class="dsc-chip-l">' + esc(c[1]) + '</span></li>').join('');
// without scripts every room is listed in full below the house
const LIST = ROOMS.map(r => `<section class="dsc-room-text" id="room-${r.id}"><h3>${esc(r.name)}</h3><p>${esc(r.line)}</p><ul class="dsc-chips">${chips(r)}</ul></section>`).join('\n');
const QUIZ = [
  ['On a free evening you would rather…', [['argue a point', 'debate'], ['read something good', 'library'], ['wonder about why', 'thinking'], ['dig into the past', 'archive'], ['just chat', 'common']]],
  ['Which page of the Institute do you open first?', [['Great Speeches', 'debate'], ['Great Works', 'library'], ['the Research Series', 'thinking'], ['Today in History', 'archive'], ['the daily games', 'common']]],
  ['Typing or talking?', [['typing, at my own pace', ''], ['talking, out loud', 'voice']]],
];
const DATA = { invite: C.invite, rooms: ROOMS.map(r => ({ id: r.id, name: r.name, line: r.line, kind: r.kind, ch: r.channels })), myths: MYTHS, quotes: QUOTES, essays: ESSAYS, games: GAMES, daysV: DAYS_V, quiz: QUIZ };
const JS = rd('discord.js'), JSV = crypto.createHash('sha1').update(JS).digest('hex').slice(0, 8);
const body = `</head>
<body>

<main id="main" class="wk-page dsc-page ref-page" data-no-toc>
<div class="wk-wrap dsc-wrap">
<nav class="ref-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/community">Community</a></li><li aria-current="page">Discord</li></ol></nav>
<header class="ref-head dsc-head">
  <span class="hero-ornament"></span>
  <h1 class="research-title">The House on Discord</h1>
  <p class="ref-lede">The Institute keeps a house on Discord, with a room for every way of talking about the past: a debate room, a library, a thinking room, an archive and two rooms for talking aloud. Walk through it: choose a room to see its channels and what is being asked there today.</p>
</header>

<div class="dsc-stage">
  <figure class="dsc-figure">${SVG}<figcaption class="dsc-hint">Choose a room, or use the arrow keys to walk the lantern through the house.</figcaption></figure>
  <aside class="dsc-panel" id="dsc-panel" aria-live="polite">
    <p class="dsc-panel-k">Inside</p>
    <h2 class="dsc-panel-h" id="dsc-panel-h">The house</h2>
    <p class="dsc-panel-l" id="dsc-panel-l">Eight rooms, from the Entrance to the Archive in the attic. Choose one.</p>
    <ul class="dsc-chips" id="dsc-panel-ch"></ul>
    <div class="dsc-prompt" id="dsc-prompt" hidden></div>
    <button type="button" class="dsc-to-door" id="dsc-to-door">Go to the front door</button>
  </aside>
</div>

<section class="dsc-quiz" id="which-room" aria-labelledby="dsc-quiz-h">
  <h2 class="ref-sec-title" id="dsc-quiz-h">Which room is yours?</h2>
  <div class="dsc-quiz-box" id="dsc-quiz"><p class="pass-note">Three quick questions, and the house shows you your room. (This needs JavaScript.)</p></div>
</section>

<section class="dsc-door-sec" id="door" aria-labelledby="dsc-door-h">
  <h2 class="ref-sec-title" id="dsc-door-h">The front door</h2>
  <div class="dsc-door-wrap">
    <div class="dsc-doorway">
      <a class="dsc-join" id="dsc-join" href="${esc(C.invite)}" target="_blank" rel="noopener" data-ga="discord_click" data-ga-src="door">Step inside on Discord</a>
      <button type="button" class="dsc-door" id="dsc-door" aria-label="Open the door"><span class="dsc-door-leaf"><span class="dsc-knocker" aria-hidden="true"></span><span class="dsc-door-word">Open the door</span></span></button>
    </div>
    <p class="dsc-door-note">Discord opens in a new tab. When you arrive, read <b>#rules-and-guidelines</b> in the Entrance, then say hello in <b>#welcome</b>. Discord is for people aged 13 and over.</p>
  </div>
  <p class="dsc-kids-note">The Institute's Discord server is for grown-ups and teenagers (Discord is for people aged 13 and over). The <a href="/kids">Kids Corner</a> is the place for young explorers.</p>
</section>

<section class="dsc-all" aria-labelledby="dsc-all-h">
  <h2 class="ref-sec-title" id="dsc-all-h">Every room</h2>
  ${LIST}
</section>
<p class="pass-note">The server is run by the Institute's editor. The rooms and channels on this page are the server's own; nothing on this page is loaded from Discord.</p>
</div>
</main>

<script src="/shared-nav.js"></script>
<script>initNav('community');</script>
<script>window.EPOCH_DISCORD = ${JSON.stringify(DATA).replace(/</g, '\\u003c')};</script>
<script src="/discord.js?v=${JSV}"></script>
`;
const page = head + body + '</body>\n</html>\n';   // the header and footer are drawn by shared-nav.js
const out = path.join(R, 'discord');
if (process.argv.includes('--check')) { const ok = fs.existsSync(out) && fs.readFileSync(out, 'utf8') === page; console.log(ok ? '/discord up to date' : 'out of date: /discord'); process.exit(ok ? 0 : 1); }
fs.writeFileSync(out, page);
// the home page's invite card (index, aside.home-dsc) carries the same invite
{ const ip = path.join(R, 'index'), ix = fs.readFileSync(ip, 'utf8'), nx = ix.replace(/(<a class="hdsc-join" href=")[^"]*"/, (m, a) => a + C.invite + '"'); if (nx !== ix) fs.writeFileSync(ip, nx); }
console.log('/discord: ' + ROOMS.length + ' rooms, ' + MYTHS.length + ' myths, ' + QUOTES.length + ' quotations, ' + ESSAYS.length + ' essays; invite ' + C.invite);
