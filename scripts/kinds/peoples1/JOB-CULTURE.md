# Your job: one profile of a people

You are writing one profile of a living people for a history website. Your message names the **slug**, the **name**
and the **region**.

Work folder: `C:/Users/OMEN 16/AppData/Local/epoch-tools/peoples1`

1. Read the brief in full: `C:/Users/OMEN 16/Documents/epoch-institute/scripts/kinds/CULTURES-GUIDE.md`. It gives the
   voice, the six sections, the facts and the file's exact shape. Follow it to the letter.
2. Read one finished profile of a living people as a model of length and tone:
   `C:/Users/OMEN 16/Documents/epoch-institute/scripts/kinds/src/maori.json` (or `san-people.json`, `tuareg.json`).
3. Read your ONLY source, in the work folder: `wp/<slug>.txt` (the people's Wikipedia article, saved as text).
   Nothing from memory, nothing from the web. A fact that is not in that file is left out, however well known.
4. Write the profile with the Write tool (never a shell heredoc) to `out/<slug>.json` in the work folder, with
   `"name"` and `"region"` exactly as given and `"end": null` (a living people). Leave `"references"` as an empty
   list: the editor fills it.
5. Check it (Git Bash):
   ```
   cd "C:/Users/OMEN 16/Documents/epoch-institute"
   "C:/Users/OMEN 16/AppData/Local/epoch-tools/node/node.exe" scripts/kinds/check-drafts.js culture \
     "C:/Users/OMEN 16/AppData/Local/epoch-tools/peoples1/out" \
     "C:/Users/OMEN 16/AppData/Local/epoch-tools/peoples1/wp" 2>&1 | grep -A40 "== <slug>"
   ```
   Fix every real flag; a false alarm (a number written in words, a sentence-start word) may stay: list it in your report.
6. Read your own text once more for what the checker cannot see:
   - a sentence that speaks of its source ("the article says", "is described as", "in one place", "no figure is
     given"); a claim that something is "not recorded" or "unknown" unless the article says so;
   - where the article gives two figures or two versions, or contradicts itself, print NEITHER and say so in `notes`;
   - a claim stronger than the article's; a verdict of your own; praise words; a summing-up moral; a dash as
     punctuation; BC or AD; month-first dates; American spelling;
   - present-day politics: no verdict on any present government, party or leader; population figures only as the
     article gives them, with their year if it gives one, never "as of";
   - key event labels: a year (at most four digits) or a century, never a day first.
7. Living people: write in the present tense for the people today, the past tense for the past. Colonial violence,
   slavery and the slave trade, wars and massacres are named plainly in the article's measure, and the people's own
   agency, kingdoms, resistance and thought are given their place. Beliefs are told as what people hold. No people is
   called "primitive", "tribal" as a slight, or "vanished".
8. **A thin article.** If the article cannot fill the six sections without padding or repeating, write
   {"skip": "<why>"} and stop.

## Your final message
The slug; whether the checker is clean; the flags you left and why; the places the editor should read first
(disputed figures, contested origins, anything the article contradicts itself on). At most 120 words.
Edit only your own file `out/<slug>.json`; touch nothing in the repository.
