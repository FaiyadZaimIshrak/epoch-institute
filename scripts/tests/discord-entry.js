// The Institute on Discord (12 Dec 2026; the built files, no browser). The owner's wish: one invite card on the home page
// (under the globe) and the icon in the footer, both linking the server's permanent invite, hidden in Kids mode; the
// /discord page ("the House on Discord", shipped and removed the same day) answers 301 to the home page.
const fs = require('fs'), path = require('path'), R = process.argv[2];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const index = read('index'), nav = read('shared-nav.js'), css = read('shared.css'), ht = read('.htaccess');
const home = (index.match(/<a class="hdsc-join" href="([^"]+)"/) || [])[1], foot = (nav.match(/<a class="footer-social-link footer-discord" href="([^"]+)"/) || [])[1];
ok('the home card and the footer icon link the same discord.gg invite', /^https:\/\/discord\.gg\/[A-Za-z0-9]+$/.test(home || '') && home === foot, [home, foot]);
// front-door round (21 Dec 2026): the globe fills the top of the page, so the card stands once, after the day's content
const low = index.indexOf('class="home-dsc home-dsc-low"');
ok('the card stands once, below the games and the pictures, before the letter', low > index.indexOf('id="home-discover"') && low < index.indexOf('id="newsletter-section"') && (index.match(/class="hdsc-join"/g) || []).length === 1 && (index.match(/<aside class="home-dsc/g) || []).length === 1);
ok('both open in a new tab and are hidden in Kids mode', /hdsc-join[^>]*target="_blank" rel="noopener"/.test(index) && /footer-discord[^>]*target="_blank" rel="noopener"/.test(nav) && /\[data-kids="1"\] \.home-dsc, \[data-kids="1"\] \.footer-discord \{ display: none; \}/.test(css));
ok('the /discord page is gone and its address answers 301 to the home page', !fs.existsSync(path.join(R, 'discord')) && /RewriteRule \^discord\$ \/ \[R=301,L\]/.test(ht) && !/\|discord\|/.test(ht) && !/ discord /.test(read('scripts/deploy.sh')));
const left = ['index', 'community', 'research', 'new', 'now', 'privacy', 'search-pages.js', 'sitemaps/pages.xml', 'llms.txt', 'shared-nav.js'].filter(f => /(href="|https:\/\/the-epoch-institute\.org)\/discord\b|"\/discord"/.test(read(f)));
ok('no page, list or sitemap still names /discord', !left.length, left);
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
