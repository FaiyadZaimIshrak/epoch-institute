# Search descriptions for the empire profiles

You write the line a search engine shows under each empire's title on the Epoch Institute, a history site. The
current lines are the first sentence of the profile's teaser, and half of them are cut off mid-sentence with "…".

Your batch file (batch-N.json in this folder) holds, for each empire: its name, years, region, the current title and
description, and the profile's own words: teaser, takeaways, "did you know", key events, facts, summary.

## What to write

For each empire, one object:

    { "name": "<exactly as given>", "description": "<the line>", "alt": "<another name, or empty>" }

**description**
- 100 to 115 characters, spaces included. The site adds "Its rise and fall, key events and a timeline." after it,
  which then fits the 160 a search engine shows. So the empire (or its state) is the subject of your last sentence:
  "Its" must read as the empire's.
- One or two whole sentences, ending with a full stop. Name the state in the first few words. Say what a reader
  would want to know at a glance: where and when it was, and what it is chiefly known for.
- Every fact must be in the profile's words in the pack. Add nothing from your own knowledge: no date, number, name,
  place or claim that the pack does not give. Prefer the plainest facts: who founded it, where it ruled, what it
  built or did, how it ended.
- Plain, exact prose. No praise or stock words: legendary, iconic, remarkable, renowned, storied, fascinating,
  pivotal, testament, tapestry, vibrant, rich history, golden age (unless the pack names one), "one of the greatest",
  "one of the most" (unless it is the pack's own measured claim). No questions, no exclamation marks.
- No dash as punctuation (no "—" or " – " between clauses); a range of years is written "750–1258". No semicolons.
- British spelling (civilisation, centre, defence). BCE and CE, never BC or AD; a year alone is CE without the letters.
- Never speak of the page, the profile, the site or the reader: no "explore", "discover", "learn", "this page".

**alt**
- Only where the pack itself names the state by another name that readers are more likely to search for than the
  profile's own name (for example the pack of "Chaldean Empire" calls it "the Neo-Babylonian Empire" throughout).
- Exactly as the pack writes it, without "the". Otherwise an empty string. Most empires have none.

## How to work

1. Read your batch file. For each empire read all of its pack before writing.
2. Write `out-N.json` in this folder (N = your batch number): a JSON array of the objects, in the batch's order.
3. Check it: `"<node>" check.js batch-N.json out-N.json` (the node path is in your prompt). It lists lengths,
   words and numbers not found in the pack, dashes, stock words. Fix every flag (a capitalised word that is the
   start of a sentence or a common word may be flagged: leave it if it is right). Run it until it is clean.
4. Report: the batch number, and any empire where the pack gave too little to say more than the name and years.

Edit only your own out-N.json.
