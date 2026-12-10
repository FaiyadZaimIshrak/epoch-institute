// fetch.js: downloads the pinned Cliopatria release (SOURCE.md) into %LOCALAPPDATA%\epoch-tools\cliopatria, checks its
// SHA-256 and unpacks cliopatria.geojson there (with PowerShell's Expand-Archive: Git Bash's tar cannot read the zip).
'use strict';
const fs = require('fs'), path = require('path'), https = require('https'), crypto = require('crypto'), cp = require('child_process');
const URL = 'https://github.com/Seshat-Global-History-Databank/cliopatria/raw/v0.2.2/cliopatria.geojson.zip';
const SHA = '20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003';
const DIR = path.join(process.env.LOCALAPPDATA || '', 'epoch-tools', 'cliopatria'), ZIP = path.join(DIR, 'v022.zip');
fs.mkdirSync(DIR, { recursive: true });
function get(url, cb) {
  https.get(url, { headers: { 'User-Agent': 'epoch-institute-build' } }, res => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); return get(new URL(res.headers.location, url).href, cb); }
    if (res.statusCode !== 200) throw new Error('HTTP ' + res.statusCode + ' for ' + url);
    const out = fs.createWriteStream(ZIP); res.pipe(out); out.on('finish', () => out.close(cb));
  }).on('error', e => { throw e; });
}
function unpack() {
  const sum = crypto.createHash('sha256').update(fs.readFileSync(ZIP)).digest('hex');
  if (sum !== SHA) throw new Error('checksum ' + sum + ' is not the pinned ' + SHA);
  cp.execFileSync('powershell', ['-NoProfile', '-Command', 'Expand-Archive -Path "' + ZIP + '" -DestinationPath "' + DIR + '" -Force'], { stdio: 'inherit' });
  console.log('cliopatria.geojson in ' + DIR);
}
if (fs.existsSync(ZIP)) unpack(); else get(URL, unpack);
