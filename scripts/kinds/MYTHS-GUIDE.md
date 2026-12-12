# Writing a Myths and Conspiracies profile for The Epoch Institute

A profile of this kind is about one claim about the past that people repeat on weak or no evidence: a popular
misconception ("Vikings wore horned helmets"), a misattributed quotation ("Let them eat cake"), a legend with a disputed
core (King Arthur), a hoax or forgery (Piltdown Man, the Donation of Constantine), or a conspiracy theory about a
historical event (the moon landings, the princes in the Tower). Readers come to it having heard the claim and ask: is it
true, how much of it, where did it come from, and why do people still believe it? The page answers each in turn, with
its sources, and says plainly what is known, what is not, and what can only be inferred.

You write one JSON file per myth from these sources and nothing else:
- `wp/<slug>.txt`: the English Wikipedia article on the myth or its subject (the first line is its address). The main
  source for everything.
- `lines/<slug>.txt`: the lines of Wikipedia's lists of misconceptions, hoaxes and conspiracy theories that concern
  this claim, where there are any. They state the correction in brief and often name its source.
- `site/<slug>.md`: what the Institute's own pages say about the subject, where it has any. Use it for the real history
  around the claim; if it REPEATS the myth as fact, say so in `notes` (the editor corrects the site), never in the page.

Do NOT use the web or your memory. An editor checks every claim against these files; a fact that is in none of them is
left out, however well known. Dates, numbers and names exactly as the sources give them; where they hedge ("probably",
"according to Suetonius", "historians disagree"), you hedge too.

If the sources cannot say what the claim is, where it came from and what the evidence shows (the article is about
something else, or too thin), do not pad: write `out/<slug>.json` holding only `{"skip": "the reason"}`.

