# Writing a god's page for The Epoch Institute (the Mythology section)

The Mythology section has a page for every god, goddess and other divine being of every tradition: primordial beings,
Titans and giants, demigods and heroes, nymphs and spirits, orishas, loa, kami, aeons and archons. A reader comes to the
page to learn who the figure is, how they are related to the others, what is told of them, how they were worshipped and
shown, and what remains of them. You write one JSON file per figure from these sources and nothing else:
- `wp/<slug>.txt`: the English Wikipedia article on the figure (the first line is its address). The source for everything.
- `desc/<slug>.txt` where it exists: what the Institute's encyclopedia already says of the figure. Do not repeat it word
  for word; where it and the article disagree, print neither version and note both in `notes`.

Do NOT use the web or your memory. An editor checks every name and number against these files; a fact that is in none of
them is left out, however well known. Where the article hedges ("probably", "according to Pausanias", "scholars
disagree"), you hedge too.

## What kind of figure is it?
Give `rank` as the article treats the figure:
- `primordial`: a being of the beginning (Chaos, Gaia, Ymir, Nun, Tiamat, Pangu);
- `god` / `goddess`: a deity (use the article's own sense of gender; a figure the article calls neither or both is `god`);
- `titan`, `giant`: Titans, jötnar, asuras, daityas and other elder or rival races of divine beings;
- `demigod`: born of a god and a mortal, or a mortal made divine (Heracles, Asclepius);
- `hero`: a hero of the stories who is not divine, but worshipped or central (Odysseus, Cú Chulainn, Gilgamesh);
- `spirit`: nymphs, nature spirits, guardian or household spirits, kami of places, loa, ancestors worshipped;
- `angel`: an angel, archangel or other messenger or servant of God in the Abrahamic religions (Gabriel, Israfil,
  Metatron), and the angels the Gnostic and Mandaean texts so call;
- `demon`: a demon, devil, fallen angel or evil jinni of the Abrahamic religions and their demonologies (Satan, Iblis,
  Asmodeus, Belial, the demons of the Ars Goetia); a jinni or other being the tradition holds neither good nor evil is
  `spirit`;
- `being`: a creature or other being the tradition counts divine or sacred (Fenrir, Jörmungandr, the Rainbow Serpent);
- `mortal`: a person of the stories who is neither divine nor a hero (a king, a princess, a seer). A central character
  of a great story (Telemachus, Penelope, Electra, Antigone) is a `hero`, with a full page, worshipped or not. A `mortal` is not
  given a full page: write only `who` and `family`, and the editor makes it an encyclopedia entry.
If the article is not about one figure (a list, a group of many, a festival, a temple, a modern work, a namesake), write
`out/<slug>.json` holding only `{"skip": "the reason"}`. A small group named and told as one (the Muses, the Norns, the
Hecatoncheires, the Seven Lucky Gods) is one page with rank of its members.

## The sections (show only what the article gives: a section with nothing to tell is "")
- `who` "Who They Are": who the figure is, what they rule or stand for, their main names and epithets, the tradition and
  the texts that tell of them. 400-1,000 characters where the article has that much; a thin article (or a mortal) gives a
  short "who" of what it says, never padded or restated. Never empty.
- `family` "Family and Origins": their birth or making, parents, consorts, children, siblings; every version the article
  gives, each with its source ("In Hesiod's Theogony …; in Homer, …"). 200-1,000 characters, "" if the article names no kin.
- `stories` "Stories": the stories told of them, in the order the article gives, each attributed to its source text or
  tradition where the article names it. 0-2,000 characters.
- `worship` "Worship and Cult": temples, festivals, offerings, priests, cult centres, how and when worship spread or ended,
  as the article gives it. Living traditions in the present tense. 0-1,200 characters.
- `depiction` "Symbols and Depiction": how they are shown (attributes, animals, colours, objects) and the surviving
  images the article names. 0-900 characters.
- `legacy` "Legacy": later reception: in other traditions (interpretatio, syncretism), art, literature, place and planet
  names, as the article gives it. 0-900 characters.
A short article makes a short page. Never pad, never restate.

## Relations (the tree)
`relations` lists every kinship and tie the article states, each with the article's own words:
`["<other figure, as the article names them>", "<relation>", "<version or source, or "">", "<a quote from wp/<slug>.txt of at most 30 words that states it>"]`
Relations, read from THIS figure: `parent` (the other is this figure's parent), `child`, `spouse` (consort or partner),
`sibling`, `created-by`, `created` (this figure made the other), `born-from` (sprang from a body, blood, an egg, the sea),
`identified-with` (the same god under another name or tradition: Zeus and Jupiter), `aspect-of`, `rival`, `servant-of`,
`companion`. Read every relation from THIS page's figure: on Aphrodite's page Uranus is `born-from` (she was born
from him); on Uranus's page Aphrodite is his `child`, never `born-from`. The checker reports two pages that each call the
other their parent. `parent` and `child` are only for a mother, father, son or daughter: a
grandparent, an uncle, a foster or step parent is told in the text, never drawn as a relation (the tree would put them in
the wrong generation). Where the article gives two versions (Aphrodite born of the foam of Uranus, or daughter of Zeus and Dione),
list both, each with its version ("Hesiod", "Homer"). The quote must be copied exactly, letter for letter: a checker finds
it in the article. A relation without a quote is not drawn. Where the other figure shares a name with a better-known one (a son of Heracles called
Laomedon), write in the version "not the Trojan king" (any "not the …"): the tree then never joins them.

## Voice
A general academic register about the stories and the worship themselves. Plain sentences. Tell what a text says as that
text's ("In the Prose Edda, Odin …", "The Rigveda calls Indra …"), not as plain fact of the world. Never "myth" meaning
false; never mock or praise. Living traditions (Hindu, Buddhist, Jain, Shinto, Chinese folk religion, Yoruba, Vodou,
Candomblé, Santería) told as their believers hold them, in the present tense, with respect; no ranking of faiths. Gnostic
aeons and archons as the Gnostic texts describe them. Angels, demons and jinn of the Abrahamic religions (tradition
"angels") as each text and tradition describes them, named every time ("In the Book of Daniel, Gabriel …", "Muslim
tradition holds that Israfil …", "In the Ars Goetia, Buer …"): Jewish, Christian and Islamic accounts are kept apart and
never merged, and nothing is said of their reality either way. A grimoire's demon is told as the grimoire describes it,
named as a grimoire. Violence and sex told plainly, never graphically. No "the article
says", "this page", "the source". British spelling; BCE and CE; day-first dates. Never a dash as punctuation. No praise
words (famous, iconic, legendary, fascinating, remarkable). Use the full name of other figures at first mention so the
site can link them ("the Titan Cronus", "the goddess Frigg").

## Kids
`kids` true unless the page is mostly about violence, sex, cruelty or horror (most gods are fine; a page that is chiefly a
story of rape or murder is not). `kid` is one sentence of at most 140 characters a child of ten can read.

## The file (out/<slug>.json), UTF-8
```
{
 "name": "Zeus",                          the figure's usual English name; no ? : " / \ * < > |
 "tradition": "greek",                    as given in your batch file
 "rank": "god",
 "region": "Europe",                      as given in your batch file
 "span": "attested from c. 1400 BCE to the 4th century CE",   when the figure is attested and worshipped, in words, from
                                          the article; for a living tradition "c. 1500 BCE – present"; "" if the article gives no date
 "start": -1400, "end": 400,              those years as numbers, BCE negative; null where unknown; end null for living worship
 "circa": true,
 "kids": true, "kid": "Zeus was king of the Greek gods, who ruled the sky and threw thunderbolts.",
 "info": "One sentence of 25-40 words: who the figure is and what they are known for.",
 "facts": {
   "domains": "what they rule or stand for, 2-6 separated by semicolons",
   "symbols": "attributes, animals or objects, 0-6 separated by semicolons, or \"\"",
   "parents": "as the article gives them, with versions in brackets, or \"\"",
   "consorts": "or \"\"", "children": "the main ones, or \"\"",
   "centres": "cult centres or places of worship, or \"\"",
   "equivalents": "the same figure in other traditions as the article names them, or \"\""
 },
 "t": ["takeaway 1", "takeaway 2", "takeaway 3"],   two or three; one if the article is short
 "dyk": "One striking fact from the article, one or two sentences.",
 "sections": { "who": "<p>…</p>", "family": "<p>…</p> or \"\"", "stories": "", "worship": "", "depiction": "", "legacy": "" },
 "relations": [["Cronus", "parent", "", "Zeus is the child of Cronus and Rhea"], …],
 "summary": "Two or three sentences (200-400 characters).",
 "notes": ["for the editor: doubts; disagreements between the article and desc/<slug>.txt"]
}
```
No other keys. Every string plain text except the sections' <p> tags.
