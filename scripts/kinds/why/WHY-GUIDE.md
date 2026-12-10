# The reasons behind the "Historical analysis" scores

Every state and empire profile of The Epoch Institute carries eight scores out of ten (the radar chart under "At a
glance"). Until now a reader saw "Military 9" and nothing to say why. Your work: for each profile of your batch, one
sentence per score that gives the reader the facts behind it, taken ONLY from the profile's own text, which is in your
pack. Do NOT use the web or your memory for facts: an editor checks every name and number against the pack, and a
sentence with a fact the pack does not hold is thrown out.

## What the eight scores measure
Each is on the scale of ALL states in history: 10 is the very top of any age (the Roman Empire's administration, the
British Empire's reach); 5 a solid regional power; 1-3 a small or short-lived state.

| key | label | what it weighs |
| --- | --- | --- |
| militaryPower | Military | the strength of its armies and fleets at their height: the wars it won, the lands it conquered, the forces it raised, the enemies it held off |
| territorialReach | Territory | how much land and how many peoples it ruled at its greatest extent |
| economicStrength | Economy | its wealth: farming, crafts, mines, revenue, coinage, cities |
| tradeNetworks | Trade | how far its trade reached and what passed along it |
| administrativeSophistication | Admin | its government: officials, law, taxation, records, provinces, how power passed on |
| culturalIntellectualOutput | Culture | its art, buildings, writing, learning, science and faith |
| institutionalLongevity | Longevity | how long the state and its institutions lasted (its span of years is the first measure) |
| historicalInfluence | Influence | what it left to later history: successors, faiths, languages, laws, borders, memory |

## The sentence
- One sentence per score, 14 to 38 words. It states the facts that place the profile at that score: specific things
  (a war won, an extent, a revenue, a road, a code of law, a book, a building, a span of years), not adjectives.
- Write it so it reads after the label and the number: the page shows "Military 9" and then your sentence. So never
  repeat the number, never write "scores", "rated", "a score of", "this profile", "the text", "the article", "the pack".
- A middling or low score is explained just as plainly by what limits it: "It fielded tribal levies rather than a
  standing army, and lost every major war after 1650." A low score is never an insult; say what the record shows.
- Plain, academic, British English (organise, centre, defence), BCE and CE, day-month-year dates. No hype words
  (mighty, glorious, unparalleled, remarkable, vast, legendary, iconic, unprecedented, pivotal, testament). No dashes
  as punctuation (use a comma, colon or semicolon). No rhetorical questions.
- Names and numbers exactly as the pack writes them. Every proper name and every number in your sentence must appear in
  the pack. Do not compare with states the pack does not name.
- For Longevity, give the span of years and what endured (a dynasty, a constitution, a church).
- For Influence, name what it left, as the pack names it.

## Never argue from silence
Do not write what the profile does NOT say ("no trade route is named", "no victory is recorded", "the record names no
lands"). That is a remark about our text, not about the past, and it is often false: the profile is a summary. Explain a
low score by the facts the pack gives (a small territory, a short span, a war lost, an economy of farming and tribute).
Where the pack itself says that little is known ("its wars are poorly documented"), you may say so in its words.

## When the text does not support a score
The scores were set earlier by judgement. If the pack plainly contradicts a score (the text describes a short, small
state and Territory is 8; the text says it never fought a war of note and Military is 9), still write the best honest
sentence you can for the score as it stands, and ALSO propose a change in "change": the score you think the text
supports (never more than three away) and the reason in one sentence. Propose a change only where you are confident;
most scores will stand. Do not propose changes to make a profile look better or worse than its text.

## Your answer: one file per profile, out/<n>.json (n is the number in your batch file), UTF-8
```
{
 "n": 12,
 "name": "Mughal Empire",
 "why": {
  "militaryPower": "…",
  "territorialReach": "…",
  "economicStrength": "…",
  "tradeNetworks": "…",
  "administrativeSophistication": "…",
  "culturalIntellectualOutput": "…",
  "institutionalLongevity": "…",
  "historicalInfluence": "…"
 },
 "change": { "tradeNetworks": [6, "The text names no trade beyond the empire's borders and no merchant network."] }
}
```
"change" is {} when every score stands. When all your files are written, run
`node scripts/kinds/why/check-why.js <work folder> --batch=<your batch file>` and fix every line it prints until it
prints only "clean". Then report: how many files, and every change you proposed, one line each.
