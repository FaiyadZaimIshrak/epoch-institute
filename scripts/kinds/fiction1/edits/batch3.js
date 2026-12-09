// Editor's read, batch 3: a film or series is dated by its release (the writers of the first batch had dated some from
// the start of the project)
const L = require('./lib');
for (const [slug, a, b] of [['braveheart', 1995, 1995], ['schindlers-list', 1993, 1993], ['saving-private-ryan', 1998, 1998], ['chernobyl-2019-miniseries', 2019, 2019]]) {
  const E = L(slug); E.set('start', a); E.set('end', b); E.set('span', a === b ? String(a) : a + '–' + b); E.set('circa', false); E.set('endCirca', false);
  E.save('Dated by its release.');
}
