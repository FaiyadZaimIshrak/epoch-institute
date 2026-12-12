// Wires the daily game "True or False?" (12 Dec 2026) into games.js and the pages that list the daily games, as
// scripts/kinds/held2/edits/add-battle-game.js did for Which Battle Is This?. Run once, in the repository's root; every
// anchor must be found exactly once. Its dealer is scripts/tools/make-true-false.js.
//   node scripts/kinds/myths1/add-truth-game.js
const fs = require('fs');
const edit = (f, pairs) => { let t = fs.readFileSync(f, 'utf8'); const eol = t.includes('\r\n') ? '\r\n' : '\n';
  for (let [a, b, all] of pairs) { a = a.replace(/\n/g, eol); b = b.replace(/\n/g, eol); const n = t.split(a).length - 1; if (all ? n < 1 : n !== 1) throw new Error(f + ': ' + n + ' x ' + a.slice(0, 70)); t = t.split(a).join(b); }
  fs.writeFileSync(f, t); console.log('ok ' + f); };
const D0 = 'd0(11, 12)';   // #1 = 12 December 2026
const GET = "function (n) { var r = G['truth-' + n]; return r && r.m ? [r.m.length >= 5 ? ones(r.m) + '/5' : 'Begun', r.m.length >= 5] : null; }";

