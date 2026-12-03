// The editor's changes to the two lives written from joined sources (Taytu Betul, Li Qingzhao), as fix-life1.js.
const fs = require('fs'), path = require('path'), D = path.join(__dirname, 'out'), DRY = process.argv.includes('--dry');
const FIX = {
  'taytu-betul': [
    ['which was tied to her origins at Gondar', 'which some linked to her origins at Gondar'],
    ['She held no title of regent and in theory no political right, that her relatives\' privileged place earned her the enmity of the Shewan nobility, and that rumours about her, some from foreign legations and some from her own people, called her hard and avaricious. It adds that rumours that she wished for the emperor\'s death in his illness are unfounded and contradicted, and that for lack of archives her exact role is hard to know.',
     'She held no title of regent and in theory no political right. Her relatives\' privileged place earned her the enmity of the Shewan nobility, and rumours about her, some from foreign legations and some from her own people, called her hard and avaricious. Rumours that she wished for the emperor\'s death during his illness are held to be unfounded, and for lack of archives her exact role is hard to know.'],
    ['which Prouty regretted; in his view her distrust of Europeans was reasonable', 'which Prouty regretted, holding that her distrust of Europeans was reasonable'],
  ],
  'li-qingzhao': [
    ['Li\'s later life drew criticism, and the accounts differ. Accounts differ on this. According to', 'Li\'s later life drew criticism, and accounts of it differ. According to'],
    ['Her happy marriage to the collector', 'Her marriage to the collector'],
    ['The greatest damage was loss. Many of her poems', 'Much was lost. Many of her poems'],
  ],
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
