// The editor's changes to the fifth wave of lives (women, 2 Dec 2026): exact old/new pairs, each must match once in its
// profile's string fields (sections, facts, t, dyk, ev, summary, info).   node fix-life1.js [--dry]
const fs = require('fs'), path = require('path'), D = path.join(__dirname, 'out'), DRY = process.argv.includes('--dry');
const FIX = {
  'eva-peron': [
    ['Loved by the poor and distrusted by the privileged, she died of cancer at 33.', 'She drew wide support among the poor and hostility among the wealthy, and died of cancer at 33.'],
    ['then Secretary of Labor', 'then Secretary of Labour'],
    ['Ministries of Labor and Health', 'Ministries of Labour and Health'],
  ],
  'shajar-al-durr': [
    ['Of Turkic origin, likely Turkic or Armenian by one description, a child slave bought by As-Salih Ayyub in the Levant. The years 1239 (Al Karak) and 1240 (Egypt) are the first dated points of her life.',
     'Year and place not known; described as of Turkic origin, or as Turkic or Armenian; bought as a child slave by As-Salih Ayyub in the Levant. The first dated points of her life are 1239 (Al Karak) and 1240 (Egypt).'],
  ],
  'sorghaghtani-beki': [['In response, the ambitious Sorghaghtani secretly', 'In response, Sorghaghtani secretly']],
  'seondeok-of-silla': [['In a famous anecdote, a star', 'In an anecdote, a star']],
  'hurrem-sultan': [
    ['Her hospital in Constantinople, finished around 1550-51, is described as the earliest women\'s hospital in history; it employed women attendants for mentally ill women, and a hospital for women stands on its site today.',
     'Her hospital in Constantinople, finished around 1550-51, was a hospital for women, with women attendants for mentally ill women; a hospital for women stands on its site today.'],
  ],
  'nur-jahan': [['wielding power no Mughal empress had', 'wielding great power'],
    ['December 1645, aged 68, while confined in Lahore (sources within the account of her life give 17 and 18 December);', '17 or 18 December 1645, aged 68, while confined in Lahore;'],
    ['She died in December 1645, aged 68; the day is given as 17 December in one place and 18 December in another.', 'She died on 17 or 18 December 1645, aged 68.']],
  'kartini': [['excluded letters that showed her as an intelligent, forward-thinking woman', 'excluded letters that, in later critics\' view, showed her as an intelligent, forward-thinking woman']],
  'ahilyabai-holkar': [[' Her statement that she was the daughter-in-law of Malhar Rao had marked how she founded her own authority on the Holkar house she had joined as a child.', '']],
  'wangari-maathai': [['the first doctorate held by a woman in East and Central Africa', 'her doctorate of 1971, the first received by an Eastern African woman']],
  'hildegard-of-bingen': [
    ['Born into a family of the free lower nobility', 'Hildegard is born into a family of the free lower nobility'],
    ['Receives her vows with Jutta', 'She receives her vows with Jutta'],
    ['Elected magistra of the women\'s community at Disibodenberg after', 'She is elected magistra of the women\'s community at Disibodenberg after'],
    ['Receives a vision she believed', 'She receives a vision she believed'],
    ['Moves with about 20 nuns', 'She moves with about 20 nuns'],
    ['Founds a second monastery', 'She founds a second monastery'],
    ['Dies on 17 September; the Catholic Church later extends her veneration to the whole Church (2012)', 'She dies at Rupertsberg on 17 September'],
  ],
  'mary-wollstonecraft': [
    [', so she is not necessarily a friend to the poor', ''],
    ['Godwin\'s Memoir of her', 'Godwin\'s Memoirs of her'],
  ],
  'kate-sheppard': [['it seemed a logical extension of Hall\'s amendment but was calculated to make the bill fail in the Legislative Council', 'it seemed a logical extension of Hall\'s amendment but was seen as a move to make the bill fail in the Legislative Council']],
};
let n = 0;
for (const [slug, pairs] of Object.entries(FIX)) {
  const f = path.join(D, slug + '.json'), j = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const [a, b] of pairs) {
    let hits = 0;
    const walk = o => { for (const k of Object.keys(o)) { if (k === 'notes' || k === 'references') continue; const v = o[k];
      if (typeof v === 'string') { const c = v.split(a).length - 1; if (c) { hits += c; o[k] = v.split(a).join(b); } } else if (v && typeof v === 'object') walk(v); } };
    walk(j); if (hits !== 1) throw new Error(slug + ': ' + hits + ' hits for ' + a.slice(0, 60)); n++;
  }
  if (!DRY) fs.writeFileSync(f, JSON.stringify(j, null, 1) + '\n');
}
console.log(n + ' changes' + (DRY ? ' (dry)' : ''));
