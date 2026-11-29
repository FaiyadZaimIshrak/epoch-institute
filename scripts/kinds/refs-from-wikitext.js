// References for profiles that still have none, from every book the profile's Wikipedia article names anywhere: its
// notes as well as its lists, any publisher (29 Nov 2026; article-refs.js reads only the book-list sections,
// refs-from-sections.js and refs-from-entries.js only scholarly publishers). The wikitext comes from the cache of
// profile-section-sources.js and entry-sources.js (%LOCALAPPDATA%\epoch-tools\refs-cache); nothing is fetched. The
// editor chooses by eye: only works about the subject itself, no novels, guide books or school books.
//   node scripts/kinds/refs-from-wikitext.js list                 per profile without references, the books, numbered
//   node scripts/kinds/refs-from-wikitext.js write <picks.tsv>    picks: profile name TAB numbers (1,2) or "-"
//   --second=<file.tsv> (list, write, fetch): profile name TAB further article titles (| between); their books are
//   listed instead of the profile's own article's. `fetch --second=` saves them into the cache (r2-<title's slug>), 3 s apart.
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '..', '..');
const CACHE = path.join(process.env.LOCALAPPDATA || require('os').tmpdir(), 'epoch-tools', 'refs-cache');
const [cmd, picksF] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const secF = (process.argv.find(a => a.startsWith('--second=')) || '').slice(9), SEC = {};
if (secF) for (const l of fs.readFileSync(secF, 'utf8').split(/\r?\n/)) { const [n, ts] = l.split('\t'); if (n && !n.startsWith('#') && ts) SEC[n] = ts.split('|').map(x => x.trim()).filter(Boolean); }
const r2 = title => path.join(CACHE, 'r2-' + title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.json');
const c = {}; vm.createContext(c);
for (const f of ['shared-data.js', 'empire-profiles.js', 'encyclopedia-links.js']) vm.runInContext(fs.readFileSync(path.join(R, f), 'utf8').replace(/\b(const|let) ([A-Z_]+)\s*=/g, 'var $2 ='), c);
const none = c.EMPIRES.filter(e => c.EMPIRE_PROFILES[e.name] && !(c.EMPIRE_PROFILES[e.name].references || []).length);
const clean = s => String(s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/\[https?:\S+\s+([^\]]*)\]/g, '$1').replace(/\{\{[^{}]*\}\}/g, '').replace(/<[^>]+>/g, '').replace(/''+/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').replace(/\.\.+$/, '.').trim();
function templates(text) { const out = []; const st = []; for (let i = 0; i < text.length - 1; i++) { if (text[i] === '{' && text[i + 1] === '{') { st.push(i); i++; } else if (text[i] === '}' && text[i + 1] === '}') { const s = st.pop(); i++; if (s != null) out.push(text.slice(s + 2, i - 1)); } } return out; }
function fields(t) { const f = {}, parts = []; let d = 0, cur = ''; for (let i = 0; i < t.length; i++) { const ch = t[i], n = t[i + 1]; if ((ch === '{' && n === '{') || (ch === '[' && n === '[')) { d++; cur += ch + n; i++; } else if ((ch === '}' && n === '}') || (ch === ']' && n === ']')) { d--; cur += ch + n; i++; } else if (ch === '|' && d === 0) { parts.push(cur); cur = ''; } else cur += ch; } parts.push(cur);
  f._name = parts[0].trim().toLowerCase(); for (const p of parts.slice(1)) { const k = p.indexOf('='); if (k > 0) f[p.slice(0, k).trim().toLowerCase()] = p.slice(k + 1).trim(); } return f; }
const cached = e => { const self = (c.ENC_LINKS.self || {})[e.name]; for (const k of [self, c.toSlug(e.name), 'pn-' + c.toSlug(e.name)]) { if (!k) continue; const f = path.join(CACHE, k + '.json'); if (fs.existsSync(f)) { const j = JSON.parse(fs.readFileSync(f, 'utf8')); if (j.w && !j.dis) return j; } } return null; };
function books(wt) { const out = [], seen = new Set();
  for (const t of templates(wt)) { const f = fields(t); if (!/^(cite book|citation|cite encyclopedia|cite thesis)/.test(f._name) || f.journal || f.work || f.newspaper || f.website) continue;
    const nm = (l, g, a) => { const last = clean(f[l] || f[l + '1'] || ''), first = clean(f[g] || f[g + '1'] || ''); return clean(f[a] || f[a + '1'] || '') || (last ? (first ? first + ' ' + last : last) : ''); };
    let auth = nm('last', 'first', 'author'); const ed = nm('editor-last', 'editor-first', 'editor') || nm('editor1-last', 'editor1-first', 'editor');
    if ((f.chapter || f.contribution) && ed) auth = ed + ' (ed.)'; else if (!auth && ed) auth = ed + ' (ed.)';
    const title = clean(f.title), pub = clean(f.publisher), year = (clean(f.year || f.date || '').match(/\b(1[5-9]\d\d|20\d\d)\b/) || [])[0];
    if (!auth || !title || !year || /^\d/.test(auth)) continue; const k = title.toLowerCase().slice(0, 40); if (seen.has(k)) continue; seen.add(k);
    const line = auth + ', ' + title + ' (' + (pub ? pub + ', ' : '') + year + ')'; if (line.length <= 200) out.push(line); }
  for (const raw of wt.split('\n')) { if (!/^\*+\s*\S/.test(raw)) continue; const l = raw.replace(/\{\{[^{}]*\}\}/g, '').replace(/\[https?:\S+\s+([^\]]*)\]/g, '$1').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
    const m = l.match(/^\*+\s*([^']{3,90}?)[.,:]?\s+(?:\(\d{4}\)[.,]?\s*)?''([^']{4,160})''[^.]*\.\s+(?:[^:.]{2,40}:\s*)?([^,.:]{3,70}),\s*(?:[^.]*?\b)?(1[5-9]\d\d|20\d\d)\b/); if (!m) continue;
    let auth = m[1].trim().replace(/\s*\(\d{4}\)$/, '').replace(/\s*\((?:ed|eds|trans)\.?\)$/i, ''); if (/[;&]| and /.test(auth)) auth = auth.split(/;| and |&/)[0].trim();
    const p = auth.split(',').map(x => x.trim()); if (p.length === 2 && p[1]) auth = p[1].replace(/\.$/, '') + (/\b[A-Z]$/.test(p[1].replace(/\.$/, '')) ? '.' : '') + ' ' + p[0];
    const title = clean(m[2]), k = title.toLowerCase().slice(0, 40); if (seen.has(k) || /^\d|^'|^"/.test(auth)) continue; seen.add(k);
    const line = auth + ', ' + title + ' (' + m[3].trim() + ', ' + m[4] + ')'; if (line.length <= 200) out.push(line); }
  return out; }
const worksOf = e => { if (secF) { if (!SEC[e.name]) return null; let w = ''; for (const ti of SEC[e.name]) { if (!fs.existsSync(r2(ti))) throw new Error('not fetched: ' + ti); const j = JSON.parse(fs.readFileSync(r2(ti), 'utf8')); if (j.w && !j.dis) w += '\n' + j.w; else console.log('  (no article or a disambiguation page: ' + ti + ')'); } return books(w); }
  const j = cached(e); return j ? books(j.w) : null; };
if (cmd === 'list') { let no = [];
  for (const e of none) { const w = worksOf(e); if (!w) { no.push(e.name); continue; } console.log('\n== ' + e.name + (w.length ? '' : '   (no book named)') + '\n' + w.map((x, i) => '  ' + (i + 1) + ' ' + x).join('\n')); }
  console.log('\nNO CACHED ARTICLE: ' + no.join(' | '));
} else if (cmd === 'write') {
  const f = path.join(R, 'empire-profiles.js'); let t = fs.readFileSync(f, 'utf8'); const E = t.includes('\r\n') ? '\r\n' : '\n'; let n = 0;
  for (const l of fs.readFileSync(picksF, 'utf8').split(/\r?\n/)) {
    const [name, nums] = l.split('\t'); if (!name || name.startsWith('#') || !nums || nums.trim() === '-') continue;
    const e = none.find(x => x.name === name); if (!e) { console.log('has references or is no profile, left: ' + name); continue; }
    const w = worksOf(e) || [], list = nums.split(',').map(x => { const b = w[+x.trim() - 1]; if (!b) throw new Error(name + ': no work ' + x); return b; });
    const at = t.indexOf(E + '  ' + JSON.stringify(name) + ': {'); if (at < 0) throw new Error('not found: ' + name);
    const end = t.indexOf(E + '  }', at + 1), a = t.indexOf('references: [', at); if (a < 0 || a > end) throw new Error('no references key: ' + name);
    const b = t.indexOf(']', a); if (t.slice(a + 13, b).trim()) throw new Error('has references: ' + name);
    t = t.slice(0, a + 13) + E + list.map(x => '    ' + JSON.stringify(x)).join(',' + E) + E + '    ' + t.slice(b); n++;
  }
  new Function(t.replace(/^\s*const /gm, 'var '));
  fs.writeFileSync(f, t); console.log(n + ' profiles given references');
} else if (cmd === 'fetch') { (async () => { const sleep = ms => new Promise(r => setTimeout(r, ms));
  for (const ti of [].concat(...Object.values(SEC))) { if (fs.existsSync(r2(ti))) continue;
    const r = await fetch('https://en.wikipedia.org/w/api.php?action=parse&format=json&redirects=1&prop=wikitext|properties&page=' + encodeURIComponent(ti), { headers: { 'User-Agent': 'EpochInstitute/1.0 (the-epoch-institute.org)' } });
    if (!r.ok) { console.log(r.status + ' ' + ti + (r.headers.get('retry-after') ? ' retry-after ' + r.headers.get('retry-after') : '')); if (r.status === 429) break; await sleep(3000); continue; }
    const j = await r.json(); const c = j.parse && j.parse.wikitext ? { t: j.parse.title, w: j.parse.wikitext['*'], dis: (j.parse.properties || []).some(p => p.name === 'disambiguation') } : { t: ti, w: '' };
    fs.writeFileSync(r2(ti), JSON.stringify(c)); console.log((c.w ? c.w.length : 'NONE') + (c.dis ? ' DIS' : '') + '\t' + ti + (c.t !== ti ? ' -> ' + c.t : '')); await sleep(3000); } })();
} else console.log('usage: refs-from-wikitext.js list | write <picks.tsv>');
