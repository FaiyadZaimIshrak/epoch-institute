// Pack for the search descriptions of wave fiction2 (as fiction1/meta): each work's own words.
//   node scripts/kinds/fiction2/meta/pack.js     (run in the repository; writes batch-1.json beside this file)
const fs = require('fs'), path = require('path'), R = process.cwd();
const rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const SD = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return {EMPIRES, EMPIRE_INFO, profileSpanText}')();
const ev = (f, v) => new Function(rd(f).replace(/^\s*const /m, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return ' + v)();
const P = ev('empire-profiles.js', 'EMPIRE_PROFILES'), G = ev('empire-glance.js', 'GLANCE'), F = ev('empire-facts.js', 'EMPIRE_FACTS');
const slugs = rd('scripts/kinds/fiction2/slugs.txt').split(/\r?\n/).filter(Boolean);
const names = slugs.map(s => JSON.parse(rd('scripts/kinds/src/' + s + '.json')).name);
const plain = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#8217;/g, '’');
const out = names.map(n => {
  const e = SD.EMPIRES.find(x => x.name === n), g = G[n] || {};
  return { name: n, form: e.form, years: SD.profileSpanText(e), region: e.region, title: n, teaser: plain(SD.EMPIRE_INFO[n]), takeaways: (g.t || []).map(plain),
    didYouKnow: plain(g.dyk), events: (g.ev || []).map(x => x.join(' ')), facts: F[n] || {}, summary: plain(P[n] && P[n].summary) };
});
fs.writeFileSync(path.join(__dirname, 'batch-1.json'), JSON.stringify(out, null, 1));
console.log(out.length + ' works');
