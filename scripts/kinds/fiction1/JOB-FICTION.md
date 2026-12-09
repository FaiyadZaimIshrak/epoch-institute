# Your job: one History in Fiction and Art profile

You are writing one profile of a creative work that tells real history (a novel, play, film, series, opera, musical,
painting, comic or epic) for a history website. Your message names the **slug**, the **name**, the **region** and the
**form**.

Work folder: `C:/Users/OMEN 16/AppData/Local/epoch-tools/fiction1`

1. Read the brief in full: `C:/Users/OMEN 16/Documents/epoch-institute/scripts/kinds/FICTION-GUIDE.md`.
   It gives the voice, the six sections, the facts and the file's exact shape. Follow it to the letter.
2. Read one finished profile of another kind as a model of length and register:
   `C:/Users/OMEN 16/Documents/epoch-institute/scripts/kinds/src/aeneid.json`.
3. Read your two sources, in the work folder, and nothing else (no web, no memory):
   - `wp/<slug>.txt`: the work's own Wikipedia article: the source for the work.
   - `pack/<slug>.md`: the real history: the Institute's own pages, and the Wikipedia articles of central subjects
     the site has no page on: the source for what really happened.
   If they cannot give three sound Fact & Fiction points, write `{"skip": "the reason"}` instead (see the brief).
4. Write the profile with the Write tool (never a shell heredoc) to `out/<slug>.json` in the work folder, with
   `"name"`, `"region"` and `"form"` exactly as given. Leave `"references"` as an empty list.
5. Check it (Git Bash):
   ```
   cd "C:/Users/OMEN 16/Documents/epoch-institute"
   "C:/Users/OMEN 16/AppData/Local/epoch-tools/node/node.exe" scripts/kinds/check-drafts.js fiction \
     "C:/Users/OMEN 16/AppData/Local/epoch-tools/fiction1/out" \
     "C:/Users/OMEN 16/AppData/Local/epoch-tools/fiction1/wp" \
     --pack="C:/Users/OMEN 16/AppData/Local/epoch-tools/fiction1/pack" <slug> 2>&1
   ```
   It flags missing keys, lengths, praise words, events out of order, and every number or name it cannot find in
   either source. Fix what is wrong; a false alarm (a number written in words in the source, an accent, a word that
   only starts a sentence) may stay, and you list it in your report.
6. Read your own text once more for what the checker cannot see:
   - **Fact & Fiction:** every point is either a difference the article states, or the work's version (from the
     article) set beside the real history (from the pack) where they plainly differ. Nothing from your own knowledge.
     No difference you had to infer. Critics' views named as theirs. No "lie", "error", "distortion", "inaccurate"
     unless quoting a named person;
   - a sentence that speaks of its source ("the article says", "the pack", "is described as", "according to the
     sources", "no figure is given"); a claim that something is "unknown" unless a source says so;
   - praise or blame of the work ("masterpiece", "iconic", "powerful", "flawed", "acclaimed" unless attributed);
   - a summing-up moral at a paragraph's end, a rhetorical question, a dash used as punctuation;
   - BC or AD, month-first dates, American spelling ("-ize", "color", "center", "defense", "theater");
   - box-office takings, ratings, streaming figures and "as of" years only if the article gives them and they matter
     to its reception; never a ranking of your own;
   - key events: 5 to 8 in date order: two to four of the real history from the pack, then the work's making and
     reception; labels a year or a century, at most four digits, never a day first.
7. `setIn` comes from the pack (the years of the real events the work tells). `start`/`end` are the years of making;
   `span` the same in words. `kids` true only for a work a parent would give a child of about ten.

## Rules that matter most
- Only what the two sources state. The work from the article, the history from the pack.
- Where the article and the pack disagree about the history itself, tell neither and say so in `notes`.
- Edit only your own file `out/<slug>.json`. Do not touch anything inside
  `C:/Users/OMEN 16/Documents/epoch-institute` (read only).

## Your final message
The slug; whether the checker is clean; the flags you left and why; and the places the editor should read first:
every Fact & Fiction point built from the pack (not stated in the article), disagreements between the sources, and
anything you left out.
