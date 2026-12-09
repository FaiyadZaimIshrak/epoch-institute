// Editor's read, batch 4 (9 Dec 2026): points that needed the writer's own link, a review's claim taken for the film's,
// and sentences that spoke of the Institute's pages as a source
const L = require('./lib');
{ const E = L('kingdom-manga');
  const f = E.s.sections.facts, i = f.indexOf('In the manga Lü Buwei gives his own fiancée'); const j = f.indexOf('</p>', i);
  if (i < 0) throw new Error('fiancee'); const para0 = f.lastIndexOf('<p>', i);
  // the whole point (its two halves stand in one paragraph)
  E.set('sections.facts', i - para0 === 3 ? f.slice(0, para0) + f.slice(j + 4) : f.slice(0, i).trimEnd() + f.slice(j));
  E.save('The fiancée/concubine pairing dropped as weak.'); }
{ const E = L('pocahontas-1995-film'); E.cut('sections.facts', 'The film shows Jamestown near mountains, though it lay in the Tidewater region.'); E.save('Mountains point dropped (hedged in its source).'); }
{ const E = L('the-admiral-roaring-currents');
  E.cut('sections.facts', 'The film has General Bae Seol burn the last turtle ship and die in an attempt to kill Yi.');
  E.rep('sections.legacy', 'The film brought the story of the Battle of Myeongnyang, which the Institute\'s entries record as a victory that Japanese historians of the imperial era and of today have generally called decisive, to the largest cinema audience in the country.', 'The film brought the story of the Battle of Myeongnyang to the largest cinema audience in the country.');
  E.save('Bae Seol point dropped (the two names were taken as one man by inference); legacy no longer speaks of the Institute\'s entries.'); }
{ const E = L('the-last-emperor');
  E.cut('sections.facts', 'Roger Ebert\'s review of the film gives the Forbidden City as containing 9,999 rooms.');
  E.cut('sections.facts', 'The Institute\'s entry on the palace says the common claim of 9,999 rooms is a myth not supported by survey evidence, and counts 980 surviving buildings with 8,886 bays of rooms.');
  E.save('The 9,999 rooms point dropped: a review\'s claim, not the film\'s.'); }
{ const E = L('the-mission-1986-film');
  E.rep('sections.legacy', 'and the story of the reductions has continued to be romanticised, as in this film.', 'and the story of the reductions has continued to be romanticised, this film among the tellings that do so.');
  E.save(); }
{ const E = L('war-and-peace');
  E.rep('sections.history', 'more than 250,000 troops fought and at least 70,000 were killed or wounded.', 'more than 250,000 troops fought and tens of thousands were killed or wounded.');
  E.save('Borodino\'s losses given as a number only in Fact & Fiction (the pack has 68,000 and 70,000).'); }
{ const E = L('napoleon-crossing-the-alps');
  E.rep('sections.history', 'According to the Institute\'s account of the pass, he crossed', 'He crossed');
  E.cut('sections.facts', 'The Institute\'s account of Marengo agrees that he crossed on a mule.');
  E.rep('sections.facts', 'Hannibal\'s name fits the record in one respect: the Institute\'s account has him cross the Alps in 218 BCE with a Carthaginian army and war elephants.', 'Hannibal did cross the Alps, in 218 BCE, with a Carthaginian army and war elephants.');
  E.save('No sentence speaks of the Institute\'s account.'); }
