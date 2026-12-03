// The editor's picks from refs-all.json (article-refs.js) into the drafts' "references". node refs-apply.js <work dir>
const fs = require('fs'), W = process.argv[2], R = JSON.parse(fs.readFileSync(W + '/refs-all.json', 'utf8'));
const P = { 'zayyanid-kingdom-of-tlemcen': [7, 3, 5], 'wattasid-sultanate': [1], 'sican': [1], 'hongi-hika': [1, 3, 4], 'emir-abdelkader': [6, 12, 3, 5, 11], 'yusuf-ibn-tashfin': [1] };
const FIX = { 'Ibn Idhari,, Al-bayan al-mughrib (Huici Miranda, 1963)': 'Ibn Idhari, Al-Bayan al-Mughrib (Huici Miranda, 1963)', 'Rev. John Butler,': 'John Butler,' };
const fx = s => { for (const [a, b] of Object.entries(FIX)) s = s.split(a).join(b); return s; };
for (const [slug, nums] of Object.entries(P)) { const f = W + '/out/' + slug + '.json', d = JSON.parse(fs.readFileSync(f, 'utf8'));
  d.references = nums.map(n => { const r = R[slug][n - 1]; if (!r) throw new Error(slug + ' ' + n); return fx(r); }); fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n'); console.log(slug, d.references); }
