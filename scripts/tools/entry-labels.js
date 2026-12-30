// What an entry is, for its page title, where the builder's own rule (EntryLabel) and Wikidata's description (WdLabel)
// give nothing: "Deeg: Town in eastern Rajasthan, India", "Wendish Crusade: Campaign of Saxon, Danish and Polish
// princes". Written 12 Nov 2026 after the Search Console export showed 236 of the 576 entries Google lists had a
// title that said only "Name — Encyclopedia". Every label is words of the entry's own first sentence, in their order,
// cut only where the phrase is still whole; nothing is added but a conflict's kind ("Battle in south-western Ethiopia"
// for "was fought in south-western Ethiopia").
//   node scripts/tools/entry-labels.js [--report] [--sample=N] [--third=N] [--seed=N] [--none=N]   writes scripts/entry-labels.tsv (slug TAB label)
// (--sample prints N of the labels the wider rule gives, --third N of the third rule's, --none N entries still without one, each with its sentence)
// build-pages.ps1 runs it before the entry pages and uses a label only where it has none of its own.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..');
const E = new Function(fs.readFileSync(path.join(R, 'encyclopedia-data.js'), 'utf8') + ';return ENCYCLOPEDIA')();
const WD = {}; for (const l of fs.readFileSync(path.join(R, 'scripts', 'entry-wddesc.tsv'), 'utf8').split(/\r?\n/)) { const c = l.split('\t'); if (c[1]) WD[c[0]] = c[1]; }
const argv = process.argv.slice(2), MAX = 70;
// the title is the name with its years where the builder adds them (NameYears and $tDates in build-pages.ps1: keep in
// step), so a label must fit beside those too. Until 30 Dec 2026 the years were not counted here: a label that fitted
// the bare name was taken as given, the builder then found it too long, and Nelson Mandela, Adam Smith, Elizabeth II
// and some 2,000 more dated entries kept "Name — Encyclopedia".
const tDates = e => e.dates && e.dates.length <= 16 && /^[\dc.r\s–\-BCEAD]+$/.test(e.dates) && e.name.length + e.dates.length <= 48 ? e.dates : '';
const nameYears = e => { const y = tDates(e); if (!y) return e.name; const y1 = (y.match(/\d+/) || [''])[0]; return y1 && new RegExp('(?<!\\d)' + y1 + '(?!\\d)').test(e.name) ? e.name : e.name + ' (' + y + ')'; };
// WITHY off: the wider rule as it ran until 30 Dec 2026 (the bare name), so that a label it gave and the builder shows
// stays word for word; on: the years are counted
let WITHY = true;
const fits = (e, l) => !!l && ((WITHY ? nameYears(e) : e.name) + ': ' + l).length <= MAX;

// the builder's rule, ported (keep in step with EntryLabel in build-pages.ps1): an entry it labels is left to it
const ELB = [',', ';', ' who ', ' which ', ' that ', ' where ', ' whose ', ' but ', ' from about ', ' between ', ' during ', ' under ', ' (', ' c. ', ' known as ', ' called ', ' founded ', ' built ', ' made ', ' used ', ' led by ', ' ruled '];
const NOUNY = /(?:er|or|ist|ian|ess|man|men|ite|ism|ty|ion|ate|ry|ure|ce|ship|dom|hood|ment|ness|al|ary|ery|ic)$/;
const firstSentence = d => d.split(/(?<=[a-z0-9)]\.)\s+(?=[A-Z])/)[0].replace(/\.$/, '');
function builderLabel(d) {
  const m = firstSentence(d).match(/^[^,]{0,90}?\b(?:was|is|were|are) (?:an? |the )(.+)$/); if (!m) return null;
  const rest = m[1]; let cut = rest.length; for (const b of ELB) { const i = rest.indexOf(b); if (i >= 0 && i < cut) cut = i; }
  let l = rest.slice(0, cut).trim(); const after = rest.slice(cut);
  if (/^,\s*[A-Z]/.test(after)) return null;
  const last = l.split(' ').pop();
  if (/^,\s*[a-z-]+\s/.test(after) && !/^, (?:a|an|the|one|which|who|where|whose|founded|built|and)\b/.test(after) && /^[a-z-]+$/.test(last) && !NOUNY.test(last)) return null;
  l = l.replace(/\s+(?:of|in|on|at|for|from|to|by|with|and|or)$/, '').replace(/\.$/, '').trim();
  const w = l.split(' ').length; if (w < 2 || w > 6) return null;
  return l[0].toUpperCase() + l.slice(1);
}

