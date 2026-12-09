# Writing a History in Fiction and Art profile for The Epoch Institute

A profile of this kind is about one creative work that tells real history: a novel, a play, a film or a television
series, an opera or a musical, a history painting, a comic, a later epic. War and Peace, Henry V, Gladiator, Liberty
Leading the People, Asterix. Readers come to it after seeing or reading the work and ask: what really happened, and
what did the work change? The page answers that, plainly and with its sources, and says what the work is and how it
was made and received. It never judges the work as art.

You write one JSON file per work from TWO sources and nothing else:
- `wp/<slug>.txt`: the work's own English Wikipedia article (the first line is its address). This is the source for
  everything about the WORK: its story, its making, its reception, and the differences from history that critics and
  historians have pointed out ("Historical accuracy", "Background", "Historical basis" sections).
- `pack/<slug>.md`: the REAL history the work tells: the Institute's own pages (encyclopedia entries and profiles of
  the people, places and events), and, where the site has no page on a central subject, that subject's Wikipedia
  article (headed "Wikipedia article: …"). This is the source for the real history.

If the two sources cannot give at least three sound Fact & Fiction points (the article says too little of what the
work shows, or the pack says too little of what happened), do not pad: write `out/<slug>.json` holding only
`{"skip": "the reason"}`.

Do NOT use the web or your memory. An editor checks every claim against these two files; a fact that is in neither is
left out, however well known. Dates, numbers and names exactly as the sources give them; where they hedge ("probably",
"according to Plutarch", "historians disagree"), you hedge too.

## Voice
A general academic register, as a serious history or encyclopaedia writes. Plain sentences in the past tense for the
past and the present tense for what the work shows ("In the film, Maximus kills Commodus in the arena"). No praise or
blame of the work: no "masterpiece", "iconic", "stunning", "powerful", "flawed", "a must-see", no star ratings, no
verdict of your own on whether a change was right. Critics' views are theirs, named ("Roger Ebert called …", "Several
historians criticised …"). No "the article says", "the pack", "this profile", "the source". Use the names the sources
use, in full at first mention. British spelling; BCE and CE; day-first dates.

## Fact and Fiction (the heart of the page)
The section `facts` sets what the work shows beside what happened. Each point is built from the sources in one of two
ways, and only these:
1. **The article states the difference**, usually in a section on historical accuracy: report it, and who made the
   point where the article names them ("The historian Sharon Krossa listed …").
2. **The article states what the work shows, and the pack states what happened**, and the two plainly differ: write
   both, in that order ("In the film Commodus dies in the arena at Maximus's hands. He was strangled in his bath in 192
   CE by the wrestler Narcissus."). Never draw a difference that needs your own knowledge to see.
A point of the second kind compares ONE checkable fact: a name, a date, a place, a number, who did what, how it ended.
Never an interpretation linking the two ("the fighters match a rising that drew in several groups"), and never an
argument from silence: "the accounts do not mention X" or "no source names Y" is not a point, unless a source says so
in those words. An allegory, a symbol or an invented character is not a "difference": say once, in `story`, that it is
invented or allegorical, and move on. A painting or a short work may have only two or three sound points; then the
section is shorter, and that is right: never pad it.

Also say, where the sources do, what the work keeps close to the record (the same rule: one checkable fact that the
article says the work shows and the pack confirms). Give the reasons for a change only where the
article gives them (the director's or author's own words, a critic's reading). Three to six points, the weightiest
first. Never call a change a lie, an error or a distortion unless you are quoting someone who did, named.

## The other sections
- `story`: what happens in the work, or for a painting what it shows, in 700-1,100 characters. Plot as the article
  gives it; the ending only as far as the article gives it. Invented characters are named as such once ("the fictional
  general Maximus").
- `history`: the real history the work tells, from the PACK: who, when, where, what happened and why it mattered. Do
  not tell the work's version here.
- `making`: how and when it was made: the author or director, their sources (Plutarch, Holinshed, a memoir), research,
  writing, production, the painter's commission. From the article.
- `reception`: how it was received when it came out and later: readers, audiences, critics, awards, bans,
  controversies, the views of the people or countries it portrays. From the article, attributed.
- `legacy`: how it shaped the way people picture this history: phrases, images and beliefs it spread (the "Braveheart
  effect"), adaptations, teaching, tourism only where the article ties it to the work's influence. No "as of" years.

## Hard points
- **Peoples and atrocities.** Genocide, slavery, conquest and war are said plainly, in the sources' measure, with their
  figures and whose figures they are. A work's portrayal of a people is described, and criticism of it attributed.
- **Present-day politics.** No verdict on present governments, parties or leaders. A work banned or attacked today is
  reported as the article reports it, each side attributed.
- **Living people** (authors, directors, actors) are named for what they did on the work; no judgement of them.
- **Religion.** Faith matters told as their believers hold them, attributed. No likeness of Muhammad is described.
- **Kids.** Set `kids` true only for a work a parent would give a child of about ten (Asterix, Horrible Histories, a
  painting without bloodshed). Any work centred on war, killing, slavery or cruelty is false.

## The file (out/<slug>.json), UTF-8
```
{
 "name": "Gladiator (2000 film)",       the name you were given, exactly
 "region": "Europe",                     as given: the region of the history it tells
 "form": "film",                         as given: novel, play, film, series, opera, musical, painting, comic or epic
 "start": 2000, "end": 2000,             whole years of the work's making: start the year it began or was first
                                         published, premiered or shown; end the year it was finished (a film, a
                                         painting: the same year; a series of novels or seasons: the last)
 "span": "2000",                         those years in words, as the page shows them: "2000", "1865–1869", "c. 1599"
 "circa": false, "endCirca": false,      true where a year is approximate
 "setIn": [180, 192],                    the years the work tells, from the PACK (first and last; BCE negative)
 "kids": false,
 "info": "One sentence of 25-40 words: what the work is, who made it and when, and what history it tells.",
 "facts": {
   "by": "who made it: author, director, playwright, composer and librettist, painter, with a word on each",
   "form": "what it is: language, length, medium, the number of volumes, acts or episodes",
   "set": "where and when it is set, in a phrase",
   "based": "the real people and events it draws on, and the writer's own sources where the article names them",
   "known": "what it is known for, a list of 4-8 separated by semicolons"
 },
 "t": ["takeaway 1", "takeaway 2", "takeaway 3"],    one of them on what the work changes from history
 "dyk": "One striking checked fact, one or two sentences.",
 "ev": [["180", "One sentence."], …],  5-8 key events in date order: two to four of the REAL history (from the pack),
        then the work's making, first appearance and reception (from the article). Labels as a year or a century,
        at most four digits ("c. 1599", "44 BCE", "1860s"), never a day first; no full stop at the end
 "sections": {                       six sections of 700-1,800 characters each (story 700-1,100), as <p>…</p>
   "story": "<p>…</p>", "history": "<p>…</p>", "facts": "<p>…</p>",
   "making": "<p>…</p>", "reception": "<p>…</p>", "legacy": "<p>…</p>"
 },
 "summary": "Two or three sentences (250-450 characters).",
 "references": [],                   leave empty: the editor fills it
 "notes": ["for the editor: doubts, where the article and the pack disagree, what you left out and why"]
}
```
No other keys. Every string plain text except the sections' <p> tags. Where the article and the pack disagree about
the history itself, tell neither version and say so in `notes`.
