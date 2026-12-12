# Telling a state page in more detail (December 2026)

The Institute's state pages (/state/<id>) give each state of the register three short paragraphs: Origins, Rule and
society, Decline and legacy (about 350 words). Readers reach many of them from search engines, and the pages answer
too little. For each state you are given, you write two or three short sections that stand BELOW those paragraphs.

Follow `scripts/entries/MORE-GUIDE.md` and `scripts/entries/MORE-WRITER.md` in everything (sources, register, dates,
hedges, harm, the present day, touching only your own files, the check), with these differences.

## What you are given
- `<wave folder>/batch-N.tsv`: the state's id TAB the Wikipedia article.
- `wp/<id>.txt`: the article. Write ONLY from it.
- `desc/<id>.txt`: the state page as it stands (name, years, type, teaser, the three paragraphs). Do NOT repeat it: the
  reader has just read it. Add what it leaves out: the course of its history in more detail, its rulers and their acts,
  its government and economy, its wars and treaties, what became of it.

## What you write: out/<id>.json
The format of the guide, with "slug" holding the state's id:
```
{"slug": "madurai-sultanate", "sections": [{"h": "History", "p": ["…", "…"]}, {"h": "Organisation and way of life", "p": ["…"]}], "notes": ["…"]}
```
- Two or three sections, 260-420 words in all (aim for 360), each paragraph 40-110 words.
- Headings ONLY from: "History", "Rulers", "Organisation and way of life", "Economy and trade", "Wars and treaties",
  "Religion and culture", "The end of the state", "Legacy". Each at most once.
- The article may be about a town or district that was the state's seat, or about the family that ruled it. Write only
  about the state and its time, from the parts of the article that tell them; the present-day town, district or
  constituency gets at most one sentence at the end, and only lasting facts.
- An article about another subject (a different state of the same name, a people rather than its state, a modern
  province with no account of the state): `{"slug": "…", "skip": "why"}`. Too little beyond what the page already
  says: `{"slug": "…", "skip": "nothing to add"}`.
- NEVER contradict the page. Where the article gives a date, ruler, capital or fact that differs from the desc file,
  print neither version: leave the point out, and record both in "notes".