## The verdict (the heart of the page)
One of six, as the SOURCES judge it, never your own view:
- **True**: the claim is right (some surprising claims are);
- **Mostly true**: right in substance, wrong in a detail;
- **Mixed**: part right and part wrong, or true of some cases and not others;
- **Mostly false**: a grain of truth inside a false claim;
- **False**: the sources show it is wrong, or that a document or object is forged;
- **Unproven**: the sources say the evidence cannot settle it either way (the princes in the Tower, Arthur).
A hoax or forgery is "False" (the claim that it is genuine), and its `form` says hoax or forgery. Give in
`facts.verdict` the verdict and one sentence of why ("False. No helmet with horns has been found from the Viking Age;
the horns come from nineteenth-century costume design."). In the `verdict` section go point by point: which part of
the claim holds and which does not, and how far off it is (a date, a number, a name, who said it).

## The sections
- `claim` "The Claim": what is said, in its usual forms and wordings, where it is heard (school, films, tour guides, the
  internet) as far as the sources say. 600-1,000 characters.
- `verdict` "True or False?": the verdict, point by point, as above. 700-1,500 characters.
- `origins` "How It Began": the first record of the claim, who spread it and why (a satirist, a biographer, propaganda, a
  forger's motive, a mistranslation), as the sources give it. 700-1,600 characters.
- `evidence` "What the Evidence Shows": the sources of the period (texts, objects, excavations, records) and what
  historians, archaeologists and scientists conclude from them, each named where the sources name them. 800-1,800
  characters.
- `inference` "What We Can Reasonably Infer": ONLY where the evidence is missing or cannot settle a point (who killed
  the princes, whether Arthur lived, why a hoaxer acted). The Institute's own reasoning, said as such and built only on
  facts given above: "No source records …; the likeliest reading is …, because …". Every sentence of it says "likely",
  "probably", "may", "would" or gives its reason; none is stated as plain fact; never a new fact. 300-900 characters.
  Where the record is clear (a proven forgery, a documented misquotation), write "" and say nothing.
- `culture` "In Culture": how the claim was portrayed when it arose and since: paintings, novels, films, television,
  games, advertising, school books, political use; why it lasts, as the sources explain it. 700-1,500 characters.

## Voice
A general academic register, as a serious history or encyclopaedia writes. Plain sentences, past tense for the past. No
mockery of believers and no praise of debunkers: no "ridiculous", "absurd", "laughable", "of course", "famously",
"iconic", "fascinating". Scholars' views are theirs, named ("The historian Ronald Hutton …"). No "the article says",
"the list", "this profile", "the source". British spelling; BCE and CE; day-first dates. Never a dash as punctuation.

## Hard points
- **Conspiracy theories.** Set out what the theory claims and who has held it, then what the evidence shows, as the
  sources give it. Where the record is clear, the page says so plainly; never present a settled question as an open
  debate between two sides. Where the sources say a question is genuinely open (a disappearance never solved), say that.
- **Hateful forgeries and theories** (the Protocols of the Elders of Zion, blood libel, Holocaust denial): told as
  forgeries and falsehoods, with their origin, their spread and the harm they did (persecutions, massacres, their use
  by the Nazis), with the sources' figures. Never quote their slurs or repeat their claims at length: name the claim in
  one plain sentence and spend the page on its refutation and history. The `verdict` is False.
- **Living people.** Theories about living people are out of this wave. A living scholar or author is named only for
  what they wrote.
- **Religion.** Beliefs told as their believers hold them, attributed. A claim about scripture is checked against what
  the text says ("The Gospel of Matthew does not give their number"), never against faith itself. No likeness of
  Muhammad is described.
- **Peoples.** A myth used against a people (the Mound Builders myth, the Hamitic hypothesis, the claim that others
  built Great Zimbabwe) is told with its purpose: to deny a people its own past or land, as the sources say.
- **Kids.** `kids` true only for a harmless misconception a child of about ten can read (horned helmets, Napoleon's
  height). Hoaxes about people, conspiracy theories, forgeries, anything of violence or hatred: false.

## The file (out/<slug>.json), UTF-8
```
{
 "name": "Vikings wore horned helmets",  the claim as people say it, sentence case, no full stop; no ? : " / \ * < > |
                                         (it becomes a file name): "Et tu, Brute" not "Et tu, Brute?"
 "region": "Europe",                     as given
 "form": "misconception",                as given: misconception, quotation, legend, hoax, forgery, conspiracy theory or pseudohistory (an invented past presented as history: ancient astronauts, a lost race of builders)
 "verdict": "False",                     one of the six
 "start": 793, "end": 1066,              whole years of the SUBJECT the claim is about (the Viking Age, a reign, an
                                         event's year), BCE negative; from the sources
 "span": "793–1066",                     those years in words: "c. 1450", "44 BCE", "1483"
 "circa": false, "endCirca": false,
 "kids": true,
 "info": "One sentence of 25-40 words: the claim, the verdict in a few words, and where it came from.",
 "facts": {
   "verdict": "the verdict word, then one sentence of why",
   "kind": "what kind of claim it is, in a phrase (a misconception about Viking dress)",
   "first": "when and where the claim is first recorded, in a phrase",
   "about": "the subject and its years, in a phrase",
   "known": "the forms it is still heard in, 2-5 separated by semicolons"
 },
 "t": ["takeaway 1", "takeaway 2", "takeaway 3"],
 "dyk": "One striking checked fact, one or two sentences.",
 "ev": [["793", "One sentence, no full stop at the end"], …],   5-8 events in date order: the real history, the claim's first record, its
        spread, its debunking. Labels a year, a decade or a century, at most four digits, never a day first
 "sections": { "claim": "<p>…</p>", "verdict": "<p>…</p>", "origins": "<p>…</p>",
               "evidence": "<p>…</p>", "inference": "<p>…</p> or empty", "culture": "<p>…</p>" },
 "summary": "Two or three sentences (250-450 characters).",
 "references": [],                       leave empty: the editor fills it
 "notes": ["for the editor: doubts; where the sources disagree; where site/<slug>.md repeats the myth as fact"]
}
```
No other keys. Every string plain text except the sections' <p> tags. Where two sources disagree, tell neither version
as fact: give both, attributed, or leave the point out and say so in `notes`.