// ── games.js: the module ────────────────────────────────────────────────────────────────────────────────────────
const MOD = `
  // ── True or False? (#truth, Dec 2026): five statements a day, the same for everyone (UTC; #1 = 12 Dec 2026), dealt by
  // scripts/tools/make-true-false.js (truth-data.js: TRUTH {d0, m: myths [name, address, verdict, kids, about], s: {id:
  // [text, 1 true / 0 false, myth, why]}, p: the days' ids}). A false statement is a myth's claim, a true one a checked
  // fact of a myth page; each answer shows the verdict, why, and the page. Kids mode deals from the myths marked for
  // children, in the browser (truth-k<n>). epoch-games truth-<n> {m: '10110', done}, truth-streak {n, last, b}.
  var Truth = (function () {
    var D = null, N = 5, QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 11, 12) / 864e5), TODAY = Math.max(1, QDAY - DAY0 + 1);
    var K = { num: 0, ids: [], i: 0, m: '', done: false, practice: false, answered: false, kid: false }, board = $('truth-board');
    function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function key(n) { return 'truth-' + (K.kid ? 'k' : '') + n; }
    function kidsDay(num) {   // Kids mode: five statements of the myths for children, the same for every child that day
      var ids = Object.keys(D.s).filter(function (id) { return D.m[D.s[id][2]][3]; }), r = rng(num * 977 + 13), out = [], seen = {};
      for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
      ids.forEach(function (id) { if (out.length < N && !seen[D.s[id][2]]) { seen[D.s[id][2]] = 1; out.push(id); } });
      return out;
    }
    function load(num, practice) {
      K.kid = kids(); K.num = num; K.practice = practice;
      K.ids = K.kid ? kidsDay(num) : D.p[(num - 1) % D.p.length];
      var sv = best(key(num)); K.m = sv && sv.m ? String(sv.m) : ''; K.done = !!(sv && sv.done); K.i = K.m.length; K.answered = false;
      $('truth-num').innerHTML = (practice ? 'Earlier: ' : 'Today: ') + 'True or False? <b>#' + num + '</b>';
      var sk = best('truth-streak'); $('truth-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Played ' + sk.n + ' days in a row' : '';
      $('truth-done').hidden = true; $('truth-done').innerHTML = '';
      if (K.done || K.i >= N) finish(true); else ask();
    }
    function dots() { return '<ol class="gm-said-dots" aria-hidden="true">' + K.ids.map(function (q, k) { return '<li class="' + (k < K.m.length ? (K.m.charAt(k) === '1' ? 'ok' : 'no') : k === K.i && !K.done ? 'now' : '') + '"></li>'; }).join('') + '</ol>'; }
    function ask() {
      var s = D.s[K.ids[K.i]], my = D.m[s[2]]; K.answered = false;
      board.innerHTML = dots() + '<figure class="gm-truth-q"><p class="gm-truth-about">' + escHtml(my[4]) + '</p><blockquote><p>' + escHtml(s[0]) + '</p></blockquote><figcaption>Statement ' + (K.i + 1) + ' of ' + N + ': true or false?</figcaption></figure>' +
        '<div class="gm-truth-opts" role="group" aria-label="True or false?"><button type="button" class="gm-truth-o is-t" data-a="1">True</button><button type="button" class="gm-truth-o is-f" data-a="0">False</button></div>' +
        '<div class="gm-said-res" aria-live="polite"></div>';
    }
    function verdict(s, my) { return s[1] ? 'True' : my[2]; }
    function pick(a) {
      if (K.answered || K.done) return; K.answered = true;
      var s = D.s[K.ids[K.i]], my = D.m[s[2]], ok = a === s[1];
      K.m += ok ? '1' : '0'; setBest(key(K.num), { m: K.m, done: false }); Sfx.play(ok ? 'good' : 'bad');
      [].forEach.call(board.querySelectorAll('.gm-truth-o'), function (b) { var v = +b.getAttribute('data-a'); b.disabled = true; if (v === s[1]) b.classList.add('is-right'); else if (v === a) b.classList.add('is-wrong'); });
      board.querySelector('.gm-said-dots').outerHTML = dots();
      board.querySelector('.gm-said-res').innerHTML = '<p class="gm-said-who"><b>' + (ok ? 'Right!' : 'Not this time.') + '</b> ' + escHtml(verdict(s, my)) + '.</p><p class="gm-truth-why">' + escHtml(s[3]) + '</p>' +
        '<p class="gm-said-acts"><a href="' + my[1] + '">' + (s[1] ? 'The page it comes from' : 'Why it is ' + verdict(s, my).toLowerCase()) + ' &rarr;</a><button type="button" class="hero-cta" data-next>' + (K.i + 1 < N ? 'Next statement &rarr;' : 'See your score') + '</button></p>';
      var nb = board.querySelector('[data-next]'); if (nb) nb.focus({ preventScroll: true });
    }
    board.addEventListener('click', function (e) {
      var b = e.target.closest('.gm-truth-o'); if (b) { pick(+b.getAttribute('data-a')); return; }
      if (e.target.closest('[data-next]')) { K.i++; if (K.i < N) { ask(); var f = board.querySelector('.gm-truth-o'); if (f) f.focus({ preventScroll: true }); } else finish(); }
    });
    function finish(again) {
      K.done = true; setBest(key(K.num), { m: K.m, done: true });
      var n = K.m.split('').filter(function (x) { return x === '1'; }).length, s = n === N ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0;
      var squares = K.m.split('').map(function (x) { return x === '1' ? '\\uD83D\\uDFE9' : '\\uD83D\\uDFE5'; }).join(''), sk = best('truth-streak') || { n: 0, last: 0 };
      if (!K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('truth-streak', sk); }
      board.innerHTML = dots() + '<ol class="gm-truth-rev">' + K.ids.map(function (id, k) { var st = D.s[id], my = D.m[st[2]];
        return '<li class="' + (K.m.charAt(k) === '1' ? 'ok' : 'no') + '"><p class="gm-truth-rq">' + escHtml(st[0]) + '</p><p class="gm-truth-rv"><b>' + escHtml(verdict(st, my)) + '</b> &middot; <a href="' + my[1] + '">' + escHtml(my[0]) + '</a></p></li>'; }).join('') + '</ol>';
      var dn = $('truth-done');
      dn.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + (n === N ? 'All five right!' : n + ' of ' + N + ' right') + '</p>' +
        '<p class="gm-daily-sq" aria-label="Your answers: ' + n + ' right">' + squares + '</p>' +
        '<p class="gm-done-s">True or False? #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 ? ' · played ' + sk.n + ' days in a row' : '')) + ' · five new statements in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '<a class="gm-share gm-six-more" href="/myths/">All the myths</a></div>' + (K.practice ? '' : newsletterPrompt('truth')) + '</div>';
      share(dn, 'Epoch True or False? #' + K.num + ': ' + n + '/' + N + '\\n' + squares, 'truth', { title: 'True or False? #' + K.num, score: n + '/' + N, unit: 'right today', stars: s, squares: K.m,
        note: sk.n > 1 && !K.practice ? 'Played ' + sk.n + ' days in a row' : '', cta: 'Five claims about the past every day', url: 'the-epoch-institute.org/games#truth' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again && n >= 4) { confetti(dn); Sfx.play('win'); }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    var pickEl = $('truth-pick');
    function options() {
      var h = '<option value="' + TODAY + '">Today&rsquo;s statements (#' + TODAY + ')</option>';
      for (var i = TODAY - 1; i >= Math.max(1, TODAY - 60); i--) h += '<option value="' + i + '">#' + i + (best('truth-' + i) && best('truth-' + i).done ? ' (played)' : '') + '</option>';
      pickEl.innerHTML = h; pickEl.parentNode.hidden = TODAY < 2;
    }
    pickEl.addEventListener('change', function () { WANT.truth = +pickEl.value; pastFirst('truth', pickEl, TODAY, load); });
    var started = false;
    return { show: function () {
      if (started) return; started = true;
      var s = document.createElement('script'); s.src = typeof TRUTH_SRC !== 'undefined' ? TRUTH_SRC : '/truth-data.js';
      s.onload = function () { D = typeof TRUTH !== 'undefined' ? TRUTH : null; if (!D || !D.p.length) { board.innerHTML = '<p class="gm-howto">The statements are on their way.</p>'; return; } options(); pastFirst('truth', pickEl, TODAY, load); };
      s.onerror = function () { board.innerHTML = '<p class="gm-howto">The statements could not be loaded. Please try again later.</p>'; };
      document.head.appendChild(s);
    }, open: function () { if (D && WANT.truth) pastFirst('truth', pickEl, TODAY, load); }, state: function () { return K; } };
  })();
  MODS.truth = Truth;
  window.epochTruth = Truth;
`;
edit('games.js', [
  ["'whose', 'battle'], ink =", "'whose', 'battle', 'truth'], ink ="],
  ["    if (g === 'lasted') return G['first-lasted']", "    if (g === 'truth') { r = G['truth-' + (kids() ? 'k' : '') + Math.max(1, dayNo(11, 12))]; return r && r.m ? ['Today: ' + ones(r.m) + '/5' + (r.m.length < 5 ? ' so far' : ''), r.m.length >= 5] : null; }\n    if (g === 'lasted') return G['first-lasted']"],
  ["  MODS.battle = BattleQ;\n  window.epochBattleQ = BattleQ;\n", "  MODS.battle = BattleQ;\n  window.epochBattleQ = BattleQ;\n" + MOD],
]);

