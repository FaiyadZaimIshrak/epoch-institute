// Packs for the empire descriptions: one JSON per batch with each empire's own words (teaser, takeaways, did you know,
// facts, key events, summary, the current title and description).   node pack.js <repo> <out dir> [per batch]
const fs = require('fs'), path = require('path');
const [R, out, per] = process.argv.slice(2); const N = +per || 24;
const rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const SD = new Function(rd('shared-data.js').replace(/^const /gm, 'var ') + ';return {EMPIRES, EMPIRE_INFO, toSlug}')();
const ev = (f, v) => new Function(rd(f).replace(/^\s*const /m, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return ' + v)();
const P = ev('empire-profiles.js', 'EMPIRE_PROFILES'), G = ev('empire-glance.js', 'GLANCE'), F = ev('empire-facts.js', 'EMPIRE_FACTS');
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\[\[e:[^|\]]*\|([^\]]*)\]\]/g, '$1').replace(/\s+/g, ' ').trim();
const emp = SD.EMPIRES.filter(e => !e.kind && e.id).filter(e => /…$/.test((rd('empire/' + SD.toSlug(e.name)).match(/name="description" content="([^"]*)/) || [])[1] || '')); fs.mkdirSync(out, { recursive: true });
const all = emp.map(e => { const slug = SD.toSlug(e.name), h = rd('empire/' + slug), p = P[e.name] || {}, g = G[e.name] || {};
  return { name: e.name, slug, region: e.region, years: h.match(/<title>[^(]*\(([^)]*)\)/)[1],
    title: h.match(/<title>([^<]*)/)[1], description: h.match(/name="description" content="([^"]*)/)[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'"),
    teaser: strip(SD.EMPIRE_INFO[e.name]), takeaways: (g.t || []).map(strip), didYouKnow: strip(g.dyk), events: (g.ev || []).map(x => strip(x[0]) + ': ' + strip(x[1])),
    facts: F[e.name] || {}, summary: strip(p.summary) }; });
for (let i = 0; i * N < all.length; i++) fs.writeFileSync(path.join(out, 'batch-' + (i + 1) + '.json'), JSON.stringify(all.slice(i * N, i * N + N), null, 1));
fs.writeFileSync(path.join(out, 'all.json'), JSON.stringify(all, null, 1));
console.log(all.length + ' empires in ' + Math.ceil(all.length / N) + ' batches');
