# Your job: one state profile

You are writing one profile of a historical state for a history website. Your message names the **id** (also the
file's slug), the **name**, the **region** and the register's **start** and **end** years.

Work folder: `C:/Users/OMEN 16/AppData/Local/epoch-tools/thin1`

1. Read the brief in full: `C:/Users/OMEN 16/Documents/epoch-institute/scripts/kinds/POLITY-GUIDE.md`. It gives the
   voice, the six sections, the facts, the power curve and the file's exact shape. Follow it to the letter.
2. Read one finished state profile as a model of length and tone:
   `C:/Users/OMEN 16/Documents/epoch-institute/scripts/kinds/src/aghlabid-emirate.json` (a North African emirate; any file in
   that folder with "points" in it is a state profile).
3. Read your ONLY source, in the work folder: `wp/<id>.txt` (the state's Wikipedia article, saved as text). Some files
   also hold the French Wikipedia article after a line "=== The French Wikipedia article …": it is part of your source.
   Write in English; where the two disagree, leave the point out and say so in `notes`. Nothing from memory, nothing
   from the web. A fact that is not in that file is left out, however well known.
4. The article may be about the city, the dynasty or the culture rather than "the state" (Calakmul for the Kingdom of
   Kaan, the Tulunids for the Tulunid emirate, the Sican culture for Sicán): write about the state and its rulers as the
   article tells them. Keep the register's name, start and end in the file as given, even where the article gives other
   years; say so in `notes`. The key events and the power curve may run only within start and end.
5. Write the profile with the Write tool (never a shell heredoc) to `out/<id>.json` in the work folder. Leave
   `"references"` as an empty list: the editor fills it.
6. Check it (Git Bash):
   ```
   cd "C:/Users/OMEN 16/Documents/epoch-institute"
   "C:/Users/OMEN 16/AppData/Local/epoch-tools/node/node.exe" scripts/kinds/check-drafts.js polity \
     "C:/Users/OMEN 16/AppData/Local/epoch-tools/thin1/out" \
     "C:/Users/OMEN 16/AppData/Local/epoch-tools/thin1/wp" 2>&1 | grep -A40 "== <id>"
   ```
   It flags missing keys, lengths, praise words, events out of order, and every number or name it cannot find in the
   article. Fix what is wrong; a false alarm (a number written in words, a French spelling, a sentence-start word) may
   stay, and you list it in your report.
7. Read your own text once more for what the checker cannot see:
   - a sentence that speaks of its source ("the article says", "the account gives", "is described as", "in one place",
     "the lead says", "no figure is given"); a claim that something is "not recorded" or "unknown" unless the article
     says so;
   - a figure chosen where the article gives several, or a range tidied; a claim stronger than the article's;
   - a verdict of your own, or between scholars who disagree: report who holds what;
   - a summing-up moral at a paragraph's end, a rhetorical question, a dash used as punctuation;
   - BC or AD, month-first dates, American spelling ("-ize", "color", "center", "defense", "honor");
   - key event labels: a year (at most four digits), never a day first.
8. **A thin article.** If the article cannot fill the six sections without padding or repeating, write the file as
   {"skip": "<why>"} and stop.

## Rules that matter most
- Only what the article states. Past tense for the past. No praise words.
- Conquest, slavery, massacres and colonial rule told plainly, with the article's figures and whose estimate they are.
- Edit only your own file `out/<id>.json`. Do not touch anything inside
  `C:/Users/OMEN 16/Documents/epoch-institute` (read only).

## Your final message
The id; whether the checker is clean; the flags you left and why; the places the editor should read first. At most
120 words, as a plain list. Put the fuller detail in the file's `notes`.
