// /discord, "The House on Discord" (Dec 2026): every room opens its panel (click, Enter, the arrow keys), the prompts
// link to pages that exist, "Which room is yours?" ends in a room, the door opens on the configured invite, nothing is
// wider than the screen, no request leaves the site, and Kids mode shows a note instead of the door and hides the
// footer's Discord link. Entry points: the home page's band and the footer's icon, nothing else (the owner, 12 Dec 2026).
const { serve, edge } = require(process.argv[2] + '/scripts/tools/lib.js'); const path = require('path'), fs = require('fs'), R = process.argv[2], out = process.argv[3];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
(async () => {
  const C = JSON.parse(read('scripts/discord.json')), page = read('discord');
  ok('the page carries the invite from scripts/discord.json, every room and channel', page.includes('href="' + C.invite + '"') && C.rooms.every(r => page.includes('id="room-' + r.id + '"') && r.channels.every(c => page.includes(c[0]))));
  ok('served, deployed, linked from the home page and the footer only (the owner, 12 Dec 2026)', /\|discord\|/.test(read('.htaccess')) && / discord /.test(read('scripts/deploy.sh')) && /class="hdsc-walk" href="\/discord"/.test(read('index')) && read('index').includes('class="hdsc-join" href="' + C.invite + '"') && /footer-discord" href="\/discord"/.test(read('shared-nav.js')) && !/\/discord/.test(read('community')) && !/href="\/discord"/.test(read('research')) && !/'\/discord', 'The Institute on Discord'\]/.test(read('shared-nav.js')));
  const srv = await serve(8849), b = await edge(), errs = [], base = 'http://localhost:8849', away = [];
  for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 820 }]) {
    const phone = vp.width < 500, ctx = await b.newContext({ viewport: vp, isMobile: phone, hasTouch: phone });
    await ctx.addInitScript("try{localStorage.setItem('epoch-consent','no');localStorage.setItem('epoch-skin','classic')}catch(e){}");
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); const V = vp.width + ': ';
    p.on('request', r => { const u = r.url(); if (!u.startsWith(base) && !u.startsWith('data:')) away.push(u); });
    await p.goto(base + '/discord', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
    const res = [];
    for (const r of C.rooms) {
      await p.click('.dsc-room[data-room="' + r.id + '"]'); await p.waitForTimeout(r.id === 'archive' || r.id === 'lounge' ? 900 : 250);
      res.push(await p.evaluate(id => ({ id, h: document.getElementById('dsc-panel-h').textContent, n: document.querySelectorAll('#dsc-panel-ch li').length, links: [...document.querySelectorAll('#dsc-prompt a')].map(a => a.getAttribute('href')), on: !!document.querySelector('.dsc-room.is-on[data-room="' + id + '"]') }), r.id));
    }
    const bad = res.filter((x, i) => x.h !== C.rooms[i].name || x.n !== C.rooms[i].channels.length || !x.on || !x.links.length);
    ok(V + 'every room opens its panel with its channels and a prompt', !bad.length, bad);
    const links = [...new Set(res.flatMap(x => x.links).filter(h => h.startsWith('/')))].map(h => h.split('#')[0]).filter(Boolean);
    const missing = links.filter(h => !fs.existsSync(path.join(R, h.replace(/^\//, ''))) && !fs.existsSync(path.join(R, h.replace(/^\//, ''), 'index')));
    ok(V + 'the prompts link to pages that exist', !missing.length, missing);
    await p.focus('.dsc-room[data-room="common"]'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
    const right = await p.evaluate(() => window.epochDiscord.state.room); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(200);
    const up = await p.evaluate(() => window.epochDiscord.state.room);
    ok(V + 'the arrow keys walk the lantern (Common Room, right: Debate Room, up: Thinking Room)', right === 'debate' && up === 'thinking', { right, up });
    for (let i = 0; i < 3; i++) { await p.click('#dsc-quiz .dsc-quiz-opts button'); await p.waitForTimeout(120); }
    const q = await p.evaluate(() => ({ room: window.epochDiscord.state.quiz, txt: (document.querySelector('.dsc-quiz-res') || {}).textContent }));
    ok(V + '"Which room is yours?" ends in a room', q.room === 'debate' && q.txt === 'The Debate Room', q);
    await p.evaluate(() => document.getElementById('door').scrollIntoView()); await p.click('#dsc-door'); await p.waitForTimeout(1000);
    const d = await p.evaluate(() => ({ open: document.querySelector('.dsc-doorway').classList.contains('is-open'), href: document.getElementById('dsc-join').getAttribute('href'), focus: document.activeElement && document.activeElement.id, wide: document.documentElement.scrollWidth - innerWidth }));
    ok(V + 'the door opens on the invite, which takes the focus; nothing wider than the screen', d.open && d.href === C.invite && d.focus === 'dsc-join' && d.wide <= 0, d);
    await p.screenshot({ path: path.join(out, 'discord-' + vp.width + '.png') });
    await p.evaluate(() => localStorage.setItem('epoch-kids', '1')); await p.goto(base + '/discord', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1000);
    const k = await p.evaluate(() => ({ door: getComputedStyle(document.querySelector('.dsc-door-wrap')).display, note: getComputedStyle(document.querySelector('.dsc-kids-note')).display, foot: [...document.querySelectorAll('footer a[href="/discord"]')].filter(a => a.offsetParent).length }));
    ok(V + 'Kids mode: a note instead of the door, no Discord link in the footer', k.door === 'none' && k.note === 'block' && k.foot === 0, k);
    await ctx.close();
  }
  ok('no request leaves the site', !away.filter(u => !/googletagmanager|google-analytics/.test(u)).length, away.slice(0, 3));
  ok('no script errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close();
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
