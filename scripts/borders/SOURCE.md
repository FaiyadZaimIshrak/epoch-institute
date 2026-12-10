# The borders' source

- **Dataset:** Cliopatria, the borders of political entities from 3400 BCE to 2024 CE.
- **Authors:** James S. Bennett, Edward Mutch and Edward Chalstrey, for the Seshat Global History Databank.
- **Published as:**
  - "Cliopatria: a geospatial database of world-wide political entities from 3400BCE to 2024CE", *Scientific Data* 12
    (2025), doi:10.1038/s41597-025-04516-9;
  - Zenodo, doi:10.5281/zenodo.14714684.
- **Licence:** CC BY 4.0. The site credits it on /credits/#borders and in the atlas legend, and says what was changed:
  the shapes were simplified and matched to the register.
- **Version used:** v0.2.2.
  - Downloaded on 10 Dec 2026 from
    https://github.com/Seshat-Global-History-Databank/cliopatria/raw/v0.2.2/cliopatria.geojson.zip
  - Zip: 47,151,553 bytes, SHA-256 20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003.
  - It holds cliopatria.geojson: 177 MB, 13,246 features (12,869 POLITY, 377 RELATION), 1,594 polities.
- **Kept outside the repository:** `%LOCALAPPDATA%\epoch-tools\cliopatria\`. `node scripts/borders/fetch.js` downloads
  and unpacks it there.
- **The data's own caveats, which the site repeats:**
  - one version of territory that was often disputed;
  - borders in thinly settled lands drawn conservatively;
  - entities under 5,000 km² or 50 years left out.

## The steps
1. `node scripts/borders/fetch.js`: the pinned zip, checked against the SHA-256 above, then unpacked.
2. `node --max-old-space-size=6144 scripts/borders/match.js`:
   - writes scripts/borders-match.tsv and the report (`match-report.txt` in the work folder);
   - read the report: "far", "clash", "name" and "none";
   - correct what is wrong in scripts/borders-manual.tsv, the editor's file, which always wins.
3. `node --max-old-space-size=6144 scripts/borders/make-borders.js [--check] [--report]`:
   - writes maps/borders/ and stamps /atlas;
   - build-pages.ps1 runs it whenever the source is on the machine.

## The matching on 10 Dec 2026
- **The register lacks several states Cliopatria draws:** the German Democratic Republic, the Greek junta, the later Free
  City of Danzig, the Ukrainian People's Republic and others. Their shapes are drawn under their own names, linked to no
  page.
- **Not drawn** ("x" in the manual file): present-day occupations and the territories of armed groups in present-day
  conflicts.
