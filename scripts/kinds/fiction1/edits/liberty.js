// Editor: Liberty Leading the People. Fact & Fiction kept to what the article states; the writer's own links (the
// fighters' classes beside the pack's account, the barricade count) and an argument from silence taken out.
const fs = require('fs'), f = require('path').join(__dirname, '..', 'out', 'liberty-leading-the-people.json');
const s = JSON.parse(fs.readFileSync(f, 'utf8'));
s.sections.facts = '<p>The painting is sometimes mistaken for a picture of the French Revolution of 1789. It commemorates the July Revolution of 1830, which toppled Charles X; the Phrygian cap that Liberty wears had come to symbolise liberty during the first Revolution, which is part of the confusion.</p>' +
  '<p>Liberty herself is an allegory, which Delacroix depicted as both a goddess-figure and a robust woman of the people. Delacroix was not among the fighters: in his letter of 21 October 1830 he wrote that, if he had not fought for his country, he would at least paint for her. The man in the top hat has often been called a self-portrait, but modern art historians refute that. Étienne Arago and Frédéric Villot have been proposed as the model, with no firm consensus, and several of the figures are probably borrowed from a print by the illustrator Nicolas Charlet.</p>';
s.notes = (s.notes || []).concat('EDITOR: Fact & Fiction cut to the article\'s own points (no inferred links, no argument from silence).');
fs.writeFileSync(f, JSON.stringify(s, null, 1) + '\n'); console.log('edited');
