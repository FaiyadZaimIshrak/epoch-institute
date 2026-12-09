// The editor's changes to a draft: exact pairs, each matching once, so a change never lands where it was not meant.
//   const E = require('./lib')('slug'); E.rep('sections.facts', old, new); E.set('start', 2007); E.save();
const fs = require('fs'), path = require('path');
module.exports = slug => {
  const f = path.join(__dirname, '..', 'out', slug + '.json'), s = JSON.parse(fs.readFileSync(f, 'utf8'));
  const get = p => p.split('.').reduce((o, k) => o[k], s);
  const put = (p, v) => { const ks = p.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], s)[last] = v; };
  return {
    s,
    rep(p, a, b) { const v = typeof get(p) === 'string' ? get(p) : JSON.stringify(get(p)); const n = v.split(a).length - 1;
      if (n !== 1) throw new Error(slug + ' ' + p + ': ' + n + ' matches for ' + a.slice(0, 60));
      const nv = v.replace(a, () => b); put(p, typeof get(p) === 'string' ? nv : JSON.parse(nv)); },
    set(p, v) { put(p, v); },
    // removes one sentence (given whole) with the space that joins it to its neighbour
    cut(p, sent) { const v = get(p); for (const [a, b] of [[sent + ' ', ''], [' ' + sent, ''], ['<p>' + sent + '</p>', ''], [sent, '']]) if (v.split(a).length === 2) { put(p, v.replace(a, () => b)); return; }
      throw new Error(slug + ' ' + p + ': sentence not found once: ' + sent.slice(0, 60)); },
    save(note) { if (note) s.notes = (s.notes || []).concat('EDITOR: ' + note); fs.writeFileSync(f, JSON.stringify(s, null, 1) + '\n'); console.log('edited ' + slug); },
  };
};
