// The editor's picks of references for wave peoples1 (from refs-all.json, the articles' own book lists; journal articles
// and reprints with a publisher's slip left out), then the drafts are copied to the repository.
//   node refs-set.js <repo>
const fs = require('fs'), path = require('path'), W = __dirname, R = process.argv[2];
const A = JSON.parse(fs.readFileSync(path.join(W, 'refs-all.json'), 'utf8'));
const pick = (slug, nums) => nums.map((n) => { const x = A[slug][n - 1]; if (!x) throw new Error(slug + ' ' + n); return x; });
const SET = {
  'yoruba-people': pick('yoruba-people', [1, 2, 3, 4, 7]).map((x) => x.replace('Waveland Pr Inc', 'Waveland Press')),
  'akan-people': pick('akan-people', [1, 2, 8, 10, 11]).map((x) => x.replace('Asante in the nineteenth century : the structure and evolution of a political order', 'Asante in the Nineteenth Century: The Structure and Evolution of a Political Order')),
  'igbo-people': pick('igbo-people', [1, 3, 6, 7, 10]).map((x) => x.replace('Oxford Unive,', 'Oxford University Press,').replace('Ibo Politics: The Role Of Ethnic Unions In Eastern Nigeria', 'Ibo Politics: The Role of Ethnic Unions in Eastern Nigeria').replace('Igbo political culture', 'Igbo Political Culture')),
  'hausa-people': [
    'Bivins, Mary Wren (2007). Telling Stories, Making Histories: Women, Words, and Islam in Nineteenth-Century Hausaland and the Sokoto Caliphate. Portsmouth, New Hampshire: Heinemann.',
    'Haour, Anne; Rossi, Benedetta, eds. (2010). Being and Becoming Hausa: Interdisciplinary Perspectives. Leiden; Boston: Brill.',
    'Salamone, Frank A. (2010). The Hausa of Nigeria. Lanham, MD: University Press of America.',
  ],
};
for (const f of fs.readdirSync(path.join(W, 'ok'))) {
  const slug = f.replace(/\.json$/, ''), d = JSON.parse(fs.readFileSync(path.join(W, 'ok', f), 'utf8'));
  if (SET[slug]) d.references = SET[slug];
  const t = JSON.stringify(d, null, 2) + '\n';
  fs.writeFileSync(path.join(W, 'ok', f), t);
  fs.writeFileSync(path.join(R, 'scripts/kinds/src', f), t);
  fs.mkdirSync(path.join(R, 'scripts/kinds/peoples1/out'), { recursive: true });
  fs.writeFileSync(path.join(R, 'scripts/kinds/peoples1/out', f), t);
  console.log(slug, d.references.length);
}
fs.mkdirSync(path.join(R, 'scripts/kinds/peoples1/skipped'), { recursive: true });
for (const f of fs.readdirSync(path.join(W, 'skipped'))) fs.copyFileSync(path.join(W, 'skipped', f), path.join(R, 'scripts/kinds/peoples1/skipped', f));
