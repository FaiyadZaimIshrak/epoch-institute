// The editor's changes to the thin1 drafts (3 Dec 2026): exact pairs in any text field, events and curve points removed.
//   node edit1.js <out dir>
const fs = require('fs'), path = require('path'); const OUT = process.argv[2];
const E = {
  'hammadid-emirate': { pairs: [['In 1039 the ruler of Fes, Hammama, attacked Qaid', 'The ruler of Fes, Hammama, attacked Qaid']], dropPoint: [1039] },
  'tulunid-emirate': { pairs: [["The caliph al-Mu'tadid confirms the terms, and Khumarawayh's daughter Qatr al-Nada marries him; the Tulunid domain", "The caliph al-Mu'tadid confirms the terms of the treaty of 886; the Tulunid domain"]] },
  'zayyanid-kingdom-of-tlemcen': { pairs: [
      ['defeated the Hafsid king Abu Yahya Abu Bakr II and occupied Tunis in 1325.', 'defeated the Hafsid king Abu Yahya Abu Bakr II and occupied Tunis.'],
      ['yet they occupied Tunis in 1325 and briefly captured Fez in 1423.', 'yet under Abu Tashufin I they occupied Tunis, and in 1423 they briefly captured Fez.'],
      ['Yaghmurasen, governor of Tlemcen, declares his independence as the Almohad empire begins to fall apart.', 'Yaghmurasen, governor of Tlemcen, inherits the leadership of his family as the Almohad empire begins to fall apart.'],
      ['Yaghmurasen inherits leadership of the family from his brother and declares independence as the Almohad empire begins to fall apart;', 'Yaghmurasen inherits leadership of the family from his brother as the Almohad empire begins to fall apart;']],
    dropEvent: ['1325'], dropPoint: [1325] },
  'wattasid-sultanate': { pairs: [
      ['Portugal took Safi in 1488, Mazagan in 1502,', 'Portugal took Safi, then Mazagan in 1502,'],
      ['Muhammad XII, the sultan of Granada, fled to Fez in 1491 but was captured and blinded.', 'Muhammad XII, the last sultan of Granada, fled to Fez.']] },
  'rustamid-imamate': { pairs: [["The Isma'ili Fatimids conquer the imamate; the last imam is killed and many Ibadis flee to Sedrata.", "The Isma'ili Fatimids conquer the imamate, and many Ibadis flee to the Sedrata tribe of Ouargla."]] },
  'muhammad-ali-of-egypt': { pairs: [['He was succeeded by his grandson Abbas I, and his dynasty', 'His dynasty']] },
};
for (const [slug, e] of Object.entries(E)) {
  const f = path.join(OUT, slug + '.json'); let t = fs.readFileSync(f, 'utf8');
  for (const [a, b] of e.pairs || []) { const ja = JSON.stringify(a).slice(1, -1), jb = JSON.stringify(b).slice(1, -1); const n = t.split(ja).length - 1;
    if (n < 1) throw new Error(slug + ': not found: ' + a); t = t.split(ja).join(jb); }
  const d = JSON.parse(t);
  if (e.dropEvent) d.ev = d.ev.filter(x => !e.dropEvent.includes(x[0]));
  if (e.dropPoint) { d.points = d.points.filter(p => !e.dropPoint.includes(p[0])); for (const y of e.dropPoint) delete d.pointDescs[String(y)]; }
  fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n'); console.log('edited', slug, d.ev.length + ' events', d.points.length + ' points');
}