// the wider rule
const PREP = /\s(?:in|at|on|near|along|around|about|during|after|before|against|from|between|with|by|for|to|through|across|over|under|within|until|since|into|off|beside|above|below|north|south|east|west|c\.)\s/g;
const TITLES = 'ruler|king|queen|emperor|empress|sultan|caliph|pharaoh|governor|duke|duchess|count|countess|prince|princess|bishop|archbishop|pope|chief|regent|khan|shah|emir|president|prime minister|head|lord|founder|leader|commander|one of|part of|son|daughter|wife|brother|sister|capital|home';
const BADEND = /\s(?:of|in|on|at|for|from|to|by|with|and|or|the|a|an|its|his|her|their|which|that|who|as|was|is|were|are|had|has|most|more|first|last|early|late|about|some|each|both)$/;
const KIND = { battle: 'Battle', siege: 'Siege', war: 'War', campaign: 'Campaign', treaty: 'Treaty', peace: 'Peace', revolt: 'Revolt', revolution: 'Revolution', crisis: 'Crisis' };
const cap = s => s[0].toUpperCase() + s.slice(1);
// a cut may leave a participle or the start of a date range hanging: "a people of the middle Volga region mentioned
// [by …]", "king of Sparta from around 515 [to 491 BCE]"
const HANG = /\s(?:[a-z]+(?:ed|wn)|held|sent(?: west| east| north| south)?|set up|built|fought|made|found|kept|led|sung|born|given|taken|written|drawn|spoken|brewed|based)$/;
const DATEHANG = /\s(?:from|until|since|after|before)(?: around| about| c\.)? \d{1,4}(?: BCE| CE)?$/;
const tidy = l => { let p; do { p = l; l = l.replace(DATEHANG, '').replace(HANG, '').replace(/\s+(?:of|in|on|at|for|from|to|by|with|and|or|the)$/, '').trim(); } while (l !== p); return l; };
const words = s => s.split(' ').length;
const balanced = s => (s.match(/\(/g) || []).length === (s.match(/\)/g) || []).length && (s.match(/[“"]/g) || []).length % 2 === 0 || !/[“”"()]/.test(s);
// a phrase too long is cut before a preposition, at the longest cut of 2-7 words that does not end on a small word
function shorten(l, e) {
  if (words(l) <= 7 && fits(e, l)) return l;
  let best = null, m; PREP.lastIndex = 0;
  while ((m = PREP.exec(l))) { const c = l.slice(0, m.index).trim().replace(/,$/, ''); PREP.lastIndex = m.index + 1; if (words(c) >= 2 && words(c) <= 7 && fits(e, c) && !BADEND.test(' ' + c) && balanced(c)) best = c; }
  return best;
}
function wide(e) {
  const first = firstSentence(e.desc);
  // the subject may carry one aside: "Abbas I of Persia, known as Shah Abbas the Great, was the most celebrated ruler"
  let m = first.match(/^[^,]{0,90}?(?:, [^,]{0,90},)? (?:was|is|were|are) (?:an? |the )(.+)$/), art = true;
  if (!m) { m = first.match(new RegExp('^[^,]{0,90}?(?:, [^,]{0,90},)? (?:was|is) ((?:' + TITLES + ')\\b.+)$')) || first.match(/^[^,]{0,90}?(?:, [^,]{0,90},)? (?:were|are) ((?!(?:[a-z]+ed|[a-z]+en|fought|held|built|made|known|found|said|thought|among|not|now|also|still|often|usually)\b)[a-z].+)$/); art = false; }
  if (m) {
    const rest = m[1]; let cut = rest.length; for (const b of ELB) { const i = rest.indexOf(b); if (i >= 0 && i < cut) cut = i; }
    let l = rest.slice(0, cut).trim(), after = rest.slice(cut);
    // one word and a clause: "a dynasty that ruled north-eastern China from 550 to 577"
    if (words(l) === 1 && /^ (?:that|which) /.test(after)) { const c = after.slice(1).split(/,|;| \(/)[0]; let s = shorten(l + ' ' + c, e); if (s) s = tidy(s); return s && words(s) >= 4 && !BADEND.test(' ' + s) ? cap(s) : null; }
    // a place goes on with one more name: "a town in eastern Rajasthan, India, north of Bharatpur"
    if (/^,\s*[A-Z]/.test(after)) {
      const p = after.match(/^, ((?:[A-Z][\w'’-]+)(?: [A-Z][\w'’-]+){0,2})(?=$|, (?![A-Z])| (?:north|south|east|west|near|on|in|at|about|some)\b)/);
      if (p && / (?:in|of|on|near) [^,]*$/.test(l) && !/ and | or /.test(after.slice(0, p[0].length + 6))) { l += ', ' + p[1]; after = after.slice(p[0].length); }
      else {
        // a list of three: "a campaign of Saxon, Danish and Polish princes against the pagan Slavs"
        const q = after.match(/^((?:, [A-Z][\w'’-]+(?: [A-Z][\w'’-]+)?){1,2},? and [A-Z][\w'’-]+(?: [A-Z][\w'’-]+)?(?: [a-z]+)?)/);
        if (!q) return null; l += q[1]; after = after.slice(q[1].length);
      }
    } else if (/^,\s*[a-z-]+\s/.test(after) && !/^, (?:a|an|the|one|which|who|where|whose|founded|built|and)\b/.test(after)) {
      const last = l.split(' ').pop();
      // "a catastrophic earthquake, followed by …": what follows the comma is a participle or an adverb, not a second adjective
      if (/^[a-z-]+$/.test(last) && !NOUNY.test(last) && !/^, (?:[a-z]+(?:ed|ing|ly|wn|en)|spoken|held|fought|born|sent|set|kept|led|run|sung|told|seen|then|now|later|first|also|still|often|usually|some|about|north|south|east|west|near|in|on|at|from|with|between|during|after|before|whose|when|as|by|for|to)\b/.test(after)) return null;
    }
    l = l.replace(/\s+(?:of|in|on|at|for|from|to|by|with|and|or)$/, '').replace(/\.$/, '').trim();
    if (!art && words(l) < 2) return null;
    let s = shorten(l, e); if (s) s = tidy(s); if (!s || words(s) < 2 || BADEND.test(' ' + s) || !balanced(s)) return null;
    return cap(s);
  }
  // a conflict told with a verb: "was fought in south-western Ethiopia in June and July 1941", "was signed … between A and B"
  const kind = (e.tags || []).map(t => KIND[t]).find(Boolean) || (/^Battle\b/.test(e.name) ? 'Battle' : /^Siege\b/.test(e.name) ? 'Siege' : /^Treaty\b/.test(e.name) ? 'Treaty' : / War$/.test(e.name) ? 'War' : null);
  const v = kind && first.match(/ (?:was|were) (?:fought|signed|concluded|waged|agreed|made)\b(.*)$/);
  if (v) {
    const bt = v[1].match(/ between ((?:the )?[A-Z][^,;]*? and (?:the )?[A-Z][^,;]*?)(?=$|,|;| in | on | at | from | to | during | after | near | over | that | which | who | ending| establishing| \()/);
    if (bt) { const l = kind + ' between ' + bt[1].trim(); if (fits(e, l) && words(l) <= 9 && !BADEND.test(' ' + l)) return l; }
    const pl = v[1].match(/^ (?:in|at|on|near|off) ((?:the )?(?:[a-z-]+ )?[A-Z][^,;]*?)(?=$|,|;| in | on | at | from | to | between | during | after | by | as | when | that | which | \()/);
    if (pl && !/\d/.test(pl[1])) { const prep = v[1].match(/^ (in|at|on|near|off) /)[1], l = kind + ' ' + prep + ' ' + pl[1].trim(); if (fits(e, l) && words(l) <= 7 && !BADEND.test(' ' + l)) return l; }
  }
  return null;
}

// the third rule (30 Dec 2026, after the export showed a third of the clicks going to the mythology entries, 3,452 of
// which said only "Name — Encyclopedia"). It runs only where the rules above give nothing, so no title they made
// changes. What it adds:
//   - a setting at the head of the sentence is put after the phrase: "In Greek mythology the Laestrygonians were a
//     tribe of man-eating giants" gives "Tribe of man-eating giants in Greek mythology";
//   - an office without an article ("was Duke of Swabia from 1015", "was kabaka of Buganda"), a possessive ("is
//     Leonardo da Vinci's half-length oil portrait"), one word and "between" ("the channel between A and B");
//   - a long phrase may also be cut before "of" or "as", and before "and" where a new phrase starts there (never
//     inside a list of names, never after "except" or "between": a list cut short would say something else);
//   - a comma after a phrase of three words with a preposition is no adjective list ("the Turkic god of death and the
//     underworld, brother of Ülgen"), and a list of three common nouns is kept ("god of forest, plains and fields");
//   - a battle or treaty whose sentence gives the date before the place ("was fought in 1077 on the Cầu river").
// Still only words of the entry's own first sentence, in their order (the setting moved to the end).
const CUT2 = /\s(?:of|as|in|at|on|near|along|around|about|during|after|before|against|from|between|with|by|for|to|through|across|over|under|within|until|since|into|off|beside|above|below|except|north|south|east|west|c\.)\s/g;
const END2 = [',', ';', ' who ', ' which ', ' that ', ' where ', ' whose ', ' but ', ' when ', ' while ', ' (', ' c. ', ' known as ', ' said to ', ' called ', ' also ', ' from about ', ' during ', ' according to ', ' as one of ', ' from whom ', ' to whom ', ' whom ', ' in which ', ' by which ', ' for which ', ' through which ', ' best known ', ' known for '];
const PART = /^, (?:[a-z]+(?:ed|ing|ly|wn|en)|said|known|shown|made|given|taken|found|built|drawn|spoken|held|fought|born|sent|set|kept|led|run|sung|told|seen|then|now|later|first|also|still|often|usually|some|about|north|south|east|west|near|in|on|at|from|with|between|during|after|before|whose|when|as|by|for|to|a|an|the|one|which|who|where|founded|and|son|daughter|brother|sister|wife|husband|father|mother|king|queen|god|goddess|ruler|leader|founder|author|capital|seat|home|eponym|nurse|best|most|many|notably|especially|including|such|each|both|all|once|formerly|perhaps|probably|possibly|or|descendant|ancestor|patron|protector|guardian|creator|lord|lady|chief|abbot|abbess|hero|heroine|mother|consort|companion|friend|servant|priest|priestess|prophet|sage|poet|author|inventor|builder|member|head|part|site|centre|scene|source|grandson|granddaughter|nephew|niece|uncle|aunt|cousin|ancestor|twin|eldest|youngest|elder|younger|second|third|last|whom|worshipped)\b/;
const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December|spring|summer|autumn|winter)';
const DATE = new RegExp('^ (?:(?:on|in|around|about|from|between|during|early in|late in|c\\.) )?(?:(?:the )?(?:night of )?\\d{1,2}(?:[–-]\\d{1,2})?(?: (?:and|to) \\d{1,2})? )?(?:' + MONTH + ' )?(?:(?:and|to) (?:\\d{1,2} )?' + MONTH + ' )?\\d{1,4}(?: BCE| CE)?(?:[–-]\\d{1,4}(?: BCE| CE)?)?(?: (?:to|and|until) (?:\\d{1,2} )?(?:' + MONTH + ' )?\\d{1,4}(?: BCE| CE)?)?,?(?= )');
function shorten2(l, e) {
  if (words(l) <= 9 && fits(e, l) && !BADEND.test(' ' + l) && balanced(l)) return l;
  let best = null, m; const ok = c => words(c) >= 2 && words(c) <= 9 && fits(e, c) && !BADEND.test(' ' + c) && balanced(c);
  CUT2.lastIndex = 0;
  while ((m = CUT2.exec(l))) {
    CUT2.lastIndex = m.index + 1;
    // never between a name and its possessive: "a manuscript of Beatus | of Liébana's Commentary"
    if (/^\sof\s/.test(m[0])) {
      const before = l.slice(0, m.index).split(' ').pop(), tail = l.slice(m.index + 4);
      if (/^[A-Z][\w’'-]*(?: [A-Z][\w’'-]*)?['’]s /.test(tail)) continue;
      if (/^[A-Z]/.test(before) && /^(?:the )?[A-Z]/.test(tail)) continue;   // "the Legend | of the White Snake", "the Senior Jüz | of the Kazakhs"
      if (/^one of /i.test(l)) continue;
    }
    const c = whole(l.slice(0, m.index).trim().replace(/,$/, '')); if (c && ok(c) && (!best || c.length > best.length)) best = c;
  }
  // before "and", where a new phrase starts: "leader of the Awami League | and the founding leader of Bangladesh"
  const A = / and /g; while ((m = A.exec(l))) {
    const c = l.slice(0, m.index).trim(), after = l.slice(m.index + 5), last = c.split(' ').pop();
    if (/ (?:except|between|both|either|neither|not|from) /.test(' ' + c + ' ') || /,/.test(c)) continue;
    if (!(/^(?:the|an?|from|later|its|his|her|their|one|in|at|on) /.test(after) || (/^[A-Z]/.test(last) && /^[a-z-]+ (?:of|in|to|for) /.test(after)) || (/^[a-z-]+$/.test(last) && /^[a-z-]+(?:$| (?:of|in|from|at|for) )/.test(after) && !/ (?:of|in|for|to|on|at|from|with|by) /.test(' ' + c + ' ')))) continue;
    const w = whole(c); if (w && ok(w) && (!best || w.length > best.length)) best = w;
  }
  return best && !VAGUE.test(best) && !EMPTY.test(best) && !/^[a-z-]+ and [a-z-]+$/i.test(best) ? best : null;
}
// what a cut leaves must not hang: a participle clause cut in the middle ("a kami regarded as the divine spirit [of
// Emperor Ōjin]" keeps "a kami"), a second phrase that lost its end ("goddess of stars and the favourite consort [of
// the moon god]" keeps "goddess of stars"), a stray adverb ("movement of six million Black Americans out [of …]")
const PARTC = / (?:generally|usually|often|best|widely|traditionally|commonly|sometimes|probably|perhaps|possibly|originally|now|still|later|formerly|once|[a-z]+(?:ed|wn)|known|made|built|sent|set|held|said|thought|found|given|taken|written|drawn|kept|led|sung|told|seen) (?:as|by|in|to|for|with|at|on|from|up|out|known|accepted|regarded|held|considered|used|called|identified|associated)\b/;
const ANDTAIL = / and (?:(?:the|an?|one|usually|also|later|son|daughter|brother|sister|wife|husband|father|mother|head|leader|founder|ruler|king|queen|younger|elder|twin|first|last|second|third|fourth|chief|patron|consort|member|part)\b[^,]*)$/;
const STRAY = /\s(?:said|known|called|named|(?!family|assembly|monopoly|supply|ally|rally|anomaly|homily|lily|folly|reply|fly|early)[a-z]+ly|\d+(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|early|late|mid|upper|lower|northern|southern|eastern|western|central|ancient|medieval|modern|former|present-day|out|up|down|away|back|best|well|so|such|then|there|together|along|more|most|less|very|other|many|much|several|various|certain|good|great|large|small|new|old|own|same)$/;
const EMPTY = /^(?:(?:large|major|minor|last|first|small|great|important|main|new|old|early|late|former|famous|notable|leading|principal|chief|senior|whole|entire|certain|second|third|other|another|only|one|most|best|greatest|celebrated|decisive|popular|highest|lowest|eldest|youngest|elder|younger) )+[A-Za-z-]+$|^(?:[A-Za-z-]+ )?(?:son|daughter|brother|sister|wife|husband|father|mother)$| part$/i;
const VAGUE = /^(?:names?|popular names|title|term|word|part|parts|kind|type|form|member|members|annexation|one|some|any|each|group|number|set|series)(?: of(?: the)? [a-z-]+(?: [a-z-]+)?)?$/i;
function whole(c) {
  let m = c.match(PARTC); if (m) c = c.slice(0, m.index);
  m = c.match(/ [a-z]+ing (?:the|an?|its|his|her|their) /); if (m) c = c.slice(0, m.index);   // "a festival marking the beginning [of …]"
  m = c.match(ANDTAIL); if (m && words(c.slice(m.index + 5)) <= 4) c = c.slice(0, m.index);
  c = c.replace(/ of an? [a-z-]+$/, '').replace(/ in the (?:centre|center|north|south|east|west|middle|heart|interior|far [a-z-]+)$/, '').replace(/ with [a-z-]+$/, '');                                                        // "a prince of a branch [of …]"
  c = tidy(c);
  let p; do { p = c; c = c.replace(STRAY, '').replace(/\s+(?:of|in|on|at|for|from|to|by|with|and|or|the|an?)$/, '').replace(/,$/, '').trim(); } while (c !== p);
  return c;
}
function more(e) {
  let first = firstSentence(e.desc), ctx = '';
  // the setting at the head of the sentence
  let c = first.match(/^In ((?:(?:the )?[A-Z][\w'’-]*(?:['’]s)? )(?:[\w'’-]+ ){0,3}?(?:mythology|religion|folklore|legend|tradition|myth|lore|cosmology|Aeneid|Iliad|Odyssey|Mahabharata|Ramayana|Shahnameh)) (.+)$/) || first.match(/^In ((?:the )?[A-Z][^,\d(]{2,58}?), (.+)$/);
  if (c && / (?:is|was|are|were) /.test(' ' + c[1] + ' ')) c = null;
  if (c && words(c[1]) <= 7) { ctx = c[1]; first = c[2]; }
  const S = '^[^,]{0,90}?(?:, [^,]{0,90},)? ';
  let m = first.match(new RegExp(S + '(?:was|is|were|are) (?:an? |the |(?=one of ))(.+)$'))
    || first.match(new RegExp(S + "(?:was|is) ([A-Z][^,]{1,40}?['’]s? [a-z0-9].+)$"))
    || first.match(new RegExp(S + '(?:was|is) ((?:[A-Z][a-z]+|[a-z]+)(?: [a-z]+)? of (?:the )?[A-Z].+)$'))
    || first.match(new RegExp(S + '(?:was|is) ((?:[A-Z][a-z]+ )?(?:emperor|empress|king|queen|pope|sultan|caliph|pharaoh|president|prime minister|chancellor|tsar|shah|khan|emir|duke|regent|dictator|consul|shogun)\\b.*)$'))
    || first.match(new RegExp(S + '(?:were|are) ((?!(?:[a-z]+ed|[a-z]+en|fought|held|built|made|known|found|said|thought|among|not|now|also|still|often|usually|originally|in|on|at|of|for|from|by|with|to|as|all|both|two|three|four|five|six|seven|the|those|these)\\b)[a-z].+)$'));
  let l = null;
  if (m) {
    const rest = m[1]; let cut = rest.length; for (const b of END2) { const i = rest.indexOf(b); if (i >= 0 && i < cut) cut = i; }
    const yr = rest.slice(0, cut).search(/ (?:from|until|since|in|between|after|before|during|around|about) (?:about |around |c\. )?(?:the )?(?:\d|early|late|mid)/); if (yr > 0) cut = yr;
    l = rest.slice(0, cut).trim(); let after = rest.slice(cut); const l0 = l;
    // "the channel between the Malay Peninsula and Sumatra"
    const bw = rest.match(/^([a-z-]+(?: [a-z-]+)?) between ((?:the )?[A-Z][^,;(]*? and (?:the )?[A-Z][^,;(]*?)(?=$|,|;| \(| in | on | at | from | that | which | who | where )/);
    if (bw) { l = bw[1] + ' between ' + bw[2].trim(); after = ''; }
    else if (/^,\s*[A-Z]/.test(after)) {
      const p = after.match(/^, ((?:[A-Z][\w'’-]+)(?: [A-Z][\w'’-]+){0,2})(?=$|, (?![A-Z])| (?:north|south|east|west|near|on|in|at|about|some)\b)/);
      if (p && / (?:in|of|on|near) [^,]*$/.test(l) && !/ and | or /.test(after.slice(0, p[0].length + 6))) l += ', ' + p[1];
      else { const q = after.match(/^((?:, [A-Z][\w'’-]+(?: [A-Z][\w'’-]+)?){1,2},? and [A-Z][\w'’-]+(?: [A-Z][\w'’-]+)?)/); if (q) l += q[1]; else if (!(words(l) >= 3 && / (?:of|in|for|on|to) /.test(l))) return null; }
    } else if (/^,\s*[a-z-]+[\s,]/.test(after)) {
      // a list of three common nouns after a preposition: "god of forest, plains and fields"
      const q = after.match(/^((?:, [a-z-]+(?: [a-z-]+)?){1,2},? and [a-z-]+(?: [a-z-]+)?)(?=$|,|;| in | of | at | on | for )/);
      if (q && (/ (?:of|in|for|and) [a-z-]+(?: [a-z-]+)?$/.test(l) || (words(l) >= 2 && words(l) <= 4 && !/,/.test(l)))) l += q[1];
      else if (/^, [a-z-]+(?: [a-z-]+)?,? (?:and|or) |^, [a-z-]+(?: [a-z-]+)?, [a-z-]+/.test(after) && !PART.test(after)) return null;
      else if (!PART.test(after)) return null;
    }
    l = l.replace(/\s+(?:of|in|on|at|for|from|to|by|with|and|or)$/, '').replace(/\.$/, '').trim();
    if (/ between /.test(l) && !/ and /.test(l.split(' between ')[1])) l = l.split(' between ')[0];   // "the conflict between the Amazons [, led by …, and the Athenians]"
    l = shorten2(l, e) || (l !== l0 && words(l0) >= 2 ? shorten2(l0, e) : null); if (l) l = tidy(l);
    if (!l || words(l) < 2 || BADEND.test(' ' + l) || !balanced(l) || /^(?:one|part|some|any|each) of$/i.test(l)) l = null;
  } else {
    const kind = (e.tags || []).map(t => KIND[t]).find(Boolean) || (/^Battle\b/.test(e.name) ? 'Battle' : /^Siege\b/.test(e.name) ? 'Siege' : /^Treaty\b/.test(e.name) ? 'Treaty' : / War$/.test(e.name) ? 'War' : null);
    const v = kind && first.match(/ (?:was|were) (?:fought|signed|concluded|waged|agreed|made)\b(.*)$/);
    if (v) {
      let t = v[1], p; do { p = t; t = t.replace(DATE, ''); } while (t !== p);
      if (t !== v[1]) {
        const bt = t.match(/ between ((?:the )?[A-Z][^,;]*? and (?:the )?[A-Z][^,;]*?)(?=$|,|;| in | on | at | from | to | during | after | near | over | that | which | who | ending| establishing| \()/);
        if (bt) { const x = kind + ' between ' + bt[1].trim(); if (fits(e, x) && words(x) <= 9 && !BADEND.test(' ' + x)) l = x; }
        const pl = !l && t.match(/^ (in|at|on|near|off) ((?:the )?(?:[a-z-]+ )?[A-Z][^,;]*?)(?=$|,|;| in | on | at | from | to | between | during | after | by | as | when | that | which | \()/);
        if (pl && !/\d/.test(pl[2])) { const x = kind + ' ' + pl[1] + ' ' + pl[2].trim(); if (fits(e, x) && words(x) <= 7 && !BADEND.test(' ' + x)) l = x; }
      }
    }
  }
  if (!l || e.name.toLowerCase().includes(l.toLowerCase())) return null;
  { const nm = e.name.toLowerCase(), cw = l.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4 && !/^(?:battle|siege|treaty|peace|campaign|revolt|revolution|crisis|near|between|with|from)$/.test(w)); if (cw.length && cw.every(w => nm.includes(w))) return null; }
  l = cap(l.replace(/[:;,]+$/, '').trim());
  if (ctx && !new RegExp('\\b' + ctx.split(' ').pop().replace(/[.*+?^$()|[\]\\{}]/g, '\\$&') + '\\b').test(l)) { const w = l + ' in ' + ctx; if (fits(e, w) && words(w) <= 11) return w; }
  return l;
}

const out = [], why = { builder: 0, wikidata: 0, wide: 0, more: 0, none: 0 }, gained = [], none = [], gained2 = [];
for (const e of E) {
  if (fits(e, builderLabel(e.desc))) { why.builder++; continue; }
  if (fits(e, WD['e:' + e.slug])) { why.wikidata++; continue; }
  let l = null, third = false; WITHY = false; try { l = wide(e); } catch (x) { l = null; } WITHY = true;
  if (!fits(e, l)) { try { l = wide(e); } catch (x) { l = null; } if (fits(e, l) && /^(?:most|best|greatest|leading|famous|celebrated|decisive|major|important)\b/i.test(l) && words(l) <= 3) l = null; }
  if (!fits(e, l)) { try { l = more(e); third = true; } catch (x) { l = null; } }
  if (l) { const c = l.replace(/[:;,]+$/, '').replace(/(?:\s(?:said|known|called|named|believed|thought|and|or|also|sometimes|often|usually|generally|commonly|traditionally|widely|variously|later|once|now|still))+$/, '').trim(); l = words(c) >= 2 ? c : null; }   // nothing left hanging ("Text said", a source's colon)
  if (fits(e, l)) { why[third ? 'more' : 'wide']++; out.push(e.slug + '\t' + l); (third ? gained2 : gained).push(e.name + ': ' + l + '   <=   ' + firstSentence(e.desc).slice(0, 110)); } else { why.none++; none.push(e.name + '   ::   ' + firstSentence(e.desc).slice(0, 150)); }
}
fs.writeFileSync(path.join(R, 'scripts', 'entry-labels.tsv'), '# slug TAB label: what the entry is, in words of its own first sentence (scripts/tools/entry-labels.js)\n' + out.join('\n') + '\n');
console.log('entry labels: the builder\'s rule ' + why.builder + ', Wikidata ' + why.wikidata + ', the wider rule ' + why.wide + ', the third rule ' + why.more + ', none ' + why.none);
const sm = +(argv.find(a => a.startsWith('--sample=')) || '').slice(9); if (sm) { let s = 11; for (let i = 0; i < sm; i++) { s = (s * 1103515245 + 12345) % 2147483648; console.log('  ' + gained[s % gained.length]); } }
const s3 = +(argv.find(a => a.startsWith('--third=')) || '').slice(8), sd = +(argv.find(a => a.startsWith('--seed=')) || '').slice(7) || 5; if (s3) { let s = sd; for (let i = 0; i < s3; i++) { s = (s * 1103515245 + 12345) % 2147483648; console.log('  ' + gained2[s % gained2.length]); } }
const nn = +(argv.find(a => a.startsWith('--none=')) || '').slice(7); if (nn) { let s = 7; for (let i = 0; i < nn; i++) { s = (s * 1103515245 + 12345) % 2147483648; console.log('  ' + none[s % none.length]); } }
if (argv.includes('--report')) fs.writeFileSync(path.join(R, 'scripts', 'entry-labels-report.txt'), gained.join('\n') + '\n');
