// Writes the accepted section pictures of the fifth wave of lives (women, 2 Dec 2026) into scripts/kinds/pick.txt (run in the repository).
//   node scripts/kinds/works4/pics/wl-picks.js <prop.json>
const fs = require('fs'), p = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), f = 'scripts/kinds/pick.txt'; let t = fs.readFileSync(f, 'utf8'); const nl = t.includes('\r\n') ? '\r\n' : '\n'; if (!t.endsWith(nl)) t += nl;
const head = '# Lives of women, fifth wave (2 Dec 2026): proposed per section (wl-propose.js) and looked at on sheets, three rounds:'; if (t.includes(head)) throw new Error('already written');
t += head + nl + '# no maps, flags, logos, generic terms (madrasa, vizier, emir, gentry), later imagined portraits (Zhu Xi, Kim Yu-sin, As-Salih' + nl +
  '# Ayyub), present-day leaders, or namesakes (the Mazar-e-Quaid for Debal, the mother of the Buddha for Queen Maya of Silla)' + nl + p.map(r => r[1] + '\t' + r[2] + '\t' + r[3]).join(nl) + nl;
fs.writeFileSync(f, t); console.log(p.length + ' picks for ' + new Set(p.map(r => r[1])).size + ' profiles');
