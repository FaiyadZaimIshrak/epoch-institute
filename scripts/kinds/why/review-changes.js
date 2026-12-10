// review-changes.js <work folder>: every score change the writers proposed (out/<n>.json "change"), with the profile's
// current score, the proposal and the reason; for Longevity also the profile's span in years and the median Longevity of
// the profiles of a similar span, so the editor decides on one scale. The editor writes the accepted ones in changes.tsv.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..', '..', '..'), work = process.argv[2];
const c = { document: { addEventListener() {} }, window: {} }; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(R, 'shared-data.js'), 'utf8') + ';this.E=EMPIRES;this.ps=profileSpan', c);
vm.runInContext(fs.readFileSync(path.join(R, 'epoch-stats.js'), 'utf8').split('// ── Renderer')[0] + ';this.S=EMPIRE_STATS_BY_NAME', c);
const span = n => { const e = c.E.find(x => x.name === n); if (!e) return null; const s = c.ps(e); return s[1] - s[0]; };
const all = Object.keys(c.S).map(n => [span(n), c.S[n].stats.institutionalLongevity]).filter(x => x[0] != null);
const med = y => { const v = all.filter(x => Math.abs(x[0] - y) <= Math.max(40, y * 0.2)).map(x => x[1]).sort((a, b) => a - b); return v.length ? v[v.length >> 1] + ' (of ' + v.length + ')' : '-'; };
const list = fs.readFileSync(path.join(work, 'list.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t'));
for (const [n, name] of list) {
  const f = path.join(work, 'out', n + '.json'); if (!fs.existsSync(f)) continue;
  const o = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const [k, [v, why]] of Object.entries(o.change || {})) {
    let extra = '';
    if (k === 'institutionalLongevity') { const y = span(name); extra = ' [span ' + y + ' years; median at that span ' + med(y) + ']'; }
    console.log(name + '\t' + k + '\t' + c.S[name].stats[k] + ' -> ' + v + extra + '\n    ' + why + '\n    now: ' + o.why[k]);
  }
}
