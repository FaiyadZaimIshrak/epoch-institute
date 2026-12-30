// What will readers look for in the coming weeks, and is the page ready? (30 Dec 2026: after 16 December the pages that
// gained searches were dated ones: Coventry Carol and Yalda Night for their feasts, the Wright Flyer on 17 December, the
// Commonwealth of Independent States in the week it was founded.)
//   node scripts/tools/coming-up.js [--days=75] [--from=yyyy-mm-dd] [--top=120] [--places] [--tsv=<file>] [--wave=<file>]
// (--places also lists the countries, cities and peoples that event titles name; they are left out by default)
// For every day of the window it gathers the subjects the site ties to that date:
//   - the events of the day page (data/days/<mm-dd>.json): the entries an event's title names (else its first link);
//   - the people born and died that day (scripts/day-people.tsv);
//   - the festivals of the month (scripts/months.tsv "fest") and the songs sung for them ("song": the song's page);
//   - the round anniversaries of data/now.json, which mark a subject as "round" (100, 50, 25 years).
// Subjects are ranked by how widely known they are (Wikipedia language editions of the entry's confirmed article,
// scripts/entry-wikidata.tsv; a round anniversary counts half as much again) and each is listed with what its page
// has: the longer text (scripts/entry-more), a title that says what it is (read from the built page), a picture,
// sources, and the state the longer-text ledger gives it (thin: its article is too short; held).
// --wave writes the slugs that lack only the longer text and have a confirmed article that is not thin: the list for
// scripts/entries/more-list.js. Nothing is written inside the pages; it reads the last build. Run it once a month.
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(R, f), 'utf8'), rows = f => read(f).split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')).map(l => l.split('\t'));
const opt = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const ALL = process.argv.includes('--places'), DAYS = +opt('days', 75), TOP = +opt('top', 120), TSV = opt('tsv', ''), WAVE = opt('wave', '');
const start = opt('from', '') ? Date.parse(opt('from', '') + 'T00:00:00Z') : Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
const E = new Function(read('encyclopedia-data.js') + ';return ENCYCLOPEDIA')(), ent = new Map(E.map(e => [e.slug, e]));
const wd = new Map(); for (const c of rows('scripts/entry-wikidata.tsv')) wd.set(c[0], { title: c[1], scope: c[4], n: +c[6] || 0 });
const ledger = new Map(); for (const c of rows('scripts/entries/more-ledger.tsv')) ledger.set(c[0], c[3] || '');
const more = require('../entries/more-store').readAll();
let src = {}; try { src = JSON.parse(read('scripts/entry-sources.json')); } catch (e) {}
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const labelled = slug => { try { const fd = fs.openSync(path.join(R, 'encyclopedia', slug), 'r'), b = Buffer.alloc(1800); fs.readSync(fd, b, 0, 1800, 0); fs.closeSync(fd); const t = (b.toString('utf8').match(/<title>([^<]*)/) || [])[1] || ''; return !/ — Encyclopedia — The Epoch Institute$/.test(t); } catch (e) { return null; } };
const round = new Map(); try { for (const a of JSON.parse(read('data/now.json')).a) { const m = a[4].match(/^\/encyclopedia\/(.+)$/); round.set(a[0] + '|' + (m ? m[1] : a[3]), a[1]); } } catch (e) {}
const fests = {}, fsongs = {}; for (const [mo, kind, list] of rows('scripts/months.tsv')) (kind === 'fest' ? fests : fsongs)[mo] = (list || '').split(',').map(s => s.trim()).filter(Boolean);
const people = {}; for (const [k, bd, y, slug] of rows('scripts/day-people.tsv')) (people[k] = people[k] || []).push([bd, +y, slug]);
const subj = new Map();   // slug -> {why: [..], first: date, score}
// a country or city named in an event's title is not what the day is searched for: the event, person, work or feast is
const PLACES = /^(?:place|polity|state|region|people|language|organisation|organization|institution)$/;
const add = (slug, iso, why, boost) => {
  if (!ent.has(slug) || (!ALL && PLACES.test(ent.get(slug).type || ''))) return; const w = wd.get(slug), n = w ? w.n : 0;
  const o = subj.get(slug) || { slug, first: iso, why: [], n, score: 0 }; o.why.push(iso.slice(5) + ' ' + why); o.score = Math.max(o.score, n * (boost || 1)); subj.set(slug, o);
};
const seenMonth = new Set();
for (let i = 0; i < DAYS; i++) {
  const d = new Date(start + i * 864e5), Y = d.getUTCFullYear(), mo = String(d.getUTCMonth() + 1).padStart(2, '0'), k = mo + '-' + String(d.getUTCDate()).padStart(2, '0'), iso = d.toISOString().slice(0, 10);
  if (!seenMonth.has(mo)) { seenMonth.add(mo); for (const s of fests[mo] || []) add(s, iso, 'festival of the month', 1.5); }
  let day; try { day = JSON.parse(read('data/days/' + k + '.json')); } catch (e) { continue; }
  for (const ev of day.events || []) {
    const links = (ev.links || []).map(l => Array.isArray(l) ? l[0] : l).map(s => String(s).replace(/^\/encyclopedia\//, '')).filter(s => ent.has(s));
    const t = fold(ev.title || ''), own = links.filter(s => t.includes(fold(ent.get(s).name)) || (ent.get(s).aka || []).some(a => a.length > 3 && t.includes(fold(a))));
    const age = ev.year < 0 ? Y - ev.year - 1 : Y - ev.year, r = age >= 20 && (age % 100 === 0 || age % 50 === 0 || (age % 25 === 0 && age <= 300) || (age % 10 === 0 && age < 100));
    for (const s of (own.length ? own : links.slice(0, 1))) add(s, iso, (r ? age + ' years: ' : '') + (ev.yearDisplay || ev.year), r ? 1.5 : 1);
  }
  for (const [bd, y, slug] of people[k] || []) { const age = Y - y, r = age >= 20 && (age % 100 === 0 || age % 50 === 0 || (age % 25 === 0 && age <= 300)); add(slug, iso, (bd === 'b' ? 'born ' : 'died ') + y + (r ? ' (' + age + ' years)' : ''), r ? 1.5 : 0.6); }
}
const list = [...subj.values()].sort((a, b) => b.score - a.score || (a.first < b.first ? -1 : 1)).slice(0, TOP);
const lines = [], wave = [];
for (const o of list) {
  const e = ent.get(o.slug), w = wd.get(o.slug), led = ledger.get(o.slug) || '', living = e.type === 'person' && /^(?:b\.|born)\s/.test(e.dates || '');
  const has = { longer: !!more[o.slug], label: labelled(o.slug), picture: !!e.img, sources: !!(src[o.slug] && src[o.slug].w && src[o.slug].w.length), article: !!(w && w.title) };
  const lacks = []; if (!has.longer) lacks.push('longer text' + (led === 'thin' ? ' (article too short)' : led === 'held' ? ' (held)' : !has.article ? ' (no confirmed article)' : living ? ' (a living person)' : ''));
  if (has.label === false) lacks.push('title label'); if (!has.picture) lacks.push('picture'); if (!has.sources) lacks.push('sources');
  if (!has.longer && has.article && w.scope === 'same' && led !== 'thin' && led !== 'held' && !living) wave.push(o.slug + '\t' + w.title);
  lines.push([o.first, o.slug, e.name, o.n, o.why.slice(0, 3).join('; '), lacks.join(', ') || '-']);
}
const day0 = new Date(start).toISOString().slice(0, 10), day1 = new Date(start + (DAYS - 1) * 864e5).toISOString().slice(0, 10);
console.log('Coming up, ' + day0 + ' to ' + day1 + ': ' + subj.size + ' dated subjects, the ' + list.length + ' best known below.\n');
const count = f => lines.filter(f).length;
console.log('lacking the longer text: ' + count(l => /longer text/.test(l[5])) + ' (' + wave.length + ' could be written: a confirmed article that is not thin)');
console.log('lacking a title label: ' + count(l => /title label/.test(l[5])) + ' | a picture: ' + count(l => /picture/.test(l[5])) + ' | sources: ' + count(l => /sources/.test(l[5])) + '\n');
for (const l of lines) console.log(l[0].slice(5) + '  ' + l[2].slice(0, 38).padEnd(38) + ' ' + String(l[3]).padStart(4) + '  ' + l[5].padEnd(44).slice(0, 60) + '  ' + l[4].slice(0, 70));
if (TSV) { fs.writeFileSync(TSV, 'first date\tslug\tname\teditions\twhy\tlacks\n' + lines.map(l => l.join('\t')).join('\n') + '\n'); console.error('written ' + TSV); }
if (WAVE) { fs.writeFileSync(WAVE, wave.join('\n') + '\n'); console.error('written ' + WAVE + ' (' + wave.length + ' entries)'); }
