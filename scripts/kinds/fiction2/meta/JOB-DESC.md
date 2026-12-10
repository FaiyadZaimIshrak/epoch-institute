# Search descriptions for History in Fiction and Art

You write the line a search engine shows under each work's title on the Epoch Institute, a history site. Each page is
about a novel, play, film, series, opera, painting or comic that tells real history: the history behind it, what the work
changes and keeps (Fact and Fiction), how it was made and received. The current lines are the work's first sentence, cut
off with "…".

Your batch file (batch-1.json in this folder) holds, for each work: its name, form, years, the current title, and the
profile's own words: teaser, takeaways, "did you know", facts, summary.

## What to write

For each work, one object:

    { "name": "<exactly as given>", "description": "<the line>", "alt": "" }

**description**
- 95 to 112 characters, spaces included. The site adds "The real history, and what the work changes." after it, so
  the whole fits the 160 a search engine shows.
- One whole sentence, ending with a full stop. Say what the work is (whose film, novel, play, painting, and when) and
  what real history it tells, with the names a reader would search for: "Ridley Scott's 2000 film of a fictional general's
  revenge on Commodus, emperor of Rome from 180 CE."
- Every fact must be in the pack. Add nothing from your own knowledge.
- No praise or blame (classic, masterpiece, iconic, acclaimed, inaccurate, flawed), no questions, no exclamation marks,
  no dash as punctuation, no semicolons. British spelling. BCE and CE, never BC or AD.
- Never speak of the page, the profile, the site or the reader.

**alt** is always an empty string.

## How to work

1. Read batch-1.json. For each work read all of its pack before writing.
2. Write `out-1.json` in this folder: a JSON array of the objects, in the batch's order.
3. Check it: `"C:/Users/OMEN 16/AppData/Local/epoch-tools/node/node.exe" check.js batch-1.json out-1.json` (run in this
   folder). It lists lengths, words and numbers not found in the pack, dashes, stock words. Fix every flag (a capitalised
   word that starts a sentence may be flagged: leave it if it is right). Run it until it is clean.
4. Report: any work where the pack gave too little.

Edit only out-1.json.
