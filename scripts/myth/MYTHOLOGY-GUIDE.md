# Writing a tradition's page for The Epoch Institute (the Mythology section)

Each tradition (Greek, Norse, Egyptian, Yoruba, Gnosticism …) has one page: what its sacred stories are, where they come
from, how its world began, who its gods are, what its great stories tell, and how it was worshipped and remembered. It
stands above the tradition's gods' pages and its relation tree. You write one JSON file from these sources only:
- `wp/<slug>.txt`: the English Wikipedia article on the mythology (and, joined after it, the article on its pantheon or
  religion where your batch file names one).
- `figures.tsv`: the figures of this tradition the section has pages for (name, rank). Name the main ones in the text by
  their full names so the site links them.

Do NOT use the web or your memory. Where the article hedges, you hedge. Where it gives versions, give them, attributed.

"Mythology" here means a tradition's sacred stories, never falsehood. Living traditions (Hindu, Buddhist, Jain, Shinto,
Chinese folk religion, Yoruba, Vodou, Candomblé, Santería) are told as believers hold them, in the present tense, with
respect; no ranking of traditions. Gnosticism is told as the Gnostic texts tell it. The voice rules of DEITY-GUIDE.md apply.

## The sections
- `sources` "Where the Stories Come From": the texts, inscriptions, oral traditions and images through which the
  stories are known, their dates and how they were recorded. 600-1,500 characters.
- `cosmos` "Creation and the Cosmos": how the world began and how it is ordered, the realms, the end of the world where
  the tradition tells it. 600-1,600 characters.
- `pantheon` "The Gods": the main gods and how they stand to one another (generations, families, councils, rivals).
  800-2,000 characters.
- `heroes` "Demigods, Heroes and Other Beings": the demigods, heroes, spirits and creatures. 400-1,500 characters, or ""
  if the article gives none.
- `stories` "The Great Stories": the main stories, each in two or three sentences, attributed. 800-2,000 characters.
- `legacy` "Worship and Legacy": how the gods were worshipped (or are, for a living tradition), and the tradition's later
  life in religion, art, literature and the names of places, days and planets. 600-1,500 characters.

## The file (out/<slug>.json)
```
{
 "name": "Greek mythology",
 "region": "Europe", "start": -1600, "end": 400, "span": "c. 1600 BCE – 4th century CE", "circa": true,
 "kids": true,
 "info": "One sentence of 25-40 words.",
 "facts": { "people": "the people whose tradition it is", "texts": "the main texts, 2-6, semicolons",
            "chief": "the chief gods, 3-8, semicolons", "afterlife": "where the dead go, in a phrase, or \"\"" },
 "t": ["…", "…", "…"], "dyk": "…",
 "ev": [["c. 700 BCE", "Hesiod composes the Theogony"], …],   5-8 events: texts, temples, the end or survival of worship
 "sections": { "sources": "", "cosmos": "", "pantheon": "", "heroes": "", "stories": "", "legacy": "" },
 "summary": "Two or three sentences.",
 "references": [],                         the editor fills these from the article's own book list
 "notes": []
}
```
