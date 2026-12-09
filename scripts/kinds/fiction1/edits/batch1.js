// Editor's read, batch 1 (9 Dec 2026)
const L = require('./lib');
{ // Les Misérables: three points were interpretive or thin (the rebels' class beside the club, an undocumented remark, a
  // narrator's half hour beside a modern quarter hour); the record of the rising stays
  const E = L('les-miserables');
  E.rep('sections.facts', '<p>In the novel the barricades are manned by the Friends of the ABC, a student club led by Enjolras, and Feuilly is the only member who is not a student. When the rebels of 1832 were identified afterwards, 66 per cent were working class, a high proportion of them construction workers, and the other 34 per cent were shopkeepers or clerks.</p>', '');
  E.rep('sections.facts', ' Of the accounts of the battle, Hugo\'s report of a remark by Wellington about the altered field was never documented.', '');
  const f = E.s.sections.facts; const i = f.indexOf('<p>The narrator says'); if (i < 0) throw new Error('narrator paragraph'); E.set('sections.facts', f.slice(0, i).trim());
  E.rep('t', 'The novel places a student club at the barricades of 1832, while the rebels identified afterwards were mostly working class.', 'The novel keeps to the record of the rising: Lamarque\'s death from cholera on 1 June 1832, the suspicion of poisoned wells and the fighting of 5 and 6 June.');
  E.save('Fact & Fiction cut to its sound points; takeaway 3 rewritten from them.');
}
{ // A Tale of Two Cities: the third takeaway rested on the pack's silence about the families
  const E = L('a-tale-of-two-cities');
  E.rep('t', 'The Bastille, the Terror and the guillotine in its pages belong to the real history; the Manette, Darnay and Defarge households are the novel\'s own cast.', 'Its Bastille and its Terror follow the record, set around the story of the Manette and Darnay families.');
  E.save('Takeaway 3 no longer claims the families are invented (no source says so).');
}
{ // 300: the film is known by its release of 2007; a sentence spoke of the Institute's pages
  const E = L('300-2006-film');
  E.set('name', '300 (film)'); E.set('start', 2007); E.set('end', 2007); E.set('span', '2007'); E.set('circa', false); E.set('endCirca', false);
  E.rep('sections.facts', ' The Institute\'s pages describe him as a local man who sought a reward.', ' In the historical account he was a local man who sought a reward.');
  E.save('Named 300 (film), dated by its release in 2007.');
}
