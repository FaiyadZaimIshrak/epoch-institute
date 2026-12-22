// The share picture of each god's page (21 Dec 2026): the picture of the god's own encyclopedia entry, where it has
// one. Until then all 6,186 god pages named the Institute's default poster. Writes scripts/deity-pics.js
// (DEITY_PICS {name: [picture address, width, height]}), read by generator.html for og:image, twitter:image and the
// JSON-LD image: regenerate the profiles after a run. The pictures were chosen by eye for the entries; none is added here.
//   node scripts/tools/make-deity-pics.js [--check]
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), rd = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const ev = (file, name) => new Function(rd(file).replace(/^\s*const /gm, 'var ').replace(/\nif \(typeof module[\s\S]*$/, '') + ';return ' + name)();
const DEITIES = ev('scripts/myth/deities.js', 'DEITIES'), SELF = ev('encyclopedia-links.js', 'ENC_LINKS').self;
const BY = new Map(ev('encyclopedia-data.js', 'ENCYCLOPEDIA').map((e) => [e.slug, e]));
// width and height of a JPEG (the first start-of-frame marker) or PNG
function size(file) {
  const b = fs.readFileSync(file);
  if (b[0] === 0x89 && b[1] === 0x50) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xFF) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    if (m === 0xD8 || (m >= 0xD0 && m <= 0xD7) || m === 0x01 || m === 0xFF) { i += m === 0xFF ? 1 : 2; continue; }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}
const out = {}; let n = 0, none = 0;
for (const d of DEITIES) {
  const e = BY.get(SELF[d.name] || ''); if (!e || !e.img) { none++; continue; }
  const f = path.join(R, e.img.replace(/^\//, '')); if (!fs.existsSync(f)) { none++; continue; }
  const s = size(f); if (!s || !s[0] || !s[1]) { none++; continue; }
  out[d.name] = [e.img, s[0], s[1]]; n++;
}
const text = '// written by scripts/tools/make-deity-pics.js: the share picture of each god\'s page (its own entry\'s picture)\nconst DEITY_PICS = ' +
  JSON.stringify(out).replace(/\],"/g, '],\n"') + ';\n';
const file = path.join(R, 'scripts/deity-pics.js');
if (process.argv.includes('--check')) {
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text) { console.error('scripts/deity-pics.js is out of date: run node scripts/tools/make-deity-pics.js'); process.exit(1); }
  console.log('deity pictures: up to date (' + n + ')');
} else { fs.writeFileSync(file, text); console.log('deity pictures: ' + n + ' gods with their entry\'s picture, ' + none + ' without'); }
