# The Epoch Institute — Site

## The name stays The Epoch Institute; "ePoch" is an idea of the essays (30 Nov - 1 Dec 2026)
- **What happened:** on 30 Nov the user asked to rename the site "The ePoch Institute" with a small italic e as the
  emblem (e, the base of the natural logarithm, "occurs naturally in a lot of places … just like the pattern of
  history"). It shipped (5b7e5c7f92, 6ae283273d: every title, the emblem, the wordmark, 2,630 posters). On 1 Dec, after
  seeing it live, the user wrote: "Keep The Epoch Institute. Roll back the changes. Keep the series tho. And discuss
  The ePoch Institute there."
- **So:** the name, the E emblem, the wordmark, the posters and every page are as they were before the rename. Do not
  write "ePoch" anywhere but in the Khaldun essays, where "The ePoch Institute" is offered as a way of reading the
  name (the small e for the measurable pattern, the capital for the particular epoch), never as the name. /about has
  no section on it.
- **How it was rolled back:** `git -c core.autocrlf=false checkout 4fba85efcf -- .` (every tracked file as before the
  rename, sitemap-state.tsv with it, so every lastmod is its true date again; files added since stay), then the 53
  files that are CRLF in the working copy were set back to CRLF (shared.css, shared-nav.js, share-card.js, css/,
  games.js, quiz.js, passport.js …: the list is made BEFORE the checkout, from the files the two commits differ in).
  A plain checkout here would have written all 47,000 files with CRLF (core.autocrlf is true).
- **The series (Research Series essays 15-17, "Ibn Khaldun and the data"):**
  - 15, The Number in the Name: the lifespans of the register's ended states beside e^(-age / mean life)
    (scripts/tools/essay-numbers-4.js): the 2,303 ended monarchies stand within a percentage point of the curve at
    every age, and about 18 per cent end in each fifty years whatever their age. Khaldun's 120 years is close; his
    ageing mechanism is not what the register shows; a state is not a dynasty; the curve describes the crowd, never
    one state. Never write that history "follows" e or that the curve forecasts anything.
  - 16, Young Conquerors, and 17, Three Generations (figures: scripts/tools/essay-numbers-5.js 16|17). 16: at the
    register's 2,160 usable conquests the conqueror is the younger state in 62.6 per cent (median ages 70 and 177),
    and 62.5 per cent are made in the conqueror's first 120 years; but the share of states conquered in each fifty
    years does not rise with age, and among the 678 conquests with firm years on both sides the age gap disappears
    (the essay says so). 17: father-to-child birth gaps average 32.9 years (median 31), reigns 24.5; the houses with
    three or more dated members span a median 246 years (a biased sample, said in the essay); the 94 ended empires
    take a median 118 years to their peak and 42 from the peak to half strength, which is where Khaldun's three
    generations of forty do fit. The three generations' characters in 17 are from the editor's knowledge of the
    Muqaddimah (noted in scripts/essays/notes/17-sources.md). The first idea for 16, the steppe frontier, was dropped: the register's mode field (nomadic,
    tribal, bureaucratic …) is empty for the 94 empires, the main conquerors, so it cannot say who was nomadic.
  - **Charts and /findings (2 Dec 2026; "What the Data Shows"):** scripts/tools/make-charts.js [--check] computes five
    charts from the data by the essays' own rules (survival of ended monarchies against the e-curve; the share conquered
    in each fifty years by age reached; conquests by third of the conqueror's life; father-child birth gaps; median
    life by kind of state) as inline SVG (classes dc-*, block .dchart in shared.css: --cat-0 for the data, --muted for
    a model line, --gold for Ibn Khaldun's figure; validated with the dataviz validator: the light --cat-1 gold fails
    3:1 against the surface, so it is not used for data), each with "The numbers" table. It rewrites the blocks
    between <!-- chart:<name> --> and <!-- /chart --> in the essays' sources and writes the hand page /findings from
    /privacy's head (as make-method.js; nav key series; .htaccess, deploy.sh PAGES, split-css HAND, the sitemap list,
    SEARCH_PAGES, the footer's Read column via FOOT_MORE, links from /research-series and /dataset, llms.txt).
    shared-nav.js initCharts shows the tooltip of any [data-tip] mark (hover, tap, focus; a guide line and dot on the
    survival chart's hit bands). Re-run the tool and build after the register changes; scripts/tests/findings.js
    fails while it is out of date. A new data essay adds its chart here and a section to /findings.
  - The facts about e were read in Wikipedia's "E (mathematical constant)"; Khaldun's three generations of about 40
    years in its "Asabiyyah"; the rest of Khaldun from the site's own profile and entries.

Multi-page historical research site. Static files; the reference pages (encyclopedia entries, states, days, country
histories, centuries, glossary, reading paths) are pre-built from the data by scripts/build-pages.ps1 (see
"Indexable reference pages").

## Pages
Root pages are **extensionless** files served as HTML by `.htaccess` (`ForceType`):
index · research · research-series · about · contributors · dataset · explorer · profiles · community · connections · atlas · quiz · contact · start · games · kids · search · timeline · passport · weekly · write · faiths · flashcards · race · inventions · governance · religions · journeys · compare · new (generated) · today-card · privacy · terms · support · advent · now · language-research-prize
A new root page goes into the FilesMatch list at the top of the root .htaccess as well as deploy.sh's PAGES: left out,
it goes out with no Content-Type under nosniff and browsers will not show it (/governance, 31 Oct 2026, for a few
hours). check-site.ps1 fails on a root page missing from either list, and on a folder page no .htaccess serves as HTML.
Folders with an `index` page (DirectoryIndex) and generated pages: encyclopedia/ · state/ · today-in-history/ ·
countries/ · centuries/ · paths/ · speeches/ · years/ · people/ · teachers/ · societies/ · songs/ (each has an .htaccess forcing text/html;
/folder redirects to /folder/). essays/ holds the generated essay pages only: /essays and /essays/ redirect to /research-series;
articles/ likewise holds the community article pages (/articles → /community).
maps/ — the atlas's data and outlines (generated, see "Atlas and maps").
Plus 404.html and generator.html (generator is NOT deployed — see scripts/deploy.sh).

## Menu (shared-nav.js initNav: MENUS)
**Since the front-door round (21 Dec 2026)** the bar is Discover · Read ▾ · People ▾ · Places ▾ · Events ▾ · Ideas ▾ ·
Play ▾ · About ▾, and Ideas opens in two columns: see "The front door" near the end of this file. What follows in this
section describes the menus before it (the eight-item rule, the footer following the menus and the tests still hold).

**By subject since 23 Nov 2026** (the user: the Themes menu ran off the screen; "what about the menu and page
structuring issue?"): Discover · Encyclopedia · People ▾ · Places ▾ · Events ▾ · Ideas ▾ · Play ▾ · More ▾.
- **The rule:** a column never holds more than eight items, so no panel can run off the screen; a new page goes into
  the subject it belongs to and, if the column is full, something leaves it. scripts/tests/menus.js opens every panel at
  1366 x 700 and at 1180 px, counts the items, checks the bar stands on one line and every address is a page.
- **People:** Great Lives, People by Century, Ruling Houses, Cultures and Peoples, Social Ladders, Quotations, Great
  Speeches. **Places:** Atlas, Cities, Country Histories, Empires and States (/profiles?kind=polity), States Register,
  Journeys on the Globe, Connections, Power Curves. **Events:** Today in History, Battles, Wars, World Timeline,
  Centuries, Year by Year, This Month in History, History Now. **Ideas:** Faiths Side by Side, Faith Maps, Forms of
  Government, Ideologies, Movements, Great Works, Inventions Tree, Songs in History. **Play:** History Games, History
  Quiz, Today at the Institute, Flashcards, Write in Ancient Scripts, Rise and Fall Race (the Advent Calendar takes its
  place from 1 December to 6 January: ADVENT_ON), Kids Corner, My Passport, and "Surprise me". **More** is a panel of
  two columns: Read (Reading Paths, Research Series, All Profiles, Compare, Glossary, Find Your Way In, Explore
  Everything, What's New) and The Institute (About, Open Data, Teachers' Corner, Community, Write for Us, Newsletter,
  Support, Contact).
- Out of the menus, still linked where they belong: My Week and Past Games (the games lobby, /today, the footer),
  Your Birthday (Today in History, the home page), Submit an Article (/community). "Profiles" left the bar (More → All
  Profiles; the phone menu keeps it at its head). MORE is gone: More is one of MENUS.
- **The footer follows the menus** (shared-nav.js footCols, written from MENUS itself, so the two cannot drift): a
  column for People, Places, Events, Ideas, Play, Read and The Institute; Read opens with Discover and Encyclopedia;
  FOOT_MORE adds the pages that are in no menu at the foot of their column (Your Birthday in History; Rise and Fall
  Race or the Advent Calendar, My Week of Games, Past Games; Submit an Article). The columns are a grid
  (.footer-links: seven across from 1240 px, as many as fit below, two on phones); the name, the social links and the
  newsletter stand on one row under them (.footer-base). The paragraphs below that speak of four footer columns
  describe the footer before this.
- **Each subject's menu ends with "Everything in <subject> →"** (a.nav-all, inside the menu's column, not counted
  among the eight) to its group on Explore Everything: /research#hub-people, -places, -events, -ideas, -play.
  build-pages.ps1 $HUBGROUPS has the same subjects, then Read and The Institute; each group's section has the id
  hub-<name>. $SECTIONS gained cards for great lives, cities, battles, cultures, Faiths Side by Side, great works,
  ideologies, movements, journeys, ruling houses, quotations, wars, Discover, Today at the Institute and History Now.
  scripts/tests/menus.js checks the foot links, the hub's ids, and the footer's columns at 1366 and 390 px.
- A patch script that holds backslashes is written with the Write tool, never through a shell heredoc (a quoted
  heredoc turned `'\\n'` into a line break again on 23 Nov 2026).
- **Subject hubs and kind index pages (24 Nov 2026, the plan's last part):**
  - /explore/people, places, events, ideas, play: scripts/tools/make-explore.js copies each group of Explore Everything
    (the hub block of /research, so the two cannot drift) under /research's head; css/research.css; explore/.htaccess is
    written by the tool; /explore goes to /research. Each menu's "Everything in <subject>" link goes there.
  - /empire/, /religion/, /language/, /culture/, /movement/, /government/, /ideology/, /work/, /life/, /city/, /battle/:
    scripts/tools/make-kind-indexes.js writes <folder>/index (by region, oldest first, emblem and years; head and foot of
    the built /encyclopedia/wars, with enc-page.js, which draws the header). The menus, the hub's cards and Today's Number
    link these pages, no longer /profiles?kind=…, which stays as the filtered card view. /city → /city/ (root .htaccess).
  - build-pages.ps1 runs both tools after /today (they need /encyclopedia/wars and /research built) and lists the
    sixteen pages in the sitemaps; a file named index in a profile folder is not a profile ($PROF leaves it out).
    Both tools take --check. Re-run them by a build after profiles are added.
  - **The same day:** each subject page opens with a pick of the day (a.hub-pick: a pool of sixty profiles of the subject's
    kinds baked into the page, chosen by the UTC day in an inline script right after the box, which keeps its height)
    and Surprise me (a profile of the subject's kinds from /search-profiles.js, read on the press; Play opens one of its
    cards). The index pages of cities, battles and lives have a world map of linked dots (the own entry's point, a
    life's birthplace; figure.kx-map) and every index page has Surprise me. split-css.js counts the explore pages
    into css/research.css. scripts/tests/subject-pages.js.
  - **Two duplicate entries folded** (scripts/entries/fold-entry.js <old> <kept>, the tool for it from now on): Hu Shi into
    Hu Shih, Francis I into Francis I of France. It removes the old line, card and search row, keeps the old link row's
    place, moves names, groups and forms, points the source files at the kept slug and adds the 301. A kept entry
    of added-entries.json needs the old name in its own links there too, or apply-added-entries.ps1 sets the row back.
    Then rescan the profiles that named either. Dropped site-wide: "Council of Ministers" (it linked the Council of the
    European Union on Togo, the UAE, the Nguyen dynasty) and "Yale" (the Welsh commote Ial, now found by Ial, Iâl,
    "Bromfield and Yale", "lordship of Yale", "commote of Yale"). Victor Hugo's entry names his novel in English.
The paragraphs below describe the earlier menus.
Regrouped by theme on 31 Oct 2026 (the user: Explore had grown to 22 items and looked cramped):
Since 21 Nov 2026: Discover · Encyclopedia · Profiles · Maps & Time ▾ · Themes ▾ · Play ▾ · More ▾ (Today in History
moved to the head of Maps & Time → Time; the phone bar keeps Today). A menu item's fifth field marks it "Start here"
(.start-tag: Atlas, Today in History, Great Lives, Reading Paths, History Games). Tool pages open with three plain steps
(build:howto, scripts/tools/make-howto.js HOWTO; "Got it" folds them, localStorage epoch-howto; tests/howto.js).
/discover (hand page written by scripts/tools/make-discover.js; discover.js; data/discover.json, about 2,100 cards of
profiles, well-known pictured entries and speeches; a quick look before the page; tests/discover.js) is the first item.
Before that (31 Oct 2026): Profiles · Encyclopedia · Maps & Time ▾ · Themes ▾ · Play ▾ · Today in History · More ▾.
- Maps & Time: Maps (Atlas, Faith Maps, Connections, States Register) | Time (World Timeline, Centuries, Year by Year, Country
  Histories, Rise and Fall Race, Power Curves). "States Register" and "Power Curves" (/state/ and /explorer; the page titles
  kept) since 4 Nov 2026.
- Themes: Societies and ideas (People, Ruling Houses (/encyclopedia/dynasties, 8 Nov 2026), Forms of Government, Social Ladders, Inventions Tree, Great Speeches, Songs in History) | Read and discover (Reading
  Paths, Research Series, Glossary, Find Your Way In).
- Play: History Quiz, History Games, Flashcards, Write in Ancient Scripts, Kids Corner, My Passport, and "Surprise me" (also a dice
  button in the header since 4 Nov 2026, #nav-surprise-btn [data-surprise]: hidden at 480 px and below, where the phone
  menu has it, and at 1161-1279 px, where the links fill the bar and Kids mode's wider fonts ran into the buttons).
- More (the Institute): About, Research Hub, Open Data, Teachers' Corner, Community, Submit an Article, Write for Us
  (/contributors), Newsletter, Contact.
Every item has a short line under its name; the panels (.nav-mega, columns with .nav-col-h headings) open on hover,
click or ArrowDown and are shifted to stay 12 px inside the window (place()); opening one closes the others. A click
after the pointer has opened a panel keeps it open and a second click closes it (until 31 Oct 2026 that first click
closed it, so a menu clicked with a mouse or tapped on a tablet wide enough for the bar only flashed; scratchpad
gov/menu-test.js: mouse, keys, Edge touch, WebKit iPad). A new
page goes into MENUS (or MORE) with its page key, and into the footer. The bar is centred on one line (gap 24 px up to
1365 px) and gives way to the menu button at 1160 px and below; between 600 and 1160 px the phone menu opens as a 420 px
panel at the right. The phone menu: the Display row, Profiles, Encyclopedia, Today in History, then one folding group
(details.nav-dd-sec) per menu, the group of the current page open. The footer has four columns (Collections / Maps &
Time / Themes & Play / Institute) and the newsletter; the footer of every page except /contact starts with "Spotted a
mistake on this page? Suggest a correction" (/contact?topic=correction&page=<path>). Page keys for initNav / body[data-nav]: profiles, encyclopedia, states,
today, atlas, countries, centuries, explorer, connections, paths, quiz, glossary, series, dataset, research,
community, about, contributors, contact, start, games, kids, speeches, songs, timeline, years, people, passport, teachers, write, faiths, flashcards, race, societies, inventions, governance, religions, journeys, dynasties, home. The header also
carries the Kids mode star
(see "Kids mode") between the shelf and the theme toggle. At ≤480 px the star and the theme toggle leave the bar (it
holds search, shelf and the menu button; with five controls the menu button fell off a 390 px screen) and the phone
menu opens with a "Display" row (#nav-dd-theme, #nav-dd-kids) that works the same switches.

empire/* — 507 extensionless profile pages (94 empires + 413 states), religion/* (30), language/* (32), culture/* (65)
movement/* (35), government/* (20), ideology/* (20), work/* (52), life/* (92), city/* (110) and battle/* (103), the profiles of the other kinds (see "Kinds of profile"); each folder's .htaccess
forces text/html, and /empire, /religion, /language, /culture, /movement, /government, /ideology without a page go to /profiles (?kind=). All generated by generator.html — regenerate with
scripts/regen-profiles.ps1 (headless Edge, no browser needed; byte-identical output; each page goes to its profileUrl)
logos/<Profile Name>.png — emblems at most 240 px, logos/thumbs/ 104 px (profile grid, related and compare lists); the
full-size originals are in logos-src/ (not deployed; the share posters are drawn from them). After adding or replacing an
original run scripts/resize-logos.ps1. 38 profiles have generated monogram placeholders (gold ring + initial, Oct
2026) until real emblems are found. The 34 religions and languages have emblems in the same house style with a sign of
the faith or a letter of its script (ॐ, ☸, ੴ, cuneiform 𒀭, Ifá marks, a Maya 13 …): scratchpad kinds/emblems.html draws
them on a canvas in headless Edge (real script shaping and font fallback) and kinds/save-emblems.ps1 saves them to
logos-src/; checked by eye on its contact sheet (no contested symbols: no swastika, no Othala or Algiz rune). The 30
cultures and movements (Oct 2026) likewise: a sign of their own where one is well attested (an Indus seal's fish sign,
Minoan horns of consecration, a Lapita dentate band, the Etruscan and Phoenician letters, a broken chain, 自強, स्व …),
otherwise a letter.
data/history.json, data/international-days.json — Today in History data (built by scripts/); data/days/<mm-dd>.json —
one day each for the home strip and the Today in History index (written by build-pages.ps1, see the day pages)
Every page head: theme-color metas (dark #0b0c10 / light #f4efe4) and the inline theme snippet, which honours the
OS scheme on a first visit (stored epoch-theme wins) and sets data-kids="1" when epoch-kids is stored. In Kids mode
(that, or /kids's own data-kids="1") it also preloads the two Kids fonts (nunito-normal-latin, baloo-2-latin), so they
come with the stylesheet instead of after it: arriving late, Nunito re-wrapped long facts and moved the page (38 of 192
Kids page/width pairs, 29 Oct 2026). The snippet
lives in build-pages.ps1 ($THEME), generator.html and every hand page; the builder hashes pages without it (sitemap
lastmod), so changing it dates no page ($THEME0, the pre-Kids snippet, only bridges the old hashes). llms.txt at the root describes the site for AI crawlers.
Analytics (every page head, one line: $GTAG in build-pages.ps1, generator.html, the hand pages): the page view is
queued in dataLayer at once and gtag.js itself loads after `load` and an idle moment (Oct 2026: loaded with the page
it cost a phone 250-310 ms of main thread). Pages are hashed with the old snippet ($GTAG0), so the change dated none.

## Shared files
- /shared.css — all CSS, the one stylesheet to edit (fonts: self-hosted variable woff2 in /fonts, @font-face at the
  top; pages preload the latin Crimson Pro and Cinzel files). Pages do NOT load it (since 29 Oct 2026): scripts/split-css.js
  cuts it into css/pages.css (every generated page and profile: 30 KB compressed) and css/<page>.css (each hand page
  and 404: 14-21 KB), where a page used to wait for all of it (67 KB) before its first paint. A rule goes into a file
  when every class and id its selector needs can occur on those pages (their class/id attributes - all pages, not a
  sample -, their inline scripts, every script they load including the lazy ones they name, generator.html's
  template, the builder's class strings; names put together in scripts count by their stem, 'gm-cl' + n). Rules keep
  their order and @media blocks, so a page renders exactly as with the whole file: checked by comparing every computed
  style of every element of 70 pages, desktop, phone (dark) and Kids mode, with search, share panel and menu open
  (scratchpad speed2/css-equal.js). build-pages.ps1 runs the split at the end; after editing only shared.css or a hand
  page's markup run `node scripts/split-css.js` yourself (check-site.ps1 fails while css/ is out of date). A new hand
  page needs its name in HAND there and a <link href="/css/<page>.css">. shared.css stays deployed for the poster
  template (scripts/posters/poster.html). A picture cropped to fill its box (object-fit: cover) keeps its upper part
  (object-position: center 25%, the "Alignment pass" block: the centre cut heads off portraits); emblems drawn whole
  (contain) stay centred. Checked by eye and by a layout audit of 59 pages at 390/768/1024/1280 px and in Kids mode
  (scratchpad audit/layout-audit.ps1: anything wider than the page, overlapping or cut text, broken pictures).
  WCAG 2.2 AA pass (6 Nov 2026): scripts/tools/a11y-audit.js runs axe-core (EPOCH_AXE or EPOCH_PW: a folder with axe-core;
  [--modes=light,dark,kids] [--phone] [--json=] [paths]) over lib.js KINDS. Fixed: labels drawn at partial opacity in the
  light theme (2.2-4.2:1) drawn whole, links among text underlined (.gl-list dt, .inv-list, .st-ties, method notes),
  maps holding links are role="group" not "img" (MapSvg, connections-map.js), picture credit links 24 px tall, essay
  tables focusable regions named by their caption, Galician-Portuguese tagged gl. Left as they are: the /centuries/ bar
  (narrow columns; the same centuries are linked full size below it, the 2.5.8 equivalent exception) and lang="wdt"
  (Wendat: a registered subtag that axe's list lacks). Re-run 8 Nov 2026 over the pages since (work/ profiles, Six
  Degrees, Who Said It?, people by region, the newest ladders, songs and entries, /weekly, /new; three modes): only Six
  Degrees' links in running text ("You are at <entry>", the route) were told by colour alone; now underlined. The block is the "WCAG 2.2 AA" section near the end of shared.css.
  Form fields take --field-border (3:1 against the page in both themes and Kids mode; --border, 1.4-1.7:1, is for
  cards and rules): one rule at the end of the file sets it on every bordered input, select and textarea not focused.
  Layout shift (CLS) fixed Oct 2026, keep it so: nothing above content may arrive late. The atlas's region buttons are
  in its HTML (build:atlas-presets, written from $PRESETS), /state/'s empty list holds a screen's height until the
  register arrives, the explorer's tabs have a fixed line height and the page preloads Source Sans 3, and the century
  bar (.ref-centuries, century and people pages) is a grid of equal cells above 700 px, so a late font re-wraps no
  chip (it moved one a line up: CLS 0.08). Test with scratchpad pw/cls-trace2.js and FONT_DELAY=1500. On a slow
  connection the fonts come seconds after the page (the live crawl of 28 Oct measured CLS up to 0.23 from the swap):
  the tokens name fallback faces sized like the fonts ('Crimson Pro Fallback', 'Cinzel Fallback' on local Georgia,
  'Source Sans 3 Fallback' on Arial; size-adjust calibrated so 95% of 3,128 paragraphs and 99% of titles keep their
  line count, scratchpad t/fontcal.html; ascent/descent from t/fontmetrics.html). Kids mode likewise: 'Nunito Fallback'
  (Arial 400 at 101.25%, Arial Bold 600-900 at 99.75%) and 'Baloo 2 Fallback' (Arial Bold: 90% for 400-600, 95% for
  700-900), from t/kidsmetrics.html and t/kidscal.html at Kids sizes (89-94% of text and interface lines, 99.6-99.8%
  of titles): Kids pages with the fonts 1.5 s late went from CLS 0.08-0.10 to about 0 (KIDS=1 FONT_DELAY=1500
  pw/cls-trace2.js). Re-measure if a font file changes.
- /shared-nav.js — initNav(activePage), escHtml(), buildPagination(), isValidEmail(), sharing (sharePoster, the share
  panel, scoreCard: see "Sharing"), in-app browser detection (EPOCH_INAPP, see "In-app browsers"). The old contact modal
  is gone; openContactModal() now just opens /contact. Also: the "My shelf" nav bookmark (saved pages + recently
  viewed, localStorage epoch-shelf/epoch-recent, reading pages only), the reading-progress line on /empire and
  /encyclopedia entry pages, "Surprise me" (Explore menu: random profile/day/century), the footer ✦ quotation, the
  site search (see "Homepage and site search") with its warm-up (only on hover/focus of the search button, or
  window.warmSiteSearch(): the index is ~650 KB compressed, so no page fetches it unasked), and hover prefetch: a
  speculationrules block (prefetch, eagerness moderate, same-site links except /contact, /feeds/ and data files;
  Chrome and Edge, others ignore it; only with a mouse, (hover: hover) and (pointer: fine): matching the rules against
  every link cost a slowed phone up to 200 ms on long lists, for a gain only at the tap). Startup measuring (back-to-top, reading progress, enc-page.js's century bar)
  waits for requestAnimationFrame: reading layout at once forced a whole layout mid-build (363 ms on /about, phone). Newsletter: subscribeNewsletter(email, source) posts
  {kind: newsletter, email, source} to /send.php (see "The site's mail"); every newsletter form calls it, so a page
  never needs more than shared-nav.js for it; newsletterPrompt(source) is the one-line form shown after the daily quiz and the Daily Ten
  (form[data-nl], handled in initNav; hidden once localStorage epoch-nl is set). shareThis(text, url, btn):
  navigator.share, else copy; any button with data-share-text (+ data-share-url) shares on click. Reading-path
  journeys: reading pages visited are kept in epoch-seen (capped at 3000); a path page ticks them, shows the
  progress and "Continue: <next stop>" (epoch-paths); a step opened from a path (epoch-path) shows the slim bar
  .path-journey at the foot of the stop ("Stop 3 of 9 · Next: … →"). The header search takes profiles from
  EMPIRES when present, else from /search-profiles.js (SEARCH_PROFILES, written by build-pages.ps1) — the generated
  pages do NOT load shared-data.js. The theme toggle also rewrites the theme-color metas. The page-transition click handler reads a link's address as
  text: an SVG `<a>`'s .href is an SVGAnimatedString (it once sent the country bubbles to /countries/[object …]).
- /shared-data.js — core data: EMPIRES (769: 94 empires, 413 state profiles with an `id`, 30 religions, 32 languages, 65 cultures, 35 movements, 20 forms of government, 20 ideologies, 20 great works and 40 great lives with a `kind`), EMPIRE_INFO, REGIONS, ERAS, EVENTS, TRANSLATIONS, toSlug().
  Loaded by the hand pages that use it (profiles, explorer, quiz, faiths, passport, search, compare, race; the home
  page asks for it after it has loaded, for the quiz). The profile pages loaded it until 21 Dec 2026 and used nothing in it:
  see "Speed, smoothness and SEO". Since Oct 2026 NOT by about, atlas, connections, dataset, research, research-series, timeline, write, community,
  contact, contributors (these three used it only for the Formspree address until 29 Oct) and the encyclopedia/,
  state/ and today-in-history/ indexes (they used nothing in it; 59 KB compressed each): a page that starts to need it
  must load it again.
- /enc-page.js — script of the generated pages (initNav from body[data-nav], random entry/state, citation copy,
  lazy state mini map, century bars scrolled to the current century on phones); its IDX_V is written by build-pages.ps1
- /share-card.js — EpochCard: score posters for the games and the daily quiz (see "Sharing"); loaded on demand
- /quiz.js — EpochQuiz: today's puzzle (home page and /quiz, same puzzle and streak) and practice rounds (/quiz).
  Needs shared-data.js, shared-nav.js (escHtml, searchFold, SEARCH_INDEX_SRC) and home-data.js. The answer
  suggestions load the search index only when the guess field is first touched (pointerdown/keydown).
- /atlas.js — the atlas app (loaded only by /atlas, after maps/basemap.js and maps/atlas-data.js)
- /point-descs.js — POINT_DESCS (632 KB compressed), loaded by the explorer only when an empire is first picked or
  searched (loadPointDescs; the dots are drawn again when it arrives)
- /d3-geo.js — the parts of d3 the globes use (d3-array 3.2.4 + d3-geo 3.1.0, the versions inside d3 7.8.5, as their
  own UMD builds: 54 KB instead of 280 KB, same results), self-hosted, loaded on demand by the home globe, atlas.js,
  faith-map.js and Globe Hunt (games.js) as `/d3-geo.js?v=1`. Only the explorer still loads full d3 (charts) from cdnjs.
- /empire-profiles.js — EMPIRE_PROFILES, loaded only by profiles and generator.html
- /epoch-stats.js — radar-chart stats, loaded by profiles and empire pages
- /test-yourself.js — TestYourself.mount(el): the "Test yourself" section at the foot of profiles, century and path
  pages (see "Test yourself"); loaded when the section nears the screen, without `?v=` (10-minute cache)
- /flashcards.js — the Flashcards page (see "Flashcards")
- favicon.svg / favicon.ico / apple-touch-icon.png / logo.png (Organization logo in the home page's JSON-LD) /
  favicon-192.png (logo.png downscaled). The icon beside Google's results comes from the HOME PAGE's icon links only, and
  Google's favicon guide takes BMP, GIF, ICO, PNG or JPEG (not SVG), larger than 48 px: so index lists favicon-192.png
  first, then the .ico, then the SVG (the other pages keep svg + ico; changing all 40,000 heads would only churn their
  lastmod). The icons first went up on 23 Oct 2026, so Google's results showed a globe for a while; Search Console's
  Request indexing on the home page hurries it (docs/SEARCH-CONSOLE.md, the owner's guide: a Domain property verified
  by a DNS TXT record at Cloudflare, since the late-loaded Analytics tag may fail Google's Analytics check).
  Every hand page but 404 carries JSON-LD (BreadcrumbList + its page: WebPage, CollectionPage, AboutPage, ContactPage,
  Map …; the description is the page's own meta description); the home page's Organization and WebSite name
  alternateName "Epoch Institute" (Google's site name). build-pages.ps1 keeps /connections' "Connections Map of N
  States" (title, og:title) at the register's count.

Caching (.htaccess): scripts a year, CSS a month, JSON a week, HTML always revalidated (the extensionless hand pages
get their Cache-Control in the FilesMatch block: ExpiresByType never reached them, and until 29 Oct 2026 they went out
with no cache header, so browsers kept them as long as they guessed). shared.css, shared-data.js,
shared-nav.js and enc-page.js are kept only 10 minutes (then stale-while-revalidate): EVERY page loads them WITHOUT
`?v=`, so changing them needs no rebuild and one cached copy serves the whole site (so are scribe.js and faith-map.js,
which the language and religion profiles load without `?v=`, and test-yourself.js). Until 29 Oct 2026 the hand pages
loaded them with `?v=`, a second address: a reader going from the home page to an entry downloaded 102-169 KB again
(+0.25-0.45 s first paint from Stockholm). Never give them a `?v=` again. For Cloudflare they and css/ also carry
`Cloudflare-CDN-Cache-Control: max-age=120` (no stale copies): on 8 Nov 2026 its edge, honouring stale-while-revalidate,
served the pre-deploy shared-nav.js and css/ for over an hour, so /support's menu and footer and the cookie bar were missing. The stylesheets in css/ are kept the same
10 minutes (css/.htaccess) and are linked without `?v=` too. Every other script tag carries a `?v=N`
cache-buster: when you change such a file, bump its `?v=` on every page that loads it. data/*.json are sent as
text/javascript (data/.htaccess) because the server does not compress application/json.

## Earning from the Institute (plan of 8 Nov 2026; docs/REVENUE.md is the owner's checklist and log)
The user's answers: all four streams (reader support, teaching packs, prints and book links, advertising), run by the user
as an individual (so "support", never "donate"; no personal name on the site: "run by its editor"), paid out in the UK.
Principles: the site stays free with no paywall; products are made only of the Institute's own work (maps on Natural
Earth, data, timelines, quizzes, essays), never the Wikipedia-derived encyclopedia text or Commons pictures; the three ETCSL
song pages (CC BY-NC-SA: Gilgamesh, Ninkasi, Kesh) and Kids mode / the Kids Corner never carry ads or prompts to pay.
- **Phase 1 (shipped 8 Nov 2026):**
  - **Pages:** /privacy, /terms (texts CC BY-SA 4.0, data CC BY 4.0, maps CC BY-SA, pictures per credit, ETCSL
    non-commercial, the name and emblem excluded) and /support (Ko-fi https://ko-fi.com/the_epoch_institute, both buttons
    to its main page, which offers monthly; Friends of the Institute wall, empty until a supporter agrees to be named).
    All three are hand pages written by scratchpad d3/legal.js from /about's head, class legal-page; registered in
    .htaccess, deploy.sh PAGES, split-css HAND, the sitemap list and SEARCH_PAGES.
  - **Consent:** every analytics line (build-pages.ps1 $GTAG, generator.html, the hand pages; $GTAG0 unchanged, so no
    page is dated) sets Google consent mode before config: analytics_storage granted only when localStorage
    epoch-consent is 'yes' and the page is not in Kids mode; ad storage always denied.
  - **The cookie bar:** shared-nav.js initConsent shows .consent-bar at the foot until a choice (Allow / No thanks), never
    in Kids mode; [data-consent-open] reopens it (the footer's "Cookie settings", /privacy); window.epochConsent.
  - **The footer:** Privacy · Terms and licences · Cookie settings; Support in the Institute column and the More menu.
  - **Support prompts:**
    - supportLine() in newsletterPrompt: one line after a daily game, at most once a UTC day (epoch-support-day);
    - $SUPFOOT at the foot of essays and reading paths (.sup-foot);
    - both hidden in Kids mode and print.
  - **About:** "How we work" says what every page rests on (named sources, scholarly presses for the entries' Sources)
    and how texts are checked against them, and who runs the Institute. Since 4 Dec 2026 (the user: "rework the how we
    work part to not highlight the part whether ai or humans were used; focus on the process, that we feature info that
    are academically credible") neither /about nor /method (make-method.js) says who or what writes the drafts; they
    describe the process. Never write that the texts are written by historians or by hand either.
  - **Measuring:** a click on any [data-ga] element sends that GA4 event (support_click with data-ga-src;
    newsletter_signup from subscribeNewsletter).
- **Next:**
  - phase 2: classroom packs (make-packs.js, own questions, maps and timelines only), book links (Open Library ISBNs to
    Bookshop.org UK and Amazon UK, rel="sponsored", with a disclosure), /shop, the newsletter's welcome gift;
  - phase 3: print designs (make-prints.js, A2 at 300 dpi from own data) and the essays as an ebook;
  - phase 4: Journey by Mediavine ads, with slots only on reference pages, height reserved, after consent, never on the
    excluded pages, and a check-site rule.

## The site's mail (send.php)
Every form posts to /send.php, the Institute's own PHP mail handler on the hosting (PHP 8.2 there, written for 7.4+;
`GET /send.php` is a health check: php, mail, uploads, maxUpload, private folder), which mails it to the Institute's
mailboxes on the same server (Exim; MX mail.the-epoch-institute.org), routed by `kind` and /contact's `topic` in ROUTES
at the top of the file: research@ gets articles, corrections, topic ideas, writing and data questions and applications;
outreach@ press and partnerships; info@ opinions, newsletter sign-ups and other messages. The recipient never comes
from the request. Subjects say what it is ("Correction: /page", "Article submission: <title>"); the reader is the
Reply-To (names always quoted or encoded: "Eve Bcc: x@y" must stay a name); From is "Epoch Institute website" <the
mailbox>, sent with -f the mailbox. Forms and fields (FIELDS): contact (name, email, page, message), article (name,
email, profession, affiliation, title, article text, file: .docx .doc .odt .rtf .pdf .txt checked by their first
bytes, 10 MB; a file or at least 100 words), opinion (name, opinion; at most 5 links), application (name, email, role,
region, interests, message), newsletter (email, source). Only https://the-epoch-institute.org may post (Origin, else
Referer); `_gotcha` is the honeypot (thanked, not sent); limits per sender (hashed IP, CF-Connecting-IP first) 5 in
10 minutes and 30 a day, 300 a day in all (429 with the mailbox to write to). Answers JSON to fetch/XHR (Accept:
application/json), else a small thank-you or error page (/contact without JavaScript: its form's action is /send.php
with a hidden kind=contact). The private folder /home/theeiorh/epoch-mail (outside public_html; never deployed; falls
back to public_html/.epoch-mail with its own deny .htaccess if PHP may not write there) keeps inbox/<year-month>/ (a
copy of every message and file, pruned after 30 days), subscribers.csv (date, email, source; no address twice: the
newsletter list), log/<year-month>.log (time, form, mailbox, size, result; no content), rate/ and salt. .user.ini asks
for a 12 MB request limit and display_errors Off, but the host does not read it (29 Oct 2026: GET still showed its own
1 GB limit): send.php's own 10 MB check and its ini_set('display_errors', '0') do the work. Only a request over the
host's post_max_size would print PHP's warning before the script runs (PHP 8), turning the JSON into a page. Pages post with fetch (contact,
contributors, subscribeNewsletter in shared-nav.js) or XMLHttpRequest (/community's postForm, for upload progress),
and on failure show the handler's reason and the mailbox to write to. Tests: scratchpad mail/test-send.js (the
handler under PHP 7.4 and 8.3, with EPOCH_MAIL_TEST: .eml files instead of mail(); portable PHP in
%LOCALAPPDATA%\epoch-tools\php74 and php83) and mail/test-forms.js (every form in the browser, /send.php routed to
the local PHP). docs/MAIL.md is the owner's guide. The newsletter itself (D2, 8 Nov 2026) is drafted, never sent, by
scripts/newsletter/make-issue.js [--week=<Monday>] [--since=] [--max=6]: the newest release notes of whats-new.tsv (the
rest as "And N more" to /new), each day's anniversary (data/days hero), the first day's Song of the Day and the week's
numbers of the daily games, as issue-<date>.html (inline styles) and .txt in scripts/newsletter/drafts/ (git-ignored);
the owner sends it from info@ with the subscribers in Bcc (docs/NEWSLETTER.md). Until 29 Oct 2026 the forms went to Formspree (formspree.io/f/
mpqkezdj; its old newsletter sign-ups and the Research Series "Notify me" sign-ups are still there: the owner copies
them, then deletes the form). Do not bring a third-party form service back.
No Google service but Analytics: until 29 Oct 2026 two Google Apps Scripts (not in this repo, run from the owner's
Google account over Drive and Sheets) served the home page's announcements (a Drive folder), /community's articles and
opinions and its two forms, and /contributors' list and form. The site no longer calls them (the user's choice: no
dependency on Gmail or Drive; Analytics kept): the one opinion and the contributors' row were copied into the pages,
the announcement poster and the only community article (Sati Pratha: /articles/sati-pratha answers 410 Gone, root
.htaccess) were removed. docs/APPS-SCRIPT.md is the owner's guide to saving what only Drive holds (five article
submissions never published, the opinions and applications sheets) and archiving both web apps (one still lists
every submission publicly until then). Do not bring Drive, Docs or Apps Script back into the site.

## Contact, contributors and open data
- `/contact`: six topic cards (correction, suggest, write, data, press, other: heading, hint, placeholder, the mailbox
  (`box`, as send.php's ROUTES) and the team named in the thank-you follow the topic), `?topic=` and `?page=` preselect
  them; thank-you panel with next steps and a newsletter field; side column with the three addresses (copy buttons;
  mailto links fail for readers without a mail program), social links and short answers. ContactPage + contactPoint
  JSON-LD. It posts to /send.php (see "The site's mail").
- `/contributors` is "Write for the Institute": three ways to take part, the application form inline (to research@
  through /send.php), the list of contributors (static cards in the page: add one before "Your name here").
- `/dataset` is "Open Data". build-pages.ps1 writes the downloads as root files: epoch-institute-states.csv,
  epoch-institute-state-relations.csv, epoch-institute-states.json (the register; empire capitals from
  empire-facts.js), epoch-institute-power-curves.csv/.json (one row per point), and the page's `build:open-data`
  block (counts, samples, columns, Dataset JSON-LD). The old epoch-institute-empire-dataset.csv/.json addresses
  redirect (301) to the power curves.

## Deployment
Push to master → GitHub Actions (.github/workflows/deploy.yml) runs scripts/deploy.sh, which copies the site to
/home/theeiorh/public_html/ over SSH with rsync (server905.web-hosting.com, port 21098; repository secrets
SSH_PRIVATE_KEY, SSH_HOST, SSH_PORT, SSH_USER; the host key comes from ssh-keyscan). The server is in SINGAPORE
(server905-2.web-hosting.com, 209.74.67.182, LiteSpeed, HTTP/2, brotli, no HTTP/3): from Stockholm a round trip is
0.2 s, a cold page's first byte 0.75-1.0 s and its first paint 1.9-2.6 s, and about 1 connection in 15 loses its first
packet (measured 29 Oct 2026, scratchpad pw/live-speed.js, live-warm.js, ab-critical.js: dropping the font preloads or
lowering the scripts' priority gave no dependable gain). The host's own network is the weak link, not the distance: on
the evening of 29 Oct 2026 a 100 KB file took 4.9 s on average from here (max 24.7 s, 8 of 49 tries over 8 s) and the
same size from Vultr's Singapore server 1.7 s (max 3.1 s), over the same line; pages then took 10-80 s, and minutes
later under 2 s (scratchpad speed2/probe.tsv, pw/waterfall.js; check-host.net: 0.09 s from Jakarta, 0.7-2.8 s from
Europe). The owner's PC also has Avast's HTTPS scanning in every connection, which queues the files further. Every KB
counts on that line: hence css/ (above). The domain's DNS is at
Cloudflare (name servers clara/cesar.ns.cloudflare.com), and since 8 Nov 2026 the site and www are PROXIED (Full (strict),
`mail` DNS only, Bot Fight Mode off for the workflows' checks; answered from Stockholm here, pictures cf-cache-status HIT,
pages still DYNAMIC from Singapore). Cloudflare also served a robots.txt of its own (Security → Bots, "Manage robots.txt"), which put a block before the site's that disallowed Baiduspider and PetalBot (search engines) with the AI training crawlers; "Block AI bots" answers GPTBot with 403. Since 8 Nov 2026 the repository's robots.txt says it all itself (training crawlers out, search engines and AI search in, ai-input=yes, ai-train=no), and the owner is to switch the managed file off. Next, docs/CLOUDFLARE.md "Pages at the edge": a purge-only API token and the zone ID as
the secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID (the deploy's step "Purge Cloudflare's copies" purges everything
after each deploy, and is skipped without them), then a Cache Rule keeping pages 4 hours at the edge (not send.php,
/feeds/, sw.js, offline.html). docs/DEPLOY.md has the setup, dry
runs (Run workflow with "Dry run", the default; runs from any branch but master are always dry; DRY_RUN=1 by hand),
deploys by hand (Linux, macOS or WSL: Git Bash has no rsync) and rollbacks (revert and push, or Run workflow with a
Commit). Until 27 Oct 2026 cPanel deployed from its own clone of the repository by running .cpanel.yml; the clone
(95,718 inodes, 2.8 GB) put the account over Namecheap's 200,000-inode backup limit, so after the first deploy over SSH
it was taken off cPanel's Git list and deleted (201,865 → 106,147 inodes) and .cpanel.yml removed (git history has
it). cPanel's Git list still holds the-epoch-institute, an April 2026 clone of Rimonis/the-epoch-institute (324
inodes): never press Deploy there, its old .cpanel.yml would copy April's files over the site. deploy.sh reproduces
.cpanel.yml line by line (each step names its line): its lists at the top are the copy rules. New top-level files must match a root pattern there (*.html, *.css, *.js, *.csv, *.json,
.htaccess, send.php and .user.ini by name; *.txt, *.xml, *.svg, *.png, *.ico) or they won't be deployed. send.php is the
forms' mail handler (PHP on the host: see "The site's mail" and docs/MAIL.md); .user.ini holds its PHP settings (which
this host ignores), and .htaccess keeps .user.ini from being served. rsync writes to a temporary file and renames
it, so a page opened during a deploy never gets a half-written shared.css/shared-nav.js (with cp it could, and kept
the broken copy in its cache - Oct 2026). Files are compared by checksum (--checksum --no-times: a fresh checkout gives
every file a new time), so only changed files are sent and unchanged ones keep their time and Last-Modified; the
server reads the whole site once per deploy to compare (a few minutes). encyclopedia/, state/, today-in-history/,
countries/, centuries/, paths/, speeches/, years/, people/, essays/, articles/, teachers/ and societies/ (GENERATED) use rsync
--delete, so pages removed from the repo also disappear from the server (a FILE of the same name at the root is
removed first: /paths was a file until Oct 2026); nothing else in public_html is deleted except the old files of
.cpanel.yml's last three lines. Root pages are copied by name (PAGES: index, about, … write, faiths): add new ones
there. css/ is one of DIRS and goes out before the pages, which link it. The script deploys only a clean checkout of a commit (no changed, untracked or ignored deployed files, no CRLF
from core.autocrlf), stops before sending anything if a listed file or folder is missing, and fails loudly on any
SSH or rsync error; the workflow then checks that the home page answers.
Before anything is sent (since 7 Nov 2026) the workflow's `check` job runs on a Windows runner (check-site.ps1 needs
Windows PowerShell 5.1: System.Web's JSON parser, backslash paths; autocrlf off so css/ compares byte for byte):
scripts/check-site.ps1 and scripts/tools/crawl-static.js --strict (every rule but stray spacing fails it); the deploy job
needs it, so a broken build never goes live.
**Actions minutes (19 Dec 2026):** from 16 to 19 Dec every workflow was refused (a job with no runner and no steps: the
account's Actions minutes were used up; the owner then took GitHub Pro, 3,000 minutes a month). The Windows jobs cost
double, so the browser tests left deploy.yml for .github/workflows/tests.yml: weekly (Monday 06:30 UTC), Run workflow,
and a push that changes one of its listed feature scripts (not shared-nav.js, enc-page.js, passport.js or faith-map.js,
which the build stamps on almost every push: run the tests locally before a release that changes them). A Deploy
started by hand is a DRY RUN unless "Dry run" is unticked: green, and nothing sent.
After deploying, run scripts/ping-indexnow.ps1: it submits the pages the last build changed
(scripts/changed-urls.txt, written by build-pages.ps1; gitignored) to IndexNow. The key file
7887eeb120e9bc53cc20304b26431942.txt at the root proves ownership — keep it deployed.
The daily RSS feed, /feeds/today.xml (Today in History + the entry of the day, the last 14 days), is not deployed:
.github/workflows/daily-feed.yml builds it every morning at 00:05 UTC (and after a push that changes data/days,
home-data.js or its script) with scripts/make-feed.ps1 (pwsh-compatible) and writes it into public_html/feeds through
cPanel UAPI Fileman::save_file_content (upload_files as a fallback), with the secrets CPANEL_HOST, CPANEL_USER and
CPANEL_API_TOKEN. The deploy only makes feeds/ and copies feeds/.htaccess (RSS type, 1-hour cache), never
feeds/today.xml; check-site skips /feeds/ links. Home, the Today in History
pages and the footer link it.

## Indexable reference pages (SEO)
scripts/build-pages.ps1 (Windows PowerShell 5.1; keep the file saved with a UTF-8 BOM) writes from the data:
- `/encyclopedia/<slug>` — 32,149 entry pages: description gold-linked at build time with the encyclopedia page's
  rules (scripts/lib/enc-fn.ps1, a copy of the scratchpad enc2/enc-fn.ps1 — keep both in step with ENC_FN), picture
  and credit, profiles and state histories that mention it, a war's battles, see also, previous/next A–Z entry,
  citations; `/encyclopedia/browse/<letter>[-n]` (A–Z, 100 a page), `/encyclopedia/conflicts/<century>`;
  `encyclopedia/index-data.js` (slim index for the search on /encyclopedia/, 575 KB compressed: the page loads it
  only when its search or a chip is touched, a query is in the address or Random entry is pressed; until then the
  chips show ENC_COUNTS, the counts by type the builder writes into the page's `build:enc-counts` block).
  Entry pages link their century (/centuries/<c>, from the dates: an event's first year; a person's working life,
  two thirds from birth to death) and term entries link the glossary.
  Read further (8 Nov 2026, D1): an entry links its Wikipedia article and Wikidata item (.enc-further above the cite box,
  hidden in Kids mode; "sameAs" on the Article's "about" in the JSON-LD) from scripts/entry-wikidata.tsv, written by
  scripts/tools/entry-wikidata.js [--report=f.tsv]: the name's article (redirects followed, disambiguation pages refused)
  is kept only where something besides the name agrees: the entry's picture is the article's lead image or the item's
  P18 (pic, 22,657), the item's own years meet the entry's dates (years, 3,631: a person must be a human, P31 Q5, within
  30 years; anything else within 50 and not a human), or with no years the entry and the article's first four sentences
  share six content words and a third of the shorter (text, 1,439; samples read at each step: below that the Nzakara
  people matched the Nzakara language, "Indian Army" the present-day army). 27,335 of 33,715; an item two entries claim
  stays with the one named exactly as the article. Scope: "same" (the article, or a spelling of it: 26,609) gets sameAs
  and the Wikidata link; "section" (Wikipedia sends the name to a section of a broader article: 95, linked to the
  section) and "redirect" (to a broader or other article, a battle to its campaign, Burma to Myanmar: 631) only the
  Wikipedia link. scripts/entry-wikidata-manual.tsv is the editor's (wins; "-" for none). Responses cached in
  %LOCALAPPDATA%\epoch-tools\wd-cache (the query service in batches of 250, the extracts 20 at a time).
  The check found 44 entries whose picture came from a namesake's article at the merges (the village of Kanye had
  Kanye West, the Mongol prince Duden the German dictionary, Ferns the plant, Panduranga the god Vithoba, Valuk an
  armoured vehicle, Gajayana a train; and 19 found by a second rule: a person matched by the picture whose item lived
  far from the entry's dates, or after every year its description names, as the Han princess Liu Xijun had a present-day
  singer and Jean Lamour the ironworker a French politician): taken off by scripts/added-entries.json "nopicture" ([slug, what it showed];
  apply-added-entries.ps1 clears the entry, its preview card and the files), Champa's governance section picture
  (Vithoba) went with them and home-data.js's Phaenomena puzzle lost its picture (home-data.js?v=28). Ten got the right
  picture from their own article (Ferns, the Erzberg mine, the Deluge's map, Kanye, Türkmenbaşy, Taksony in the Chronicon
  Pictum, Kgosi Galeshewe, Cranach's George of Saxony, Jacob Sturm, Zulfiqar Khan), chosen by eye on a contact sheet
  with scripts/entries/pictures.js, whose apply now writes a "pictures" row for an entry of the merges; such a row wins
  over "nopicture", and apply-added-entries.ps1 also puts the picture back on the preview card. 18 of them link their
  own article in entry-wikidata-manual.tsv (Kanye, Botswana; Taksony of Hungary; Muhammad Kudarat …). Left without a
  picture: no free picture of the subject (Panduranga's 1801 map was too general, Jahangir Khan's portrait modern). Its report-kind
  list (picture matches across the human line) is where they show: legendary figures fill most of it. The build now
  also sets search-facets.js's picture flags from the entries.
  9 Nov 2026: eleven more found through their map points ("On the map" put them in the namesake's country): Tarom had
  a TAROM airliner, Gorey an aerial view of Gorey in Wexford, James Fort the fort at Kinsale, Magdala the town on the Sea
  of Galilee, Monterado an Italian castle, Sevilla la Nueva the Madrid town hall, Halfaya the Syrian town, Dahra a highway
  in Senegal, Mwembe a Tanzanian ward, Turkistan a 1914 map of Asia, Fengjing a Shanghai locator map. The picture rule
  had confirmed them, the entry's picture being the namesake article's lead image. Taken off ("nopicture"), with
  their own articles in entry-wikidata-manual.tsv (Gorey, Jersey; Fort James, Ghana; Tarom County; Turkistan (city) …;
  "-" for Halfaya and Mwembe, which have none; Magdala to the Battle of Magdala and Fengjing to Fenghao as "redirect").
  Kazakh Khanate's society and Funj Sultanate's governance section pictures went with them. Then 42 more by the text
  of the articles (41 pictures taken off: Soba, Alodia's capital, had Japanese noodles, Neptune the planet,
  Proton a quark diagram, Tamale a Mexican tamal, Tết's river the Vietnamese New Year, Badh a crow, Vanga a bird of
  Madagascar, Zhang Er a present-day poet, John Clarkson a baseball player; 28 now link their own articles, 14 none;
  Eurotas kept its picture, the river's, and now links the river), and the Funj Sultanate's foundation (the noodles) and
  Aquitaine's society section pictures. scripts/tools/namesake-check.js country|seats|text finds such matches: a map
  point in a country the entry's first sentences do not name while they name others; a point more than 1,200 km from
  the seat of every state whose history names the entry; a picture match whose article opening shares at most one word
  with the entry's. Most of what it lists is right: read every line. An entry dated to one day ("14 January 1526", "17
  March") links that day in Today in History beside its dates ("On this day: 14 January"; none for 29 February).
- `/state/<id>` — 4,961 state pages (the 507 states with a profile are redirected to it by state/.htaccess, also
  written by the builder); `/state/browse/<region>`. Key facts link the centuries and the present-day countries;
  the sidebar has a locator map (the state, its connected states, a link to the atlas at its middle year).
- `/today-in-history/<month>-<day>` — 365 day pages: event pictures (EvImg: the entry named in the title first, so
  Chaucer's portrait rather than London), descriptions gold-linked by LinkDesc with the event's year as context (so
  they get the hover previews), "N years ago" chips, the anniversary-of-the-day hero card (roundest centenary),
  international-day banner, own share poster (images/og/day-<slug>.jpg, see "Share posters"), and "Born on / Died on
  <day>" lists (the 12 best known with portraits, the rest folded; a note on Julian dates) from scripts/day-people.tsv
  (mm-dd, b or d, year, slug: 4,177 rows from Wikipedia's On this day births and deaths, kept only where Wikidata gives
  the same day, in its own calendar, and the entry the same year; scratchpad days\r3-people.js). In history.json a BCE
  event's year is negative (23 carried "49 BCE" with year 49 until Oct 2026: sorted, dated and filed as CE), and a
  `profile` tag names the state where the event happened or whose ruler or army acted, alive that year (98 of 247 were
  wrong: Bell's patent tagged the Brazilian Empire; profile-changes.md). Every day has at least eight events (3,122;
  921 added 28 Oct 2026, mostly BCE and 500-1499, outside Europe where the sources allowed): each new event's day and
  year were first found in the text of its Wikipedia article, then agents wrote it only from that article, the On this
  day line and the entries (scratchpad days\r3: R3-GUIDE.md, check-drafts.js flags any number or name not in the
  material, decisions.json holds the editor's drops and edits, merge-r3.js refuses an event the day already has). Add
  events the same way: a day with "c." or a disputed day is left out. 4 Nov 2026 (A8): 557 more, 3,679 in all, with
  tools now in scripts/days/: otd-candidates.js (Wikipedia's On this day feed, cached in %LOCALAPPDATA%\epoch-tools\
  otd-cache; per day the events of years the day lacks, older and outside Europe first; --leads saves each page's lead),
  check-dates.js (kept only where the main article, or another page's lead, states the day with the year), DAYS-GUIDE.md
  (the agents' brief), check-events.js (lengths, links, profiles, every number and name not in the material),
  profiles-alive.js and merge-events.js (--fixes: the editor's skips and edits); drafts and fixes in scripts/days/a8/.
  Wikipedia throttled whole-article downloads to about one a minute, so the second half of the year rests mostly on
  leads; 39 candidates were skipped as slight or unsupported (a fraternity, a television station, a single crash). The
  builder also writes
  `data/days/<mm-dd>.json` ({k, events [{year, yearDisplay, title, description, html (linked), links, profile}],
  hero, pic [img, slug], intl}, ~4 KB): the home strip and the Today in History index read only today's file instead
  of history.json (1.1 MB); its DAYS_V is stamped into both pages. With -SkipEntries (no linker) the day pages and
  data/days are left as they are. (data/tih-thumbs.json is gone.) The index puts the day's hero first, as the day page
  and the home page do (9 Nov 2026: in year order an older event, often a grim one, stood above it).
- `/countries/<slug>` + `/countries/` — 190 country histories (present-day countries with at least 3 states): map
  with the states' seats (inline outlines, the country lit up), a share poster of its own (images/og/country-<slug>.jpg;
  centuries likewise century-<slug>.jpg — drawn from these pages by scripts/make-posters.js: re-draw them after a
  build that changed them), profiles, "Empires that ruled here" (profiles outside the country that
  its states were part/province/colony/vassal/tributary/protectorate of or conquered by), a timeline on one scale by
  century of founding, encyclopedia entries naming the country, shared histories. TheCountry() adds "the" (the
  United Kingdom, the Netherlands …) and StateThe() does the same for states in running text: names that are or end
  in a state noun ($STATENOUN: the Kingdom of …, the French Fifth Republic) and one-word plural peoples (the Ligures).
  What was here? (4 Nov 2026): a tap or click on a country's map opens the atlas's lookup at that spot
  (/atlas?at=lat,lng; enc-page.js turns the map's point back into a place with the atlas's Equal Earth inverse; the
  caption says so, .cty-here).
  Index: bubble map + countries by continent.
- `/centuries/<nth-century[-bce]>` + `/centuries/` — 51 pages (30th century BCE – 21st): counts, world map at
  mid-century, great powers (epoch-stats military + territory + economy + influence, times the share of the century
  alive, times strength on the profile's own curve), key events, people, works and ideas (ranked by profile and
  state mentions and a picture), states founded / ended, On this day, Test yourself (see "Test yourself"), prev/next.
  Century labels follow the encyclopedia's Century(): 13th century = 1200–1299, 5th century BCE = 499–400 BCE. Dates
  are read by [EpochBuild.W]::Span: since Oct 2026 a year beside a century counts too ("c. 985–15th century" is
  985–1499, "13th century–1707" 1200–1707: 48 entries had been filed by the century alone) and a shortened second year
  is expanded ("1895–96": the Fourth Anglo-Ashanti War had been filed under the 1st century).
- `/encyclopedia/glossary` — the 723 term entries A–Z (DefinedTermSet JSON-LD).
- `/paths/<slug>` + `/paths/` — the 38 reading paths from reading-paths.js, each tagged with the /start reader types it suits (types:[…] in paths.json; shown as "Suits the …" on the page and card) and the eras it covers, main one first (eras:[…]: ancient, medieval, earlymodern, modern; used only by /start); /paths#slug forwards to /paths/slug.
  The picture strips (PathThumbs) never repeat a picture (compared by its Commons source) and put maps, plans and
  diagrams last (PicIsChart). Each path page ends with Test yourself.
- Lists of entries show a type glyph where an entry has no picture (PhSpan: `.ph .ph-person/-conflict/-place/…`,
  masked SVG icons in shared.css).
- `/years/<y>` (/years/1453, /years/480-bce) + `/years/` — year pages, one for every year with at least 4 items (6 until 4 Nov 2026, when 1,030 years had a page),
  2 of them events. Only FIRM years count ([EpochBuild.W]::Firm, Range, Life: "1453", "29 May 1453", "480 BCE"; never
  "c. 1450", "1450s", "1066 or 1067", a reign or a century): entry events and conflicts dated to the year, wars that
  began or ended in it, day events (history.json; their linked text from data/days), profile key events (empire-glance.js
  ev, "In the profiles"), births and deaths (lifespans, "b."/"d."), works, states with firm dates (polities x = approximate
  is left out) founded or ended, speeches. An entry a day event already names (its links, its name in the title, or
  every word of its name there: YCovered) is not listed twice. Event thumbnails are JPEG paintings or photographs only
  (GoodPic: battle maps and diagrams on Commons are PNG/GIF/SVG). Each page: lede with counts, nearby years, events by
  date, a world map of the states alive (YearDots, C#), births, deaths, works, states, prev/next, the century. Linked from
  entry dates (LinkYears links every firm year that has a page), day-page years, century pages ("Year by year"), the
  atlas ("What happened in <year>", data/years.json with its ?v= stamped into /atlas) and the 404 page (a year without a
  page goes to the nearest one). Their own sitemap: sitemaps/years.xml. Script-level year variables are $yv ($y is $Y,
  the link years); the year table is $YEARB ($yrs is a state page's year text).
- `/people/<century>` + `/people/` — the 12,992 people by the century of their working life (ENTCENT) and by broad
  region (PersonRegion, as the search filter and the quiz clue: scripts/entry-regions.tsv first, set by hand where the
  rule misleads; else most of the mentioning profiles of states, empires, religions and languages, else of the state
  histories, else of the cultures, else of the movements. A culture's or movement's region is where it lived or began,
  so they only place people nothing else does: counted with the others they made Lincoln and Douglass European through
  Abolitionism and moved the Pontic Scythian kings to Central Asia), a
  "who lived when" chart of the 40 best known (lifespans bright, reigns and "fl." pale) and picture tiles by region.
  people-data.js ([slug, name, dates, first, last, kind, region, picture, weight]; ?v= written into /people/) feeds
  people.js, the chart tool on /people/ (region, from/to century, with a picture; kept in the address).
  People by region (/people/<region>, 6 Nov 2026): the nine regions' pages (PRegSlug: ancient-near-east,
  egypt-and-north-africa … oceania; the best known, then century by century; a region with 20 dated people), "By region"
  cards on /people/, the century pages' region headings linking them. First the audit of PersonRegion (a first build of
  4 Nov had put Saint Nicholas and Wilfrid in the Americas, Louis Philippe in Oceania, Galen in the Islamic Caliphates
  and Mani in Sub-Saharan Africa): scripts/tools/person-regions-wd.js looks every person up on Wikidata (the article's
  item, accepted only when a human whose years agree), places their birth, death and work places by coordinates on
  maps/globe-land.js (overseas territories by where they lie: Martinique is the Americas, Raiatea Oceania), maps the
  country to a region by the register (most of its states, those ended before 640 apart) and lists the people whose
  region is none of those; scripts/tools/person-regions-text.js reads the first sentences of the people Wikidata could
  not place ("a Persian prophet"). Five agents decided the 2,046 listed by one principle (a person belongs where their
  life's significance lies: a conquistador with the Americas, Richelieu with Europe) and the editor read every change
  between regions and set the groups by their profiles' regions (Ayyubid and Mamluk sultans: the Islamic Caliphates, as
  their profiles; the Hellenistic kings of Anatolia: the Ancient Near East, as Pontus and Lydia; the Fatimids and Cairo's
  historians: Egypt and North Africa): 1,252 rows in scripts/entry-regions.tsv (386 corrected, 866 placed that had no
  region).
- `maps/atlas-data.js`, `maps/basemap.js`, `maps/world.svg` (see "Atlas and maps"), their ?v= stamped into /atlas.
- The `<!-- build:... -->` blocks of encyclopedia/index (with the Discover row: 8 notable entries with pictures, one
  kind each, re-picked daily by a small inline script from 10 per kind), state/index, today-in-history/index,
  research (hub: every section with its count and a picture, grouped Read / Through time / Explore / Play / The
  Institute), index
  (home-map, home-doors: 12 doors with live counts, home-centuries, home-countries) and atlas (atlas-centuries); enc-page.js's IDX_V; the .htaccess of state/, countries/, centuries/, paths/;
  `sitemap.xml` (an index) + `sitemaps/{pages,profiles,encyclopedia,states,years}.xml` with image entries; lastmod changes
  only when a page's content changes (scripts/sitemap-state.tsv); `search-profiles.js` (the profiles for the header
  search: the generated pages load it instead of shared-data.js); `scripts/changed-urls.txt` (for ping-indexnow.ps1).
Impressions and clicks (8 Nov 2026; plan: no page of the site in public search results yet, three quarters of the
indexed addresses thin, snippets that did not say what a page offers):
- **Across the Institute** on entry pages (.enc-quotes, after the description; hidden in Kids mode, read by Listen):
  scripts/tools/entry-mentions.js reads the BUILT profiles, essays, ladders, speeches, songs, day and state pages and
  quotes, for each entry, the sentence on each page that links it (one per page, at most six, profiles first; a long
  sentence cut to 48 words around the name), into scripts/entry-mentions.tsv (git-ignored), which the builder runs before
  the entry pages: 66,914 quotes for 31,785 entries. A full build therefore quotes the previous build's pages.
- **Noindex switch, OFF:** an entry under $THINW words and a year page under $THINY would be written `noindex, follow`
  (Page @{ noindex }) and left out of the sitemaps ($NOIDX; a -SkipEntries build reads the mark back from kept pages;
  check-site fails on a noindex page in a sitemap). Set to 100 and 150 on 8 Nov 2026 (18,109 entries, 273 years: the
  plan's choice before any data), then set to 0 two hours later: the first Search Console export (3 months to 6 Nov:
  about 2.4 million impressions and 3,641 clicks, from about 30 impressions a day to 200,000-300,000 a day since 22 Oct)
  showed 316 of those pages had 665 clicks, more than half the encyclopedia's. Short entries on niche subjects are what
  the site is found by. Decide any noindex from Search Console's figures, never from word counts.
- **Snippets that say what the page offers:** an entry's title takes the "is a / was a" phrase of its first sentence
  (EntryLabel: 2-6 words, "Bamako: Capital and largest city of Mali") where it fits 70 characters; day pages lead their
  description with the three events whose subjects are best known (the entries the title links, else the text's; places
  and states left out; weighed by Wikipedia editions, the 7th column of entry-wikidata.tsv that entry-wikidata.js now
  writes from Wikidata's sitelinks: George Washington 275, Ulpian 54; profile mentions had favoured Rome and Europe;
  an event whose own entry its text does not link, as D-Day or Hastings, still ranks low: a follow-up could match each
  event to its Wikipedia article through the cached On this day feed, %LOCALAPPDATA%\epoch-tools\otd-cache) and their title
  says "Events, Births and Deaths"; songs ("La Marseillaise: the story, what it means, the French lyrics with an English
  translation and a performance.") and speeches ("…: the key passage, its setting and what followed, with the full
  text.") name only what the page has; profiles add what they hold where it fits 160 characters.
- **sameAs:** scripts/profile-sameas.js (PROFILE_SAMEAS, from each profile's own entry when entry-wikidata.tsv says
  "same": 253 profiles) into the profiles' JSON-LD "about". The image sitemap also carries the country, century, day,
  path and speech posters.
- **Titles from Wikidata's descriptions** (8 Nov 2026: of the 300 entry pages with most impressions only 79 had a label
  in the title): scripts/tools/entry-wddesc.js reads the English description (CC0) of every "same" item of
  entry-wikidata.tsv and of the states' items in geo-qids.tsv (not geo-rejected.tsv's) into scripts/entry-wddesc.tsv
  (e:<slug> / s:<id>). It refuses:
  - a description that is only a kind (KIND: "human", "historical country", "protected area" …);
  - one that holds the subject's own name, or is over 60 characters;
  - one that names years the dates do not reach;
  - one with a lower-case word the encyclopedia's own texts never use (Wikidata's slips, "fhe Utkala", and US spellings);
  - heritage registers' wording ("cultural property in Zaragoza, Spain", "Moroccan cultural heritage site": 9 Nov 2026).
  It drops bracketed years and a trailing ", Iranian national heritage site". 19,837 kept. build-pages.ps1 WdLabel: an entry whose sentence gives no EntryLabel takes it
  ("Elchingen: Municipality of Germany"); a state takes it only where " — States" still fits 70 characters, so no state
  title equals an entry's. Compare these pages' CTR in Search Console from about 6 Dec 2026.
- **Measuring:** scripts/tools/gsc-report.js <Search Console export folder> [--out=<that folder>/report.md: never in the public repository] (impressions,
  clicks, CTR and position per kind of page; queries shown often and rarely clicked; indexing reasons by kind);
  docs/SEARCH-CONSOLE.md section 6 tells the owner how to export; docs/OUTREACH.md the steps outside the site
  (Cloudflare, Bing, teaching-resource collections, the states register on Zenodo and Kaggle, the embeddable card).
SEO rules (31 Oct 2026, scratchpad nav/seo-audit.js checks all 40,235 pages: titles, descriptions, thin pages,
canonicals, JSON-LD, h1, sitemap coverage):
- Titles: Page() runs FitTitle: over 70 characters a title loses " — The Epoch Institute" (Google shows the site name
  above it), then its section label (" — Encyclopedia", " — States" …), which until then keeps an entry and a state of
  the same name apart; NameYears adds a name's years only when the name does not already hold them ("1931 Constitution
  of Ethiopia", "Duchy of Estonia (1219-1346)" said them twice). generator.html does the same for the profiles: years
  without "CE" on each ("Abbasid Caliphate (750–1517): History, Rise and Fall", "Roman Empire (27 BCE – 476 CE)") and no
  Institute name past 70 characters. Before: 5,046 titles over 70 and 488 with doubled years; after: 11, five essays
  (title and subtitle), two profiles ("United Kingdom of Great Britain and Ireland (1801–1922): History, Rise and
  Fall") and four names that long on their own or with their years (the Panama Canal neutrality treaty, Stedman's
  Narrative, the US Military Government of the Philippine Islands (1898–1902); William & Mary is 69 on screen, 73 only
  with its &amp;). No duplicate titles or descriptions, and no description under 70 characters.
- State descriptions name their state: a teaser that does not contain the state's name (3,971 did: "A minor chiefship of
  southern Kathiawar …", four pairs identical) is prefixed "Name (years): " with a leading A/An/The lowered.
- Entry pages never end in a dead end: every description is linked in a first pass ($DESCH, $LINKIN), and an entry with
  no "See also" from the profiles or the state histories gets one from the entries that mention it and those its
  description names (LinkedNear: pictured first, then the most mentioned; 2,462 pages had none). The pass replaces the
  loop's own LinkDesc call, so the build takes no longer.
Run it after any change to encyclopedia-data.js, encyclopedia-links.js, data/*.json, reading-paths.js, shared-data.js
EMPIRES or epoch-stats.js (about 15 minutes; -SkipEntries skips the entry pages, ~3 minutes, for testing), then
scripts/check-site.ps1 (every internal link resolves; one h1, title, description <= 160, canonical, JSON-LD per page;
every page served as text/html by an .htaccess; css/ up to date).
PowerShell 5.1 traps met in this script: variable names ignore case ($POS = $pos, $SM = $sm …: give script-level
tables distinct names); @($list) fails on New-Object generic lists (use foreach); ForEach-Object unrolls arrays it
outputs (write `, $point`); the comma binds tighter than arithmetic (`@((a + b) / 2, c)` needs parentheses); "$rr:" in a
double-quoted string is read as a drive-qualified variable and stops the parse (write "${rr}:").

Ruling houses and "On the map" (8 Nov 2026; dynasties were the largest group of searches: 283,000 impressions, 12 clicks):
- **The data:** scripts/tools/entry-wd-claims.js reads two Wikidata claims of the "same" items and writes two files.
  - scripts/entry-houses.tsv: the person entries whose family (P53) is another entry's item; a house needs 3 or more.
    159 houses, 1,308 people. Some are state entries whose item is also the dynasty: Ayyubid, Timurid, Zhou.
  - scripts/entry-coords.tsv: the coordinates (P625) of the place, event and polity entries, 7,533 of them. An item
    with points more than half a degree apart is left out (371).
  - scripts/entry-coords-manual.tsv (the editor's, 9 Nov 2026) wins. "-" takes a point away: 37 continents, oceans
    and broad regions (a dot in the middle of Africa says nothing), 18 wars and campaigns fought across a region (the
    early Muslim conquests, the Anglo-Mysore Wars, the July Crisis at Stuttgart), and items whose point is wrong (the
    Battle of Miani, about 350 km from Hyderabad, as Wikipedia also has it). A pair sets a point from a named Wikipedia
    article: the Umayyads at Damascus (their item said Baghdad), the French colonial empire at Paris (its longitude's
    sign was reversed), the Italian Empire at Rome (in the Red Sea), Nihawand at the town of Nahavand.
- **On a house's entry:** "Rulers and members", LifeChart (the people pages' chart, moved above the entry loop) with
  the members sorted by Span, and a link to the hub. Each member's meta line reads "Of the <house>".
- **On a place, event or polity entry:** "On the map" (EntryLocator: the point on world.svg, its degrees, "What was
  here in <year>?" to /atlas?at=lat,lng&year=).
- **The hub, /encyclopedia/dynasties:** houses by the region most of their people belong to (PersonRegion), oldest
  first, each with its own picture (else its best-known member's). It is in the pages sitemap, the Themes menu (Societies and ideas),
  the footer's Collections, SEARCH_PAGES and llms.txt; nav key dynasties.

## Atlas and maps
- `data/land.json` — present-day country outlines (Natural Earth 1:50m, public domain) projected with Equal Earth to a
  plane 1000 units wide (rings as hundredths): scripts/make-basemap.ps1 -Source <ne_50m_admin_0_countries.geojson>.
  Each country has n (ADMIN), names, sov (sovereign: dependencies carry it too, so it is matched last), ct
  (continent), label point, bounding boxes.
- `data/geo.json` — {state id: [lat, lng, source]} for all 5,468 states: scripts/fetch-geo.ps1 (Wikidata SPARQL, CC0;
  ids in scripts/geo-qids.tsv). Sources: 0 the register's capital (P36 with that name), 1 the state's own P625,
  2 another capital, 3 a place with the capital's name inside the present-day country (a capital met before, else
  the place with most sitelinks), 4 set by hand (scripts/geo-manual.tsv), 5 approximate: within the state's recorded
  borders (scripts/geo-borders.tsv, 19 Dec 2026: the point deepest inside its Cliopatria shape nearest the middle of its
  years, kept only inside one of its present-day countries; scripts/borders/seats-from-shapes.js [--write] [--show]: 63
  states), 9 approximate: the country's centre (866 states). 5 and 9 are both drawn as rings on the atlas and left out
  of static maps: every tool that tests for 9 tests for 5 too (the build's $ap, completeness, make-worlds, namesake-check,
  modern-states, make-peaks, seat-check). A point outside the state's present-day
  countries and their dependencies is rejected and listed in scripts/geo-rejected.tsv (mostly wrong Wikidata ids).
- Geometry in scripts/lib/geo.cs (Add-Type): projection, Douglas-Peucker, rectangle clipping, compact path data.
  Maps are written in tenths of a unit (10000 wide, 4393 high: the plane is cut at 58° S).
- `/atlas` + atlas.js: a GLOBE by default (d3-geo orthographic on a canvas, /d3-geo.js — drag to turn, no projection) with a
  Flat map toggle (?view=globe|flat, localStorage epoch-atlas-view; falls back to flat if d3 or the canvas fails);
  year slider (3500 BCE–today) with play and a random-year die, zoom/pan/pinch, region presets, profile and kind
  filters, search, tooltips (nearest dot), labels from 2.2x zoom, the list of states shown (accessible view);
  ?year=, ?focus=<state id>, ?c=<country slug>, ?at=<lat>,<lng>. maps/atlas-data.js rows [id, name, start, end, x, y, flags (1 profile,
  2 approximate), kind (EmblemKind), region, lng, lat (degrees; approximate places keep their spiral spread via
  geo.cs Inv, the Equal Earth inverse), profile url (null when a 13th field follows), an approximate place's present-day
  countries (country-page slugs, | between)], plus presetsLL and countriesLL (centres + span in degrees);
  What was here? (the button by the view toggle, then a tap or click; a long press with a finger in either view; or
  "Use my location", which the browser asks for and which never enters the address): the states whose seat lay within
  250 km of the place (haversine on the rows' lng/lat; the 60 nearest when more, then oldest first), each with its
  years (a button: the atlas goes to its middle year and rings it), distance and a bar on one time axis, gold when
  alive in the slider's year; the approximate places of the present-day country under the point listed apart (by the
  13th field); the country's history linked (the smallest ring of globe-land.js around the point, fetched when
  needed); the place and its 250 km drawn on the map (a d3.geoCircle on the globe, a projected circle on the flat map).
  The flat map's point comes from atlas.js's Equal Earth port (EE.fwd/inv, as geo.cs; checked against the rows' x, y).
  "Seats, not borders" is said on the panel. Songs from here (4 Nov 2026): the panel also lists the songs of Songs in History whose
  place lies in the country under the point (data/songs-by-country.json {country page slug: [[song, title, year]]}, written
  by build-pages.ps1 from each song's place, the last present-day country named in it as a whole word; ATLAS_SONGS_SRC
  stamped into /atlas; deploy.sh DATA). window.epochAtlas for tests (scratchpad pw/r5-here.js). An address's
  place gets its panel before the first paint (the country line, with room kept for it on phones, and the places known
  only by their country fill in when globe-land.js arrives: globeData() fetches it once for the globe and the lookup).
  The page opens on ?focus=, ?c= or ?at= without a glide (rotateTo/animateTo "now"): the 650 ms turn redrew all
  the land every frame, 0.7-1 s of blocking on a slowed phone.
  maps/basemap.js outlines (styled by shared.css); maps/globe-land.js the same outlines in lng/lat (hundredths of
  a degree, rings rewound client-side with d3.geoArea), its ?v= stamped into /atlas's ATLAS_GLOBE_SRC. The globe's
  canvas colours come from the CSS tokens and repaint on data-theme changes. Note the hidden pitfall: an SVG
  element has no .hidden property - toggle the hidden ATTRIBUTE.
- `/timeline` + timeline.js: the World Timeline (hand page). maps/atlas-data.js (its ?v= stamped into /timeline as into
  /atlas and /games) drawn as bars founding–end in lanes by region (the 94 great empires first), packed into rows;
  Profiles (default, labelled gold bars, 190 rows) or All states (1,985 thin rows). The canvas is sticky inside a
  scrolling panel (#tl-spacer gives the height) and draws only the rows in view. Time zooms and pans on its own, without
  d3: drag sideways (touch-action: pan-y keeps vertical swipes for the panel), pinch, Ctrl/Cmd + wheel (a trackpad
  pinch), the buttons, arrow and +/− keys; a plain wheel scrolls the lanes. Era buttons, region toggles, search (opens
  the state's span and rings it), a click or a second tap opens the state or profile, "Open the atlas at <middle year>".
  The address keeps ?from=&to=&all=1&hide=. window.epochTimeline is there for tests.
- Small maps are inline SVG: state locators, century maps and the home page draw over `<image href=/maps/world.svg>`
  (fixed translucent gold, cached once); country pages carry their own clipped outlines, with the country itself
  drawn again on top as `map-land-hi` (lit gold with a glow; MapSvg -Hi, rings from $CRING) and its neighbours dimmed;
  their dots sit on a `map-dot-bg` halo. Dots are zero-length strokes with vector-effect: non-scaling-stroke
  (classes map-dot-*, sizes in shared.css).
Old #-addresses (/encyclopedia#slug, /state#id) still work: the index pages forward them. Every page has a title,
description cut at a sentence, canonical, Open Graph, BreadcrumbList + Article JSON-LD and visible breadcrumbs.

## Encyclopedia
- `encyclopedia/` index page (top-level nav item): search, type and conflict filters, 50 results a page, A–Z and
  century lists when nothing is searched; every entry has its own page at `/encyclopedia/<slug>`.
- `encyclopedia-data.js` — 32,149 entries (slug, name, type, aka, dates, desc, img, credit, tags, war, empires), 22,703
  with a picture. Generated.
  The entries added in Oct 2026 (people, places, events named in the state histories and profiles) were merged by scratchpad
  states/desc/enc-merge.ps1, which always starts from the saved originals (enc-orig/). Duplicate subjects are folded via
  enc-dupes.tsv, and pictures come from enc-images.ps1 / enc-img-credits.json (new entries only). 747 more pictures
  were chosen by eye on 28 Oct 2026 for the most-linked entries that had none (the Wikidata image and Wikipedia lead
  image, on contact sheets: the subject itself, a map only for a place, people, war or battle, never a namesake or a
  modern imagined portrait): scripts/entry-pictures.tsv, written in by scripts/apply-entry-pictures.ps1 (idempotent;
  an entry that has a picture keeps it). John F. Kennedy's White House portrait joined them on 29 Oct (for his Berlin
  speech page); as make-home-data was not re-run (it reshuffles the daily quiz), his rows in search-index.js and
  search-facets.js got their picture flag by hand.
- Entries added after the merges (R9, 29 Oct 2026): scripts/added-entries.json, applied by
  scripts/apply-added-entries.ps1 (idempotent): the sites, objects, texts, events and people the culture and movement
  profiles name and the encyclopedia lacked (Mohenjo-daro, Knossos, Mycenae, La Venta, Mesa Verde, Karl Marx, Mary
  Wollstonecraft, Harriet Tubman, Kabir …: written by agents with scratchpad r9/ENTRIES-GUIDE.md from one Wikipedia
  article each and checked one by one, log r9/factcheck-r9.md; pictures chosen by eye on contact sheets, as above),
  each with its link row; "patterns" (another name for an existing entry: the curly-apostrophe forms the kinds' texts
  use, "St. Bartholomew’s Day Massacre", and rows for the 55 entries of the speeches release that had never had one,
  so nothing could link Frederick Douglass, the Reign of Terror or the Ninety-five Theses), "pictures" (Afrasiab had
  the mythical king's picture), "fixes" (descriptions corrected: Lorenzo Valla, Kant, the Voting Rights Act, the
  Pazyryk burials, the Polynesians, the Self-Strengthening Movement's dates), "drop" (a name taken out of a row:
  "the Thirty", an aka of the Thirty Tyrants, starts further left than "Thirty Years' War" or "Thirty Comrades" and so
  took them on 155 pages; the 41 state histories it had claimed were relinked in data/states and the scratchpad's
  states/desc/linked.json and enc-states.json, r9b/fix-thirty-states.js) and "forms": short names that would
  also match something else in the entries or the state texts ("Kabir" inside "Ali Bey al-Kabir", "Vix" in the Vix
  Note, "Chaco" in the Chaco War, "San Lorenzo" in Genoa's cathedral), kept as profile-only rows for the profiles
  where they mean the entry ({profile: [sections]}: the row after fs, first in byEmpire, and the profile named on the
  entry). An entry's own row is skipped on its own page (LinkDesc), so a bare short name would link inside the
  entry's own title: test a new pattern with scratchpad r9/links-check.js (entries, profiles, state texts) and
  r9/form-where.js. The patterns were chosen in r9/link-patterns.tsv. Run it right after apply-entry-pictures, and
  again after enc2/enc-links-pack, a profile scan (enc-empires-apply / enc-prof-apply rebuild byEmpire) or
  enc2/prof-forms (it rebuilds the rows after fs): it sets the entries' rows back and restores the forms. It also
  gives every entry an `empires` list where it has none: the 55 entries of the speeches release had no list, so
  enc-prof-apply could never record a profile naming them (Frederick Douglass's page listed no profile).
  Since 30 Oct 2026 the file is edited directly (the R9 composer is not run again). Fixes found while checking the
  social ladders: chonin (Confucian theory, not law, ranked them below peasants), faxian (his journey 399–412, dates
  "fl. 399–414"), xiang-jun (the prefectural armies, not the standing army), millet-system (Braude's dating),
  benin-bronzes (from the 14th century, not Portuguese contact; dates "14th century–1897"), mamluk (often freed);
  "patterns" kiwalao "Kīwalaʻō"; ibn-battuta's dates are in person-dates.tsv. A fix's old text is replaced everywhere
  in the entry's line, so a fix whose text also stands in the dates goes after the one that changes the description.
  "drop" also takes out five names that linked wrongly almost everywhere: "homeland" (Bantustan: 171 entries, 45
  profiles, 39 state texts), "king of kings" (Negus nagast), "Moon" (Muhu: the Space Race linked an Estonian island),
  "Kitab" (Kitob) and "astronomy" (Babylonian astronomy); profile-only forms keep the right uses (South Africa's
  homelands, Aksum's king of kings), and "exclude" ([slug, profile] into ENC_LINKS.ex, which generator.html and the
  scans honour) keeps the Kitob form off the Sokoto and Ghaznavid profiles, where "Kitab" names books. After the drop
  the five entries' mention lists were rewritten from the pages (r9b/page-mentions.js + mentions-from-pages.js: 44
  removed), the state texts unlinked where wrong (scratchpad soc/unlink-states.js: 24 made plain, 9 kept; linked.json
  in step) and data/enc-states.json patched for those entries only (make-enc-states fresh + r9b/enc-states-patch.js).
  The state and empire profiles were then scanned for these entries alone (the R9 entries, the 56 without a list and
  those given new names): scratchpad t/design/t-encemp-r9.html (polities only, honours ENC_LINKS.ex and self, writes
  base64: --dump-dom reaches PowerShell through the console code page, which once turned "Canton of Zürich" into a
  stray profile name) and r9/enc-polity-apply.ps1, which only appends (mentions, byEmpire indexes), so nothing
  linked before moves and the profile-only forms keep their places; r9/polity-exclusions.tsv goes into ENC_LINKS.ex
  first (Eastern Jin x laozi: "the Laozi" there is the book). 27 mentions (the Thirty Years’ War in twelve more
  profiles through its curly form, Sidon, the Royal Society, the Peasants’ Revolt …); self["Knossos"] = knossos, so
  that profile claims its own name without linking it. r9/polity-diff.js compares the polity side with HEAD.
  The mention lists of the 64 profiles of the other kinds then became exactly what their pages link (168 removed, the
  sections of 111 set): t-encprof's scan tries each row on its own, so it counted "Priscus" inside "Tarquinius
  Priscus", "Martin Luther" inside "Martin Luther King Jr." and "Africa" inside "South Africa", and it reads the facts
  as JSON, so the key "homeland" named Bantustan in eleven profiles. Scratchpad r9b/page-mentions.js runs
  generator.html's own linkify in Node on the parts the template links (its output matches all 490 pages),
  r9b/mention-compare.js lists the differences and r9b/mentions-from-pages.js rewrites the lists (the kinds, or given
  entries on every profile). After a kinds scan, run it again before keep-order.js.
- Conflicts & Resolutions: entries carry `tags` (battle, siege, war, campaign, revolt, revolution, crisis, treaty, peace;
  2,528 entries) and `war:"<slug>"` (the war a battle/treaty belongs to). Written by enc2/apply-conflicts.ps1 — run it
  once on fresh enc-merge output (a rerun drops names).
- Person dates (Oct 2026): scripts/person-dates.tsv holds the dates checked by hand (lifespans only where well
  attested; otherwise the year the entry gave, marked "r." reigned or "fl." flourished) and, for the people in the
  dated games whose dates are a reign, an accession or a death, their birth year ("-" = not known: they stay out of
  Which Came First and Order the Ages). scripts/apply-person-dates.ps1 applies it to encyclopedia-data.js and
  data/enc-preview, writes "born/died N" as "b./d. N" and drops a doubled "around c."; it is idempotent. Run it right
  after every enc-merge (which starts again from the originals). The builder's YearOf/Span skip the day of a full
  date (Clean: "13 July 1260" is 1260, not the 1st century). 28 Oct 2026: every plain lifespan (the year pages list
  them as born/died) was compared with Wikidata's P569/P570 (scratchpad days/wd-persons.js, compare-dates.js) and with
  the entry's own text (terms-from-desc.js): 12 were terms of office (Albuquerque's 1509–1515 governorship, Baji Rao's
  years as Peshwa …) and are fixed here; most other disagreements were Wikidata namesakes or disputed births, left alone.
  Same day: 564 of the 1,019 people who had no dates at all got them (Napoleon, Charlemagne, Timur, Kublai Khan …;
  Wikidata's dates read by eye against each entry, a reign where the birth is unknown; scratchpad r6/dates-decisions.tsv
  says why the other 455 stay undated: legendary or biblical, no reliable item, or dates too uncertain).
  8 Nov 2026 (B4): of the 463 undated people, 147 got dates: "fl." or "r." with the years their own description gives
  for their acts (each description read: not the years of a later find, a descendant or a translation), and two from
  Wikidata's year-precision values (Ulpian c. 170 – 223 or 228, Nefertari d. c. 1255 BCE); all with birth "-", so they
  stay out of the dated games. The 316 left are legendary or biblical figures, people whose descriptions name no year
  of their own, and the century-only (Wikidata's values for them are century precision).
  12 Nov 2026 (R5): 41 more, the historical people whose own description gives the decade or century of their acts
  ("fl. 1480s", "fl. 1340s–1350s", "fl. early 11th century", "fl. 13th century BCE"; Span reads these, and a decade
  or century is never a firm year, so they join the century and people pages but no year page). Left undated on
  purpose: founders and rulers dated only by tradition or a chronicle (Cerdic, Yadega, Queen Amina, Tuanku Gocah
  Pahlawan), people whose dates scholars dispute (Hartapu, Salim Suwari) and the legendary. 275 left.
  30 Nov 2026: 24 more whose description gives the century in words ("in the fourteenth century BCE": the earlier
  rounds had searched for digits), each "fl." with birth "-" (Tushratta, Kashta, Caiaphas, the jurists Gaius and
  Paulus, Dhu Nuwas, Nyatsimba Mutota …). Wikidata's dates for the 234 undated entries with a confirmed article were
  read beside each text (work folder %LOCALAPPDATA%\epoch-tools\dates: wd.js, cand.js, add.js) and gave nothing more:
  an "or" date, a traditional date or a millennium is no date. 279 people and 70 events are undated (later waves had
  added undated people), nearly all legendary, biblical, festivals or dated only by tradition.
- New entries since Nov 2026 (A7, scripts/entries/): candidates from what the site names and lacks
  (harvest-names.js: proper names in the profiles of the newer kinds; the ladders' MISSING lines; the speeches' gaps),
  prepare-list.js (titles through redirects, a slug as toSlug makes it, subjects that have an entry dropped),
  scripts/kinds/fetch-articles.js, agents with ENTRIES-GUIDE.md (one article each, 380-700 characters), check-entries.js
  (every number and name not in the article), the editor's read, merge-entries.js <wave> <links.json> <fixes.json> into
  added-entries.json (marked "wave"; links default to the name, surnames only where unambiguous), pictures.js (cands,
  fetch at 320 px with 3 s between files and Retry-After honoured, sheet, apply: free licences only, chosen by eye), then
  apply-added-entries, clean-credits, pattern-count (wave 1 dropped "Bodin": Constantine Bodin; "Qutb": Qutb al-Din
  Aibak; "Four Books": Palladio; "Orwell": the estuary), link-scan.js --write --entries=<slugs> over every kind in
  slices of 30 (append only), apply-added-entries again, regen-profiles, a full build. The builder gives new entries
  their search rows, facets and preview cards. Wave 1 (3 Nov 2026): 107 entries, 91 pictured, 261 profile links; wave 2
  (3 Nov): 137; wave 3 (4 Nov): 184, the ladders' ranks and people; wave 4 (4 Nov): the ladders' remaining names, the
  people and events the songs and speeches name; wave a7w5 (6 Nov): the ten wave 4 left when Wikipedia throttled it
  (McCarthyism, De-Stalinization, the Exodus, Hitler's rise to power, the Orange Revolution, the Hawaiian sovereignty
  movement, the proclamation of the PRC, the Meiji era, Lafayette, Joe Hill; bare "Lafayette" is no pattern: the town
  in Indiana); waves a7m, a7y and a7s (7 Nov 2026): 255 entries for the names the ladders' MISSING lines gave
  (Venice's councils, the Heian court, the Gulag, Gaul's peoples, the Khmer temples …; pictures by eye for 171), the
  ten Yoruba subjects the religion's profile names (Ifá, the orisha, Oshun, Shango, Ogun, Yemọja, Eshu, Obatala,
  Olorun, the Osun-Osogbo grove; "Ogun" is no pattern: the state, the river, the prince; only "Ògún") and Seneca the
  Younger ("Seneca" alone is the Seneca people; a profile-only form gives the philosopher on Alans, Latin and
  Renaissance humanism). Five a7m entries came out as namesakes of what the ladders meant, through the article titles
  (Mehu the Egyptian vizier, Jige the Korean pack frame, Otrok the Cuman khan, Halāyudha the mathematician, honorary
  citizenship in general): their patterns match nothing on the site (pattern-count 0) and the ladders keep those
  names in MISSING. A row of encyclopedia-links.js is never deleted (byEmpire holds row
  INDICES: a deleted row shifts every later profile link); a pattern that must go is replaced by text that cannot
  match ("Indica of Megasthenes"). "dates" in added-entries.json ([slug, dates, "no-y"?]) date existing entries and
  their preview cards: 67 of the undated events (4 Nov 2026), each from its article (six left out: the crusade as a
  concept, the Dano-Swedish wars, decolonisation, the Literary Inquisition, the Sahel mission, Urshu). An event gets
  its years in ENC_LINKS.y unless "no-y": the world wars, the Reformation, the Black Death, the Treaty of Versailles,
  the Dutch Revolt, the Franco-Prussian, Livonian and Italian Wars stand beside other years in running text ("after
  the First World War, in 1920") and would have lost 31, 29, 8 … right links (scratchpad a7/ev/lost.js measured it).
- Pipeline after a merge: apply-conflicts, apply-person-dates, apply-entry-pictures, scripts/apply-added-entries.ps1, scripts/clean-credits.ps1 (see the pictures below), enc2/enc-links-pack, design/run-scan.ps1 -Page t-encemp + enc-empires-apply,
  run-scan -Page t-encprof + prof/enc-prof-apply, enc2/prof-forms, link-state-texts, make-previews, make-home-data,
  make-search-states, build-state-data, make-enc-states, prof/section-images, prof/regen (490 pages), then verify-pages
  and prof/verify, then scripts/build-pages.ps1 and scripts/check-site.ps1. Headless Edge pages that touch all profiles run in slices of 30–40 (one page for all crashes the
  renderer and Edge then waits forever), each in a job with a time limit, with --no-first-run --disable-sync and their
  own --user-data-dir (Edge 156 otherwise opens a sync sign-in page that blocks the run).
- `encyclopedia-links.js` — finds entry names in text. Loaded by `generator.html` (gold `.enc-link` links on
  empire pages: first mention per section, never the empire's own name) and by the encyclopedia page (links inside
  descriptions). Written by scratchpad states/desc/enc2/enc-links-pack.ps1 (run after enc-merge):
  - `e` rows `[slug, [[text, mode], ...]]`; `ENC_FN.rx(text, mode)` builds the regex (mode 0 name, 2 name with
    either-case first letter, 1 lowercase term). Rows from `fs` on are profile-only short forms (prof-forms.ps1),
    listed first in `byEmpire[profile]`; the encyclopedia page and the state linker ignore them.
  - Name groups `["@g", [[text, mode]], [slugs], primary]`: a name several entries share ("Sack of Delhi" 1739 /
    "Sack of Delhi (1398)", "Leopold II", "Treaty of Paris (1763)/(1783)…"). `ENC_FN.pick` chooses the entry that fits
    the year written in the same sentence, else the one whose dates overlap the page's period most (profile span,
    state s–e, or the host entry's dates), else the entry that has the plain name, else no link. `ENC_FN.ok`: a dated
    event next to a contradicting year is not linked. Undecided text is still claimed, so no shorter name inside links.
  - `y` {slug: [from, to, kind]}, `ex` {profile: [slugs not linked there]}, `byEmpire`, `self`.
  - `ENC_FN` is the file's footer (scratchpad enc2/enc-fn.js); enc2/enc-fn.ps1 is the PowerShell port used by
    link-state-texts.ps1 — keep them in step (design/t-pick.html + enc2/pick-test.ps1 check both on the same cases).
  - A name linked once in a section still CLAIMS its later mentions (generator.html linkify, build-pages.ps1 LinkDesc;
    6 Nov 2026): until then a second "Hindu Kush" or "Scipio Aemilianus" claimed nothing, so "Hindu" (Hinduism) and "Scipio"
    (Africanus) linked inside it. relink-states.js always claimed.
- `images/encyclopedia/<slug>.jpg` — freely licensed Wikimedia Commons thumbnails; author/licence/source
  are in each entry's `credit` and shown under the image. Keep the credit if an image is reused.
  Credits are plain text. scripts/clean-credits.ps1 (idempotent; -Check, -Review <file>) cleans the author field of
  encyclopedia-data.js, empire-section-images.js and data/states/*.json in place: Commons' Artist field arrives as
  flattened HTML, which had left entities escaped twice ("W. &amp;amp; D. Downey" on 173 pages), "(talk)" links,
  "User:" prefixes, file names of the maps a derivative was drawn from, URLs, doubled text ("Unknown authorUnknown
  author"), texts cut mid-word and wiki templates nobody filled in (Agricola's "{{creator:|Year = }}" is now
  "Unknown author"). A derivative becomes "Author; derivative work by Other"; a credit is at most 140
  characters, cut where a part or sentence ends (the source link carries the rest). scripts/credit-overrides.tsv
  gives the full Commons text for the 191 cut short at import (`File:<title>` TAB author). Run it after every
  enc-merge (which starts from the originals). build-pages.ps1 and generator.html also decode a credit before
  escaping it, so an entity can never show twice escaped again. The crawl of 7 Nov 2026 added rules: "( talk )" and
  "(Uploads)" with spaces, spaces before commas and inside brackets, the SVG templates' boilerplate ("This W3C-unspecified
  vector image was created with Inkscape by X ." keeps X), a full stop left alone by a removed link (". Ray in Manila",
  "coins. ."; never "16..-17..", the BnF's unknown digits); a Commons userbox printed as CSS (".mw-parser-output …")
  takes the uploader by override. scripts/tools/credit-full.js [--list] looks the credits cut with "..." up again on
  Commons and appends their full text to credit-overrides.tsv (one request every 2.5 s; Commons answers "You are making
  too many requests" when other tools read it at the same time: 54 were left for a quieter day).
- `images/encyclopedia/thumbs/<slug>.jpg`, `images/states/thumbs/<id>.jpg` — 112 px (shorter side) JPEG copies, about
  a quarter of the bytes, for pictures shown at 56 px or less: list tiles (44 px), result thumbnails (.enc-thumb, 56),
  speech portraits on /speeches/ (56), the people chart (28). scripts/make-thumbs.ps1 makes them (only new or changed
  pictures; thumbs of removed pictures are deleted); build-pages.ps1 runs it first and ThumbOf() links a thumb only
  where one exists; /search, the /encyclopedia/ results and people.js link thumbs directly with an onerror fallback to
  the full picture. Measured Oct 2026: WebP copies of the full pictures saved only 8% at the same quality (the
  pictures are already well compressed), so the site stays on JPEG.

## Kinds of profile (not only empires)
The Institute profiles states and empires and, since Oct 2026, religions (18; 30 since 3 Nov 2026), languages (16; 32 since 3 Nov 2026), cultures (15: the Indus
Valley, Minoan, Mycenaean, Olmec, Maya, Nok, Lapita, Mississippian and Ancestral Puebloan cultures, the Scythians,
Celts, Etruscans, Phoenicians, Vikings and Sogdians; 30 more on 2 Nov 2026, the user asking for more of Asia and South
Asia: Mehrgarh, Vedic, Painted Grey Ware, South Indian megalithic, Sangam-age Tamilakam, Jōmon, Yayoi, Yangshao,
Liangzhu, Sanxingdui, Mumun, Dong Son (written without Đ, which toSlug drops), Ban Chiang, Oxus, Ainu, Natufians, Ubaid,
Yamnaya, Bell Beaker, Thracians, Sámi, Igbo-Ukwu, Kerma, Nazca, Hopewell, Taíno, Thule, Mapuche, Caral–Supe, Māori); 20 more on 3 Nov 2026 (release A2 of the expansion plan, ranked by scripts/kinds/rank-cultures.js): the San, Khoekhoe, Tuareg, Aboriginal Australians, Kalinago, Inuit, Navajo and Lakota as living peoples, and the Clovis, Paracas, La Tène, Hallstatt, Cucuteni–Trypillia, Nuragic, Iberian, Tocharian, Longshan, Hongshan, Erlitou and Hoabinhian cultures,
movements (15: Renaissance humanism to the anti-apartheid
movement) and, since 31 Oct 2026, forms of government (20: see "Forms of government") and, since 3 Nov 2026, ideologies (20: the A6 round below). A culture's sections are origins, society, beliefs, arts, exchange, legacy and its facts
homeland, period, known, sources; a movement's background, aims, events, people, outcomes, legacy and where, period,
figures, outcome. A kind that has a `period` fact shows it in the facts box instead of the bare span (generator.html
kindFact). `PROFILE_KINDS` in shared-data.js defines each kind: label, single, URL folder (`path`),
sections, the facts box (`facts`), the page title (`title`: "History, Beliefs and Spread"), the word for the living
(`alive`: "practised today" / "spoken today") and whether it has a power curve (`chart`: explorer, radar stats,
related empires, the mini connections map; religion and language have none). Helpers: `profileKind(e)`,
`profileSubtype(e)`, `profileUrl(e)`, `profileSpan(e)` ([first, last]: the curve's years, else start–end, end null =
living = 2025) and `profileSpanText(e)` ("c. 500 BCE – present"; `circa`, `endCirca`). EMPIRES rows without `kind` are
polities (/empire/<slug>, unchanged); a kind's rows are {name, region (of origin), kind, start, end, circa?, endCirca?}.
Code that needs `points` keeps to polities: explorer, the centuries' great powers and the open data (the builder's
$POLS), the radar stats; index, quiz.js and profiles use profileSpan; the builder's ProfUrl gives a name's page.
Since 2 Nov 2026 the tools are committed in scripts/kinds/ (the scratchpad tools below were lost with their sessions):
- the A2 round (3 Nov 2026): rank-cultures.js <titles> <out.tsv> ranks candidates (Wikidata editions, article length,
  mentions on the site; rank-cultures.tsv), fetch-articles.js saves them, CULTURES-GUIDE.md is the agents' brief (living
  peoples in the present tense, colonial violence named plainly, event dates with at most four digits), and
  check-drafts.js <kind> <drafts> <articles> [slug=article …] flags missing keys, counts, asides, hype words, events out
  of order and every number or name not in the article, for the editor to read first. Every draft was then read against
  its article (scratchpad a2/factcheck.md). generator.html's eventYear now reads commas, five-digit years and
  millennia ("c. 11,100 BCE", "5th millennium BCE"; until then "c. 14,500 BCE" plotted at 14 BCE on Jōmon's timeline).
- the A3 and A4 rounds (3 Nov 2026): twelve religions (Mesopotamian, Canaanite, Roman and Celtic religion, Slavic
  paganism, Mithraism, Tengrism, Bon, Chinese folk religion, the Druze faith, Yazidism, Haitian Vodou; ranked in
  rank-religions.tsv) and sixteen languages (Pali, Tamil, Malay, Mongolian, Armenian, Georgian, Middle Persian, Ottoman
  Turkish, Old English, Gothic, Old Church Slavonic, Phoenician, Coptic, Ge'ez, Guarani, Hawaiian; rank-languages.tsv).
  RELIGIONS-GUIDE.md also asks for each religion's faith-map block (scripts/faiths.tsv), drafted from the same article;
  LANGUAGES-GUIDE.md asks for plain glosses of technical terms. Where an article proved thin on a people's history the
  draft was rewritten from fuller articles (Yazidism from Yazidis and Persecution of Yazidis: its own article's History
  section is empty). update-counts.js [--check] rewrites the profile counts typed into index, /profiles, /faiths and
  llms.txt from EMPIRES (they had gone stale: 510 profiles, 15 cultures); the builder now counts the faith maps itself.
  New languages get no Write-in-scripts keyboard until scripts/scribe has their signs (generator.html hasScribe).
- the A5 round (3 Nov 2026): twenty movements (ranked in rank-movements.tsv) drafted with MOVEMENTS-GUIDE.md, which asks
  for contested modern subjects (Zionism, the Arab Spring) to give each side's view as the article does, attributed.
- the A6 round (3 Nov 2026): ideologies, a new kind (PROFILE_KINDS ideology: sections origins, ideas "Core Ideas", spread
  "Spread & Variants", power "In Power", critiques "Critiques & Debates", legacy; facts thinkers, texts, ideas, today; title
  "Origins, Ideas and Legacy", alive "held today"; folder ideology/, wired as the other kinds: .htaccess, deploy.sh, $PROF and
  the builder's kind lists, check-site, split-css, shared-nav, passport, seo-audit; a hatched grey bar on /profiles' timeline,
  .tl-k-ideology, as the five category colours and the grey were taken): liberalism, conservatism, republicanism,
  nationalism, capitalism, socialism, communism, anarchism, social democracy, Maoism, fascism, Legalism, mercantilism,
  imperialism, Kemalism, feminism, pan-Arabism, Hindutva, Islamism, Peronism. IDEOLOGIES-GUIDE.md asks for the record in power
  told as the article tells it (repression, famines and genocides named with the article's figures and attributions) and
  critics' arguments as theirs. make-ideology-entries.js wrote entries for the twelve without one (as make-form-entries.js);
  self.tsv names all twenty. 42 namesake links excluded (Isaiah Berlin as the prophet and the city, Fausto-Sterling as the
  pound, "Hume" as Hummay, Latin American as Latin, the Paris Commune as Paris …): a1/link-audit.js misses a link whose
  text is the entry's own name, so the scratchpad a6/caps.js also lists links standing next to another capitalised word.
  Ideologies stay out of PersonRegion (as the forms of government: they name people from everywhere). home-pics.js now
  writes the hide option (it had dropped it, so the Derg, Manchukuo, Rhodesia and the Confederacy were featured).
- great works (6 Nov 2026), a new kind (PROFILE_KINDS work: sections origins, content "What It Is", making "How It Was
  Made", reception, survival "Survival & Rediscovery", legacy; facts made "Made by", form, where "Where it is now", known; title
  "History, Meaning and Legacy", alive "surviving today"; folder work/, wired as the ideologies were: .htaccess, deploy.sh,
  the builder's kind lists, check-site, split-css, shared-nav, passport, seo-audit, update-counts, llms.txt, a gold-dotted
  bar on /profiles' timeline, .tl-k-work; a work places no person, PersonRegion): ten texts (the Epic of Gilgamesh, the Code
  of Hammurabi, the Iliad, the Mahabharata, the Analects, the Shahnameh, One Thousand and One Nights, The Tale of Genji, the
  Divine Comedy, the Popol Vuh) and ten monuments (the Great Pyramid of Giza, the Parthenon, the Great Wall, the Terracotta
  Army, the Hagia Sophia, Angkor Wat, Borobudur, the rock-hewn churches of Lalibela, Machu Picchu, the Taj Mahal). WORKS-GUIDE.md
  is the brief (authorship and dating as the article hedges them; sacred texts as believers hold them; removals such as the
  Parthenon sculptures with each side attributed; no place "discovered" that its people knew); every draft read against its
  article. make-work-entries.js wrote entries for the three without one (pictures chosen by eye); self.tsv names all twenty;
  22 namesakes excluded (Ezra Pound as the prophet, Vishnu Sukthankar as the god, Rimsky-Korsakov as Korsakov, New South
  Wales as South Wales …). Emblems: a sign of each work's own script or name (make-emblems.js). Genji has no section pictures
  (every candidate was another age's thing or a flag).
- sources: scripts/kinds/src/<slug>.json ({name, region, start, end, circa, endCirca, info, facts, t, dyk, ev, sections
  (<p> HTML), summary, references, notes}), drafted by agents from saved Wikipedia articles, then fact-checked by three
  other agents, each fix an exact old/new pair with the article's words (125 for the 30 cultures, applied after review;
  the scratchpad r2: CULTURES-GUIDE.md, CHECK-GUIDE.md, check-fixes.js);
- merge-kinds.js <kind> <slug> … (--replace to rewrite): appends to shared-data.js, empire-profiles.js, empire-glance.js
  and empire-facts.js, refusing a name already there; every file must still evaluate;
- link-scan.js [--write] [--report=f] <names> | --kind=k --from=N: runs generator.html's own linkify in Node (read from
  the file and instrumented), so the lists equal the pages; writes byEmpire (rows that matched anything, so claims stay)
  and the entries' "empires" lists; applies link-exclusions.tsv (ENC_LINKS.ex) and self.tsv (ENC_LINKS.self). Rows are
  pre-filtered by the longest word of their names (each pattern tried compiles to machine code: all 38,000 pass 1 GB),
  and the heap still fills after about 8 profiles: run it 5 profiles at a time. Checked against Nok, Olmecs, Vikings and
  Celts: the same mentions, but for entries added after their last scan. Read its report: names inside longer names link
  wrongly ("David" for David Anthony, "Chester" for Chester Gorman, "Havana" for the Havana Hopewell, "Dorset" for the
  Dorset people, "Middle Kingdom" for Middle Francia, "Glass" for Gla): 26 exclusions for the 30 cultures;
- section-pictures.js sheet <out.html> <name> (REPORT=<link-scan report>) | write: contact sheets, then pick.txt;
- make-emblems.js [names]: the house-style emblems drawn in headless Edge (EPOCH_PW = a folder with playwright-core).
Older kinds (before Nov 2026): the texts of these kinds are scratchpad kinds/src/<name>.txt (the cultures and movements written by agents with
r9/KINDS-GUIDE.md and checked one by one, log r9/factcheck-r9.md; format at the top of kinds/merge-kinds.ps1: header
lines, the kind's facts, three takeaways, a "Did you know?", 5–8 key events, six sections, summary, references; every
fact checked, references real), merged into shared-data.js (EMPIRES, EMPIRE_INFO), empire-profiles.js, empire-glance.js
and empire-facts.js by kinds/merge-kinds.ps1 -Only <names> (idempotent; shared-data.js keeps LF and its lone CR; never
run it without -Only: it would wipe the reviewed gold-link data of the other kinds). After a rescan, r9/keep-order.js puts
the earlier profiles' mentions in each entry's "empires" list back in their committed order (r9/mention-diff.js lists
what else changed; --gained=slug,… accepts an earlier profile that now names an entry by a new name), and
scripts/apply-added-entries.ps1 puts its profile-only forms back. Then:
- gold links: design/run-scan.ps1 -Page t-encprof -Kinds (t-encprof.html?kinds=1, served from the test folder t/; a
  profile's own entry is the one of its kind bearing its name, so Sumerian is not Sumer) and prof/enc-prof-apply.ps1;
  kinds/audit-links.ps1 lists every link with its entry (kinds/audit.txt, aliases starred) — wrong matches ("Middle
  Kingdom" → Middle Francia, "Book of Kings" → Pararaton) go into kinds/link-exclusions.tsv, which kinds/links-fix.ps1
  writes into ENC_LINKS.ex (the scan honours ex) after clearing the kinds' mentions from the entries for a fresh scan;
- section pictures: kinds/section-images-kinds.ps1 (t/prof/mentions-kinds.html; kinds/pick.txt holds the choices made
  by eye, "-" = no picture rather than a map, a flag or a modern city view);
- home pictures in scripts/home-pictures.tsv, make-home-data, scripts/regen-profiles.ps1, the posters, a full build.
To add a further kind: a PROFILE_KINDS entry, rows and texts as above, the folder's .htaccess (copy empire/.htaccess)
and redirect, the folder in PROFILES in scripts/deploy.sh and $PROF in build-pages.ps1, then the pipeline. The profiles
page filters by kind (?kind=).

## /start — Find Your Way In
A one-question-at-a-time wizard (progress dots, Back, auto-advance on choice, the optional region question can be
skipped; without JS the four questions show as one form). Four questions (pull, era, pace, region) score six reader
types (Strategist, Navigator, Thinker, Chronicler, Builder, Timekeeper). Recommendations come from reading-paths.js:
the paths whose types[] lists the reader type, ranked by the era answer (main era first, then paths reaching into it;
the type's own paths before shared ones, then paths keeping to fewer eras; "All of it" keeps the catalogue order), the
region answer (seven regions with Oceania) swapping in the last one; plus two tools. All client-side (epoch-reader-type; "Save these to My shelf" writes the paths into
epoch-shelf). Linked from the Explore menu, the footer and the homepage first-visit banner (epoch-start-seen),
which never shows once a reader type exists. The homepage also shows "Continue where you left off" (epoch-recent,
≥2 items) instead of the banner.

## /passport — My Passport
Hand page (noindex) + passport.js: what this browser has read and played, kept in localStorage only (built in Oct 2026
as "My History"; renamed My Passport, the name readers look for). shared-nav.js
records every reading page in epoch-seen (profiles of every kind, entries, states, countries, centuries, years,
people, days, speeches, paths, essays, articles, social ladders; at most 3000) and the UTC days with a visit in epoch-visits. The
page shows pages read, days, the visit run, 28 stamps with their rules and progress (earned stamps are kept in
epoch-badges, so a broken streak does not take one away; quiz, Daily Ten, Connections, Crossword and Who Said It?
streaks keep their best run as b), pages by kind, profiles by region (EMPIRES), the 51 centuries visited, paths
finished (epoch-paths + epoch-seen), Test yourself (epoch-tests: passed at 80% of a page's best score; the "Examined"
stamp for 10 passed), games played (of 11), recent pages. Share sends a poster of the stamps (share-card.js stamps layout). A backup
code (`EPOCH1.` + base64 JSON of the epoch-* keys) carries the passport to another browser, e.g. out of an in-app
browser; restoring adds to what is there (lists joined, best runs kept). Clear asks twice. Linked from the Explore
menu (desktop and phone), the shelf menu, the footer, the Research Hub ("Play") and the home page's "Continue where you
left off" header.
My timeline (the section after "What you have read"): every page in epoch-seen placed in time, as lanes on one axis of
years coloured by kind (the --cat slots: profiles gold, entries blue, states magenta, centuries/years/countries/speeches
green), with a key, the count of pages that have no date (days, paths, glossary terms, essays, undated entries), a list
of the same ("Show them as a list") and Share (share-card.js `timeline` layout, drawn as the pointer nears the button).
Profiles from EMPIRES (profileSpan); centuries, people by century and years from their addresses; entries, state pages
("s:<id>"), country histories ("c:<slug>", first state's founding to today) and speeches ("p:<slug>") from
data/spans/<c>.json ({key: [first, (last,) name]}, one file per first character of the address's last part, 1.2 MB
in all, only the files a reader's pages need, fetched when the section nears the screen; build-pages.ps1 "My timeline"
writes them, deploy.sh DATA carries them, SPANS_V in passport.js). Hover or a first tap names a line, a click or a
second tap opens it. window.epochPassport.timeline() / timelineCard() for tests (scratchpad pw/r5-tl.js).
The axis (8 Nov 2026, after the user's screenshot of 33 overlapping labels: a reader with Aboriginal Australians, from
63,000 BCE, got a tick every 2,000 years and everything else crushed at the right): a span over 3,000 years is drawn on a
scale of years before the present (tlScale: log(200 + now - year), as /profiles' timeline), a shorter one evenly; ticks
(tlTicks) are round years at least 72 px apart, the most recent kept first (desktop: 50000 BCE … 1800, 2000; phone four).
The poster gets positions already on that scale (from 0, to 1), so share-card.js draws it unchanged. passport.js?v=10.

## /weekly — My Week of Daily Games (4 Nov 2026)
Hand page (noindex, not in the sitemap, like /passport): the last seven UTC days of the daily games side by side, read
from the games' own records in localStorage epoch-games (daily-<day>, conn-<n>, cw-<n>, said-<n>, songq-<n>, each game's
#1 day as in games.js), with the week's totals and Share (a share-card.js rows poster and text). Linked from the Play
menu, the footer, the top of /games and the site search. The daily quiz keeps only today (epoch-quiz), so it is not in it.

## /games — History Games
Hand page, eleven client-side games behind tabs with a sliding marker (deep links #pairs #order #ranks #hunt #first #puzzle
#words #year #conn #cross #said; #words-<theme> opens a Word Hunt theme; last tab in localStorage epoch-games-tab). The logic is games.js
(bump games.js?v= on the page). Level switches (segmented buttons) and bests are kept in localStorage epoch-games; in
Kids mode an unchosen level starts easy. Every game carries a round token (P.id, O.id, F.id …) that its timers check:
a timer left from an earlier round (New round pressed mid-flip) does nothing. Sounds: tiny WebAudio tones (no
files) behind the speaker button, on by default only in Kids mode (woken on the first tap: see "In-app browsers").
Every finish card's Share sends a score poster (share(), see "Sharing").
- Pictures for the new games: scripts/game-pictures.tsv, chosen BY EYE from contact sheets (the subject itself: no
  maps, coins, diagrams, inscriptions or texts; slug, puzzle set, place in the set; the `# sets:` line orders the
  sets). build-pages.ps1 writes games-data.js: GAME_CARDS [slug, name, kind, first year, last year, dates, picture,
  big picture, caption, fit for Kids mode (0 for conflicts), credit, source], GAME_PUZZLES (sets of big pictures),
  GAME_WORDS (scripts/word-hunt.tsv), and stamps games-data.js?v= into the page. Years come from
  [EpochBuild.W]::Span (so BCE ranges sort right; a person's first year is the birth, which
  scripts/person-dates.tsv gives where the dates are a reign or a death: Alexander was "born 336 BCE" before). Big pictures:
  images/games/<slug>.jpg, 800 px Commons thumbnails from scripts/fetch-game-images.ps1. The entry's credit is shown
  under every picture.
- Emblem Pairs: 3-D flip cards, Easy/Medium/Hard = 6/8/10 pairs, timer, stars, "New best". Cards come only from
  games-emblems.js: GAME_EMBLEMS (199 profile emblems that are flags or coats of arms: no maps, portraits, coins,
  statues or lettered placeholders) and GAME_EMBLEM_CLASH (index pairs alike in colour, never dealt together).
  Written by scratchpad games/emblem-sort.ps1 (state profiles judged by the Wikimedia file name of their picture
  credit, the 94 empires by labelled contact sheets) and games/emblem-final.ps1 (hand list of look-alikes, 8x6
  colour signatures). Re-run both when logos change and bump games-emblems.js?v=.
- Order the Ages: 4/5/6 dated pictures at least 150/80/40 years apart, ordered by their first year; drag by the
  grip, arrows, or tap two cards to swap (FLIP animation), a staggered check, then the years. Its board is
  orderBoard(G) ({pre, key, label, img, reveal, rank, onWin}: deal, render, drag, arrows, tap-swap, FLIP and check),
  shared with Order the Ranks.
- Order the Ranks (#ranks): 4/5/6 ranks of one society (Easy/Medium/Hard), put in order from the top; only `firm`
  ranks at distinct levels are dealt (see "Social ladders"), from ranks-data.js (GAME_RANKS [slug, short, of, kids,
  [[title (the rank's own name, the English one in brackets), its other words, level, why, kid, picture, n, picture
  credit, its source]]], written by build-pages.ps1, RANKS_SRC stamped into /games). Every rank has a picture (no
  numbers on the cards since 31 Oct 2026). The check shows each rank's "why"; the finish card links the ladder, lists
  the pictures' credits (rkCredits) and shares a pics poster. Kids mode starts at 4 and deals only the Kids ladders.
- Globe Hunt: d3-geo orthographic globe (/d3-geo.js) loaded on first open; HUNT_SRC in the page holds the ?v= of maps/globe-land.js
  and maps/atlas-data.js (stamped by build-pages.ps1). Famous states (profiles) or all states; five rounds in five
  different regions (no state twice); drag with inertia, wheel/pinch/± zoom, keyboard (arrows turn, +/− zoom, Enter
  drops the pin at the crosshair), a hint (−20 points, names the region), a pin and a great-circle arc to the
  answer, medal dots and a summary. Three freezes fixed in Oct 2026, keep them fixed: zooming during an animation
  only retargets its zoom (replacing the animation dropped the reveal callback and the round never ended); a pinch
  that ends as a one-finger drag starts a fresh drag (a stale start made the rotation NaN; a non-finite rotation
  falls back to the last good one); size() skips a hidden canvas (0 px) and showing the tab sizes it again.
- Which Came First?: two pictures, tap the earlier one. "Cultures and ideas" (4 Nov 2026) deals the profiles of cultures,
  movements, ideologies, religions and languages instead (GAME_IDEAS in games-data.js: the first year of each and the
  picture of home-pictures.tsv; ideologies left out of Kids mode), at least 100 years apart, as their first years are
  often approximate; the Daily Ten and Order the Ages keep to GAME_CARDS. A ladder of gaps, not a lottery: at least 800 years apart,
  then 300/120/50/15 as the streak grows (never under 300 in Kids mode); no picture twice in a game, the kinds of
  pair alternate, three lives, best streak per choice (everything / people / events and works).
  The first choice, and what newcomers get, is the Daily Ten (#first-daily; the home page's "Today's challenges"
  card links it): the same ten pairs for everyone on a UTC day (dailyPairs: a shuffle seeded by the day of
  DATED cards, gaps narrowing band by band from 900 to 15 years), no lives, a score out of ten kept per day
  (epoch-games daily-<day> {m: answers}, resumed after a reload) with a streak (daily-streak {n, last}). The finish
  card shows 🟩🟥 squares, "Daily Ten #N" (#1 = 26 Oct 2026), the countdown to the next one, Share
  ("Epoch Daily Ten #N: 8/10" + squares + link) and the newsletter line. Every other game's finish card has Share.
- Picture Puzzle: the GAME_PUZZLES sets in order (ten: Wonders of the World, Treasures, Famous Faces, Art Through the
  Ages, Great Cities, Sacred Places, Great Buildings, and since 6 Nov 2026 Ships and Voyages, Statues and Sculpture and Machines and Inventions, twelve
  each, chosen by eye on square crops as the puzzle cuts them: 30% from the top), 3×3/4×4/5×5, a square crop drawn on a canvas, a deal in which no
  tile starts in place, swaps by tap, drag or keyboard, tiles in place lock, Peek; solved pictures (pz-solved) fill
  a strip.
- Word Hunt (16 themes, the Kids corner's 16: Egypt, Greece, Rome, knights, Vikings, explorers, inventions, buildings,
  China, Africa's kingdoms, Aztecs/Maya/Inca, Pacific voyagers, India, the Islamic Golden Age, Japan, Mesopotamia):
  scripts/word-hunt.tsv: `@key, title, introduction, picture` lines, then `WORD, clue, entry slug` (A–Z,
  3–12 letters). Easy 8×8 across and down (6 words of up to 8 letters), Medium 10×10 with diagonals (8), Hard 12×12
  in all eight directions with clues only (10). Grids are made in the browser and kept only when every word reads
  exactly once. Drag, tap the first and last letters, or type the word.
- Clues never give an answer away (scripts/lib/clue-check.ps1, dot-sourced by build-pages.ps1, which STOPS on a fault):
  a Word Hunt clue may not hold its own word (as a word or plural, a word of the clue inside it: "ship" for LONGSHIP,
  the word inside a clue word: "silkworms" for SILK, the same first five letters: Olympia, or written in parts: "Zheng
  He" for ZHENGHE), nor name another word of its theme (Hard shows only the clues). The crossword's clues follow the
  same rules for their own answer (a part of a two-word answer counts: "Sea …" for BLACK SEA) and may not name another
  answer of the same day's puzzle; make-crosswords.ps1 keeps such pairs out of new puzzles. 98 clues were rewritten for
  this in Oct 2026 (facts kept).
- Guess the Year: five rounds, one big picture from each age (not a person, dated within 25 years); the slider gives
  more room to recent centuries, ±1/±10 buttons (no year 0); points = 100 × (1 − distance / (2 × allowance)),
  allowance = max(20, a quarter of the years since).
- History Connections (#conn): sixteen tiles, four groups of four, one puzzle a day for everyone (UTC; #1 = 26 Oct
  2026, the puzzles taken in order and repeated after the last), the tile order seeded by the number. Four mistakes,
  "One away…", a guess already made is not counted; Shuffle, Deselect; the groups found as coloured bands (level
  1–4: yellow, green, blue, purple; .gm-cl1–4). The day's game is kept in epoch-games conn-<number> {s: groups found,
  m: mistakes, h: the levels of each guess, k: the guesses, done} and resumed after a reload; conn-streak {n, last, b}.
  The finish card: the squares (🟨🟩🟦🟪, also on the score poster's grid layout), every tile's entry, the countdown,
  Share, the newsletter line; earlier puzzles can be replayed for practice (not kept). The home page shows today's
  number and result beside the Daily Ten. Puzzles: scripts/connections.tsv (`@` starts a puzzle, then
  `level, group, Label=slug ×4`; a tile may link a page instead: `Label=/empire/…`, `/state/…`, `/countries/…`);
  build-pages.ps1 writes connections-data.js (CONN_PUZZLES) and stamps its ?v= into /games, and STOPS on an unknown
  entry or page. Every group's facts are checked against the entries; "Born in / Died in <year>" groups are read
  with [EpochBuild.W]::Life (scratchpad conn/years-check.ps1). Each tile belongs to exactly one group: a decoy that
  seems to fit two (Beethoven: composer, but born in 1770) works only because the other group has four without it.
  249 puzzles (to 1 July 2027: append more, never reorder). #61-#129 (Oct 2026): groups proposed with
  six candidate tiles, each with a quotation from its own entry that proves it (scratchpad conn2: GROUPS-GUIDE.md,
  verify-proposals.js checks the quotations, weights and repeats of published groups), assembled by assemble2.js
  (levels spread 1-4, at most one year and one wordplay group, no entry twice within 30 puzzles, no tile that is
  another group's candidate or names a year group's year) and read by eye: edits.txt holds the editor's tile
  changes (two tiles telling one story, loose fits, obscure hidden words), plan-fix.txt the swapped groups.
  #130-#249 (4 Nov 2026, release B1) the same way with tools now committed in scripts/conn/: GROUPS-GUIDE.md (the
  proposers' brief), verify-proposals.js, assemble.js <count> <out.tsv> --edits=<edits.json> [--write] <proposals …>
  (edits: drop, dropTile, rename, label, keep, level, and "apart": pairs of groups whose categories overlap without
  sharing a tile, never in one puzzle: Mamluk sultans / Slave soldiers who became rulers) and check-puzzles.js [day]
  [--from=N], which re-checks the whole file (#1-#129 carry 59 faults from before the 30-puzzle rule). Eight agents
  proposed 560 groups by region and era (scripts/conn/b1: p-*.json, edits.json written by make-edits.js); 29 dropped as loose or as another file's theme,
  9 tiles dropped, one level-3 group moved up (the level-4 pool is the one that runs short: propose more hard groups).
  C1 (7 Nov 2026): #250-#369, to 29 Oct 2027, the same way: eight agents, 76 groups each with 22 at level 4
  (scripts/conn/c1: p-*.json; c1/make-edits.js writes edits.json: 25 groups dropped, among them the "In X's story" groups
  (a tile belongs to a story only by the editor's reading), approximate-year groups (546, 587, 509 BCE) and grim ones; 15
  trimmed: tiles telling one story twice, births dated "c."; 18 pairs kept apart). assemble.js gained --seed=N (shuffles
  each file's groups first: a proposer writes them by topic, gods after gods) and --spread (no third level-4 group of
  the same kind in a row: year groups are about two thirds of the level-4 pool); run as `assemble.js 120 out.tsv
  --edits=scripts/conn/c1/edits.json --seed=2 --spread --write scripts/conn/c1/p-*.json`. Left over: L1 9, L2 17, L3 18,
  L4 40 (mostly year groups).
- History Crossword (#cross): a 12 x 12 criss-cross crossword a day for everyone (UTC; #1 = 27 Oct 2026; the puzzles in
  order, repeated after the last), plain clues, 13-17 answers. Tap a square (again to turn), type (keyboard: letters,
  Backspace, arrows, Tab / Shift+Tab to the next clue, Space turns; on touch screens the letters on screen, #cw-kb, so
  the phone's keyboard never covers the grid); the clue bar (sticky on phones) with ‹ ›, Across and Down lists (filled
  clues greyed). Check marks the wrong letters, Reveal a letter / the word, Show the answers (asks twice) ends the game.
  The clock runs while the tab is shown (hidden in Kids mode). epoch-games cw-<number> {g: the 144 squares, '.' empty,
  t: seconds, c: checks, r: reveals, w: wrong squares, s: revealed squares, done, gave} resumed after a reload;
  cw-streak {n, last, b} counts days solved without showing the answers. Stars: 3 no help, 2 checks only, 1 reveals.
  The finish card: time and help, every answer linked to its entry, the countdown, Share ("Epoch Crossword #N: 7:42, no
  help"; the score poster's cw layout draws the grid's shape, no letters), the newsletter line; earlier puzzles are
  replayed for practice (not kept). The home page shows today's number and result beside Connections; the passport
  counts it (the "Crossword" stamp for a solve with no help).
  Data: scripts/crossword-words.tsv (ANSWER, a plain clue, the entry it links to; 774 answers, picked from entries that
  exist and checked against each entry's lede; no grim answers) and scripts/crosswords.tsv, which
  scripts/make-crosswords.ps1 [-Count N] only ever APPENDS to (a C# placer: every answer crosses another, all joined,
  no two answers side by side, no answer again within 30 puzzles, places at most 60% with at least two people and two
  other things, the answers reaching across the whole grid). build-pages.ps1 writes crossword-data.js (CW_DATA {w:
  [answer, clue, entry], p: [[answer, 0 across or 1 down, row, column, ...]]}) and stamps its ?v= into /games (CW_SRC;
  games.js loads it when the tab first opens), and STOPS on an answer without a clue or an unknown entry. Scratchpad
  cw/verify.js re-checks every puzzle on its own (stray runs, joins, crossings, repeats).
- Who Said It? (#said): five quotations a day for everyone (UTC; #1 = 28 Oct 2026; in the file's order, repeated
  after the last), each with four portraits to choose from; the answer names the work, the translation and the source
  (linked). epoch-games said-<number> {m: '10110', done}, said-streak {n, last, b}; the finish card lists the five
  with their speakers, the squares, the countdown, Share ("Epoch Who Said It? #N: 4/5" + squares; the score poster's
  squares layout), the newsletter line; earlier rounds are replayed for practice (not kept). The home page shows today's
  number and score beside the Crossword; the passport counts it ("Well quoted": all five right).
  Quotations are NEVER typed: scripts/quote-sources.tsv (speaker slug, page, "start".."end" phrase, work, credit,
  note) lists where each one is, and scripts/fetch-quotes.ps1 imports the exact words into data/quotes.json (build
  input, not deployed) with the cleaning and selecting of scripts/lib/source-text.ps1 (shared with
  fetch-speech-texts.ps1): 5–45 words, never a word of the speaker's name, "…" where a quotation starts or ends
  mid-sentence. -Peek <url> -Find a,b shows a page's paragraphs; -Test <file> prints rows as the game shows them.
  Sources: words first published in English before 1930, translations published before 1930 (translator named),
  works of the US federal government; Wikisource, Gutenberg, Avalon, Fordham, presidential libraries. Oct 2026: 326
  quotations by 114 people (66 days before the first round comes back), gathered by four agents with scratchpad
  r4/QUOTES-GUIDE.md and read one by one: left out were retellings pieced together later (Tecumseh's "Sell a country",
  Gurd 1912) and lines chiefly about contempt. Words that reach us through someone else stay, with the note saying so
  ("Plutarch's account", "as William Wirt reconstructed it", "spoken by Mr Micawber", "spoken by Socrates in the
  dialogue"): the note is shown with the answer. The builder writes said-data.js (SAID {p: [slug, name, dates,
  picture], q: [text, speaker, work, credit, url, source, licence, [three others], note]}; the others: three of the
  speaker's eight likeliest companions, drawn by the quotation's id: people with a picture that shows them (PicFace
  -Strict: not in scripts/no-portrait.tsv, the scenes, maps and faceless coins found by eye on contact sheets, and no
  map, diagram, coin, seal, stele or inscription by the Commons file name; a speaker in no-portrait.tsv gets a
  monogram) who lived within a century of the speaker, 60 years after 1500, other speakers first, then the same region
  and the best known; never one
  sharing a name with the speaker, nor anyone named in the quotation's work or note, so Plato is never a wrong answer
  for Socrates) and stamps its ?v= into /games (SAID_SRC); it STOPS on a speaker who is not a person entry or who has
  too few companions (a speaker needs dates: 28 undated speakers got theirs in person-dates.tsv). Add quotations at the
  END of quote-sources.tsv, so the rounds already played keep theirs; re-run fetch-quotes.ps1, then build.
  B2 (4 Nov 2026): 921 more, to 3 July 2027 (1,247 by 343 people, at most six each), gathered by six agents by
  age and region plus two extra batches of new speakers, every quotation read. Tools now in scripts/quotes/:
  QUOTES-GUIDE.md (the agents' brief), check-speakers.js (who can speak: a person entry with dates and a picture not in
  no-portrait.tsv; --all-people lists them) and assemble-quotes.js (puts new rows in the game's order and appends them:
  one from each age a day where it can, no speaker twice a day nor again within 7 days, the most overdue speaker first so
  a speaker's rows spread over the season, a cap of six each, exact repeats and the editor's drop list left out); the
  agents' files and drop.txt are in scripts/quotes/b2/. Translator years a page does not print are left off the credit
  rather than given from memory.
  C2 (7 Nov 2026): 707 more, to 21 Nov 2027 (1,954 in all), by six agents (Greece and Rome, ancient and classical Asia
  and the Bible, the medieval world, the early modern world, the 19th century, the Americas and Africa), every quotation
  read: 13 left out (scripts/quotes/c2/drop.txt: lines about a rape, contempt for a people, a faith or women, a
  justification of terror, a doubtful date, a display flaw) and 23 credits and notes set right by c2/edit-rows.js (credits
  the agents gave from memory cut to what the page prints; notes for the parliamentary reconstructions of Walpole's and
  Pitt's speeches and for Kierkegaard's pseudonym). Jesus, Mary and the prophets speak "as the Gospel records it", as the
  Hebrew prophets already did.

- Six Degrees (#six, Nov 2026): one puzzle a day (UTC; #1 = 6 Nov 2026): from one entry to another by the gold links of
  each entry's description (the links LinkDesc makes). build-pages.ps1 writes data/sixdeg/<c>.json ({slug: [name, dates,
  picture 0/1, [[linked slug, its name], ...]]}, by the slug's first character; deploy.sh DATA) and runs
  scripts/tools/make-six-degrees.js, which appends puzzles to scripts/six-degrees.tsv (start, target: well-known pictured
  entries named by 3+ profiles, no wars or atrocities, 3 or 4 clicks apart, no entry again within 60 puzzles; never
  reordered), re-solves every puzzle on the current links (stops if one no longer solves) and writes sixdeg-data.js
  (SIXD {v, p: [[start, target, shortest, route]], n: names}; SIXD_SRC stamped into /games). games.js SixD: the current
  entry with its links as buttons, Back (the click still counts), Show a route; epoch-games sixd-<n> {p, c, done, gave},
  sixd-streak; stars 3 at the shortest, 2 within two more; Share. Counted on My Passport (13 games) and My Week.
  Since 7 Nov 2026 make-six-degrees.js deals to 31 October 2027 by default (360 puzzles), in step with Connections (29 Oct
  2027), the Crossword (365 puzzles, to 26 Oct 2027) and Who Said It? (21 Nov 2027).

## Looks (html[data-skin], 10 Nov 2026; release W1 of the winter round)
The user asked for more themes and a required winter one for Christmas. A look is a second attribute beside data-theme
that only redefines the colour tokens ("Looks" block of shared.css, just before Kids mode), so each has a dark and a
light side and every [data-theme] rule still holds: winter (midnight blue / frost, a holly sprig on the name, snow),
illuminated (lapis night / vellum with red-ink links), marble (umber and bronze / marble with verdigris links),
contrast (pure black / white). Kids mode keeps its own colours (:not([data-kids="1"])); print stays white.
- The head snippet ($THEME in build-pages.ps1, generator.html, the hand pages, offline.html) sets data-skin before first
  paint from localStorage epoch-skin; with nothing stored the look is Seasonal: winter from 1 December to 6 January
  (UTC). "classic" stored = never seasonal. The snippet went into the 42,545 existing pages by one byte-exact replace
  (a full build was not needed: Stamp hashes pages without $THEME, so no lastmod moved).
- shared-nav.js: the header's sun/moon button (#theme-toggle) opens the Display panel (#look-menu: Light / Dark, the
  six choices with Seasonal first, "Falling snow" while winter is on: epoch-snow 'off'); the phone menu's Display row
  has "Look", which opens it. After a change it sets data-theme again, so every canvas that watches data-theme (atlas,
  globes, timeline, faith maps, Globe Hunt) repaints, fires 'epoch:skin', and sets the theme-color metas to the page's
  --bg. Snow: one fixed canvas (.snow-canvas, z-index 150, under the header), 14-46 large faint flakes at 30 frames a
  second (small bright ones over text read as full stops); never under reduced motion, Save-Data, in a hidden tab or
  in print. window.epochLook {looks, stored, active, set, theme, snow}.
- Checks: scripts/tools/look-contrast.js (every palette's text, muted and gold on page and surface 4.5:1 or more,
  field borders 3:1; keep its table in step with shared.css), a11y-audit.js --skin=<look> (18 kinds of page, light and
  dark: no contrast failure in any look; the marble bronze was brightened to #dfa867 after labels drawn at partial
  opacity fell under 4.5:1), and the scratchpad's look-test.js (29 checks: the snippet, the season's first and last
  days, the panel, snow, Kids mode, the atlas repainting, the phone row and panel). The chart colours (--cat-*, --rc-*,
  --fm-*, --gv-*) stay the theme's: a new look's page must keep close to the lightness of the classic one.
- Character (21 Nov 2026; the user: "making the themes (looks) better"): the block after the contrast grain rule gives
  each look more than colours. Illuminated: an initial (::first-letter, floated) opening entry descriptions, every
  profile section and every essay section, gold leaf (dark) or red ink (light), gold heading rules, a lapis glow or
  vellum shading on body. Marble: faint veins (body gradients) and bronze or verdigris heading rules. Winter: a cold
  light from the top and a frosted header. Contrast: links in text underlined, a 3 px focus ring, no shadows in main.
  The look menu's swatches show each look's dark page, accent and light page. Kids mode and print unchanged.
- **New Year (11 Dec 2026; the user: "make a New Year theme, that will only be valid for Dec 31 to January 2. make it
  beautifully"):** html[data-skin="newyear"], never stored and not in the panel's list: with Seasonal chosen (nothing
  stored) the head snippet and shared-nav.js seasonal() set it from 31 December to 2 January by the READER'S OWN clock
  (their midnight; winter stays UTC), in place of winter; a stored look wins. Midnight and champagne (palettes in
  look-contrast.js: ny-d, ny-l), a champagne glow and faint stars over the head of the page, a twinkling gold spark beside
  the name, and fireworks: one canvas (.fw-canvas, as the snow) with a rocket every 2.6-6 s bursting in the upper part of
  the window, faint enough to read through; never under reduced motion or Save-Data, in a hidden tab or print; the panel's
  "Fireworks" switch (epoch-fireworks 'off'). The home page's #home-newyear ("Happy New Year 2027", the coming year
  written by its inline script, links to 1 January and 31 December in history, Hogmanay, Auld Lang Syne, Ōmisoka and the
  Gregorian calendar) stands above the season row on those days. The snippet went into 44,831 pages by one byte-exact
  replace (generator.html holds it with escaped quotes). scripts/tests/new-year.js (15 checks: 31 December, 2 and 3
  January, 30 December, a stored look, reduced motion, the switch, a phone).
- Ideas kept for later, not built: Papyrus, Silk Road (indigo and saffron), Lapis Night, Terracotta, and seasonal
  Spring (Nowruz to Easter) and Harvest looks, which would reuse the date switch.
- Cloudflare (11 Nov 2026): after the looks' deploy, entry and profile pages showed no look: the edge still served
  css/pages.css, shared.css and enc-page.js as of 8 Nov, through two deploys. With Cloudflare-CDN-Cache-Control
  max-age=120 a copy in use is revalidated every two minutes and never replaced (cf-cache-status REVALIDATED with the
  old Last-Modified), though the origin answers every conditional request rightly (200 to an If-Modified-Since older
  than the file, with every encoding, also with Cloudflare's headers). The header is now "no-store" (root .htaccess,
  css/.htaccess): these few files come from the origin. The copies already stuck go only with a purge (dashboard →
  Caching → Purge Everything; the owner's, or the deploy's purge step once its two secrets are set). To test: compare
  `curl -sI https://the-epoch-institute.org/css/pages.css` (Last-Modified) with the same address plus `?x=1`.
- W2 (11 Nov 2026), seasonal content:
  - **Months in history**, /today-in-history/<month> (build-pages.ps1 "The months in history"; names start with mon):
    the 30 best-known events of the month (the day pages' weights, two a day at most), festivals and songs from
    scripts/months.tsv (by hand; feasts that move with a lunar calendar left out; the build stops on an unknown slug),
    international days, the 12 best-known people born and died, the calendar. Each day's calendar heading links its
    month. A tile's picture is a person, event or work the event's TITLE names (MonImg: a place named in passing gave
    Mozart's death a modern view of Vienna). Kids mode folds the grim ones (shared-nav.js, with the day pages).
    Built only in full builds; a -SkipEntries build keeps them.
  - **Wave w1, 49 entries** (scripts/entries/w1: titles.txt, list.tsv, out/, edit.js, links.json, picks.txt): the
    festivals of the dark season (Saturnalia, Yule, Dongzhi, Yalda Night, Christmas, Advent, Epiphany, Koliada, Sol
    Invictus, Hogmanay, the Chinese New Year, Diwali, the Day of the Dead …) and events of November and December (the
    Gunpowder Plot, the Christmas truce, Valley Forge, the crossing of the Delaware, the Siege of Leningrad, the
    Thames frost fairs, Apollo 8 …), four agents with ENTRIES-GUIDE.md, every draft read; edit.js turned the drafts'
    month-first dates day-first, as the encyclopedia writes them. scripts/entries/name-count.js <out.json …> counts a
    draft's names in the existing texts BEFORE the merge. 47 pictures by eye (none for Boxing Day or the Great Frost:
    a shopping mall, a modern temperature map). Folklore figures (Santa Claus, Sinterklaas, Ded Moroz, Krampus) are
    idea/concept entries. Three profile links excluded (the Church of the Epiphany, Shinto's Great Thanksgiving
    Festival, "Sol Invictus Mithras"); the day event of 2 January 1777 now says "a second battle at Trenton", so the
    Battle of Trenton (1776) is not linked there.
  - **Wave w6, 13 carols** (scripts/songs/LIST6.tsv, w6/: drafts, rows.tsv, videos.tsv, decisions.json, the agents'
    notes): Good King Wenceslas, The Holly and the Ivy, Deck the Halls, Personent hodie, Hark! The Herald Angels Sing,
    The Twelve Days of Christmas, The First Nowell, We Wish You a Merry Christmas (without words: the text sung today
    first appears in a 1935 arrangement), Tu scendi dalle stelle, the Wexford Carol, I Saw Three Ships, Here We Come
    A-wassailing, White Christmas (copyright). God Rest Ye Merry, Gentlemen was drafted again and dropped (the site had
    it); Il est né and Lulajże, Jezuniu had too thin or no article. Institute translations of Personent hodie and Tu
    scendi dalle stelle. Hark is the 1861 Hymns Ancient and Modern text (the Wikisource hymnal page lacked a word).
    audit-videos.js could not read YouTube's watch pages on 11 Nov (every row UNREAD) and rewrites videos-audit.tsv
    with only the slugs given: restore the file after such a run; the thirteen were checked by oEmbed title and channel.
    find-sources.js skips a song without scripts/songs/<slug>.txt, so it finds nothing for drafts in a wave folder.
- W2b (12 Nov 2026):
  - **Essays 13 Midwinter and 14 Christmas Day in History** (ESSAYS-GUIDE.md, two agents, from the site's own pages;
    figures from scripts/tools/essay-numbers-3.js 13|14, which stands alone; paragraph maps in scripts/essays/notes/).
    Each says where a reading is the Institute's own (why Christmas suited coronations: no page says it) and keeps the
    entries' hedges (the winter-solstice entry states Aurelian's festival flatly, sol-invictus "according to some
    scholars": the essays follow the hedge). Further Reading gives initials where the profiles print only initials.
  - **Three reading paths** (scripts/paths/w2/p-winter.json): Midwinter Festivals, The Story of Christmas, Winter at
    War; 65 in all. Profiles are on them only where their pages carry the theme (the Christianity profile does not
    name Christmas; its stop gives the faith's origin).
  - **Kids corner theme "Winter Festivals"** (@winter in kids-corner.tsv and word-hunt.tsv; 25 themes): every line
    from its entry's text; no Krampus, no sieges.
  - **The season's row on the home page** (#home-season, .home-season-links): static markup shown by the inline script
    right after it from 1 December to 6 January (UTC), so nothing moves; links December, the two essays, The Story of
    Christmas and the Kids theme.
- W3a (12 Nov 2026), **the Advent calendar, /advent** (hand page, in .htaccess, deploy.sh PAGES, split-css HAND, the
  sitemap list, SEARCH_PAGES, the Play menu, the footer and the home season row; nav key today): 24 doors from
  scripts/advent.tsv (day, title, a line from the linked page's own text, an entry or song address; chosen by hand,
  nothing grim), written into the page by scripts/tools/make-advent.js, which takes the head from /weekly so the
  snippets are the site's own and STOPS on a missing day or page: re-run it after editing the tsv or the head
  snippets. In December a door opens on its day (UTC) and stays open; from 25 December to 6 January and out of season
  every door may be opened; ?day=N previews N December. Opened doors: localStorage epoch-advent {year: [days]}. An
  entry's door shows its picture, a song's a note; the chosen door's line and link stand under the grid (.adv-detail),
  so the grid never moves. window.epochAdvent. Tested by the scratchpad's advent-test.js (12 checks: 5 December, the
  first day, after Christmas, January, out of season, a phone with all 24 open, Kids mode).
- W3b (13 Nov 2026), **Your birthday in history**: not a page of its own (a day page already has the events, the
  people born and died, the poster and Share) but a day picker on /today-in-history/ (section#birthday, before the
  calendar; .tih-bday): Day and Month selects, a day that does not exist refused in words, 29 February offered its
  neighbours (the calendar has no page for it), the choice kept in localStorage epoch-birthday and shown as "Your
  day: … →" on the next visit. In the site search as "Your Birthday in History". Scratchpad bday-test.js (11 checks).
- **Consent, found the same day:** encyclopedia/index, state/index and today-in-history/index still carried the
  analytics line of before 8 Nov (no consent default), so Analytics could set cookies there whatever the reader chose,
  Kids mode included. They are hand pages with build blocks, which the 8 Nov replace had missed; now the standard
  line. To check: every file with gtag('config' must also hold gtag('consent','default' (0 without, 13 Nov).
- W3c (13 Nov 2026), **Longer or shorter**, a mode of Which Came First? (/games#first-lasted; the seg button "Longer or
  shorter"; best streak first-lasted): two ended states or empires with a profile and an emblem, tap the one that lasted
  longer; three lives, gaps of 200, then 75, 30 and 20 years as the streak grows. games.js First compares a pair by
  key(c): the first year, or minus the lifespan in this mode; the duel gets .is-lasted (emblems shown whole, the winner
  marked "longer"). GAME_SPANS [profile address, name, first year, last year, emblem] in games-data.js (the builder,
  from the power curves’ first and last years; 423 states: not the living, those under ten years, those without an
  emblem or marked hide in home-pictures.tsv). games.js?v=15. Scratchpad lasted-test.js plays it on desktop and phone.
  The same day the user wrote "there is no longer or shorter": a sixth button inside another game was not found. It now has
  a tab of its own in the games bar (#tab-lasted, after Which Came First?; aria-controls game-first): the tab opens that game in
  the mode, the plain tab leaves it for the Daily Ten, and the marked tab follows the mode whichever way it is chosen
  (games.js TABS, markTab, openTab; First returns lasted). The page says fourteen games; My Passport still counts thirteen.
  A new game or mode goes into the bar, never only into another game's switches. The tab marker is also set again when the
  fonts arrive (it stood up to 11 px off its tab on phones). games.js?v=16; scratchpad lasted-tab-test.js (23 checks).
- S1, "make things findable" (the user asked for improvement suggestions; plan approved the same day):
  - **The games lobby:** /games opens on a card for every game (section#gm-lobby, static markup: "Today's games", the six
    daily ones, then "Play any time"; a.gm-lc with data-g; the class gm-card was taken by the games' own cards), no longer
    on the last game played. main.is-lobby hides the tabs and games; an inline script right after <main> takes the class
    off when the address names a game, so a deep link never flashes the lobby. games.js: showLobby, openHash (address
    -> game or lobby; plain #first leaves Longer or Shorter?), paintLobby/cardStatus (today's result of each daily game
    from epoch-games, as /weekly reads them; a tick when done), "All games" (#gm-back) and the browser's Back return to
    it. A card's data-new="yyyy-mm-dd" shows a New tag until that day. games.js?v=17.
  - **New tags in the menus:** shared-nav.js NEW_UNTIL {address: the day the tag comes off} (.new-tag); a release adds a
    line. The birthday picker has its own Play menu entry ("Your Birthday") and a line under the home page's Born on
    This Day (.born-yours).
  - **My Passport:** 14 games (first-lasted counted on its own), stamps "The long view" (10 in a row in Longer or
    Shorter?) and "Advent" (24 doors in one year; epoch-advent is in the backup code); 30 stamps. passport.js?v=11.
    My Week is unchanged: it shows the daily games only.
  - Scratchpad lobby-test.js (30 checks: every card opens its game, Back/Forward, statuses, deep links, Kids mode).
- S2, the code review's fixes:
  - **sw.js** (VERSION 2026-11-13a): pictures, emblems and /data/ files (the preview cards, whose ?v= never changes) are
    served from the kept copy and refreshed behind it; until then they were kept for good, so a picture replaced at the
    same address stayed in a reader's browser. Only ?v= files and fonts are cache-first. A redirected answer is never kept.
  - **send.php:** CF-Connecting-IP is believed only when the peer is in Cloudflare's published ranges (CF_RANGES, ip_in;
    the host also answers directly, where a made-up header gave a new sender each time): re-read cloudflare.com/ips-v4
    and ips-v6 if Cloudflare announces new ranges. The limits are counted after validation (a form sent back for a
    missing field used one up). A cell of subscribers.csv that would start a formula gets an apostrophe (csv_cell).
  - **/search and /contact:** ?k=constructor and ?topic=constructor named an inherited property of a plain object and
    threw; KIND is Object.create(null), TOPICS is asked with hasOwnProperty (hasTopic).
- S3, the tests are kept: scripts/tests/ (run.js runs them all, or those named: looks, advent, birthday, games-lobby,
  games-tabs, longer-or-shorter, safe-keys, mail; 128 checks; EPOCH_PW for the browser, EPOCH_PHP = php.exe for mail,
  skipped without it). Run it before a release that touches shared-nav.js, games.js or send.php, and add a new
  feature's test there, not in a scratch folder. Not yet run by the deploy's check job: the runner would need
  playwright-core installed, and a flaky browser test would then stop a deploy.
- S5: posters for the three winter paths and the thirteen carols (make-posters.js paths songs; song pages take theirs
  only in a full build). make-posters.js prints no words that sit under a licence asking for credit (the three ETCSL
  texts: a poster has no room for the credit line; Ninkasi's and Kesh's had been drawn with them). The menu (Maps & Time,
  Time) and the footer link "This Month in History": shared-nav.js MONTH_URL, the current month's page (UTC), as the
  month pages have no index. Essays and month pages still have no poster kind of their own.
- **Quote Cipher** (/games#cipher, W3d): a quotation a day as a letter-substitution puzzle (#1 = 14 Nov 2026, UTC; before that
  day the page shows #1). scripts/tools/make-cipher.js (run by build-pages.ps1 after said-data.js) deals from
  data/quotes.json: 60-120 letters of plain A-Z, 10 words, 14 different letters; a seeded shuffle, no speaker again within
  21 puzzles, never within 30 days of the day Who Said It? asks the same words; scripts/cipher.tsv (ids, APPEND only, 352 to
  31 Oct 2027) and scripts/cipher-drop.txt (the editor's: Chaucer and other old spellings, which cannot be worked out
  letter by letter, and lines about killing). It writes cipher-data.js (CIPHER {d0, q: [text, speaker, entry, work,
  credit, address, source, note, licence]}) and stamps CIPHER_SRC in /games. games.js Cipher: the key is a shuffle of
  the alphabet seeded by the number, no letter itself; a square is a button (the reader's letter over the sign), a
  letter fills every square of its sign and a letter used for two signs is underlined; keys, arrows, Backspace, the
  letters on screen on touch devices (#cp-kb, the crossword's styles); Check, Reveal a letter, Start again, Show the
  answer (asks twice). epoch-games cipher-<n> {g, v, h, c, done, gave}, cipher-streak; stars 3 no help, 2 up to two
  letters revealed, 1 more. Kids mode starts with the three commonest letters. Its own tab, a lobby card (New until 8
  Dec), a column on My Week, the 15th game of My Passport. games.js?v=18, passport.js?v=12; scripts/tests/quote-cipher.js.
- **Finish the Line** (/games#line, W3e): five songs a day (#1 = 15 Nov 2026, UTC; before that day the page shows #1): up to
  three lines of a stanza and four lines of the same song, which comes next? scripts/tools/make-finish-line.js (run by
  build-pages.ps1 after songq-data.js) deals from scripts/songs/songs.json: only songs with printed words that suit Kids
  mode (one pool for everyone, so no regime's song), no caution note, no licence asking for credit (ETCSL), no tentative
  translation, sung in English or with an English translation line for line (shown under every line); the first 48
  lines of each; never a line with an editor's mark ([?], a folio or verse number) or over 90 characters. The line asked
  for stands once in its song; a wrong line never follows the last line shown anywhere in the song. The first and third
  song of a day are in English; no song again within 30 puzzles, no line twice. scripts/finish-line.tsv (slug, line
  number, a hash of the line; APPEND only, 1,755 to 31 Oct 2027; a row whose line a text fix changed is dealt again in
  place and reported). It writes line-data.js (LINEQ {d0, s: [slug, title, date, culture, language, lines, English or 0,
  code], p: [song, line, lines shown, three wrong]}; 366 KB, loaded when the tab opens) and stamps LINE_SRC. games.js
  Line (the song is named only after the answer; epoch-games line-<n> {m, done}, line-streak; window.epochLine), its
  own tab and lobby card (New until 9 Dec), a column on My Week (a dash before its first day), the 16th game of My
  Passport. A button holding block spans shrinks them to their text and centres them: .gm-line-o .gm-line-l is
  width 100%. games.js?v=19, passport.js?v=13; scripts/tests/finish-the-line.js.
- **History Now** (/now and the home page's Now card, W4): three lists.
  - **In the news:** scripts/news/make-news.js reads the feeds of scripts/news/feeds.tsv (Archaeology Magazine, Smithsonian
    Magazine's history, Phys.org's archaeology category, Archaeology News, Medievalists.net, The History Blog; UNESCO's was
    workshops, The Past book reviews) and keeps the headline, link, source and day only, never a summary or picture. A
    headline is kept only when it names a page of the site, its "Background": a profile, an entry of weight 3 or more (a
    one-word name only when the encyclopedia's texts hardly ever use the word in lower case, so "Study" never matches),
    a country history, or a word of scripts/news/terms.tsv (Maya, Roman, Scythian …; rank 1 words such as Medieval give
    way to any place named). Left out: grim headlines, present-day politics, offers, items over 21 days old, a second
    headline of one story or background, more than three of a source; ten, newest first. --all prints every item with
    why it was kept or not, --from/--save work on saved feeds. .github/workflows/news.yml runs it at 05:20 and 17:20
    UTC and writes public_html/feeds/news.json through cPanel's UAPI (as the daily feed: never deployed; fewer than four
    headlines write nothing, so the last good file stays; the pages ignore a file over ten days old). Never in Kids
    mode (the file is not even asked for). The Institute does not write or check the headlines, and the page says so.
  - **Coming anniversaries** and **New here:** scripts/tools/make-now.js (run by build-pages.ps1 before the sitemaps)
    writes data/now.json: the round anniversaries of 400 days from the first of the build's month (multiples of 100,
    50, of 25 up to 300 years and of 10 under 100; two events a day from data/days, one birth or death of
    day-people.tsv for people of weight 5 or more), of which the page shows the next thirty days, and the six newest
    notes of whats-new.tsv. It also writes the hand page /now from /weekly's head (as make-advent.js) and stamps
    NOW_SRC and now.js?v= into /now and index: re-run it after editing now.js. A build in a new month changes the file.
  - **Thumbnails** (13 Nov 2026, the owner's choice of three: feed thumbnails with a fallback, not publishers' article
    photos, not the Institute's pictures only): make-news.js takes only a thumbnail the feed itself offers
    (media:thumbnail, media:content, an image enclosure: Smithsonian's 420x240, Phys.org's 90x90; never an <img> of the
    text or the article page's share image), downloads it with --img=<dir> (n-<sha1 of the link>.src), and the workflow
    makes it a 240 px square JPEG with ImageMagick and uploads it to public_html/feeds BEFORE news.json (feeds/.htaccess
    keeps .jpg a week). Items gained [6] picture, [7] 1 = the publisher's, [8] the Institute's own: the background
    entry's 112 px thumbnail (never a flag: present-day countries' entries show theirs) or the profile's emblem.
    now.js draws a 72 px square (64 on the home card), "picture <source>" after the date for a publisher's, a failed
    one falls back to [8] (the credit goes with it), and an address that is not this site's is never used: readers'
    browsers ask no other site. Old n-*.jpg files stay in feeds/ (about 10 KB each; a few a day).
  - now.js fills every [data-now] list; the home card (.now-card, after On This Day) has three tabs and lists of a
    fixed height (--now-row: 4 rows on phones, 3 x 2 from 700 px, 2 x 3 from 1100 px), loaded after idle, so nothing
    moves; without headlines it opens on the anniversaries. ?nowday=yyyy-mm-dd previews a day. window.epochNow.
    Menu Maps & Time (Time), footer, search, sitemap; scripts/tests/history-now.js (a stand-in news.json).
- **Lyrics sources (W5):** scripts/songs/LYRICS-SOURCES.md is the survey (each provider's terms read on 11 Nov 2026):
  Genius stays the only provider (Musixmatch's API licence is non-commercial and by contract, LyricFind paid only, LRCLIB,
  AZLyrics, Lyrics.com and Letras grant nothing; Hymnary.org and CPDL answer 403 to scripts, so no adapter was written).
  Eight of the 40 songs without words got them from editions a title search of each language's Wikisource and Wikipedia
  found (Wikisource throttles after about fifteen searches: one every seven seconds): Heil dir im Siegerkranz (the imperial
  version, German Wikipedia), the Himno de Riego (Spanish Wikipedia), the Akathist's kontakion and first oikos (Greek
  Wikisource), Battōtai's first stanza (Shintaishi-shō, Japanese Wikisource), the Kyrie (Latin Wikisource), all five with
  the Institute's own English; two stanzas of Red River Valley; the opening lines of the Japji Sahib (Macauliffe 1909;
  only the lines before his first footnote) and of the Hymn of the Pearl (Wright 1871), English only. Their four rows
  left genius.tsv (make-data.js refuses a Genius embed beside printed words). Looked at and left: the Levee Song of 1894
  (I've Been Working on the Railroad: its minstrel text has a slur), St. Louis Blues (Handy d. 1958: free in the United
  States only; it has Genius), Santa Lucia (the Neapolitan Wikisource page keeps its first stanza inside the score),
  Sōran Bushi (a page of mixed line breaks), Om Jai Jagdish Hare (Wikipedia has only a romanization). 32 gaps left.
- **W6a, places of birth and death, and more open data:**
  - scripts/tools/entry-wd-places.js reads Wikidata's P19 and P20 for the person entries whose item is "same" (10,753;
    cached like entry-wd-claims.js) into scripts/entry-places.tsv (slug, b|d, item, label, latitude, longitude, country
    page, the place's own entry): 7,573 birthplaces and 7,639 places of death. Kept only where the best-ranked
    statements name one place with an English label (254 with several left out). The country is the country page whose
    outline on maps/globe-land.js holds the place's point (the smallest outline first; a port off the simplified coast
    takes the only country a sixth of a degree away). A place that is a state of the register gets no point ("born in
    the Mali Empire"), unless the item is a town with a place entry (Athens, Venice). scripts/entry-places-manual.tsv
    (slug, b|d, "-") takes a place away. A sample of 45 was read against the entries.
  - build-pages.ps1: PersonPlaces ("Born and died" on a person's page, after On the map: the places linked to their
    entries and country histories, a dot at the birthplace, else the place of death, "What was here in <year>?";
    "Places as Wikidata records them") and "Born here" on the country histories ($BORNCTY: the twelve best known).
  - scripts/tools/make-open-data.js (run by the builder after its own open data) writes epoch-institute-people.csv,
    -songs.csv, -inventions.csv and -encyclopedia-wikidata.csv and /dataset's build:open-data-more block (Datasets 3-6).
    Only the Institute's tables and Wikidata's facts: no entry description (Wikipedia-derived), picture or song text.
- **W6b, measured and not built (11 Nov 2026): rulers and state facts from Wikidata.** Of the 4,452 states with an item,
  Wikidata names a head of state or government (P35, P6) for about 300, almost all present-day countries, 55 with a
  source: no base for ruler lists. With references that name a work or an address (not "imported from Wikipedia"),
  264 states have any of official language (95), religion (33), currency (24) or area (181), 172 of them without a
  profile; and a sample of 70 showed the figures are often the present-day place's (a medieval county or free city
  with its modern municipality's area of 2017, Rhegion with Reggio's) or lists of every faith in a modern country. The
  state pages already carry rulers, religion and language from their own texts (data/states: ru, re, la). Do not add
  Wikidata's state facts without a far stricter rule (the figure's year inside the state's years) and a read of each.
  A ruler list would have to come from the people instead: entries whose text and dates give a reign over the state.
  Still to do from that plan: S4 speed (owner: purge + cache rule). The winter round's own work is done.

## Structure round (12 Nov 2026; plan file: N navigation, E engagement, R resources; the user: "work on all of them one by one")
A walk of the local build at 1366 and 390 px (scratchpad audit.js: screens per page) found /profiles 163 phone screens long,
/songs/ 108, /kids 80, France's history 32, and no way to jump within a long page on a phone.
- **N1 On this page** (shared-nav.js, .page-toc): on any page but the home page whose main has four or more visible h2s
  and is over 3.5 screens long, a fixed row of the sections slides in under #site-nav once the reader is past the first
  heading; the section in view is marked (aria-current) and scrolled into the row's middle; a tap jumps at once
  (behavior instant, and once more after 500 ms when pictures above have taken their room); "Top". Headings without
  an id get sec-N. Not where a profile's side list shows (1300 px and up), not inside closed details, games or
  "Next to read"; main[data-no-toc] opts a page out. Rebuilt on resize and when Kids mode or its fold changes. Fixed,
  so it moves nothing (CLS 0 in the test). .ref-page h2 and .empire-page h2 have scroll-margin-top 124px.
- **N2 Long lists:** /profiles shows twelve cards an age (PF_CAP, PF_OPEN; a search, filter or ?kind= shows all);
  /songs/ twelve songs an age (songs.js CAP, OPEN; the count stays the whole list); /kids four cards a theme (inline
  script right after build:kids-themes, so before first paint; a theme named in the address is whole); a country
  history's timeline over 2.5 screens is cut at 150vh (enc-page.js, .fold-long) until "Show the whole timeline"; the
  hub's cards stand two to a row on phones. All use .profile-more-row / .profile-more. After: /profiles 17 phone
  screens, /songs/ 30, /kids 56, France 13.
- **N3** On phones an entry's picture comes after its text (.enc-fig lost order: -1 at 720 px and below).
  N4 (a facts box on entries) was dropped: the meta line under the title already gives dates, century, names, war and
  house, and the box would only have repeated it.
- **N5** /research is "Explore Everything" (title, h1, the More menu, footer, search; the address stays), with a
  "Find a section" box (#hub-q: cards whose words begin with what is typed).
- **N7** The home hero's three links became four tiles (.hero-ways: Read, Explore, Play, Today) and "Everything on one
  page" / About (.hero-more; /about must stay linked from the home page: it is drawn nowhere else in static markup).
- **N6 The phone bar** (shared-nav.js, .tab-bar; 600 px and below): Home, Search (openSiteSearch), Today, Play, Menu (clicks
  #nav-hamburger after a tick, its own click stopped: a click outside the header closes the menu). Not on the tool
  pages (games, quiz, atlas, timeline, write, flashcards, race, inventions, explorer, connections, faiths, compare,
  governance). It steps aside while a field has the focus (the keyboard). body.has-tab-bar: 56 px of padding at the
  foot, Back to top hidden (the row under the header has Top), the Listen, journey and cookie bars stand above it.
- Tests: scripts/tests/page-toc.js, long-lists.js, phone-bar.js (their page loads wait for domcontentloaded: the home
  page's load event sometimes never came in a test).
- **E1 Today at the Institute** (/today, hand page, noindex like /weekly; scripts/tools/make-today.js writes it from /weekly's
  head after make-now.js and stamps today.js?v=, now.js?v=, NOW_SRC and TODAY_DAYS_V, read from index): today.js shows the
  day file's hero and three more events (the roundest anniversaries first), four people born, the Song of the Day, and the
  daily quiz (epoch-quiz) and eight daily games (epoch-games, each game's day number as games.js: add a row to GAMES
  there when a daily game is added) with "N of 9 done today" and the run of days (epoch-visits); now.js fills three
  headlines and four anniversaries. main has data-no-toc. ?day=mm-dd previews. The phone bar's Today and the home
  hero's Today tile go to it; Maps & Time menu, footer, search. scripts/tests/today-page.js.
- **E3 In their words:** build-pages.ps1 loads data/quotes.json early ($QBY, speaker -> quotations) and EntryQuotes puts
  "In their words" (#in-their-words) on the speaker's entry after Born and died: three quotations, the rest in a folded
  details, each with work, credit, the note on how the words reach us and its source link (.enc-q). The hub
  /encyclopedia/quotations lists the speakers by age ($EAT: before 500, 1500, 1800, after) and links that section; Themes
  menu (Societies and ideas), footer, search. The words are the games' pool: adding quotations (fetch-quotes.ps1) adds
  them here at the next full build.
- **E2 Born Where?** (/games#hunt-born): Globe Hunt's third pool (the seg's "Born where?"), with a tab (#tab-born,
  aria-controls game-hunt) and a lobby card of its own. games.js: MODE_TABS {tab: [its game, is the mode on?, the game's
  own mode to go back to]} now carries both lasted and born (tabNow, markTab, openTab, openHash read it: a further mode
  with its own tab is one more line); Hunt has isBorn, ask ("where was X (dates) born?"), loadBorn (born-data.js when
  first chosen), show/sub (a level asked for before the globe is ready waits in pend) and MODS.hunt. The answer names
  the birthplace and links the entry; best score hunt-born; the 17th game of My Passport. scripts/tools/make-born-game.js
  (run by the builder before make-today.js) writes born-data.js (BORN [name, dates, lat, lng, region, place, slug]: 494
  people of weight 6 or more whose birthplace has a point and is not a country or broad land, LANDS) and stamps
  BORN_SRC. games.js?v=20, passport.js?v=14; scripts/tests/born-where.js.
- **R4 The atlas knows people:** "What was here?" lists the people born within 250 km (atlas.js bornReady, paintBorn,
  #atl-here-born; data/born-near.json [slug, name, dates, lat, lng], 5,567 people of weight 3 or more, the best known
  first, written by make-born-game.js with ATLAS_BORN_SRC stamped into /atlas; deploy.sh DATA). atlas.js?v=10;
  scripts/tests/atlas-born.js.
- **R2 Rulers on the profiles:** scripts/tools/state-rulers.js proposes, for each state and empire profile, the people
  the profile names whose own entry calls them its ruler: the first sentence's predicate (what the person "was", up to
  the first comma or relative clause) holds a ruler's title next to the state's name or core word ("Roman emperor",
  "king of France", "ruler of the Mali Empire", "king of Umma and Uruk"; ADJ maps France/French, Spanish/Spain …),
  the title being the person's own (not after "of the", "under the": "minister of the Mughal emperor Akbar"), or the
  sentence says they founded the state; a queen by marriage is left out; their years must meet the state's (a
  lifespan from the age of fifteen). Tuned by reading the report (--report=file) until a sample of 80 showed one
  doubtful line. 174 profiles with three or more, 948 rulers. scripts/state-rulers-manual.tsv (profile, entry, - or +)
  is the editor's. It writes scripts/state-rulers.tsv and scripts/state-rulers.js (STATE_RULERS, read by
  generator.html: "Rulers and leaders in the encyclopedia" chips after the governance section): run it and
  regen-profiles.ps1 after the entries or profiles change. The lists are what the encyclopedia holds, not complete
  king lists; state pages (not profiles) have none yet.
- **R1 Great lives** (a new kind, PROFILE_KINDS life; /life/<slug>, since /people/ is the people-by-century pages):
  sections early, rise, deeds "What They Did", opponents "Opponents & Critics", last "Last Years", legacy; facts born,
  died, role "Who they were", known; start and end are birth and death. Wired as work was (.htaccess and life/.htaccess,
  deploy.sh, the builder's kind lists, check-site, split-css, shared-nav, passport, the crawl and audit tools,
  update-counts, llms.txt, generator.html's teaser, .tl-k-life); a life places no person (PersonRegion). First wave,
  20 (scripts/kinds/lives1: list.tsv, wp/, out/, refs-all.json): Alexander, Caesar, Leonardo, Elizabeth I, Napoleon,
  Confucius, Genghis Khan, Wu Zetian, Ashoka, Akbar, Gandhi, Cyrus, Saladin, Ibn Khaldun, Cleopatra, Mansa Musa,
  Mandela, Lincoln, Bolívar, Kamehameha I; chosen by Wikipedia editions and mentions on the site with regional floors
  (no living people; founders of religions left to the religions' profiles). Four agents with LIVES-GUIDE.md, one
  saved article each (harm told in the article's measure, critics attributed, late or partisan sources named);
  check-drafts.js life found no number or name outside the articles; the editor read every profile's facts, takeaways
  and critics section in full, not every section against its article. The saved articles keep their reference
  headings but not the lists: scripts/kinds/article-refs.js reads each article's bibliography sections (cite book
  templates) and the references are the books about the person among them. self.tsv names each life's own entry;
  the link audit (caps, period) gave 27 exclusions (Nancy Hanks as the city of Nancy, "the Liberators" and "The
  Liberator" as Bolívar, Roxane the daughter of Cyrus as Alexander's wife, First Consul as the Roman consul, David A.
  Bell as King David …). Emblems are the portraits: scripts/kinds/life-emblems.ps1 crops each life's own entry
  picture square (Wu Zetian from the top). Menu Themes (Societies and ideas): Great Lives.
  Second wave, 20 more (40 in all; scripts/kinds/lives2: list.tsv, wp/, out/, refs-all.json, picks.tsv): Hammurabi,
  Ramesses II, Aristotle, Hannibal, Qin Shi Huang, Charlemagne, Harun al-Rashid, Rumi, Kublai Khan, Pachacuti, Joan of
  Arc, Martin Luther, Suleiman the Magnificent, Tokugawa Ieyasu, Isaac Newton, Catherine the Great, George Washington,
  Toussaint Louverture, Liliʻuokalani, Haile Selassie; the same way, the writers leaving references empty (the guide now
  says so). The editor's pass: every flag of check-drafts.js found in its article, each life's facts, takeaways,
  events and critics section read, month-first dates turned day-first, a judgement of the writer's own cut (Luther's
  summary), references chosen from each article's own bibliography (Rumi's and Suleiman's copied from their Further
  reading and Printed sources lists, which hold no templates the tool reads). Pachacuti's dates are del Busto's (c. 1403)
  and the standard chronology's (1471), and its text says scholars disagree whether he is historical. 16 exclusions
  (David Nicolle and David Hackett Fischer as King David, Moses Maimonides as Moses, the Hunald captured in 769 as
  Hunald I, Lord Chang'an as the city, Mount Penglai as Dengzhou, Joyce's Ulysses as Odysseus, Bayon de Libertat as the
  Khmer temple, Creole French as the Criollo people, Frederick II of Prussia as the emperor, Valerian Zubov, Yahuar
  Pampa, Terence D'Altroy, Rumi's Divan as the council, Lydia as Lydia, Inca Viracocha as the god: "Inca Viracocha" is
  now a name of the ruler's entry).
  Section pictures of all forty (lives1/picks.tsv, lives2/picks.tsv; pick.txt): an entry the section links whose
  picture shows a person, event, work or object of the time, looked at on contact sheets as the profile crops them; no
  present-day city views, maps, flags, logos or modern statues. section-pictures.js write <profile …> writes only the
  profiles named. section-pictures.js takes a picture from the entry's img, not from the image files.
  **R3 pictures (12 Nov 2026):** 152 pictures for well-known entries that had none (scripts/entries/r3: picks.txt,
  cands.json): the entries without a picture whose confirmed article ("same" in entry-wikidata.tsv) has 40 or more
  Wikipedia editions, the top 296 (not Muhammad, Aisha, Uthman or Husayn: no depiction); pictures.js cands and fetch
  (about an hour and a half; cands is resumable), the sheet photographed in slices, chosen by eye: portraits of the
  person's time or photographs, period paintings of events, manuscripts and first prints of songs, views of places;
  no collages, no maps for peoples or ideas, no modern imagined portraits or statues (Avicenna, Hypatia, Anna Komnene,
  Mieszko I, Cleisthenes, Crazy Horse). pictures.js apply gives an entry of added-entries.json its img there, which
  apply-added-entries.ps1 does not carry to an entry already applied: such an entry needs a "pictures" row as well.
  That gap had lost 82 pictures chosen by eye in earlier waves (Vincent Ogé, Sonthonax, Nur Jahan, Kamehameha II,
  Sokollu Mehmed Pasha, the Women's March on Versailles …: img in added-entries.json and the file in place, the entry
  without it): all 82 looked at again on a sheet and given their rows, with 16 of this round's. To check: an entry of
  added-entries.json with img whose encyclopedia entry has none and is not under "nopicture" (0 now).
  Still to do: E4, E5 (judged of little value). The other 280 of the list of 580 were not fetched.
- The rest of the round (plan of 10 Nov 2026): the rest of W3 (Quote Cipher, Finish the Line); W4 a "Now" card (history
  headlines by a scheduled workflow, coming anniversaries, what is new); W5 lyrics sources beyond Genius and
  public-domain editions for the songs without words; W6 rulers, birthplaces and state facts from Wikidata.

## Kids mode and the Kids corner (/kids)
- Kids mode is site-wide: html[data-kids="1"], set before first paint by the head snippet from localStorage
  epoch-kids, switched by the star button in the header (shared-nav.js: window.setKidsMode(on), kidsModeOn(), the
  'epoch:kids' event; shared-nav.js also sets the attribute on pages cached from before). The look is the
  `[data-kids]` block at the end of shared.css (before print): its own tokens for both themes (night sky / warm
  paper), Baloo 2 headings and Nunito text (self-hosted latin woff2 in /fonts, OFL, downloaded only in Kids mode),
  bigger text, pill buttons. Long pages show their short version first: an entry opens with "In short" (its first
  sentence; .kd-short), war and battle entries carry a gentle note (.kd-note), profiles and state pages hide their
  sections behind "Read the whole story" (.kd-story adds html.kd-open; a link or address into the folded text opens it
  first), and a community article's body waits behind a note (written by a reader for grown-ups) and "Read the article". The day pages fold their wars and killings behind "Show the battles and wars of this day too" (.kd-rough)
  and the home page's On This Day leaves them out: kidsGentle(title, desc) in shared-nav.js (grim words anywhere,
  military ones only in the title; about 40% of the events). shared-nav.js inserts all of this on every page; the
  CSS shows it only in Kids mode. Games start easy, timers are hidden, sounds are on.
- /kids is a hand page (always in Kids mode: html data-kids="1" data-kids-always; the star there changes only the
  other pages): an inline-SVG owl (Hoot), picture and fact of the day (chosen by the date), doors to the games and the crossword, "Who was who?" (the eight Kids ladders, build:kids-ladders: see "Social ladders"),
  sixteen themes, a site-wide switch, a note for grown-ups. Its build blocks (kids-doors, kids-themes, kids-facts =
  KIDS_FACTS) come from scripts/kids-corner.tsv: `@key, title, introduction, door picture` lines, then
  `entry slug, a line for young readers` (8–12 per theme, pictures checked by eye), and `!, fact, link` lines
  (facts checked: keep them true and simple). Each theme ends with its Word Hunt (/games#words-<key>, same keys as
  word-hunt.tsv). 24 themes since A14 (5 Nov 2026): the Mongols, ancient Persia, the Silk Road, Byzantium, the Celts, the
  Renaissance, the Ottomans and the Industrial Revolution added, every line from its entry's own text, the cards' pictures
  looked at by eye. A14 also added 208 game pictures (game-pictures.tsv; people only with a plain lifespan, nothing grim:
  no Hitler, Stalin, Holocaust) and the Picture Puzzle set Great Buildings.

## Great Speeches (/speeches/)
speeches-data.js (SPEECHES, 115 speeches, King Wu of Zhou to Reagan) → build-pages.ps1 writes /speeches/<slug> (The
setting, Key passage, What followed + "What it led to" chips, Connected chips) and /speeches/ grouped by era
(ancient, medieval, earlymodern, revolutions, nineteenth, twentieth = to 1945, postwar). Each speech carries its
key passage, a sentence or two, with a source line, and full:"url|source" links the complete text where a free,
reliable copy exists (Wikisource, Avalon Project, Hansard, Fordham Sourcebooks, presidential libraries, the Mandela
Foundation). Each URL was checked to hold the quoted speech itself, not just to load: a page of the same collection
can hold another speech (the Wikisource "To the Army in Italy" is Napoleon's April 1796 proclamation, not the March
one quoted; the March text comes from "Napoleon's Addresses").
Full texts (57 speeches, "The full speech" section; open up to 600 words, else folded with words and reading time;
a lang attribute for the Spanish Bolívar and Turkish Atatürk originals; a credit line): ONLY public-domain or
freely licensed texts, IMPORTED by scripts/fetch-speech-texts.ps1 from scripts/speech-sources.tsv (slug, page,
part: `all`, paragraphs `@a..@b`, sections `#a..#b` or `"start phrase".."end phrase"`, translator, licence) into
data/speech-texts/<slug>.json (build input, not deployed). NEVER type or paraphrase a speech text from memory: fix
a slip of the source in the script's $FIXES and re-run it (-Only <slug>; -Peek <url> -Find <words> shows a page's
paragraph numbers); a paragraph split by a plate or page break of the scanned book is joined again by $JOINS (Mazzini).
The script prints only counts and the first and last words: check the boundaries there.
Excluded on purpose: copyrighted or estate-held texts (Churchill ×2, King, Mandela, de Gaulle, Mao, Nkrumah) and
speeches with no free full text (Gandhi's Quit India, Jinnah, Nasser, Lumumba, Macmillan, Bismarck, Genghis Khan, Tariq, Muhammad,
Charles I, Cromwell, Garibaldi, Joan of Arc, Cixi, Toussaint, John Ball). 15 Nov 2026 (the user: "some speeches don't have the complete form"): the 27 without a text were
looked at again. Printed now: Churchill's We Shall Fight (Hansard's record, under the Open Parliament Licence, through
Wikisource; its copyright flag removed; Iron Curtain stays out), Tariq (Horne 1917, from al-Maqqari) and Jinnah (G. Allana's
1969 print on Frances Pritchett's page; public domain in Pakistan; $LICENCES in fetch-speech-texts.ps1 gives such texts a
licence line of their own, and [[n]] paragraph markers are dropped). Muhammad's farewell sermon has the passages Lane-Poole gives in The Speeches and Table-Talk (1882, Gutenberg 58426), headed
"From the speech" (its credit says passages): no free translation of a whole version was found. A full link only (in copyright or no clean text):
Mao and Lumumba (Marxists Internet Archive), Nkrumah (BBC World Service), Stanton (the National Park Service's copy of
the 1915 reprint: every copy found carries the same slips, "good form forbide either in speak"). Looked at and left:
Charles I (the EEBO-TCP text has the margin notes run into the sentences), Lloyd George (only OCR of Better Times),
Macmillan (no clean copy), Bismarck (the record is indirect speech; only extracts), Cromwell (the text on Wikisource is a
later invention), Gandhi's Quit India (the English is a later translation still protected). -Only takes one slug when
the script is run through powershell -File.
Later the same day (the user: "look for all unfinished speeches in secondary sources, and use them; don't leave any
empty") all 115 got a text (rows from "# 15 Nov 2026" in speech-sources.tsv). Complete: Mandela's statement from the dock
(the UN's copy; South African law gives no copyright in speeches made in legal proceedings, so its copyright flag went),
Lloyd George (Better Times 1910, progress.org's scan), Stanton (the National Park Service's copy, slips and all), Charles I
(England's Black Tribunal 1660 from EarlyPrint's EEBO-TCP text, its margin notes and speakers' labels taken out by $FIXES
and $JOINS), Cixi's decree (Bland and Backhouse 1910, who date it 28 January). Passages only, headed "From the speech"
because the credit says passages, extracts or reported: John Ball (Froissart, Berners), Joan (Murray 1902), al-Hajjaj
(de Goeje, EB 1911), Ito (Foster 1903), Garibaldi (Trevelyan through Wikiquote), Cromwell (the version on Wikisource),
Nasser (the State Department's editorial note in FRUS), Gandhi (the Do or Die passage and the part he spoke in English,
mkgandhi.org), and through Wikipedia's articles Genghis Khan, Bismarck, Toussaint and Macmillan. Speeches still in copyright
carry a few paragraphs only, with the licence line $PASSAGE ("Quoted in part, for comment"): King (Avalon), Churchill's
Iron Curtain and de Gaulle (Wikipedia), Mao and Lumumba (Marxists Internet Archive), Nkrumah (BBC). Never print these whole.
fetch-speech-texts.ps1 gained $SRCNAMES (a source's name and licence line by address), $AUTOJOIN (a scan's paragraphs cut
at page breaks rejoined, footnote figures dropped) and plain-text sources (.txt: a line is a paragraph). The builder reads SPEECHES before
the entry pages, and every entry named as speaker, in links or in led lists those speeches ("Great speeches",
above See also). copyright:true (Churchill, King,
Mandela, de Gaulle, Mao, Nkrumah) adds a note; kind:"paraphrase" (Cixi, Moctezuma, Nasser) renders as "In substance"
without quotation marks. empire, links and led are "href|label" strings; the builder reports unknown encyclopedia
slugs and check-site every unresolved href. The data file breaks lines before keys, so the builder strips newlines
before QuoteKeys (never put a line break inside a string). speeches/ has a builder-written .htaccess, the
--delete folders of scripts/deploy.sh (GENERATED) and the root /speeches → /speeches/ redirect. The Research Hub has a card for it
and for /games. The speaker's portrait (SpPortrait: the speaker entry's picture) heads each speech page and its
index card; "Share this quote" (data-share-text) sits under the key passage, and "Read the full speech ↓" shows only
when the full text is folded (over 600 words).
The 20 added on 29 Oct 2026 fill the thin eras and voices beyond Europe and the US (Xerxes, Claudius on the Gauls,
Theodora, Abu Bakr, Gregory VII, Savonarola, Cranmer, Elizabeth I's Golden Speech, Raleigh, Winthrop, Frederick at
Parchwitz, Pitt, Red Jacket, Mazzini, Kossuth, Garvey, Gandhi's trial statement, Sun Yat-sen, Macmillan, Kennedy in
Berlin): their settings and aftermaths were checked against the entries and Wikipedia, every date against a source
(Parchwitz: Carlyle, from Retzow, "night of December 3d, 1757"), and their links use only entries that exist (no
entry yet for the Investiture Controversy, Young Italy, the UNIA, the Nika riots, Truman, Brandt, Tilak, Lafayette …).
A9 (4 Nov 2026): 35 more, 115 in all, drafted by six agents with scripts/speeches/SPEECHES-GUIDE.md from saved Wikipedia
articles (the setting and what followed) and the speech's own imported text (the key passage, copied exactly). Tools in
scripts/speeches/: check-speeches.js <drafts> <texts dir> <wp dir> (keys, era against year, lengths, praise words, every
link, the excerpt found in the imported text, numbers and names not in the articles or the text), merge-speeches.js
[--write] [--edits=] (appends records and source rows; edits: the editor's [slug, field, old, new], "skip" to leave a
draft out, "full" "" for a speech printed with its key passage only, which then adds no source row), and the agents'
drafts, sources and edits.json in scripts/speeches/a9/. fetch-speech-texts.ps1 -Sources <tsv> -OutDir <dir> imports
drafts into a scratch folder before they join the site. Kept with the key passage only (no clean free text): al-Hajjaj
at Kufa (de Goeje in the 1911 Britannica), Itō's rising sun speech (Lanman 1872, OCR only), Stanton's Solitude of Self
(an unsourced transcription), Lloyd George at Limehouse (a biography's extracts). Left out: the Buddha's first sermon
(no clean Rhys Davids text), the Sermon on the Mount (no date: every speech is placed in a year), Canassatego, Red
Cloud, Parkes at Tenterfield, Gladstone at Midlothian, Naoroji's 1906 address and Lamartine (OCR scans only), Black
Hawk (Stevens 1903 only "reported" it), Debs (an abridged text of unknown source). Ancient speeches say the words are
the historian's (Thucydides, Livy, Sallust, Plutarch); Powhatan, Logan, Seattle and Lenin (John Reed's report) say
through whom they reach us. 14 speakers got entries (wave a9 of added-entries.json; portraits by eye, none for Rumbold,
Canassatego or Logan: the candidates were a house and a modern statue).

## Songs in History (/songs/, /songs/<slug>; Nov 2026)
406 songs handed down through history (234, then 66 songs of states and causes: see "Nov 2026: songs of states"; 38 more
in A10a, 4 Nov 2026, below) (the user's brief: origin, writer, culture, language and place, type, the words
in the original, romanized and in English, what they inspired, a YouTube performance), from the Lament for Ur
(c. 2000 BCE) to Wind of Change (1990), every region, 78 languages. The user's choices: about 120 songs; a song still in
copyright gets its entry WITHOUT its words; one performance per song, hand-picked and checked.
Second wave (1-2 Nov 2026, the user: "find more songs, including a soudarded"): 107 more, chosen as the first
(scripts/songs/LIST2.tsv, candidates2/3-scored.tsv: Wikipedia language editions and article length, quotas for the
thin regions and eras), among them the Breton "Ar soudarded 'zo gwisket e ruz" the user remembered ("dim dim dam";
Max Ar Fur, c. 1880; in copyright, as its publication date is unknown). Same process: fetch-wp.js, agents with
SONGS-GUIDE.md, check-drafts.js (every number and name not in the article flagged) and the editor's decisions
(scratchpad songs2/decisions.json, apply-decisions.js); find-sources.js lists a song's Wikisource pages through
Wikidata and peeks their verse blocks. A year written "~1850" sorts only: the page says "date unknown" (make-data
`undated`). New select flags: nobis ("bis" marks and refrain cues), nodash, nolabels also takes Korean, Arabic and
Spanish labels; repeat signs 𝄆 𝄇 are always dropped; noetc also drops "и д." and "&c."; splitdanda breaks a
Sanskrit verse at its danda; an editor's raised dot (<sup>.</sup>, Appel's Occitan no·m) is kept as "·". The user's
second document (2 Nov 2026, texts and translations "written from knowledge") gave four more songs their words, each
imported from an edition and its translation fitted to the lines: Can vei la lauzeta mover (Appel 1915), Plaisir
d'amour (La Chanson française du XVe au XXe siècle), the Agincourt Carol (Percy's Reliques, 1765) and the Mahishasura
Mardini Stotra (Sanskrit Wikisource). Its other texts found no edition (Fengyang's Wikisource text is Li Jinhui's 1934
version, protected) and its Lament for Ur and Harper's Song renderings follow copyrighted translations closely, so
they were not used; its Breton text contradicts the sources for Ar soudarded and was not used either.
- Source: scripts/songs/<slug>.txt, one song each: header lines (title, local: its own title in its script / its
  romanization, status: "pd | reason" or "copyright | reason" (shown as "The words"), lyricist, composer, culture,
  language: "code | name ; code | name", place, date (as shown), year (sorting, the era band and the card's
  "c. …"), region (REGIONS), types (sacred, lament, celebration, love, lullaby, work, war, anthem, protest, ballad,
  epic, dance), people, places, events (";": chips to the profile of that name, else the one entry of that name, else
  plain; the entry pages list their songs, "Songs in history", and the entry with the song's own title lists it too:
  God Save the King, the Epic of Gilgamesh), kids (yes/no: "no" folds story, meaning and words in
  Kids mode behind a note) and kid), then "== story", "== meaning" (for a song in copyright its THEME only, in our
  words, never a paraphrase of its lines), "== inspired" and "== inspired-by" (lines "title | year | how"; a title
  that is another song's title or local title links it, and that song gets the reverse line; an album named after a
  song never matches), "== sources"; "== lyrics-source" and "== notes" are the editor's (a block header is a line
  "== name" alone: a note line "== meaning: …" once swallowed a meaning). Drafted by agents from saved Wikipedia
  articles (scripts/songs/SONGS-GUIDE.md), every fact checked (the scratchpad's factcheck.md), then cleaned of drafting
  notes ("death year not given in the article" …); era is derived from the year.
- The words: NEVER typed. scripts/songs/sources.tsv (slug, part orig|en|rom, site: a Wikisource language code, w-xx
  for the public-domain words quoted in a Wikipedia article, pg for Project Gutenberg, page, select, credit) →
  scripts/songs/fetch-texts.js (selects: all, #n..#m, "a".."b", L"a".."b"; flags: nonum, noruby, norefs, nolabels,
  dropcap … at its top; text-fixes.json for a source's slips, each matching once: Greensleeves' lost drop cap A;
  cache %LOCALAPPDATA%\epoch-tools\song-cache; --peek=site:Page shows a page's stanzas) → imported/<slug>.json.
  Only public-domain words: traditional or anonymous, authors dead long since, published before 1930 (US). Where no
  free old translation exists, the English and the romanization are the Institute's own, made line by line
  (translations/<slug>.json {en, rom, scheme, notes}: scripts/songs/TRANSLATION-GUIDE.md, every line checked;
  schemes: SBL Hebrew, ALA-LC Arabic, IAST/ISO 15919, modified Hepburn as sung, Revised Romanization,
  pinyin with tones, scientific transliteration), translation-fixes.json the editor's line fixes. merge-texts.js →
  data/song-texts/<slug>.json (build input, not deployed; {parts: {orig, rom, en: {stanzas, credit, url, source,
  own}}, aligned, tentative, scheme, notes}); a part with the original's shape stands beside it line by line, any
  other as a block of its own (Aloha ʻOe regrouped to its verses and chorus; Hanacpachap marked tentative). 167 songs
  carry words; 46 are in copyright (We Shall Overcome: printed only once its free status is beyond doubt); 21
  public-domain songs have no free edition found (make-data.js GAPS: their pages say so), the Great Hymn to the Aten
  only Budge's 1923 translation. Cielito Lindo, 'O sole mio and Hava Nagila are printed as published before 1930
  (public domain in the United States; the user's choice, 1 Nov 2026), though protected in Mexico, in Italy (Mazzucchi's
  share of the music, 2002 ruling) and wherever Nathanson counts as Hava Nagila's author: their status lines say so.
  Guantanamera prints only Martí's Versos sencillos, never the refrain. 13 songs (1 Nov 2026) came from the user's
  document of texts and translations, written from memory: their originals were imported from the pages that hold
  them (rows from "# Nov 2026" in sources.tsv; a "\n" in a text fix splits a line; several rows of one part add up,
  each page credited; translations "heads" title the pieces of the Llibre Vermell), the document's translations
  aligned to those lines, and lines it lacked translated. Its Hanuman Chalisa, Dle Yaman, Delphic hymns, Ninkasi and
  Kumbaya found no edition (Ninkasi's is ETCSL's, under the Oxford project's copyright; Kumbaya's versions on
  Wikipedia are cited to videos) and stay without words.
- Lyrics from Genius (6 Nov 2026, the user: "they have an embed option"): for a song whose words the site does not print
  (in copyright, or public domain with no free edition; never a WITHHELD one), Genius's official embed, which Genius serves
  under its own licence: the site copies no words. scripts/songs/genius-find.js searches the official API (token in
  GENIUS_TOKEN or %LOCALAPPDATA%epoch-toolsgenius-token.txt, never in the repository; the public search and the embed
  script sit behind a bot wall that headless browsers do not pass), accepting a match only where the title and a writer or
  performer agree; the editor chooses the rest (the song itself in its own words: no namesakes, instrumentals or
  adaptations); scripts/songs/genius-confirm.js checks each choice has complete lyrics and writes scripts/songs/genius.tsv
  (slug, id, page, title). make-data.js gives the song genius {id, url, title}; its page shows "Show the lyrics from
  Genius" (.sg-genius), and songs.js builds the embed only on that press, in a same-origin srcdoc frame (the embed writes
  into its page as it loads) that grows to the lyrics. 91 songs (6 Nov 2026); the ancient texts have no Genius page.
  The frame wears the site's look (gTheme: the page's tokens and fonts, every embed element's own colours and
  backgrounds overridden, gold links and titles), repainted when the theme or Kids mode changes; the "Loading" line is
  hidden once the embed has drawn beside it. Such a song's note under "The words" says Genius shows them below
  (.sg-nowords-g), and the /songs/ intro counts the words printed, shown by Genius and still missing (by reason).
  Genius's own English translations (6 Nov 2026, the user: "for the genius.com ones, make the translations"): the
  Institute does not translate words still in copyright, nor words it has no free edition of, so for the songs of
  genius.tsv not sung in English scripts/songs/genius-translations.js reads the API's translation_songs (language en)
  into scripts/songs/genius-en.tsv (22: 18 linked on Genius, 4 found by searching "Genius English Translations" and
  chosen by eye; La Llorona's are of other singers' versions, left out); make-data.js gives the song geniusEn, and the
  page a second button, "Show the English translation from Genius" (.sg-genius-btn-en), whose frame joins the
  lyrics' in .sg-genius-frames.
  The Institute's own translations of the public-domain songs printed without English (6 Nov 2026): 18 by four
  agents with TRANSLATION-GUIDE.md, every line read against the original by the editor; the Bhaja Govindam's ten
  slips of the Wikisource text and the Odia anthem's stray bar went into text-fixes.json; Tevaram and the Charyapada
  are marked tentative (merge-texts.js TENTATIVE). The Huron Carol's Wendat has none (its page says so: no line can be
  rendered with confidence). Amhrán na bhFiann prints Kearney's English, so its translations file sets lang en.
- Performances: scripts/songs/videos.tsv (slug, id, channel, note; 216 songs; 18 without one, among them Kumbaya,
  Ninkasi and anthems with no fitting channel): the
  performers' own channels, "- Topic" releases, choirs, ensembles, institutions and old records, never compilations
  or re-uploads of albums, chosen by looking at each (scripts/songs/yt-search.js lists a search's results).
  node scripts/songs/check-videos.js checks each through YouTube's oEmbed (exists, embeddable) into
  videos-checked.json: RE-RUN IT before a release; make-data.js STOPS on a video that failed or was not checked.
  A title alone does not show what a video is: node scripts/songs/audit-videos.js reads each watch page (category,
  length, description) into videos-audit.tsv and flags what may not be a performance. 2 Nov 2026 (the user: "some
  links are news links and explanations") eleven picks were talks, news clips, a singing lesson or promotions
  (CNEWS's Marseillaise, DD News, TV UNAM on a book launch, "The Story Behind the Happy Birthday Song", France
  Musique's Culture prime, "Recitation Methods Explained", "how to sing" Sōran Bushi, All Blacks promotions):
  replaced by performances, Cantares mexicanos left without one. Only a performance of the song, never a video about it.
  And a song with words is heard SUNG (the user, 2 Nov 2026: Yankee Doodle had fifes and drums): twelve instrumental
  picks (military band, koto, lyre, orchestra, guitar) became sung ones; audit-videos.js flags INSTR? (instruments
  named, no voice); it also records the view count, and eight little-known picks became established performers
  (Harpa Dei, the Dumka choir, the National Gugak Center, Atrium Musicae, Peter Pringle's Psalm 23 …). El Cóndor Pasa keeps Los Incas: its 1913 melody is instrumental, its words later and protected.
  The page shows a play button; songs.js loads youtube-nocookie.com's player only when it is pressed, plus a link out.
- The Epic of Gilgamesh (2 Nov 2026, the user: "include the epic of gilgamesh, the video is on youtube"): type epic, Peter
  Pringle's performance in Sumerian. It opens "ud re-a ud su₃-ra₂ re-a", the first line of the Sumerian poem Gilgamesh,
  Enkidu and the Netherworld (the user heard it; the Akkadian Pennsylvania Tablet first printed here was replaced), so the
  words are that poem's prologue, lines 1-26, from the Electronic Text Corpus of Sumerian Literature (ETCSL, Oxford), with
  ETCSL's translation: licensed CC BY-NC-SA 3.0, which the user accepted for this non-commercial site (the credit line says
  "licensed …, for non-commercial use with credit"). Imported by scripts/songs/fetch-etcsl.js (not typed: ETCSL's ASCII c,
  j, h become š, ĝ, ḫ, index digits subscripts, determinatives in braces as in Oracc). The Hymn to Ninkasi (ETCSL 4.23.1,
  all 48 lines) and the Kesh Temple Hymn (4.80.2, lines 1-20) were imported the same way on 7 Nov 2026; fetch-etcsl.js
  now takes several translation paragraphs (one English stanza each), allows a line break inside <sub>, ends the last
  line at </p>, drops the editors' "(2 mss. have instead: …)" notes, brackets "(1 line damaged)", does not split the
  English after "......" and spells the translation's ASCII "Kec" as Keš. The Lament for Ur (ETCSL 2.2.2) is no song
  of the site yet.
- Build: build-pages.ps1 runs scripts/songs/make-data.js before the entry pages (it STOPS on a missing key, an unknown
  type or region, public-domain words missing without a stated gap, copyright words present, a bad video row) and
  reads scripts/songs/songs.json; "Songs in History" writes the pages (prose gold-linked with the year ±200; facts box;
  the words with Original / Romanized / English switches, epoch-song-cols; over 40 lines the rest folds; credits and
  "Notes on the translation"; Listen; What it inspired / What it drew on; chips; Sources; Cite; MusicComposition
  JSON-LD) and /songs/ (filters by words, type, era, region, with the words, with a performance, kept in the address;
  "Songs that led to songs"; how the songs are told). Titles "X: Story, Meaning and Lyrics" (or "Story and Meaning")
  with " — Songs in History" (FitTitle drops it past 70). Listen reads the title, kid line, story, meaning and the
  English lines ([data-say]: class names in shared-nav.js would pull song rules into every hand page's css).
- A10a (4 Nov 2026): 38 songs of scripts/songs/LIST4.tsv (the scored candidates not yet taken, the thin regions first:
  the Ballad of Mulan, the Epic of Sundiata, the Song of Deborah, the Enūma Eliš, Kassia, the Akathist, Ma'oz Tzur,
  anthems of Turkey, Brazil, Odisha and the Nordic countries, the Ghost Dance songs, spirituals, hymns and ballads), drafted
  by six agents with SONGS-GUIDE.md and scripts/songs/WORDS-VIDEOS-GUIDE.md (the agents also propose the words rows and
  one performance each, checked by oEmbed and audit-videos.js). scripts/songs/merge-wave.js <drafts> <decisions.json>
  <rows.tsv> <videos.tsv> [--write] copies the drafts, appends the rows and performances, merges text fixes and adds the
  gaps to make-data.js (GAPS, WITHHELD); the editor's decisions are scripts/songs/a10/decisions.json (Ja nus hons pris
  dropped: its article is the king's; seven songs without words; the Ghost Dance songs withheld as sacred songs of a
  ceremony held in private, and given no performance; printed since 6 Nov 2026, see below). 31 have their words. make-entries.js HASENTRY skips a song whose
  entry exists under another spelling (Enūma Eliš: enuma-elish). Six of the list were already on the site (the scored
  lists hold titles, not slugs), and a seventh, İstiklal Marşı, was found after the release under another slug
  (istiklal-marsi, "Independence March"): removed, its link row pointed at the older entry. merge-wave.js now refuses a
  draft whose title or local title (folded) is a song the site has. make-entries.js keeps in added-entries.json only
  the song entries not yet applied: run it after make-data.js, which refreshes songs.json.
- A10b (4 Nov 2026): 67 more, 406 in all, from scripts/songs/LIST5.tsv: the 47 scored candidates left (score.js) and
  titles added for the thin regions, the songs the site has removed first (by title, local title, slug and the article
  named in the sources; most of the thin regions' best-known songs were already in). Eight agents, one brief (scripts/songs/
  a10b/drafts-notes holds their notes); the editor's decisions in scripts/songs/a10b/decisions.json: Lamma Bada
  Yatathanna dropped (its article says nothing of the words), Ethiopia, Be Happy and Alouette never drafted (a
  three-sentence article, a disambiguation page), twelve without words (no clean free edition: Japji Sahib's 1909
  English carries Macauliffe's footnote numbers; Taba Naba's author is claimed; the Railroad's later verses are undated),
  Old Folks at Home and Oh! Susanna printed as the historical record (the user, 6 Nov 2026: "that is what they actually
  said, and people should know"): Foster's minstrel-dialect words with their slurs, a note above them (make-data.js
  CAUTION, .sg-caution), kids: no; Oh! Susanna from the 1848 edition's verses 2-4 (its first verse is printed only under
  the music). Take Me Out to the
  Ball Game and Pelo Telefone printed as public domain in the United States, the Song of Songs cut to two chapters.
  45 have their words; no Institute translations yet for the originals without a free English (Aogeba Tōtoshi,
  Funiculì, Torna a Surriento, Ríu Ríu Chíu, Sari Gelin, La Paloma, the Bhaja Govindam, the Tevaram …). Tools changed:
  merge-wave.js ignores a local title "not known" in its duplicate check (it had matched the Seikilos epitaph);
  fetch-texts.js lets a fix of a part gathered from several rows match once in one of them (a verse number in one
  chapter of the Song of Songs). 56 titles link their entries (entry-links.tsv; pattern-count: only Tevaram and the
  Kesh Temple Hymn match, rightly).
- Speeches and songs (6 Nov 2026): a song that names a speech's speaker among its people or events links the speech
  ("Great speeches" on the song page) and the speech the song ("In song"): $SPSONGS and $SGSPEECH in the builder, names
  compared whole (62 songs: Luther's hymns, Gandhi's bhajans, Mandela's songs of the struggle, Mao's anthems …). Each country
  history lists "Songs from here" ($SONGCTY: the same reading of a song's place as data/songs-by-country.json for the atlas).
  It also lists "Social ladders" ($SOCCTY, 6 Nov 2026): scripts/society-countries.tsv (ladder slug TAB the present-day
  countries of its heartland, | between, as country-page slugs; the builder STOPS on a ladder or country without a page).
- Wiring: menu Themes → Societies and ideas, footer, Research Hub (Read: nine cards, three columns), search
  (SEARCH_PAGES kind song, "X lyrics", "X meaning"), shelf and My Passport kind, sitemap, llms.txt, poster
  page-songs.jpg (make-posters.js page "songs"), deploy.sh GENERATED, split-css GENERATED, check-site FOLDERS, the
  root /songs → /songs/ redirect. Kids mode: the kid line, the "no" songs folded and left off the index.

## Kids stories of the cultures (Kids mode on /culture/<slug>, 6 Nov 2026)
In Kids mode each of the 65 culture profiles opens with a short picture story (.kid-tale, after the facts box; hidden
outside Kids mode, so grown-ups' pages are unchanged): a title and 4-6 numbered pages of one picture and one or two
sentences, 8-12 sentences of at most 22 words, read by "Read it to me" (shared-nav.js Listen: the profile selector lists
.kid-tale-title and .kid-tale-pages p; hidden elements are never read). Tools in scripts/kinds/: kids-packs.js <dir>
writes each culture's source pack (facts, takeaways, key events, sections, the section and home pictures and the pictured
entries the profile names); KIDS-STORIES-GUIDE.md is the writers' brief (every fact from the pack; living peoples in the
present tense; hard history plain and gentle; "src" names the pack's words behind each sentence); the stories are
scripts/kinds/kids-stories/<slug>.json, each read against its pack by the editor; kids-stories-merge.js [--check] checks
them, resolves the pictures and writes scripts/kids-stories.js (KIDS_STORIES, read by generator.html kidTaleHtml) and the
build:kids-tales block of /kids ("Stories of the peoples": every story, oldest first). Every page's picture was looked at on
contact sheets: kids-stories/no-pictures.txt lists those not shown (maps, satellite views, flags, modern cities, and other
peoples' objects a child would take for the culture's own: modern trade beads, a Mesopotamian bronze, Turkish Neolithic
houses, the British Museum's building); such a page shows its words alone (.kid-tale-np; 74 of 359 pages, 698 sentences in all: 14 pages got
pictures on 6 Nov 2026 from fifteen new entries of the peoples' own things, wave a7k of added-entries.json: the kayak, umiak, Inuit
art, Clovis point, sumatralith, nuraghe, Nuragic bronzes, Su Nuraxi, Heuneburg, the Korean dolmens, the Ain Sakhri figurine,
dogū, the Dong Son drum, Makassan contact and the Amesbury Archer, whose grave is not shown to children). Regenerate the
profiles after a story changes.
Religions and movements (8 Nov 2026, D3): 61 more stories, the 30 religions and 31 of the 35 movements (not Zionism, the
Young Turks, the Taiping Rebellion or the Arab Spring: a contested present, a genocide, one of the deadliest wars and civil
wars still going on, which ten sentences for children cannot tell fairly). kids-packs.js --kind=religion|movement writes
their packs (the profile's own folder, "a LIVING faith, practised today"); the guide's last section is their brief (beliefs
told as what believers hold, "In the stories of the Greeks …", no ranking of faiths, a movement's opponents and failures
as the pack tells them). Six writers; scripts/kinds/kids-src-check.js <stories> <packs> [--faults] checks every sentence's
quoted source is in its pack and its numbers in that source, and prints each sentence beside its source; the editor read
them all with their pictures on contact sheets: 38 pictures were left out (modern city views of Rome, Budapest, Cairo,
Carthage and Kyiv, maps, flags, logos, coats of arms, another faith's manuscript or papyrus, "New Delhi" for the Lotus
Temple), so those pages show their words alone ("pic": "-", several allowed in one story), and the Yazidi page says IS
"carried off" thousands of women and girls. kids-stories-merge.js takes the three kinds; /kids's "Stories of the peoples"
still lists the cultures only.

## Write in ancient scripts (/write, the language profiles' #write)
scribe.js: a keyboard for the 12 languages with scripts of their own (Latin, Nahuatl, Swahili and Quechua, written in
the Latin alphabet, have none): Sumerian and Akkadian cuneiform, Egyptian hieroglyphs, Greek and Linear B, Imperial
Aramaic and Syriac, square and Paleo-Hebrew, Devanagari and Brahmi, Classical Chinese, Arabic, the Persian alphabet and
Old Persian cuneiform, Orkhon runes, and long-branch and short-twig runes (18 scripts). Every key shows the sign, its
value and its sound; a Latin field converts as you type (the romanised text is the source: Scribe.convert is pure and
tested in Node, scratchpad scribe/t-engine.js + cases.json); samples are real texts (Behistun DB 1.1, Kül Tigin S1, the
Jelling and Glavendrup stones, the Siloam inscription, Analects 1.1 …); "Make a picture" draws the writing on its
material (clay, papyrus, marble, parchment, rock, sandstone, palm leaf, stele, runestone, scroll: painted in code) as a
1080px PNG to download (not in in-app browsers: press and hold), copy (ClipboardItem) or share (sharePoster).
- The picture (Oct 2026, after "it malfunctions on phones"): one canvas reused (iOS caps all canvases' memory), a plain
  message when a picture cannot be made, made once per writing (picKey: script, words, sample, top to bottom) so that
  every share runs inside the tap (phones open the share sheet only then): Share sends the words and the link, with the
  picture when it is made; phones that share files get "Save or share the picture" (iOS: Save Image) instead of
  Download and Copy. Lines break at spaces and after a script's own word divider (runic ᛫, Old Turkic ⁚), at the largest
  size where no word is cut (a cartouche stays one ring) before words are broken between signs; Chinese breaks between
  characters. The tool's grid column is minmax(0, 1fr): a long sample once made Old Norse and Old Turkic wider than a
  phone. Tested in Edge and in WebKit (Playwright at iPhone size, scratchpad pw/scribe-webkit.js) for every sample.
- Data: scripts/scribe/<lang>.tsv (glyphs named by their Unicode names, "U+0301" for invisible marks; format at the top
  of scripts/make-scribe.ps1) → `make-scribe.ps1` checks every name against UnicodeData.txt (downloaded once to
  %LOCALAPPDATA%\epoch-tools\ucd) and writes data/scribe/<slug>.json (each page loads only its own) and LANGS_V into
  scribe.js; `-Hanzi` also writes data/scribe/hanzi.json (4,407 traditional characters with a Tang reading or in the
  Hong Kong school list, Mandarin reading and first English sense from Unihan, by frequency) and HANZI_V.
  _cuneiform-values.tsv: Borger's (MesZL 2004) 3,299 sign values, read by the Sumerian and Akkadian files. Generators
  of the long files are in the scratchpad (make-sanskrit.ps1, make-cuneiform.ps1: save PowerShell scripts with
  non-ASCII text WITH a BOM, or 5.1 reads them as ANSI).
- Engines (scribe.js): letters (abjads: short vowels unwritten, i/u as yod/waw, initial vowel on alef, final -a as he or
  aleph, finals, doubled letters once, "Vowel marks" adds niqqud/harakat; Greek: breathings, accents typed on Latin
  vowels, final sigma, "As on stone" capitals; runes: many-to-one, doubles once; Old Turkic: Tekin's spelling rules,
  back/front consonants by the word's vowels, keys type an exact sign in brackets [ök]); abugida (IAST and
  Harvard-Kyoto to Devanagari/Brahmi, virāma joins); syllabic (cuneiform: hyphenated values, words in CAPITALS (Akkadian)
  or lower case (Sumerian), {determinatives}, unhyphenated words cut into syllables and spelt CVC or CV+VC: šarrum →
  šar-ru-um; Old Persian: Kent's rules; Linear B: the scribes' spelling); hieroglyphs (one-sound signs by the Ptolemaic
  convention for names, [word signs] and [determinatives], ( ) a cartouche); han (pinyin search, themed keys checked
  against Unihan, "Top to bottom"). The line under the text spells out what is written (šlom, a-da-ma, þur).
- Fonts: fonts/noto-sans-*.woff2 (cuneiform 467 KB and hieroglyphs 399 KB, the rest 6–43 KB; OFL-Noto.txt), loaded with
  FontFace only when a tool opens; Hebrew, Arabic, Persian, Greek, Devanagari and Chinese use the device's fonts.
- Wiring: generator.html (SCRIBE_LANGS, hasScribe, scribeHtml: section #write after the Timeline, a contents entry, a
  loader that fetches /scribe.js when the section nears the screen or at once for #write); /write (hand page: 12
  cards with the emblems, #slug deep links, epoch-write-lang); scribe.js has no ?v= on the profiles (10-minute cache in
  .htaccess); localStorage epoch-scribe keeps each language's text, script and switches; Explore menu, footer, Research
  Hub (Explore group), Kids corner door "Write Like a Scribe", llms.txt, poster images/og/page-write.jpg.

## Faith maps (/faiths, the religion profiles' #faith-map)
faith-map.js: the spread of each of the 18 religions century by century: soft radial glows where it was a main faith of
the region or of its rulers (level 2, bright) or held communities (level 1, faint), arrows for how it spread (drawn out
in their century, faint for two more), a star where it began, dots for holy places and centres, rings for last places
(Philae 537, Nojpetén 1697, Cao'an 1339, Khotan 1006 …). A century slider with Play (a century every 1.8 s), the
century's caption, "This century in words" (the areas, new marks and routes as text) and the sources. Centuries follow
the site's labels (centOf: 1200 is the 13th century, 400 BCE the 5th BCE); a glow's strength is the share of the
century it fills; a faith that ended closes on its last note. Colours: --fm-a (the faith) and --fm-b (the one compared),
both themes and Kids mode; screen blending in the dark theme, multiply in the light one. Two views (Globe | Flat map,
localStorage epoch-faith-view; /faiths also ?view=flat):
- The globe (default): d3-geo orthographic (/d3-geo.js) on a canvas over maps/globe-land.js (both loaded on first use; GLOBE_V in
  faith-map.js is stamped by the builder), like the atlas and Globe Hunt and with their fixes (a zoom during a glide only
  retargets its zoom, a pinch ending as one finger starts a fresh drag, a non-finite turn falls back to the last good
  view, size() skips a hidden canvas). Glows are radial gradients squeezed towards the rim (by the cosine of their arc
  from the face's middle); routes are great circles drawn out over 1.4 s; fades ease toward each century's opacity.
  It FOLLOWS the spread: each century it glides (1.1 s) to the weighted middle of the living glows (main 3, communities
  1, by size) and the century's new marks and routes (a faith's last century: its marks), zoomed to fit but never past
  1.6 so it still looks round. Any drag, zoom or key hands it to the reader and shows "Follow the spread". Drag turns
  it (a flick coasts), two fingers zoom and turn, touch-action pan-y keeps vertical swipes for the page, the wheel
  zooms about the pointer only once the globe has focus (a click; the mouse leaving it gives the wheel back to the
  page) or with Ctrl/⌘ (otherwise a hint and the page scrolls), double click zooms in, arrows/+/−, the + − buttons. Hover or tap a mark (14 px), a route (7 px) or the
  smallest glow under the pointer for a tip (.atl-tip; a tap pins it beside the thing as the globe turns). Falls back
  to the flat map without d3 or canvas. M._globe() (the mount's return value) exposes the state for tests (scratchpad
  t/fm-int.html + fm-int.js: 22 checks).
- The flat map: an SVG over /maps/world.svg that glides to the century's new and living places; marks and arrowheads
  are scaled to stay the same size on screen, the names of a century's new marks are placed clear of each other; a
  click on a glow, mark or route writes its note under the map (.fm-pick).
- Data: scripts/faiths.tsv (format at its top: `@slug`, then area / route / mark / note / src lines; notes are captions
  that hold from their century until the next note). Written by hand from the standard histories named in each block's
  src lines and checked against the religion's profile (its key events and facts); keep the wording neutral and every
  date and place checked. build-pages.ps1 ("Faith maps") validates it (a religion profile, years inside its span with a
  century's grace, level 1 or 2, places on the map) and STOPS on a problem, projects the places with [EpochGeo.G]::P and
  writes data/faiths/<slug>.json ({slug, name, span, areas [x, y, r, from, to, level, name, note, lng, lat], routes
  [year, x1, y1, x2, y2, label, lng1, lat1, lng2, lat2], marks [kind, year, x, y, name, text, lng, lat], notes, src}, in
  tenths of the plane plus degrees for the globe; radius km / 4.0075) and FAITHS_V and GLOBE_V into faith-map.js. To
  test the section alone: scratchpad faiths/run.ps1 (seconds instead of a full build).
- Wiring: generator.html (hasFaithMap, faithMapHtml: section #faith-map, "Spread through the centuries", after the
  Timeline, a contents entry, a loader like the scribe's; the id is not "spread": that is the religions' text section);
  /faiths (hand page: the 18 cards oldest first, "Compare with" lays a second faith over the first, the address keeps
  ?faith=&vs=&c=&view=flat, epoch-faith); Explore menu, footer, Research Hub ("Through time" group), llms.txt, poster
  images/og/page-faiths.jpg, sitemap. faith-map.js has no ?v= on the profiles (10-minute cache in .htaccess).

## Research Series (/research-series, /essays/<slug>)
Eight essays, sources in scripts/essays/NN-slug.html: a comment of `key: value` lines (title, subtitle, card = the
text of its card, desc ≤ 160, published yyyy-mm-dd, picture `entry slug|caption` (the games' 800 px copy when
images/games/<slug>.jpg exists, else the entry's thumbnail; the entry's credit is shown) or cover `path|alt`,
profiles = slugs for "Profiles in this essay"), then the essay's HTML: `<h2 id="sN-…">` sections, the last one
`…-reading` (Further Reading, `ul.essay-refs`: real works only), p, i, gold links written by hand (class enc-link on
/encyclopedia/ and /state/ links for the preview cards; plain on /empire/), `div.essay-table-wrap > table.essay-table`.
build-pages.ps1 writes /essays/<slug> (kicker with date and reading time, Share, figure, contents list, body, Further
Reading, profile cards, Cite this essay, previous/next; Article JSON-LD with datePublished, wordCount and the works as
citation), the cards of /research-series (`build:essays`, with a script forwarding the old #series-0N addresses) and
feed.xml (guid = the old research-series#series-NN, so readers see no essay twice). A title ending in "?" or "!" joins
its subtitle with a space in the page title and share text ("Who Should Rule? One, Few or Many…"). It stops on a link to an unknown
entry, profile or state. 01 and 02 (May 2026) were moved out of the page's script in Oct 2026 with their text
unchanged; 03–05 were written then, their "What the Data Shows" figures computed from the power curves (shared-data.js
EMPIRES), the register (data/polities.json) and epoch-stats.js. 07 Before the State (the 45 culture profiles: life before and without states, the five living cultures) and 08 How Songs Travel (the 300 songs: the oldest kept songs, hymn to anthem, the tune families, songs put to work by states, their impact) were written on 2 Nov 2026 from the profiles and the song pages alone, every paragraph mapped to its page (scratchpad essays/07-sources.md, 08-sources.md) and read against it; their figures come from scripts/tools/essay-numbers.js 07|08 (culture spans against the register, songs by type, era and region, the tune families) and are quoted, never typed. The Listen button reads article.essay-view (h1,
.essay-sub, .essay-body h2/p/li): keep Further Reading and the contents list outside .essay-body.
Essays are capped at about 4,500 words (approved 3 Nov 2026): on 4 Nov 07 and 08 were cut from about 6,100 and 6,200 by
deletion only (whole paragraphs, sentences and clauses; seven connecting words added, listed in the commit; the figures,
headers and Further Reading untouched), checked by a longest-common-subsequence comparison with the originals.
Since 4 Nov 2026 (C3) the builder also writes scripts/essay-links.js (ESSAY_LINKS {profile name: [[/essays/slug, title]]}:
the profiles an essay lists in its header or links in its text), and generator.html adds "In the Research Series" with
those essays after a profile's legacy section, beside its inventions and songs: regenerate the profiles after an essay
is added or its profiles change.the profiles an essay lists in its header or links in its text), and generator.html adds "In the Research Series" withthose essays after a profile's legacy section, beside its inventions and songs: regenerate the profiles after an essayis added or its profiles change.

A14 (5 Nov 2026): essays 09 Faiths on the Move, 10 Who Invented It First?, 11 From Ruler to Enslaved and 12 The Written Word,
drafted by four agents with scripts/essays/ESSAYS-GUIDE.md from the site's own pages and data, their figures from
scripts/tools/essay-numbers.js 09-12 (essay-numbers-2.js; a faith-map area with no end year counts as alive), each paragraph
mapped in scripts/essays/notes/NN-sources.md, every number in each essay checked against those sources. Essays 07 and 08
now say their figures date from November 2026 (the site has since grown).

## Community articles (/articles/<slug>) and opinions
data/community/articles.json (build input, not deployed; `[]` since the Sati Pratha article was withdrawn on 29 Oct
2026) holds the community articles the Institute accepts, added by hand: {title (the key), author, ts (milliseconds),
content: [paragraphs]} (until Oct 2026 a snapshot of a Google Apps Script's approved articles, written by the deleted
scripts/fetch-community.ps1). build-pages.ps1 writes /articles/<slug>
(kicker with date and reading time, title, subtitle, byline, Share, the readers' note .cm-note: the author's own views,
not checked by the Institute, with Suggest a correction and Write for the Institute; body; Article JSON-LD with a Person
author) and the `build:articles` block of /community (BUILT_ARTICLES {snapshot title: {h page, t title, a author,
d date, e excerpt}}). Only the layout is made, never the words: leading short lines in capitals are the title (the
next line its second half, a third the subtitle), "PART n —" lines h2, other short unpunctuated lines h3 (leading emoji
dropped), "Source: …" lines source notes (.cm-src, which Listen skips), "— End of Document —" dropped.
scripts/community-overrides.tsv: title key, slug, title, subtitle, author (an empty field keeps what the text
gives; no author = "A community contributor"). /community draws its article cards (BUILT_ARTICLES, each opening its
page; the "Be the first to publish here" invite when there are none) and the readers' opinions (the page's own
OPINIONS list {name, text, ts}: one sent with the form is added there once read) in an inline script placed before
shared-data.js and shared-nav.js, so they are drawn before the first paint and nothing moves (no "Loading…" lines).

## Teachers' Corner (/teachers/)
build-pages.ps1 writes the guide (/teachers/: the worksheets, ideas for the classroom, ages, citing and picture
licences) and the worksheets: /teachers/path-<slug> and /teachers/century-<slug>, only where the data gives a task (two for a century; Oct 2026: 35 paths, 33 centuries - three paths are about undated people or terms, the early BCE centuries are thin).
Every task comes from the data, never from made-up claims: stops or events put in order by their first year
(WsSpread: no two within 10 years on a path, 3 in a century; century events dated "c." are left out), people matched to
their lifespans ([EpochBuild.W]::Range: a plain two-part lifespan), the numbered states of a century map (profiles
first, then the best-connected states alive at mid-century with a known seat, spread out) named from a word bank,
glossary terms the texts use (the rarest across all sheets, everyday words in $WSSTOP left out), and questions built
on each path stop's own "why" (first, middle and last stop, then the tagline). Orders are shuffled with a seed (the
same on every build, never the answer's order). The answer key is a folded details#answers; enc-page.js's
.ws-print buttons open or close it and print; @media print in shared.css sets A4, hides the tools and puts the key
on a page of its own. Menu: More → Teachers' Corner; footer Institute column; Research Hub card (hub-5 row).

## Test yourself (profiles, century and path pages)
Up to five questions at the foot of a page, built ONLY from what that page shows (never a made-up claim), shown when
there are at least three: the questions ride in the page as `script.ty-data` JSON ([{p prompt, q, o options, a answer,
w why, l link}]) and test-yourself.js (TestYourself.mount, loaded when the section nears the screen or at once for
#test-yourself) asks them one at a time with the answer explained; "Try again" reshuffles the options. Scores go to
localStorage epoch-tests {path: {b best, t questions, n tries, d last day}}; My Passport counts a test passed at 80%.
- Profiles (generator.html tyQuestions, seeded by the name so a regen is byte-stable): "In which year?" (a key event
  with a firm year, the other options the years of its other key events), "Which came first?" (two key events at least
  20 years apart), and for polities the capital, founder and successor from empire-facts.js against the same fact of
  profiles of the same kind and region, overlapping in time first (tyNames keeps only proper names: no "Royal seats",
  "Senior", tails like "under Kamehameha I" or "in the west"). 445 of 490 profiles (Oct 2026: 18 of the 30 cultures and movements, whose key events are often dated "c."); scratchpad
  r4/ty-harness.js prints them and r4/ty-scan.js every fact option, for reading.
- Century pages (build-pages.ps1 TyFirst/TyLived/TyPower/TyYear, from the events, people and great powers on the page;
  only plainly dated events, never "captured Jerusalem 1099"): which came first, who lived these dates, which was a
  great power of the century (three of the ten strongest profiles of other ages, by the century's seed, no two sharing
  a core word), in which year. 28 of 51: the centuries before the 7th century BCE have too little.
- Path pages (TyWhy, TyFirst, TyLived): which stop is on the path for this reason (a reason that names neither its stop
  nor another option: ClueOwnFault), who was born / which began / which came first, who lived these dates. 32 of 38.
Orders come from a seeded shuffle (TyShuffle, which may keep the given order: WsShuffle never does, and two options
would always swap). Hidden in print; outside the Kids-mode fold.
Print as a worksheet (8 Nov 2026, D4, instead of 445 thin /teachers/profile-* pages): a button under the questions
(.ty-print, hidden in Kids mode) builds div.ty-sheet at the end of body (the page's h1, Name and Date lines, the
questions with options lettered A-D in the data's order, already shuffled at build: answers spread A 866, B 873, C 505,
D 521; the key with each reason on a page of its own, the page's address) and prints it alone: html.ty-printing hides
every other child of body in print (afterprint takes the class off). TestYourself.sheet(questions) for tests (scratchpad
d1/sheet.js prints a profile and a century to PDF). The Teachers' Corner guide names it ("Test yourself, printed").

## Flashcards (/flashcards)
Hand page + flashcards.js. build-pages.ps1 ("Flashcards") writes the decks as data/cards/<deck>.json ({id, t, ask, pf
(0 the picture on the back, 1 only the picture in front: "who is this?", 2 picture and name in front), cards [[id,
front, back, picture, link, hint]]}) and lists them in the page's build:fc-decks block with each file's ?v=: the
glossary (the terms the profiles mention most first, everyday words in $WSSTOP left out), the 40 best-known people
of each century with a picture that shows them (PicFace -Strict, as Who Said It?; centuries with fewer than twelve
share a deck), the capitals (empire-facts.js) and the
dated key events (empire-glance.js, firm years) of the profiles by region, and every reading path (stop → its reason).
Leitner boxes in localStorage epoch-cards {deck: {c: {card: [box 1-5, due UTC day]}, d}}: a round deals up to 20 cards,
the due ones first, then up to 12 new; Knew it moves a card up a box (back in 1, 2, 4, 8, 16 days), Again puts it in
box 1 and once more at the end of the round (known then, it stays in box 1, back tomorrow); box 4 or higher counts as
learned. Space/Enter turns, 1/Left again, 2/Right knew it; a turned card swipes (the stage moves, so the card keeps its
turn). Kids mode deals only cards with a picture that kidsGentle lets through, and hides decks with fewer than five.
/flashcards#<deck> opens a deck. Menu (Explore), footer, Research Hub (Play), search (SEARCH_PAGES), sitemap, poster
page-flashcards.jpg; deploy.sh carries the page (PAGES) and data/cards (DATA).

## Rise and Fall Race (/race)
Hand page + race.js (needs shared-data.js and epoch-stats.js; ?v= on the page). Up to four polities (EMPIRES with
points) race year by year: a state's standing is its power curve there (0-10, scaled to its own peak) times its weight,
the mean of its militaryPower, territorialReach, economicStrength and historicalInfluence in EMPIRE_STATS_BY_NAME, over
ten (the weight the century pages' great powers use), so a small kingdom at its peak does not tie a great empire. Bars
sorted by standing glide to their places ("not yet" / "gone" outside a curve); below, every curve on one scale with the
year's line and dots, a crosshair readout on hover, tap or drag to choose a year; play (Slow/Normal/Fast = 20/50/120
years a second, localStorage epoch-race-speed; no year 0), a year slider, ten presets (the 2nd century's four empires,
the steppe, the oceans, West Africa, the caliphates, China, the Andes, Persia, India, Rome and its heirs), "Show the
numbers" (a table), Share (score poster, share-card.js `bars` layout). The address keeps ?p=<slugs>&y=<year>.
Colours follow the state, never its rank: four slots (--rc-0..3: blue, gold, magenta, green, one set per theme,
validated with the dataviz validator against #f4efe4, #0b0c10 and the Kids night sky); a removed state frees its slot.
Every line is also named: at its peak, measured and placed above it, else below, else left out (phones), as the bars
above name them all. A lone state in the address (the profiles' "Race its rivals →" beside "View on Explorer →":
/race?p=<slug>) gets three rivals: contemporaries that shared a quarter of its years, of comparable weight (within 3)
from its own region first, then from anywhere, strongest first (weight² × shared share), never one with a name word
of a state already racing (Rome never races Roman Egypt; "United Kingdom" counts as Britain). window.epochRace
exposes state, standing, presets and rivals for tests (scratchpad pw/r5-race.js). Menu (Explore), footer, Research
Hub (Explore: six cards, .hub-6 = three columns), search, sitemap, llms.txt, poster page-race.jpg (the 2nd-century race
on one scale: make-posters.js "race", poster.html curves with `abs`).

## Social ladders (/societies/)
The rank order of 50 societies, ruler to enslaved (30 in Oct 2026, twenty more in Nov 2026: see A12a below): New Kingdom Egypt, Old Babylonia, Achaemenid Persia,
Athens, Sparta, Rome, Byzantium, feudal Europe, the Vikings, Ancien Régime France, the Russian Empire, the Abbasids, the
Mamluks, the Ottomans, Classical India, the Mughals, Han, Song and Yuan China, Joseon, Tokugawa Japan, Mali, Benin,
Kongo, the Aztecs, the Classic Maya, the Inca, Spanish America, Saint-Domingue and Hawaii under the kapu.
- Source: scripts/societies/<slug>.txt, one file each. Header lines: name, of, short, in, year, period, region,
  population ("lo-hi million | whose estimate", or "est lo-hi million | what the estimate rests on"), profiles
  (profile names, comma-separated), nolink (optional:
  entries the prose's gold links never go to on this page, a name inside a longer one: "Medina" in Deir el-Medina, or
  another age's thing: the Qing bannermen on Tokugawa; checked against the entries), picture, kids (yes/no: the eight
  Kids ladders), title (≤70), desc (≤160), intro. Then "== tier" blocks from the top down: level (1 = top; equal levels
  stand side by side), band (ruler, nobility, religious, specialists, commoners, dependent, outcast, enslaved), name,
  term (the period's own words), local (the rank's own name, shown first with the English name in brackets wherever a
  rank is named: boxes, cards, Compare, Born into history, the game, the Kids corner, the posters, "Pipiltin (Nobles)";
  one name where both are the same word, "Shōgun"; "-" where no word of its own is attested; SocTitle, SocTitleHtml,
  societies.js title/titleHtml/inline, make-posters.js socChip; a hyphenated word stays whole, SocNw / .soc-nw), share,
  sharenote (whose estimate), firm (its place in the order is agreed: only these
  go into the Order the Ranks game, one per level), terms and people (entry slugs; people are members of the rank,
  never its rulers), picture (optional: an entry slug chosen by eye, "-" for none; else the first person or term with a
  picture; a rank left without one has its own in scripts/society-pictures.tsv, below), text, rise, you (Born into
  history: every fact in it is in the text), kid (≤140, Kids mode); then
  "== mobility", "== women", "== sources" (real works only); "== checked", NOTE: and MISSING: lines are the editor's.
- Shares (31 Oct 2026, the user: estimated figures everywhere, marked as estimates, never "no reliable count"): a
  percentage of the whole population, from the scholarship where a scholar or source gives a number (the writer's
  arithmetic from one is labelled "roughly"); where nobody counted, an estimate, written `est lo-hi`, its note starting
  "Estimate:" and saying what it rests on (related counts, the same rank in comparable societies, a share another
  figure implies; scratchpad soc2/est.tsv: 145 shares and 8 populations, applied by soc2/apply-est.js); "rest" for
  everyone else (one rank, itself an estimate when any other is), 0 for a ruler. "?" is refused. Labels (SocShare):
  "lo–hi%", "c. 3–6% (est.)", "Fewer than 1 in 1,000 (est.)", "One ruler" (only when the sharenote starts with "One";
  else "A handful": Sparta's two kings, Saint-Domingue's governor and intendant), "About N% (the rest, est.)"; an
  estimated population reads "c. 4–6 million (est.)". Estimated bars are dashed and lighter in the pyramid, To scale
  and Compare. The Russian and Tokugawa ladders have no rest: their ranks, counted or estimated, add up to 93–95%.
- build-pages.ps1 "Social ladders" (script-level names all start with soc: PowerShell names ignore case, $sec would be
  $SEC) STOPS on a missing key, an unknown band, region, entry, profile or nolink, levels out of order, a malformed
  share, numbered shares that leave nothing for the rest, a rank without a picture, or a society-pictures.tsv row
  without its file or for a rank that has an entry picture. It writes /societies/<slug> (header; intro with picture and
  facts; the ladder as a pyramid with a By rank / To scale switch, bars as wide as the shares, estimated ranks dashed;
  a card per rank: picture, kid line, text, "Moving in or out", "How many?", chips; Born into history; mobility;
  women; Compare; Test yourself: highest of four, lowest of four, "which rank was known as …", "which rank did X belong
  to"; sources and method; Cite; previous/next; Article JSON-LD; poster society-<slug>.jpg when drawn) and /societies/
  (Born into history with a society select, Compare, the ladders by region, how to read them), data/societies/<slug>.json
  ({slug, name, title, of, short, in, year, yl, period, region, pop, popEst, img, tiers [n, lv, band, name, loc, one,
  term, lbl, w, firm, est, pic, you, kid, rise, why, people]}), ranks-data.js (see /games), scripts/society-links.js (SOCIETY_LINKS
  {profile: [[url, of]]}: generator.html puts "The social ladder of X →" after the profile's socioeconomy or society
  section, so regenerate the profiles after a ladder is added or renamed) and the build:kids-ladders block of /kids
  ("Who was who?": the eight Kids ladders, a picture and the kid line per rank). The prose (intro, text,
  rise, mobility, women) is gold-linked by LinkDesc with the society's year ±200 as context (SocLink; without the link
  tables, as in scratchpad soc/run.ps1, it is only escaped). A -SkipEntries build compiles no patterns, so it keeps the
  ladder pages as they are, like the entry and day pages (31 Oct 2026: it had rewritten all 30 without their links).
- societies.js (?v= the file's hash, written by the builder): To scale; Born into history draws a rank weighted by the
  share midpoints (every rank but the ruler; an estimate is said to be one), says how many in a hundred lived so and
  the odds of being the ruler (one in the population midpoint), shares a rows poster (share-card.js) and keeps the
  draws in localStorage epoch-lives; a ladder with a single rank to draw would offer "Be born somewhere else" (on the
  index another society; on a ladder page a link to /societies/?born=1#born, which draws at once): none has since the
  estimates. Compare: two ladders side by side, ranks lined up by band,
  share bars on one scale, the address keeps ?a=&b= (no #compare: the page goes to the comparison itself, after load
  and the fonts and only if the reader has not scrolled; scrolled there at once, text rewrapping above it when the
  fonts came moved it, CLS 0.22 in Kids mode on phones; scratchpad soc/cmp-scroll.js). Kids mode shows the kid lines and folds the rest behind "Read the
  whole story". window.epochSocieties {draw, odds, load} for tests (scratchpad soc/born-test.js: 100,000 draws a ladder
  within 0.35 points of the weights).
- Writing: agents drafted in batches of at most five from Wikipedia articles (scratchpad soc/batches, the guide, the
  reference ladder ref-ancient-rome.txt); every ladder was read in full and its claims checked against the saved
  articles (soc/wp) or standard scholarship, changes logged in soc/factcheck.md (originals in soc/out-orig). Slavery,
  caste and colonial ranks of descent and colour are written as the period's law and ideology, never as a natural order,
  without euphemism, with the people at the bottom given their own lives and resistance. Pictures were chosen by eye on
  contact sheets (soc/sheet.js; the choices in soc/picks.js, which writes the picture: lines): period objects and
  depictions only, no modern statues or imagined portraits, maps, logos or another age's picture of a generic term; the
  "Slavery" entry's picture is an abolitionist medallion, so enslaved ranks have "-" unless the period gives one.
- Every rank has a picture (31 Oct 2026, the user: no numbers on the game's cards; "any fitting picture"): the 142
  ranks that had none, or "-", have one of their own in scripts/society-pictures.tsv (slug, rank number, caption,
  Commons file, author, licence, crop), chosen by eye on contact sheets of Commons searches (scratchpad soc2:
  rank-queries.tsv, rank-cands.js, rank-sheets.js, rank-picks.tsv, apply-picks.js, then encode-soc.ps1 and
  pick-preview.js for the crops): period art first, else a later engraving, painting, photograph or museum piece of the
  same people; never fantasy art, film stills or a degrading scene. Files images/societies/<slug>-<n>.jpg (cropped, at
  most 320 px wide) with 112 px copies in thumbs/ (make-thumbs.ps1); the author is the photographer where Commons'
  Artist names the object's maker (CC licences credit the photo). Credited on the rank's card (.soc-pic-cr: caption,
  author, licence, Commons link; such a picture links nowhere) and in the game's finish card. upload.wikimedia.org
  answers 429 with Retry-After 600 after about 60 thumbnails in a row, and the block re-arms on every request made
  during it: wait it out, then fetch one every 3-6 s (soc2/thumbs-slow.js, GAP= for apply-picks.js); a pick without a
  crop can use its 330 px candidate thumbnail instead (soc2/fill-from-thumbs.js).
- A12a (5 Nov 2026): ten more, Qing China, Heian Japan, Ayutthaya, Safavid Iran, Ptolemaic Egypt, Gaul, the Asante, Dahomey,
  Venice and the Soviet Union, drafted by five agents with scripts/societies/SOCIETIES-GUIDE.md (rebuilt: the October guide
  was lost with its session) from saved Wikipedia articles, every number checked against them and every source line found
  in them (places of publication the agents added from memory were cut where the articles do not print them). Population
  and shares nobody counted are estimates, marked est with what they rest on (the Soviet population: none of the articles
  gives a 1930s total, so the range is kept wide and says so). Rank pictures: scripts/societies/rank-pictures.js (need |
  cands | fetch | sheet | apply: Commons searches, contact sheets, picks by eye, crops, 320 px JPEGs and the rows of
  scripts/society-pictures.tsv; PowerShell names ignore case, so its sizes are $sw/$sh and $dw/$dh: $W was $w and every
  first picture came out as a 320 px strip). 49 ranks needed one; 47 came from three rounds of searches, two from entries
  (the Royal Palaces of Abomey, the Faiyum). Heian Japan links the Shinto profile, the only Japanese profile before 1868.
- A12b (5 Nov 2026): ten more, Ming China, Kievan Rus', the Khmer Empire, Majapahit, the Delhi Sultanate, Aksum, the Zulu
  Kingdom, the Haudenosaunee, the Dutch Republic and British India c. 1900, the same way; 49 rank pictures (two from entries:
  Rajputs, Angkor Thom; the Haudenosaunee's False Face masks were left out, as sacred objects the Confederacy asks not to be
  shown). Shares nobody counted, and the populations of Kievan Rus', Aksum, Majapahit and the Khmer Empire, are wide estimates
  that say so; British India's Brahmin and untouchable shares lean on present-day figures, as their notes say.
- Wiring: Explore menu, phone menu and footer; Research Hub card; search pages (kind "ladder", glyph group); shelf
  and My Passport kind; sitemap; llms.txt; posters (make-posters.js "societies": a mosaic per ladder, and
  page-societies.jpg); deploy.sh GENERATED and DATA (data/societies); split-css GENERATED; check-site's folders; the
  root /societies → /societies/ redirect.

## Forms of government (/governance, /government/<slug>; Release C, 31 Oct 2026)
Twenty profiles of the kind `government` (PROFILE_KINDS: sections works "How It Works", origins, history "Through
History", strengths, weaknesses, legacy "Impact & Legacy"; facts power, legitimacy, chosen, examples; title "How It
Works, Strengths and Weaknesses"; alive "in use today"; no chart): absolute, constitutional and elective monarchy,
tyranny (the Greek tyrannis, c. 657-146 BCE), dictatorship; aristocracy, oligarchy, theocracy, military junta, one-party
state; direct, parliamentary and presidential democracy, republic; chiefdom, nomadic confederation, city-state,
feudalism, federation, colonial rule. A form's start is the first clear example the profile treats as its beginning
(theocracy: the Judean temple community c. 515 BCE, the polity Josephus coined the word for; military junta: Goryeo's
council of generals, 1170; elective monarchy: the Fourth Council of Toledo, 633), its end empty while states still use it.
- Texts: scratchpad gov/out/<slug>.txt, drafted by four agents with gov/GOVERNMENT-GUIDE.md from saved Wikipedia
  articles (gov/wp) and standard works; every claim checked (gov/factcheck.md: 17 profiles corrected, from Urban IV's
  1263 letter and Joseph Bonaparte's 1806 abolition of feudalism in Naples to quotations that could not be traced),
  strengths and weaknesses as named writers' arguments with their evidence, present-day states only as facts. Merged by
  kinds/merge-kinds.ps1 -Only <names> (names in sentence case, as the other kinds: "Absolute monarchy"); kinds/src holds
  them. Call the script in the same PowerShell (& script -Only $names): through powershell -File a list splits.
- Gold links: design/run-scan.ps1 -Page t-encprof -Kinds -Kind government (t-encprof.html&kind=: one kind only, so the
  other kinds' lists stay as they were), states/desc/prof/enc-prof-apply.ps1, then r9b/page-mentions.js +
  mentions-from-pages.js --write (the lists equal what the pages link). The link audit (kinds/audit-links.ps1 with
  audit-names.html?names=) found 61 wrong matches, excluded per profile in ENC_LINKS.ex (gov/apply-ex.js; recorded in
  kinds/link-exclusions.tsv): names inside longer names (Perry Anderson -> Matthew C. Perry, Lewis Henry Morgan -> Henry
  Morgan, Josiah Ober -> Josiah, David Cannadine -> David, Ronald Syme -> Syme, Arno Mayer -> Arno, Porto Alegre -> Porto,
  Gran Colombia -> Esztergom, Republic and Canton -> Guangzhou, Titus Larcius -> Titus), other things of the name (the
  Cortes -> Corte, Argos -> Argo, Samos -> Samo, Venice's Council of Forty -> Chihalgani, the Tiepolo conspiracy -> the
  painter, Hobbes's Leviathan -> the sea monster, "Romans" in Rome's republic or the King of the Romans -> Roman Empire,
  electors of Venice or the United States -> Prince-elector, "Fifteen" realms -> the Jacobite rising of 1715).
- Section pictures: kinds/section-images-kinds.ps1 -Only <names> (weights for the six sections added), chosen by eye on
  gov/sheets/sec-*.png and written into kinds/pick.txt (Release C block; Chiefdom and Military junta weaknesses "-").
  Home pictures in scripts/home-pictures.tsv (Military junta hidden from the featured rotation) and written into
  home-data.js HOME_PICS without re-running make-home-data (which would change the daily quiz); its patched copy leaves
  the kind out of the quiz's profile puzzles (no capital or founder to clue) and out of the people's region rule, as the
  builder does (PersonRegion: the forms name rulers from everywhere).
- Emblems: gov/emblems-gov.html (house style: a crown for absolute monarchy, the crown over a book for constitutional and
  over seven dots, the electors, for elective monarchy; a Greek tau, a curule chair, a coronet, coins, light over an altar,
  three stars, one filled circle among hollow ones, a raised hand, a temple front, a hemicycle, the hemicycle with the
  president's seat apart, member circles bound to a centre, the conical clan, a yurt, a walled city, a shield with a
  chevron, a ship); never a party's or regime's symbol. Saved by gov/save-emblems-gov.ps1, then scripts/resize-logos.ps1.
- The hub /governance (hand page, governance.js, gv-* in shared.css, css/governance.css): Aristotle's six forms as a grid
  linking the profiles, the twenty forms in four groups (rule by one, by a few, by the many, other ways of ordering a state;
  $govGroups in the builder, which STOPS when a form is in EMPIRES and not in a group or the reverse), "Through the
  centuries" (the register's states alive in the middle of each century by recorded kind, six groups mapped from the
  register's types in $govKinds: STOPS on an unmapped type; GOV_CHART drawn by governance.js as a stacked area chart, Count
  or Share (epoch-gov-chart), crosshair readout, the numbers as a table; colours in stack order gold, blue, magenta,
  green, violet and a neutral Other, adjacent pairs validated on both surfaces) and the facts compared in a table.
  build:gov-lede, gov-forms, gov-chart, gov-table. Menu Themes -> Societies and ideas, footer, Research Hub (Explore;
  write moved to Play and start to The Institute so each group fills its rows), search (SEARCH_PAGES), sitemap,
  llms.txt, poster page-governance.jpg (make-posters.js page "governance"). window.epochGov for tests.
- "Design your state" (#design, after the six forms; governance.js, .gv-wiz): seven questions one at a time as on /start
  (who has the final say, how rulers are chosen, what limits them, the state's size, what holds the people together, who
  defends it, how power changes hands), each answer weighting the forms it describes; the result is the closest form
  with its emblem, teaser and profile (read from the page's own cards) and the next two. Colonial rule is never a
  result. Weights were tuned until 16 real states land on their form (gov/wizard-personas.js: Louis XIV's France,
  Britain, the United States, Athens, Venice, the Mongols, the Soviet Union, a junta, Iran, a feudal kingdom, Hawaii, a
  Greek tyrant, Poland-Lithuania, the Roman Republic, Roman nobles, Napoleon) and every form can win (gov/wizard-check.js
  runs all 78,125 answer sets); window.epochGovWizard.answer([...]) for tests (gov/wizard-test.js, gov/hub-test.js).
- Essay 06, "Who Should Rule? One, Few or Many: Forms of Government Compared" (Research Series, 31 Oct 2026): drafted
  by an agent from the 20 checked profiles and gov/register-counts.txt (the register by recorded kind per century,
  computed as the hub's chart counts it), every figure checked by gov/essay-numbers.js and every outside claim read
  (gov/essay/NOTES.md lists them).
- Not yet: encyclopedia entries for the forms that
  have none (only constitutional and elective monarchy, feudalism and federalism have one), which would let the
  encyclopedia's own texts link to the forms.

## Inventions tree (/inventions)
291 inventions and discoveries (218 until 4 Nov 2026) in eleven lanes (tools and materials, farming and food, building and engineering,
transport and navigation, weapons and war, writing and counting, science and discovery, chemistry, medicine and health,
energy and power, communication and computing), from stone tools (3.3 million years ago) to the World Wide Web
(Oct 2026). Each node is an encyclopedia entry; its date is the earliest firm evidence its source accepts (not a
claim the source calls speculative), and it is credited to a civilisation only where the source supports it (a
profile or an entry: the Kingdom of Lydia for coinage, CERN for the Web; nuclear fission and the jet engine are
credited to no state).
- Source: scripts/inventions.tsv, one row a node: slug, label (the card), category, year (negative BCE), circa (1),
  date (as shown), place, civ (profiles or entry slugs, `;`), people (entry slugs or `=Name`, `;`), also (independent
  origins, `place|date`, `;`: writing in Mesopotamia, China and Mesoamerica), built (the earlier nodes it built on,
  `,`), contested (a note, shown as "Note") and source (the Wikipedia article the facts were checked against).
  build-pages.ps1 ("Inventions and discoveries", script-level names start with inv) STOPS on an unknown entry,
  profile, person or category, a parent not on the tree, a parent dated after its child, or a cycle. It writes
  data/inventions.json ({cats, n: [[slug, label, cat, year, circa, date, place, [[civ, url, emblem]], [[person, url]],
  [[place, date]], [built-on indices], contested, picture, entry name, first sentence, source]]}; INV_SRC with its ?v=
  stamped into /inventions), the page's build:inv-lede and build:inv-list blocks (the accessible list, by lane),
  scripts/invention-links.js (INVENTION_LINKS {profile: [[slug, label, date]]}: generator.html puts "Inventions and
  discoveries credited here" chips after the profile's impact or legacy section, so regenerate the profiles after the
  file changes), on each node's entry page a kicker link to /inventions?focus=<slug> and the section "On the
  inventions tree" (date, place, credited, also, Note, Built on / Led to chips by year), and a flashcard deck for each
  lane (inventions-<lane>, "When and where did it first appear?").
- The rows were drafted by agents in ten batches (scratchpad inv/INVENTIONS-GUIDE.md, one Wikipedia article each,
  every builtOn link given a verdict) and checked one by one against the saved articles (inv/wp); the editor's
  decisions are inv/edits.json (field by field), inv/make-facts.js writes the table and the new entries and stops on a
  parent dated after its child or an entry date the site's parser would misread (five-digit years, "million": the
  Ishango bone's and the stone tools' dates live in the table only). 149 of the nodes were new entries
  (scripts/added-entries.json, applied by scripts/apply-added-entries.ps1), with pictures chosen by eye on contact
  sheets (inv/sheets, inv/pic-picks.tsv): the period object or depiction where one reads at a glance (the Antikythera
  mechanism, Röntgen's X-ray of his wife's hand, Dalton's symbols, Faraday's induction ring, Pasteur's flask, the first
  web server), a reconstruction where it does not (the trireme Olympias), three with none.
- inventions.js (?v= on the page; redesigned 31 Oct 2026, the user: "better formatted and better looking"): the
  eleven lanes stand in five families, one colour each (.inv-f-*: making = tools, building, energy, --cat-2 magenta;
  living = farming, medicine, --cat-3 green; moving = transport, weapons, --cat-0 blue; knowing = writing, science,
  chemistry, --cat-1 gold; connecting = communication, --cat-4 violet, a fifth slot added for it), in that order so
  neighbouring lanes differ most (checked with the dataviz validator, adjacent pairs, on #f4efe4, #0b0c10 and the
  Kids surfaces; the light gold and magenta sit under 3:1, so every lane is also named and has its icon, .inv-ic-*,
  masked SVGs). Every card, curve, chip, tile, list tag and strip dot carries its lane's colour.
  Wide screens: one toolbar row (view switch, "Trace the road to…" search, civilisation filter, a Lanes menu of
  checkboxes that keeps itself on screen, zoom − + ⟳); an era strip above the tree draws all of history at the tree's
  own scale, the five ages (AGES) as buttons that fit the age, a dot for every invention and a window on the part in
  view (drag it, or press anywhere on the strip to go there); the tree is HTML cards (200 x 58, a 48 px picture, a
  two-line name, the date, the lane's colour at the left) on one transformed layer with the SVG curves beneath, and a
  sticky column of lane names with icons and counts at the left that the cards pass under (176 px; its icons alone,
  46 px, below zoom 0.45: labW(k) knows both, so a fit leaves room for the column it will have). Time runs left to
  right in bands (BANDS) whose width follows how many cards one lane holds there, so 3.3 million years of prehistory
  and the crowded 19th century both read; a card sits at its year inside its band, links between non-adjacent cards
  of one lane arch above the row. The tree opens with every lane in view (the stage is the screen's height less the
  bar and strip; zoom never below 0.72 there). Hover or a first tap lights a card's whole lineage (ancestors and
  descendants) and dims the rest; the panel gives the picture, the lane tag, date, place, credited, also, Note, Built
  on / Led to and the entry; "Trace the road to" lights only the ancestors and fits them, following a long road from
  its end. Zoom 0.12 to 1.6 (KMIN, KMAX): below 0.55 the dates and below 0.38 the names give way (inv-far,
  inv-tiny), leaving the pictures as a map. Drag or the arrow keys move; Ctrl + wheel, pinch and the + and - keys
  zoom; the plain wheel scrolls the tree only after a click on it. On a touch screen one finger drags sideways and
  vertical swipes scroll the page (touch-action pan-y), two fingers zoom and move it.
  Phones (700 px and below, matchMedia, switching live): no stage, a vertical timeline instead: every invention in
  date order under the five ages and period headings (periodOf: deep-time stretches, millennia, centuries, half
  centuries after 1800), each a card with its picture, name, date, place and lane tag on a line of dots; a sticky bar
  (top 64 px) of the ages (they scroll) and lane switches; a tap opens the bottom sheet (z-index 950, above the to-top
  button) and dims all but the card's lineage, "Only its line" keeps just that line; ?focus= jumps to the card
  ('instant': the site's CSS smooth scrolling would glide through 10,000 px) and again once the fonts are in.
  By civilisation shows picture tiles; the list has lane tags, a header that sticks under the site's header, and on
  phones each invention as a block of its own. The address keeps ?focus=&view=&civ=&hide=. Kids mode starts without
  the weapons lane. window.epochInventions (nodes, cats, civs, state, layout, select, setView, fitYears, ages,
  families, fam, strip) for tests: scratchpad inv2/feature-test2.js (31 checks: every card, no overlaps, curves and
  colours by family, lane order and column, the era strip's fit and drag, the lineage of 25 nodes against the data,
  the lanes menu and the address, filter and views, focus and search; the phone timeline's order, ages, lane switches,
  sheet, lineage dimming, "Only its line" and ?focus=; WebKit). The layout audit's overlaps on a panned tree are cards
  passing under the opaque lane column and panel, by design.
- A13 (4 Nov 2026): 73 more nodes, 291 in all, the thin lanes first (farming, building, chemistry, communication,
  energy, medicine): from the sewing needle (Denisova Cave, about 50,000 years ago), Kuk Swamp, wine, cheese, the loom,
  fired brick, Egyptian blue and lacquerware to the shadoof, water clock, sundial, screw, lathe and crane, the
  seismoscope, wheelbarrow, kite, horseshoe and junk, the pencil, barometer and thermometer, canning, the stethoscope,
  lithography, the telegraph cable, Morse code, Braille and the phonograph, the electric motor, alternating current,
  the diesel engine, hydroelectricity, radar, the personal computer, email and the lithium-ion battery. Tools in
  scripts/inventions/: INVENTIONS-GUIDE.md (each agent writes the entry and the tree row from one saved article: the
  year of the earliest firm evidence the article accepts, claims it doubts in "contested", a state credited only where
  the article names it), check-inventions.js <drafts…> <wp dir> (lane, year, label, civ, people, parents on the tree or
  among the drafts and dated no later, numbers and names not in the article), merge-inventions.js [--write]
  [--edits=] <entries.json> <drafts…> (appends the rows; the entries go through scripts/entries/merge-entries.js as wave
  a13); the drafts, edits, link patterns and picture picks in scripts/inventions/a13/. Link patterns: none for bare
  everyday words (wine, cheese, coffee, loom, screw, crane, kite, pencil, junk, horseshoe, sewing needle), lower case
  only for words that are also surnames (canning, braille), either case for technical terms. Left out: the windcatcher
  (no date in the article), the sanitary sewer and faience (no early dated evidence), the dhow (no firm first evidence).
- Wave inv2 (26 Nov 2026; the user: "expand the innovations section and try making the invention tree better and more
  engaging"): 161 more nodes, 452 in all (146 new entries; 15 nodes on entries that existed). 173 candidates across all
  lanes, one saved article each, fifteen Sonnet writers with INVENTIONS-GUIDE.md and the wave's JOB.md; 6 writers' skips
  (no datable first appearance: treadwheel, igloo, truss bridge, fertilizer, pigeon post, Damascus steel) and 6 by the
  editor (lock and key, cataract surgery, caesarean section, carrack, kayak, scythe: a round or traditional date, or a
  date the article only calls possible). The editor read every row and text: places and credits the articles do not
  state were emptied, "also" lines that are no independent origin dropped. A copy-edit pass took every "the article
  says" out of 65 notes and texts. 18 plain links join old and new cards (gear to the mechanical clock, parchment to the
  codex, the V-2 to Sputnik). The working folder is outside the repository (%LOCALAPPDATA%\epoch-tools\inv2: cands.txt,
  JOB.md, out/, edits.json, links-add.js, mklinks.js, picks). Two traps: a candidate whose subject has an entry under
  another slug (HMS Dreadnought: hms-dreadnought-1906) passes prepare by slug and name, so compare names with brackets
  removed before the merge; and `git checkout -- <file>` rewrites a text file with CRLF here (core.autocrlf), which
  broke apply-added-entries.ps1 on encyclopedia-links.js: put the line endings back.
- Play features (inventions.js?v=5; scripts/tests/inventions-play.js, 23 checks):
  - **Walk a road** (S.walk {to, list, at}; startWalk, walkStep, walkBar, endWalk): the ancestors of an invention in
    date order, one step at a time; only what has been reached is lit; Back, Play (3.2 s a step), Next, arrow keys,
    Escape. Entered from the roads row (#inv-roads, ROADS: end points with four or more steps, no weapon in Kids
    mode), the panel ("Walk it step by step"), Today's invention, or ?road=<slug>. On phones the bar is fixed at the
    foot, the sheet stays shut and the list shows only the steps reached.
  - **Opened marks:** localStorage epoch-inv-seen; a gold dot on an opened card, "You have opened N of M", and
    Surprise me (#inv-lucky: an invention not yet opened).
  - **Play with the tree** (section#play under the tree): Today's invention (by the UTC day, pictured, never a
    weapon; ?invday=yyyy-mm-dd previews) and the quiz "What did it take?": five questions a day, "which of these did
    X build on?" or "which grew out of X?", one linked card and three that are not in X's line and stand on the right
    side of its date; the first round of a day is the same for everyone and kept (epoch-inv-quiz {d, s, b}), further
    rounds are practice. The wording is "On the tree, …": the answer is a line of the tree, not a claim beyond it.
  - window.epochInventions gained walk, step, walkList, seen, todays, quiz, quizMake.
- Wiring: Explore menu ("Inventions Tree: what led to what, and who made it first"), phone menu and footer; Research
  Hub ("Through time"); search (SEARCH_PAGES); sitemap; llms.txt; poster page-inventions.jpg (make-posters.js page
  "inventions"); deploy.sh PAGES and DATA (data/inventions.json); split-css HAND; .htaccess (extensionless page).
- Link patterns of the new entries only where the name cannot mean something else (inv/link-patterns.tsv, tested
  with r9/links-check.js and inv/newdesc-check.js): no bare common nouns (wheel, sail, arch, pottery, irrigation,
  coinage, radio, television), "quarantine regulations" rather than "quarantine" (Kennedy's naval "quarantine" of
  Cuba), "Brahmi script" rather than "Brahmi" (inside Tamil-Brahmi on its own page). Words whose capitalised form
  names a company or an instrument match lower case only (mode 0: automobile, aeroplane/airplane, telescope, telephone,
  jarl; "Boeing Airplane Company", "Hubble Space Telescope", "Nippon Telegraph and Telephone", "Birger Jarl"); the
  check is inv/newdesc-check.js plus a scan of capitalised mid-sentence matches in the entries and the day events. The Cannon entry links
  "cannon" (lower case, mode 0, so the surname Cannon never matches) since 4 Nov 2026; until then Field artillery's row
  held it (["cannon", 1]): the move took the drop, the state texts' links moved and a profile rescan of both entries.
- The rank terms the social ladders lacked (36 entries: awīlum, muškēnum, kurtaš, metic, helots, perioikoi, dynatoi,
  pronoia, villein, thrall, jarl, the Third Estate, sosloviye, awlad al-nas, reaya, jati, vaishya, zamindar,
  yangban, nobi, cheonmin, hyakushō, hinin, nyamakala, pipiltin, macehualtin, ajaw, kuraka, ayllu, aclla, casta,
  peninsulares, gens de couleur libres, grands blancs, aliʻi, makaʻāinana) came with this release (agents with the
  entries guide, checked against the saved articles; inv/rank-edits.json holds the editor's changes: the Persepolis
  workers called kurtaš, villein status inherited, cheonmin as the lowborn set apart from the yangin, kawata for eta)
  and stand on their ranks' terms lines; "jeli" became a name of the Griots entry, whose text was rewritten. Lower-case
  patterns only for jati (Sunan Gunung Jati) and ajaw (rulers' names such as Bahlam Ajaw).
- Release B also corrected caravel (13th-century fishing boats before the Portuguese ships), gunpowder, the Maxim gun
  (its colonial effect "often embellished"), steamship (Nemesis, Perry; no "profiles describe") and the Royal Road
  (nine days, as the article has it) through added-entries "fixes".

## Voice
Write in a general, academic register about the past itself. The encyclopedia no longer says "the X profile
treats/notes/describes …" (786 such frames were rewritten in Oct 2026: a clause after "notes that" stands alone;
others read "Accounts of the X describe …"); ledes say "recorded states", not "states of the register". The
Institute and its register are still named where they are defined and credited (/dataset, About, method notes).

## Nov 2026: entries, links, look, features, speed (R3–R7 of the 2 Nov plan)
- Song entries (229) and form-of-government entries (16): scripts/songs/make-entries.js and scripts/kinds/make-form-entries.js
  write them into scripts/added-entries.json (song: / form: markers; a re-run replaces its own), apply-added-entries.ps1
  applies them. Descriptions come only from checked text (a song's story, a form's profile summary). Link patterns: song
  titles listed in scripts/songs/entry-links.tsv (not .txt: make-data.js reads every .txt there as a song), never the
  ambiguous ones (Imagine, Katyusha, Botany Bay, Wind of Change …); forms as lower-case terms, "aristocratic rule" only for
  Aristocracy ("the Macedonian aristocracy" is the class). scripts/kinds/pattern-count.js <slugs> shows how often patterns
  match the descriptions and day events, with samples: read it before patterns go live. A song entry's meta description
  starts "Name (dates), a song:" so it differs from the song page's.
- Profiles linked to the new entries by link-scan.js --entries=<slugs file> (append only: a profile's rows keep their places,
  only the given entries' rows are tried, only their mention lists change), all 540 profiles in slices of 30 (--count).
  self.tsv names each form profile's own entry.
- scripts/song-links.js (SONG_LINKS, written by the builder from the songs' people, places and events that name a profile):
  "Songs in history" chips after a profile's legacy/impact section (generator.html, the inventions chips' style).
- Look (R4): scripts/tools/shots.js (contact sheets of every kind of page, --width --mode --per --col),
  layout-audit.js (now skips what a clipped ancestor hides and float wraps). Fixed: the profile facts box is a grid of
  labels and left-aligned values (right-aligned long facts were ragged blocks; on phones the label stands above);
  /flashcards, /race and /governance had no container rule, so their breadcrumb sat under the fixed header.
- "Meanwhile in the world" (R5): <section class="meanwhile" data-y> on entry pages (the entry's year, $EAT) and dated song
  pages; enc-page.js loads meanwhile.js (MWJS_V) and data/meanwhile.json (MW_V; every profile with span, region, weight,
  emblem, and the years with pages) when it nears the screen: the heaviest profile of each region alive that year, six at
  most, then the year page (or the nearest within 25 years), the century and the atlas in that year.
- Song of the Day (R5): data/days/<mm-dd>.json carries "song" ([slug, title, culture, year, kid line, has words]: of the songs
  with a checked performance that suit Kids mode, by day of year times a prime stride); the home page's card after the entry
  of the day keeps its size while the file loads. Since 4 Nov 2026 the tuple ends with the performance's video id and
  channel, and a "Play the performance" button under the card loads YouTube's no-cookie player in its place when pressed;
  the page's static markup holds an invisible placeholder button (.sd-listen.sd-wait) so nothing moves when it arrives.
- Today's Number (home page, 4 Nov 2026): build:home-numbers holds HOME_NUMS [[number, text, address]], figures counted by
  build-pages.ps1 from the data (entries, states, profiles of each kind, speeches, songs, inventions and each lane, paths,
  ladders, people, the states founded in each century with ten or more); an inline script after the card shows one a day
  (UTC day x 29) before the first paint.
- Link colours: scripts/tools/link-colour-audit.js [--kids] [paths] opens a sample of every kind of page in both themes and
  flags links in running text left in the browser's default colour or in the colour of their text (4 Nov 2026: the
  /governance paragraphs and the Kids corner's subtitle; fixed, 0 flagged).
- Site crawl (7 Nov 2026), three tools beside check-site.ps1: scripts/tools/crawl-static.js [--json=] [--max=] reads
  every built page (root pages and all the generated and profile folders) for missing local resources (img, srcset,
  script, link, svg image, og:image posters), text left over from templates or data ("undefined", NaN, [object …],
  "[[e:", "{{", a stray null), mojibake, entities escaped twice, stray spacing, JSON-LD that does not parse, duplicate
  ids, empty links and pictures without alt; scripts/tools/crawl-browser.js [--per=N] [--seed=N] [--phone] [--kids] [--dark]
  [paths] opens lib.js KINDS and a seeded sample of each folder in headless Edge, scrolled to the end, for script and
  console errors, same-site requests that fail, pictures that do not decode and pages wider than the screen (paths from
  Git Bash need MSYS_NO_PATHCONV=1); scripts/tools/crawl-live.js [--per=N] asks the live host for every root page,
  each folder's index and redirect and a sample of its pages, the shared files, 404/410 answers and a sample of every
  sitemap, for status, Content-Type and Cache-Control.
- Service worker (R5/R6): sw.js (network first for pages with a 4 s fallback to the kept copy, the 200 latest pages kept;
  cache first for ?v= files, pictures, emblems and fonts; stale-while-revalidate for the unversioned shared files),
  offline.html (lists the kept pages; exempt from check-site's page rules like 404.html), manifest.json; shared-nav.js
  registers it after load and idle, on the live host only, and adds the manifest link. .htaccess: sw.js and offline.html
  no-cache. Test: scripts/tools/sw-test.js (11 checks, localhost). To retire it, deploy a sw.js that unregisters itself.
  7 Dec 2026: a school's IT department asked us to "whitelist" their IP: their students saw "You are offline" on every
  page, since their network (a filter or firewall) stopped every request to the domain and the service worker answered
  with offline.html, so the site looked like the one blocking them. offline.html now says "You are offline" only when
  navigator.onLine is false; online it says the page "could not be reached", names filters and firewalls, and links the
  address with sw=off, which sw.js leaves to the browser, so the reader sees their network's own answer
  (VERSION 2026-12-07a). Such a report is never an IP block of ours: the site has none.
- Speed (R6): scripts/tools/live-speed.js (cold and warm visits, 4G and 4x CPU, TTFB/FCP/LCP/CLS/TBT/KB; --json). Baseline
  2 Nov 2026 before the service worker: first paint 1.6–3.0 s cold, 0.4–1.0 s warm; the largest file on every page is
  Analytics (178 KB, after idle); home-data.js 117 KB on the home page; /songs/ and /profiles block 0.9–1.2 s on a slow phone.
- SEO (R7): scripts/tools/seo-audit.js (long and duplicate titles, short and duplicate descriptions, orphan pages, sitemap
  coverage, missing alt): 2 Nov 2026 it found the song entries' duplicate descriptions and /about linked only from the menus
  drawn in script (now linked from the home page's hero).

## Nov 2026: songs of states, and the features of the ranked list (second set, 2 Nov 2026)
- Songs of states and causes (the user: "add communist regime songs … I did not mean only communist, there are a lot of
  other songs like that too"): 66 more songs in scripts/songs/ (LIST3.tsv): Soviet, Chinese, North Korean, East German,
  Yugoslav, Cuban and Khmer Rouge songs, fascist and Nazi songs (Horst-Wessel-Lied, Giovinezza, Faccetta nera, Cara al Sol,
  Erika), imperial anthems, wartime songs of both world wars, nationalist and protest songs (Rota, A Nation Once Again,
  Glory to Hong Kong). SONGS-GUIDE.md has a paragraph for them: told as history, the regime's acts named where the sources
  name them (the Khmer Rouge anthem names the Cambodian genocide from its own article), "the song presents X as Y", kids:
  no for fascist, personality-cult and mass-killing regimes' songs. Thin English articles were joined by the song's own
  language edition (<slug>.<lang>.txt in the scratchpad songs3/wp). Tachanka dropped (its article is about the cart).
  make-data.js WITHHELD {slug: reason}: words in the public domain but not printed, the page saying why (the
  Marcha Real, an anthem without official words; the Horst-Wessel-Lied was withheld too until 6 Nov 2026, when the user
  asked for it, the Ghost Dance songs and Foster's minstrel songs to be printed as the historical record: make-data.js
  CAUTION gives each a note above its words, .sg-caution; the Horst-Wessel-Lied as English Wikipedia quotes it with its
  translation, the Ghost Dance songs as James Mooney recorded and translated them in 1896, Project Gutenberg 74335: a
  Paiute, a Lakota and a Caddo song; fetch-texts.js noital drops Gutenberg's _italic_ marks). 20 public-domain
  texts imported (sources.tsv "# Nov 2026, third wave"), 11 translated by the Institute (translations/), 2 gaps (Heil dir
  im Siegerkranz: only parodies quoted; Battōtai). Performances only from performers' own channels, Topic releases,
  archives (Gosteleradiofond, CCTV) and choirs; none where only re-uploads exist (most North Korean songs, the Khmer Rouge
  anthem, Uz maršala Tita) and none for the Horst-Wessel-Lied; the Falange's own channel is not embedded. 52 song titles
  link their new entries (entry-links.tsv); the profiles were scanned for them (link-scan --entries).
- encyclopedia-links.js byEmpire had "ilkhanate" (86 entries) and an empty "Ilkhanate": merged under "Ilkhanate", so the
  Ilkhanate's page links its entries (apply-added-entries.ps1 stops on keys that differ only in case).
- /compare (hand page, compare.js): any two profiles side by side: heads, their spans on one axis with the overlap or the
  gap in years, takeaways, facts (each kind's, PROFILE_KINDS facts; polities capital/founder/predecessor/successor) and key
  events merged by year; ?a=&b=; "Surprise me" deals two of one kind, other regions, alive together. Data
  data/compare/<slug>.json (builder, COMPARE_V stamped). /profiles' compare panel links to it; menu Themes → Read and
  discover; footer; hub (Explore).
- /profiles View: Cards | Timeline (?view=timeline): a bar per profile by region on a log scale of years before 2025
  (TL_MIN −15000), coloured by kind, name after, before or on its bar.
- Where Is This Song From? (/games#songq, games.js SongQ, songq-data.js SONGQ): five songs a day (UTC, #1 = 3 Nov 2026),
  four lines of the original (the English on request), four regions; epoch-games songq-<n> (Kids mode songq-k<n>, Kids songs
  only), songq-streak; Share; the passport counts twelve games.
  Every stanza is in the data (B3, 4 Nov 2026): a song dealt again, every 37 days or so, shows its next stanza (pass n,
  stanza n mod its count; choruses sung again and one-line stanzas left out). node scripts/tools/songq-test.js [day] deals
  every day to 30 June 2027 for both pools: 428 dealings still repeat lines, those of the 33 songs with one stanza.
- Born on This Day (home page): data/days "born" [slug, name, dates, thumb, year], the four best known with a picture.
- Next to read (shared-nav.js, every reading page): three unread pages the page links, by the reader's kinds (epoch-seen),
  frequency and a page of another kind; after idle, at the foot. window.epochNextRead. Pages shown as cards in the See-also or
  related lists just above come last (until 9 Nov 2026 they came first, so the box repeated three of the cards over it).
- Find a line (/songs/): data/song-lines.json, every printed line of the 187 songs with words, fetched on first use.
- /songs/ on a slow phone (8 Nov 2026): its 406 cards (.sg-index .sg-card) have content-visibility: auto with contain-intrinsic-size auto 150px, so only those near the screen are laid out and painted. Measured at 4x CPU: first paint 1.0 s to 0.45 s, main-thread work 4.3 s to 1.8 s. CLS while scrolling is 0 on phones; on desktop the type chips still re-wrap when the fonts arrive (0.038; 0.090 before).
- Encyclopedia filters: With a picture, Era (ancient to 499, medieval, early modern 1500–1799, modern, undated); ?pic=1&era=.
- Passport levels: a point a page read, ten a stamp; eight levels Visitor to Sage of the Ages (window.epochPassportLevel).
- Listen on reading paths: TYPES entry for main.paths-page; each stop read as "Stop n. Name. Why".
- /new and whats-new.xml (generated root page, split-css GENERATED_ROOT): scripts/whats-new.tsv (release notes, written by
  hand with each release) and the pages first seen in the last 30 days (scripts/first-seen.tsv: the day each path first
  built; pages before 2 Nov 2026 have no day). The user chose a page only, no mailing.
- /today-card: the embeddable On This Day card (self-contained, noindex, no analytics; ?theme=light, ?n=1-5; DAYS_V stamped);
  .htaccess lets only it be framed (frame-ancestors *); the code to copy is on /today-in-history/.
- Teachers' Corner: /teachers/cultures-<region> (order, homelands from the facts, takeaway questions) and
  /teachers/songs-<era> (Kids songs: order, places, listening questions).
- Home hero: on wide screens the globe is a square as tall as the text beside it (the figure a size container, the square
  min(100cqw, 100cqh − caption)); phones keep 25:14.

## Search: titles, snippets and longer entries (12 Nov 2026, after the second Search Console export)
The export of 12 Nov (28 days to 10 Nov; kept in the owner's Documents\search-export, never in the repository) showed:
impressions fell from 200,000-300,000 a day to about 70,000 from 6 Nov while clicks stayed at 250-300 a day, because
the lost impressions were exact-name desktop searches with no clicks at all ("lithuanian crusade" 2,500 a day to 0, its
position unchanged: rank trackers or the like, the group of about 40 pages noted on 8 Nov). Setting those aside, 952
pages had 272,000 impressions and 2,479 clicks, and the click rate follows the position: 8.6% at 1-3, 5.3% at 3-5,
1.7% at 5-7, 0.6% at 7-10, where two thirds of the impressions are. The entries Google shows have a median of 61 words.
So the work is to rank higher, not only to be clicked more:
- **Title labels:** scripts/tools/entry-labels.js (run by the builder before the entry pages; scripts/entry-labels.tsv)
  labels the entries the builder's EntryLabel and Wikidata's description leave as "Name — Encyclopedia": a subject with
  one aside before the verb, a place's country after a comma ("Town in eastern Rajasthan, India"), a list of three,
  a phrase over seven words cut before a preposition, a participle or adverb after the comma, "was king of …" and
  plurals without an article, one word and its clause ("Dynasty that ruled north-eastern China"), and a conflict told
  with a verb ("Battle in south-western Ethiopia", "Treaty between Ladakh and Tibet"). A cut never leaves a participle
  or the start of a date range hanging (tidy). 62% of the entries had a label, 83% have one now (6,910 more); the
  builder uses a wider label only where it has none of its own, so no existing title changed. Read a sample
  (--sample=N) after changing a rule.
- **Century pages:** the title gives the years and what the page holds ("The 14th Century (1300–1399): Events, People,
  Empires and Map"), the description the three best-known events and people of the page.
- **Entries told in more detail:** scripts/entry-more.json {slug: [[heading, [paragraphs]]]}, shown under the
  description (section.enc-more, h2.enc-more-h; gold-linked by LinkDesc; a line naming the Wikipedia article; hidden in
  Kids mode; read by Listen). Round 1 (scripts/entries/more1): the 150 entries with a confirmed article that had 150 or
  more impressions at positions 3.5-12 (more-list in the scratchpad; list.tsv holds slugs and titles only). Six
  writers with scripts/entries/MORE-GUIDE.md (three sections of 260-420 words from the saved article, headings from a
  fixed list, never repeating the description; "skip" where the article has under about 250 words: 19 skipped),
  scripts/entries/check-more.js <round> [--write] (headings, lengths, month-first dates, BC/AD, hype, a sentence copied
  from the description, numbers and names not in the article; --write gathers the round into entry-more.json), and the
  editor's edit.js: the flags traced to the articles were date forms and possessives; four entries read in full; every
  place the writers reported the article disagreeing with the entry looked at, and two hedged so that no page
  contradicts itself (Pandara Vanniyan's end, Kakusthavarma's Gupta marriage). 131 entries, 50,900 words.
  NOT yet done: the writers' reports list where an article disagrees with the entry's own description or dates
  (Sepúlveda born 1490 or 1494, Altan Khan 1507 or 1508, Chavundaraya's statue 981 or 983, the Sandžak garrison to 1908
  or 1909, Liu Bei's death at Baidicheng, Gorgan and Old Gorgan, Yusuf Adil Shah killed at Koilkonda): each needs a
  second source before the entry is changed. The reports are in the session only; the notes field of each out/*.json
  keeps the detail.
- **Links in the longer texts:** they name many people and places the encyclopedia lacks, so about one link in twenty
  went to a namesake ("Ali [Adil Shah] II", "[Rumi] Darwaza", "Free [Democratic Party] of Switzerland", "[Otto I]" a
  12th-century duke). build-pages.ps1 MoreUnlink takes a link off when a capitalised word follows it directly, when
  one stands directly before it that is neither the first word of its sentence nor a title, when "of X" follows and
  the entry is "<the same name> of Y", when a person is linked by a form that is not the entry's name and lived more
  than 50 years from the host entry, and for the pairs of scripts/entry-more-nolink.tsv. 266 of 2,342 links came off.
  scripts/entries/more-links.js lists the links of the built pages for reading (run it after every round). In a
  PowerShell script a curly quote is a quote mark: write it as [char]0x2019. Site-wide the row "armistice" links the
  Armistice of 11 November 1918 wherever the word stands: a drop for a later round.
- To measure: in the next export compare position and click rate of these 131 pages with the entries of the same band
  that were not deepened (the 19 skipped and the 58 without a confirmed article).

## A script that does not arrive (12 Nov 2026)
The user's screenshots showed the home page with its menu but no globe, an empty Daily Quiz and empty Born on This Day
tiles: exactly the page with shared-data.js missing (EMPIRES undefined, the page's one big inline script stops at its
first use). shared-data.js, shared-nav.js and css/ come from the origin on every visit (Cloudflare no-store since 11 Nov),
and the host drops a connection now and then, more so while a deploy reads the whole site. Since then:
- index: the page's script is homeMain(), run by a small loader after it has asked again (in order, up to three
  times, "?again=N") for any of its five files that did not define what it should (the files and versions are read
  from the script tags). The globe and History Now start after the load event or after six seconds, whichever comes
  first (a hanging picture kept the load event from coming). Sections hidden for the scroll reveal are all shown after
  five seconds.
- sw.js (2026-11-13b): fetchAgain asks twice more for a file whose connection failed.
- scripts/tests/home-recovers.js (8 checks). The other hand pages that need shared-data.js (profiles, explorer, quiz,
  faiths, passport, search, compare, race) and every generated page (shared-nav.js, enc-page.js) have no such loader yet.
- The lasting cure is the owner's: the Cloudflare purge secrets, so that these files can be kept at the edge again.

## Escapes showing, and the home page's alignment (12 Nov 2026)
- The daily quiz printed "Germany's": home-data.js held 72 apostrophes and an ampersand escaped twice in the
  profile puzzles (49 clue texts, from the old make-home-data). scripts/tools/escape-check.js [--fix] evaluates every
  data file as the pages do and lists strings that would show a backslash-u code, an entity escaped twice or a
  quoted quote; only home-data.js had any (home-data.js?v=31). Run it after a tool writes a data file.
- Home page: the On This Day picture keeps a 4:3 box and fills its row (.home-section .tih-strip-pic: a tall portrait
  had set the row's height and left the two cards beside it empty); the Play buttons of Today's Puzzles stand at the
  foot of their cards (grid-template-rows: auto 1fr auto). The Write keyboard's sign hints take three lines.
- scripts/tools/layout-audit.js at 390/768/1280 in three modes over KINDS and 35 newer pages: what it still lists is by
  design (a country's folded timeline under its fade, the Write keys scrolling behind their action row, /race's
  screen-reader label).
- The user also asked to fix "misattribution errors" without an example: namesake-check.js text|country|seats lists
  only what was read on 9 Nov. Ask which page when it comes up again.

## Plainer prose (a copy-edit round, 12 Nov 2026; it has no release note and gets none)
- **Measuring:** scripts/tools/style-audit.js [--list=<source>] [--top=N] [--tsv=file] counts stock phrases (TELLS: testament
  to, tapestry, pivotal, played a … role, stands as, paired dashes, "remarkable" and its kin …) per 1,000 words in every
  kind of text. Before: the 94 empire profiles 4.69 (the oldest texts: grand openings, paired dashes, "The fundamental
  cause was structural:"), everything else 1.1 or less. After: empires 0.66, nearly all of it "one of the largest", which
  is a claim of fact and stays. "legendary", "the Magnificent", real tapestries, foster children, inscriptions that boast,
  UNESCO's "cultural landscape" and the Communist party's "leading role" are literal, not tells.
- **The 94 empire profiles rewritten** (sections, summary, teaser, takeaways, did-you-know): scripts/style/STYLE-GUIDE.md,
  pack.js make|apply (in/<slug>.json with the names the page links, out/<slug>.json; apply finds each field as it stands
  in empire-profiles.js, empire-glance.js and shared-data.js), check.js (every number and proper name kept and none
  added, quotations and link names unchanged, the same paragraphs and tags, length 75-105%, no dash as punctuation, no
  stock phrase). Twelve writers; 711 fields changed; scripts/style/links-kept.js compared every regenerated page's gold
  links with the committed page (1 lost, 3 gained in 315 pages; those four profiles rescanned).
- **Single sentences elsewhere:** lines.js make|check|apply with LINES-GUIDE.md: 776 texts with a stock phrase (280
  entries, 302 fields of the other profiles, 146 state-history fields, 30 day events, 18 songs), only the sentence with
  the phrase reworded, 664 changed and 112 left as literal. Entry changes are "fixes" rows of added-entries.json (a fix
  whose new text the entry's line already holds is skipped by apply-added-entries.ps1, so such a fix is written as the
  whole description) and the preview cards are patched.
- **Essays 01 and 02** (May 2026) restyled section by section (essays-apply.js): the staccato sentences, rhetorical
  questions and aphoristic closers became ordinary exposition; arguments, examples and links unchanged.
- **The explorer's point notes:** note-dashes.js turned the dash of 527 notes into a comma, colon or semicolon; four
  sentences citing Grokipedia were removed (point-descs.js?v=5). The notes still name Britannica, EBSCO, Wikipedia and
  New World Encyclopedia in running text: a later round could move those into a sources line.
- /community's form messages, the home newsletter line and /start's Saved line lost their dashes. Page titles keep
  " — The Epoch Institute".
- Not done: the 413 state profiles and other kinds beyond their flagged sentences (rates 0.2-0.6), "one of the most"
  where it is praise and not a measure (about 950 entries: each needs reading), essays 03-05's few phrases.

## Release-note dates, search snippets and a crawl (12 Nov 2026)
- **Only features are announced (17 Nov 2026; the user: "the slightest changes do not get reported, or if they do, in
  generalized terms … describe a bit if new features are added … major additions can be reported").** whats-new.tsv has a
  fifth column, kind: feature (a new page, tool, game, kind of profile or a major addition: shown in full on /new, in the
  feed and in "New here") | minor (content added to or improved in what exists: a batch of entries, pictures, dates,
  translations, links, game puzzles) | fix (corrections, bug fixes). Minor and fix notes are folded into one quiet line per
  week on /new ("Smaller changes: content additions and improvements across the site; corrections and bug fixes."), never
  in the feed or "New here" (make-now.js). The new-pages section of /new shows counts by section, no list of single pages.
  A wave of the entry campaign updates the count in its one feature note; it gets no note of its own.
- **Additions only, one line each (12 Dec 2026; the owner: "just phrase things like addition of profiles or entries. things like
  that. nothing more", with a new game or section counting as an addition).** This replaces the paragraph above. Every note
  of scripts/whats-new.tsv is one plain line of what was added ("114 myth profiles added: Myths and Conspiracies", "True or
  False?, a daily game, added", "72 state pages expanded"), with an empty summary, one link (the thing added) and kind feature.
  Looks, tools, redesigns, fixes and links get no note at all, and /new has no weekly "Smaller changes" line. The 158 notes were
  rewritten so (122 kept). /new, whats-new.xml, "New here" and the newsletter read the same file.
- **Release notes carry their real day.** The notes of 11-12 Nov had each been dated the day after the one before and ran
  to 27 November, which "New here" (home, /now, /new, whats-new.xml) showed. scripts/tools/whats-new-dates.js [--write]
  sets a note dated after today to the day its row was first committed; check-site.ps1 fails on a future-dated note.
  The copy-edit round has no note (the user: "don't include this edit as a note").
- **Snippets:** scripts/tools/snippet-audit.js reads every built page's title and description for stock phrases and
  dashes as punctuation (after the copy-edit: none but literal uses). scripts/tools/title-audit.js fails on a title with
  an unclosed bracket or ending in punctuation: eight entry titles took such a label from Wikidata's description
  ("King of Qi (", "Scottish philosopher and historian;"), now trimmed where the builder picks the label. A song entry's
  description gives the song's date only up to its first bracket or semicolon (eight carried an editor's note there).
  /games' and /about's descriptions rewritten (the first still said twelve games); /research's title fits 70 characters.
  Google shows the new texts as it re-crawls; Search Console's Request indexing hurries a page.
- **Essay 01's picture** is the Behistun Inscription (picture: line, as every other essay); the square poster it had
  as a cover (images/series-01-cover.jpg, the only cover: line) is deleted. Essay 04's subtitle lost its dashes.
- **Crawl:** crawl-static --strict, crawl-browser (146 desktop, 124 phone, 103 Kids pages), crawl-live (204 addresses),
  seo-audit: nothing failing. Fixed from their lists: three credits left as Commons boilerplate (Cape Cod, Gawilgarh,
  Johan Ferrier), a doubled user name on a ladder picture, "Soldiers are we ," in Amhrán na bhFiann (text-fixes.json),
  empty brackets left round a dropped repeat sign in La Borinqueña (fetch-texts.js now drops the brackets too). What
  crawl-static still lists as stray spacing is the sources' own print (the BnF's "16..-17..", Budge's "land..").
  /feeds/news.json answers 404 on a local server only: the news workflow writes it on the host.
- A JavaScript replacement string holding `$'` or `$&` inserts the text round the match (it once blew up
  build-pages.ps1 during this round): pass a function as the replacement.

## Growth plan (approved 14 Nov 2026: reach, credibility, engagement, visibility)
The owner's choices: about an hour a week of their own time for off-site work (a ready-to-paste pack each Monday in
their Documents\epoch-weekly folder, never in the repository), the site stays anonymous and earns trust by showing its
method, English only. Search position is the lever (click rate 0.6% at positions 7-10, 5-9% at 1-5). Five phases:
unblock and measure; rank higher (deepen by evidence, Questions blocks, hubs, snippets); show the method; bring readers
back (the newsletter sent weekly, /today as the habit, "Was this useful?"); be found elsewhere. Shipped so far:
- **Large previews:** scripts/tools/robots-meta.js [--write] gives every indexable hand page "index, follow,
  max-image-preview:large" (twelve, the home page among them, had no robots meta; generated pages and profiles had it).
- **Events** (shared-nav.js, with consent only; /privacy lists them): next_read_click, source_click (a link out of
  main to another site), listen_start, share (sharePoster), game_finish (games.js share(), when a finish card appears;
  games.js?v=21), beside support_click and newsletter_signup.
- **The scoreboard:** scripts/tools/gsc-compare.js <older export> <newer export> [--out=] compares two Search Console
  exports per day (their lengths differ): the site and each kind of page, the entries told in more detail against
  those listed and left short, click rate by position, the pages that rose and fell, new and lost queries. It refuses
  to write its report inside the repository.
- **/method and /corrections** (hand pages; .htaccess, deploy.sh PAGES, split-css HAND, the sitemap list, SEARCH_PAGES,
  the footer, About): scripts/tools/make-method.js writes both from /privacy's head and foot. /method ("How the
  Institute works") holds the editorial policy; its text lives in the tool. /corrections lists every correction of
  fact from the records already kept: the FACT lines of profile-changes.md (folded per profile), the "fixes" of
  added-entries.json (not the plain-wording edits, told apart by scripts/style/lines) and its "nopicture" rows:
  774 on 14 Nov 2026. Re-run the tool after a correction is recorded.
- 14 Nov 2026: the owner set the repository secrets CLOUDFLARE_API_TOKEN (a token for Cache Purge on this zone only)
  and CLOUDFLARE_ZONE_ID, so every deploy now purges Cloudflare (the step "Purge Cloudflare's copies").
- **V1, pages at the edge (14 Nov 2026):** the owner made the Cache Rule "Pages at the edge" (everything but send.php,
  /feeds/, sw.js and offline.html eligible, edge TTL 4 hours ignoring cache-control, browser TTL as the origin says,
  status codes 400-599 not cached), and the shared files and css/ went from "no-store" to
  Cloudflare-CDN-Cache-Control max-age=14400 (root .htaccess, css/.htaccess). Checked from outside: pages HIT on the
  second request, the four exclusions DYNAMIC or revalidated, a 404 never served from the copy. First visit from
  Europe (live-speed.js --net=none, five pages): first byte 0.87-1.10 s to 0.07-0.10 s, first paint 1.5-2.3 s to
  0.54-1.14 s. A page nobody opened since the last deploy or for four hours still makes the trip to Singapore once.
  Anything written to the host without a deploy must sit under /feeds/ (the daily feed, news.json and its pictures) or
  it stays stale for up to four hours.
- **The host's bot check kept at the edge (15 Nov 2026):** the user could open no page: Cloudflare served the host's
  "One moment, please... your request is being verified" page (status 200, Cache-Control private, no-store) as /profiles,
  /games and /about to everyone, since the rule ignored cache-control. The host had challenged this PC after a wait
  loop asked it for a page every 30 seconds with a new query string each time. Now every extensionless file sends
  Cloudflare-CDN-Cache-Control max-age=14400 (root .htaccess) and the rule's edge TTL must be "Use cache-control header
  if present, bypass cache if not" (docs/CLOUDFLARE.md; the owner's switch). NEVER poll the live site in a loop or with
  cache-busting query strings: one request at a time, minutes apart; to see whether a deploy is live, ask once.
- **A page and its files are of one deploy (15 Nov 2026; the user: "every time you push something, the homepage gets
  messed up, I have to clear cache"):** the unversioned files (shared.css, css/, shared-nav.js, shared-data.js,
  enc-page.js …) went out with "max-age=600, stale-while-revalidate=86400" and sw.js served its kept copy first, so
  after a deploy a new page was drawn with the old stylesheet and scripts for two or three visits. Now they are
  Cache-Control "no-cache" (a 304 from Cloudflare each use; the edge still keeps them four hours and is purged by the
  deploy) and sw.js (2026-11-15a) asks the network first for them with cache: 'no-cache', the kept copy only after 3 s
  or offline; it also never keeps a page sent "private" or "no-store" (the host's bot check). sw-test.js checks that a
  changed stylesheet shows on the next load. This replaces the "10 minutes" described under Caching above. Never
  stale-while-revalidate for these files again, in headers or in the service worker.
- **C1, Sources on entries (14 Nov 2026):** scripts/tools/entry-sources.js [--export=<Search Console export>] [--more]
  [slugs] reads the wikitext of an entry's confirmed article (cached in %LOCALAPPDATA%epoch-toolsefs-cache, one
  request every 2 s) and keeps up to five works the article lists (Bibliography, Sources, Works cited, Further reading:
  k "b") or, failing that, cites in its notes outside the sections on fiction and popular culture (k "c"): an author,
  a title, a publisher and a year, no chapters or journal articles, and ONLY scholarly publishers (the SCHOLARLY list:
  a first pass printed four novels from Jahangir's bibliography). scripts/entry-sources.json {slug: {t, d, k, w}};
  build-pages.ps1 () writes section.enc-src#sources in place of the "Read further" line (hidden in Kids mode)
  and adds the works to the Article's JSON-LD "citation". First round: the entries of the 14 Nov export and the 131
  told in more detail: 418 entries, 278 with works, 689 works. The other 26,000 confirmed entries keep "Read further".
  Second round the same day: the best-known entries not yet done (search weight 5 and up, the highest first: 588 with
  a confirmed article), 1,006 in the file. Reading the sample showed a long article's list runs from A and its first
  five works may be about anything the article touches (Afghanistan's began with an encyclopedia of American
  folklore, the Song dynasty's with a book on the Tang, Aristotle's with Aesop): a work is now kept only when its
  title holds a word of the entry's name or other names (first five letters; generic words such as battle, empire,
  river left out); where no title does, a person's or event's listed works are kept and a place, people or idea gets
  none. 587 entries with works, 1,601 works. --again re-applies the rules to every entry of the file from the cache.
  Wikipedia throttles the wikitext fetch after bursts of other requests; left alone it reads about 30 a minute.
- **V5 (a Questions block) dropped, 14 Nov 2026:** of the 1,000 most-shown queries of the 14 Nov export, those that
  begin with what, when, who, where, why or how are 0.07% of the impressions (221 of 315,852). Readers search by
  name. Do not build question blocks without new evidence.
- **C4, the known disagreements (14 Nov 2026):** the writers' notes of the first deepening round
  (scripts/entries/more1/out/*.json "notes") list where an article disagrees with its entry; each was read against a
  second source (Wikidata's referenced values, other articles and language editions of Wikipedia). Corrected:
  Sepúlveda born 1490, not 1494 (his article and Wikidata's preferred value with four references); Altan Khan's birth
  marked "c. 1507" (1507 on Wikidata and German Wikipedia, 2 January 1508 on the English and Chinese); Jimena Díaz
  "took her husband's body" to Cardeña became "She and the Cid were buried" there (the article treats her stay as the
  monastery's legend). The entry stands: the Sandžak garrison left in 1908 (the Sanjak of Novi Pazar article, against
  its sister article's lead), the Bahubali statue "around 983" (the statue's own article), Liu Bei, Yusuf Adil Shah,
  Nuno da Cunha, the Palk Strait and Cudjoe (no contradiction, or the entry's wording is the broader one). Open: Gorgan
  (its article says medieval Gurgan was another place; no second source read yet). Date corrections of people go in
  person-dates.tsv AND as a "fixes" row of added-entries.json, so /corrections lists them.
- **C5, begun:** CITATION.cff at the repository's root (version 2026.11, CC BY 4.0, the Institute as author; not
  deployed). DOIs wait for the owner's deposits (Zenodo, Kaggle).
- **E3, "Was this page useful?" (14 Nov 2026):** shared-nav.js puts .page-useful (Yes / No) at the foot of entries,
  profiles of every kind and state pages, after idle, above Next to read; never in Kids mode or print; one answer a
  page (localStorage epoch-useful, 300 pages). It posts kind=feedback, useful, page to send.php, which appends the
  time, page and answer to feedback/<year-month>.tsv in the private folder: never mailed, outside the mail limits, 30
  a day from one sender, nothing about the reader (docs/MAIL.md; /privacy says so). With consent also the event
  page_useful. "No" links the correction form. scripts/tests/page-useful.js, and a check in tests/mail.js.
- **E1/E2, "Come back tomorrow" on /today (14 Nov 2026):** section#td-keep (make-today.js markup, today.js), hidden
  until it has something to show and never in Kids mode: the newsletter form (data-nl="today") for a reader not signed
  up, and from the second day with a visit (epoch-visits) a home-screen line: a button calling the browser's own
  install prompt where beforeinstallprompt fires (Chrome, Edge; event install_prompt), the Share menu's steps on
  iPhones and iPads; not when already installed. manifest.json has shortcuts to /today and /games. The newsletter
  itself is still the owner's to send each week (docs/NEWSLETTER.md): the form promises a weekly email.
- **Quotations, set right (14 Nov 2026; the user: "it shows 0 quotations … why did you skip Jesus and Muhammad"):**
  /encyclopedia/quotations had said "0 quotations from 1 people" since it shipped: the hub's loop variable $qbY was
  $QBY itself (PowerShell names ignore case) and overwrote the table; now $qbYr. Jesus had been there all along (six
  quotations). Muhammad, the Buddha, Laozi and Moses were missing because the pool was gathered for Who Said It?,
  which needs a portrait and dates. scripts/quote-sources-words.tsv (same columns) holds words shown only on the
  speakers' entries and the hub, imported by fetch-quotes.ps1 -Words into data/quotes-words.json (build input, not
  deployed; the picture rule is waived): Muhammad's sayings from Lane-Poole's Table-Talk of 1882 (hadith; never the
  Qur'an as his words), the Dhammapada (Max Müller 1881), the Tao Te Ching (Legge 1891), Deuteronomy (KJV), each
  with a note on how the words reach us. An undated speaker stands first in the ancient world. The games never read
  that file. scripts/tests/quotations.js checks the hub's counts against the data. Guru Nanak's Japji (Macauliffe 1909, Wikisource) joined them the same day; lines holding "Nanak" or "Guru"
  are refused by the import's own-name rule. Still without: Zoroaster (Mills's Gathas on Wikisource have no text layer),
  Mahavira (no edition looked for yet), Paul (no entry).
- **V6, the wars hub (15 Nov 2026):** /encyclopedia/wars (build-pages.ps1 "Wars", names start with warh): every entry
  tagged war with years, by region and oldest first, each with the count of its battles, sieges and treaties ($KIDS)
  and its own picture, else its best-known battle's. Region: PersonRegion, else the region of most of the entries its
  description links and of its battles when one leads clearly, else "Across regions" (the first build left 224 of 571
  there). The description links exist only in full builds, so a -SkipEntries build keeps the page. War entries and
  what belongs to a war link it in their meta line ("All wars"); footer (Collections), search, llms.txt, the pages
  sitemap. Next hubs by the same pattern, if the export shows them shown and not clicked: treaties, capitals.
- **C1, the rest:** entry-sources.js --list=<file of slugs> for a long run (weight 4 and up started 14 Nov, about
  8,000 candidates); it saves through a temporary file, so a build may run meanwhile. Finished 15 Nov 2026: 8,340
  entries in the file, 3,933 with works (9,518 works). The rest followed on 24-25 Nov 2026 (18,959 entries, about 31 hours at ten to thirty a minute):
  27,266 entries in the file, 9,683 with works (21,783 works). An entry in the file without works still gets the
  Sources section naming its article.
- Still to come, in the plan's order: V4, V6, V7, C1 for the remaining entries, C5 DOIs, C6 coverage report (not
  under /method/: that is a file; done as the table of /method#coverage, make-method.js), C7, E1, E2, E4, E5, R1-R5.

## Site round of 16 Nov 2026 (plan file: level layout, past games, every entry in full, more of everything, verified)
The user: "check the whole website; fix alignment issues, they should look on level; make a separate path to access past
games; expand the texts of all entries; expand the database overall; verify the data; other beautification". Answers: ALL
entries with a confirmed article (about 26,600) told in more detail, in waves; every wing grown; past games as a calendar.
- **Level pass (A):** layout-audit.js gained LEVEL lines (items of one grid or flex row a few pixels off each other;
  cards of a row whose headings or last lines stand at different heights; most of what it lists is columns of unequal
  content, so read it, do not chase zero) and lib.js KINDS the newer kinds of page. Tall screenshots are taken with the
  scratchpad's snap.js (consent answered, reveals shown; paths from Git Bash need MSYS_NO_PATHCONV=1). Fixed in the
  "Level pass" block of shared.css (before Looks): the home hero is as wide as the sections under it (1100 px; 16 px
  sides on phones), the globe's caption stands right under its square, the On This Day picture is as tall as its row, the
  Song of the Day's play button sits inside the card, Born on This Day's tiles fill the row; on profiles the title's rule
  and the facts reach the right edge, the emblem stands level with the title, At a glance and Did you know? are one height.
- **Past games (B):** /past-games (hand page, noindex; scripts/tools/make-past-games.js writes it from /weekly's head:
  re-run it when the head snippets change; .htaccess, deploy.sh PAGES, split-css HAND, SEARCH_PAGES, Play menu, footer,
  lobby, /weekly, /today): pick one of the eight daily games, then a day of its calendar (Monday first, newest month
  first; a played day shows its result from epoch-games, as /weekly reads it). A day opens /games#<game>-<n>
  (#first-daily-9, #conn-12, #cross-3, #said-5, #songq-2, #six-4, #cipher-1, #line-1): games.js openHash puts the number
  in WANT[game] and each game deals through pastFirst(game, picker, today's number, load), also from its own "earlier
  puzzles" picker; EARLIER[game] lets the plain address go back to today's. An earlier puzzle is now KEPT under its own
  number like today's (it was "practice", never saved), so the calendar, My Week and My Passport see it; only today's
  counts for a run of days. The Daily Ten deals DDAY (today or the day asked for). The daily quiz is not in the archive:
  it keeps only today's round and a previewed day (?quizday=) would overwrite it. games.js?v=22;
  scripts/tests/past-games.js (41 checks).

- **Every entry told in more detail (C, the campaign; started 16 Nov 2026):**
  - **Store:** scripts/entry-more/<first character>.json (scripts/entries/more-store.js readAll / merge; the builder reads
    the folder; the first round's entry-more.json was moved in). Every reader of the texts goes through more-store.js.
  - **Ledger:** scripts/entries/more-ledger.tsv (more-list.js ledger): the 26,587 entries with a confirmed article, best
    known first, state done / thin (article under 250 words, a writer's skip, or a LIVING person) / held / open.
  - **Articles:** scripts/entries/fetch-html.js <list> <dir> saves them as text from Wikipedia's REST HTML endpoint into
    %LOCALAPPDATA%\epoch-tools\more-wp (the action API's whole-article extracts are limited to about one a minute; the
    REST endpoint answers 429 with Retry-After too once three downloads run at once: about eight articles a minute in
    all, so the whole set takes about two days). more-list.js fetch <n> prints the next list.
  - **A wave:** more-list.js wave <dir> <n> --batch=20 makes a working folder OUTSIDE the repository
    (%LOCALAPPDATA%\epoch-tools\more-waves\wNN: list.tsv, batch-N.tsv, desc/, wp/, out/); a long article is given as its
    lead and the opening of each section (3,500 words at most), and the checks compare with that same copy. One writer
    agent per batch of 20 (about five minutes and 350,000 tokens each) with MORE-GUIDE.md, checking its own batch with
    check-more.js <dir> --batch=batch-N.tsv until clean. Then check-more.js <dir> --write --clean (only texts with no
    flag are gathered; the rest go to held.tsv), more-list.js close <dir>, a full build, more-links.js.
  - **Rules the pilot wave taught (in MORE-GUIDE.md):** this is a history site: no assessment of present governments or
    leaders, no indices or rankings, nothing "as of", no events of the last ten years beyond a bare dated fact; "The
    place today" is two to four sentences of lasting facts; living people get no longer text (the pilot had written
    Trump and Obama with a "Death and legacy" section: removed); a writer edits only its own batch's files (one ran a
    fixer over the whole out folder and cut other writers' sentences at decimal points). check-more.js flags
    present-day judgements, rankings and more than two years after 2015.
  - **A page never contradicts itself (16 Nov):** Wikipedia's article on the Anglo-Saxons had Augustine landing in 595;
    the entry's 597 was right, and the writer had followed the article. Where an article and the entry (or the article
    and itself) disagree, the longer text leaves the point out and the notes keep both versions (MORE-WRITER.md, the
    writers' standing brief; a writer's prompt only names the wave folder and batch). An editing pass over the first
    five waves took 96 such points out of about 990 texts. The writers' notes are kept in scripts/entries/more-notes/
    <wave>.tsv ("EDITOR: removed disputed …" lines are the disagreements): the list to work through in the data check,
    since some of them are the ENTRY's mistake (Christiansborg built by Swedes or Danes; Florida ceded 1819 or 1821).
    scripts/entries/more-mismatch.tsv lists entries whose confirmed article is another subject (the river Aisne and the
    department, Quebec City and the province, the Swahili people and the language, French Louisiana and the state,
    the Ellice Islands and Tuvalu): to go into entry-wikidata-manual.tsv.
  - **Also learnt:** the checker flags a text that speaks of its source ("the article describes …": 43 of the first 300
    did); the excerpt gives the opening of every section and sub-section (4,500 words; it had dropped most of a long
    History); about one text in a hundred is held by the checks and stays short; a build that is stopped must have its
    powershell process stopped too.
  - **Done:** more1 (131, 12 Nov), w01-w05 (885: countries, capitals, the best-known people, then A-B of the next
    rank). 1,016 entries on 16 Nov; w06-w32 by 17 Nov (8,815 entries, a third of the 26,587).
  - **Gathering a wave (since w10):** `more-list.js notes <dir>` writes the writers' notes to more-notes/<wave>.tsv. Dropped
    by hand at gather (`--drop=`): mismatched subjects and texts padded from thin articles (weather figures, notable
    residents). Recent subjects are NOT dropped (the user, 17 Nov 2026: "history is history"): the 23 texts held or
    dropped until then for being recent (AUKUS, the Abraham Accords, the Houthi movement, Syriza, Brexit, HTS, the
    Yemeni civil war, El Fasher's siege …) were gathered again, and the checker's "years after 2015" hold is gone.
    Still out: verdicts on present governments, rankings, "as of", and longer texts for living people.
    check-more.js also flags what the strict crawl stops on (a bare "undefined", doubled punctuation) and takes "In
    office" (presidents, party leaders: "Reign" is for monarchs) and "Legacy" (where no death is told).
  - **Wrong articles (E1, 17 Nov):** writers list in scripts/entries/more-mismatch.tsv the entries whose confirmed
    article is another subject (a river linked to its department, Quebec City to the province, the Swahili people to
    the language). The "pic" rule had confirmed them, so their pictures were often the namesake's too. 31 now point at
    their own article (entry-wikidata-manual.tsv, written into entry-wikidata.tsv), 17 have a picture chosen by eye
    (scripts/entries/e1: list.tsv, cands.json; "pictures" rows), 5 lost theirs ("nopicture"), and 16 lost the works
    entry-sources.js had read from the wrong article. Left: hill-fort, corruption, deforestation, protective-tariff,
    latin-christendom, north-china (general articles for entries that name one case), first-geneva-convention and
    corinthia (the article covers the subject only in part). A rewrite of added-entries.json must insert rows as text:
    JSON.stringify re-formats the one-line "fixes" rows of the plain-prose round.

## Roadmap (not built yet)
Found while building the social ladders (30 Oct 2026), not done yet:
- (Done 7 Nov 2026) The ladders' MISSING lines: entries written (A7 waves 3-4 and a7m), then 327 of them put on their
  ranks' terms and people lines (the rank whose own words name them; people only as members of the rank, a ruler
  only on the ruler's rank), and the names that now have an entry taken out of MISSING (553 of 777). What is left there has
  no entry yet, or only a namesake (mehu, jige, otrok, Halayudha, the maroon palenque, the Yuan minister Sangha, Nandi):
  167 names, mostly rank words of their own language (bandaka, horon, sajal, nkwansrafo …) that have no English article.
  Wave b1 (8 Nov 2026): scripts/entries/resolve-titles.js searched Wikipedia for all 224 (Wikipedia throttled it to an
  hour and a half); 61 titles chosen, of which 25 already had entries under another spelling (Bukhtishu, Hydarnes, the
  Satire of the Trades, Chungin, Russkaya Pravda …) and 34 became entries (the kpojito, the paroikoi, Sesshō and Kampaku,
  ryōmin and senmin, the propiska, the Soviet special settlements, coartación, Gracias al Sacar, sati, the Yakoyaner,
  Li Zhi the philosopher, Allahverdi Khan the Safavid general …; five stubs left out); "Allahverdi Khan" had linked the
  Nawab of Bengal (alivardi-khan): the name was dropped from his row, and the Kingdom of Lar's state text and
  data/enc-states.json moved to the new entry. "Kallar", "Li Zhi", "Three Sisters", "bard" and "clan mother" get no
  pattern (namesakes: the 9th-century minister, the Tang emperor Gaozong, Irish rivers, Shakespeare, other peoples'
  clan mothers). 48 placed on ranks, 57 names out of MISSING. Ancient Greek and Ottoman Turkish exclude the Demotic
  script (their "Demotic" is Greek).
- The 185 entries added on 31 Oct 2026 (the inventions tree and the rank terms): the profiles were scanned for them on
  4 Nov 2026 (scripts/kinds/link-scan.js --entries over every kind, the 104 that had patterns and no profile mention):
  no profile names any of them, so nothing changed. The state texts were relinked on 4 Nov 2026 (C2:
  scripts/kinds/relink-states.js --entries=<slugs> [--report] [--write]: generator.html's linkify rules over every row, so a new
  short name never links inside an older, longer one; only links to the given entries are added, first mention per
  field; namesakes kept out by scripts/kinds/state-link-exclusions.tsv, e.g. "fief" on Chinese and Japanese states;
  data/enc-states.json counts kept in step): 463 links in 390 states for the entries of scripts/added-entries.json
  (chiefdom 141, fief 54, the Bolsheviks, forms of government, cacique, zamindar, Mycenaean and Maya sites …).
  "cannon" moved from Field artillery to the Cannon entry the same day (drop + pattern in added-entries.json, the 8 state
  links moved, every profile rescanned for both entries: 19 profiles now link Cannon).
- Generic link names still linking one thing everywhere, handled on the ladders by nolink: "printing" (the printing
  press, also for Song woodblock and movable type), "slave trade" (the Atlantic slave trade, also for Viking and Maya
  trades), "magnates" (Polish-Lithuanian), "Mahdi" (the messianic figure, also the caliph al-Mahdi). "Gao" was
  handled on 6 Nov 2026: the bare name is a profile-only form on the six profiles where it is the Malian city, the
  pattern elsewhere is "Gao, Mali", and the state texts' Chinese Gao were unlinked.
30 Nov 2026: performances for 20 of the 39 songs that had none (anthems sung by choirs on their own channels, Topic
releases, the Longest Johns' Wellerman, Pedro Infante's Las Mañanitas, Rachid Taha's Ya Rayah; the Marcha Real by a
band, as it has no words). Still without, on purpose: the ancient texts, the Ghost Dance songs, the Horst-Wessel-Lied
and the regime songs with only re-uploads; and All Hail, Liberia, Hail (no fitting channel). A -SkipEntries build does
not rewrite the song pages: a new performance needs a full build. The 32 missing words were looked at again (The
Wearing of the Green stands inside a score on Wikisource, King's Enuma Elish is no text there) and stay missing.
Songs in History, not yet: the words of the public-domain songs without a free edition (make-data.js GAPS, 39: Dle
Yaman, Tizita, the Hanuman Chalisa, the Delphic hymns …). Done since: the "Songs in history" chips on the profiles
(scripts/song-links.js), "Songs from here" on the country histories, entries for the songs, posters of their own (7 Nov
2026: make-posters.js songs, song-<slug>.jpg: the title, its own name and date, up to four lines of the printed words
with the English beside them (never a withheld song's or one under a caution note), else the kid line; five staff
lines and the song's own name in its script, large and faint, at the right, no drawn melody; types, languages and region
as chips; a long name is drawn faint only up to 8 characters), and the words of Ninkasi and the Kesh Temple Hymn (ETCSL).
(Done 7 Nov 2026) Yoruba religion has section pictures in five sections now, from the orisha entries of wave a7y.
279 people of the encyclopedia still have no dates (8 Nov 2026: 147 dated from their own descriptions, 12 Nov: 41 more by decade or century, 30 Nov: 24 more by a century written in words; legendary and biblical figures, and people whose Wikidata dates are
missing or doubtful; scratchpad r6/dates-decisions.tsv): an undated person is on no century or people page and in no
year's births and deaths.
Found in the R9 checks (29 Oct 2026), not fixed yet:
- (Done 4 Nov 2026, A7 wave 4: 67 events dated, see "Encyclopedia") The rest of the 111 undated events are concepts,
  festivals, legendary events or ones whose article gives no year.
- (Done 6 Nov 2026, C1) The state and empire profiles' links audited and their mention lists rewritten from the pages.
  scripts/tools/link-audit.js <joined link-scan report> caps|forms|period|years lists, for reading by eye, the links whose text
  stands next to another capitalised word (a name inside a longer name: "Gran Colombia" linked Esztergom, "El Salvador"
  the Brazilian city, "Hindu Kush" Hinduism, "Ras Shamra" the Ethiopian title), the profile-only forms, and the people
  linked far outside the profile's years (the forms had handed bare regnal names to namesakes: "Louis IX" the Duke of
  Bavaria on Saint Louis's France, "William IX" the Elector of Hesse on Aquitaine, "Abu Bakr" a 13th-century namesake
  on the Rashidun Caliphate, "Pelagius" the king of Asturias on Roman Britain). 1,402 groups and 800 person links were
  read; 188 profile/entry pairs went into kinds/link-exclusions.tsv (each line says what the text really meant),
  three right forms were added (added-entries.json "forms": the caliph Abu Bakr, Abu Bakr of Adal, Louis IX of France),
  names wrong more often than right were dropped site-wide ("Gran" for Esztergom, "viceroy" for the Viceroy of India,
  "I Ching" for the monk Yijing, "Samo", which the plural rule let match "Samos": the new Samos entry now claims it, and
  "Latin American" goes to Latin America), the state texts unlinked to match (54 links) and data/enc-states.json
  recounted for those entries. Then link-scan.js --write over every profile of every kind, five at a time, so each
  page's links and the recorded mentions agree. A person namesake linked inside a profile's own years can still slip
  through the period test; the years mode catches those with a year written beside the link ("Charles III" had linked
  the Prince of Monaco on the United Kingdom, "Afonso I" the King of Kongo on Portugal, "Charles VII" the emperor on
  France: 22 exclusions and 18 right forms). The other kinds' 607 caps groups were read the same day (14 exclusions:
  "Tin Hinan", "Ras Shamra", "Ezra Pound", "Möngke Tengri" …).
- (Done 4 Nov 2026, C3: build-pages.ps1 links an entry to its profile, "Full profile: <name> →", from ENC_LINKS.self,
  where it has no plain state page.) Entries of profiled states did not link their profile: make-enc-states.ps1 maps only states without one, and
  data/enc-states.json was not re-run after R8, so the Kingdom of Zimbabwe and Purépecha entries still have the link a
  re-run would drop. Map profiled states too and name the link "Full profile".
- (Done 29 Oct 2026) Kids mode: a long fact in the facts box of a religion, language, culture or movement profile
  changed its line count when Nunito replaced 'Nunito Fallback', and everything below jumped (38 of 192 page and width
  pairs; /movement/renaissance-humanism at desktop: CLS 0.138). The head snippet now preloads the Kids fonts: CLS 0 on
  the 25 pages that jumped, at desktop and phone. Kids pages still fetch the two static normal-font preloads they do not
  use (73 KB): moving those into the snippet too would spare them.

## Homepage and site search
- Home (index): two-column hero (h1, search, the world in 1000 CE map from the builder, replaced after load and an idle
  moment by a slowly turning globe drawn by /home-globe.js (?v= in index's GLOBE_JS) IN A WORKER on an OffscreenCanvas
  (canvas.transferControlToOffscreen; the worker imports /d3-geo.js and maps/globe-land.js itself), so the page stays
  free while it turns: on a slowed phone each frame on the page had been a long task (60 in 6 s, 2.8 s of blocking; now
  2 and 0.16 s). Without OffscreenCanvas (Safari before 16.4) the same file draws on the page. Coasts thinned to about
  0.3°, 30 frames a second (15 on touch screens, at 1.5x at most; the sphere's glow and rim drawn once), colours read
  on the page and posted again on a theme or Kids change, turning only while on screen and the tab is shown (the page
  posts that too); the canvas is shown once the worker has drawn ('ready'); the still map stays under reduced motion or
  Save-Data; a head script sets html.home-globe-on with the
  same tests, so the link keeps the globe's 25:14 box from the first paint and nothing moves when it swaps; the canvas's
  [hidden] must win over .home-map canvas, which once showed an empty box under the map). If the worker cannot get its
  files (they come cold from the host after every deploy's purge) it retries, then posts 'fail'; the page then draws the
  globe itself on a fresh canvas (also after an error or 20 s of silence), and with no files at all the flat map stays
  and it tries again when the line or the tab comes back (scripts/tests/home-globe.js).
  **Picture-first since 21 Nov 2026** (the user: the site was overwhelming; "most people would prefer looking through
  things they want to see before actually thinking of delving deeper"; no visitor-mode switch): the hero has four doors
  by what the visitor wants (.hero-doors: Look around → /discover, Follow a story → /paths/, Play → /games, Look
  something up → /encyclopedia/; each with two small links, .hd-also) and a row for researchers and teachers
  (.hero-research: open data, method, corrections, Teachers' Corner, About, Explore Everything; /about must stay linked
  here). Then: the first-visit banner (to /discover and /start) or "Continue where you left off"; the season row; Look
  Around (#home-discover: twelve pictures a day from a pool of 84 gentle, pictured cards, build:home-discover written by
  scripts/tools/make-discover.js, drawn by an inline script before the first paint); On This Day (the strip, then Born
  on This Day beside the Song of the Day, .home-today-two); the Daily Quiz beside Today's Puzzles (with a link to
  /past-games); the newsletter. Taken off the home page then: History Now (on /now and /today), Try it yourself, the
  entry of the day, Today's Number, Ways into history, Featured Profiles, the centuries strip, country chips and Reading
  Paths. Their build blocks are written only if their markers are in index (SetBlockIf in build-pages.ps1).
  Sections fade in a little before they reach the screen (IntersectionObserver rootMargin 20% at the bottom). The
  mission paragraph is on About.
- Daily quiz (quiz.js, on index and /quiz): rotates profile → person → event → place → profile → idea → work. Profiles of every kind (title from PROFILE_KINDS), entry puzzles from the encyclopedia with the name masked in the clues. `?quizday=N` previews another day. /quiz adds practice rounds by category with a score and best run.
  An entry puzzle's first clue names the kind (the subtype: "A river", "A siege"…), the dates and the entry's region
  (as the search filter, see /people/: "A battle · 31 BCE · Egypt and North Africa"; the clues of all 197 puzzles
  were read on 29 Oct 2026 and 18 set right in scripts/entry-regions.tsv: Alaska had been in Europe, Aden in
  Sub-Saharan Africa, the Vietnam War in Oceania, Toussaint Louverture in Europe). The result card has Share and, once, the
  newsletter line. Next to it, "Today's challenges" links the Daily Ten, Connections and the Crossword (status from epoch-games).
- `home-data.js` — HOME_QUIZ (profiles + entry puzzles by type), HOME_PICS (one picture per profile for the featured
  cards and the profile puzzles), HOME_ENTRIES (encyclopedia "entry of the day"), HOME_COUNTS. Loaded by `index` and
  `quiz` (bump home-data.js?v= on both). Scratchpad design/make-home-data.ps1; -HomeOnly leaves search-index.js
  alone. HOME_PICS: the automatic pick (the section picture most distinctive to the profile) is replaced by
  scripts/home-pictures.tsv for 169 profiles, chosen by eye on contact sheets in Oct 2026 (the automatic picks had
  given Detroit to New France, Versailles to Ayutthaya and death-camp photographs to Yugoslavia and Nazi Germany):
  `profile, entry slug` ("-" = no picture: Volga Bulgaria, which has none that fits), then options: `hide` keeps a
  profile out of the featured rotation (Nazi Germany), `top=NN` sets where a tall picture is cropped (HOME_PICS
  top, used by the cards and the quiz picture; the cards otherwise use 30%). Check new picks as the cards crop them
  (16:10, cover). The script warns when two profiles get the same picture.
- `search-index.js` — SEARCH_INDEX [slug, name, type, aliases, weight] for the header search (shared-nav.js
  `initSiteSearch`; loaded on first open; "/" or Ctrl+K opens it), then SEARCH_STATES (make-search-states.ps1;
  make-home-data.ps1 keeps that part as it is). weight 0–8 = 1.5 × log2(1 + 2 × profiles mentioning + state
  histories mentioning, from data/enc-states.json) + 1 for a picture; siteSearch adds twice the weight. Match
  scores: exact 100, prefix 80, the words after a leading "Battle of", "Kingdom of" … (SEARCH_LEAD) 90 if they are
  the query, 78 if they start with it, word start 70, every word in any order ("hastings battle") 60, inside 40;
  profiles +20, states +2. So "hastings" gives the Battle of Hastings before Hastings Banda. Since Oct 2026:
  - build-pages.ps1 PACKS the file after make-home-data/make-search-states: a slug that follows from its name (accents
    dropped, lower case, & as "and", other runs of signs "-"; only names plain ASCII without their accents) is written
    0 and the line after the list restores it, so every reader of SEARCH_INDEX still sees slugs; rows with a picture end
    in 1 (SEARCH_INDEX[5], SEARCH_STATES[4]; a row the generators wrote short, without aliases or weight, gets "" and 0
    written out so the flag keeps its place). It also writes `search-pages.js` (SEARCH_PAGES [name, address, kind,
    other names]: the tools under plain names ($HANDP), the 190 country histories, centuries ("fifteenth century",
    "1400s"), speeches (with the speaker), paths, essays; SEARCH_YEARS: the years with a page) and stamps both ?v=
    into shared-nav.js (SEARCH_INDEX_SRC, SEARCH_PAGES_SRC): never bump them by hand.
  - shared-nav.js folds every name once (searchPrep; it was redone on each key press, 200-350 ms on a phone); the
    dropdown waits 80 ms after typing. SEARCH_SYN: other names typed for the same thing (ww2, czar, mogul, peking,
    aya sofya, karl der grosse, ussr …; each checked to reach an existing entry or profile; aliases already in the
    index are not repeated). Fewer than 5 matches: close spellings (searchFuzzy: one edit for words of 4-6 letters,
    two from 7 — "ghengis" — first letter fixed), shown with "Did you mean …?" (didYouMean on the result array, also
    on /search). A year ("1066", "480 bce", "ad 800") gives its year page (or the nearest within 25 years) and its
    century first. A profile and the entry of the same name are twins: the dropdown shows the profile with a small
    "Encyclopedia entry" link, /search lists the entry right after it. Results show the 112 px thumbnail, the
    profile's emblem or the kind's glyph; an empty field shows the last 8 searches (localStorage epoch-search-recent).
    Enter opens the first suggestion, but while the index is still on its way it opens /search?q= instead: until
    then the suggestions come from the small page list alone (a quick Enter on "napolean" opened Napoleon's speech,
    not Napoleon; fixed 29 Oct 2026, scratchpad pw/search-enter.js).
  siteSearchAll(q) returns every match (with k: kind, src: 'p'/'P'/'e'/'s'/'g' (site page)/'y' (year) and i: its row);
  siteSearch(q) is its first 12; loadSearchData(cb) loads the index, the pages and (without shared-data.js) the profiles.
- Person regions in the search filters and the quiz (6 Nov 2026): every build sets each person row of search-facets.js to
  PersonRegion (rows matched to the index by order), so the filters follow scripts/entry-regions.tsv; the daily quiz's
  person clues ("A person · dates · region") are rewritten in place by scripts/tools/quiz-person-regions.js [--write]
  (only that clue: the quiz keeps its order), then home-data.js?v= on index and quiz is bumped.
- `/search` (hand page, noindex): every result, 50 a page, kind chips with counts, region and century filters, "with a
  picture"; the address keeps the state (?q=&k=&r=&from=&to=&pic=1&p=). The filters read `search-facets.js`
  (SEARCH_FACETS: one row per SEARCH_INDEX row and per SEARCH_STATES row, [first century, last century (BCE
  negative, 0 undated), region index in REGIONS, picture], with the row counts it was made for; written by
  make-home-data.ps1 every run: century from the builder's Span, region by the people pages' rule (EntryRegion, with
  scripts/entry-regions.tsv), a state's from polities `b`). If the counts no longer match the index the filters do nothing:
  re-run make-home-data after make-search-states. Bump `search-facets.js?v=` (FACETS_SRC in /search) when it changes.
- 404.html: a search field (opens /search) with the broken address's words, "Were you looking for…" (the
  closest profiles, entries and states by word beginnings, so /encyclopedia/battle-of-hastingz still finds it) and
  six destinations.
- Listen (shared-nav.js): a "Listen" button ("Read it to me" in Kids mode) under the title of entries, states,
  profiles of every kind, speeches, day pages, essays and community articles, shown only where speechSynthesis has an
  English voice (Android in-app browsers have none). It reads the title, lede and sections (TYPES: a root and its
  selectors per page kind), never menus, pictures, credits, references or buttons, and nothing hidden (Kids-mode
  folds, a closed full speech). Dates are said in words (r. → reigned, c. → circa, 1066–1087 → 1066 to 1087). Text
  goes out in chunks of up to ~220 characters (Chrome cuts long utterances); Pause cancels and Resume restarts the
  chunk; a passage with another lang gets a voice of that language or one spoken note that it is skipped; the
  paragraph read is outlined (.is-speaking) and followed on screen until the reader scrolls; the player (.listen-bar)
  sits above .path-journey and to-top; pagehide stops it; speed 0.8/1/1.2 in epoch-listen-rate. window.epochListen
  exposes parts/chunks/speakable for tests (scratchpad t-listen.ps1 runs them against a stubbed speechSynthesis).
  Voices (Oct 2026, after "this sounds fake"): the device's English voices are ranked by how natural they sound —
  neural first (Edge's "Online (Natural)", Apple's "Premium"), then Apple's "Enhanced", network voices (Chrome's
  Google voices, localService false), the basic voices, and Apple's novelty and Eloquence voices (Bubbles, Grandpa …)
  only when there is nothing else; en-GB before en-US within a rank. The player's menu (.lb-voice) lists them
  ("Sonia (natural) · UK") and a choice is kept in epoch-listen-voice and applies at once (scratchpad t-voices.ps1:
  Edge, Chrome and Apple voice lists). The voice is still the device's: Edge and Apple's downloaded voices sound
  natural, a phone's basic voice does not.
- Both are generated from encyclopedia-data.js + empire-section-images.js; regenerate them whenever those change.

## Empire pages
- `empire-section-images.js` — SECTION_IMAGES: one picture per profile section (an encyclopedia entry linked in
  that section, with its image and credit). Loaded only by generator.html; rendered as `.profile-section-fig`.
- `empire-facts.js` — EMPIRE_FACTS: capital, founder, predecessor, successor per empire (key-facts box).
  Loaded only by generator.html. The template also builds the table of contents, reading time and
  related/earlier/later empires from EMPIRES (same region, overlapping years).
- `empire-glance.js` — GLANCE: per profile 3 takeaways (t), a 'Did you know?' (dyk) and 5-8 key events (ev: [year text, text]).
  Generator renders 'At a glance', and 'Rise & fall' (SVG from EMPIRES.points with numbered event ticks) + timeline.
- `profile-changes.md` — log of the Oct 2026 fact-check of all 94 profiles (corrections per empire). Not deployed.
- Editing profile text can break encyclopedia matching: entries are found by their exact name or aliases, so keep
  full names (e.g. "the Battle of Mohács", not "at Mohács") or the entry loses its link.

generator.html must produce output identical to the committed empire/* files — edit the template
there rather than editing the 490 pages by hand. To regenerate: open generator.html from a local
server, download empire-pages.zip, extract into empire/, commit and push.

## Encyclopedia previews
`data/enc-preview/<first char>.json` hold preview cards (name, type, dates, two sentences, image) for gold links; shared-nav.js `initEncPreviews` fetches them on hover/focus/first tap. Regenerate after rebuilding encyclopedia-data.js (scratchpad design2/make-previews.ps1 logic: first two sentences, max 280 chars).
Sentences are cut by one rule everywhere (build-pages.ps1 `[EpochBuild.W]::Sentences`, which make-previews.ps1 compiles
from the builder, and shared-nav.js firstSentence for the Kids-mode "In short"): no stop after an abbreviation ("c.",
"St.", "v.", "Jr."), an initial ("W. E. B. Du Bois", "H. V. Evatt") or inside "U.S."; a regnal numeral ("Charles V.
He …") and "D.C." end a sentence. Until 29 Oct 2026 any full stop before a capital did: 177 preview cards ended on
"Robert E." or "B. R.", meta descriptions could, and "Brown v. Board of Education" was "Brown v." in Kids mode.
Scratchpad r9/sent-compare.js checks that the three give the same first sentence for every description.

## Share posters (link previews)
`images/og/*.jpg` (1200x630, ~95 KB) are the pictures Facebook, Messenger, WhatsApp, X and the rest show for a shared
link, drawn by `node scripts/make-posters.js [kinds] [--only=words] [--out=dir]` (Node; Playwright once with
`npm install --prefix scripts playwright-core`, or EPOCH_PW = a folder that has it, which drives the installed Edge on Windows; since Edge 156 closes
Playwright's pipe at start-up, the script then starts Edge with a debugging port and connects over CDP): it serves the repository, opens scripts/posters/poster.html (the template: render(job) per poster, check()
reports text that overflows) and screenshots each poster, writing only changed files (re-runs are byte-stable; an old
file that will not decode, from a run stopped mid-write, is simply redrawn). Kinds:
profiles `<slug>.jpg` (emblem as a seal on the HOME_PICS picture, dates, teaser, the rise-and-fall curve, or for religions
and languages a gold band for their span on the timeline of recorded history; no emblem for profiles marked `hide` in
home-pictures.tsv; `--dump=jobs.json` writes the jobs without drawing: where Playwright is not installed, scratchpad
kinds/render-posters.ps1 draws them through the same poster.html in headless Edge over CDP), days `day-<month>-<day>.jpg` (events and the day's picture, a
calendar plate when there is none), countries `country-<slug>.jpg` and centuries `century-<slug>.jpg` (maps taken
from their pages), speeches `speech-<slug>.jpg` (key passage + portrait; "In substance" for paraphrases), songs `song-<slug>.jpg` (first lines of the words or the kid line, its own name faint behind a staff), paths
`path-<slug>.jpg` (six step pictures, one per Commons file and maps last as in the path strips, + stops), and the sections `page-<name>.jpg` (games, quiz, kids, atlas, profiles,
explorer — the real power curves —, connections, start, encyclopedia, states, today, countries, centuries, speeches,
paths) and `default.jpg` (home and every page without a poster). Pictures carry their credit (licence) line.
Re-draw after changes to the profiles, the day data, a build that changed country/century pages, speeches or paths,
then commit the images. Wiring: profiles and day/country/century pages name their poster already; the builder's
Poster() gives speech, path and the countries/centuries/paths/speeches index pages theirs when the file exists;
hand pages name `page-<name>.jpg` in their og:image/twitter:image metas. Entries and states keep their own picture
(a small "summary" card) or default.jpg. The poster URLs keep their names, so Facebook may show a cached old card
for a link shared before: its Sharing Debugger ("Scrape again") refreshes one.

## Sharing (shared-nav.js) and score posters (share-card.js)
- sharePoster(o) — o: text, url, title, heading (the panel's), image (a poster address, a Blob or a pending
  {p, b}), file. Phones with Web Share and file support get the system share sheet with the picture (the address
  goes inside the text: apps given a picture may drop a url); otherwise, and in in-app browsers without a share
  sheet (Android WebViews), shareSheet(): the picture (press and hold to save; Save the picture on desktop, never
  in in-app browsers, where downloads go nowhere), WhatsApp, Facebook, X, Telegram, Email, Copy (copyText:
  Clipboard API, else execCommand) and the in-app tip. shareThis(text, url, btn) is kept for old callers.
- Any `[data-share-text]` button shares through it; `data-share-img` (fetched on pointerdown/hover/focus by
  warmPoster) adds the picture: speech pages' "Share this quote" sends speech-<slug>.jpg (written by the builder).
  Pages whose og:image is a poster of their own (profiles: in .info-share-row; day, country, century and path
  pages: under the header) get a Share button that sends it.
- scoreCard(spec) loads /share-card.js (SHARE_CARD_SRC in shared-nav.js: bump its ?v= when share-card.js changes)
  and draws a 1080x1350 score poster on a canvas (EpochCard.make): title, big score, unit, stars, and squares (Daily
  Ten), the grid's shape (Crossword: no letters), clue boxes (daily quiz: never the answer), pictures with years (Order the Ages, Which Came First?, Guess the
  Year), emblems (Emblem Pairs), rounds (Globe Hunt), the solved picture (Picture Puzzle), found words (Word Hunt), up to four bars with emblems and values (`bars`: the Rise and Fall Race);
  Kids colours in Kids mode. games.js share() draws it as a finish card appears; quiz.js when its Share button is
  first touched.

## In-app browsers (Instagram, Facebook, Messenger …)
shared-nav.js sets EPOCH_INAPP ({app, os, name} from the user agent; also any Android WebView "; wv)") and
html.in-app. inAppTip(why) says how to open the page in the reader's own browser (the app's ⋯/⋮ menu; on Android also
an intent:// link the apps hand to the system). The share panel above is the share sheet these browsers lack.
Game sound (games.js Sfx): the AudioContext is woken by a silent sample on the first touchend/pointerup/click/key
(Android WebViews and iOS start audio only inside a tap; Globe Hunt's sounds come from timers) and again after the
phone suspended it; on iPhones navigator.audioSession.type = 'playback' (iOS 16.4+, in-app browsers too) so the
ring/silent switch does not mute it ('auto' when sound is switched off). A hint under the switch says when the
browser still keeps the page quiet. Fields are 16px on touch screens (iOS zooms into smaller ones), game boards
have no tap flash or image callout, and the phone menu and the share panel use dvh (in-app toolbars cover 100vh).
Pitfall, fixed Oct 2026: body.page-entering's fade must not keep a transform on <body> (animation fill "forwards"
left translateY(0) there, which made the header, search, Back to top and the share panel scroll with the page):
it uses "backwards".

## Reading paths
`reading-paths.js` (READING_PATHS: themed routes of profiles and encyclopedia entries, each step with a one-line reason) feeds the pages /paths/<slug> and /paths/ (built by build-pages.ps1) and the homepage teaser. Generated from scratchpad design2/paths.json by make-paths.ps1, which validates every profile name and entry slug and slugs profile names as toSlug does (accents dropped). Every reason rests on the stop's own page. 29 Oct 2026: ten more (Voyagers of the Pacific, The Story of Writing, Revolutions in Asia, The First Cities, The Indian Ocean World, Al-Andalus, The Bronze Age Collapse, Decolonisation, The Renaissance, The Cold War; scratchpad r7/new-paths.js, merged by r7/merge-paths.js). 4 Nov 2026 (A11): 24 more, 62 in all (Ideas That Shaped Modern Politics, Forms of Government through History, Abolition and the End of Slavery, Votes for Women, The Living Peoples, Before the State, The Ancient Gods, Faiths of the Persian World, The Ancient Near East, Languages and Their Peoples, Empires of the Sea, The Reformation and Its Wars, Mesoamerica, the Andes, West Africa's Golden Age, East and Southern Africa, The Mongol World, Japan, Korea, Kingdoms of Southeast Asia, The Ottoman Centuries, Russia, Nations Born in the Nineteenth Century, Inventions That Changed the World), written by six agents with scripts/paths/PATHS-GUIDE.md from the stops' own pages (scripts/paths/stop.js prints what a stop's page says) and appended by scripts/paths/make-paths.js, which computes each step's name, picture and label as the old generator did; the agents' files are in scripts/paths/a11/.
Print this path (4 Nov 2026): a button under a path's header (.ws-print, the worksheets' handler in enc-page.js) prints
the path as a booklet: the stops with their reasons and, in print only, the first sentence of each stop's entry (or of a
profile's own entry, ENC_LINKS.self); menus, share, Test yourself and the prev/next links are left out (@media print).

## Present-day states (21 Nov 2026; the user: "missing points and entries for current modern states in the atlas and the encyclopedia")
- **The gap:** the register stopped at many countries' colony, Soviet republic or last kingdom, so 72 present-day
  countries had no state alive today and no dot on the atlas in 2025. Among them were Russia, Japan, Poland, Ukraine,
  both Koreas, Nigeria, most of Africa and the Pacific, and the partly recognised states. Separately, 60 countries had
  no encyclopedia entry.
- **Scope:** the user's choice. The 193 UN members, the two observers, and Kosovo, the Sahrawi Republic, Northern
  Cyprus, Abkhazia, South Ossetia and Transnistria; Taiwan and Somaliland were already in. No dependencies.
- **The check:** scripts/tools/modern-states.js
  - reads Wikidata (P463 Q1065 and the OTHER list; cached in %LOCALAPPDATA%\epoch-tools\modern-states.json,
    --refresh asks again) and writes scripts/modern-states.tsv;
  - lists, per state, a living register node, its placed point, text, picture, entry (or a full profile: a profile's
    subject is not an entry too) and the entry's map point;
  - scripts/modern-states-manual.tsv holds the editor's matches where the items differ (Abkhazia's article is
    another item);
  - `--check` (offline, from the tsv) runs in check-site.ps1, so a present-day state cannot go missing again.
- **Wave ms1, the register (scripts/states/):**
  - ms1/register.js: 77 rows, each starting at independence and linked to the state it followed. Five fill gaps: the
    Polish People's Republic 1947-1989, the Moldavian SSR, the Crown Colony of Malta, Spanish Guinea (1778) and
    Portuguese São Tomé and Príncipe (1470), the last two never on record before.
  - merge-register.js inserts the rows and links into data/polities.json as text and adds the Wikidata items to
    geo-qids.tsv.
  - fetch-geo.ps1 also moves existing points when Wikidata changes (37 had moved): only the new ids' points were kept.
  - The texts were written by eight agents with STATES-GUIDE.md and checked by check-states.js. The editor's changes are
    in ms1/edits.json: the writers kept writing "the article says", which the guide now forbids.
  - merge-texts.js writes the texts and flags; search-rows.js gives the new states their search rows and facets.
  - scripts/entries/pictures.js now takes an SVG (a flag) as the PNG thumbnail Commons renders of it.
- **Wave ms1, the entries:**
  - 60 country entries in the A7 pipeline; patterns in states/ms1/entry-links.json.
  - Names that mean other things link only by their long form: Jordan, Benin, Israel, Niger, Ireland, Samoa and
    Abkhazia.
  - Portugal's row is "Third Portuguese Republic": the bare name stays with the Kingdom of Portugal entry.
  - Belize takes "British Honduras", so that name no longer links Honduras.
  - Points for East Timor, Taiwan, Georgia and Palestine come from their country items' P625
    (entry-coords-manual.tsv).
- **Left as they were:** older gaps the tool lists (Andorra 987-1278, Bangladesh 1956-1971, Belgium 1810-1830,
  Luxembourg 1803-1815, Palestine 1948-1988, Panama 1886-1903, Taiwan 1895-1912, Timor-Leste 1975-2002).
- **Test:** scripts/tests/atlas-today.js.

## Editorial round (22 Nov 2026; plan: one crawl, natural wording, gaps filled, twelve sacred lives, then eight features)
The user: "Crawl the website once. Verify the wording and structure of all articles. Remove traces of AI and make them
look natural … Don't remove anything. Find the missing pieces, and write them in. Add a few great lives like Muhammad
and Jesus … Add relevant entries like that as well." The user's rulings: everything, in tiers; NO fact check in this
round ("just check for AI and incorrect phrasing and fix them"); all twelve lives; the eight ideas offered are Part 2
(E1 sacred texts as great works, E2 faiths side by side, E3 "Whose Life?" daily game, E4 family trees, E5 journeys on
the globe, E6 cities through time, E7 battles as pages, E8 sources under each profile section), in that order.
- **A, the crawl** (once): crawl-static, seo-audit, snippet-audit, title-audit, escape-check, crawl-browser (desktop,
  phone, Kids), layout-audit, a11y-audit, link-colour-audit, and one slow live pass.
  - Found and fixed: 23 picture credits of the new flags with stray spaces (clean-credits.ps1); the count beside an era
    heading of /profiles dimmed with its heading (4.05:1, dark) and /compare's "First" / "Second" written in their
    series colours (1.88:1, light): both in the "WCAG 2.2 AA" block; the footer's social links named only "Facebook",
    "Instagram" while showing other words (2.5.3: the name now holds the words shown).
  - Left as they are: the /centuries/ bar's narrow columns; map nodes whose full name is the accessible name of a
    shortened label; what layout-audit lists (footer columns of unequal length, a country's folded timeline, the Write
    keys, /race's screen-reader label).
  - crawl-live.js: `--gap=<seconds>` (default 4) between requests, one fixed address for the 404 check (never a new
    one each run), and it stops at once if the host answers with its bot check.
- **B, wording** (no release note, as the round of 12 Nov):
  - **scripts/tools/style-audit.js** gained two groups beside the stock phrases (`--group=words|structure|phrasing|all`):
    STRUCT (habits of build: a paragraph's closing moral, "its legacy endures", "more than a …", "not just … but", a
    summing-up opener, a colon-led claim, a rhetorical question, "It was X that", "Whether … or", three sentences that
    open alike (four for a pronoun), sentences all of one length) and PHRASING (a doubled function word, a/an, a
    lower-case sentence start, month-first dates, BC/AD, stray punctuation, American spelling, "comprised of", a
    dangling opener, "less" with a count, brackets or quotation marks that do not close). Its first run was almost all
    false alarms (49,000 "phrasing" hits): inline tags are now removed without a space, [[e:…|…]] links read as their
    text, Unicode letters end a word ("García in" is not "a in"), "an der", names such as "Emperor An" and "Linear A",
    abbreviations (Jr., Co.) and name particles (al-, de, van) are known. After that: 518 phrasing hits site-wide.
  - **scripts/style/mech.js** [--write] [--report=] [--only=bce,dates,spelling,doubled]: the slips that need no
    judgement, the same everywhere, never inside quotation marks, italic titles, link targets, references or credits:
    BC/AD to BCE/CE (280 texts, mostly the profiles of 16 Nov: Thebes, the Delian League, Stonehenge, the Rosetta
    Stone, the Cimmerians, Nubians …, their key events' year labels too), month-first dates to day-first (32),
    American spelling to British (67; no link pattern holds an American spelling: checked), a doubled word (4).
    A law's own words ("race, color, or previous condition of servitude"), "Gloria, laus et honor" and "plow in the
    US" are protected; "went on on a smaller scale" is not a doubled word. Entry descriptions change through "fixes"
    rows (25) and their preview cards. **Its first version replaced a text wherever its bare words stood**, so a short
    text such as an event's year "404 BC" also matched inside every "404 BCE" already set right: 258 "BCEE" in
    empire-glance.js and a preview card, found through a writer's report and mended the same hour. It now replaces
    only whole strings (between their quotation marks, or a whole line of a text file). After a mechanical pass, grep
    for the doubled form before anything else.
  - **Flagged sentences** (scripts/style/lines.js `make <dir> [per batch] --all --kinds=entry,more,prof,state,day,song`):
    with --all the hits also carry the STRUCT and PHRASING labels and the entries' longer texts are gathered
    (more:<slug>|<section>|<paragraph>). Writers (Sonnet) work in folders outside the repository
    (%LOCALAPPDATA%\epoch-tools\style-nov\<kind>) with LINES-GUIDE.md, whose new sections say: nothing is removed, a
    summing-up sentence is reworded into its concrete point, no filler in a stock word's place, an interpretation stays
    an interpretation. check.js: length 95-110% (85-115% under 800 characters; it was 75-105%).
  - **What two pilots taught:** "one of the most …", "notably" and "X showed that …" are ordinary prose: rewording
    them only weakened sentences ("one of the most powerful successors" became "a powerful successor") or made a
    reading a fact. They, and "From X to Y, …", are NOT sent to writers (lines.js SOFT, NOSEND). A quotation cut out
    for the structure checks left " ," behind and read as stray punctuation: phrasing is checked on the text as it
    stands. What is sent: 334 profile fields (200 of them for sentences of one length), 53 state-history fields, 19
    day events and songs, 72 entries, 1,515 paragraphs of the longer texts.
  - **Applied:** 277 profile fields, 35 state-history fields, 5 day events and songs, 20 entries and 1,221 paragraphs
    of the longer texts reworded (the rest left as literal or ordinary). The 413 state profiles got this targeted
    pass, not a whole rewrite as the empires had: their rate was already low, and whole rewrites lose more than
    they gain.
  - **A second reading for meaning** (style-nov\review: REVIEW.md, ten readers over every rewording of a word or
    phrase): 487 fine, 256 set right, none reverted. A stock word swapped for a near one often changed the sense
    ("paved the way for" became "made way for", "unprecedented" became "wide"): any later round of single-sentence
    rewordings needs the same second reading.
  - **-ize to -ise** (mech.js `ise`; nine texts in ten were already -ise): 862 texts and 161 of the explorer's point
    notes (point-descs.js?v=6). Lower-case words only; not size, seize, prize, capsize, maize, assize; never inside a
    name the encyclopedia links by its own spelling ("Minoan civilization", "World Health Organization": the LINKED
    patterns are read from encyclopedia-links.js), a quotation or a title.
  - **The fourteen essays** read in full by five readers (style-nov\essays: ESSAYS-READ.md; fixes as exact pairs,
    apply.js): 18 changes, among them essay 06's "Aristotle's three answers". A question the next sentence answers
    is the essay's own device and stays.
  - **scripts/entries/more-repairs.js:** six sentences of the longer texts that an earlier tool had cut at an
    abbreviation ("5 p.m.", "U.S.", "(1.5)"), found as lower-case sentence starts and put back from the saved articles.
  - **scripts/entries/relay.js** <copy before> [file]: gives added-entries.json its hand-laid lines back after a tool
    re-serialised it (pictures.js apply, pics-into-data.js); it stops if a list lost items.
  - merge-kinds.js --replace wrote EMPIRE_INFO at the head of shared-data.js (it looked for an object where the
    values are strings): fixed.
  - The Kids corner's Word Hunt links said "Play the The …": the builder drops a theme title's leading "The".
  - **Wording-only fixes carry "w":** a "fixes" row of added-entries.json whose fourth element is "w" (spelling, BCE/CE,
    a reworded sentence) is left off /corrections (make-method.js); mech.js and lines.js write it. 113 rows this round.
  - **links-kept.js after the regeneration:** one link lost to the rewording. Two sentences of Rhodes had been joined
    with a semicolon, which put "408–407 BCE" into the sentence of "the Peloponnesian War"; ENC_FN.near reads the first
    year of such a range as CE (408), so the war was "next to a contradicting year" and lost its link. The sentences
    were parted again. The range reading is a fault of ENC_FN.near (and its PowerShell port) still to mend: it must
    give the first year of "408–407 BCE" the era of the second, as ENC_FN.years does.
  - scripts/kinds/src/*.json keep the drafts as they were merged: this round's wording changes are in the data files
    only, so a merge-kinds --replace from src would bring "BC" and the old sentences back.
- **C, gaps:** scripts/tools/completeness.js [--tsv=] [--list=<gap>] counts what a page lacks beside its peers
  (profiles: references, section pictures, an emblem, a home picture, key events, facts; entries: dates, a picture
  or the longer text for the well known; states: a picture, a firm place; songs: words, a performance).
  - **References (42 of the 50 profiles that had none):** scripts/kinds/refs1 (list.tsv, refs.json, refs2.json,
    names.tsv, picks.tsv, picks2.tsv). article-refs.js read each profile's own article; scripts/kinds/fill-refs.js
    `list` prints the books numbered, `write` puts the editor's picks (three to six, the works about the subject
    itself, read by eye: a long article's list also holds travel guides, novels and school books) into
    empire-profiles.js where the references are empty. article-refs.js now takes a bibliography's sub-sections
    ("Bibliography" > "Modern") and books typed as plain lines ("* Birley, Anthony R. ''Marcus Aurelius''. London:
    Routledge, 1966."). Still without: the Decembrist revolt, the environmental movement, Awadh State, Liu Song,
    Thebes, the Chamorro people, Frederick Douglass and Winston Churchill (no book list the tool can read).
  - Two tools reading Wikimedia at once throttle each other on the API as well (429, Retry-After 2-8 s, and both
    crawl): run one at a time.
  - Left for later rounds of C: section pictures of the 40 lives of 16 Nov, 49 state profiles, 20 cultures and 21
    works; home pictures of those lives; the eight breaks in country histories; dates of 303 people and 70 events.
- **D, twelve sacred lives** (wave lives3, scripts/kinds/lives3/): Jesus, Muhammad, the Buddha, Moses, Zoroaster,
  Guru Nanak, Laozi, Mahavira, Paul the Apostle, Ali ibn Abi Talib, Abraham and Mary (92 lives).
  - LIVES-GUIDE.md "Sacred lives": what the tradition holds and what historians assess, each attributed; no miracle
    stated as plain fact and none denied; dates with the article's hedges; no ranking of faiths; no likeness of
    Muhammad or Ali described. Twelve writers, one saved article each; check-drafts.js clean; the editor read every
    life's facts, takeaways, events and opponents section (Muhammad in full); lives3/edit.js holds the changes.
  - **`span`:** a life whose years are a tradition or disputed carries its years in words ("traditionally 14th–13th
    century BCE", "dates disputed: c. 1000 BCE, or 7th–6th century BCE"): shared-data.js profileSpanText returns
    `span` first, merge-kinds.js and check-drafts.js know the key, the posters print it as the band's one label, the
    essays' profile cards and the flashcards use it, and "Meanwhile in the world" leaves such a life out (it is not
    "alive in" a year). The numeric start and end only place it on timelines (Mary's start is Wikidata's).
  - **No depiction:** Muhammad's and Ali's emblems are their names in Arabic (make-emblems.js), as are Laozi's (老子)
    and Zoroaster's (Z): no portrait of their own time exists. The others take their entry's picture
    (life-emblems.ps1). Section and home pictures of Muhammad and Ali are places, manuscripts and objects only.
  - **References** from each article's own bibliography (lives3/refs.js picks lines of refs-all.json / refs-full.json;
    article-refs.js takes a third argument, the most to keep, 12 by default: the first run's 14 were A to B of the
    alphabet).
  - **80 related entries** (scripts/kinds/lives3/entries.json, entry-links.js; wave lives3 of added-entries.json):
    Paul, Peter, Pilate, Mary Magdalene, the Last Supper, the Sermon on the Mount, the Crucifixion, the Resurrection,
    Khadija, Abu Talib, Badr, the Trench, the conquest of Mecca, the Night Journey, Ghadir Khumm, the Prophet's
    Mosque, Hagar, Ishmael, Isaac, Sarah, the binding of Isaac, the Four Noble Truths, the Eightfold Path, the Bodhi
    tree, Ananda, the Buddhist councils, the tirthankaras, Guru Angad, the langar, Aaron, Miriam, the burning bush,
    the plagues, the golden calf, Mount Nebo, the Gathas, Ahriman, wu wei, the Tao … Eight writers; every entry read.
    The Treaty of al-Hudaybiya was drafted and dropped: the site had it as treaty-of-hudaybiyyah (prepare-list.js
    compares slugs and names, not spellings: look for the subject before the merge).
  - **Names that mean many people get no pattern** (Isaac, Sarah, Aaron, Miriam, Joshua, Hagar, Ishmael, Ananda,
    Rahula, Tao, Calvary, Tabernacle, "Saint Peter", "Saint Paul", "the Twelve"): they are profile-only forms on the
    lives that mean them (lives3/forms.js writes 32 rows into "forms", as text). 15 exclusions from reading the
    scans: Cornelis Tiele as the Turkic Tiele, "themes" as the Byzantine themes, Orthodox Jews as the Orthodox
    Church, Luyi in Henan as the Lozi people, a Bamana woman as the Bambara, "Saul" on Paul's page as King Saul,
    "Romans" as the Roman Empire, Sarai as the Golden Horde's capital …
  - **Patterns read before they went live** (pattern-count.js): "langar" matches lower case only (mode 0: a Seljuk
    officer was named Langar); Leonardo's entries say "the Last Supper mural", a name of the mural's entry, so "Last
    Supper" there no longer goes to the event (three "w" fixes). Pictures: 64 of the 80 entries, chosen by eye; none
    for the Islamic events and people whose candidates were miniatures showing Muhammad or Ali (Badr, the conquest of
    Mecca, Ghadir Khumm, Abu Talib, the Ahl al-Bayt): the Trench has its map, Khadija her name in calligraphy, the
    Night Journey its verse, the Prophet's Mosque and the Imam Ali Shrine their buildings. Laozi's entry has Zhang
    Lu's Ming painting; Zoroaster's stays without (every candidate a 19th-century devotional portrait).
  - **Scanning other profiles for new entries:** link-scan.js --entries over all 906 profiles takes about five minutes
    per thirty, two and a half hours. Find first which profiles name any of the entries by a pattern (31 here: a
    plain regex pass over the profile texts) and scan only those, five at a time.
  - scripts/entries/reinsert-wave.js <copy before> <added-entries.json> <wave>: merge-entries.js re-serialises
    added-entries.json; this rebuilds it from the copy saved before, inserting only the wave's entries as text.
  - **Commons: standard thumbnails only, never an original** (pictures.js fetch): Commons answered 429 after 16
    files and went on doing so for an hour. The file it stood at was 300 px wide, so the API handed back the
    "unscaled" original on upload.wikimedia.org, which throttles scripts hard ("Too many requests", Retry-After 120,
    for as long as it is asked), while thumb.wikimedia.org's standard widths (120, 250, 330, 500, 960 …) kept coming
    the whole time. The fetch now asks for 330 px and, for a narrower original, the next standard width below it.
    When a Wikimedia tool meets 429, ask ONE address by hand and read the answer before waiting or retrying.

- **E1, sacred texts as great works** (wave works3, scripts/kinds/works3/: list.tsv, wp/, out/, edit.js, refs.js,
  refs-all.json, links.js, entry-picks.txt): the Hebrew Bible, the New Testament, the Quran, the Rigveda, the
  Upanishads, the Bhagavad Gita, the Pali Canon, the Lotus Sutra, the Avesta, the Talmud, the Guru Granth Sahib and
  the I Ching (52 works, 918 profiles). The Book of the Dead and the Tao Te Ching were profiles already.
  - WORKS-GUIDE.md "Sacred texts": the tradition's account and the scholars', each attributed and never merged; dating
    and authorship with the article's hedges; no ranking of scriptures; devotional honorifics left out; canonisation,
    recensions, manuscripts and controversies in "reception" and "survival". Twelve writers, one saved article each;
    every draft read in full by the editor; works3/edit.js holds the changes (three teasers that were not sentences,
    a verdict between scholars, an event dated only by inference, "discovered" among people who had the texts all
    along, the Catechism's "Revelation" that read as the book of that name).
  - The Pali Canon has `span` "5th–1st century BCE" (its recitation by tradition, to its writing down). References
    from each article's bibliography (works3/refs.js); none for the Hebrew Bible and the Guru Granth Sahib.
  - Emblems: a word or sign of each text's script (תנ״ך, ΚΔ, القرآن, ऋ, गीता, ਗ੍ਰੰਥ, תלמוד, उ, 妙法, 易); a letter for
    the Pali Canon and the Avesta.
  - **The I Ching got its entry** (make-work-entries.js, which now adds only the works that have no entry, as text:
    a re-run had rewritten three earlier ones without their pictures). "Book of Changes" had been a profile-only form
    of the MONK Yijing on Western Zhou and the Yuan Dynasty: that row's text was made unmatchable in
    encyclopedia-links.js ("Book of Changes by the monk Yijing"), and "Yijing" is now a form of the book's entry on
    the four profiles where it means the book.
  - **Names dropped site-wide** (works3/links.js): "Agni" from Karashahr (the Vedic god nearly everywhere; a form on
    the Tocharians, where it is the city) and "Hume" from Hummay (David Hume, Wallace Hume Carothers). 18 exclusions
    from the scans (Orthodox Jews as the Orthodox Church, the letters to the Hebrews and the Romans as the language
    and the empire, Dayananda Saraswati, Mysore Hiriyanna, Bhai Mani Singh, Abraham Anquetil-Duperron and Abraham ibn
    Daud, Judah ha-Nasi, the sutra's Dragon King as the king of Bhutan, Jonathan Silk, Ma Rong as the Rong people …).

- **E2, Faiths Side by Side** (/religions; hand page written by scripts/tools/make-religions.js from /privacy's head,
  run by build-pages.ps1 before /today; nav key religions; .htaccess, deploy.sh PAGES, split-css HAND, the sitemap
  list, SEARCH_PAGES, menu Themes → Societies and ideas with a New tag, footer, llms.txt): every religion profile
  in one table, the living faiths first and each group oldest first ("the order is by age, and says nothing of
  rank"): Began, Founder or early teachers, Scriptures, Followers today (the profile's own facts, EMPIRE_FACTS), the
  Great Lives and Great Works that belong to it (scripts/faiths-side.tsv: by hand, labelled "Great works", not
  "scriptures": the Iliad is none; the tool stops on a name that is no such profile) and its faith map. Three
  buttons filter (All / Practised today / No longer practised). Below 860 px each row is a card (cells labelled by
  data-l) that opens on its beginnings and unfolds the rest (.fs-open, added by the page's script: without it all is
  shown); the phone page went from 27 screens to 14. Styles fs-* before the phone bar's block.
  scripts/tests/religions.js (10 checks on the built page). The menu line of Great Lives no longer gives a count.

- **E3, Whose Life?** (/games#whose; the 18th game): one Great Life a day for everyone (UTC; #1 = 24 Nov 2026; before
  that day the page shows #1), told in five clues, the hardest first: the life's "Did you know?", a key event, a
  takeaway, what it is known for, and who the person was with the birth (each from the profile's own data, GLANCE and
  EMPIRE_FACTS). Ten lives to choose among (the answer and nine others, those of the same region or age first, in
  order of name, with their emblems); a wrong answer strikes that life out and brings the next clue; five wrong end it.
  - **scripts/tools/make-whose-life.js** [--to=2027-10-31] [--dry] [--show=<name>] (run by build-pages.ps1 after
    make-cipher.js): scripts/whose-life.tsv (APPEND only: a seeded choice among the lives not dealt within sixty days,
    those never dealt first, so a new life joins at the next build), whose-data.js (WHOSE {d0, l: [[name, slug, span,
    region, dyk, [events], [takeaways], known, who]], p: [[life, pass, [nine others]]]}; a life dealt again shows its
    next event and takeaway) and WHOSE_SRC in /games.
  - **Masking:** the whole name reads "this person"; so does a word of the profile's own name standing alone, unless
    it stands inside another name ("Abu Talib", "President Lincoln", "the Isabella quarter", "king of Qin": then it is
    boxed ▢▢▢); words grown from the name ("Napoleonic", "Elizabethan", "Bolivia", "Maoism", "Christians") and words
    only of the person's other names ("Bonaparte") are boxed. A name's words stop at its "of" ("Elizabeth I of
    England" must not hide England, nor "Mary, mother of Jesus" Jesus); titles are no name words (STOP); BOX lists
    words that are a state or house on their own (Qin, Tokugawa). A clue that still names the person is left out, and
    a life left with fewer than five kinds of clue stops the build. --show prints a life's clues: read them when a
    life is added.
  - A boxed name is drawn as a label (29 Nov 2026; the user's screenshot of "great-grandson of ▢▢▢ I": the three box
    signs read as letters the font lacks): games.js hid() turns ▢▢▢ into span.gm-whose-hid "name hidden". The data
    keeps the signs. games.js?v=25.
  - games.js Whose (MODS.whose, window.epochWhose; epoch-games whose-<n> {g: the lives chosen in order, done, w},
    whose-streak; stars 3 on the first or second clue, 2 on the third, 1 later; Share gives the squares and never the
    name), its tab and lobby card (New until 23 Dec), a column on My Week, a row on /today, its calendar on /past-games
    (make-past-games.js), My Passport (18 games). Styles gm-whose-*. games.js?v=23, passport.js?v=16;
    scripts/tests/whose-life.js.

- **E4, family trees and "Family"** (22 Nov 2026):
  - **scripts/tools/entry-wd-family.js** [--report] reads father, mother, spouse and child (Wikidata P22, P25, P26,
    P40; the statements with their qualifiers, so adoptive, step and foster relations, "kinship to subject", are left
    out) for every person entry whose item is "same", and keeps a relation only where the other person is a person
    entry too: scripts/entry-family.tsv (p parent child f|m|? and s a b). A parent and child must be possible by
    their dates (birth(): a lifespan gives the birth year, "d.", a reign, "fl." or a century a span of years in which
    the person may have been born; the child 12 to 80 years after the parent and not after the parent's death), a
    pair recorded both ways goes, nobody is their own ancestor, nobody has two fathers. The first version read "d.
    1170" as a birth year and dropped 60 real parents: dates that are not lifespans are spans.
    scripts/entry-family-manual.tsv (the editor's: "-" takes a relation away, f, m or + adds one) wins.
  - **scripts/tools/make-family-trees.js** [--show=<house>] [--html=<file> --css=<file>] (run by build-pages.ps1
    before it reads the tables): for each house of entry-houses.tsv the members and those one step from a member,
    drawn as inline SVG, the generations in columns from left to right (a phone scrolls a tall tree, not a wide one),
    children to the right, oldest at the top; a wife or husband with no parent in the tree stands under their partner,
    joined by a short gold bar; a gold frame marks a member. Only groups of three or more, and only houses with a
    group of four. scripts/family-trees.tsv (house, people, SVG) and scripts/life-family.js (LIFE_FAMILY, the Great
    Lives' "Family in the encyclopedia" chips after their first section, generator.html).
  - **The builder:** "Family" on a person's entry after Born and died (PersonFamily: tiles of father, mother,
    married, children; "as Wikidata records them … not the whole family") and the tree on a house's entry under
    "Rulers and members" (#family-tree, .ft-wrap scrolls sideways inside its box; the page never does). Styles ft-*.
    scripts/tests/family-trees.js.
  - A tree shows the people the encyclopedia holds: Henry VIII stands with Anne of Cleves alone, as his other wives
    have no entry. New entries get relations only after scripts/tools/entry-wikidata.js has matched them to an item.

- **E5, Journeys on the Globe** (/journeys, hand page, 22 Nov 2026; nav key journeys; menu Maps & Time → Maps):
  - **The journeys** (scripts/journeys/<slug>.json; journeys.tsv is the editor's: order, short name, the traveller's
    page, other pages that link the journey, Kids yes/no, the article): Alexander's campaigns, Paul's journeys, the
    Hijra, Xuanzang, Marco Polo, Mansa Musa's pilgrimage, Ibn Battuta, Zheng He's voyages, Columbus's four voyages,
    Magellan and Elcano, Cook's first voyage, Lewis and Clark, Darwin on the Beagle, the Long March: 14 journeys,
    254 stops. Each stop: place, entry (a mapped place entry or null), wp (the place's own Wikipedia article), date,
    by (sea or land), one or two sentences, and the article's words that support them (quote).
  - **How they were made** (scripts/journeys/JOURNEYS-GUIDE.md; src/: wp/ the saved articles, out/ the drafts,
    edit.js and edit-texts.json the editor's changes, check-journeys.js, freeze.js, points.tsv): six writers, one saved
    article per journey; check-journeys.js <dir> <repo> [--points] finds every quotation word for word in its article,
    flags praise words, dashes, BC/AD, "discovered", numbers not in the article, and with --points gives each stop its
    point: the entry's own (entry-coords.tsv), else Wikidata's P625 of the article named in wp (never typed). A second
    pass took every "the article says" out of the texts; the editor read every stop.
  - **A river's article gives its source or mouth**, not the crossing (the Jhelum for the Hydaspes lay in Kashmir, the
    Jinsha at its source 1,500 km off, the Yellowstone in Wyoming): such a stop takes the point of the battle's or
    site's own article (Battle of the Hydaspes, Two Medicine Fight Site, the Missouri-Yellowstone Confluence centre)
    or is left out (the Long March's Gan, Xiang, Wu and Jinsha crossings, Massaga, the Belén River): the page says
    some stages are not drawn. Read points.tsv's distances before a journey ships.
  - **scripts/tools/make-journeys.js** (run by build-pages.ps1 before the entry pages; STOPS on a stop without a
    point, a text that speaks of its source, an unknown entry or page) writes the page from /privacy's head: every
    journey as an article of legs and stops (li[data-ll][data-by]), so it reads without scripts and is searchable;
    scripts/journey-links.js (JOURNEY_LINKS: "On the globe, stop by stop" after a profile's last section) and
    scripts/journey-entries.tsv (the entries that link a journey, EntryJourney in the builder).
  - **journeys.js** (?v= its hash, stamped by the tool): one journey at a time (?j=<slug>&s=<stop>; an inline script
    marks it before the first paint, .jr-js .jr-j.is-on); a d3-geo globe on a canvas (as the faith maps: /d3-geo.js
    and maps/globe-land.js loaded here, JR_GLOBE_SRC), the route faint, the part travelled bright and drawn out leg by
    leg along great circles, a passage by sea dashed, the present stop ringed and named; it glides to each stop,
    zoomed by the distance to its neighbours; Play (2.6 s a stop), Back, Next, a tap on a dot or on a stop of the
    list, arrow keys, drag, pinch, wheel after a click; Flat map (an SVG over world.svg in the atlas's Equal Earth
    plane, a leg across the map's edge in two parts), also the fallback without d3 or canvas; epoch-journey-view.
    Kids mode leaves out the journeys of war, conquest and enslavement (data-kids="0": Alexander, Columbus, Magellan,
    Cook, the Long March). window.epochJourneys. Styles jr-*. scripts/tests/journeys.js.
  - The lines between stops are the shortest paths on the globe, not the roads and sea lanes taken: the page says so.

- **E6 and E7, cities and battles** (two new kinds of profile, 22 Nov 2026; 958 profiles):
  - **The kinds** (PROFILE_KINDS): `city` (/city/<slug>; sections origins, growth "Growth & Great Ages", rulers "Who
    Ruled It", life "Life in the City", crises "Sieges & Disasters", legacy; facts founded, where, known, today; title
    "History, Rulers and Legacy"; alive "inhabited today") and `battle` (/battle/<slug>; sections background, forces
    "The Two Sides", course "How It Went", aftermath, sources "How We Know", legacy; facts date, place, sides, outcome;
    title "The Two Sides, the Fighting and What Followed"). A battle's `span` is its date in words ("14 October
    1066"), its start and end the year or years. Wired as life was: .htaccess and each folder's own, deploy.sh, the
    builder's kind lists, check-site, split-css, shared-nav (menu Themes → Societies and ideas: Cities, Battles, New
    until 23 Dec), passport, the crawl and audit tools, lib.js KINDS, make-discover.js, update-counts, llms.txt,
    generator.html's teasers, .tl-k-city and .tl-k-battle. In Kids mode a battle's page carries the gentle note the
    war entries carry (shared-nav.js, by the address). A city or battle places no person (PersonRegion).
  - **The twenty cities:** Jerusalem, Rome, Constantinople, Baghdad, Cairo, Alexandria, Babylon, Mecca, Chang'an,
    Beijing, Kyoto, Delhi, Samarkand, Timbuktu, Venice, Paris, London, Tenochtitlan, Cusco, Isfahan (Athens is a
    state profile already). **The twenty battles:** Kadesh, Marathon, Gaugamela, Cannae, Red Cliffs, Badr, Tours,
    Hastings, Hattin, Ain Jalut, Agincourt, the fall of Constantinople, the third battle of Panipat, Lepanto,
    Sekigahara, Plassey, Waterloo, Gettysburg, Adwa, Stalingrad.
  - **How they were written** (scripts/kinds/CITIES-GUIDE.md, BATTLES-GUIDE.md; scripts/kinds/cities1 and battles1:
    list.tsv, wp/, out/, edit.js with edit-more.json, picks.tsv for the references, names.tsv, emblems.txt): one saved
    article each; numbers of men and losses only as the article gives them, with whose estimate; a second pass took
    every "the article says" out; check-drafts.js found facts in the battle drafts that their articles do not hold
    (Livy's figures at Cannae, Zama's year, a sum the writer made at Plassey): removed. Each profile's own entry is in
    self.tsv. References from each article's own bibliography; none for Cusco, Jerusalem, Kyoto, Samarkand, Ain Jalut,
    Hastings, Marathon and Panipat (no book list the tool can read).
  - **Emblems:** the profile's own entry picture, cropped square (life-emblems.ps1 -Only "Name|slug"; Constantinople
    takes Hagia Sophia, Baghdad the House of Wisdom, Cairo its citadel, Alexandria the Lighthouse, Beijing the
    Forbidden City). Badr and Ain Jalut have their names in Arabic (make-emblems.js): Badr is never shown with a
    picture of the fighting, which would depict Muhammad and Ali; its section pictures are places, a name in
    calligraphy and the hadith volumes.
  - **Links:** 68 exclusions from reading the scans and the contact sheets (the Duke of York and York in Pennsylvania
    as the English city, "Songs followed" as the Song dynasty, French Sudan as Sudan, HMS Bellerophon as the hero,
    Charles Oman as Oman, Daniel Roche as the drug company, Venice's Grand Canal as China's, Mamayev Kurgan as a
    kurgan, the consul Paullus as his son Macedonicus, "Romans" of 216 BCE as the Roman Empire …).
    scripts/kinds/battles1/forms.js: 28 profile-only forms for the commanders' short names (Wellington, Ney, Clive,
    Menelik, Ieyasu, Harold, Lee, Ramesses …): the text names a commander in full once, often only in the summary,
    so without a form the sections linked nobody, and bare "Wellington" linked the city in New Zealand.
  - **Section pictures** by eye on contact sheets of every profile (a sheet per profile from link-scan's joined
    report; pick.txt "E6/E7" block): portraits and objects of the time, monuments; no maps, flags, modern city views
    or reconstructed busts (Timur, Qutuz). Many battle sections have none.
  - scripts/tests/cities-battles.js.
- **E8, sources under each section of a profile** (22 Nov 2026):
  - **scripts/tools/profile-section-sources.js** [--max=N] [--out=] [--report] [names]: for each profile it finds the
    English Wikipedia article (the profile's own entry where entry-wikidata.tsv says "same"; else the article of the
    profile's name, taken only when it is no disambiguation page and its title is the name or its opening gives the
    profile's first and last years), reads the wikitext (cache %LOCALAPPDATA%\epoch-tools\refs-cache, shared with
    entry-sources.js), and finds which books the article cites under which of its own headings: cite book templates
    in the notes, and short citations ({{sfn}}, {{harvnb}}) resolved against the bibliography. Scholarly publishers
    only (entry-sources.js's list). A profile section takes the works of the article's matching headings (the KW table
    per kind: "Military", "Army" and "Wars" serve a state's military section), a work kept when it is cited there twice
    or its title names the subject, four at most.
  - It writes scripts/profile-section-sources.js (SECTION_SOURCES {name: {t: article title, s: {section: {h:
    [headings], w: [works]}}}}): 858 articles read, 620 profiles, 1,774 sections, 4,073 works.
  - generator.html puts `details.sec-src` after a section's text: "Sources for this section", then "Works that
    Wikipedia's article "T" cites where it covers <headings>" and the list. Hidden in Kids mode and print. The line
    says what the list is: the Institute has not read these books for the section. Works are printed as the article
    gives them, slips included (a misspelt author stays until Wikipedia mends it).
  - Run the tool, then regen-profiles.ps1, after profiles are added. The works at a profile's foot are unchanged.

- **C, the gaps left (22 Nov 2026; scripts/kinds/gaps1/: links.js, picks.txt, excl.tsv, self.tsv, issues.txt):**
  - **Section pictures for 125 of the 130 profiles that had none** (40 lives, 49 state profiles, 20 cultures, 21
    works): link-scan reports without --write, a contact sheet per profile, chosen by eye (pick.txt "C gaps" block).
    None fits Apache, the Hongshan, Linear Pottery and Vinča cultures and the Tlingit (flags, maps and crops only).
  - **A contact sheet shows the wrong links too**, since every candidate is an entry its section links: 150 exclusions
    (excl.tsv: Jahangir Mirza as the emperor, Mustafa Rumi the gunner as the poet, Edward Oxford as the city, Lord
    Melbourne as the city, Wilhelm Marx as Karl Marx, Peter Behrens the linguist as the architect, the Ruhr Red Army
    as the Soviet one, Cecil Rhodes as Rhodes, the Alabama people as the state, walrus ivory as the ivory trade …) and
    12 profiles whose own entry was linked in their own text (self.tsv: the Chola Empire seventeen times).
  - **Four names dropped site-wide** (added-entries.json "drop"), each kept as a profile-only form where it does mean
    the entry: "armistice" (the Armistice of 11 November 1918; it had linked 1796, 1866, 1940, 1943, 1944 and 1953;
    kept on the German Empire, the Weimar Republic and German East Africa), "Middle Kingdom" (Middle Francia; kept on
    Hainaut and the Carolingian Empire, and now a form of the Middle Kingdom of Egypt on eight Egyptian and Levantine
    profiles), "Inquisition" (the Portuguese; now the Spanish, Roman or medieval Inquisition by profile, the Portuguese
    on Colonial Brazil) and "themes" (the Byzantine theme system; kept on the Byzantine Empire). 13 state histories
    unlinked or moved to the Spanish Inquisition, data/enc-states.json recounted. 190 profiles scanned again.
  - **Thucydides, son of Melesias** has an entry (gaps1/thuc: one saved article, the A7 pipeline, wave gaps1; its
    patterns are the full name only). Pericles's profile said "Thucydides (not the historian)" and linked the
    historian: it now names him in full, and the longer name claims the text.
    On his own entry page the bare "Thucydides" of his name linked the historian (an entry's own row is skipped on
    its page). build-pages.ps1 LinkDesc now keeps the spans of a PERSON's own name on their own page and links no
    other person inside them ("Henry IV of France" no longer links another Henry IV); places inside an event's name
    still link (Hastings on the Battle of Hastings).
  - **A person's own name on their own page (23 Nov 2026; build-pages.ps1 LinkDesc, two parts):**
    - the span rule: inside a match of the entry's own name no other person is linked, unless a relation word stands
      before it ("Mary, mother of [Jesus]"). It took 272 namesake links off descriptions (Abraham Lincoln and Abraham
      Kuyper to Abraham, Caspar David Friedrich and David Livingstone to King David, Afonso I of Portugal to Afonso I
      of Kongo, Ulysses S. Grant to Odysseus).
    - the word-run rule: a link to another person whose text is a run of words of the page's own name or other names
      (brackets and a relation's tail left out: OwnRuns, $OWNRUN) is not made. So a bare "Josiah" on Josiah Wedgwood
      is not King Josiah, "Henry" on Henry VIII not Henry the Navigator, "[Leopold II] was born" on the Grand Duke of
      Tuscany not the King of the Belgians (names several entries share are picked with the page's own entry left
      out, so they went to the namesake). 109 more links off descriptions and 107 off the longer texts.
    - kept all the same: a name with a kinship phrase directly before it ($OWNCUE: "son of the governor [John
      Winthrop]", "his father [Maharero]"; 48 links) and the pairs of scripts/own-name-links.tsv (host, the person
      meant, why; 21 pairs read by eye: Caligula's Germanicus, Anita Garibaldi's Garibaldi, Tupac Amaru II's Tupac
      Amaru).
    - a name the rule leaves plain does not count as the entry's first mention, so a later full mention of the real
      namesake still links.
    - The first build with the span rule alone had made about ten NEW wrong links in longer texts (a bare first name
      further on, no longer claimed): read the diff of a build that changes LinkDesc, in descriptions and in
      section.enc-more, before committing it.
    - Six Degrees #74 (Neoplatonism to Romulus, due 18 January 2027) ran through one of the removed links and no
      longer solved: its target is now Jerusalem. A change to what descriptions link can break a puzzle; the build
      stops on it.
    - Wrong links the kinship phrase kept, taken off the same day: eight pairs in scripts/entry-more-nolink.tsv
      ("Dietrich von [Galen]" the physician, "her son [David]" on the Georgian Davids, "Count [Otto I] of Guelders",
      "grandson Cardinal [Alessandro Farnese]" the duke, "that [Rurik]'s monastic vows", "Lopo de [Albuquerque]",
      "descendant of [Heraclius] of Edessa"; a pair takes off EVERY link host→target in the longer text, so check
      first that none of them is right), and a "w" fix naming "Tiberius Gracchus" in his father's description, where
      the bare "Tiberius" went to the emperor. Still wrong: "the young [Duke of Bouillon]" on Godefroy Maurice's page
      links his father, whom an earlier paragraph of the same text links rightly.
    - /journeys' JR_GLOBE_SRC follows /atlas's stamp of maps/globe-land.js one build late (make-journeys.js runs
      before the atlas is stamped): a second build after the globe's outlines change sets it right.
  - issues.txt lists what was seen and left: lower-case "ivory" links the ivory trade; "Herders" at a sentence's
    start links Herder.
  - Not gaps: completeness.js lists 74 profiles with "a fact missing"; nearly all are a founder or capital that the
    subject does not have (Teotihuacan, the Saxons, Uruk, Cahokia, the British Empire). Never fill those in.
  - **Home pictures for 125 profiles** (home-pictures.tsv; home-data.js?v=35): a life or a work takes its own entry's
    picture, the state profiles and cultures the editor's choice from their sections; "-" where nothing fits; the
    Independent State of Croatia, Vichy France and Francoist Spain hidden from the featured rotation.
  - **Entry pictures for Augustus and Shaka** (the Prima Porta statue; the sketch of 1825 attributed to James King),
    which had none, and portrait emblems for both lives. Avicenna, Sejong and Sundiata stay without: no likeness of
    their time.
  - **The First French Empire** (1804–1815; scripts/states/ms2/) was missing from the register, so France, Belgium,
    Luxembourg and the Netherlands had nothing on record for those years. merge-register.js takes a "followed-by"
    relation (an existing state that succeeded the new one). ms2/apply.js also names Panama among Colombia's
    present-day countries, Bangladesh among Pakistan's, East Timor among Indonesia's and Palestine among Jordan's, so
    those countries' histories show who ruled between their states; and it gives 131 country entries of wave ms1 the
    link to their state page (data/enc-states.json "p"), which they had lacked. Sudan likewise names South Sudan.
    modern-states.js now counts a state that began earlier and outlived the present state's start, or still lives,
    as covering the years between, and reads a country under any of data/land.json's names ("Micronesia" for the
    Federated States): it had listed ten breaks that the country pages did not have, and now lists none.
    Its text links were made by relink-states.js --entries=<every slug> --only=first-french-empire; "First Consul"
    linked the Roman consul and is in state-link-exclusions.tsv. polities.json?v=12, connections-map.js?v=15 (the
    register's ?v= had not been raised for wave ms1, so a reader's copy could be a week old).
  - life-emblems.ps1 cannot overwrite an emblem that exists (GDI+ "generic error" on Save): move the old file away first.

- **Five small fixes (23 Nov 2026):**
  - **A BCE range read as CE.** In "in 408–407 BCE", "c. 1275–1274 BCE", "from 1200 to 1150 BCE" or "between 1274 and
    1269 BCE" the first year was read as CE, so a dated event named beside the range lost its link. ENC_FN.near
    (encyclopedia-links.js) and EncNear (scripts/lib/enc-fn.ps1) now give the first year the era of the second
    ("and" joins a range only after "between"). scripts/tests/linker-years.js runs both on the same sentences.
    Carried through: 6 state links (relink-states.js over the 293 entries dated BCE; three namesakes excluded),
    11 profile links on 8 profiles (rescanned), 29 links in the built pages. All read; none wrong.
  - **A person is not linked by the plural of their name** (build-pages.ps1 LinkDesc; the pattern's length is kept as
    `pl`): "Herders move seasonally" linked Herder, "St Davids" King David, "the Solomons" Solomon, "the Pampas"
    Adikavi Pampa, "the Banas" Banabhatta, "the Bogomils" the priest. 73 links came off. Five were right (a name's
    own form in -s: Wasusarmas, Awarikus, Teias, Hamilcar Barcas, Magnus Lagabøtes): give such a form to the entry as
    a pattern. Profiles (generator.html) do not have the rule.
  - **scripts/entry-more-nolink.tsv:** the second column may be `entry=Link text`, which takes off only the links with
    that text ("the young Duke of Bouillon" on Godefroy Maurice's page; his father's earlier link stays).
  - **Six entry names said "BC"** (three consuls, the two battles of Coronea, Beneventum): now BCE; the addresses keep
    "-bc". A renamed entry needs its name changed in encyclopedia-data.js, its link row, its preview card and its
    search row (written with its slug, since the slug no longer follows from the name).
  - **Lady Hyegyeong had two entries.** lady-hyegyong (wave a7w4) is folded into lady-hyegyeong (wave a7m): removed
    from encyclopedia-data.js, added-entries.json, the preview cards, the search index and its facets row (the same
    place in the list); its link row keeps its place with text that matches nothing; the kept entry has the pattern
    "Lady Hyegyŏng"; /encyclopedia/lady-hyegyong answers 301 (root .htaccess). The builder deletes the stale page.
  - "ivory" (the Ivory trade, 544 links) was read and left: about three quarters are trade contexts.
  - Tools kept outside the repository: %LOCALAPPDATA%\epoch-tools\gaps (build-diff.js: the links a build gained and
    lost, by page and place; where.js: every link to an entry on the built pages; prof-diff.js for the profiles).

## Level the sections, battle fields, then order (plan of 23 Nov 2026)
The user, with a screenshot of the Themes menu running off the screen and a picture of an animated battle map: grow the
newer sections "beyond the scope of 20 or 30 items"; "for battles, only use ones you can find the tactics and formations
of. Remove those you know nothing about. Make an animation or picture demonstrating how the battles worked"; and only
then declutter. Answers: about 100 each; all sections; menus by subject plus hub pages, addresses kept.
- **Order:** battle fields on the battles there are → battles to about 100 → cities (about 100), journeys (50), works
  (100), religions (50), ideologies (40), movements (60), lives (120); forms of government stay 20 → the tidy-up
  (bar: Discover · Encyclopedia · People · Places · Events · Ideas · Play · More, no menu over eight items; hubs
  /explore/<subject>; an index page for each kind of profile). Menu lines carry no counts.
- **How it was fought** (battle-map.js; section#how-it-was-fought on a battle profile, before its first written
  section; 23 Nov 2026):
  - **What it shows:** the field as a schematic plan (100 x 62 units, drawn 1000 x 620 as SVG): ground (hill, ridge,
    mountain, wood, marsh, sea, lake, land; river, stream, road, wall, ditch; town, village, fort, spring, bridge,
    ford), formations as blocks marked by kind (foot, spears, pikes, archers, light, horse, horse archers, elephants,
    chariots, guns, ships, guard, camp), their names behind them, commanders' banners, and three to seven phases.
    Play, Back, Next, numbered steps, arrow keys. Blocks glide (requestAnimationFrame; at once under reduced motion),
    a hit is an arrow that draws out, two formations in contact show a spark, a move leaves a trail (dashed for a
    retreat or rout, dotted for a feint). States: hidden (dashed, faint), routed, destroyed (an outline with a cross
    for the phase of its fall, then gone), gone.
  - **Names:** placed behind each block, then moved clear of one another and of the blocks (layout(), 40 passes), a
    dotted tie where a name had to move away; below 560 px the short name, no leader's line, no portrait.
  - **Without scripts, for screen readers and in print:** the phases are an ordered list in the page
    (ol.bf-phases, written by generator.html); the player takes its place on screen (.bf-on).
  - **The plans:** scripts/battles/<slug>.json, one saved article each, with the article's own words ("quote") behind
    every piece of ground, formation and phase. BATTLE-MAPS-GUIDE.md is the writers' brief (the test: the article
    must say how each side was drawn up and give three movements in order, else a file holding only "skip"; a part
    that breaks off is a formation of its own and the parent stays; nothing from memory; never more than the article
    says). check-battle-maps.js <dir> scripts/kinds checks the quotations word for word, numbers and names against
    the article, overlaps, the field's edges, praise words. sheet.js draws every phase on one picture: the editor
    reads each sheet. "hold" instead of "skip": the plan waits for a fuller source and the profile stays.
  - **scripts/tools/make-battle-maps.js** (run by the builder) writes data/battles/<slug>.json (no quotations) and
    scripts/battle-maps.js (BATTLE_MAPS, read by generator.html: regenerate the profiles after a plan changes). A
    banner carries a portrait only where scripts/battles/portraits.tsv says yes (looked at one by one: a likeness of
    the person's own time, a coin, a seal; never a modern bust or later miniature; never Muhammad or Ali).
  - **The first twenty:** 17 plans (Ain Jalut by the editor, the others by one writer each, every sheet read; Cannae's
    last caption had said all the Romans were killed, which its article denies). Tours and Red Cliffs are "skip":
    their articles give no formations, so both profiles were REMOVED (scripts/kinds/remove-profile.js: every data
    file, the mention lists, forms, home picture, emblem, poster, page; the old address answers 301 to the entry).
    Sekigahara is "hold": its saved article tells the moves but not where the contingents stood. 18 battles.
  - **Traps met:** a test page's wrapper must not be called "grid" (the site has `.grid path { stroke: none }`); a
    fill given as an attribute loses to the stylesheet (the wood's texture is set as a style); a heredoc eats
    backslashes: patch scripts are written as files.
  - battle-map.js is loaded without `?v=` (root .htaccess list, as faith-map.js); deploy.sh DATA has data/battles;
    scripts/tests/battle-maps.js.
  - **Pictures, not map signs (23 Nov 2026; the user: "can you use better icons?"):** a block holds one to four small
    pictures of what it is, drawn from the IC table of battle-map.js (paths in a 24 x 24 box): a shield for foot, a
    spear, a pike, a bow, a horse's head, a horse and bow, an elephant, a chariot, a cannon, a tank, a ship, a banner
    for a guard, a wagon for a camp, and a musket with bayonet (`rifles`) for foot and light troops of a battle from
    1500 on (make-battle-maps.js sets `gun: 1` in the data from the profile's start year). The pictures stand in
    `g.bf-ic > g.bf-ic-r`, and update() turns each `.bf-ic-r` back by the block's facing, so a picture stays upright
    however its block is turned. The key under the field uses the same pictures. To look at a field as built:
    a page of the repository, not the work folder's prototype (its proto-shot.js still draws the first signs).
  - regen-profiles.ps1 may hang after "pages generated" at `Stop-Job` on its server job: stop the child powershell
    of the regen process and the chain goes on.
  - **Commanders' banners (13 Dec 2026):** of 530 banners 150 linked an entry; the script
    %LOCALAPPDATA%\epoch-tools\eb3\leaders.js lists name and date candidates for the rest (leaders-cands.tsv). Twelve read
    against their banners were linked (Kutuzov, Liechtenstein and Constantine at Austerlitz, Taytu at Adwa, Richemont at
    Agincourt …); the namesakes the list offers were left (Hasdrubal Gisco for Cannae's Hasdrubal, Amalric I for Hattin's
    Amalric of Lusignan, William V for the Prince of Orange at Jena, the younger Oudinot). About 380 leaders have no entry;
    the best known twenty wait in %LOCALAPPDATA%\epoch-tools\eb4\titles.txt (Parmenion, Lannes, Soult, Bagration …).
- **The second wave, 85 battles (23 Nov 2026; 103 in all; scripts/kinds/battles2/):**
  - **Candidates:** 130 ranked from the encyclopedia's battles (editions, article length, mentions, floors by region
    and age). 10 articles were too short to try; of the 120 tried, 85 pass, 9 are held (held.txt: one side's
    deployment was the writer's judgement: Talas, Adrianople, Kulikovo, Bannockburn, Changping, Fei River, the Somme,
    Chacabuco, Stamford Bridge) and 26 are skips (Pavia, Lechfeld, Ipsus, Chaeronea, White Mountain, Siffin, the
    Camel, Nineveh, Köse Dağ, Vienna 1529, Jerusalem 1187, Ascalon, Mogadishu …). The section stops there: more
    battles need fuller sources than one article.
  - **Each battle:** a plan writer (the strict test: a side placed only by the writer's judgement is a skip), the
    checker, the editor's read of the contact sheet (`sheet.js … --compact`), then a profile writer with
    BATTLES-GUIDE.md, check-drafts.js, the editor's read and exact-pair fixes (battles2/edits/: fix-prof*.js through
    apply-fixes.js; fix-wave2*.js for the plans), references from the article's own book list (picks.tsv, refs.js),
    commanders matched to entries by hand and their portraits chosen by eye (edits/set-leaders*.js,
    scripts/battles/portraits.tsv).
  - **What the read taught:** a "sources" section must speak of the evidence, never of the article ("in one place",
    "the lead says", "the saved account gives no …"); a claim of absence ("no figure is recorded") is cut unless the
    article makes it; key-event labels never start with a day ("April 1242": the timeline reads the first number as
    the year) and always carry a year; region names are given by hand.
  - **The player:** a kind `armour` (tanks and mechanised troops), camps never turn, ground names stay inside the plan.
  - **Emblems:** the battle's own entry picture cropped square (life-emblems.ps1 -Only); the place's name in Arabic
    for Karbala and Uhud; a letter (of the place's own script where it has one) where the entry picture is a map, a
    collage or a later engraving (Kursk, Salamis, Thermopylae, Carrhae, Guandu, Jutland, Magnesia, Lake Trasimene,
    Pydna, Raphia, Verdun, Thapsus, Caporetto, Warsaw, Jerusalem 1099, Myriokephalon, Alarcos, Yamen). Home pictures
    likewise ("-" for those twenty).
  - **Two entry pictures taken off** ("nopicture"): the Battle of Uhud and the Companions of the Prophet carried
    miniatures that show Muhammad.
  - **Links:** 100 exclusions read from the scans (ships and units named after people and places: HMS Ramillies, the
    Knyaz Suvorov, the Trieste Division; historians named David, Wells and Engels; "Sucre" the general as the city,
    "Rustam" as the hero of the Shahnameh, "Francis I" of Austria as the French king, "King John" of Bohemia, of
    France and Sobieski as John of England) and 56 profile-only forms for commanders' short names (battles2/forms.js).
    Besides link-audit.js caps, a battle's single year makes a date test strong: every link to an entry dated far
    from the battle was read.
  - Seen and left: the encyclopedia has two entries for Francis I of France (francis-i, without a picture, and
    francis-i-of-france).
- **The second wave of cities, 90 (23 Nov 2026; 110 in all; scripts/kinds/cities2/):**
  - **The list** (list.tsv, names.tsv with each region by hand): every region and age, among them ruined cities (Persepolis,
    Nineveh, Palmyra, Susa, Ctesiphon, Pompeii, Mohenjo-daro, Taxila, Pataliputra, Angkor, Karakorum, Merv, Meroë, Copán,
    Palenque, Chan Chan). A ruined city has an end year; a living one none.
  - **Each city:** one Sonnet writer with CITIES-GUIDE.md and JOB-CITY.md from the saved article (wp/<slug>.txt, and
    wp/<slug>-history.txt where the city has a history article of its own), check-drafts.js, the editor's read and
    exact-pair fixes (edits/fix-city1..8.js through apply-fixes.js). Six were revised from a second saved article where
    the city's own said too little of a hard chapter (Malacca City; Huế in 1968; Addis Ababa in February 1937; Honolulu
    in 1893; Nanjing in 1937; Santo Domingo's Taíno and enslaved people). Dates set by hand: Shanghai starts in 1074 (the
    market town, not the first settlement of the region), Pataliputra ends c. 637, Palmyra 1932.
  - **References** from each article's own book list (picks.tsv, refs.js): 51 cities have books, 39 none.
  - **Emblems** (emblems.txt, "Name|entry slug"): the city's own entry picture cropped square, or a landmark's where the
    entry shows a skyline, a map or a flag (the Kremlin for Moscow, Dublin Castle, the Arg of Karim Khan for Shiraz); a
    letter for Antioch, Ctesiphon, Pataliputra and Addis Ababa.
  - **Links:** 89 exclusions (excl1-3.tsv through add-excl.js, which checks every profile and entry before it appends:
    the Sydney Gazette as Sydney in Nova Scotia, John Cotton as the fibre, Homer Plessy as the poet, the Bronze Horseman
    as bronze, Timur Shah as Timur, the Hindu Shahis as Hinduism, the Liu Song as the Song dynasty, "present-day Benin"
    as the Benin Empire, the Syriac Orthodox Church as the Eastern Orthodox, King Denis of Portugal as a king of Gabon,
    the emperor Titus as the saint, Seoul's Five Grand Palaces as Bangkok's, Aleppo's Great Umayyad Mosque as
    Damascus's); four profile-only forms (forms.js: Afonso I and King Denis on Lisbon, Sviatoslav on Karakorum, Titus on
    Pompeii); two sentences reworded where the entry is right elsewhere on the page ("Batu-Möngke Dayan Khan" linked
    Möngke, "Emperor Taizu of Liang" the Song founder). A form whose row exists for another profile is not inserted by
    forms.js: add the profile to that row by hand.
  - **The pictures find wrong links the audits miss.** link-audit.js reads links whose text is not the entry's own name;
    a namesake linked by its exact name ("the Hagia Sophia" of Thessaloniki, "the Red Fort" of Agra, "The Prince of
    Płock" as Machiavelli's book) shows only when its picture stands on the sheet. Read the sheets for that too.
  - **Section pictures** (pictures/city-propose.js, newsheet.js, city-picks.js; refuse.txt): per section the first
    pictured entry it links, a monument first, then a site or object, a person, a text, an event; never the city's own
    entry, no picture twice in a profile. Looked at on sheets over five rounds (243 refused; a refusal holds for every
    section of that profile): no maps, flags, arms, logos, modern city views, modern statues and busts, later imagined
    portraits, generic terms (bishop, sultan, madrasa), or a picture of another place than the one meant (the Apadana of
    Persepolis for Susa's mound). 368 pictures on 89 cities; Anuradhapura has none.
  - Regions are uneven in the older data too (Bukhara, Herat, Merv and Kabul stand with the Islamic Middle East as the
    Seljuks do, Samarkand with Central Asia as the Timurids do): left.
- **The second wave of journeys, 51 (23 Nov 2026; 65 journeys, 864 stops; scripts/journeys/src/wave2/):**
  - **Each journey:** one saved article, a Sonnet writer with JOURNEYS-GUIDE.md and JOB-JOURNEY.md, check-journeys.js.
    A journey needs six stops the article places (the first wave had asked eight; the Hijra has four). ledger.md has
    every candidate: 63 tried, 51 kept, 8 skipped because the article gives no route (Barth, Ennin, Ibn Fadlan, Kon-Tiki,
    Orellana, the Ten Thousand, Yijing, Zhang Qian: skipped/), 4 held as thin or inferred (Benjamin of Tudela, Ibn
    Jubayr, the Oregon Trail, the Emin Pasha relief expedition: held/).
  - **The editor's rule for dates:** a year the writer inferred or set as a placeholder becomes null (the stop shows no
    date); a year the section's heading or the sentence before gives is kept (years.js, dateyear.js). An inferred ORDER
    of stops means the stop goes or the journey is held.
  - **Points:** as before, the entry's point or Wikidata's for the article named in "wp". About sixty stops had none or
    a wrong one (a disambiguation page, a namesake: Kamalia in Pakistan for the town in Mali, a cape for a strait):
    titles-test.js tries a title before it is written in; a place whose site is unknown (Mabila) is told in the
    journey's ending, not drawn. jfix.js with jfix1..6.js holds the changes.
  - **The picker by age** (make-journeys.js ERAS and eraOf, journeys.js setEra, .jr-eras): five buttons (Before 1500,
    1500 to 1699, 1700 to 1799, 1800 to 1899, Since 1900) with their counts; only the chosen age's journeys are offered,
    on phones in one row that scrolls sideways; the age of the journey in the address is set before the first paint.
    Without scripts every journey is listed. journeys.tsv is in order of time. A stop's text is 12 to 50 words (the
    test checks it).
  - Kids mode leaves out 33 journeys of war, conquest, removal and enslavement (data-kids="0").
- **The fourth wave of works and lives (23 Nov 2026; 111 works, 128 lives, 1,226 profiles; scripts/kinds/works4/ and lives4/):**
  - **The lists** (list.tsv, names.tsv, rank.tsv): 59 works (texts from Plato's Republic and the Art of War to On the Origin
    of Species; sites and buildings from Göbekli Tepe and Lascaux to Himeji Castle and the Statue of Liberty; the Benin
    Bronzes, the Book of Kells, the Mona Lisa) and 36 lives (Socrates to Martin Luther King Jr., with floors by region; no
    living people). One Sonnet writer each with JOB-WORK.md or JOB-LIFE.md from one saved article, check-drafts.js, the
    editor's read and exact-pair fixes (edits/fix-work1.js, fix-work2.js, fix-life1.js through the battles' apply-fixes.js).
  - **What the read found:** the Art of War's article named a first commentator "Kai Wen" (a slip of the article: the name is
    left out); the Histories of Herodotus had been dated by the author's birth (a second saved article, the work now starts
    c. 430 BCE); Tagore "the first non-European to win a Nobel Prize" contradicted the article's own body (now "in
    Literature"); Akhenaten's regnal years became years BCE in the event labels. The Potala Palace is held (works4/held/):
    two of its sections were too thin.
  - **Entries:** 22 works and one life (Truganini) had none: make-work-entries.js (a fifth field makes the entry a person).
    "The Republic" links only as "Plato's Republic" or "Republic of Plato". Pictures by eye (works4/pics/picks.txt);
    pictures.js apply re-serialised added-entries.json again (relay.js restored it) and the entries, already applied, needed
    "pictures" rows (works4/pics/pic-rows.js inserts them as text).
  - **Links:** 99 exclusions (works4/excl1.tsv from the audits, excl2.tsv from the picture sheets, through
    cities2/add-excl.js): fourteen modern scholars named David as King David, Indira Gandhi as Mahatma Gandhi, Martin Luther
    King III as Luther, Jesus College, Project Gutenberg, the Counter-Reformation as the Reformation, Nana Sahib and the Akan
    title Nana as the goddess Nanaya, "Midway through" as the battle, Mexico's and Belgium's Liberal Party as the British
    one, Sir John Marshall the archaeologist as the American judge, Sigiriya's Lion Gate as Mycenae's, the Patio de los
    Naranjos as the Maya city Naranjo, the Plan de la Noria as the water wheel, Ethiopia's Council of Ministers as the
    European Union's. "Francis I" on the Mona Lisa went to a Duke of Nevers; with him excluded it goes to the French king.
  - **Emblems:** the profile's own entry picture cropped square (emblems.txt); a letter for the Arthashastra (no picture),
    Hadrian's Wall (a map), Chandragupta Maurya and Yaa Asantewaa (modern statues). Home pictures likewise ("-" for those four).
  - **Section pictures:** works4/pics/wl-propose.js (the cities' proposer with the sections of works and lives, leaving out
    excluded links; refuse.txt), three rounds on sheets: 371 pictures on 94 profiles; Göbekli Tepe has none.
  - **Whose Life?:** make-whose-life.js ALSO and ALSOBOX: Martin Luther King's "King" (a title word by the general rule) reads
    "this person", and "Jhansi" (after the name's "of") is boxed. Read --show for a new life whose name holds a title word or
    whose "of" names a small place.
- **The third wave of movements and the second of ideologies (23 Nov 2026; 61 movements, 43 ideologies, 1,275 profiles;
  scripts/kinds/moves3/ and ideas2/):**
  - **The lists** (rank.tsv, list.tsv made by edits/mklist.js): 27 movements and 24 ideologies, one Sonnet writer each
    with JOB-MOVE.md or JOB-IDEA.md from one saved article. Brahmo Samaj was a skip (about 600 words of history in its
    article); Juche is held (ideas2/held/): its article names no famine, camps or executions, so the record in power
    could not be told. 26 movements and 23 ideologies merged.
  - **The editor's read:** every draft's facts, takeaways, events and summary, and the "power", events and outcomes
    sections of the hardest (Nazism, Stalinism, Marxism–Leninism, antisemitism, Social Darwinism, Ba'athism, manifest
    destiny, Mau Mau, the Ghost Dance, Donghak, Wahhabism). edits/spell-fix2.js turns -ize into -ise outside quotations;
    fix-move1.js, fix-move2.js, fix-idea1.js, fix-idea2.js hold the changes (single-year event labels; Wahhabism starts
    with the pact of 1744; neoliberalism's region is Europe, where it was named; references in the house form). A decade
    or century as an event label ("1930s", "Late 19th century") is read by eventYear and may stay.
  - **Entries:** 25 had none (Marxism, antisemitism, Surrealism, the temperance movement …):
    scripts/kinds/make-kind-entries.js <rows.json> (moves3/entries.json) writes them from the profiles' summaries as text
    at the end of added-entries.json. The Unification of Italy's own entry is italian-unification.
  - **Links:** 64 exclusions (moves3/excl1.tsv, excl2.tsv): eleven more modern Davids, Frances Willard as France, New
    London as London, Abraham Darby and Abraham Mapu as Abraham, Moses Mendelssohn and Robert Moses as Moses, Solomon
    Northup, Josiah Strong, Gilbert Tennent as Humphrey Gilbert, Cotton Mather as cotton, the Tea Party as tea, the
    Quaker Renaissance, Orthodox Jews as the Orthodox Church, the Minnesota State Capitol as the Capitoline Hill, Zou
    Rong as the Rong people, Salah al-Din al-Bitar as Saladin, Abd al-Aziz ibn Baz as the Fatimid caliph al-Aziz.
  - **Emblems:** letters, or a word of the movement's own script (三一, 戊戌, 新, 東學, 三民, 墨, a Hebrew he, an Arabic jim);
    never a party's, a regime's or a faith's symbol. **Pictures:** moves3/pics/mi-propose.js, three rounds, 198 on 49
    profiles: no logos, flags or emblems, no generic pictures (Jesus, the Bible, the Quran), no present-day leaders, no
    Hitler, not the photograph of the dead child at Soweto. Home pictures set by hand where the first section picture
    did not stand for the subject; Nazism, Stalinism, antisemitism and Social Darwinism are hidden from the featured
    rotation.
- **The third wave of religions (24 Nov 2026; 51 religions, 1,296 profiles; scripts/kinds/rel3/):**
  - **Each religion:** one Sonnet writer with JOB-REL.md from one saved article: the profile (out/<slug>.json) and its
    faith map (out/<slug>.faith.tsv). 27 were tried, 21 merged. Cheondoism and Māori religion were dropped as too thin;
    Aztec and Akan religion were writers' skips and Inca and Serer religion are held (held/): their articles date almost
    nothing, and no year may come from memory.
  - **Maps:** writers gave years of their own to places the article does not date ("1950", "1960", "2015" for a
    diaspora). edits/fix-maps.js takes those lines out or sets the year the article gives (29 lines). Mormonism's years
    for Kirtland, Nauvoo and the Salt Lake Valley come from a second saved article (wp2/mormonism-history.txt).
    edits/faiths-add.js appends the blocks to scripts/faiths.tsv after checking each line's fields, and gives
    scripts/faiths-side.tsv the new works and lives (and the Vedic religion its row). A small or recent faith has few
    areas (Hittite religion two, Samaritanism two): that is all its article supports.
  - **Entries:** 13 had none (make-kind-entries.js, rel3/entries.json). "Ahmadiyya" alone is no pattern (a Sufi order
    bears the name: the Salihiyya entry); the entry links by "Ahmadiyya Muslim Community", "Ahmadiyya movement", "Ahmadis".
  - **Links:** 20 exclusions (excl1.tsv, excl2.tsv): Mirza Ghulam Ahmad as the ghulam, Sydney as the town in Nova
    Scotia, Columbus, Ohio, as the navigator, the Witnesses' Bethel as the biblical town, ibn Bahlul as Bahlul Lodi, the
    Caliph's electors as the prince-electors, "Black Rome" as Rome, the Gulf of Benin as the Benin Empire, a Maya New Year
    ritual as the Babylonian akitu.
  - **Emblems:** the initial, or a character of the faith's own name (天, 무, व); never a sacred symbol of a living
    faith. **Pictures:** rel3/pics/rel-propose.js, three rounds: 35 on 16 profiles; no generic pictures of figures a
    faith only names (Moses, Noah, the Kaaba). Five profiles have none.
  - Seen and left: the encyclopedia has two entries for Hu Shih (hu-shih and hu-shi); "Council of Ministers" links the Council
    of the European Union and "Yale" the Welsh commote Ial wherever they stand; Victor Hugo's entry links his novel's title
    to the cathedral.

- **The held items, written from a second source (24 Nov 2026; scripts/kinds/held2/):** seven of the items held back in
  the waves above were written again from their own article plus a second saved one (held2/wp holds both joined; list.tsv
  names the second articles): Juche (the famine and the human-rights record from their own articles; the power section cut
  by the editor to what is attributed, edits/edit2.js; a sentence comparing a present-day leader removed; hidden from the
  featured rotation; emblem 주), the Potala Palace, Inca religion (ends c. 1572; map years 1532, not 1533) and Serer
  religion (both with faith maps, edits/faiths-add.js), the battles of Adrianople and the Somme with their plans
  (scripts/battles; "article": "held2/wp/<slug>"), and the Oregon Trail (66 journeys; its stops carry no dates: the trail
  as it was travelled, not one crossing). 1,302 profiles: 105 battles, 112 works, 44 ideologies, 53 religions. Nine link
  exclusions (excl1.tsv). Still held: Sekigahara (no plan), Talas, Kulikovo, Bannockburn, Changping, Fei River, Chacabuco
  and Stamford Bridge, and the journeys of Benjamin of Tudela, Ibn Jubayr and the Emin Pasha relief expedition.
- **The held items tried once more (25 Nov 2026; scripts/kinds/held3/: JOB-BATTLE.md, JOB-JOURNEY.md, wp/, out/, the
  editor's edit-*.js):** each with its first article joined to second ones, also from other language editions (the
  Japanese, Spanish, Russian, Chinese and French Wikipedia; fetch-articles.js <list> <dir> <lang>), read by the writer
  in that language and quoted in it.
  - **Written:** Sekigahara's plan (the Western line as the Sekigahara gunki taisei of 1713 places it, the Eastern
    contingents by the enemy each attacked: the Japanese article's summary of that one account, said in the note),
    Chacabuco (the Spanish article places both divisions and the royalist battalions by wing) and Kulikovo (the Russian
    article gives the regiments' places after the Tale of the Rout of Mamai; the Horde is one body), both with profiles;
    the journeys of Ibn Jubayr (two legs; Mecca and Medina are named without an order and not drawn) and the Emin Pasha
    relief expedition (Fort Bodo and Usambiro have no article to take a point from and are told in their neighbours'
    texts). 1,304 profiles, 107 battles, 68 journeys.
  - **Still held, and why a further article will not help:** Talas, Stamford Bridge and Bannockburn (the site or the
    order of battle is unknown or disputed in every source), Changping (the English and Chinese articles put the armies
    on opposite banks), Fei River (both armies are placed, but nothing says how either was drawn up: two blocks are no
    plan), Benjamin of Tudela (a list of towns with no date and nothing that happened in them).
  - **The Battle of the Kalka River (25 Nov 2026; the user asked for it; scripts/kinds/held4/):** never a candidate
    before. Its English article does not place the Mongols; the Russian one gives the order of crossing, the Kievan
    camp on the west bank, the Mongol advance guard, main body and right wing. The plan and the profile follow the
    Russian telling throughout and name the other in "How We Know" (edit-plan.js, edit-prof.js: the editor's changes;
    Lutsk and Kursk stand in the centre, where the Hypatian Chronicle puts their princes). "Kalka" alone is the town in
    Haryana and "Galicians" the people of Spain: both excluded on the profile. Subutai's banner has no portrait (a
    later imagined woodcut). 1,305 profiles, 108 battles.
  - **A new plan needs make-battle-maps.js BEFORE regen-profiles.ps1** (the builder runs the tool only after the
    profiles were regenerated, so the three pages went out of the first chain without their fields), and a new
    profile its poster (make-posters.js profiles --only=<words>) before the strict crawl.
  - **check-battle-maps.js:** a plan may carry "alias": {English name: the article's own words for it} for names the
    texts write in English and the article in another script; a Chinese or Japanese quotation needs six characters.
- **Which Battle Is This?** (/games#battle, 24 Nov 2026; the 19th game): one battle a day for everyone (UTC; #1 = 27 Nov
  2026; before that day the page shows #1), shown as its own field (battle-map.js, data/battles/<slug>.json) with the
  names taken off; eight battles to choose among; five answers. Each wrong answer puts a kind of name back: the ground,
  the century and region (a line of text), the two sides and their formations, the commanders; the finish shows the
  field in full with its words.
  - scripts/tools/make-battle-game.js (run by build-pages.ps1 after Whose Life?): scripts/battle-game.tsv (APPEND only; no
    battle again within sixty days, those never dealt first), battleq-data.js (BATTLEQ {d0, b: [[name, slug, date,
    region, century]], p: [[battle, [seven others]]]}; the others: same region or age first) and BATTLEQ_SRC in /games.
  - games.js BattleQ (MODS.battle, window.epochBattleQ; masked(field, level) makes the copy that is drawn, on a fresh
    element each level since BattleMap.mount keeps one player per element; epoch-games battleq-<n> {g, done, w},
    battleq-streak). Its tab, lobby card (New until 24 Dec), a column on My Week, a row on /today, its calendar on
    /past-games, My Passport (19 games). Kids mode leaves it off the lobby and the tabs (.gm-nokids), as conflicts are
    kept out of the other games there. Styles gm-bq-*. games.js?v=24, passport.js?v=17; scripts/tests/which-battle.js.
  - scripts/kinds/held2/edits/add-battle-game.js did the wiring once: the list of places a new daily game goes.
- **Battle fields redrawn, and more steps (24 Nov 2026; the user: "the battles weren't that simple to have only 7 steps
  … make the terrain details more realistic. Improve the icons as well"):**
  - **Ground (battle-map.js terrain, curve, scatter, houses, across; the "ground" rules of shared.css, written once by
    scripts/battles/css-ground.js):** hills, ridges and mountains with a cast shadow, a slope lit from the upper left
    (radialGradient <pid>-relief), hachures and lighter levels; woods as scattered tree crowns over a floor, marshes as
    reeds and pools (scatter(): seeded by the shape's own points, so every visit draws the same); rivers and streams
    with banks and a glint; seas and lakes with a shore and ripples, land in a sea with surf; roads as tracks, walls
    with towers, ditches; towns and villages as roofs askew (houses()), forts with corner towers, bridges and fords
    turned across the nearest river (across()); a faint grain on the ground (waves on a sea field) and a vignette.
    The ground is drawn from the bottom up (ORDER) and every name goes on top of it. Formations cast a small shadow.
  - **Pictures by age:** make-battle-maps.js gives each field its year (data.y); iconOf(): foot and light troops a
    sword and round shield before 1500, a musket to 1899, a helmet from 1900; ships galleys before 1580 (Lepanto was
    galleys), sail to 1859, steamers from 1860. Spearmen, chariots, guns and tanks were redrawn.
  - **Steps:** three to fourteen (check-battle-maps.js, BATTLE-MAPS-GUIDE.md section 6): one for every movement the
    source tells in order, never padded. scripts/battles/more/JOB-MORE.md was each writer's brief (Sonnet, one or three
    battles each, from the plan's own article): 99 plans revised, 5 left as they were (Adrianople, Issus, Raphia, the
    second battle of Panipat, the Battle on the Ice: their sources tell no more), 649 steps became 1,026; every plan
    clean; the editor read a sample of sheets and compared every revised plan with the old one for lost fields
    (edit-more.js: two sentences). Fourteen formations stay the limit: several writers left a movement out for want
    of a block (Ney's attack at Waterloo, Anderson at Gettysburg).
  - scripts/battles/closeup.js <dir> <slug> --at=<phases> [--light] [--phone]: one phase full width, for judging the
    drawing. The step buttons wrap (.bf-dots).
- **The field as a map, the battle as a film (24 Nov 2026, later; the user chose: military map symbols, ranks of marks,
  a topographic map with a legend, and marching, fighting, continuous play with pause and a camera).** battle-map.js was
  rewritten; this replaces the "Ground" and "Pictures by age" paragraphs above (shaded relief, tree crowns and the
  shield, musket and ship pictures are gone). The plans are unchanged: nothing here adds a fact.
  - **Ground (terrain, groundKey, GROUND):** contours over a height tint (every third heavier; more and closer on a
    mountain), woodland as a tint with tree signs, marsh as the tuft sign, water blue with a bank line, cased roads,
    walls with towers, ditches, buildings as black blocks, forts with bastions, bridges and fords across their river.
    The legend (ul.bf-key) lists the sides, the kinds of formation on the field (li.bf-key-u) and only the ground the
    field has (li.bf-key-gr). scripts/battles/css-field.js writes the whole style block of shared.css (re-runnable).
  - **Formations (BODY, body, markEl, TAG, tag):** rows of marks in the side's colour, no box; spacing and mark by
    kind (close squares for foot, loose dots for light troops and archers, ovals for horse, hulls for ships, a gun,
    tank or tent sign). Beside the name a framed symbol: crossed lines infantry, one diagonal cavalry, a dot
    artillery, an oval armour (the military-map signs); the others are made in their manner and named in the legend.
    Hidden: faint, with a dashed outline of the ground held; broken: the marks scatter; destroyed: they lie grey.
  - **The film:** every frame is a function of the time alone (render(t)); phase i is reached by a march (MOVE[i]) and
    then held while its words are read (HOLD[i], by the text's length). Play runs on, Pause holds, the time bar
    (input.bf-scrub) goes to any moment, the numbered steps go to a phase's hold, Next plays one march. Play from the
    opening starts moving within a second. Routes are shallow curves (ROUTE); a formation faces the way it marches
    and its marks lag a little; trails, strike arrows, a flash where lines meet, shots in arcs for archers, guns,
    ships, armour and (from 1500) foot, smoke from 1400 (data.y), a lunge and recoil in close fighting (buildFx, runFx).
  - **Camera (camOf, setView):** the viewBox moves in on what changes in a phase (never closer than about twice; a
    phase that spans the field shows it whole); names scale and stay in view (--bf-fs, --bf-z). "Whole field"
    (button.bf-cam) turns it off. Reduced motion: no film, no camera, no time bar: steps at once.
  - **API for tests** (root._bf): go, seek, time, total, starts, phase, playing, camera(on), view. A slowed phone (4x)
    spends 6-8 ms of script a frame on the fullest fields (about 600 marks). scripts/tests/battle-maps.js (18 checks).

## Full check of 26 Nov 2026 (the user: "run a full check … find the lackings … what more can be done to increase visitors and retention")
- **The check** (outputs in %LOCALAPPDATA%\epoch-tools\fullcheck): seo-audit, snippet-audit, title-audit, escape-check,
  crawl-static --strict, look-contrast, completeness, crawl-browser (desktop, phone, Kids, dark: 175 pages each),
  layout-audit, a11y-audit in three modes, link-colour-audit. Nothing failing but what is listed here:
  - links in a `.ref-note` were the browser's blue on /encyclopedia/wars and /encyclopedia/quotations (2.08:1, dark):
    `.ref-note a` in the "WCAG 2.2 AA" block;
  - /empire/, /religion/, /language/ and /government/ had no link in any page's own markup: every kind index now ends
    with "Other profiles: …" (make-kind-indexes.js, p.kx-others);
  - the Secularism entry's description equalled the ideology's teaser (a "w" fix);
  - nine works of entry-sources.json carried stray dots from Wikipedia's templates ("Kamal S. . Salibi").
  - Left: /centuries/ bar and the map nodes (a11y, as before); layout-audit's 1,630 lines are LEVEL notes of the
    footer's unequal columns, /race's screen-reader label, France's folded timeline and the Write keys.
- **What is lacking** (completeness.js, 26 Nov): 1,348 entries of weight 4+ without the longer text; 495 of weight 5+
  without a picture; 303 people and 70 events undated; 1,478 states without a picture; 128 profiles without references
  (cities 43, battles 33, works 26); 17 profiles with no section picture; 39 songs without a performance, 32 without
  their public-domain words. Only a third of the entries with a confirmed article have the longer text. The only
  Search Console export is of 14 Nov: nothing since is measured.
- **Retention, built:**
  - **Home, "Continue where you left off":** the next unread stop of the reading path being followed (epoch-path,
    epoch-seen) is the first card (a.hc-path#home-continue-path; opening it moves the path on), shown even without
    recent pages; from the second day in a row "N days in a row →" (a#home-continue-run, to /today; epoch-visits, counted
    as /today counts it). scripts/tests/home-continue.js.
  - **A script that does not arrive, on the other hand pages:** scripts/tools/page-recover.js [--check] writes a
    one-line snippet after the shared-nav.js tag of profiles, explorer, quiz, faiths, passport, search, compare and
    race: with EMPIRES or initNav missing the page loads itself again, at most twice (sessionStorage epoch-again).
    scripts/tests/pages-recover.js. The generated pages still have none (the service worker asks again for them).
  - **Kids corner:** "Stories of the peoples" also lists the 30 stories of the faiths and the 31 of the movements,
    each behind a fold (details.kc-tales-more); the build:kids-tales markers now hold the lists themselves.
- **Posters for essays and months** (make-posters.js kinds `essays` and `months`; essay-<slug>.jpg, month-<name>.jpg):
  an essay's own picture and the home pictures of the profiles it lists (none of a hidden profile); a month's poster
  takes the first pictures of its built page's events: no maps, no picture on more than two months, none of MONSKIP (a
  present-day leader, Stalin). All 26 looked at on contact sheets. The month pages name theirs only in a full build;
  both kinds are in the image sitemap. Re-draw `essays` after an essay is added, `months` after a full build that
  changed the month pages.
- **References for 34 more profiles** (scripts/kinds/refs-from-sections.js list | write <picks.tsv>; refs2/picks.tsv):
  where article-refs.js found no book list, the works the profile's article cites (SECTION_SOURCES), numbered and
  chosen by eye: only works about the subject itself, "-" where none is (12 of the 46 that had cited works). 94
  profiles still have none.
- **A daily calendar reminder on /today** (p#td-cal in "Come back tomorrow", today.js icsText; from the second day with
  a visit, never in Kids mode or an in-app browser): a link that downloads epoch-today.ics, made in the browser: one
  event a day at 08:00 by the reader's own clock (a floating time), linking /today. Nothing is sent anywhere; with
  consent the event calendar_reminder (/privacy says so). window.epochToday.ics(date); tests/today-page.js.
- **Pictures for the well-known entries without one (26 Nov 2026):** of the 495, 363 have no confirmed Wikipedia
  article (no row in entry-wikidata.tsv: peoples, ideas and places such as Arabs, Berbers, Amun, Akkad), so
  pictures.js cannot look for them; 32 were looked at in R3 and 6 are under "nopicture". The 94 tried gave 33 pictures,
  all flags of country entries of wave ms1: 31 had their img in added-entries.json and never reached the applied entry
  (the gap of R3 again: "pictures" rows now), Georgia and Taiwan were new. The rest offered only maps, logos, party
  flags, modern busts or a generic flag: left without. Confirming articles for the 363 (entry-wikidata.js --report,
  entry-wikidata-manual.tsv) would open sources, pictures and longer texts for them: not started.
- **Proposed and not built** (the plan's order): references and section pictures for the
  profiles without; pictures for the 495 well-known entries; longer-entry waves chosen from a new Search Console export
  (positions 4-12 first); hubs for treaties and capitals if the export shows them; passport stamps per subject hub. The owner's: a new export, sending the newsletter, the feedback files.
- **The export of 25 Nov (a three-month total: 24 Aug to 23 Nov; 8,574 clicks) and what it steered:** clicks are back
  at about 345 a day after the dip of 6 to 15 November; the average position has not moved (8 to 9); phones have a
  sixth of the impressions and nearly half the clicks. A three-month export cannot be compared per day with a 28-day
  one (gsc-compare.js prints such a table all the same: do not read it): ask the owner for 28-day exports. The
  longer-text campaign is in fact finished (23,294 done), so the entries Google shows without a longer text were almost
  all entries with NO confirmed article: 169 of them. resolve-titles.js searched each, the editor read every candidate
  against its entry (the work folder %LOCALAPPDATA%\epoch-tools\gsc-nov25: join.txt, picks.tsv, verify.js, confirm.js,
  rows.js): 66 have an article of their own (entry-wikidata-manual.tsv, "editor" rows of entry-wikidata.tsv), 43 got the
  longer text (wave w85, three writers; 22 articles too thin), all 66 a Sources section. The other 103 lead only to a
  broader article, a namesake or nothing.
- **Wave w86 (26-27 Nov 2026; the user: "newsletter done.. do the rest"):** the 741 confirmed entries the ledger had
  gained since 17 Nov (the country entries of wave ms1, well-known people, events and ideas): 713 with an article long
  enough, 36 batches, 711 written (267,000 words), 2 writers' skips; the ledger is at 24,048 done and nothing open.
  The session runs at most twenty writers at once: start the rest as reports come in. What went wrong and how it was
  mended:
  - five writers printed the article's version where it differs from the entry (Nostradamus's quatrain counts,
    Gorky's death, who set the Easter rule, the first Somoza year): each was sent back by SendMessage to print
    neither. The prompt now says so in one line ("Where an article disagrees with the entry, print NEITHER version").
  - 76 texts ran to 430-600 words (the checker lists the count and does not flag it). A trimming agent wrote a
    script that deleted low-scoring sentences unread, which broke the sense in 27 of them ("Peter did so after the
    arrest" with the prediction cut). Three readers then read all 76 in full and repaired them from the saved
    articles. NEVER let a trim be done by score: say in the brief that every cut is read, or better, give the
    writers the hard cap ("Keep each text to 260-420 words") from the start, as the last batches had.
  - the wave folder's helpers\lengths.js counts the words of every text: run it before gathering.
- babito-dynasty was folded into babiito-dynasty (fold-entry.js; three profiles rescanned). The item of Udayana
  (king) stays with the entry vasavadatta as the editor's "redirect" row of an earlier round.
- A quoted heredoc in Git Bash turned `'\\n'` into a line break once more (a patch of kids-stories-merge.js): such
  scripts are written with the Write tool.

## Every map is a globe (27 Nov 2026; the user: "All maps in the spherical or globe format, no flat maps")
This replaces what the sections above say of flat maps, maps/world.svg, MapSvg, the Flat map switches and the Equal
Earth inverse in enc-page.js. Not maps of the world, and unchanged: the connections map (a network), battle fields
(plans of one field), the timeline.
- **The projection:** scripts/lib/geo.cs Ortho, OnGlobe, ToLL, OrthoRing (a ring's near side, closed along the limb by the
  shorter arc), OrthoRings, GlobeLand, GlobeGraticule. build-pages.ps1 "Globes" block: $RINGSLL (the land in degrees),
  $STATELL (every state in degrees, approximate places with their spiral), $STATEW (on the world map).
- **Shared pictures, maps/globes/*.svg** (GlobeFile; 10000 x 10000, the sphere's radius 4900, fixed gold colours and a
  shaded sphere, as world.svg was): west (115 W) and east (65 E), home (20 E, 16 N: where home-globe.js starts) and a grid
  of 48 (g<lng 000-330><n60|n30|00|s30>). 51 files, 2 MB; deployed with maps/. maps/world.svg is still written
  (pages kept in readers' browsers name it) and used by no page: drop it after December.
- **World maps are two hemispheres** (MapWorld, W2XY; svg.map-world.map-globes, viewBox 0 0 20400 10000, the western disc
  round 5000, the eastern round 15400): century and year pages, the countries index's bubbles, the kind indexes of
  cities, battles and lives (make-kind-indexes.js EE is the same rule in JS). A point belongs to the hemisphere whose
  middle it is nearer; the split runs at 25 W and 155 E.
- **Locators are one globe** (MapGlobe with GlobeNear's grid globe, GXY): an entry's "On the map", a person's
  birthplace, a state's locator (ties only to states on the near side, clear of the rim), the worksheets' numbered map
  (the globe nearest the middle of the twelve best-known states; numbers only within about 65 degrees of its middle),
  the home page's still picture (the turning globe replaces it as before).
- **An entry's locator is a pair** (28 Nov 2026; LocPair, span.loc-pair): the closer view first (svg.map-near: the same
  grid picture through a viewBox a third as wide round the dot, cut to a disc by border-radius, so nothing more is
  fetched) and the whole globe at 31% in its lower left corner. Entry "On the map" and a person's birthplace; the state
  locator and the worksheets keep the single globe. Entry pages change only in a full build.
- **A country's map** is a globe turned to the country's label point and drawn close (R 159.155 units, the old plane's
  scale at its middle): its own sphere, meridians and parallels (.map-sphere, .map-grat; 5, 10 or 30 degrees by the
  view's width), the land cut to the view, the country lit. svg.map-cty carries data-globe="lng,lat,R": enc-page.js
  turns a click back into a place with the orthographic inverse. $CINFO.view stays the Equal Earth box the atlas's
  ?c= data is made from.
- **A world map turns** (28 Nov 2026; world-turn.js, loaded by enc-page.js with d3-geo and globe-land.js on the press; WT_V and
  WGLOBE_V stamped into enc-page.js by the builder): enc-page.js wraps every svg.map-globes in span.wt-box and lays
  "Turn the globe" (button.wt-go) over the empty ground between the discs, so nothing moves. Pressed, the picture's
  dots and circles are read back to degrees (WorldTurn.inv), the two images go, and one globe is drawn in the same
  SVG (map-sphere, map-grat, map-land; viewBox -60 -60 10120 10120; the box a square of 460 px at most) opened on the
  middle of its dots; a mouse drags it both ways, a finger sideways only (touch-action pan-y), arrow keys and the
  ‹ › buttons turn it; dots behind the globe are hidden (a link's whole <a>); a drag that ends on a link opens
  nothing; "Two hemispheres" puts the markup back byte for byte. scripts/tests/world-turn.js.
- **Reliability (28 Nov 2026):** enc-page.js asks for shared-nav.js again (twice, "?again=N") when initNav is missing, so a
  generated page draws its menu without a reload (tests/pages-recover.js). The browser tests run on GitHub too
  (windows-latest, playwright-core 1.65.0 into scripts/, the runner's Edge, scripts/tests/run.js without mail): they only
  report. Since 19 Dec 2026 in their own workflow, tests.yml (see "Deployment"). Read its log when it is red.
- **The three globe pages have no flat view:** atlas.js and journeys.js lost the flat map's code and SVG on 28 Nov (atlas.js
  60 to 48 KB, atlas.js?v=12; EE stays for window.epochAtlas) and maps/basemap.js is no longer written or deployed;
  faith-map.js keeps its flat code unreached (view always 'globe': its areas and marks are built once for both
  views, so the cut needs care). On a close view GlobeGraticule samples a line every twentieth of its step (a small
  country's meridians stopped short of the map's edge). Where the
  globe cannot be loaded each says so and offers "try again"; the atlas's list, a journey's stops and a century in
  words stay readable. ?view=flat and the stored epoch-atlas-view, epoch-faith-view, epoch-journey-view are ignored.
- **Posters** of countries and centuries copy the page's map, so they are globes too: re-draw them after a build.
- scripts/tests/globes.js (the built pages: no flat picture, dots on their discs, every globe file there, no flat view).

## Articles confirmed for the well-known entries (28 Nov 2026; the check's C2)
- **The gap:** 755 entries of weight 4 and up had no row in entry-wikidata.tsv (general subjects such as Arabs, Christianity,
  Cairo, the Silk Road: nothing but the name agreed, so entry-wikidata.js refused them), and so no sources, map point,
  title label or longer text.
- **How:** resolve-titles.js searched each; the editor read every candidate's description against the entry, then the
  opening of every pick that was a redirect, a disambiguation page or a title of the editor's own. The work folder is
  %LOCALAPPDATA%\epoch-tools\c2 (list.js, join.js, picks.tsv, verify.js, repick.js, confirm.js, rows.js, dupes.txt).
  519 confirmed ("editor" rows). Then entry-sources.js --list, entry-wd-claims, entry-wddesc, entry-wd-places,
  entry-wd-family, and wave w87 of the longer texts (505 in 26 batches, 492 gathered, 13 skips).
- **Taken back after the writers' reports:** Timber (the article Lumber is the modern material and industry); Petén goes
  to the Petén Basin, not the modern department. A writer's skip "the article is the modern concept" is the sign of a
  wrong or too-broad match: read those skips after every wave.
- **Map points taken away** (entry-coords-manual.tsv): seas, broad regions, a steppe realm, a campaign (13 rows); the
  Gupta Empire's item gives a point in Bengal.
- **The readers:** five batches whose writers cut over-long drafts were read in full by a second agent each, which mended
  22 texts (a sentence left without its subject or antecedent). Fars: Wikipedia's "defeated in 333 BC" left without a year.
- **Wrong links in the new texts:** 18 pairs in entry-more-nolink.tsv ("Argos" the city linked the ship Argo, "the Cortes"
  the town of Corte, "Department" the French département, "Hazaras" the region Hazara).
- **Pictures (29 Nov):** 139 of the 370 without one (scripts/entries/c2: list.tsv, cands.json, picks.txt), chosen on
  contact sheets and then by each file's name (13 dropped there: a 5-mina weight for the talent, clay cones from a paper
  museum for Isin, Ngoni warriors for the Nguni, a lake for the Kızılırmak). None for the Hijra (its miniature may show
  Muhammad) or Zoroaster. Four were entries of added-entries.json already applied: they needed "pictures" rows, whose
  credit keys there are artist, licence, source.
- **Seen and left:** "Argos" links the ship Argo on 82 pages (descriptions; the city's entry has no row that wins): move
  the name with a "drop" and a pattern, then rescan, in the round that folds the duplicates.
- **22 duplicates folded (29 Nov; c2\pairs.txt):** amir into emir, arabia into arabian-peninsula, asia-minor into anatolia,
  deccan into deccan-plateau, adil-shah into adel-shah, francis-ii, frederick-ii and leopold-ii into their full-named
  entries, groundnut into peanut, lacquerware into lacquer, sind into sindh, ghulam into ghilman, pippin- into
  pepin-of-herstal, bundelas, toghrul-iii, la-rioja-spain, scilurus, sisodia, baloch, mount-taygetus, wahunsenacah into
  powhatan, shira-muren into xar-moron-river. 243 profiles rescanned (two namesake links excluded).
  - **The fold tool had replaced the old slug as a bare word in the prose too:** "Hamir Singh" became "Hemir Singh",
    "the Pamir" "the Pemir", every "amir" of the Mamluk ladder "emir", a Commons address was broken. Found in the build's
    link diff, put back in 49 places of 19 files (c2\fold-prose.js). fold-entry.js slugRep now replaces the slug only
    where it stands as a slug and reports the words it left. After a fold, read `git diff --word-diff` of the source
    files all the same.
  - A kept entry of added-entries.json needs the old names in its links there (c2\kept-links.js did four).
  - With "Frederick II" now a name of the dated emperor, the name group picked him for Frederick II the Quarrelsome of
    Austria and Frederick II of Prussia on six pages: pairs in entry-more-nolink.tsv, and the Babenberg entry says
    "Duke Frederick the Quarrelsome". Seen and left: the day event of 19 August links "Francis II of France" to the
    emperor (no entry for the French king).
  - Not folded: gokturk-khaganate (the profile Gokturk Empire has it as its own entry), santarem (two link rows),
    legion/roman-legion, unesco-world-heritage-site/world-heritage-site, chaubise-rajya/chaubisi-rajya; and those meant
    apart (crusade/crusades, persia/iran, phoenicians/phoenicia, catholicism/catholic-church …).
- **An exact name beats a plural (build-pages.ps1 LinkDesc, 29 Nov):** a pattern also matches its name with an s, and of
  two matches of the same text the earlier row won, so "Argos" linked the ship Argo on 120 pages, "the Cortes" the town
  of Corte (101), "Sikhs" Sikhism (105), "Lombards" the kingdom (178), "Latins" Latin (44), "Olympias" Olympia (29),
  "Amazons" the river (17). Now a match by the plural (plm) gives way to an entry named exactly so, and to the page's
  own name ("Tartus" on its own page is not Tartu, "Gauls" not Gaul, "Asturias" not Asturia). generator.html's linkify
  and relink-states.js do not have the rule yet.
- **The first word of a page's own two-word name is left plain** ($ownTwo, the same day; written for "Asia" in
  Anatolia's "Asia Minor", it reaches every two-word name and other name): 336 links came off. Most were namesakes
  (Milan Kundera to the city, France Prešeren to France, Islam Karimov to Islam, Paris Lodron, Virginia Woolf, Santiago
  Derqui, Song Jiaoren to the Song dynasty, Sunni Ali to Sunni Islam, Sati Beg to sati, the Rama kings to the god,
  Easter Island to Easter, Ivory Coast to the ivory trade, Hindu Kush to Hinduism, Gilbert Islands to Humphrey Gilbert,
  Astana Cemetery to Kazakhstan's capital); some were right (Aachen Cathedral, Berlin Wall, Munich Agreement, Oslo
  Accords). Where the text names the place again, that mention now links (about 75 pages); on 263 pages the entry is
  no longer linked. Names of three words and more are untouched (Hastings on the Battle of Hastings).
- **The rule narrowed (30 Nov 2026; the user: "do what's best"):** the first word links again when the page is not a
  person's and the word is a PLACE entry (Berlin Wall, Aachen Cathedral, Munich Agreement, Nile Delta); in the longer
  texts it stays plain as before ($script:OWNTWOALL: MoreUnlink would take "[Mexico] City" off again and the later
  mentions would stay unlinked); the 77 pairs of
  scripts/own-two-nolink.tsv (host, place, why; read by eye from the 537 such pairs) stay plain: "Ain" in Ain Jalut,
  "Porto" in Porto Torres, "Gran" in Gran Chaco, Benin City and the Benin Bronzes as the present-day country, "Asia"
  in Asia Minor. A new entry with such a name: read whether its first word is a place entry and add the pair if wrong.
- Ottokar II's pair is gone from entry-more-nolink.tsv: his longer text names the duke "Frederick the Quarrelsome", so
  "Emperor Frederick II" links. The day event of 19 August says "her husband, the king of France" (Francis II of
  France has no entry and the name went to the emperor).
- **References from a profile's own entry** (scripts/kinds/refs-from-entries.js list | write; refs3/picks.tsv): the works
  entry-sources.json holds for the profile's own entry, chosen by eye: 12 more profiles; 82 still have none.
- **References from every book an article names** (scripts/kinds/refs-from-wikitext.js list | write; refs4/picks.tsv,
  picks2.tsv, tidy.js, tidy2.js): the cached wikitext of the profile's article (refs-cache; nothing fetched), every
  cite book in notes and lists with any publisher, plain book lines too; the editor picks only works about the
  subject, its campaign or its site (never guide books, novels, general encyclopedias) and tidies names and
  publishers' slips. 55 more profiles; 27 still have none (their articles name no such book: Thebes, Samarkand,
  Barcelona, Kathmandu, Seoul, Honolulu, Issus, Leuctra, Pydna, Raphia, the Nile, the Principia, the Potala …). An
  article not yet cached is fetched by profile-section-sources.js --out=<scratch file> <names>.
- **References from second articles** (refs-from-wikitext.js fetch | list | write with --second=scripts/kinds/refs5/second.tsv:
  profile, then further article titles, | between; cached as r2-<title>; Wikipedia answers 429 after about fifteen: wait
  the Retry-After and run fetch again): the war's, campaign's or commander's article for a battle, "History of …" for a
  city. refs5/picks.tsv, tidy.js (Murasaki Shikibu's two by hand from her article's plain list): 20 more profiles. Seven
  still have none (Samarkand, Kathmandu, Huế, Seoul, Chan Chan, Santo Domingo, the Potala Palace): no article read names
  a book about them (Huế's only on the battle of 1968).
- 235 unconfirmed well-known entries have no article of their own (the "factor" entries, broader articles, namesakes).

## Great Lives of women (wave lives5, 2 Dec 2026; 152 lives, 1,329 profiles)
The site check of 2 Dec found only about 19 of the 128 Great Lives were women. 24 more, weighted to the thin regions:
Enheduanna, Nefertiti, Zenobia, Shajar al-Durr, Taytu Betul, Wangari Maathai, Funmilayo Ransome-Kuti, Seondeok of Silla,
Li Qingzhao, Sorghaghtani Beki, Razia Sultan, Nur Jahan, Ahilyabai Holkar, Kartini, Indira Gandhi, Hürrem Sultan, Eleanor
of Aquitaine, Hildegard of Bingen, Mary Wollstonecraft, Florence Nightingale, Sojourner Truth, Sacagawea, Eva Perón, Kate
Sheppard. Files: scripts/kinds/lives5/ (list, out, wp, wpj, excl1.tsv, excl2.tsv, section-picks.json, l5-picks.js) and
scripts/kinds/src/<slug>.json; the work folder %LOCALAPPDATA%\epoch-tools\lives5 (JOB-LIFE.md, fix-life1.js, fix-life2.js,
refs.js, the scans and contact sheets).
- **Written** as lives4 (one Sonnet writer, one saved article, check-drafts.js, the editor's read and exact pairs). Taytu
  Betul and Li Qingzhao had thin English articles: written from the English joined to the French, Italian and German, or
  the Chinese article (wpj/), and sent back once for speaking of their sources. Skipped as too thin: Ban Zhao, Sālote
  Tupou III, Kaʻahumanu. Li Qingzhao's first poem is named "Ru meng ling" only: its English title "A Dream Song" linked
  the Song dynasty.
- **Entries:** five lives had none (make-work-entries.js, person): Taytu Betul, Wangari Maathai, Funmilayo Ransome-Kuti,
  Kartini (with "pictures" rows) and Sacagawea (no likeness exists).
- **Emblems:** the entry's portrait cropped (life-emblems.ps1; Sorghaghtani's from the Rashid al-Din miniature by a crop of
  its own, the work folder's crop-emblems.ps1); the name in its own script where no likeness of the time exists (شجر الدر,
  رضیه: Razia's entry picture is a miniature of about 1800; 善德, 李清照, अहिल्या); a letter for Indira Gandhi (no free
  picture), Sacagawea and Eleanor (her Fontevraud effigy is too small and side-on to read as a seal).
- **Links:** 37 exclusions (Frances as France, David Ruggles and Governor David Boyle as King David, Pope Eugenius III as the
  emperor of 392, Fort Manuel Lisa as the fort at Kochi, the Salihiyya mamluks as the Sufi order, Feroze Gandhi as the
  Mahatma, Raj Narain as the Raj, "Haseki Sultan" and the Mughal women's names as the sultan's title, Queen Maya of Silla as
  the Buddha's mother, Mount Cadmus as the hero, the Pampas as Adikavi Pampa, the ship Matoaka as Pocahontas). Seven
  profiles name the new entries; four were rescanned (Adwa, Addis Ababa, Menelik II, Mau Mau).
- **Pictures:** 72 section pictures on 22 lives in three rounds (no logos, generic terms, later imagined portraits, present-day
  leaders; the Mazar-e-Quaid offered for Debal); none fit Hildegard or Li Qingzhao. Home pictures for 20.
- **Whose Life?** (make-whose-life.js): a whole name inside a longer one or given as a name is boxed ("the Sacagawea River",
  "the Eva Perón Foundation", "the pharaoh Neferneferuaten", "art name Yi'an Jushi"), as is the second half of a joined name
  (Ransome-Kuti); "with" is no name word (the Lady with the Lamp); Holkar is always boxed.
- **profile-section-sources.js with profile names now keeps the other profiles** (a run for these 24 had written a file of
  them alone; the committed rows were merged back).

## The gap report's last items (3 Dec 2026)
- **Section pictures for the profiles without** (pick.txt "3 Dec 2026" block): every pictured entry their sections link
  (link-scan.js --report, then a sheet of only persons, texts, monuments, sites, deities, battles, institutions: the
  regions, rivers, flags and terms are what had been refused before). 14 pictures on 8 profiles: the commanders' coins at
  Karbala and Sagrajas, Alfonso VI's Tumbo A miniature, a Cantigas battle, Rajaraja I for Anuradhapura's rulers, a
  19th-century Serer war drum, the 1947 refugee trains for the Ahmadiyya's move to Rabwah, Kim Il Sung and the Korean War
  for Juche, Otto of Bamberg and Suger for Hildegard. Still none (only maps, flags, modern views or figures a faith only
  names): Hongshan, Apache, Linear Pottery, Tlingit, Vinča, Göbekli Tepe, Jehovah's Witnesses, Tenrikyo, Santería, the
  Native American Church, Funmilayo Ransome-Kuti.
- **References for the eight women's lives without** (refs-from-wikitext.js; Wollstonecraft's and Sacagawea's articles
  through --second, as they were not cached): Johnson-Odim's biography of Ransome-Kuti, Ruggles's Tree of Pearls,
  Broadbridge on the Mongol women, Egan's Li Qingzhao, Flexner, Wardle, Gordon and Taylor on Wollstonecraft … The seven older
  profiles without (Samarkand, Kathmandu, Huế, Seoul, Chan Chan, Santo Domingo, the Potala) stay so: their articles name
  no book about them.
- **The 94 empires' search lines** (scripts/profile-meta.js PROFILE_META {name: {d, alt}}, read by generator.html): until
  then the meta description was the teaser's first sentences, and 47 of 94 ended cut with "…". Four writers wrote each a
  line of 100-115 characters from the profile's own words (work folder %LOCALAPPDATA%\epoch-tools\gaps3\desc: pack.js,
  JOB-DESC.md, check.js: every number and capitalised word must be in the profile), so the offer "Its rise and fall, key
  events and a timeline." fits 160 and "Its" reads as the empire's: the empire is the subject of the last sentence.
  `alt`, another name the profile itself uses and readers search for, goes into the title where it fits 70 characters
  ("Chaldean Empire (Neo-Babylonian Empire, 626–539 BCE): History"; Kingdom of Kongo, Asante Empire, Chagatai Khanate, First
  Turkic Khaganate). A new empire profile needs its line here, or it falls back to the teaser. The work is in
  scripts/kinds/meta1 (write-meta.js scripts/kinds/meta1 rewrites profile-meta.js from the writers' files and the
  editor's EDIT). The same day the 160 state profiles whose teaser was cut with "…" got theirs (scripts/kinds/meta2:
  seven writers; run meta2/write-meta.js scripts/kinds/meta2 AFTER meta1's, as it adds to the file; the editor mended
  four lines and dropped "Kartli"; alts White Huns, Western Liao, Oudh). The 305 state profiles whose teaser fits keep
  it. Many present-day states' lines are noun phrases ("The Turkish nation state proclaimed in 1923 …"), as the
  teasers were: left so.
- **Profiles for the thinnest regions (wave thin1; 1,346 profiles; scripts/kinds/thin1/):** counted by region and age,
  Oceania had 25 profiles, Egypt and North Africa 18 between 500 and 1800, Sub-Saharan Africa 17 before 1000, the Americas
  32 before 1000 (Europe 443). Ten states from rank-states.tsv (the Tulunid emirate, the Rustamid imamate, the Hammadid
  emirate, the Zayyanid Kingdom of Tlemcen, the Wattasid Sultanate, Ottoman Egypt, Yaxchilan, Dos Pilas, the Kingdom of
  Kaan (Calakmul), Sicán) and seven lives (Te Rauparaha, Hongi Hika, Seru Epenisa Cakobau, Muhammad Ali of Egypt, Emir
  Abdelkader, K'inich Janaab Pakal, Yusuf ibn Tashfin). One Sonnet writer each (JOB-STATE.md, JOB-LIFE.md); the short
  articles joined to the French edition ("=== The French Wikipedia article", quoted in French).
  - **Skipped** as too thin even with the French (skipped/): the Kingdom of Zazzau, the Sultanate of Shewa (never drafted),
    Tupaia, Ahmad al-Mansur (also: the two articles disagree on Tondibi), Ezana, Amanirenas, Lady Six Sky.
  - **The editor's read** (edits/edit1.js and pairs in the session): where an article (or the two editions) give two
    years or two versions, the profile prints neither: Hammama's attack on Qaid (1038/1039), Qatr al-Nada's wedding
    (892/895), the Zayyanid occupation of Tunis (1325/1329), Safi (1481/1488), the last Rustamid imam fled or executed
    (the text gives both accounts, attributed), Abbas I nephew or grandson. Two drafts went back to their writers: Cakobau's
    said "the French Wikipedia says" and had corrected a name from memory; Yusuf ibn Tashfin's hedged everything "by one
    telling" (a fact only one edition gives is stated plainly; only contradictions are left out).
  - **Entries** for the eight without (make-entries.js, kindEntry thin1): the Rustamid imamate, Hammadid emirate,
    Wattasid Sultanate, Ottoman Egypt, Yaxchilan, Sicán, Te Rauparaha, Hongi Hika; pictures by eye (the dynasties' maps,
    the ruins, a Sicán tumi, the 19th-century portraits; not the invented dynasty flags). The others' own entries in
    self.tsv (the Kingdom of Kaan's is calakmul, the Zayyanids' zayyanid-dynasty).
  - **Links:** 23 exclusions (edits/excl1-3.tsv): "Abu Abd Allah" as Allah, Nuun Ujol Chaak as the rain god, "Abd
    al-Aziz" as the Fatimid caliph, "El Peru" as Peru, "Ras el-Tin" as tin, Auckland University Press, the deity Yajaw Maan
    as the Jordanian town, the Chiik Naab murals, the Salihiyya madrasa as the Sufi order, Cezayirli Hasan Pasha as Hasan
    Pasha of Baghdad, a 1620s governor Kara Mustafa Pasha as the vizier of 1683, Ibn Rustam as the hero Rostam, the rabbi
    Abraham Lévy-Bacrat as Abraham, El Purgatorio (Túcume) as Dante's poem, Léon Roches as Hoffmann-La Roche, Zubayda
    (Muhammad Ali's sister) as Harun's wife, Fatima bint Syr as the Prophet's daughter, a Wattasid vizier Ali ibn Yusuf as
    the Almoravid. 13 older profiles that name the new entries rescanned.
  - **Emblems:** monograms for the states; the lives' own entry pictures (Yusuf's dinar, Pakal's drawing after the Oval
    Palace Tablet). 43 section pictures; none fit the Rustamid imamate. References from each article's book list
    (edits/refs-apply.js, refs-picks2.tsv through refs-from-wikitext.js); none for the Hammadids, Rustamids keep the two
    their writer copied. Muhammad Ali's "Did you know?" no longer names him ("into ▢▢▢ 's army" in Whose Life?).
- **Peoples of Africa and Oceania (wave peoples1; 1,356 profiles, 91 cultures; scripts/kinds/peoples1/):** the living
  peoples the culture kind lacked: the Yoruba, Akan, Hausa, Igbo, Fula, Zulu and Maasai, the Samoans, Native Hawaiians
  and Torres Strait Islanders. One Sonnet writer each with JOB-CULTURE.md and CULTURES-GUIDE.md from one saved article
  (wp/). Skipped as thin or a broad grouping: the Polynesians, Fijians, Swahili people and Tongans (skipped/).
  - **The editor's read:** where an article gives two dates, the profile prints neither (edit-nh.js: Hawaii's
    settlement, "1000–1200 CE" in the lede and other dates in the body, is "disputed"); peoples whose origins the
    article does not date take `span` "origins undated; a living people" (Maasai, Torres Strait Islanders), their start
    only placing them on timelines. Event labels never start with a month.
  - **Entries:** Zulu people and Samoans (make-entries.js; the Zulu Kingdom keeps "Zulu" and "Zulus"); the others had
    one (self.tsv: Yoruba → yoruba, Fula → fula, Hausa → hausa, Akan → akan). Emblems: the initial. References from the
    articles' book lists (refs-set.js; edits/refs-picks.tsv through refs-from-wikitext.js); Torres Strait Islanders keeps
    the two its writer copied.
  - **Links:** 21 exclusions (edits/excl1-2.tsv): Isaiah Shembe, Abraham Fornander, Efua Sutherland, Kofi Annan as
    Cuffy, Nana as Nanaya, Ohio University, Bernice Pauahi Bishop, Sanford Dole as the French town, the Agudas as the Jin
    emperor Aguda, the African Great Lakes, Kenya's National Assembly, Cape York, Saibai Island as Shivaji's wife.
  - **Pictures:** 22 section pictures on eight (pic-picks.txt); none fit the Maasai or the Torres Strait Islanders
    (the London Missionary Society's lantern slide shows a gathering elsewhere). The Fante entry's picture is a
    present-day cardinal: seen, left.

## Presentation round (4 Dec 2026; the user: "the website aesthetics and presentation needs to be improved")
A before-and-after preview of a few pages was shown first (work folder %LOCALAPPDATA%\epoch-tools\look1: snapview.js,
compare.js, preview.css); the user chose "Refine": keep the dark-and-gold identity, change these.
- **The "Presentation round" block of shared.css** (just before Looks, so the looks and Kids mode still override it):
  - text links (.enc-link) take the text's colour with a thin gold underline and turn gold on hover; a paragraph full of
    names had read as a spotted page. Chips (.tih-tag.enc-link) keep their gold. link-colour-audit.js accepts a link
    of its text's colour when it is underlined;
  - profile section headings and the entries' longer-text headings are the text face, sentence case, 28 and 25 px,
    with a short gold rule above (they were 14 px spaced capitals in Cinzel, read as labels);
  - page titles without the glow, the ornament line above index titles hidden, the home page's door cards and the
    glance boxes rounded with a raised surface, the encyclopedia's filter chips in sentence case as pills, the home
    page's season box as wide as the sections under it.
- **Profile buttons** ("View on Explorer", "Race its rivals"): generator.html's inline style, sentence case, pills.
- **A picture in every "Did you know?" box that has a fitting one** (scripts/tools/make-dyk-pics.js, writing
  scripts/dyk-pics.js; generator.html dykFigure, figure.dyk-pic before the box's title, linked to its entry with the
  credit): the first entry the fact links, read from the built profile page, whose picture is not already on the page
  (a section picture, the profile's own entry) and is of a fitting kind (a person with a known death, a work, a site,
  an event, a deity: never a city, region, river, people or term, whose pictures are present-day views, maps or generic
  objects) and no map, flag, arms or logo by its Commons file name; else the profile's home picture under the same
  rules, never a hidden one. The home pictures themselves mostly stand in the sections already (428 of 566 states), so
  using them would have shown one picture twice on a page. 441 picks were read by eye on contact sheets; 93 refused in
  scripts/dyk-pics-refuse.tsv (profile TAB entry; the tool then tries the fact's next entry): modern statues and
  reconstructed busts (Timur, Qutuz, Omar Khayyam, Faxian), maps and satellite views, generic objects (a CT scanner, a
  postage stamp, a Bible), Nazi and fascist leaders, the Soweto photograph, Jesus icons on other faiths' pages, things
  unrelated to the profile (a Shakespeare title page on Tanzania). 365 profiles have a picture; the rest have none that
  fits. scripts/dyk-pics-manual.tsv (profile TAB slug, or "-") is the editor's and wins. Run the tool after profiles or
  their facts change, read the new picks (only those that differ from the last run), then regenerate the profiles.
- **Home page "Look Around":** make-discover.js leaves out pictures whose Commons file name shows a map, flag, arms,
  satellite view or coordinates, and geographic places (regions, seas, rivers, mountains, islands): India's flag and a
  satellite view of the Mediterranean had stood among the twelve.
- The doubled cookie bar seen on a phone sheet of /games was the full-page screenshot's artefact (one bar on the page).

## Picture credits in one place (6 Dec 2026; the user: "Remove CC0 or any credit symbols explicitly. Generally credit them somewhere else"; of three options they chose "One credits page")
No page prints a picture credit or a licence label any more. This replaces what the sections above say of credits "under
each picture" (entries, states, profiles' sections, "Did you know?", ladders, essays, games, Discover, Kids stories, History Now).
- **Taken off:** the figcaptions of entry and state pictures (build-pages.ps1), .soc-credit and .soc-pic-cr (ladders), .essay-credit,
  generator.html's .profile-section-fig-credit, .dyk-cr and .kid-tale-cr, games.js credit() and rkCredits (games.js?v=26), the
  quick look's caption on /discover, History Now's "picture <publisher>", the atlas's "Positions … (CC0)" line, and "(CC0)",
  "(public domain)", "CC BY 4.0" in the prose of /about, /method, /dataset, the hub card of Open Data and the Kids corner's note.
  Song texts and speeches still name and link their edition and translator ("Text from Wikisource"), without the licence;
  a speech in copyright still says "Quoted in part, for comment." The song facts keep "Public domain" / "In copyright" (what
  the page may print), without the ETCSL texts' licence. The licences themselves stay on /terms. JSON-LD keeps every
  picture's creditText and license (machine data, not shown). Posters (images/og) still carry their credit line: not redrawn.
- **/credits/** (scripts/tools/make-credits.js [--check], run by build-pages.ps1 after make-explore.js; head and foot from the
  built /encyclopedia/wars; noindex, in no sitemap; folder registered in .htaccess (redirect and credits/.htaccess), deploy.sh
  GENERATED, split-css GENERATED, check-site FOLDERS, crawl-static; nav key about; styles cr-* before Looks in shared.css):
  - /credits/ what comes from where: Commons, maps (Natural Earth, Wikidata), Wikipedia, Unihan, fonts (OFL), d3, emblems,
    posters, headlines;
  - /credits/a … /z and /credits/other: every encyclopedia picture (li#e-<slug>) and state picture (li#s-<id>) by the first
    letter of its address, with author, licence (linked where Creative Commons) and its Commons page (about 28,000 lines);
  - /credits/ladders: the rank pictures of scripts/society-pictures.tsv (li#r-<society>-<rank>);
  - /credits/texts: the editions, translators and licences of the speeches, the song texts and the quotations.
  Every other picture on the site is an entry's picture and is found under the entry's name.
- **The footer** (shared-nav.js footer-legal): "Picture credits", which creditsHref() points at the page's own picture on an
  entry (/credits/<letter>#e-<slug>) or state page (#s-<id>), else /credits/. In the site search as "Picture Credits".
- A new kind of picture that is not an entry's or a state's needs its own list in make-credits.js. scripts/tests/credits.js. A
  credits page jumps to its line at once (html:has(main.cr-page) scroll-behavior auto: the site's smooth scrolling took
  over a second to cross 25,000 px of /credits/s).

## Worlds of History (/worlds/, 7 Dec 2026; the user asked for "corners" by civilisation: the Frankish, Gallic, Anglo-Saxon, Gothic, Papal …)
One page per civilisation, people or power, gathering what the site already holds; nothing is retold. Called "worlds", not
"corners" (the Kids Corner and Teachers' Corner are audiences). The user approved the plan with two wishes: an attractive
line under each title (a motto or slogan), and slogans that are interesting. Pilot of eight: frankish, gallic, anglo-saxon,
gothic, papal, korean, sahel, maya. About sixty were measured as viable (the plan file lists them by region with counts);
the rest follow in waves by region, each world read with --show before it ships.
- **scripts/worlds.tsv** (the editor's; its head gives the fields): per world the title, region, Kids theme, the line
  (`motto`: a slogan in the Institute's words, at most 60 characters, one concrete image or fact that a page of the world
  states, no praise words, no invented quotation; or a real phrase of its time when `source` names where it is recorded:
  Caesar's "All Gaul is divided into three parts", in data/quotes.json), `pic` (the card's picture), the introduction
  (every fact on a page it links), the `label` line (what the name covers; that it is a grouping: "Anglo-Saxon" is debated,
  the Gothic world is not the Gothic style), `span`, `d` profiles (their own entries join), `p` profiles shown only, `h`
  ruling houses, `k`/`kn` patterns (name, other names and first sentence / name and other names), `r` register ids, `+`/`-`.
- **scripts/tools/make-worlds.js** [--check] [--show=<slug>] (run by build-pages.ps1 after make-credits.js; head and foot
  from the built /encyclopedia/wars): an entry joins when the world's d profiles are half or more of the profiles naming
  it, when a pattern matches, as a house member or a ruler of a d state (STATE_RULERS), or by `+`; one of the first two whose
  years lie wholly before the span by 50 years or after its end is left out (house members too). A life or battle whose
  own entry joined, beginning inside the span, joins as a profile. The register: the d states, `r` ids and the states tied
  to them (any relation but conquered-by) within the span, and states whose name matches a pattern; `-` takes out entries
  and register ids. Read, listen and play: paths with two or more stops in the world, the d profiles' essays, ladders,
  songs, journeys and inventions, speeches of its people or d states within the span, quotations of its people, the Kids
  theme and its Word Hunt. A world needs three profiles and forty entries or the tool stops. It writes worlds/<slug>,
  worlds/index, worlds/.htaccess, scripts/world-links.js (WORLD_LINKS: generator.html's "Part of" line after a profile's
  last section: regenerate the profiles after the worlds change) and scripts/world-entries.tsv (the entries' meta line "In
  the Frankish World": build-pages.ps1 reads the file the PREVIOUS build wrote, so a new world reaches the entries one
  build later). Kids mode hides a world's wars and battles (li.wd-rough). Styles wd-* in the "Worlds of History" block
  before Looks.
- **What --show taught:** a pattern on the first sentence catches namesakes and later things: "Korea" is also a district
  of India (Chirmiri, Manendragarh, the Korea State of the register), "Gothic" the style of building (patterns name the
  Gothic War, language, Bible, kingdom, king), "Kanem" is inside "Kanemaru", "Mansa" a princely state. Read the list for
  such names and the states line for strays; most of what it shows is right.
- **Wave 1, Europe and the Mediterranean (7 Dec 2026; 26 worlds):** roman, greek, hellenistic, phoenician, etruscan,
  byzantine, norse, norman, holy-roman, habsburg, iberian (the Christian kingdoms), al-andalus, italian (city-states),
  hanseatic, celtic (Britain and Ireland), tsars ("Russia of the Tsars": never "the Russian World", a present-day political
  term), polish-lithuanian, balkans (the medieval Balkans). What its read taught, now rules of the tool:
  - an undated entry that matches a pattern only in its first sentence joins only when a d or p profile names it: "a town
    in Poland", "a city in Russia" had brought in Gdynia, Łódź, Vladivostok and the Polish Corridor (dated entries are
    held by the span; a match in the entry's own names still counts);
  - rulers of a d state are held by the span too (a long-lived kingdom would bring its present-day monarchs);
  - patterns need lookarounds for the obvious collisions: `(?<!Holy )\bRomans?\b(?! Catholic)`, `\bAlba\b(?!\s+(Iulia|…))`,
    `\bAndalusis?\b` (not modern Andalusia), `(?<!Volga )\bBulgar`;
  - a city or state profile that lives to the present brings undated modern things through the profiles rule (the U-boat
    and the Blue Riband through Hamburg, Bayreuth through Norse religion): read the undated list of every world and put
    them in `-`;
  - the Kids themes are a fixed list in the tool (KIDS): add a theme there before a world names it.
- **Wave 2, the Near East, Africa and South Asia (7 Dec 2026; 53 worlds):** mesopotamian, hittite, israel ("Ancient Israel
  and Judah", to 135 CE), persian (ancient, to 651), caliphates (to 1258), crusader, ottoman, turkic, steppe, mongol,
  egyptian, nubian, maghreb, ethiopian, swahili, great-lakes, kongo, zimbabwe, yoruba, akan, hausa, ancient-india, tamil,
  deccan, mughal, armenian, caucasus. Every line was checked against a profile's own teaser (the Ottomans ruled on THREE
  continents; Njinga fought Portugal for three decades). What the read found: "Kush" also stands in "Hindu Kush"
  (`(?<!Hindu )`); "hieroglyph" brought the Maya and Luwian scripts into Egypt (now "Egyptian hieroglyph"); "Crusade"
  brings the Fourth Crusade's Latin states in Greece (the label says so) and the Northern crusades (named "First …
  Ninth Crusade" only); "Circassians" brought the Mamluk sultans; "Pemba" a town in Mozambique; and the undated
  "Africa" and "India" joined through the peoples' profiles: `-` them. A span reaching to the 1970s brings present-day
  leaders (Isaias Afwerki, Samia Suluhu Hassan): read the people born after 1940. Rajput and Maratha are still too thin.
- **Wave 3, East and Southeast Asia, the Americas and Oceania (7 Dec 2026; 66 worlds):** chinese ("China of the
  Dynasties", -1600 to 1912), japanese, tibetan, silk-road, vietnamese, thai-burmese, khmer, malay-indonesian, aztec,
  andean, native-north-america, caribbean, polynesian. What the read found: "Three Kingdoms" is also Korea's (and its
  Later Three Kingdoms) and Britain's Wars of the Three Kingdoms (lookarounds); living leaders came in through spans
  that reach the present (Hun Sen, Raúl Castro, Tupou VI, Helen Clark), and present-day historians through profiles
  that name them (Ricklefs, Hugh Tinker). The lists also showed ten wrong links in the profiles, now in
  link-exclusions.tsv (scripts/kinds/worlds1/excl-w3.tsv): Christian de Castries as the capital of Saint Lucia,
  Joaquín Balaguer as the Catalan town, Angus C. Graham as the Scottish county, Cao Cao's fort at Boma as the
  Congolese port, Kyoto's earthwork walls as the Walls of Benin …; a world's list is a link audit too.
- **Wiring:** .htaccess (/worlds → /worlds/), deploy.sh GENERATED, split-css GENERATED, check-site FOLDERS, crawl-static,
  lib.js KINDS, the pages sitemap (the index and every world), SEARCH_PAGES (the index and a row per world from worlds.tsv),
  llms.txt, a card in the Places group of Explore Everything, the Places menu ("Worlds of History" took the place of
  Connections, which the footer's Places column keeps through FOOT_MORE), nav key worlds. scripts/tests/worlds.js.
- **The Ostrogothic Kingdom** (493–553) was profiled for the Gothic world (scripts/kinds/src/ostrogothic-kingdom.json, one
  saved article; the work folder %LOCALAPPDATA%\epoch-tools\worlds1): its event of 506 no longer puts Vouillé in that
  year (the article: Clovis attacked in 506 and had subdued Aquitania by 507); its entry (scripts/kinds/worlds1/make-entries.js) and emblem are
  Theodoric's gold medallion; three link exclusions (Theodoric Strabo as the geographer, "Goths and Romans" as the Roman
  Empire, Alanic populations as the language).

## History in Fiction and Art (/fiction/, 9 Dec 2026; wave fiction1)
The user asked whether, beside Songs in History, the site should feature books, plays, films and art "which have a rich
historical context, or story", and chose the name History in Fiction and Art. A new kind of profile, `fiction`: novels,
plays, films, series, operas, musicals, history paintings, comics and later epics that tell REAL history (not legends or
invented pasts). Great Works holds works that are history themselves (the Iliad, Don Quixote); this kind holds later
retellings. 65 works in wave 1, every region and form; Lagaan was a writer's skip (no source sets it beside the record).
- **The kind** (PROFILE_KINDS fiction): sections story "The Story", history "The History Behind It", facts "Fact &amp;
  Fiction", making "Making It", reception, legacy "How It Shaped the Picture"; facts by, form, set, based, known; title
  "The Real History, Fact and Fiction". An EMPIRES row carries `span` (its years of making in words: a film its release
  year), `form` (novel, play, film, series, opera, musical, painting, comic, epic), `setIn` [first, last] (the years it
  tells) and `kids` (1 only for a work a parent would give a child of ten: Asterix). merge-kinds.js writes them.
- **Fact & Fiction is the heart of every page** (scripts/kinds/FICTION-GUIDE.md): a point is either a difference the
  work's article states (most film and novel articles have a "Historical accuracy" section), attributed, or the work's
  version (from its article) set beside what happened (from the pack), ONE checkable fact each (a name, date, place,
  number, who did what, how it ended). Never an interpretive link, never an argument from silence, never a verdict on the
  work as art. A short section is right when the sources give little. The editor's read took out about 25 points that
  broke these rules (scripts/kinds/fiction1/edits/batch1-5.js).
- **The pack** (scripts/kinds/fiction-pack.js <list.tsv> <out> --wp2=<dir>): the Institute's own pages on the real
  history (entries with their longer texts, profiles in full), named per work in scripts/kinds/fiction1/list.tsv
  (entry slugs, "p:Profile", and "w:Title" for a central subject the site has no page on, whose Wikipedia article goes in
  instead: Anne Boleyn, Borodino, Oskar Schindler, Kutuzov … about 60 such subjects: candidates for new entries).
- **Writing:** one Sonnet writer per work with fiction1/JOB-FICTION.md (work folder %LOCALAPPDATA%\epoch-tools\fiction1:
  wp/, wp2/, pack/, out/, helpers/); check-drafts.js fiction <out> <wp> --pack=<pack> checks names and numbers against
  both sources. Writers share the folder: each helper script is named after its slug (one writer once ran another's).
  Ranking: scripts/kinds/rank-fiction.js (50 titles a request; rank-cultures.js asks one at a time and Wikipedia's
  throttle made that a minute a title).
- **Pictures: never a film still, poster or cover.** The six public-domain paintings show themselves (their entry
  picture, the emblem a crop of it); every other emblem is the title's initial, a letter of the Russian title or a
  character of the original title (make-emblems.js, wave fiction1). Section pictures come from the real history's
  entries. Entry pictures only from free files (first editions and title pages of old books, the paintings).
- **Entries:** make-kind-entries.js fiction1/entries.json (it now takes "kind" and "type": fiction, work), 64 new (The
  Battle of Algiers had one). Slugs never clash with a namesake (guernica-painting, macbeth-play, gladiator-2000-film).
  Link patterns only for titles that mean the work alone: none for Gladiator, Lincoln, Gandhi, Hero, Zulu, Kingdom,
  Persepolis, Wolf Hall (the house), Lion of the Desert and Lawrence of Arabia (both nicknames of the men).
- **Links:** 118 exclusions from the link audit (fiction1/excl1.tsv): film-makers', actors' and critics' first names
  (David Lean, Doris Kearns Goodwin, Sydney Pollack, Jayam Ravi), Rotten Tomatoes, the Odeon Leicester Square, newspapers.
- **Wiring:** as city and battle (.htaccess, fiction/.htaccess, deploy.sh PROFILES, the builder's kind lists, check-site,
  split-css, shared-nav, passport, crawl and audit tools, make-worlds KL, update-counts, llms.txt, generator.html OFFER).
  /fiction/ (make-kind-indexes.js) is grouped by the age the work tells (setIn), with form buttons (.kx-forms) and Kids
  mode hiding works not marked for children. generator.html: the title adds the years where the name has none
  ("Braveheart (1995): The Real History, Fact and Fiction", "Julius Caesar (play, c. 1599): …"); main[data-kids-work="0"]
  gives Kids mode its note (shared-nav.js); "In fiction and art" chips after a profile's legacy section from
  scripts/fiction-links.js (scripts/tools/make-fiction-links.js: the editor's p: subjects and the profiles whose own entry a
  work links; run it after link-scan, then regen-profiles.ps1). Menu Ideas: History in Fiction and Art beside Songs in
  History; Faith Maps left the menu (footer Ideas column through FOOT_MORE, /religions, each religion). Hub card "fiction"
  in the Ideas group; SEARCH_PAGES; .tl-k-fiction. scripts/tests/fiction.js.
- **A profile's name never holds a colon:** its emblem is logos/<name>.png, and Windows cannot make that file (it made
  an empty stub "Diriliş" holding a hidden stream), nor could the Windows check runner check it out. "Diriliş: Ertuğrul"
  and "The Admiral: Roaring Currents" became "Diriliş Ertuğrul" and "The Admiral (Roaring Currents)" (same addresses;
  their entries keep the real titles). A work whose name and years pass 70 characters is titled "<name>: The Real
  History". The label above the title is the form ("Film · Europe": profileSubtype in shared-data.js).
- **A full build now takes about an hour** (63 minutes on 9 Dec 2026, 45 of them the 34,000 entry pages); a change that
  touches only profiles needs regen-profiles.ps1 and a -SkipEntries build (about ten minutes).
- **Next waves:** books and films outside Europe were the harder to find with sources; references are empty in wave 1
  (film articles name few books). Ideas kept: a daily game "Fact or Fiction?" from the Fact & Fiction sections; book
  links (earning plan phase 2).
- **Wave fiction2 (10 Dec 2026; the user: "add more profiles, and add pictorial thumbnails to every entry"): 111 works.**
  - 57 drafted (work folder %LOCALAPPDATA%\epoch-tools\fiction2: list.tsv, wp/, wp2/, pack/, out/, edits/*.json applied
    by apply.js, editor-todo.md the editor's read of every writer's report); 46 kept. Skipped by their writers (no plot
    or no point the sources set beside the record): Chaka, Segu, Death and the King's Horseman, Palace Walk, Samarkand,
    Utu; by the editor (fewer than three sound points, or a reception that was the adaptation's): Mutiny on the Bounty,
    Leo Africanus, Train to Pakistan, Shaka Zulu, Doctor Zhivago. Regions are the site's (REGIONS): a list in
    "East Asia" or "South Asia" fails the checker. Manikarnika is "Manikarnika (2019 film)" (a colon is no file name).
  - Entries: 45 for the works (scripts/kinds/fiction2/entries.json; Os Lusíadas had one) and 121 for the central
    subjects the site lacked, wave fic-e1 (Oskar Schindler, Solomon Northup, Ned Kelly, the Battle of Borodino, Kutuzov,
    Anne Boleyn, Thomas Wolsey, the Jesuit missions, the Osage murders, the Stolen Generations, Peking opera …; work
    folder epoch-tools\fic-entries: JOB-ENTRY.md, batch-*.tsv, out/, links.json, fixes.json, pics/ and pics2/). "Bloody
    Sunday (1905)" links only by "Bloody Sunday of 1905" (Selma's and Derry's Bloody Sundays). 108 pictures by eye.
  - Links: 89 exclusions (scripts/kinds/fiction2/excl1-3.tsv: modern Davids, "New York Times", Rotten Tomatoes, "Best
    Original Song" as the Song dynasty, "First Consul", "Apollo Theatre", "Shah Rukh Khan", "Andrew Henry" as the
    Navigator, "The Liberator" as Bolívar, "Ore wa Mita" as the Andean mita, the US Capitol as the Capitoline …); the 78
    older profiles naming a new entry rescanned with --entries (whoname.js finds them; Stonehenge's "Robin Hood's Ball").
  - **Every work has a picture now** (the user's screenshot of letter emblems): the emblem and the home picture are a
    picture of the history the work tells, never a still, poster or cover: the central person, event or place of its own
    entry or a subject's (Gladiator Commodus, Braveheart Wallace, Schindler's List Oskar Schindler, Grave of the Fireflies
    the bombing of Kobe), the public-domain paintings themselves, an old title page (Macbeth, The Last of the Mohicans).
    The lists are emb1.tsv and emb2.tsv in the work folder; life-emblems.ps1 -Only crops them (move the old PNG out of
    logos-src first); homepics.js rewrites home-pictures.tsv and home-data.js (home-data.js?v=50). Weakest, kept as
    the best free picture: Hotel Rwanda (Kigali today), Things Fall Apart (Igbo people today).
- **New tags in the menu (10 Dec 2026):** a tag no longer stands alone on a line: shared-nav.js glue() keeps the New tag
  with the last word of its title (span.nav-glue, nowrap); the Ideas item is "Fiction and Art" so it fits the 204 px column.
- **A replaced picture shows on the next visit (10 Dec 2026):** after the deploy the user still saw the old letter
  emblems on /fiction/: pictures were sent with max-age a month, and sw.js refreshed its kept copy from the browser's
  own cache, so a picture replaced at the same address kept its old look for a month. Now pictures (png, jpeg, webp,
  svg) are kept a day (root .htaccess) and sw.js (2026-12-10a) refreshes pictures and /data/ files with cache:
  'no-cache' (a conditional request). scripts/tools/lib.js serve sends pictures with a month's max-age, as the live site
  did, and sw-test.js checks that a replaced emblem shows on the next load (it fails on the old sw.js). A reader whose
  browser holds a month-old copy and no service worker sees the new picture when that copy expires or on a hard reload.

## Why these scores (10 Dec 2026; the user: "work on the justifications for the scores we put for relevant profiles")
The eight "Historical analysis" scores of every state and empire profile (epoch-stats.js, the radar panel) had no
explanation. Now each has a sentence of the facts behind it, from the profile's own text.
- **Tools (scripts/kinds/why/):** stats-pack.js <work> (a pack per profile: scores, tags, years and the profile's sections,
  takeaways, events and facts as plain text; batches of 15), WHY-GUIDE.md (the writers' brief: what each score weighs,
  14-38 words, facts only from the pack, never an argument from silence: "no trade route is named" is a remark about our
  text, not the past, and was false for the First Republic's victories), check-why.js (keys, length, banned words, dashes,
  BC/AD, -ize, every proper name and number in the pack, "is named / is recorded / the record"), review-changes.js (the
  writers' proposed score changes, with the median Longevity of profiles of a like span), changes.tsv (the 47 the editor
  accepted of 66: only where the text states the fact; Longevity kept near that median), fixes.json (sentence fixes), and
  write-why.js <work>, which writes scripts/stats-why.js (STATS_WHY {profile: [[label, score, sentence] x 8]}) and applies
  changes.tsv to epoch-stats.js: the score, the overall (moved by the change over eight) and every rank.
- **Ranks were wrong before:** 132 profiles shared a rank and the highest shown was #519 of 567. write-why.js sets them by
  overall score, highest first (ties keep their old order). A new polity profile (merge-polity.js) should be followed by
  write-why.js so ranks stay whole, and by a pack and a writer for its eight sentences.
- **On the page:** generator.html statsWhyHtml, details.stats-why "Why these scores" under the panel (folded; the note
  says the scores are an editorial judgement, not a measurement, and links /method#scores). /method has "How the scores
  are made" (make-method.js). epoch-stats.js?v=5 on profiles, race and the generated pages.
- Work folder %LOCALAPPDATA%\epoch-tools\why1 (pack/, out/, batch-*.tsv): 38 Sonnet writers, then two passes that
  reworded 84 arguments from silence. Ottoman Egypt's Trade says plainly that the profile does not tell its trade.
- **Lyrics from Genius, asked the same day and declined:** about 70 of the 90 Genius songs are in copyright, and Genius
  shows lyrics under licences from their publishers; its English translations are its contributors' own work. Neither is
  open data. The rule of Songs in History stands (LYRICS-SOURCES.md): words printed only from public-domain editions.
  The user then asked that the Genius words not sit behind a button or in a box unlike the other lyrics. Since then the
  song page's "The words" shows Genius's official embed OPEN (build-pages.ps1: div.sg-genius with .sg-colhead column
  heads "Words" / "English", a .sg-genius-slot per embed, the credit line "Lyrics from Genius, shown through Genius's own
  embed under its licence"); songs.js gLoad loads each slot as it comes within 900 px of view (IntersectionObserver), in
  the printed lyrics' colours (original gold, translation the text colour; gTheme(en)), side by side from 760 px. The
  link to Genius shows until the embed has drawn; after 20 s without words the slot shrinks to it (.is-failed). /privacy
  says the words load from genius.com as the reader reaches them. Genius refuses headless browsers and scripts (403): a
  test of the drawn embed needs a visible Edge window (no --headless).

## Borders on the globe (10 Dec 2026; the user asked for "something significant" and chose this of four)
The atlas showed states only as dots at their seats ("Seats, not borders"). It now draws their territories year by year.
- **Source:** Cliopatria v0.2.2 (Seshat Global History Databank; Bennett, Mutch and Chalstrey, *Scientific Data* 2025;
  CC BY 4.0). 13,246 features, 1,594 polities, every one with a Wikidata item. Kept OUTSIDE the repository in
  %LOCALAPPDATA%\epoch-tools\cliopatria (177 MB); scripts/borders/SOURCE.md has the address, checksum and caveats, and
  fetch.js downloads and checks it.
- **Matching** (scripts/borders/match.js, scripts/borders-match.tsv):
  - rules: the editor's scripts/borders-manual.tsv (wins), the Wikidata item in geo-qids.tsv, the profile's own entry,
    then the name;
  - a state of the same item more than 25 years away is another state: the Kingdom of Poland of 962-1449 had matched
    that of 1916-1918;
  - each shape row takes, of its polity's candidate states, the one alive in its own years (Đại Việt 970-1833 spans
    several register states);
  - manual values: ids separated by |, "-" (drawn under its own name, linked to nothing), or "x" (not drawn:
    present-day occupations and armed groups in present-day conflicts);
  - 123 manual rows were read from the report. 10,335 of the 11,450 drawn rows are linked to a register state.
- **seat-check.js:** 84% of seats lie inside their state's shape. The far misses are mostly register seats placed at a
  namesake town (geo.json source 3): Later Yan and Zhongshan at Zhongshan in Guangdong, Ganzhou Uyghur at Ganzhou in
  Jiangxi, Cherkassk in Kazakhstan, Tumed's Guihua in Sichuan, Kaushambi near Delhi, Blagaj in Croatia. Fixed on 18 Dec
  2026 (Phase 3 below); the borders found them. geo-qids.tsv gives Bali-Nyonga (Cameroon) the Balinese item.
- **Files** (make-borders.js, run by build-pages.ps1 when the source is present):
  - maps/borders/c<first year>.js (coarse rings, 0.12°) and c<first year>-f.js (fine, 0.025°, loaded at zoom 3 and up);
  - chunks of a century before 1500, 50 years to 1700, 25 years to 2000;
  - each distinct ring stored once a file (yearly rows repeat most coasts);
  - only POLITY rows: a name in brackets is a composite repeating its members, and RELATION rows are alliances;
  - polygons' holes dropped;
  - budget 560 KB gzipped a file;
  - index.js (BORDERS_INDEX) is stamped into /atlas as ATLAS_BORDERS_SRC;
  - 31 MB in the repository, about 3.5 MB of coarse files compressed in all.
- **atlas.js?v=13:**
  - drawing: drawBorders under the dots, one path a colour (eight hues by a hash of the state, so a state keeps its
    colour as the years play; neighbours can share one, the outline parts them); shapes behind the globe or outside a
    zoomed view culled by their bounding circles; the state in focus outlined in gold;
  - hovering or tapping a shape gives the state's tooltip (or the Cliopatria name when it is no register state);
  - "What was here?" adds #atl-here-in, "this place lay within the borders of …";
  - the Borders switch (#atl-borders, localStorage epoch-atlas-borders, ?borders=0);
  - the legend and the "seats" note rewritten; /credits/#borders and /method name the source.
- **Years left blank, filled (11 Dec 2026; the user: "some years have gaps. fill them"):** Cliopatria leaves some
  states without a shape for a few years (Mexico 1913-1919, Mongolia 1920-1921, Novgorod 1241-1284) and starts or ends
  many records a year or more away from the register's dates (the Western Roman Empire's 476, Mali's 1235, Sokoto's
  1804), so the land went blank and came back as the slider moved. make-borders.js now carries the nearest recorded
  shape over such years: inside a state's record up to FILL_IN (50) years, before its first or after its last shape up
  to FILL_EDGE (25), only where the register has the state alive and no other drawn state holds half the land or more
  in any tenth year of the spell. 103 rows, 705 state-years. A carried row's sixth field is the year its shape is
  from; atlas.js (v=14) says "No border is recorded for 1913–1919 CE: it is shown as in 1912 CE." in the tooltip and
  "(its border as recorded in 1912)" in What was here?; make-peaks.js leaves carried rows out. Not filled, as no
  source has them: states Cliopatria never draws (the Second Turkic Khaganate, Buganda, Rwanda, Luba, Lunda, Dagbon,
  Ife …), and the longer founding spells (the Xiongnu's 110 years before -209). The checks were scratchpad scripts:
  a 1-degree grid of the years each cell is covered, and each state's spells beside the register's years.
- **Cost:** drawing borders adds about 40% to a frame while turning the globe (4x slowed CPU: 98 to 145 ms at 1900).
- **Test:** scripts/tests/atlas-borders.js. Constantinople lies on the coarse coast's water side, so the test uses Ankara.
- **Phase 3 (18 Dec 2026; the user: "go on", after the report that offered it first):**
  - **Seats moved off namesake towns:** 23 register seats set from the Wikidata point of the capital's own article
    (data/geo.json source 4, rows in scripts/geo-manual.tsv saying so): Macedon had sat near Izmir, the Toltecs' Tula in
    Veracruz, Medang's Mataram on Lombok, the Ziyarids' Gorgan at Isfahan, Zheng's Xinzheng and Western Yan's Changzi
    at Xi'an, the Don Cossacks in Kazakhstan, Panchala, the White Horde and Lunda on rough points. Seats inside their
    shapes: 1,069 to 1,080 of 1,273. What seat-check.js still lists is genuine: Free France (London), the colonial
    empires' capitals, French India, Oman, the Khoshut (Lhasa; Cliopatria draws Kokonor), the 16th and 23rd Egyptian
    dynasties (the register's Thebes against Cliopatria's placing) and the small 206 BCE kingdoms (rough shapes).
  - **Matches set right:** Cliopatria's "Hán" is Han Cheng's kingdom (韓, Q17030053), not Liu Bang's (漢) at Nanzheng:
    now "-". "Ukrainian People's Republic" (its 1919 shape; Cliopatria's item is the Hetmanate's) goes to
    ukrainian-peoples-republic. "Free City of Danzig" (1809-1939) to both Free Cities, each row by its years.
  - **Wave ms3** (scripts/states/ms3: register.js, out/batch-1.json written by the editor from the saved articles,
    picks.tsv the flags, entries.json): the German Democratic Republic (1949-1990, between Allied-occupied Germany and the
    Federal Republic; its entry east-germany now names its state page) and the Free City of Danzig (1920-1939; the
    register had only Napoleon's of 1807-1814), with an entry free-city-of-danzig (wave ms3, the flag, its article
    confirmed by an "editor" row, sources read). polities.json?v=13 in connections-map.js and enc-page.js,
    connections-map.js?v=16 on /connections, /state/, enc-page.js and generator.html: the profile pages still name v=15
    until their next regeneration. The Greek junta's years are covered (the Kingdom of Greece to 1973, the Hellenic
    Republic from 1974). Borders linked to a state: 10,441 of 11,553 rows.
  - **Borders on the century maps:** scripts/tools/make-border-globes.js [--check] (run by the build after make-borders.js;
    d3-geo in Node) draws the territories of each century's middle year as the two hemispheres of MapWorld, one picture
    a century, maps/globes/b<year>.svg (2040 x 1000 units; 1-55 KB; the atlas's colours by state, fill .3, a thin gold
    outline; Douglas-Peucker to about a pixel, specks dropped), and scripts/border-globes.tsv (middle year, the year
    shown, shapes, the picture's hash, the atlas's border file of that year). The 21st century shows 2024, the last
    year recorded. build-pages.ps1 lays the picture (image.map-bd, ?v= its hash) over the land and under the dots,
    gives the svg data-bd="<border file>|<year>" and the key "Lands in 1350 CE, where their borders are recorded"
    (.map-key .k-b). A build uses the pictures the previous run wrote: after the borders change, run make-borders.js and
    make-border-globes.js before the build (as the century pages are written before them). Year pages keep their dots
    only (a picture a year would be 1,000 files).
  - **world-turn.js:** a map with data-bd loads that border file and draws the territories on the turning globe (g.map-bd
    over the land, rings thinned to 0.3 degrees), redrawn with the land each frame. scripts/tests/century-borders.js;
    world-turn.js's test now expects the third picture on century maps.
  - **Not done:** borders on the country histories (a country's page spans every age, so no one year fits; its map links
    the atlas, which has them).
- **Finer borders, one line between two states (18 Dec 2026; the user: "in the atlas, make the borders finer and more
  perfect"):** Cliopatria's shapes are coarse already (Hungary in 1500: 102 points) and neighbours share their points
  exactly; the old files simplified each shape on its own (coarse 0.12°), so two neighbours drew two different wobbly
  lines, the coasts were Cliopatria's (fills ran into the sea beside the land's own coast) and the grid's stair steps
  showed. Now:
  - make-borders.js cuts each chunk's distinct rings into arcs where neighbours meet (topology(): a point is a junction
    where its neighbouring points differ between the rings that hold it, as TopoJSON does), smooths each arc once
    (chaikin(), two passes; the ends stay) and simplifies it once (coarse 0.04°, fine 0.008°), so both neighbours draw the
    same line. A file carries the arcs (a, in hundredths) and each ring as its signed arcs (q, ~i = arc i backwards); a
    small decoder written into the file (DECODE) rebuilds the rings (g) before the page or tool gets them, so every
    reader of d.g and d.r (seat-check, make-peaks, make-border-globes, world-turn) is unchanged. The fine file carries
    only the fine arcs and q. Sizes: coarse up to 161 KB gzipped (1925; 262 before), fine up to 315 KB (526); 1500's coarse
    layer has 51,700 points (29,200 before). --out=<dir> writes elsewhere (for trying settings).
  - atlas.js?v=15: the land is made once as a Path2D in drawBase (filled there) and clips the borders; the fills carry no
    outline; one line is stroked where an arc is held by two different states alive in the year (own[] by id or name),
    each arc once, with the fine arcs from zoom 3. The coasts are the land's own. Seen and left: slivers of unclaimed land
    between two shapes that the source does not join (Hungary and Croatia in 1500).
  - world-turn.js and make-border-globes.js draw the same way (clipped to the land: a clipPath of the ground path on the
    turning globe, of maps/globe-land.js in each picture, simplified to about a pixel; a picture is now 16-33 KB gzipped).
  - scripts/tests/atlas-borders.js checks the 1500 file (rings rebuilt from arcs, over 500 arcs shared by two states).
  - The profiles' "Its lands at its height" (make-peaks.js, scripts/borders-peak.js) were not redrawn: one shape each,
    no shared line to mend. Running make-peaks.js now would smooth them, and then needs regen-profiles.ps1.

## Myths and Conspiracies (/myths/, 11-12 Dec 2026; wave myths1)
The user asked for a check of "historical elements and facts that are loosely researched in sources throughout the
internet", checked against the site, and for a section on "myths, conspiracies … whether they are true or not, how much
is it accurate, how it originated, and how it is portrayed … and pop culture implications", with reasoned speculation
where evidence is missing. Their answers: the check is of what circulates online, not only our pages; historical
conspiracy theories only (nothing on living people or present-day politics); a first wave of about 120; the name
"Myths and Conspiracies".
- **The harvest** (work folder %LOCALAPPDATA%\epoch-tools\myths1: lists/, harvest.js, claims.tsv, cands.tsv, wave.tsv,
  fetch.tsv, wp/, kw.tsv, packs.js, lines/, site/, audit.tsv): Wikipedia's lists of misconceptions, misquotations, hoaxes
  and conspiracy theories split into 586 claims; 120 chosen across regions and ages. packs.js searched every built page
  for each claim's patterns (kw.tsv) and wrote audit.tsv (1,241 lines), read by the editor.
- **The kind** (PROFILE_KINDS myth, folder myths/): sections claim "The Claim", verdict "True or False?", origins "How It
  Began", evidence "What the Evidence Shows", inference "What We Can Reasonably Infer", culture "In Culture"; facts
  verdict, kind, first, about, known. An EMPIRES row carries `form` (misconception, quotation, legend, hoax, forgery,
  pseudohistory: an invented past such as ancient astronauts or a lost race of builders, conspiracy theory), `verdict`
  (True, Mostly true, Mixed, Unproven, Mostly false, False), `span` and `kids` (1 only for a harmless misconception).
  The profile's name is the claim itself ("Vikings wore horned helmets"), so its address is long and reads as the query.
  - **Inference is the Institute's own reasoning**, always hedged (check-drafts.js flags a sentence without "likely",
    "probably", "may" …) and said to be ours; a myth whose record is clear has none, and generator.html leaves the
    section out (never "Description coming soon").
  - generator.html: mythVerdictHtml, the badge under the title (the word, and a scale of five from True to False,
    aria-hidden; Unproven lights no step); "Myths about this" chips after a profile's legacy section (MYTH_LINKS); the
    title "<claim>: True or False? Origins, Evidence and Legacy", else "<claim>: True or False?", else the claim;
    data-kids-work="0" and a Kids-mode note (shared-nav.js) on a myth not marked for children.
- **Writing:** scripts/kinds/MYTHS-GUIDE.md and the job sheet JOB-MYTH.md; one Sonnet writer per myth from its saved
  article, the list's line and the site's own sentences on the subject (site/<slug>.md); check-drafts.js myth. 114
  written, 6 skips (the Freemasons and the French Revolution, Burke's "evil triumphs", the Koh-i-Noor curse, Shaka and the
  iklwa, Mussolini's trains, Voltaire's "defend to the death": too little in their articles). The editor read every
  verdict and every inference section; edits-*.json through apply-edits.js; sweep.js (US spellings, asides).
  - **What the read caught:** event labels with a full stop or without "BCE" (Atlantis), "the sources used here do not
    say …" (an argument from silence about our sources, not the past: taken out or turned into "no record shows"), and
    sentences that spoke of "the Institute's own pages" (taken out: the page must stand on its own and stays true when
    the site is corrected).
- **Corrections to our own pages** (scripts/kinds/myths1/site-fixes.js, idempotent; corrections.tsv; make-method.js lists
  them on /corrections, "Popular myths our own pages repeated"): Fibonacci's "Arabic numerals" and the "Indo-Arabic"
  numerals credited to the Arabs, Weems's biography dated 1809 (first published 1800), "the Monomotapa kings built Great
  Zimbabwe", Shaka "designed" the iklwa, "Louis XIV is said to have proclaimed L'état, c'est moi", Mansa Musa's
  "significant inflation" in Egypt, the Tigris that "ran black" stated as fact, the Templo Mayor dedicated in 1484 (1487),
  the Krojanty charge that "wiped out" German infantry (dispersed). Looked at and left: Quetzalcoatl and Moctezuma (their
  pages already say most scholars call it a myth), the Goitaca's poisoned blankets (that entry's own article gives it).
- **Entries:** 40 for the myths that are subjects of their own (Piltdown Man, the Protocols, Atlantis, Pope Joan, the
  Illuminati, Thuggee, the Hitler Diaries, the blood libel …; make-kind-entries.js now takes the entry's own name as a
  fourth element, as a myth profile's name is a claim); scripts/kinds/myths1/entries.json, self.tsv. Link patterns only
  for names that mean the subject (pattern-count read: every match right).
- **Links:** scripts/kinds/myths1/about.tsv (the editor's: each myth's subject entries, or p:<profile>);
  scripts/tools/make-myth-links.js (run by build-pages.ps1 before the entry pages) writes scripts/myth-links.js and
  scripts/myth-entries.tsv: "Myths about this" on the subject's profile (whose own entry is listed) and entry page
  (EntryMyths).
- **/myths/** (make-kind-indexes.js): grouped by kind (Misconceptions, Misquotations, Legends with a disputed core, Hoaxes,
  Forgeries, Invented pasts, Conspiracy theories), verdict buttons (li data-v), the verdict on every line, Kids mode lists
  only the myths for children. Wired as fiction: .htaccess and myths/.htaccess, deploy.sh PROFILES, the builder's kind
  lists, check-site, split-css, shared-nav, passport, crawl tools, lib.js, make-worlds KL, make-discover (only the
  myths for children), update-counts, llms.txt, the hub card (Ideas), SEARCH_PAGES. Menu Ideas: Myths and Conspiracies
  (New until 11 Jan); Faiths Side by Side moved to the footer's Ideas column (FOOT_MORE) so the column stays at eight.
  scripts/tests/myths.js.
- **Next waves:** about 460 harvested claims wait in claims.tsv; the six skips need a second article each.
- **Questions (12 Dec 2026):** scripts/kinds/myths1/questions.tsv (the editor's: name TAB the question a reader types,
  "Did Vikings wear horned helmets?"). make-myth-links.js checks it and appends MYTH_Q to scripts/myth-links.js.
  generator.html puts the question above the verdict badge (p.myth-q). It also opens the meta description with it,
  followed by a short answer word (Yes, Mostly, Partly, Not proven, Mostly not, No) and the verdict fact, cut within 160.
  A new myth needs its question here, or the build stops. Myth posters print "Verdict: <word>" under the claim
  (make-posters.js), since a poster travels without its page.

## Discord, True or False?, the social kit (12 Dec 2026)
The user: "This is our discord server. Make an attractive and fun interactive … It shouldn't be a typical invite link popup. Secondly,
plan something to increase clicks for the website." Answers: a permanent invite, no auto-posting, the click plan left to the editor.
- **Discord, as it stands:** an invite card in the home page's hero, under the globe (aside.home-dsc: the Institute's mark,
  "You are invited to join", a line, three channel chips and "Join the server"), and the Discord icon among the footer's
  social links (shared-nav.js a.footer-discord). Both link the permanent invite https://discord.gg/MgM4wdTawP directly
  (target _blank, data-ga discord_click with data-ga-src home or footer; written in index and shared-nav.js: change both).
  Hidden in Kids mode (Discord is for 13 and over). Nothing loads from Discord; /privacy says so. scripts/tests/discord-entry.js.
- **What was built and taken out the same day, at the owner's word:** /discord, "The House on Discord" (the server drawn
  as an SVG house of eight rooms with a daily prompt from the site in each, a quiz and a door), first linked from the footer,
  its Institute column, /community and Explore Everything. The owner: "I told you just to create an entry link at the homepage
  … nothing else", then "put it in the footer as well", then "Put a discord invite window under the globe in the empty space"
  and "get rid of the house on discord page". /discord now answers 301 to the home page (root .htaccess). Its tools and
  files are in git history (commit e8448682ee). Never name server members; do not add more Discord entry points unasked.
- **True or False?** (/games#truth, the 20th daily game; #1 = 12 Dec 2026):
  - **The day:** five statements, the same for everyone. A false one is a myth's claim (verdict False or Mostly false;
    NOSTATE keeps the hateful forgeries out). A true one is a myth page's takeaway (t) of up to 170 characters, with no
    leading pronoun.
  - **After each answer:** the verdict, why, and the myth's page.
  - **The tool:** scripts/tools/make-true-false.js (run by build-pages.ps1 after make-battle-game.js) deals
    scripts/true-false.tsv, APPEND only, to 31 Oct 2027. No claim comes back within 25 days and no fact within 60. It
    writes truth-data.js (TRUTH {d0, m, s, p}) and TRUTH_SRC.
  - **Kids mode:** deals its own five in the browser from the myths marked for children (truth-k<n>).
  - **Wired like the other daily games:** tab, lobby card (New until 12 Jan), /today row, My Week column, /past-games
    calendar, My Passport (20 games). The home page's Today's Puzzles shows it in the Crossword's place; the
    Crossword stays in the lobby.
  - games.js?v=28, passport.js?v=18; scripts/tests/true-false.js.
- **Myth of the day on /today** (section#td-myth-sec): make-today.js embeds TODAY_MYTHS [question, address, kids].
  Only the question is shown, so the verdict is read on its page.
- **The weekly social kit:** scripts/social/make-kit.js [--week=<Monday>] writes seven Facebook and Instagram posts to
  Documents\epoch-social\<monday>\, outside the repository, and posts nothing.
  - Each post has the site's poster, a 1080 square drawn in Edge, and captions whose links carry UTM tags (before any #).
  - discord.md holds the week's question for #controversial-questions.
  - docs/SOCIAL.md is the owner's guide.
- **Not built:** "Myths about this" on day pages (myths are dated by years, rarely by a day). The snippet rewrites wait
  for the owner's next 28-day Search Console export (gsc-report.js, then the label rules, then gsc-compare.js four
  weeks later).


## Search position round (12 Dec 2026; the 28-day export of 12 Dec)
- **What the export showed** (13 Nov to 10 Dec; kept in the owner's Documents\search-export\2026-12-12 with
  report.md and compare.md, never in the repository):
  - **Clicks:** 4,481 in the first two weeks, 7,747 in the last two, about 900 a day at the end. Phones click at
    0.26%, desktop at 0.07%.
  - **Impressions:** 12.4 million, mostly not people. 54 exact-name desktop queries carry 2.4 million impressions and
    88 clicks: the rank-tracker pattern seen on 12 Nov. Click rates by page cannot be read through that noise.
  - **Titles are not the bottleneck:** the pages shown already have clear titles. Position (7 to 9) is the lever, so
    the plan's snippet rewrite was not done.
  - The www addresses in the report already answer 301 to the bare domain (root .htaccess).
- **The subject's main page on its entry** (build-pages.ps1 $mainBox, a.enc-main): an entry whose subject has a
  profile (ENC_LINKS.self) or a state page of its own (enc-states "p") names it in a box under the title, with the
  profile's emblem. Until then it was a foot line at three quarters of the page ("Full profile: …"), and Google
  ranked the entry above the fuller profile: searches for Pataliputra and Goryeo landed on the entries.
  - The gold links of every text still point to the entries, never to the profiles. Measure, by the next export,
    whether the profiles rise before changing that site-wide.
- **State pages told in more detail** (pilot smore1):
  - **Why:** 117 of the 119 state pages in the export have no encyclopedia entry and rank on their own, on about 350
    words.
  - **How:** scripts/states/MORE-STATES.md is the writers' brief, read with the entries' MORE-GUIDE.md and
    MORE-WRITER.md (headings History, Rulers, Organisation and way of life, Economy and trade, Wars and treaties,
    Religion and culture, The end of the state, Legacy). A wave folder holding a file named STATES puts
    scripts/entries/check-more.js in state mode: it looks up no entry, and with --write --clean it gathers into
    scripts/state-more/<first character>.json {id: {t: the article, s: [[heading, [paragraphs]]]}}.
  - **On the page:** build-pages.ps1 ($SMORE) shows the text under the state's own three paragraphs
    (section.st-more.enc-more, h2.st-more-h), gold-linked by LinkDesc with the state's years as context, with
    MoreUnlink, the source line linking the article, and hidden in Kids mode.
  - **Finding the articles:** geo-qids.tsv to the enwiki sitelink, resolve-titles.js for the states without an item.
    A sitelink can be another subject: Bali-Nyonga's item is the Indonesian Bali Kingdom, Sipsong Panna's the modern
    prefecture, Tagant's the plateau; the writers skip such articles.
  - **The pilot:** 95 articles fetched, 77 of 300 words or more, 72 gathered (27,400 words). Skipped: Bali-Nyonga,
    Hindol, Nagar and Patna (nothing to add), and Puruhá, dropped by the editor (its article tells the people after
    the conquest, not the chiefdom of 800–1470). The work folder is %LOCALAPPDATA%\epoch-tools\smore1.
  - **Measure:** in the next export, compare these 72 with the other state pages, as the control group.
  - **Leads for the data check:** scripts/states/more-notes/smore1.tsv holds the writers' 180 notes, 112 of them
    places where the article and our state page disagree (the Confederation of the Equator's executions, Yaqub
    Shpata killed or defeated, British New Guinea ending in 1902 or 1906 …). Some are the page's mistakes: each needs
    a second source before a state text is changed. Three were checked the same day and the page was right each time: the Portuguese article records 31 death sentences and several executions after the Confederation of the Equator, Yaqub Spata's own article his capture and execution in 1416, and British New Guinea kept its name under Australian rule until Papua in 1906. Most of the other notes are not contradictions: our page says more than the article.
- scripts/tests/main-pages.js checks the box on every profiled entry and the longer text on every pilot state.

## Mythology (/mythology/, /god/, 13-15 Dec 2026; plan C:\Users\OMEN 16\.claude\plans\1-theme-ideas-for-functional-squid.md)
The user: "pantheon of all myths, their page will have the family tree, or relation tree. and separate pages for their
gods, and the relevant entries to explain them … all mythologies, and their generic explanations, and their gods, and
demigods". Their answers: the name Mythology; a full page for every god; "all traditions, including gnosticism, and all
gods and demigods. no selectiveness. dataset needs to be complete"; linked from the Ideas menu only. Later: "A mythology
has gods, events, places, beings … prophets, demigods, and certain mortals. I want their entries and their relation to be
made clear", and "include satan, angels" (a tradition of its own, Angels and Demons: Abrahamic angels, demons and jinn,
each text named; God, the prophets, saints and biblical episodes stay out).
- **Two kinds:** `mythology` (/mythology/<tradition>: sections sources, cosmos, pantheon, heroes, stories, legacy; facts
  people, texts, chief, afterlife; 58 pages, merged by merge-kinds.js into the public data) and `deity` (/god/<slug>:
  sections who, family, stories, worship, depiction, legacy; ranks primordial, god, goddess, titan, giant, demigod, hero,
  spirit, angel, demon, being). The 6,186 gods are NOT in shared-data.js: scripts/myth/merge-deities.js writes
  scripts/myth/deities.js (DEITIES, DEITY_INFO, DEITY_PROFILES, DEITY_GLANCE, DEITY_FACTS, DEITY_RELATIONS, MYTH_TRADITIONS;
  24 MB), read only by generator.html (which adds them to EMPIRES in memory) and the builder ($PROFURL, $PROFSLUG).
  Figures of rank "mortal" get no page: scripts/myth/mortals.json, for entries.
- **The ledger:** scripts/myth/ledger.tsv (tradition, title, item, editions, classes, slug, state: written, entry, skip with
  its reason, open), rebuilt by scripts/myth/harvest.js ledger from Wikidata, Wikipedia's category trees and public-domain
  reference works; scripts/myth/ledger-manual.tsv (title TAB tradition|x) and ledger-add.tsv are the editor's;
  traditions.tsv names each tradition's page (Gnosticism's is "Gnostic mythology": the religion profile Gnosticism stays);
  12 rows are open on purpose (W/editor-todo.md says why each is held). The work folder W is
  %LOCALAPPDATA%\epoch-tools\myth (articles, waves, gather.js, the editor's tools and notes).
- **Pages:** one Sonnet writer per batch with scripts/myth/DEITY-GUIDE.md (traditions MYTHOLOGY-GUIDE.md): stories as their
  sources tell them, versions side by side and attributed, living traditions in the present tense, no miracle stated as
  fact or denied; every relation carries the article's words. scripts/myth/check-deities.js; gather.js copies clean pages
  into scripts/myth/src. A thin article makes a short page; an empty section is left out.
- **Trees:** scripts/myth/pantheon-tree.js (PT.ego, PT.whole, PT.ties, PT.all; read by generator.html and Node) draws a
  god's branch and a tradition's genealogy as inline SVG, a second version dashed and named; pantheon.js lights a figure's
  relatives. A version holding "not the …" keeps a namesake apart.
- **Entries (9,772):** scripts/myth/make-entries.js gives every god without one its entry (5,898; 295 take the entry that
  existed, found by name or by its Wikidata item: Odin's is "woden", Shamash's "utu", via self.tsv) and every mortal one
  (1,693; 701 have their other sections as the entry's longer text, W/mortal-more.js). A description adds a sentence only
  when most of its words are new (the page's info and first section often say one thing twice). Link patterns only for
  names of two words or more that mean nothing else. The terms (2,177 events, places, objects, texts, beings, terms;
  wave myth-terms) came from W/terms: scripts/myth/terms.js counts what the pages link, readers sorted 7,812 candidates,
  Sonnet writers wrote from one article each; prep.js drops a term that is a god page (same article or item) and gives
  link names only where a name cannot mean anything else (BLOCK and LOWOK lists; pcount.js counts the matches first).
  Wave myth-beings: ghoul, nephilim, ifrit, angels in Islam. W/rebuild-entries.sh redoes all of it from the files as
  committed. W/wd-rows.js gave every one its article and item ("editor" rows of entry-wikidata.tsv and the manual file).
- **Emblems and posters:** a god takes one of 26 letter monograms (logos/_letter-A.png …; generator.html mythLetter,
  logoName), a tradition its initial; both kinds use default.jpg as their share poster for now. make-emblems.js takes
  name=glyph.
- **Links:** the tradition pages are link-scanned like any profile (18 exclusions read from the scan: Ras Shamra, Santiago
  Atitlán, the Caste War, Oxford University Press, Carl Sagan as Zagan, New Britain, Aisha Qandisha …). The god pages
  (15 Dec): link-scan.js now reads scripts/myth/deities.js too (--kind=deity --from=N --count=40: more than about 100 gods
  in one run fills the heap; W/scan/gods.sh runs them all in about two hours) and on a god's page it runs a GUARD: a link
  is refused, and recorded in link-exclusions.tsv ("guard: …"), when its text is the name of a mythological figure the
  entry is not (the goddess Mari is not the city of Mari, Proserpina not Persephone, Tangaroa not the Samoan Tagaloa:
  only where a word before it says so, "the goddess", "his son"; never "king of Argos"), or when it matched only as a
  plural that is another entry's name ("Argos" is not the ship Argo: generator.html lacks the builder's plural rule).
  723 refused.
- **Other names (15 Dec; the owner: "isn't uranus ouranos? … do so for such instances"):** W/altnames.js reads the names
  each god page gives in its opening ("sometimes written", "also spelled", "also known as", "X, or Y,", the romanisation
  in its bracket) and refuses those that are another figure's, an entry's or a link row's name, phrases and plain English
  words; W/apply-altnames.js writes 1,659 into the entries' aka (encyclopedia-data.js and, for the section's entries,
  added-entries.json) and 1,480 as link names ("patterns" rows: two words or more, or one word of five letters or more
  used at most three times in the encyclopedia; NOLINK for Shri, Hippo, Zephyr, Talon …). Uranus is "also known as
  Ouranos". rebuild-entries.sh restores encyclopedia-data.js from git: run apply-altnames.js again after it.
- **Pictures (15 Dec):** the 400 best-known gods' new entries (by Wikipedia editions): candidates through pictures.js,
  W/pics1/shoot.js photographs the sheet with each file's name, 324 chosen by eye (ancient and traditional depictions
  first, then paintings and prints before 1930; no modern statues or fantasy art, nothing explicit, no miniature that
  could show Muhammad, no picture for Yahweh, the Burney relief or Moloch): img on the entry and a "pictures" row each
  (an entry already applied takes its picture only from such a row). pictures.js apply re-serialises
  added-entries.json: relay.js puts the layout back.
- **Wiring:** Ideas menu "Mythology" (Movements moved to the footer's Ideas column, FOOT_MORE), .htaccess and both folders'
  .htaccess, deploy.sh PROFILES, $PROF and $FOLDERS, check-site, split-css, shared-nav (passport, Next to read, Listen,
  Kids note "hard parts" on pages not for children), the crawl tools, make-mythology-indexes.js (/mythology/ by region,
  /god/ A to Z with rank buttons). regen-profiles.ps1 now writes each slice as it comes and runs to the end of the list
  (it had stopped at 2,000 profiles and held every page in one string). scripts/tests/mythology.js.
- **15 Dec, third round:** the god pages rescanned for the new link names; posters for the 58 traditions (make-posters.js profiles: a tradition without a home picture shows its best-known god whose entry has one, MYTHPIC; generator.html names <slug>.jpg for a tradition, default.jpg for a god); 363 more pictures (W/pics2, the next 500 figures, mortals among them, by editions); the 12 open rows closed: six written or skipped by a writer (General Baokeng, Su Quanzhong and the Twelve Heavenly Generals written, the last from the English table and the Japanese article; Kuzenbo, Ysätters-Kajsa and Şüräle skipped as folk creatures no one worships), six skipped with the editor's reasons in the ledger. The ledger has no open row.
- **Pictures, done (18 Dec 2026):** every figure with a confirmed article looked at, in batches by Wikipedia editions
  (W/pics1-pics8, W/pics-png; picks.txt in each): 3,342 earlier and 1,594 in the last batch, 2,240 given a picture. Most of
  the rest have no free picture, or only modern temple idols, symbols, maps, landscapes or AI portraits. A figure whose
  article is confirmed later needs a batch of its own.

## Pages the Epoch Battles game waits for (wave eb1, 11 Dec 2026)
The game in E:\epoch-battles links every item to a page of the site, and its tools/import-institute.mjs writes
institute-backlog.md: the works and buildings it wants that the site lacks, and works whose entry has no date (it takes a
work's year from the entry's dates; firstYear reads the first number, a century or a millennium). The user asked for them.
- **31 entries** (work folder %LOCALAPPDATA%\epoch-tools\eb1: list.tsv, wp/, out/, links.json, fixes.json, picks.txt):
  24 sites and works (Eridu, the Royal Cemetery at Ur, the Great Bath, Çatalhöyük, Alaca Höyük, the Varna Necropolis,
  Lepenski Vir, the Carnac stones, Newgrange, Skara Brae, Chavín de Huántar, Poverty Point, Watson Brake, Budj Bim, Kofun,
  Jōmon pottery, Sannai-Maruyama, Ban Chiang, Dujiangyan, Nabta Playa, Blombos Cave, the Maikop kurgan, Ugarit, the ruins of
  Liangzhu City) and 7 general terms for the game's buildings (granary, palace, defensive wall, courthouse, library,
  marketplace, barracks; no link patterns: the bare words mean too much). The scribal school is the existing eduba.
  Three writers, every entry read; 28 pictures by eye (none for the Royal Cemetery, Maikop or Budj Bim). Ugarit is the
  Kingdom of Ugarit's own entry (self.tsv). 27 profiles naming them rescanned.
- **15 dates** ("dates" rows): the 13 undated works of the backlog, Eanna (the game's Uruk temple) and Kurgan, each from
  its article or the site's own pages (the dogū from the Jōmon profile's Middle Jōmon, the Houmuwu ding from Wu Ding's
  century). Blombos Cave (about 100,000 years ago) and Budj Bim ("6,600 years old") stay undated: no date form the
  site's readers take, and no arithmetic of our own.
- **The game:** tools/civ/works.json and buildings.json point their former "want" rows at the new pages; then
  `node tools/import-institute.mjs --institute=C:/Users/OMEN 16/Documents/epoch-institute` after a full build.
- **Wave eb2 (12 Dec 2026; the owner: "check [the game] for instances where it did not have any entry about it. find
  them and place them"):** 16 entries for buildings and trade goods the game shows: the Forum of Augustus, the Aurelian
  Walls, Phnom Bakheng, the Sidi Yahya Mosque, Nijō Castle, the Quirinal, Viminal and Esquiline hills, Maya stelae, the
  ding (vessel), pig, llama, obsidian, jade, travertine, kiln (work folder %LOCALAPPDATA%\epoch-tools\eb2; one saved
  article each, written by the editor; 15 pictures by eye, none for Kiln). Link patterns for the proper names only (the
  generic words would link everywhere). Odoi had no article of its own (only a surname list) and stays on Kyoto's page.
  The game's own side: tools/lessons/building-lines.tsv and make-building-lines.mjs give every building a line from an
  Institute page. The commanders named on the battle plans (about 330 with no entry under the name shown) are the next
  gap, for the site and the game alike.
- **Wave eb3 (13 Dec 2026; the game's economies of Cusco and Rome):** 12 entries their goods, buildings and homes link
  to: qullqa, chuno, chicha, alpaca, tambo-inca, andean-textiles, barley, watermill, horreum, ostia-antica, insula,
  thermae (work folder %LOCALAPPDATA%\epoch-tools\eb3; one saved article each, written by the editor). Ten pictures by
  eye; none for qullqa (a road map) or tambo (Machu Picchu and Tambomachay, which are no tambos); the Chancay tunic's
  Commons credit said "Wari weaver" and is "Unknown author". Patterns: lower case only where the word is also a name
  ("tambo": the Tambo River; "insula", "horreum", "chicha"); none for barley or watermill (the waterwheel entry is the
  wheel). pictures.js apply does not reach entries already applied: they took "pictures" rows. Sixteen profiles that
  name them rescanned (whoname: a plain regex over the profile texts first, then link-scan on those only). Built with
  the Website session's uncommitted mythology edits in the tree, by its leave: commit only your own files then.
- **Wave eb4 (13-14 Dec 2026; the commanders on the battle plans):** 19 entries (work folder
  %LOCALAPPDATA%\epoch-tools\eb4: titles.txt, wp/, out/batch-1..5.json, links.json, banners.json, picks.txt,
  set-banners.js, whoname.js): Parmenion, Lannes, Soult, Bagration, Villeneuve, Codrington, Erpingham, Charles I d'Albret,
  Charles V of Lorraine, J. E. B. Stuart, Hormuzan, Xu Huang, Zhang Shijie, Vercassivellaunus, Hamza, Abu Sufyan,
  Dabulamanzi, Ras Makonnen, Mago Barca. Where an article gave two versions the entry gives neither (d'Albret's first
  constableship, Charles V's death day) or both attributed (Mago's death: Livy, Nepos). 12 pictures; none for the
  ancient and Chinese commanders (later imagined portraits) or Abu Sufyan; Hamza's is his name in calligraphy. 24 banners
  link them (set-banners.js writes leaderEntry as text); portraits.tsv yes for eight, no for Villeneuve (a later book
  engraving), Erpingham (the gate's figure, too small), d'Albret (an armorial rider) and Hamza. Patterns: full names,
  "Soult" and "Abu Sufyan" alone (every match read right), "Mago Barca" only (other Magos). The scan showed the Harar
  profile calling Makonnen Menelik's nephew, from Wikipedia's Harar article; his own article gives the genealogy (first
  cousin): corrected, and a FACT line in profile-changes.md. Shimr ibn Dhi al-Jawshan's article never came through the
  throttle: still to write.

## Fix and fill gaps (site check of 19 Dec 2026; plan file as for Mythology)
The owner asked for a check of the whole site and chose "Fix and fill gaps" (ranking, new content and earning left for
later). Work folder %LOCALAPPDATA%\epoch-tools\fix1.
- **Deploys:** the browser tests left deploy.yml for tests.yml (see "Deployment").
- **Browser checks of the newest pages:** lib.js KINDS has /mythology/ (index, Greek, Yoruba), /god/ (index, Zeus, Ganesha,
  Rearea), a myth, /journeys, /religions and /credits/ (index, a). Fixed: links of the tree and lists (.pt-figs-l, .gd-list,
  .pt-more, .pt-all) were the browser's blue; #jr-play's text failed contrast; the journey buttons' names.
- **/community had lost its newsletter band** with the Discord band on 12 Dec (be93ec45ec), and its script stopped at the
  missing form (crawl-browser: "Cannot read properties of null"). Put back as it was. The Discord band stays out.
- **16 gods were filed under the wrong tradition** (ledger-add.tsv rows overriding the writers'): Ajaka is Yoruba, Simon
  Magus Gnostic, Milarepa Buddhist, Befana Roman, Daikokuten Japanese … set from each page's own source; merge-deities.js.
- **Pictures:** home pictures for 44 traditions (the best-known figure whose entry picture is an ancient or traditional
  depiction) and 4 myths ("-" for the rest; never a picture for a hateful forgery); 339 section pictures on 154 traditions,
  myths and fiction works (fix1/propose.js: the first pictured entry a section links, refused by eye as before; pick.txt
  block "Traditions, myths and fiction"). 17 namesake links seen on the sheets excluded, and "Raphael" a profile-only form
  of the archangel on Angels and Demons.
- **References for 144 profiles** (traditions, myths, fiction): refs-from-wikitext.js with --second=fix1/second.tsv (each
  profile's own article: the tradition's, the myth's, the film's or book's), only works about the subject or its history,
  read by eye (fix1/refpicks.tsv); slips of names and publishers mended (fix1/tidy-refs.js). Still without: 6 traditions,
  10 myths and 39 fiction works whose articles name no such book.
- **Approximate seats from border shapes:** geo.json source 5 (see "Atlas and maps").
- **Thin sections (20 Dec):** of the 224 profiles with pictures in fewer than three sections (battles, cultures, fiction,
  lives, works, religions, states …), 59 gained 77 section pictures (fix1/s5: propose5.js proposes only for sections
  without a picture and never a picture the page shows already; two rounds on sheets; addpicks.js appends the rows).
  A profile's rows in pick.txt replace all its sections, so a new pick for a profile pictured by another tool must list
  its existing sections too; 19 earlier "-" rows were given a picture (William Lovett on Chartism, the nuraghe, Mani).
  Most first candidates were logos, flags, maps, modern statues or generic terms: the rest stay as they are. Nine wrong
  links seen on the sheets excluded (Kenya's National Assembly as Bulgaria's, the Numancia battalions as Numantia, "Arthur
  Sandes" as the Sande society, "Otter Woman" as the deity Otr, Peru's and the US departments as the French département,
  "the Rosetta Stone of Burma", Javanese and Chinese gentry).
- Left: 13 traditions without a home picture (only symbols, maps or modern art), the thin myths' short sections.

## Soft round, and the welcome round it opens (20 Dec 2026; plan file as for Mythology)
The owner: "Don't you think the design and interface is too plain? Check the background of the homepage of this site
https://golaam.com … more soothing to the eye, fun, and make it easy to navigate. Also … making new visitors subscribe
to newsletter. Then give them a guided tour, which is skippable … cater or offer content to them based on their preference
and knowledge level." Plan, in this order: previews, the look, a welcome card with preferences and a tour, the newsletter
step and a later card, content by preference and level, a search field in the header.
- **Previews first** (work folder %LOCALAPPDATA%\epoch-tools\look2: soft.css, field.js, snap.js, record.js, gallery.js;
  the gallery in Documents\epoch-preview\look2\index.html, outside the repository): the real pages of the local build
  as they were, beside three moving backgrounds (a dot field after golaam.com, a star chart, the wind-rose lines of an
  old sea chart) with softer shapes, as pictures and screen recordings. **The owner took none of the backgrounds** and
  kept the softer shapes as shown. Do not add a moving background unasked; field.js keeps the three if it is asked for.
- **The "Soft round" block of shared.css** (just before Looks; written from look2\soft-prod.css by look2\insert.js, which
  replaces its own block): --radius 12px, --border-radius-lg 16px (Kids mode keeps its own), --soft-shadow; pill buttons
  and round header controls; the menus, buttons and home section titles in ordinary case (the bar's words are 14 px up
  to 1365 px so it stays clear of the name: scripts/tests/menus.js); fields 12 px (a zero-specificity :where rule for
  every input, select and textarea that had no corner rule); cards and panels 16 px, thumbnails and link tiles 10 px;
  the home globe floats without its box; each of the four home doors has a sign (a mask over var(--gold-light), so the
  looks colour it); the Surprise die turns under the pointer; the high-contrast look keeps its outlines.
  **Left square on purpose:** crossword and puzzle cells, chart swatches, bars, kbd, highlighted words, the worksheets'
  answer boxes.
- **Inline styles:** profiles and community carry corner radii in their own style blocks (look2\pages-inline.js set
  them); a hand page's own <style> beats shared.css, so look there when a control resists.
- **How it was checked:** look2\census.js lists every visible control and bordered box with corners under 6 px over
  lib.js KINDS (run it after adding a component); full-size pictures of thirty pages in both themes, phones, Kids mode
  and every look, read by eye; a11y-audit.js (only the old map-node finding); the layout tests. Share posters are not
  affected (poster.html has its own shapes): a redraw differs only by rendering noise.
- The "All games" button shared the class gm-back with the Emblem Pairs card back and wore its pattern: #gm-back clears it.
- scripts/tests/subject-pages.js now leaves out the mythology and deity kinds (their index pages are
  make-mythology-indexes.js's; it had failed since the Mythology release).
- **The welcome (20 Dec 2026; welcome.js, tour.js, both loaded only when needed: WELCOME_SRC and TOUR_SRC in
  shared-nav.js, bump their ?v= when the files change):**
  - **Who is asked:** a first-time browser (no epoch-welcome, epoch-start-seen or reader type; at most three pages in
    epoch-seen and two days in epoch-visits), never in Kids mode. On a reading page (READING_RE in shared-nav.js) a
    small card in the lower right corner (.wl-card.wl-welcome) after a quarter of the page or 20 s; on the home page
    the #home-start-banner in its own markup (so nothing moves). On a phone the card waits until the cookie question is
    answered, and stands above the phone bar (welcome.js footRoom). No card on index, game or tool pages.
  - **Three choices** (any element with data-welcome="tour|prefs|skip"; shared-nav.js initWelcome delegates the click,
    and the Display panel answers its own two buttons since it keeps its clicks): the choice is kept in epoch-welcome
    {c, d} and never asked again. Skip is handled without fetching welcome.js.
  - **The tour** (tour.js, window.epochTour): a ring round a real control of the header and a caption beside it: search,
    the menus, Discover, Today, Play, the shelf and Display; six steps on a wide screen, five on a phone (the phone
    bar's buttons). A step whose control is not on screen is left out. Back, Next, Skip, arrow keys, Escape; focus held.
    Finished, it opens the questions when none are answered yet. Replay: Display panel ("Take the tour"), the footer's
    Institute column (/start#tour, which starts it on any page), /start's lede.
  - **The questions** (welcome.js questions, .wl-back > .wl-dlg): What do you like? (eight subjects: p people, s
    empires and states, w wars and battles, f faiths and ideas, m myths and legends, a songs, art and fiction, i
    inventions and everyday life, g maps and places), How much history do you know? (1 new, 2 outlines, 3 reads a lot),
    then the weekly letter (left out for a subscriber), then links to begin with. Kept in epoch-prefs {i, lv, ts};
    'epoch:prefs' is fired on window. Changed any time from the Display panel ("What you like").
  - **The letter:** the questions' step posts subscribeNewsletter(email, 'welcome|<subject letters>|lv<n>'), so
    subscribers.csv records what each reader chose (send.php's source field holds 60 characters). Later, a reader who
    is not subscribed and has read two pages gets one small card (.wl-card.wl-nl, source 'card') half way down a
    reading page or after 40 s: twice at most, 14 days apart (epoch-nl-ask {n, d}), never on the day the welcome was
    answered. The letter is one letter for everyone.
  - **Events (with consent; /privacy lists them and the stored answers):** welcome_shown, welcome_choice, tour_done,
    prefs_saved, newsletter_prompt.
  - scripts/tests/welcome.js (33 checks). Pictures of every screen: look2\welcome-shots.js.
- **Content by what the reader told us (20 Dec 2026; scripts/tests/for-you.js, 22 checks).** The level changes what is
  offered first, never what a page says; nothing of it applies in Kids mode; without answers every page is as before.
  - **Tags:** scripts/tools/make-discover.js gives every card of data/discover.json two more fields: [9] its subjects
    (the welcome's letters, from the profile's kind or the entry's type: KSUBJ, entrySubj; an entry on the inventions
    tree also takes i, a deity m, a conflict w) and [10] its level: 1 well known, 2 between, 3 less often told, by the
    Wikipedia editions of the subject's own entry (entry-wikidata.tsv: 110 and more, 55 to 109, fewer; 2 where no
    article is confirmed).
  - **The home page's row:** the pool in index is the 84 cards as before and then up to nine more for every subject
    and level (216 cards; a reader who chose wars and battles gets battles, which the gentle rule keeps off the row
    everyone sees, never a massacre). The inline script deals "For You" for a reader with answers: twelve cards of
    their subjects in turn, their level first, in an order of the day, with the line p#hdc-you ("Picked for what you
    like: … Change", the button data-welcome="prefs"); it deals again on 'epoch:prefs'. Labels say City, Battle,
    Culture, Myth and legend, Invention where the card is one.
  - **/discover:** a first chip "For you" (discover.js youChip; st.k 'you'), on when the address names no kind: only
    the reader's subjects, their level first. ?k=all is Everything for such a reader.
  - **Next to read** (shared-nav.js): a page of a kind the reader chose gets 0.9 more (SUBJ: address kind to subjects).
  - **Games:** seg(name, default, onChange, Kids default, [easy, hard]): a level never chosen starts easy for a reader
    new to history and hard for one who reads a lot (Emblem Pairs, Order the Ages, Order the Ranks, Picture Puzzle,
    Word Hunt). A level the reader picks, and Kids mode's easy start, win. games.js?v=29.
  - **My Passport:** p#pass-you under the numbers says what the reader told us, with Change (or "Answer two
    questions"); epoch-prefs is in the backup code (restored only where the browser has none). passport.js?v=19.
- **The header's search field:** from 1720 px (never in Kids mode) #nav-search-btn is a field to press, "Search people,
  places, events" with the / key shown; the round button below that width. It opens the same search.

## The torchlit wall (20 Dec 2026; wall.js, wall-data.js)
After the soft round the owner wrote "did you even change anything in the design?" and then: "I want a cool design and
interaction gimmick in the background that is relevant to history". Three interactive previews (a torchlit wall of
inscriptions, a mosaic floor, manuscript vines; work folder %LOCALAPPDATA%\epoch-tools\look3, gallery in
Documents\epoch-preview\look3) were shown; the owner took the wall: "Yes, I like this idea. But the execution must be
perfect. And, there should be diversity in what is being shown in the background. And the text should not overlap with
the website text content."
- **What it is:** in the empty margins of a page stand carvings: real inscriptions in some forty scripts, and line
  drawings of monuments, instruments, ships, number systems and geometry (83 in all, eight kinds). They are faint until
  the pointer, which carries a warm light, comes within 250 px: then they glow (nearer parts brighter), a caption says
  what each is, and a click opens its page. Before the pointer has moved the light rests on one carving in view; over
  the page's own column the light dims; a click on bare margin sends a ring of light across the wall; sparks rise in
  the dark theme. Each page has its own wall (seeded by its address and width); no carving twice on a page, kinds
  alternate, a script just shown is not shown again at once.
- **Where:** only with a mouse ((hover: hover) and (pointer: fine)) on a window of 1180 px or more, after load and an
  idle moment (shared-nav.js wallCan, loadWall, initWall; WALL_SRC). Never in Kids mode, under reduced motion or
  Save-Data, in the high-contrast look, in print, or on the tool pages (games, quiz, atlas, timeline, write,
  flashcards, race, inventions, explorer, connections, faiths, compare, governance, journeys, kids): there the files
  are not even asked for. The Display panel's "Torchlit wall" switches it off (localStorage epoch-wall 'off').
  Phones have no free margin and get nothing.
- **The rule, kept four ways** (wall.js): nothing of the wall may stand on or behind anything the page shows.
  1. scan() reads everything the page shows, in page coordinates: text (a wide block by its lines), pictures,
     controls, tables, any box with a ground, a shadow or a rule; a sticky element owns the whole column it travels;
     fixed bars are kept apart.
  2. place() puts a carving and its caption only where the whole box is clear of all of it by a margin (26 px
     sideways, 18 px up and down, 36 px from the page's column), inside a band of 430 px beside the column.
  3. Before a carving is first lit, verify() asks the browser (elementFromPoint at 25 points) what lies under it; if
     anything of the page's does, the carving is given up until the next layout.
  4. A ResizeObserver hides the wall at once when the page changes height or width and lays it out again; a
     MutationObserver lays it out again quietly when something new reaches into a margin without a change of height.
  The carvings are elements in page coordinates (an absolutely placed, contained .wall at the end of body), so they
  scroll with the page exactly; only the light (a fixed element moved by transform) follows the pointer. Captions are
  CSS content (data-l, data-d), so Find in page and screen readers never meet them; the links are aria-hidden with
  tabindex -1. The styles are in wall.js itself (no rule in shared.css but the switch's). Colours are the look's own
  gold (--gold-light-rgb), so every look and both themes are served. With consent a press sends wall_click
  (/privacy names it and the stored switch).
- **The data:** scripts/wall.tsv (the editor's: id, kind, source, options, label, what it says, the page it opens).
  - `scribe:<language>:<script>:<n>`: a sample of Write in Ancient Scripts, converted by scribe.js itself in Node,
    never typed; its caption follows the sample's own.
  - `cps:<font>:<code points>`: letters by code point; `make-wall.js --names` prints every Unicode name: read them.
  - `draw:<name>`: a drawing of scripts/tools/wall-draw.js (made in code: the labyrinth from its seed, the triple
    spiral, the Parthenon's eight columns, El Castillo's nine terraces …).
  - Every caption rests on the page the carving opens (or on the sample's caption); the tool stops on a missing page.
- **scripts/tools/make-wall.js** [--names] [--sheet=<file.html>] [--check] bakes the writing into outlines, so no reader
  needs a font: fontkit and the Noto fonts (SIL OFL) live OUTSIDE the repository in %LOCALAPPDATA%\epoch-tools\wall
  (EPOCH_WALL: node_modules/fontkit, fonts/*.ttf from github.com/google/fonts). It writes /wall-data.js (WALL_DATA
  {u, k, i}: 191 KB, 61 KB compressed; paths in whole units of a fifth of a pixel) and stamps WALL_DATA_SRC in wall.js
  and WALL_SRC in shared-nav.js: run it after any change to wall.js, the list or the drawings.
  - `--stamps` (needs no fonts; check-site.ps1 runs it, and the test has the same check) fails when either address is
    not the hash of its file as it stands: both files are kept a year by their ?v=, so a forgotten run would leave
    readers with the old file. The hash is taken with LF line ends, as the files are committed.
  - Hieroglyphs are set in groups as the carvers did (two low signs one over the other) and a cartouche is drawn
    round a name; Chinese and Korean run top to bottom; long texts are broken at their own word dividers.
  - --sheet writes a contact sheet with every carving beside the same words set by the browser in the same font: read
    it after any change (shot.js in the work folder photographs it). All 83 matched.
  - fontkit cannot shape two fonts ("Not a fixed size"): Mongolian was dropped (its letters must join); Coptic
    capitals are set sign by sign, which is right for them. No Noto Phaistos font exists: the signs are in Symbols 2.
  - Left out for want of a page to open: Ogham, the Royal Game of Ur, senet, the Nebra disc, hand stencils.
- **Measured** (the work folder's perf.js, CPU slowed four times): a layout takes 10 to 40 ms in idle time; frames while
  the pointer sweeps a margin stay at the screen's rate (95th percentile 21 ms or less).
- **scripts/tests/wall.js** (39 checks): on 30 pages at 1366, 1536 and 1920 px it reads every line of text, picture,
  control and box by its own means on every screen of the page and finds no carving touching any; the page is no wider
  or longer; the light, the caption, the click, the ring; CLS 0; a page that grows and shrinks; the switch; Kids mode;
  reduced motion, phones, narrow windows, the contrast look and the tool pages ask for no file; the other looks.
- A new carving: a line in wall.tsv with a page that says what the caption says, make-wall.js --names --sheet, read
  the sheet, run the test. Never a contested symbol, a sacred likeness, or a caption from memory.
- **Second round, the same day** (the owner, after seeing it live: "some icons aren't perfect. your design making is too
  geometric. also, the lighting up and mural effect is not in every page."). This replaces what the paragraphs above
  say of ruled drawings, of where the wall shows, and of the counts (95 carvings, nine kinds; the file is 292 KB,
  99 KB compressed; outlines in quarters of a pixel).
  - **Drawings are cut by hand** (make-wall.js carve): every run of a line between two corners becomes one filled
    groove, bent a little, a little off its mark, widest in its middle, pointed at its ends and running a touch past
    the corner; a ring keeps a wavering width. Seeded by the drawing's name. `ruled` in a line's options keeps the
    pen's lines (for comparing). A drawing that still read as a diagram went (Great Zimbabwe, the windmill, the
    trireme); the ziggurat and the pyramids were drawn again. Never add a drawing without looking at it large
    (the work folder's big.js).
  - **Picture signs (kind `sign`)**: real signs set large, which is where the wall's figures and animals come from:
    Egyptian hieroglyphs (owl, scarab, falcon, eye of Horus, sedge and bee, lion, man, woman and god …), Linear B
    ideograms (stallion, chariot, wheel, bull, ram, wheat, wine, spear, helmet) and the Phaistos Disc. What each stands
    for is the Write tool's own data (scripts/scribe/egyptian.tsv) or the sign's Unicode name; `20` between code
    points keeps hieroglyphs side by side. Not done, for another round: the oracle-bone forms on Commons (public
    domain SVGs, one request at a time).
  - **The frieze, on every page and device:** a band of carvings above the footer (div.wall-frieze; 150 px, 166 on
    phones; its rule is in shared.css). shared-nav.js wallSlot() writes it with the footer, so the page is as long
    from the start and nothing moves; not in Kids mode, the contrast look, under reduced motion or Save-Data, or with
    the wall switched off. Its caption is the band's own line (p.wall-fcap). With a mouse it is lit like the rest.
    On a touch screen the files are asked for only as the band nears (IntersectionObserver, 900 px), the light
    crosses the band as it is scrolled through (bandLight), a finger put on it carries the light, the first tap on a
    carving lights and names it and the second opens its page (onTap, heard in the capture phase, before the page's
    own link handler). The frieze takes its carvings first; the margins take the others.
  - **Margins:** from 1000 px (it was 1180); a margin under 200 px takes small carvings close to the page, with the
    label alone under them (the home page at 1366 px had two carvings and has about twenty); gaps between carvings
    are about half what they were; a carving shown again on a long page stands 2,600 px or more from its twin.
    Games, quiz, flashcards, write, compare and governance have margins now. The canvas tools (atlas, timeline,
    inventions, explorer, connections, race, journeys, faiths: TOOLS in wall.js) keep the frieze only: they move
    things of their own that no scan could follow. wall.js mode(): 0 nothing, 1 the frieze only, 2 both.
  - **A trap met:** quiet() put every carving in doubt again, and the doubt check found the frieze's own SVG under
    it and hid the carving. The frieze is the wall's own ground: its carvings are never verified.
  - **The snow kept the wall dark, and this was most of "not in every page":** scan() listed every fixed element as a
    bar that may cover a carving, and the winter look's snow is a fixed canvas over the whole window. On any page
    where the snow had begun before the wall was laid out, no carving ever lit, for every reader in the seasonal
    look (1 December to 6 January, the default). A fixed layer that lets the pointer through (pointer-events none:
    the snow, the fireworks) or is hidden covers nothing now. The first round's tests ran in the classic look and
    only checked the other looks for overlap; the test now lights a carving in every look, with the snow falling.
    Test a feature in the look a reader gets today, not only in classic.
  - scripts/tests/wall.js (43 checks, 36 pages): also that every page has its frieze right above the footer with
    its carvings inside it, the home page's narrow margins, the canvas tools, the phone's scroll light and two taps,
    a short page (CLS 0). Its page reader skips what is not drawn (checkVisibility: a folded details reported lines
    of text where the frieze stands).

## Interface fixes that came with it (20 Dec 2026; the owner: "What about the interface improvement?")
- **The header's search is a field from 1500 px** (it was 1720, wider than most laptops, so the owner had never seen
  it): "Search" and the / key; between 1500 and 1719 px the menu stands 62 px left of centre to make room
  (.nav-search-more holds the longer words for 1720 and up).
- **The header's round buttons say what they are** at once under the pointer or the keyboard's focus: shared-nav.js
  navTips moves each title into data-tip (NAV_TIPS: Search, Surprise me, My shelf, Kids mode, Display).
- **Profile pages** (every kind, about 7,000 pages): "Was this page useful?" and "Next to read" ran from edge to edge
  of the window (they are children of main.empire-page, which has no width of its own): now in the page's column.
  The side list's heading rode over the list at the end of a page (two sticky children of unequal height): the
  heading is now the list's own ::before.
- Still plain, and for a round of its own with previews first: menus as lists of words, cards with few pictures.

## Layout and connections (20 Dec 2026; the owner: "interface includes layout and connections")
Asked which interface item to build next, the owner answered that interface means the layout of pages and how they
connect. An audit of 25 kinds of page at 1536 px (the work folder's tall.js: whole-page pictures and each page's edges,
headings and onward links) found: contents beside the page only on profiles; the lower half of an entry a stack of 13 px
labels with a map and tiles alone at the left; a profile with three left edges; no "Next to read" on day and world pages.
- **The contents list stands beside every long page** (shared-nav.js "On this page"; this replaces what N1 says of
  where the row shows): from 1300 px, where the page's column leaves 205 px free at its left, div.toc-rail (absolute in
  page coordinates, top at the h1, down to the foot of main; nav.page-toc sticky inside it at 92 px, styled as a
  profile's side list) lists the page's h2s from the top of the page, three headings and 2.2 screens being enough.
  Narrower windows and wide columns (centuries, countries, people and years at 1366 px) keep the row under the header.
  It is placed, never in the flow (CLS 0). The wall gives a sticky element its whole column, so no carving stands
  under the list.
- **Around this page** (the same list, and a profile's own side list): the first link the page makes to its century,
  its country and its world, and from its header only its year and its day; shown when there are two or more; on
  entries, states, songs, speeches, ladders and profiles. epochPageToc.state() gives rail and around.
- **An entry's lower half** ("Layout and connections" block of shared.css, before Looks; written by the work folder's
  p31.js, which replaces its own block): .enc-section-title and .st-sec-title are headings (21 px, the text face,
  sentence case), as are a state page's Origins, Rule and society, Decline and legacy (.st-text h2, 23 px); from 900 px
  the quotations of "Across the Institute" run in two columns and a map stands at the right of its text (.enc-where
  as a grid), not under it.
- **Profiles:** the trail row is as wide as the text (generator.html's inline rule gave it 900 px), so trail, text,
  "Was this page useful?" and "Next to read" share one left edge.
- **Next to read** also at the foot of day, month and world pages. Pictures for its cards were looked at and left: the
  preview files are 240-440 KB compressed a letter, and asking for a thumbnail that may not exist would log an error.
- scripts/tests/page-toc.js (27 checks: the list at 1366 px, the pages around, the row on a phone, the map and the
  columns, Next to read on a day and a world).
- **The row stands under the header** (21 Dec 2026, the owner's screenshot of /profiles): .page-toc had z-index 880 and the
  header 200, so the row covered the top of an open menu (its first item was hidden). It is 190 now: menus, the search
  and the header buttons' labels draw over it. Nothing fixed at the top of a page may stack above the header.
- Still uneven, left for a round with previews: the reading column is 740 to 1000 px wide by kind of page; the index
  pages (/speeches/, /myths/, /worlds/, /profiles) end without a way on; Sources stand after "Next to read" on entries.

## The front door (21 Dec 2026; plan file as for Mythology)
Asked whether the home page, the categories and the linking were all right, the answer after a look at the page as a
new visitor gets it was no; the owner: "there sure are many other observations. These need to be worked on." Their four
choices: the menus as below; the sections as picture tiles right after a short top; the Discord card under the globe on
wide screens and lower on phones; the headline "Five thousand years of human history".
- **The look, "The world rising":** the first pass changed structure only, and the owner wrote: "I want changes, the
  home page pretty much looks the same, the buttons mostly look the same." Three bold looks were shown side by side
  (Documents\epoch-preview\look6: A the world rising, B the broadsheet, C the cabinet); they chose A, home page first,
  and added: "that doesn't mean the background art in different pages go away. The world needs to be more lively and
  engaging." So: the torchlit wall stays on every page, this one too; the other pages do not have the look yet; and a
  structure-only pass is never reported as a redesign.
- **What the look had found:** seven asks before any history at the top of the home page (search, four doors with
  eight small links, a researchers' row, Discord, the welcome, the season box, the cookie bar); on a phone the first
  picture two and a half screens down; no link from the home page to Mythology, Myths, Fiction, Worlds, Cities,
  Battles, Journeys, Religions, Languages; Religions and Languages in no menu; All Profiles and Reading Paths under
  "More"; four of eight Ideas items tagged New.
- **Menus (shared-nav.js MENUS; this replaces the lists of the Menu section):**
  - **Read** (the bar place of the plain Encyclopedia link): Encyclopedia, All Profiles, Reading Paths, Essays (the
    Research Series), What the Data Shows, Compare Two Profiles, Glossary, What's New.
  - **People, Places, Events, Play:** as they were ("Today at the Institute" is "Today's Page", also its h1, the hub
    card and the search row; the address /today stays).
  - **Ideas**, two columns: Beliefs (Religions /religion/, Faiths Side by Side, Faith Maps, Mythology, Gods A to Z
    /god/, Myths and Conspiracies) and Ideas and arts (Forms of Government, Ideologies, Movements, Languages, Great
    Works, Inventions Tree, Songs in History, Fiction and Art).
  - **About** (it was More's second column). "Find Your Way In" and "Explore Everything" left the lists: the footer's
    Read column has them (FOOT_MORE.read).
  - **One foot link a panel** (menuFoot, in the first column): the subject's page for People, Places, Events, Ideas
    and Play (HUBS), "Explore everything" for Read and About.
  - **One New tag a column at most**, the newest (NEWEST, IN_MENU; a link outside the menus keeps its own tag).
  - **Footer:** a column for each menu column, the subjects first: People, Places, Events, Beliefs, Ideas and arts,
    Play, Read, About (footOf; eight across from 1240 px).
  - **Phone menu:** Discover, Encyclopedia, Today in History, then a folding group for each menu; Ideas has its two
    headings (span.nav-dd-h).
  - build-pages.ps1: `$SECTIONS` gained empires, relprofiles (Religions), languages, mythology and gods; `$HUBGROUPS`
    Places has empires, Ideas runs in the columns' order (fourteen cards). tour.js?v=2 names Read.
- **Home page (`index`, top to bottom):**
  1. the top (940 px high from 901 px; in the flow on phones): kicker, h1, a line naming the breadth, search and three
     ways in (p.hero-go: Look around, Follow a story, Play today's games; one line on phones), centred over the globe;
  2. Continue where you left off (returning readers);
  3. **Explore the Institute** (#home-sections, build:home-sections written by build-pages.ps1 `$homeTiles`): twelve
     tiles, a picture, the section's name and its count, as a bento (ul.hs-grid, six columns: the first tile three
     wide and two rows high, two beside it, then three across; on phones the first spans the screen, the rest two
     across); a third field of a row names the picture where the section card's own is a map or was used;
  4. On This Day, Born on This Day, Song of the Day; 5. the Daily Quiz and Today's Puzzles; 6. Look Around / For You;
  7. **one box at a time** (#home-ask; the inline script right after it chooses before the first paint): a first-time
     visitor gets the welcome (#home-start-banner); a returning reader the New Year greeting on its three days, else
     in season the season's box. The ids are the old ones, so welcome.js and the tests find them;
  8. the Discord card, once (aside.home-dsc.home-dsc-low; the globe fills the top, so the hero's copy is gone; the
     owner had first chosen "under the globe on wide screens", and look A as shown and chosen has it here);
  9. the letter ("A weekly letter of history"); 10. the researchers' row (p.home-research; /about must stay linked
     from this page's own markup).
  The page's titles are one face (the text face, sentence case), centred under a short gold rule. Buttons on this page
  are flat gold (background var(--gold), letters var(--bg), a lighter gold on hover; not in Kids mode): until 31 Dec 2026
  they were "plaques" with a three-stop gradient, an inner highlight and a pressed edge, which the owner found
  "AI ish". No gradient on a button again. And no arrow in a button (the owner, 31 Dec 2026, of "Look around →": "too AI ish"): the home page's and /language-research-prize's
  buttons carry their words alone (the rule .hero-go a::after is gone, also from the work folder's front-door.css);
  the same day the owner wrote of "All sections →": "the arrow looks so ugly and plain", so the home page has no arrow
  at all: its text links (.home-section-more, .born-yours a) carry a thin gold underline instead, and the builder's
  home-map block writes "See this year in the atlas" without one. Other pages keep their arrows until asked. The page's own title and description were left.
- **The globe that runs through the ages** (home-globe.js?v=3, its address in index's driver; this replaces what
  "Homepage and site search" says of the globe's box, its turn at 1000 CE and its caption):
  - **What it shows:** a disc of about 1,200 px (680 on phones) whose upper part rises from the foot of the top. It
    turns (a round in 90 s) and the years run from 1000 CE to today and then again from 3000 BCE (SEG in the script:
    150 years a second before 1000 BCE, 75, 50, 28, then 12 from 1900; 4.5 s of rest at the present; about 80 s a run).
    Every state with a firm place is a dot from its first to its last year: a ring opens where one is founded, the dot
    fades where one ends; profiled states are gold, the 94 great empires larger with a halo and their names beside
    them (nine at most, four on phones, nearest the middle first, never over one another or under the caption).
  - **The caption on the globe** (figcaption.hg-cap, written by the builder's home-map block): the year (#hg-year; tens
    before 1500), "N states on record" (#hg-n: every recorded state alive, the ones without a firm place counted
    too), a pause button and a slider along the run (#hg-play, #hg-range in .hg-ctl, shown once the years have
    arrived), "See this year in the atlas" (#hg-atlas; the globe itself, a#hg-link, opens the same address) and a
    one-line hint. A mouse drags the globe both ways, a finger sideways (touch-action pan-y); a flick coasts; the tilt
    eases back after five seconds; a drag opens nothing.
  - **The data:** maps/home-years.js (HOME_YEARS {s: [lng100, lat100, first year, last year (9999 alive), kind 0|1|2]
    for each placed state, n: {index: name} for the great empires, x: [first, last] of the states without a firm
    place}; 104 KB, 41 KB compressed), written by build-pages.ps1 beside the home-map block and named there as
    HOME_YEARS_SRC with its hash. The worker imports it after it has drawn (twice more if it fails); without it the
    globe goes on turning at 1000 CE with the dots of HOME_GLOBE, and the slider never shows.
  - **Geometry:** the link (a#hg-link) is the lower part of the top and the canvas fills it; the still SVG globe is
    the disc, positioned by CSS, and the driver takes the sphere's radius and middle from ITS box (so it is hidden with
    visibility, never display: none) and sends them with the size: size(w, h, dpr, r, cx, cy, quiet). The tilt puts the
    lands of about 22 N in the middle of what shows (about -11 on a laptop); the still picture maps/globes/home.svg is
    drawn at 20 E, 10 S to match. A large box is drawn with fewer pixels to a point (at most 1.7 million).
  - **Still under reduced motion or Save-Data:** the still globe of 1000 CE, its count and the atlas link; no slider,
    no hint, and neither script nor years are asked for.
  - **Cost:** a frame is 13-17 ms on the page thread of a desktop (it runs in the worker; 30 frames a second, 15 on
    touch screens, 60 while it is dragged).
  - Tests: scripts/tests/home-globe.js (files that fail, the years that never come), front-door.js (the years run,
    slider, pause, drag, reduced motion).
- **More in <subject>** (shared-nav.js, nav.more-in, put in with the footer): a page that is a menu item's own
  address ends with the other pages of its menu column, each with its line, and the subject's page. Not on the tools,
  the home page or About's pages; main[data-no-more] opts out. Its heading is a p, so no contents list gains a line;
  the side contents list ends above it (it is wider than the column).
- **The gods' index** was seventy screens long: a tradition with more than 48 figures shows its first 36 until "Show
  all N" (make-mythology-indexes.js's inline script, .gd-list.is-cut); a rank button shows every list whole.
- **Styles:** the "Front door" block of shared.css (before Looks), written by the work folder's p49.js from
  front-door.css beside it (it replaces its own block; @PL@ stands for the plaque buttons' selector list). The look is
  scoped to main.home. Work folder %LOCALAPPDATA%\epoch-tools\wall (look5.js photographs the whole front door, shot7.js
  one screen as it runs with the wall on, frames7.js exercises the globe and times a frame; p40-p54 are the patches;
  look6\ holds the three looks' preview styles).
- **Tests:** scripts/tests/front-door.js (the order, the bento, what the page links, one box at a time by visitor and
  date, the Discord card's one place, Kids mode, a phone, CLS, the globe's run); menus.js rewritten (12 checks);
  discord-entry.js, home-globe.js and new-year.js follow.
- **Measured and left for a round of their own** (phone screens): the glossary 197, /god/ 60 after the fold,
  quotations 54, wars 53, /empire/ 52, speeches 34, songs 31, worlds 31, reading paths 26, years 23. A first-time
  visitor on 31 December to 2 January sees the welcome, not the New Year greeting (the look still marks the days).

## Speed, smoothness and SEO (21 Dec 2026; plan file as for Mythology)
The owner: "Decorations okay more or less. Now improve speed and smoothness and optimize for seo."
- **What was measured first** (live, a phone on 4G with the CPU slowed four times): first paint 1.2-1.8 s, 0.9-1.4 s of
  blocked main thread on a first visit, 0.3-0.7 s on a repeat one; 543 KB sent for an entry, 763 KB for an empire
  profile, 1,222 KB for the home page. Scrolling was already smooth (frames 7 ms at the 95th percentile), layout shift 0
  on a fast machine. So the work was at page start and between pages.
- **Between pages:** every click on a link had been held 180 ms by shared-nav.js to fade the page out, and the next
  page faded in when the script ran (on pages that load it deferred: after they had been drawn, a blink). Both are
  gone. The change of page is the browser's own cross-fade (`@view-transition { navigation: auto; }` in shared.css,
  0.12 s out and 0.18 s in, only without reduced motion): Chrome, Edge and Safari 18.2 and later; other browsers change
  page at once. Never bring a script-held click back. Back and Forward restore pages from the browser's own cache (checked).
  Prerendering is not on: pages record visits, stamps and Analytics at load, and each would need a
  `document.prerendering` guard first.
- **Profile pages load no shared-data.js** (generator.html; all 7,829 pages of every kind): it was 192 KB compressed
  and 708 KB to parse, and no profile page used anything in it (the header search and Surprise me read
  /search-profiles.js when first used). An empire profile sends 1,174 KB raw where it sent 1,916, a god's page 951 where
  it sent 1,694. This replaces what "Shared files" says of the profiles loading shared-data.js. The reading-progress
  line measures after the first paint (requestAnimationFrame).
- **Applied without a regeneration:** regenerating every profile through headless Edge takes about five hours (40
  pages in a minute and a half), so the changes were made by exact text replacement in the built pages
  (%LOCALAPPDATA%\epoch-tools\speed1\patch-profiles.js, which carries generator.html's own code for the gods'
  description), and checked against the generator: the 336 pages it had regenerated and six further slices of 40
  (states, other kinds, gods at three places) came out byte for byte the same ("written (changed): 0"). A change to
  generator.html that is a plain replacement can go this way; always check slices with regen-profiles.ps1 -From -To.
- **The home page's first screen without the quiz's data:** shared-data.js, home-data.js and quiz.js (370 KB
  compressed, 1.3 MB to parse) are no longer script tags of index. The loader at the foot of the page's script asks
  for them, in order and with three tries each, when the page has loaded and is idle, or as #quiz comes within
  1,500 px, or after 9 s; `homeQuiz()` then mounts the quiz. `.quiz-compact:empty` keeps 186 px. Before the load
  event the home page now takes 1,009 KB raw where it took 2,308. The addresses stay in index as text
  ('/home-data.js?v=N', '/quiz.js?v=N'), so the tools that bump them still find them. Without the three files only the
  quiz is missing (scripts/tests/home-recovers.js).
- **One layout less at start:** the looks' start-up work (the browser bar's colour, the snow, the fireworks) read the
  window's size and a computed style in the middle of initNav, which forced a whole layout there (579 and 127 ms on an
  entry at 4x): it now runs after the first paint (afterPaint in shared-nav.js).
- **The Listen button's row no longer pushes the page down.** The row was put in when the voices came, which on a slow
  phone is after the page has been drawn: everything under the title moved 44-58 px (a layout shift of 0.03 on every
  entry at 4x CPU; not seen on a fast machine, so the earlier "CLS 0" was true only there). Now shared-nav.js puts the
  row in at once with the button hidden, and shared.css keeps its height on the line it follows until the script has
  run (`…:not(:has(+ .listen-row))::after`, 44 px after .enc-meta or a lone .enc-title, 48 after .st-meta, .empire-meta
  and .sp-by, 58 after a day or year page's .ref-lede: measured, the same in Kids mode). Where no English voice ever
  comes the row stays, empty. Test start-up shifts with the CPU slowed (scripts/tests/speed.js does).
- **Compact stylesheets:** scripts/split-css.js compact() writes css/ without comments inside rules or needless
  whitespace (css/pages.css 338 to 297 KB raw, 53.5 to 50.9 KB compressed); selectors, values and order untouched,
  commas left as written (a custom property's value is kept verbatim by the browser). `--plain --out=<folder>` writes
  the rules as shared.css has them; scripts/tests/css-compact.js has the browser read all 42 files both ways and
  compares every rule (48,833).
- **Tried and left:** `content-visibility: auto` on the sections below the fold saved nothing measurable (the wall and
  the contents list read their boxes anyway). The font swap costs one more full layout on a cold visit and is inherent.
  Analytics is 181 KB and 310-430 ms of main thread at 4x on every page, after load and idle: left as it is, since
  moving it later changes what it counts; it is about a third of the blocked time that remains. Lab timings on this
  machine vary by a third from run to run: compare before and after in turn in one session
  (speed1\ab.js serves the committed copy of the page, shared-nav.js and css/ as "before"), never one run against a
  number from another day. speed1\prof.js (script, layout and style time, the costliest functions) and trace.js (every
  layout with the line that forced it) are the tools.
- **SEO:**
  - **A god's page says what it offers:** "Zeus in Greek mythology: family tree, stories, worship, depiction and
    legacy. Zeus is the supreme god of the Greek pantheon." (the sections the page has, then the opening sentence as
    far as it fits 160 characters). Until then each of 5,886 god pages shared its description word for word with its
    encyclopedia entry; the entry keeps the sentence.
  - **A god's share picture** (og:image, twitter:image, the JSON-LD image) is its own entry's picture where it has one:
    scripts/tools/make-deity-pics.js [--check] writes scripts/deity-pics.js (DEITY_PICS {name: [address, width,
    height]}; 2,209 of 6,189), read by generator.html. Run it after pictures are added to gods' entries, then
    regenerate (or patch) the god pages. The others keep default.jpg. The picture is not shown on the god's page itself.
  - **scripts/tools/seo-audit.js** takes its pages and folders from scripts/deploy.sh (PAGES, GENERATED, the profile
    folders), so a new section is audited from its first deploy: 61,218 pages; no orphan, nothing missing from the
    sitemaps. Left: 36 titles over 70 characters (names that long), 8 duplicate titles (a myth figure and a namesake
    entry: "Monad", "Ogdoad", "Erytheia" …), 13 one-sentence descriptions under 70 characters; no two pages
    share a description.
  - **Nothing pruned.** Whether a god's short entry should name the god page as canonical is decided from the next
    export (which of the pair Google shows), not before.
  - The two pilots (72 state pages told in more detail, the main-page box on entries) went out on 12 Dec; the export
    of 18 Dec ends on 16 Dec, so it cannot measure them. Next: a 28-day export a week after Google's core update ends.
- **The wall and what is shown late (wall.js):** with the home page loading sooner, the wall was often laid out before
  the turning globe's canvas was shown, and two carvings beside the still globe then stayed on the canvas for good
  (the wall watched only added nodes and changes of size; the canvas is in the page from the start, hidden). The wall's
  MutationObserver now also sees a `hidden` attribute change, and when the thing shown stands on a carving of the
  margins the wall goes at once and is laid out again (dirty(), not quiet()). Whatever a page shows late should come
  by taking `hidden` off or by adding a node: a class that turns display on is seen only if the page's size changes.
  The wall test loads the home page with the globe's script held back 3.5 s. Its click check had failed in one run of
  four after this round: the page grows a moment after loading (Next to read, Was this page useful?), the wall hides
  and is laid out again, and the test clicked in that moment (the click landed on the page, not the carving); it now
  goes to the carving where it stands once the wall is at rest and the carving is lit, and says what it saw. A failing
  check that passes on a rerun still needs its cause found: this one hid a real fault in the same run.
- **Tests:** scripts/tests/speed.js (profile pages ask for no shared-data.js and their search, scores panel, reading
  line and Surprise me work; the home page asks for the quiz's files only after it has loaded, the quiz mounts, nothing
  moves; a click is not held; the cross-fade rule; snow and the bar's colour; no shift at start on a slowed phone),
  css-compact.js, home-recovers.js (rewritten last check).
- **Still open, for a full build:** the entry pages' "On the map" globe picture (69 KB raw, far below the fold; an SVG
  `<image>` cannot be lazy: enc-page.js would set its address as the section nears); a stylesheet of their own for
  entry and state pages if Chrome's coverage shows under half of css/pages.css used there. Offered and not done:
  raising Cloudflare's four-hour edge life of pages (every deploy purges anyway), which would spare more first
  visitors the trip to Singapore.

## Refused runs, and the click fall of 16 December (30 Dec 2026)
- **Every workflow was refused from 22 to 30 Dec** (a job with no runner and no steps; the annotation: "recent account
  payments have failed or your spending limit needs to be increased"). The speed release a8d9a08afce, pushed on 22 Dec,
  was therefore never deployed, and /feeds/today.xml and /feeds/news.json were not written for eight days. The owner made
  the repository public again on 30 Dec. **A push is not a deploy:** after every push read the run once
  (`https://api.github.com/repos/FaiyadZaimIshrak/epoch-institute/actions/runs?per_page=5`, readable without sign-in
  while the repository is public; a job's reason is under `/check-runs/<job id>/annotations`) and say so if it failed.
- **The export of 30 Dec (three months to 28 Dec)** beside the four before it: clicks a day 303 (30 Oct to 23 Nov),
  551 (24 Nov to 15 Dec), 286 on 16 Dec, 493 (17 to 28 Dec); impressions a day from 350,000-990,000 to 34,000-42,000
  from 17 Dec. Of the 258 pages with real readers in the four weeks to 16 Dec (5+ clicks, click rate 1%+), 153 fell to
  about zero impressions overnight, in every section, with nothing about the pages telling the lost from the kept
  (length, the longer text, position before; one was last changed on 12 Dec). Pages first seen on 13 Dec or later (the
  Mythology release) bring about a third of the clicks since. Google's core update began on 16 Dec at 10:00 Pacific.
  Live robots.txt, sitemaps, status, canonical and robots tags were checked and are right. The export cannot say whether
  the lost pages rank lower or left the index: that is read in Search Console's Pages (indexing) report, URL Inspection
  and Crawl stats, which only the owner can open.
- **A god's entry and its god page both stay as they are.** Google shows the short entry (17 such entries, 323 clicks at
  positions 1.2 to 1.8: Apophis, Mnemosyne, Cernunnos, Kukulkan) and almost never the god page (4 pages, 51 clicks).
  No canonical from one to the other, nothing noindexed. This settles the question the speed round left open.
- **Tools of this round (their reports never go in the repository):**
  - scripts/tools/gsc-lost.js <before export> <after export> [--base=<export>] [--out=]: which pages with real readers
    stopped being shown, which held and which rose, by section, with what each has (longer text, sources, a god page of
    the same name), clicks by the age of the page and the days round the break. Two exports back to back are exact; a
    longer export that contains the before period needs --base and gives estimates. Run it on every new export.
  - scripts/tools/gsc-report.js: a table of the searches that ask a question or for one fact (a quarter of the listed
    query clicks on 30 Dec: "who were the giants in the odyssey", "tallest mountain in the world", "aztec language"),
    those answered at the top and those shown lower; it now refuses to write inside the repository.
  - scripts/tools/coming-up.js [--days=75] [--top=] [--places] [--tsv=] [--wave=]: the subjects the site ties to the
    coming days (day events, births and deaths, the month's festivals), best known first, with what each entry lacks.
    Its first run found the dated subjects already told in full (of the 400 best known, none lacked a longer text that
    could be written): what they lacked was a title that says what they are. So no wave followed it.
- **Entry titles (scripts/tools/entry-labels.js, the third rule and the years):**
  - 11,503 entry pages said only "Name — Encyclopedia"; 5,874 of them carry a label after the build of 30 Dec (every
    title compared with the committed page), 5,632 still have none. Of the titles that had a label, 25 changed and 3
    lost theirs, all of them a label left hanging on "said", "thought" or an adverb ("Wawel Dragon: Dragon of Polish
    legend said", "Elixir of life: Potion said").
  - **The years were not counted.** The builder adds an entry's years to its name (NameYears, $tDates) and drops a label
    that no longer fits 70 characters; the tool had measured against the bare name, so Nelson Mandela, Adam Smith,
    Elizabeth II and some 2,000 more dated entries had a label on file and none on the page. `fits` now measures the
    name with its years (keep `tDates` and `nameYears` in step with the builder). The wider rule is first run as before
    (`WITHY` off) and its label kept where it also fits with the years, so shown titles stay word for word.
  - **The third rule (`more`)**, only where the others give nothing: a setting at the head of the sentence goes after
    the phrase ("In Greek mythology the Laestrygonians were a tribe of man-eating giants": "Tribe of man-eating giants
    in Greek mythology"); an office without an article ("was Duke of Swabia from 1015", "was Roman emperor from 161");
    a possessive ("is Leonardo da Vinci's half-length oil portrait"); cuts before "of", "as" and a guarded "and";
    a list of three kept whole or dropped to its first member; a battle whose sentence gives the date before the
    place. `whole()` keeps a cut from hanging (a participle clause cut in the middle, a second phrase without its end,
    a stray adverb or adjective); VAGUE and EMPTY refuse labels that say nothing ("Name of the armed forces", "Large
    archive", "Most celebrated ruler"); a conflict's label must name something its name does not.
  - Read `--third=N --seed=N` (the third rule's labels beside their sentences) and `--none=N` after any change; about
    600 were read in this round. The entries still without a label have sentences told with a verb ("ruled", "flows",
    "took place"), adjective lists, or names too long for any label. Some labels are true and say little ("Dalit: Name
    of the people", "Arnavāz: One of the two daughters"): a later pass could carry such a phrase to its "of …".
  - Twenty labels that ended on an adverb ("Zagreus: Greek god sometimes") were mended after the build: the tool run
    again and the titles of those pages replaced by hand (speed1\patch-labels.js), as the builder would write them.
  - Two entries of one name and one label ("Monad", "Ogdoad": a myth figure and its namesake) are told apart in the
    title by what the later one's address adds ("Monad (philosophy)"), else its type (build-pages.ps1 $ETSEEN).
- **Sitemaps in parts:** sitemaps/encyclopedia.xml held 44,769 of the 50,000 addresses a sitemap may hold. The builder
  writes every group in parts of 20,000 (<group>.xml, <group>-2.xml, <group>-3.xml; the first keeps the old name, a part
  no longer needed is deleted) and names each in sitemap.xml; check-site.ps1 fails on a part over 45,000, on a file the
  index does not name and on a named file that is missing.
- **The entries' locator map is fetched when it is reached:** LocPair writes the globe picture as an
  `<img class="loc-img" loading="lazy">` under each view's SVG of dots (span.loc-near, span.loc-far), no longer as an SVG
  `<image>`, which the browser fetched with the page (35 KB compressed, far below the fold). No script is involved; the
  closer view is the same picture at 299.94% moved by the window's corner. The old `.loc-pair > .map-near` rules stay
  for pages kept in readers' browsers. State pages' single globe (MapGlobe) is unchanged: it stands near the top.
- **A god page's description is a sentence** (generator.html, the code after `dOff`): the opening sentence was cut at
  its first comma to fit 160 characters, which left 660 of 6,189 descriptions without a verb ("In Islamic eschatology
  al-Masih ad-Dajjal, the Dajjal.") and seven cut at an abbreviation ("(lit."). Now the sentence is not split after
  lit., cf., c., St. and the like; a cut at a comma is taken only once the verb has been reached (`dFit`); failing
  that an aside right after the bare name goes ("Abundantia, also called Copia, was …" reads "Abundantia was …");
  failing that the sentence is cut at a word with "…". Applied to the built pages by exact replacement
  (%LOCALAPPDATA%\epoch-tools\speed1\patch-god-desc.js) and checked against the generator on three slices
  (regen-profiles.ps1 -From -To: "written (changed): 0").
- **Live again:** the owner let the push through on 30 Dec; the Deploy run of 17:28 UTC went green (the first job GitHub
  started since 22 Dec), so the speed release is live.
- **The data essays after a register change (found by scripts/tests/findings.js, which had been red since 18 Dec):** wave
  ms3 added two states and one conquest, and neither the charts nor the essays' figures were brought up. make-charts.js
  redraws the charts of 16 and 18 and /findings, but the PROSE of essays 15, 16 and 18 quotes the same figures and
  no tool rewrites it. To find what moved: run essay-numbers-4.js, -5.js 16, -5.js 17 and -6.js on a copy of the
  tools beside the register as it was (`git show <commit>~1:data/polities.json`) and on today's, and diff the two
  outputs; then change each quoted figure in its own words (the session's speed1\essay-figs.js: 35 figures, each by
  one state or a tenth of a per cent; the table rows of City-states and Republics in 18). Do this in the same release
  as any change to data/polities.json, and run `node scripts/tests/run.js findings` before the push.
- **What the owner's Search Console checks of 30 Dec said (the indexing export is in Documents\search-export\
  "2026-12-30 Indexing"):**
  - **Not dropped from the index, not unreachable.** Indexed pages rose from 20,883 (14 Dec) to 26,795 (15 Dec) and
    27,852 (28 Dec); the two lost pages inspected (/state/kagal-senior, /encyclopedia/pound-lock) are on Google; crawl
    requests rose from about 2,000 a day to 5,000-18,000 a day after 12 Dec at 346 ms a response. So the fall of
    16 Dec is ranking, at the start of Google's core update: impressions fell 94% overnight while clicks a day fell
    about a tenth, so most of what was lost had never brought readers. No fault of ours to mend; pages return, if
    they do, when Google scores the site again.
  - **Half the site is not yet fetched:** "Discovered - currently not indexed" 33,254 (the sitemaps hold 61,182
    addresses, 27,852 are indexed), "Crawled - currently not indexed" 372, "Alternate page with proper canonical tag"
    5,421, "Page with redirect" 1,038. The alternates are one page under many addresses: the built pages link 23,282
    different /atlas?at=…&year=… addresses ("What was here in <year>?"), and every page's footer a /contact?topic=
    correction&page=<path> of its own. robots.txt now disallows /atlas?, /contact?, /race? and /inventions? (each
    page names its plain address as canonical), so Google's visits go to pages. Never link a tool with a new
    parameter from tens of thousands of pages without adding it there. A release that changes every entry page
    (as today's did: 20,946 lastmods) also sends Google back to pages it has, ahead of the ones it has not: batch
    such changes.
- **Scheduled workflows start late:** GitHub ran the 00:05 feed at 05:59 UTC and the 05:20 news at 12:51 UTC on 30 Dec.
  Without the `gh` tool or a token, a workflow is started by a push that touches its `paths` (scripts/make-feed.ps1,
  scripts/news/**).

## Language Research Prize 2027 (/language-research-prize; 31 Dec 2026; plan file as for Mythology)
**The address:** the page went live as /prize; the same day the owner wrote "it says /prize … Looks weird" and chose
/language-research-prize. The page file and css/ file bear that name; /prize and /prize-rules answer 301 (root
.htaccess). Unchanged names: the nav key `prize`, prize.js, scripts/prize/, images/prize/, images/og/page-prize.jpg,
the `?prizeday=` preview, the tests prize.js and prize-mail.js, the form kinds prize-register and prize-paper, the
private prize/ folder. The work folder's rename.js did it.
The owner runs a free international research competition for International Mother Language Day and asked for its public
notice and two submission forms. The brief: the approved text word for word, the poster, forms that open and close on
their own, a home notice until 21 February, the usual links, and "Do not push or deploy until I have seen the result
locally and said yes." **The paper deadline shown anywhere is 10 February 2027; never write of an extension.**
- **The owner's decisions** (asked before any work): an 18-year-old chooses (Young Scholars if still at secondary
  school, else Open; the text unchanged); EVERYONE uploads a student ID or other document showing the date of birth at
  registration; one entry per email address; an automatic email to the entrant only, nothing to the guardian; the paper
  form opens 21 January and needs a registration; ID copies deleted by 28 February 2027, everything unpublished by
  31 May 2027; 300 to 1,500 entries expected; the home notice for returning readers (first-time visitors keep the
  welcome; never Kids mode); Newsletter gave its place in the About menu; the rules are a web page, /language-research-prize-rules, whose
  text the owner pastes (not received on 31 Dec: the page does not exist and nothing links it).
- **The text:** scripts/prize/prize-2027.html, the owner's words only marked up ("== id | Heading" starts a section).
  Never reword it; a change comes from the owner. The "Website:" line and the hashtags of the social post are left out.
  "Write to us" opens with the owner's later line (31 Dec: "Participants can mail info@the-epoch-institute.org for
  questions and further info"): "Questions and further information: info@…"; a closed form's refusal names info@ too.
  Entries, changes and withdrawals stay with research@.
  On seeing the preview the owner added one line, "prizes to be announced on 5 January": it stands under the Prizes
  list as "Prizes to be announced on 5 January 2027." (the year is the page's own style). The cash amounts come then.
  Every line the editor wrote around it (labels, hints, the declaration, the guardian's consent, stage lines, messages,
  the alt text, the description) is the `W` table of scripts/tools/make-prize.js;
  `make-prize.js --wording=<file>` writes them all as one list for the owner (with the handler's messages, the
  confirmation email, the home notice and /privacy's paragraphs; it stops if a listed handler message is no longer
  in send.php). The list went to Documents\epoch-preview\prize\wording-to-approve.md, outside the repository.
- **scripts/tools/make-prize.js** [--check] [--wording=] (run by build-pages.ps1 before Today's Page) writes /language-research-prize from
  /privacy's head and foot (nav key prize; prize.js?v= its hash) and /language-research-prize-rules once scripts/prize/rules-2027.html
  exists. When the rules arrive: add language-research-prize-rules to deploy.sh PAGES, split-css HAND, the sitemap list and a search row
  (the .htaccess FilesMatch already names it), and link it from /language-research-prize.
  - Sections in the brief's order: the opening (section id `what`: an id "about" took the About page's hero rules),
    21 February 1952, Submissions, Prizes, Two categories, the eight tracks, Schedule, then #register and #paper, then
    Judging, For universities and sponsors, Write to us. main has data-no-more.
  - The poster: images/prize/lrp-2027.jpg (1920 x 1005, with a 960 px copy) and images/og/page-prize.jpg (og:image
    and twitter:image); JSON-LD BreadcrumbList and Event.
  - **The stage:** an inline script before the first paint puts pz-js and pz-s-<stage> on main (pre, register, paper,
    judging, interviews, finalists, results, over; UTC days; `?prizeday=yyyy-mm-dd` previews one) and the "Language
    Research Prize 2027" block of shared.css (pz-*, before Looks; the work folder's prize.css through css-insert.js)
    shows that stage's line, marks the date list and shows only the form that is open; a closed form's place says when
    it opens or that it closed. Without scripts both forms stand and the handler decides.
- **prize.js:** every word comes from the page's #pz-words JSON; the live word count (300), the guardian's fields for
  Young Scholars (not sent for Open), checks before sending, an ID photo reduced to 1,600 px JPEG in the browser,
  the thank-you with the reference, a failure with the handler's reason and research@. The preview day is passed on
  (`_prizeday`) only from localhost.
- **send.php:** kinds `prize-register` and `prize-paper`, both to research@ (ROUTES, FIELDS; PRIZE holds each form's
  first and last day and what is said outside them).
  - Registration: the listed fields, the abstract counted again (300 words), a Young Scholar's guardian name, own
    email and consent, the declaration, and the proof of age (JPG, PNG or PDF by first bytes, 5 MB), attached to the
    mail as <reference>-proof-of-age.<ext> and NEVER written to the 30-day inbox copies. A registration that cannot be
    mailed is refused (500), so none exists without its ID.
  - The private list prize/registrations.tsv (reference LRP27-XXXXXX, email, category, track, time) refuses a second
    registration (409) and a paper from an unregistered address (404); prize/papers.tsv records arrivals. prune()
    deletes both after 31 May 2027 (PRIZE_KEEP_UNTIL).
  - Paper: .docx or .pdf by first bytes, 10 MB, renamed to <reference>.<ext> (judging is blind); a second one
    replaces the first and the mail says so; a category or track that differs from the registration is flagged.
  - The subject is the reference and category, never the name. prize_confirm() sends the entrant a fixed note, at most
    two a day to one address. `upload(field, types, max, kinds, fallback)` serves the article, the paper and the ID.
  - **Limits, counted apart from the other forms** (rate_ok with a tag): 2,000 prize messages a day in all, one sender
    20 in 10 minutes and 60 a day (PRIZE_LIMITS, PRIZE_DAY_TOTAL); the other forms keep 300, 5 and 30. Proposed to the
    owner with the preview; change them only on their word.
  - Under EPOCH_MAIL_TEST only, the day may be named by the field `_prizeday` or EPOCH_PRIZE_DAY.
- **The days stand in three places that must agree:** send.php PRIZE, make-prize.js DAYS, and the home page's inline
  script. scripts/tests/prize-mail.js checks it.
- **Home page:** #home-event (a div.home-ask.home-event right under the top, before "Continue where you left off")
  holds #home-prize: the event's poster (a.hp-poster to /language-research-prize; the 960 px copy, lazy, its size given), the notice with
  a second line by the day (#hp-when), "Read the notice" and "The event on Facebook" (a.hp-fb,
  https://fb.me/e/iFJtcgHMh, a new tab). Its own inline script stands right after the box, so it is shown before the
  first paint and nothing moves (a box near the top must never be shown by a script further down the page). It shows
  to EVERY visitor but Kids mode until the end of 28 February 2027 (UTC; the owner, 31 Dec: "The event block will hide
  itself after 28 Feb"; from 22 February its line reads "Results were announced on 21 February."). The slot lower down (#home-ask: welcome, New
  Year, season, one at a time) is exactly as it was before the prize. How it got there: first a fourth box of the
  slot for returning readers only (the owner's choice); on seeing the preview they wrote "keep an event poster and
  link on the homepage" (a first-time browser had seen no notice at all), and after the deploy "bring the event a bit
  more above.. so that people notice". After 28 February take #home-event and its script out of index.
- **Menu and links:** About: "Language Research Prize" where Newsletter stood (NEW_UNTIL to 22 Feb 2027); the sign-up
  form stays in every page's footer and on the home page. A menu or FOOT_MORE address starting "/#" is never drawn in
  the footer's columns (footCol filters it), and naming '#newsletter-section' in shared-nav.js had kept that id's rules
  in every css file: gone with the menu item. Registered: .htaccess FilesMatch (prize, prize-rules), deploy.sh PAGES,
  split-css HAND, robots-meta, lib.js KINDS, the sitemap list, $HANDP, $IMGOF, llms.txt, one line of whats-new.tsv.
- **/privacy:** "What you send us" (now id forms) names the prize forms, the proof of age and both dates; "Children"
  no longer says every form is for adults. docs/MAIL.md has the owner's section: what arrives, removing names before
  judges read, the two deletions by hand (the mailbox is not cleared by the server), room in the mailbox, the host's
  hourly mail limit.
- **Tests:** scripts/tests/prize.js (the text word for word against the source, every stage, both forms, refusals,
  the menu, a phone, no shift; with EPOCH_PHP the forms go to the real handler), prize-mail.js (the handler under PHP
  7.4 and 8.3: 32 checks; needs EPOCH_PHP like mail), front-door.js (the notice's place, its line by the day, visitor, Kids
  mode and a phone). findings.js had expected "findings" to be the LAST name of the
  .htaccess and deploy.sh lists and failed when prize joined them: a test of a register never assumes its place.
- **Not done, and the owner's:** the rules page (their text); approval of the drafted wording and of the limits; the
  DOIs the text promises (none arranged); cash amounts (the text gives none); deleting the ID copies from research@ by
  28 February and the rest by 31 May; checking the mailbox's room and the host's hourly mail limit before 5 January.
  Copies of identity documents, some of 15 to 17 year olds, sit in a mailbox on shared hosting until then: the owner's
  choice, told plainly.
- Work folder E:\EpochInstitute\epoch-tools\prize1 (the patch scripts, each re-runnable: registers.js, nav.js, home.js,
  privacy.js, maildoc.js, wording.js, css-insert.js with prize.css; shot.js for the preview pictures).

## Connections map and the states register
- `data/polities.json` — register of every state (incl. the modern Levant: Israel, the State of Palestine, Jordan, Lebanon, Syria — added by hand Oct 2026, successor links to the mandates): nodes {id, n name, t type, b broad region, s/e years, a aka, m mode, c capital, mo modern countries, p profile url} and links {s, t, r relation, f/u years}. Successions stored one way (successor-of). Built from regional research files by the scratchpad states/merge.ps1 (dedupe, relation resolution, validation report).
- `connections` page + `connections-map.js` (no D3; radial layout, timeline, year slider, outliers). Empire pages include a lazy-loaded mini map (section #connections).
- Lines have one meaning each, with a key under every map listing only the kinds drawn (KIND in connections-map.js,
  .cm-* in shared.css): Rule (part of, province, colony, conquered by) thick glowing gold with a slow glimmer;
  Looser ties (vassal, tributary, protectorate, personal union) slimmer gold; Lineage (successor, merged into, split
  from) silver; Not in force in the chosen year: thinner faded silver; Second step: slim threads without glow;
  Groups: a soft band. No dashes or flowing: lines draw out from the centre once (pathLength 1); a redraw of the same
  map (year slider) shows them at once (.cm-still). Colours --cm-silver, --cm-thread, --cm-glint in both themes.
- Big hubs (Holy Roman Empire: 378 links): the inner ring shows the ~24 most important neighbours (successions, profiled states, well-connected states), the rest as type bubbles ("86 counties") that expand on click (`opts.expand`, back button); timeline capped at 40 rows + "Show more". Phones (<600px) get a tall layout with fewer nodes.
- `state/` page (Research → States): index of all 5,468 states (filters: name, region, type, present-day country,
  "existing in" year) and one page per state at `/state/<id>` (built by build-pages.ps1; states with a profile
  redirect to it): teaser, Origins / Rule and society / Decline and legacy, key facts, picture or emblem, lineage strip
  (successor-of, merged-into, split-from), lazy mini map, dated connections. Text and pictures come from `data/states/<first char>.json`
  ({t, o, r, e, ru, re, la, c confidence, img, cr {a, l, s}}); pictures in `images/states/<id>.jpg` (Wikipedia lead
  image, free Commons licence only, 320px JPEG; credit shown). Built by scratchpad states/desc scripts
  (DESC-GUIDE.md for the writers, check.ps1, build-state-data.ps1, pick-state-images.ps1, shrink-images.ps1). 123 more
  pictures were chosen by eye on 28 Oct 2026 from the 369 states with any candidate left (Wikidata flag, arms or image,
  Wikipedia lead images): a flag, arms or a period object or picture, never a modern map or a flag invented for a
  pre-modern state (scratchpad r6: state-picks.tsv, apply-states.js; img-credits.json has them, so build-state-data
  keeps them). The rest of the 1,722 states without a picture have no free picture of their own.
- Site search also covers states: `SEARCH_STATES` at the end of search-index.js (states/desc/make-search-states.ps1);
  the builder packs it and stamps its ?v= (see "Homepage and site search").
- merge.ps1 dedupes only when lifespans overlap and modern countries agree; ambiguous names ("Kingdom of Hungary") resolve to the state alive at the relation's date; relations to Rome before 27 BCE go to the Roman Republic. Bump `polities.json?v=` in connections-map.js (and connections-map.js?v= on all pages) after each merge.

## State profiles (413: 332 in Oct 2026, 81 more on 3 Nov 2026)
- The 300 most important states of the register (and 32 more for the thin regions, below) have full profiles in the empire format (URL /empire/<slug>, power
  curve, radar stats, glance, facts, section pictures). In EMPIRES they carry `"id": "<register id>"`; the 94 empires
  have none (explorer "Empires only" toggle uses this). States still existing run to 2025 and show "Into the Present".
- Chosen by a measured score (scratchpad states/desc/rank-states.ps1: Wikidata language editions, article length,
  mentions in other state histories, register links, lifespan; regional floor). User rules: keep modern countries,
  only major colonies.
- Source: scratchpad states/desc/prof/out/*.jsonl (written by agents with PROFILE-GUIDE.md, fact-checked with
  FACTCHECK-GUIDE.md; logs in check/). Build: merge-profiles.ps1 (starts from orig/ copies of shared-data.js,
  empire-profiles.js, point-descs.js, empire-glance.js, empire-facts.js, epoch-stats.js; adds Oceania, ERAS to 2025,
  accent-free toSlug), then states/merge.ps1 (profile links + regions), make-dataset.ps1, make-logos.ps1,
  t-encprof.html + enc-prof-apply.ps1 (gold links), section-images.ps1, design2/make-og.ps1, prof/regen.ps1,
  verify-pages.ps1.
- Second round (28 Oct 2026), 32 profiles for Oceania, the Americas and Africa (Hawaii, Tonga, Tuʻi Tonga, Tahiti,
  Saudeleur, Rapa Nui, Moche, Chavín, Chimor, Wari, Tiwanaku, Neo-Inca, Toltec, Purépecha, Tlaxcala, Mayapan, Tikal,
  Muisca, Cahokia, Powhatan, Cherokee Nation, Comancheria, Colombia, Paraguay, Kilwa, Zimbabwe, Mapungubwe, Ndongo,
  Kano, Nri, Burundi, Bamana): scratchpad states/desc/prof picks2.txt, out2/*.jsonl (agents with PROFILE-GUIDE.md),
  my check log factcheck-r8.md and its corrections fixes-r8.tsv (id, field, old, new; each must match once). Merged by
  add-profiles.ps1, which is INCREMENTAL (appends to the files as they are; keeps orig2\ and refuses a re-run if a file
  changed since it wrote it), never merge-profiles.ps1 (it starts from round-one originals and would drop later work).
  Then r8-register.js (data/polities.json edited in place: the file mixes PowerShell's & escapes with plain ones),
  r8-scan.ps1 + enc-prof-apply.ps1 (gold links), the link audit (kinds\audit-links.ps1 -Url ...audit-names.html?names=)
  with wrong matches in r8-link-exclusions.tsv (r8-links-fix.ps1 writes ENC_LINKS.ex and clears the mentions for a
  rescan), r8-section-images.ps1 (pictures rejected by eye go to prof\reject.txt for every section of the profile),
  r8-emblems.ps1 (12 flags or monuments from the state pictures, 20 gold monograms), home-pictures.tsv, regen,
  r8-verify.js (texts equal the corrected ones, links, pictures, emblems). Pacific states the register had under the
  Americas (Tahiti, Rapa Nui, Samoa, Uvea, Wallis and Futuna, American Samoa, French Polynesia, New Caledonia, Guam,
  Pitcairn) are Oceania; Chavín is -950..-400 and Mapungubwe 1220..1290 (checked chronologies).
- Regions: Oceania (Australia, New Zealand, Pacific). Pre-Islamic states (ended before 640) of Anatolia-Levant,
  Mesopotamia-Iran, Arabia and the Caucasus are "Ancient Near East" (rule in merge.ps1 and merge-profiles.ps1).
- empire-profiles.js (3.5 MB) is loaded only by generator.html; point-descs.js loads async on the explorer.
- Third round (3 Nov 2026, release A1 of the expansion plan), 81 profiles chosen by scripts/kinds/rank-states.js (the
  Oct 2026 score; list in scripts/kinds/list-a1.tsv): Ur, Lagash, Old Kingdom Egypt, Sidon, Phrygia, Colchis, Artaxiad
  Armenia, Macedon, the Etruscan League, the Qin, Sui and Northern Wei, Western Xia, the Huns, Hephthalites, Uyghurs,
  Qara Khitai and Qara Qoyunlu, the Visigoths, Vandals, Great Moravia, Wallachia, the Cossack Hetmanate, the Two
  Sicilies, Cilician Armenia, the Zengids, Aghlabids, Idrisids, Marinids, Funan, Chenla, Champa, the Pyu, Medang,
  Malacca, Travancore, the Indo-Greeks, the Durranis, Ife, Ibadan, Dagbon, Loango, Malindi, Ifat, Alodia, the Gold
  Coast, Rhodesia, the Derg, Manchukuo, Mandatory Palestine, New Netherland, Saint-Domingue, Colonial Brazil, the Río
  de la Plata, Texas, the Confederacy, Cuba 1902-1959, El Perú-Waka' and 22 modern republics and kingdoms (Hungary to
  East Timor). Tools, all in scripts/kinds/: POLITY-GUIDE.md (the agents' brief: one saved Wikipedia article each, the
  power curve, stats in the epoch-stats vocabulary, 5-8 key events with plain years), src/<slug>.json (the checked
  sources; the scratchpad a1/factcheck.md logged every fix), merge-polity.js [--check] (appends to shared-data.js,
  empire-profiles.js, empire-glance.js, empire-facts.js, epoch-stats.js, point-descs.js and the register's `p` link;
  refuses a name already there; every file must still evaluate), link-scan.js --write 5 at a time, then the link audit
  (scratchpad a1/link-audit.js on the joined reports: every link whose text is not the entry's own name, read by eye):
  105 wrong matches went into link-exclusions.tsv (names inside longer names and namesakes: "Soba" the Nubian capital
  linked the Japanese noodle, "King David Hotel" King David, "Song Contest" the Song dynasty, "Magyar" the prime
  minister, "viceroy" the Viceroy of India, "GDP"-style generic terms were kept) and the profiles rescanned.
  Section pictures by eye on contact sheets (section-pictures.js sheet, one PNG per profile), pick.txt "A1" block;
  home pictures in home-pictures.tsv (the Derg, Manchukuo, Rhodesia and the Confederacy hidden from the featured
  rotation; Ibadan and Dagbon have none that fits) through home-pics.js, whose entry() reader was fixed the same day
  (a lazy ".*?" before an optional group never captured the picture). Emblems: 39 flags or arms from the state
  pictures, 42 monograms (make-emblems.js --initial). Ea-nasir's entry got the Met's standing worshipper statue.
