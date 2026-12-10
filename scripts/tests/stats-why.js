// Why these scores (the built pages, no browser): every state and empire profile with scores carries its eight reasons
// under the radar panel, with the score epoch-stats.js gives; the ranks run 1 to N without a gap or a tie; no reason
// remarks on what the profile does not name; /method explains the scores.
const fs = require('fs'), path = require('path'), vm = require('vm'), R = process.argv[2];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const c = { document: { addEventListener() {} }, window: {} }; vm.createContext(c);
vm.runInContext(read('epoch-stats.js') + ';this.S = EMPIRE_STATS_BY_NAME', c);
vm.runInContext(read('scripts/stats-why.js') + ';this.W = STATS_WHY', c);
vm.runInContext(read('shared-data.js').replace(/^\s*const /gm, 'var ') + ';this.E = EMPIRES; this.url = profileUrl', c);
const S = c.S, W = c.W, names = Object.keys(S);
ok('every profile with scores has eight reasons', names.every(n => W[n] && W[n].length === 8 && W[n].every(r => r[2].split(/\s+/).length >= 12)), names.filter(n => !W[n]).slice(0, 5));
const KEYS = ['militaryPower', 'territorialReach', 'economicStrength', 'tradeNetworks', 'administrativeSophistication', 'culturalIntellectualOutput', 'institutionalLongevity', 'historicalInfluence'];
ok('each reason carries the score epoch-stats.js gives', names.every(n => W[n].every((r, i) => r[1] === S[n].stats[KEYS[i]])));
const ranks = names.map(n => S[n].rank).sort((a, b) => a - b);
ok('ranks run 1 to ' + names.length + ' without a gap or a tie', ranks.every((r, i) => r === i + 1));
ok('a higher overall never ranks lower', names.every(a => names.every(b => !(S[a].overall > S[b].overall && S[a].rank > S[b].rank))));
const silent = names.flatMap(n => W[n].filter(r => /\b(is|are) (named|recorded|mentioned)\b|\bnames? no\b|\bthe record\b/i.test(r[2])).map(r => n + ': ' + r[0]));
ok('no reason argues from what the profile does not name', !silent.length, silent.slice(0, 5));
const sample = ['Roman Empire', 'Mughal Empire', 'Kingdom of Tonga', 'Sicán', 'Ostrogothic Kingdom'];
const bad = sample.filter(n => { const e = c.E.find(x => x.name === n); const f = path.join(R, c.url(e).replace(/^\//, '')); if (!fs.existsSync(f)) return true; const p = fs.readFileSync(f, 'utf8'); const dd = (p.match(/<div><dt>[^<]+ <span class="stats-why-n">\d+<\/span><\/dt><dd>/g) || []).length; return !p.includes('<details class="stats-why" id="stats-why">') || dd !== 8 || !p.includes('href="/method#scores"') || !p.includes('/epoch-stats.js?v=5'); });
ok('the profile pages show "Why these scores" with eight lines', !bad.length, bad);
ok('/method explains how the scores are made', /id="scores"/.test(read('method')) && /editorial judgement, not a measurement/.test(read('method')));
ok('styled', /\.stats-why-list \{/.test(read('shared.css')) && /\.stats-why/.test(read('css/pages.css')));
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