// ── /games: the lobby card, the tab, the panel, the data's address, the count ────────────────────────────────────
const card = 'data-g="battle" data-new="2026-12-24"><span class="gm-lc-ic" aria-hidden="true">&#9876;</span><span class="gm-lc-t">Which Battle Is This?</span><span class="gm-lc-d">A battle&rsquo;s field in motion with every name taken off: how soon can you tell which it is?</span><span class="gm-lc-s">Today&rsquo;s battle is waiting</span></a></li>\n';
edit('games', [
  [card, card + '      <li><a class="gm-lc" href="#truth" data-g="truth" data-new="2027-01-12"><span class="gm-lc-ic" aria-hidden="true">&#10003;</span><span class="gm-lc-t">True or False?</span><span class="gm-lc-d">Five claims about the past: which are true and which are myths?</span><span class="gm-lc-s">Today&rsquo;s five are waiting</span></a></li>\n'],
  ['<span class="gm-tab-t">Which Battle?</span></button>\n', '<span class="gm-tab-t">Which Battle?</span></button>\n' +
    '    <button class="gm-tab" id="tab-truth" role="tab" aria-selected="false" aria-controls="game-truth" tabindex="-1"><span class="gm-tab-ic" aria-hidden="true">&#10003;</span><span class="gm-tab-t">True or False?</span></button>\n'],
  ['    <p class="gm-conn-more"><label>Play another <select id="battle-pick"></select></label></p>\n  </section>\n', '    <p class="gm-conn-more"><label>Play another <select id="battle-pick"></select></label></p>\n  </section>\n' +
    '  <section class="gm-game" id="game-truth" role="tabpanel" aria-labelledby="tab-truth" hidden>\n' +
    '    <div class="gm-head">\n' +
    '      <p class="gm-howto">Five statements about the past a day, the same for everyone. Some are true; some are popular myths from <a href="/myths/">Myths and Conspiracies</a>. Choose True or False, then read why.</p>\n' +
    '    </div>\n' +
    '    <div class="gm-stats">\n' +
    '      <span class="gm-stat" id="truth-num"></span>\n' +
    '      <span class="gm-stat gm-stat-best" id="truth-best"></span>\n' +
    '    </div>\n' +
    '    <div class="gm-board gm-said gm-truth">\n' +
    '      <div id="truth-board"></div>\n' +
    '      <div class="gm-done" id="truth-done" hidden></div>\n' +
    '    </div>\n' +
    '    <p class="gm-conn-more"><label>Play another <select id="truth-pick"></select></label></p>\n' +
    '  </section>\n'],
  ["<script>var BATTLEQ_SRC = ", "<script>var TRUTH_SRC = '/truth-data.js?v=0';</script>\n<script>var BATTLEQ_SRC = "],
  ['Nineteen games', 'Twenty games', true],
  ['games.js?v=27', 'games.js?v=28'],
]);
edit('scripts/build-pages.ps1', [
  ["k = 'Nineteen games'", "k = 'Twenty games'"],
  ["  if ($LASTEXITCODE) { throw 'Which Battle Is This?: scripts/tools/make-battle-game.js failed (above)' }\n", "  if ($LASTEXITCODE) { throw 'Which Battle Is This?: scripts/tools/make-battle-game.js failed (above)' }\n" +
    "  # True or False? (Dec 2026): five statements a day from the myths' claims and checked facts, dealt by\n" +
    "  # scripts/tools/make-true-false.js (scripts/true-false.tsv, append only); it writes truth-data.js and stamps TRUTH_SRC\n" +
    "  foreach ($tfL in (& $songExe \"$PSScriptRoot\\tools\\make-true-false.js\")) { Say $tfL }\n" +
    "  if ($LASTEXITCODE) { throw 'True or False?: scripts/tools/make-true-false.js failed (above)' }\n"],
]);
// /today: a row; My Week: a column; past games: a calendar; My Passport: the twentieth game
edit('today.js', [
  ["['Which Battle Is This?', '/games#battle', 'A battle\\u2019s field without its names', d0(10, 27), ", "['True or False?', '/games#truth', 'Five claims: true, or a myth?', " + D0 + ", " + GET + "],\n    ['Which Battle Is This?', '/games#battle', 'A battle\\u2019s field without its names', d0(10, 27), "],
]);
edit('weekly', [
  ['<th scope="col"><a href="/games#battle">Which Battle?</a></th></tr>', '<th scope="col"><a href="/games#battle">Which Battle?</a></th><th scope="col"><a href="/games#truth">True or False?</a></th></tr>'],
  ["line: 'line', whose: 'whose', battle: 'battle' }", "line: 'line', whose: 'whose', battle: 'battle', truth: 'truth' }"],
  ["t: r.w ? 'Found on clue ' + r.g.length : 'Not found', sq: r.w ? '1' : '0' }; } }];", "t: r.w ? 'Found on clue ' + r.g.length : 'Not found', sq: r.w ? '1' : '0' }; } },\n    { k: 'truth', n: 'True or False?', day0: d0(11, 12), get: function (q, num) { var r = G['truth-' + num]; if (!r || !r.m) return null; var s = (r.m.match(/1/g) || []).length; return { pts: s, max: 5, t: s + '/5' + (r.m.length < 5 ? ' so far' : ''), sq: r.m }; } }];"],
]);
edit('scripts/tools/make-past-games.js', [
  ["return [r.done ? (r.w ? 'Clue ' + r.g.length : 'Missed') : 'Begun', !!r.done]; } }];", "return [r.done ? (r.w ? 'Clue ' + r.g.length : 'Missed') : 'Begun', !!r.done]; } },\n    { k: 'truth', n: 'True or False?', s: 'Five claims: true, or a myth?', day0: d0(11, 12), get: function (q, n) { return of(G['truth-' + n], 5); } }];"],
]);
edit('passport.js', [
  ["if (/^battleq-\\d/.test(k)) played.battle = 1; });", "if (/^battleq-\\d/.test(k)) played.battle = 1; if (/^truth-k?\\d/.test(k)) played.truth = 1; });"],
  ["' of 19 played'", "' of 20 played'"],
]);
edit('passport', [['passport.js?v=17', 'passport.js?v=18']]);
console.log('wired; also: the My Week row (weekly), the past-games calendar (make-past-games.js), CSS gm-truth-*');
