// Editor's read, batch 2 (9 Dec 2026)
const L = require('./lib');
{ const E = L('henry-v-play');
  E.rep('sections.facts', 'Around 6,000 French fighting men killed.', 'About 6,000 French fighting men were killed.');
  // a siege that was hard and a town that then surrendered on terms do not contradict each other
  const f = E.s.sections.facts, a = f.indexOf('<p>In the play the English, beaten back at first'), b = f.indexOf('</p>', a) + 4;
  if (a < 0) throw new Error('harfleur'); E.set('sections.facts', f.slice(0, a) + f.slice(b));
  E.save('Harfleur point dropped (no contradiction); a sentence fragment mended.'); }
{ const E = L('the-third-of-may-1808');
  // Danto's reading beside the commission's sentence was an interpretation of the editor's kind, not one fact
  const f = E.s.sections.facts, a = f.indexOf('<p>The painting also sets the victims'), b = f.indexOf('</p>', a) + 4;
  if (a < 0) throw new Error('danto'); E.set('sections.facts', f.slice(0, a) + f.slice(b));
  E.save('The Danto/commission pairing dropped.'); }
{ const E = L('the-three-musketeers');
  E.rep('sections.facts', 'The real d\'Artagnan was born about 1611, so he was about fourteen that year, and he went to Paris in the 1630s.', 'The real d\'Artagnan was born about 1611 and went to Paris in the 1630s.');
  E.rep('summary', 'who was in fact a musketeer only after the 1630s', 'who in fact joined the Musketeers only in the 1630s');
  E.save('No age worked out from a birth year; summary aligned with the facts.'); }
