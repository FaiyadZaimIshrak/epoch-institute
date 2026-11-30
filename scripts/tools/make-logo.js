// The emblem of The ePoch Institute (30 Nov 2026): a gold italic e, as Euler's number is printed, on the dark square.
// The letter is the italic e of Crimson Pro at weight 600 (the site's own text face, OFL), kept here as an outline so
// the emblem is the same shape on every device and needs no font. It writes favicon.svg, favicon.ico (a 48 px PNG in
// an ICO), favicon-192.png, apple-touch-icon.png (180) and logo.png (512).
//   node scripts/tools/make-logo.js [--out=<dir>]      (EPOCH_PW as the other tools)
const fs = require('fs'), path = require('path');
// font units (1024 to the em), y down, baseline at 0; the box of the outline is x 28..398, y -444..8
const E = { d: 'M183 8Q113 8 70.5 -34Q28 -76 28 -148Q28 -206 48.5 -259Q69 -312 104.5 -353.5Q140 -395 187 -419.5Q234 -444 287 -444Q342 -444 370 -420.5Q398 -397 398 -363Q398 -339 384.5 -315Q371 -291 340.5 -266.5Q310 -242 258 -215.5Q206 -189 129 -161L129 -210Q187 -233 223 -256.5Q259 -280 275.5 -304.5Q292 -329 292 -355Q292 -372 282 -382.5Q272 -393 254 -393Q227 -393 201.5 -365Q176 -337 159.5 -287.5Q143 -238 143 -173Q143 -124 164.5 -99Q186 -74 221 -74Q246 -74 280.5 -89.5Q315 -105 347 -145L375 -104Q334 -48 282 -20Q230 8 183 8Z',
  x0: 28, x1: 398, y0: -444, y1: 8 };
// the square emblem: the letter 58% of the side high, centred on its own box
function svg(size) {
  const h = E.y1 - E.y0, w = E.x1 - E.x0, k = 0.58 * size / h, r = n => Math.round(n * 1000) / 1000;
  const tx = (size - w * k) / 2 - E.x0 * k, ty = (size - h * k) / 2 - E.y0 * k;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '"><rect width="' + size + '" height="' + size + '" fill="#0d0d0d"/>' +
    '<path fill="#c9a84c" transform="translate(' + r(tx) + ' ' + r(ty) + ') scale(' + r(k) + ')" d="' + E.d + '"/></svg>';
}
module.exports = { E, svg };
if (require.main === module) (async () => {
  const { edge, ROOT } = require('./lib.js');
  const outArg = process.argv.find(a => a.startsWith('--out=')), OUT = outArg ? outArg.slice(6) : ROOT;
  fs.writeFileSync(path.join(OUT, 'favicon.svg'), svg(32) + '\n');
  const b = await edge(), ctx = b.contexts()[0] || await b.newContext(), page = await ctx.newPage();
  const png = async size => { await page.setViewportSize({ width: size, height: size });
    await page.setContent('<body style="margin:0;background:#0d0d0d">' + svg(size).replace('<svg ', '<svg width="' + size + '" height="' + size + '" style="display:block" ') + '</body>');
    return page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: size, height: size } }); };
  for (const [f, s] of [['logo.png', 512], ['favicon-192.png', 192], ['apple-touch-icon.png', 180]]) { fs.writeFileSync(path.join(OUT, f), await png(s)); console.log(f, s); }
  const p48 = await png(48), ico = Buffer.alloc(22);
  ico.writeUInt16LE(0, 0); ico.writeUInt16LE(1, 2); ico.writeUInt16LE(1, 4); ico[6] = 48; ico[7] = 48; ico[8] = 0; ico[9] = 0;
  ico.writeUInt16LE(1, 10); ico.writeUInt16LE(32, 12); ico.writeUInt32LE(p48.length, 14); ico.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(OUT, 'favicon.ico'), Buffer.concat([ico, p48])); console.log('favicon.ico', 48, p48.length);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
