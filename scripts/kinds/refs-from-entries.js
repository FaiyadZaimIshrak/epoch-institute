// References for profiles that have none, from the works scripts/entry-sources.json holds for the profile's OWN entry
// (the books its Wikipedia article lists or cites; 29 Nov 2026). As refs-from-sections.js: the editor chooses by eye,
// only works about the subject itself.
//   node scripts/kinds/refs-from-entries.js list                 per profile without references, its entry's works, numbered
//   node scripts/kinds/refs-from-entries.js write <picks.tsv>    picks: profile name TAB numbers (1,2) or "-"
// A profile that has references is left alone; the file must still evaluate.
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '..', '..');
const [cmd, picksF] = process.argv.slice(2);
const c = {}; vm.createContext(c);
for (const f of ['shared-data.js', 'empire-profiles.js', 'encyclopedia-links.js']) vm.runInContext(fs.readFileSync(path.join(R, f), 'utf8').replace(/\b(const|let) ([A-Z_]+)\s*=/g, 'var $2 ='), c);
const S = JSON.parse(fs.readFileSync(path.join(R, 'scripts/entry-sources.json'), 'utf8'));
const slugs = new Set([...fs.readFileSync(path.join(R, 'encyclopedia-data.js'), 'utf8').matchAll(/^\s*\{slug:"([^"]+)"/gm)].map(m => m[1]));
const none = c.EMPIRES.filter(e => c.EMPIRE_PROFILES[e.name] && !(c.EMPIRE_PROFILES[e.name].references || []).length);
const worksOf = name => { const self = (c.ENC_LINKS.self || {})[name] || (slugs.has(c.toSlug(name)) ? c.toSlug(name) : ''); return (self && S[self] && S[self].w) || []; };
if (cmd === 'list') {
  for (const e of none) { const w = worksOf(e.name); if (w.length) console.log('\n== ' + e.name + '\n' + w.map((x, i) => '  ' + (i + 1) + ' ' + x).join('\n')); }
} else if (cmd === 'write') {
  const f = path.join(R, 'empire-profiles.js'); let t = fs.readFileSync(f, 'utf8'); const E = t.includes('\r\n') ? '\r\n' : '\n'; let n = 0;
  for (const l of fs.readFileSync(picksF, 'utf8').split(/\r?\n/)) {
    const [name, nums] = l.split('\t'); if (!name || name.startsWith('#') || !nums || nums.trim() === '-') continue;
    if (!none.some(e => e.name === name)) { console.log('has references or is no profile, left: ' + name); continue; }
    const w = worksOf(name), list = nums.split(',').map(x => { const b = w[+x.trim() - 1]; if (!b) throw new Error(name + ': no work ' + x); return b; });
    const at = t.indexOf(E + '  ' + JSON.stringify(name) + ': {'); if (at < 0) throw new Error('not found: ' + name);
    const end = t.indexOf(E + '  }', at + 1), a = t.indexOf('references: [', at); if (a < 0 || a > end) throw new Error('no references key: ' + name);
    const b = t.indexOf(']', a); if (t.slice(a + 13, b).trim()) throw new Error('has references: ' + name);
    t = t.slice(0, a + 13) + E + list.map(x => '    ' + JSON.stringify(x)).join(',' + E) + E + '    ' + t.slice(b); n++;
  }
  new Function(t.replace(/^\s*const /gm, 'var '));
  fs.writeFileSync(f, t); console.log(n + ' profiles given references');
} else console.log('usage: refs-from-entries.js list | write <picks.tsv>');
