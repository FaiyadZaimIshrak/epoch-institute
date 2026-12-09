// Editor's read, batch 5 (9 Dec 2026): sentences that spoke of "the Institute's pages" now state the history plainly;
// points that compared an argument, a theme or a juxtaposition, not one fact, are taken out
const L = require('./lib');
const R = (slug, pairs, note) => { const E = L(slug); for (const [p, a, b] of pairs) b === null ? E.cut(p, a) : E.rep(p, a, b); E.save(note); };
R('gandhi-1982-film', [
  ['sections.facts', 'The Institute\'s page on Gandhi records that he was thrown off the train', 'In the record he was thrown off the train'],
  ['sections.facts', 'The Institute\'s pages record that Jinnah opposed', 'In the record Jinnah opposed']], 'No sentence speaks of the Institute\'s pages.');
R('half-of-a-yellow-sun', [
  ['sections.facts', 'In 1966, according to the Institute\'s record, a pogrom', 'In 1966 a pogrom'],
  ['sections.facts', 'In the novel the professor Odenigbo argues that "the white man created Nigeria" and that a pan-Igbo identity existed before colonisation.', null],
  ['sections.facts', 'Nigeria\'s name was coined on 8 January 1897 by the British journalist Flora Shaw, and its present shape came in 1914 with the merging of the northern and southern protectorates, which supports the first claim.', null],
  ['sections.facts', 'But the Institute\'s page on the Igbo says that before the 20th century Igbo was not a single identity: the communities were decentralised, and the unitary name grew up in the era of decolonisation and civil war.', null],
  ['sections.facts', 'Odenigbo\'s view is a character\'s argument in a debate, and the novel does not present it as the author\'s settled finding.', null]], 'The point on Odenigbo\'s argument dropped (an argument, not a fact).');
R('henry-v-play', [['sections.legacy', 'which the Institute\'s account ties to the St Crispin\'s Day speech', 'remembered through the St Crispin\'s Day speech']]);
R('kingdom-of-heaven-film', [
  ['sections.facts', 'The Institute\'s pages give him as the youngest son', 'He was the youngest son'],
  ['sections.facts', 'The Institute\'s pages record that he led his army', 'In the record he led his army'],
  ['sections.legacy', 'The Institute\'s pages on the real history record that Saladin was shaped for later readers by Lessing\'s play Nathan the Wise and Walter Scott\'s The Talisman, and the film\'s Saladin belongs to that long tradition of a generous and respected adversary.', null]], 'The legacy bridge to Lessing and Scott dropped (the writer\'s own link).');
R('nabucco', [['sections.facts', 'and the Institute\'s account of Nebuchadnezzar notes that the story', 'and the story']]);
R('the-admiral-roaring-currents', [['sections.facts', 'In the battle as the Institute\'s entry tells it, Yi\'s flagship', 'In the battle Yi\'s flagship']]);
R('the-last-emperor', [['sections.legacy', ', and the Institute\'s page on the palace names it as the first feature authorised', '; it was the first feature authorised']]);
R('ponniyin-selvan', [
  ['sections.facts', 'The novel and the record differ over Sri Lanka.', null],
  ['sections.facts', 'In the novel Arunmozhivarman, sent to Sri Lanka at the age of 19, is already fighting there and defeats the Sinhalese king Mahinda in the days of his father Sundara Chola.', null],
  ['sections.facts', 'The record puts the conquest of Anuradhapura in 993, when he was king as Rajaraja I and about eight years after he took the throne in 985.', null]], 'The Sri Lanka point dropped: a prince may have fought there before he reigned.');
R('persepolis-comics', [
  ['sections.facts', 'The work shows the government giving poor boys plastic, gold-painted "keys to paradise" to send them to clear minefields.', null],
  ['sections.facts', 'The record says that Iran launched more than 70 offensives, often by human wave assaults.', null]], 'The "keys to paradise" juxtaposition dropped.');
R('lion-of-the-desert', [['sections.facts', 'In the film the resistance does not stop with Mukhtar\'s death; historically his death effectively ended it, and Badoglio proclaimed the campaign over in January 1932.', null]], 'The point on the resistance after his death dropped (thematic).');
R('reply-of-the-zaporozhian-cossacks', [
  ['sections.facts', 'Chyhyryn was a capital of the Cossack Hetmanate.', null],
  ['ev', 'By Ivan Sirko\'s biography, the Zaporozhian Cossacks defeat an Ottoman army and Mehmed IV still demands that they submit', 'The Zaporozhian Cossacks under Ivan Sirko defeat an Ottoman army, and Mehmed IV demands their submission']]);
