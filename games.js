// games.js - the games of /games: Emblem Pairs, Order the Ages, Globe Hunt, Which Came First?, Picture Puzzle,
// Word Hunt, Guess the Year, History Connections, the History Crossword and Who Said It?. Needs shared-nav.js (initNav,
// escHtml), games-emblems.js, games-data.js and connections-data.js (built by scripts/build-pages.ps1: curated pictures
// with their years, puzzle sets, Word Hunt themes, the Connections puzzles; the crossword and the quotations load when
// their tab first opens). Bump games.js?v= in /games.
initNav('games');
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function store() { try { return JSON.parse(localStorage.getItem('epoch-games') || '{}') || {}; } catch (e) { return {}; } }
  function best(k) { return store()[k]; }
  function setBest(k, v) { try { var o = store(); o[k] = v; localStorage.setItem('epoch-games', JSON.stringify(o)); } catch (e) {} }
  function fmtTime(s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function countUp(el, to, ms) {
    if (reduce) { el.textContent = to.toLocaleString('en-GB'); return; }
    var t0 = performance.now();
    (function f(now) { var p = Math.min(1, (now - t0) / ms); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString('en-GB'); if (p < 1) requestAnimationFrame(f); })(t0);
  }
  function bump(el) { el.classList.remove('gm-bump'); void el.offsetWidth; el.classList.add('gm-bump'); }
  function stars(n) { return '<span class="gm-stars" aria-label="' + n + ' of 3 stars">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 'on' : '') + '" style="--i:' + i + '">&#9733;</i>'; }).join('') + '</span>'; }
  function confetti(host) {
    if (reduce) return;
    for (var i = 0; i < 28; i++) {
      var s = document.createElement('span'); s.className = 'gm-conf';
      s.style.setProperty('--x', ((Math.random() * 2 - 1) * 200).toFixed(0) + 'px');
      s.style.setProperty('--y', (-(70 + Math.random() * 170)).toFixed(0) + 'px');
      s.style.setProperty('--r', ((Math.random() * 2 - 1) * 540).toFixed(0) + 'deg');
      s.style.setProperty('--d', (Math.random() * 0.2).toFixed(2) + 's');
      host.appendChild(s);
      setTimeout(function (n) { return function () { if (n.parentNode) n.parentNode.removeChild(n); }; }(s), 1800);
    }
  }
  function kids() { return document.documentElement.getAttribute('data-kids') === '1'; }
  // a segmented switch (difficulty and the like), remembered per game; in Kids mode an unchosen one starts easy
  // byLevel [easy, hard]: where a level was never chosen, a reader who told the welcome they are new to history (epoch-prefs
  // lv 1) starts on the easy one and one who reads a lot of it (lv 3) on the hard one; a level they pick always wins
  function readerLevel() { try { var p = JSON.parse(localStorage.getItem('epoch-prefs')); return p && +p.lv || 0; } catch (e) { return 0; } }
  function seg(name, def, onChange, kidsDef, byLevel) {
    var box = document.querySelector('.gm-seg[data-for="' + name + '"]'), saved = best('lvl-' + name), rl = byLevel ? readerLevel() : 0;
    var val = String(saved != null ? saved : (kidsDef != null && kids() ? kidsDef : rl === 1 ? byLevel[0] : rl === 3 ? byLevel[1] : def));
    if (box.querySelectorAll('button[data-v]').length && !box.querySelector('button[data-v="' + val + '"]')) val = box.querySelector('button[data-v]').getAttribute('data-v');
    function paint() { Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === val)); }); }
    box.addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (!b || b.getAttribute('data-v') === val) return; val = b.getAttribute('data-v'); setBest('lvl-' + name, val); paint(); onChange(val); });
    paint();
    var get = function () { return val; };
    get.set = function (v) { if (v === val || !box.querySelector('button[data-v="' + v + '"]')) return false; val = v; setBest('lvl-' + name, val); paint(); onChange(val); return true; };   // e.g. #first-daily
    return get;
  }
  // a result to share: its line, the game's address and a score poster (scoreCard, shared-nav.js), drawn as the card
  // appears so the picture is ready when Share is tapped (phones: the share sheet; elsewhere a panel to save or send it)
  function shareBtn() { return '<button type="button" class="gm-share">Share your score</button>'; }
  function share(box, text, hash, card) {
    var b = box.querySelector('.gm-share'), h = hash || current;
    try { if (typeof gaEvent === 'function') gaEvent('game_finish', { game: h }); } catch (e) {}   // a finish card has appeared
    if (!b) return;
    card.kids = kids(); card.url = card.url || 'the-epoch-institute.org/games';
    var poster = typeof scoreCard === 'function' ? scoreCard(card) : null;
    b.addEventListener('click', function () { sharePoster({ text: text, url: 'https://the-epoch-institute.org/games#' + h, title: card.title, heading: 'Share your score', image: poster, file: 'epoch-' + h + '.jpg', alt: card.title + ': ' + card.score + ' ' + (card.unit || ''), btn: b }); });
  }
  function shortDates(c) { return c.dates && c.dates.length <= 12 ? c.dates : fmtYear(c.lo); }
  // the curated pictures (games-data.js): only pictures that show their subject, with years worked out by the builder
  var CARDS = (typeof GAME_CARDS !== 'undefined' ? GAME_CARDS : []).map(function (c) {
    return { slug: c[0], name: c[1], kind: c[2], lo: c[3], hi: c[4], dates: c[5], img: c[6], big: c[7], cap: c[8], kid: c[9], credit: c[10], src: c[11] };
  });
  var BYSLUG = {}; CARDS.forEach(function (c) { BYSLUG[c.slug] = c; });
  var DATED = CARDS.filter(function (c) { return c.lo != null && c.hi != null; });
  // the cultures, movements, ideologies, religions and languages of the profiles, by their first year (Which Came First?
  // "Cultures and ideas"): their own list, so the Daily Ten and Order the Ages keep to the pictures of the encyclopedia
  var IDEAS = (typeof GAME_IDEAS !== 'undefined' ? GAME_IDEAS : []).map(function (c) {
    return { slug: 'p' + c[0], url: c[0], name: c[1], kind: c[2], lo: c[3], hi: c[3], dates: c[4], img: c[5], credit: c[6], src: c[7], kid: c[8] };
  });
  // Longer or shorter (a mode of Which Came First?, Nov 2026): the ended states and empires with a profile and an emblem,
  // by how long they lasted (GAME_SPANS [profile address, name, first year, last year, emblem]; no year 0)
  var SPANS = (typeof GAME_SPANS !== 'undefined' ? GAME_SPANS : []).map(function (c) {
    return { slug: 's' + c[0], url: c[0], name: c[1], kind: /Empire|Caliphate|Khanate|Khaganate|Sultanate/.test(c[1]) ? 'Empire' : 'State', lo: c[2], hi: c[3], dur: c[3] - c[2] - (c[2] < 0 && c[3] > 0 ? 1 : 0),
      dates: fmtYear(c[2]) + ' – ' + fmtYear(c[3]), img: c[4], kid: 1 };
  });
  function fmtYear(y) { y = Math.round(y); var a = Math.abs(y) || 1, s = a >= 10000 ? a.toLocaleString('en-GB') : String(a); return s + (y < 0 ? ' BCE' : ' CE'); }
  function credit(c) {
    return '';   // pictures are credited on /credits/ (6 Dec 2026)
  }
  function entryLink(c, text) { return '<a href="' + (c.url ? escHtml(c.url) : '/encyclopedia/' + encodeURIComponent(c.slug)) + '">' + (text || escHtml(c.name)) + '</a>'; }

  // ── sounds: tiny tones made on the spot (no files); on by default only in Kids mode ──────────────────────────────
  // A page may start sound only inside a tap, and the in-app browsers of Instagram, Facebook and Messenger hold to
  // that strictly (a tone played by a timer after a flip stayed silent there): the first touch, click or key of the
  // page wakes the audio with a silent sample, and so does the next one after the phone suspended it (a call, the app
  // in the background). On iPhones Web Audio also followed the ring/silent switch: "playback" (navigator.audioSession,
  // iOS 16.4+, in-app browsers too) makes it sound like a video does.
  var Sfx = (function () {
    var AC = window.AudioContext || window.webkitAudioContext, ac = null, saved = best('sound'), on = saved != null ? !!saved : kids(), btn = $('gm-sound');
    var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    function paint() { if (!btn) return; btn.setAttribute('aria-pressed', String(on)); btn.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'; }
    function session(type) { try { if (navigator.audioSession && navigator.audioSession.type !== type) navigator.audioSession.type = type; } catch (e) {} }
    function wake() {   // call inside a user gesture: make or resume the context and play one silent sample
      if (!on || !AC) return;
      try {
        session('playback');
        if (!ac) ac = new AC();
        if (ac.state !== 'running') { var r = ac.resume(); if (r && r.catch) r.catch(function () {}); }
        var s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, ac.sampleRate); s.connect(ac.destination); s.start(0);
      } catch (e) {}
    }
    ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (t) {
      document.addEventListener(t, function () { if (on && (!ac || ac.state !== 'running')) { wake(); if ($('gm-sound-hint')) setTimeout(hint, 400); } }, true);
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && on && ac && ac.state !== 'running') { try { ac.resume().catch(function () {}); } catch (e) {} } });
    // a word under the switch when the sound cannot be heard: a browser that keeps the page quiet, an older iPhone on silent
    function hint() {
      var h = $('gm-sound-hint'), msg = '';
      var ia = window.EPOCH_INAPP, who = ia ? ia.name.charAt(0).toUpperCase() + ia.name.slice(1) : 'This browser';
      if (on && (!AC || (ac && ac.state !== 'running'))) msg = who + ' is keeping the page quiet. Tap a game once more, or open the page in ' + (IOS ? 'Safari' : 'Chrome') + ' to hear the sounds.';
      else if (on && IOS && !navigator.audioSession) msg = 'Hear nothing? Check that the iPhone’s ring/silent switch is not on silent.';
      if (!h) { if (!msg || !btn) return; h = document.createElement('p'); h.id = 'gm-sound-hint'; h.className = 'gm-sound-hint'; h.setAttribute('role', 'status'); btn.parentNode.insertBefore(h, btn.nextSibling); }
      h.textContent = msg; h.hidden = !msg;
    }
    function tone(f, at, dur, type, vol) {
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    var SONGS = {
      tap: [[660, 0, 0.07, 'triangle', 0.07]],
      good: [[660, 0, 0.12, 'triangle'], [880, 0.09, 0.18, 'triangle']],
      bad: [[220, 0, 0.18, 'sawtooth', 0.05], [180, 0.12, 0.22, 'sawtooth', 0.05]],
      win: [[523, 0, 0.14, 'triangle'], [659, 0.12, 0.14, 'triangle'], [784, 0.24, 0.14, 'triangle'], [1047, 0.36, 0.32, 'triangle']]
    };
    function play(name) {
      if (!on || !SONGS[name] || !AC) return;
      try {
        if (!ac) { session('playback'); ac = new AC(); }
        if (ac.state !== 'running') { var r = ac.resume(); if (r && r.catch) r.catch(function () {}); }
        SONGS[name].forEach(function (n) { tone(n[0], n[1], n[2], n[3], n[4]); });
      } catch (e) {}
    }
    if (btn) btn.addEventListener('click', function () {
      on = !on; setBest('sound', on); paint();
      if (on) { wake(); play('good'); setTimeout(hint, 700); } else { session('auto'); hint(); }
    });
    paint();
    return { play: play };
  })();

  // ── tabs: a sliding marker, an animated change of game, arrow keys, #pairs ... #year (#words-egypt picks a theme) ──
  var GAMES = ['pairs', 'order', 'ranks', 'hunt', 'first', 'puzzle', 'words', 'year', 'conn', 'cross', 'said', 'songq', 'six', 'line', 'cipher', 'whose', 'battle', 'truth'], ink = document.querySelector('.gm-tab-ink'), current = null, MODS = {};
  function moveInk(btn) { ink.style.width = btn.offsetWidth + 'px'; ink.style.height = btn.offsetHeight + 'px'; ink.style.transform = 'translate(' + btn.offsetLeft + 'px,' + btn.offsetTop + 'px)'; }
  // The lobby (Nov 2026): /games opens on a card for every game (a bar of fourteen tabs hid most of them on phones, and a new
  // game was not found); a card, a tab or an address with a game's name opens it, "All games" and Back return here.
  var PAGE = $('main'), started0 = false, QD = Math.floor(Date.now() / 864e5);
  // A past puzzle asked for by its number (/games#conn-12, from /past-games): WANT[game] holds it until the game's data
  // is there. pastFirst deals it (or today's): an earlier puzzle is kept under its own number like today's, so the
  // archive can show it as played, but only today's counts for a run of days.
  var WANT = {}, EARLIER = {};   // EARLIER[game]: today's number while an earlier puzzle is on the board
  function pastFirst(g, pick, today, load) {
    var n = WANT[g]; delete WANT[g]; n = n ? Math.max(1, Math.min(today, n)) : today; EARLIER[g] = n !== today ? today : 0;
    if (pick && n === today) pick.value = String(today);
    if (pick && n !== today) { if (!pick.querySelector('option[value="' + n + '"]')) pick.insertAdjacentHTML('beforeend', '<option value="' + n + '">#' + n + '</option>'); pick.value = String(n); }
    load(n, n !== today);
  }
  function dayNo(m, d) { return QD - Math.floor(Date.UTC(2026, m, d) / 864e5) + 1; }
  function ones(m) { return (String(m).match(/1/g) || []).length; }
  function cardStatus(g, G) {   // [line, done] from the games' own records (epoch-games), as /weekly reads them
    var r;
    if (g === 'first') { r = G['daily-' + QD]; return r && r.m ? ['Daily Ten: ' + ones(r.m) + '/10' + (r.m.length < 10 ? ' so far' : ''), r.m.length >= 10] : null; }
    if (g === 'conn') { r = G['conn-' + dayNo(9, 26)]; return r ? [r.done ? ((r.s || []).length === 4 ? 'Solved today' : 'Played today: ' + (r.s || []).length + ' of 4 groups') : 'In progress', !!r.done] : null; }
    if (g === 'cross') { r = G['cw-' + dayNo(9, 27)]; return r ? [r.gave ? 'Answers shown today' : r.done ? 'Solved today' : 'In progress', !!(r.done || r.gave)] : null; }
    if (g === 'said') { r = G['said-' + dayNo(9, 28)]; return r && r.m ? ['Today: ' + ones(r.m) + '/5' + (r.m.length < 5 ? ' so far' : ''), r.m.length >= 5] : null; }
    if (g === 'songq') { r = G['songq-' + (kids() ? 'k' : '') + dayNo(10, 3)]; return r && r.m ? ['Today: ' + ones(r.m) + '/5' + (r.m.length < 5 ? ' so far' : ''), r.m.length >= 5] : null; }
    if (g === 'six') { r = G['sixd-' + dayNo(10, 6)]; return r ? [r.gave ? 'Route shown today' : r.done ? 'Solved today in ' + r.c + ' clicks' : 'In progress', !!(r.done || r.gave)] : null; }
    if (g === 'line') { r = G['line-' + Math.max(1, dayNo(10, 15))]; return r && r.m ? ['Today: ' + ones(r.m) + '/5' + (r.m.length < 5 ? ' so far' : ''), r.m.length >= 5] : null; }
    if (g === 'cipher') { r = G['cipher-' + Math.max(1, dayNo(10, 14))]; return r ? [r.gave ? 'Answer shown today' : r.done ? 'Solved today' : 'In progress', !!(r.done || r.gave)] : null; }
    if (g === 'whose') { r = G['whose-' + Math.max(1, dayNo(10, 24))]; return r && r.g && r.g.length ? [r.done ? (r.w ? 'Found today on clue ' + r.g.length : 'Not found today') : 'In progress', !!r.done] : null; }
    if (g === 'battle') { r = G['battleq-' + Math.max(1, dayNo(10, 27))]; return r && r.g && r.g.length ? [r.done ? (r.w ? 'Found today on clue ' + r.g.length : 'Not found today') : 'In progress', !!r.done] : null; }
    if (g === 'truth') { r = G['truth-' + (kids() ? 'k' : '') + Math.max(1, dayNo(11, 12))]; return r && r.m ? ['Today: ' + ones(r.m) + '/5' + (r.m.length < 5 ? ' so far' : ''), r.m.length >= 5] : null; }
    if (g === 'lasted') return G['first-lasted'] ? ['Your best: ' + G['first-lasted'] + ' in a row', false] : null;
    if (g === 'born') return G['hunt-born'] ? ['Your best: ' + G['hunt-born'] + ' of 500', false] : null;
    return null;
  }
  function paintLobby() {
    var G = store();
    Array.prototype.forEach.call(document.querySelectorAll('.gm-lc'), function (a) {
      var s = cardStatus(a.getAttribute('data-g'), G), el = a.querySelector('.gm-lc-s'), nw = a.getAttribute('data-new');
      if (el.getAttribute('data-0') == null) el.setAttribute('data-0', el.textContent);
      el.textContent = s ? s[0] : el.getAttribute('data-0'); a.classList.toggle('is-done', !!(s && s[1]));
      a.classList.toggle('is-new', !!nw && Date.now() < Date.parse(nw));
    });
  }
  function showLobby(push) {
    PAGE.classList.add('is-lobby'); current = null;
    GAMES.forEach(function (o) { $('game-' + o).hidden = true; });
    if (push) { try { history.pushState(null, '', location.pathname + location.search); } catch (e) {} window.scrollTo(0, 0); }
    paintLobby();
  }
  function openHash() {   // the address names a game (#words-egypt, #first-lasted), else the lobby
    var h = location.hash.slice(1).split('-'), sub = h.slice(1).join('-');
    if (GAMES.indexOf(h[0]) < 0) { showLobby(false); return; }
    var past = /^(daily-)?(\d{1,4})$/.exec(sub);   // a past puzzle by its number
    if (past) { WANT[h[0]] = +past[2]; sub = past[1] ? 'daily' : ''; }
    else if (!sub && EARLIER[h[0]]) WANT[h[0]] = EARLIER[h[0]];   // the plain address leaves an earlier puzzle for today's
    if (!sub) Object.keys(MODE_TABS).forEach(function (k) { if (MODE_TABS[k][0] === h[0] && MODE_TABS[k][1]()) sub = MODE_TABS[k][2]; });   // the plain address leaves Longer or Shorter? or Born Where?
    showGame(h[0], false, sub);
    if (WANT[h[0]] && MODS[h[0]] && MODS[h[0]].open) MODS[h[0]].open();   // the game was open already, or its data is in: deal the number now
    markTab();
  }
  $('gm-back').addEventListener('click', function () { showLobby(true); });
  function showGame(g, focus, sub) {
    if (GAMES.indexOf(g) < 0) g = 'pairs';
    var wasLobby = PAGE.classList.contains('is-lobby'); PAGE.classList.remove('is-lobby');
    if (wasLobby && started0) { var bk = $('gm-back'); if (bk.scrollIntoView) bk.scrollIntoView({ block: 'start', behavior: 'instant' }); }   // a card far down the list: the game opens at its top
    if (g === current) { if (sub && MODS[g] && MODS[g].sub) MODS[g].sub(sub); return; }
    current = g;
    GAMES.forEach(function (o) {
      var t = $('tab-' + o), p = $('game-' + o), on = o === g;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      if (on) { p.hidden = false; p.classList.remove('gm-enter'); void p.offsetWidth; p.classList.add('gm-enter'); } else p.hidden = true;
    });
    var tb = $('tab-' + g); moveInk(tb); if (tb.scrollIntoView && tb.parentNode.scrollWidth > tb.parentNode.clientWidth) tb.parentNode.scrollTo({ left: tb.offsetLeft - (tb.parentNode.clientWidth - tb.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    if (focus) tb.focus();
    try { history.replaceState(null, '', '#' + g + (sub ? '-' + sub : '')); localStorage.setItem('epoch-games-tab', g); } catch (e) {}
    if (g === 'hunt') { Hunt.start(); Hunt.refresh(); }
    if (MODS[g] && MODS[g].show) MODS[g].show(sub);
    markTab(focus);
  }
  // "Longer or Shorter?" has a tab of its own, though it is a mode of Which Came First? (tab-lasted opens game-first in
  // that mode; a mode among six buttons inside another game was not found). The marked tab follows the mode.
  // Born Where? likewise is Globe Hunt's third pool with tab-born. MODE_TABS: tab -> [its game, is the mode on?, the
  // game's own mode to go back to].
  var TABS = GAMES.slice(); TABS.splice(GAMES.indexOf('first') + 1, 0, 'lasted'); TABS.splice(TABS.indexOf('hunt') + 1, 0, 'born');
  function isLasted() { return !!(MODS.first && MODS.first.lasted && MODS.first.lasted()); }
  var MODE_TABS = { lasted: ['first', isLasted, 'daily'], born: ['hunt', function () { return Hunt.born(); }, 'famous'] };
  function tabNow() { for (var k in MODE_TABS) { if (current === MODE_TABS[k][0] && MODE_TABS[k][1]()) return k; } return current; }
  function markTab(focus) {
    if (!current) return; var on = tabNow(), tb = $('tab-' + on), host = false;
    Object.keys(MODE_TABS).forEach(function (k) {
      var m = MODE_TABS[k], l = $('tab-' + k); l.setAttribute('aria-selected', String(on === k)); l.tabIndex = on === k ? 0 : -1;
      if (current === m[0]) { host = true; var f = $('tab-' + m[0]); f.setAttribute('aria-selected', String(on === m[0])); f.tabIndex = on === m[0] ? 0 : -1; }
    });
    moveInk(tb); if (focus) tb.focus();
    if (host) {
      if (tb.parentNode.scrollWidth > tb.parentNode.clientWidth) tb.parentNode.scrollTo({ left: tb.offsetLeft - (tb.parentNode.clientWidth - tb.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      try { history.replaceState(null, '', '#' + (MODE_TABS[on] ? MODE_TABS[on][0] + '-' + on : on)); } catch (e) {}
    }
  }
  function openTab(id, focus) {
    if (MODE_TABS[id]) showGame(MODE_TABS[id][0], focus, id);
    else { var back; Object.keys(MODE_TABS).forEach(function (k) { if (MODE_TABS[k][0] === id && MODE_TABS[k][1]()) back = MODE_TABS[k][2]; }); showGame(id, focus, back); }   // the plain tab leaves the mode
    markTab(focus);
  }
  TABS.forEach(function (g, i) {
    var t = $('tab-' + g);
    t.addEventListener('click', function () { openTab(g); });
    t.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (k) { e.preventDefault(); openTab(TABS[(i + k + TABS.length) % TABS.length], true); }
    });
  });
  window.addEventListener('resize', function () { if (current) moveInk($('tab-' + tabNow())); });
  // the tabs' widths change when the fonts arrive: until Nov 2026 the marker then stood a few pixels off its tab on phones
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (current) moveInk($('tab-' + tabNow())); });
  window.addEventListener('hashchange', openHash);

  // ── Emblem Pairs ─────────────────────────────────────────────────────────────
  var EM = typeof GAME_EMBLEMS !== 'undefined' ? GAME_EMBLEMS : [];
  var CL = {};
  (typeof GAME_EMBLEM_CLASH !== 'undefined' ? GAME_EMBLEM_CLASH : []).forEach(function (p) { (CL[p[0]] = CL[p[0]] || {})[p[1]] = 1; (CL[p[1]] = CL[p[1]] || {})[p[0]] = 1; });
  function dealEmblems(n) {   // n emblems, never two that look alike
    var idx = shuffle(EM.map(function (_, i) { return i; })), pick = [];
    for (var k = 0; k < idx.length && pick.length < n; k++) { var i = idx[k]; if (pick.every(function (j) { return !(CL[i] && CL[i][j]); })) pick.push(i); }
    return pick.map(function (i) { return EM[i]; });
  }
  // P.id is the round: a timer left over from an earlier round (a new round started mid-flip) does nothing
  var P = { id: 0, flips: 0, open: [], lock: false, left: 0, t0: 0, timer: null, n: 8 };
  var pairsLevel = seg('pairs', 8, function () { newPairs(); }, 6, [6, 10]);
  function newPairs() {
    P.id++; P.n = +pairsLevel(); P.flips = 0; P.open = []; P.lock = false; P.left = P.n; P.t0 = 0; clearInterval(P.timer); P.timer = null;
    $('pairs-flips').textContent = '0'; $('pairs-flips-l').textContent = 'flips'; $('pairs-time').textContent = '0:00'; $('pairs-done').hidden = true; $('pairs-live').textContent = '';
    var b = best('pairs' + P.n); $('pairs-best').textContent = b ? 'Best ' + b.f + ' flips · ' + fmtTime(b.t) : '';
    var names = dealEmblems(P.n), cards = shuffle(names.concat(names)), grid = $('pairs-grid');
    grid.style.setProperty('--cols', P.n === 10 ? 5 : 4);
    grid.innerHTML = cards.map(function (n, i) {
      return '<button type="button" class="gm-card" data-n="' + escHtml(n) + '" aria-label="Card ' + (i + 1) + ', face down" style="--d:' + (reduce ? 0 : i * 32) + 'ms">' +
        '<span class="gm-card-in"><span class="gm-face gm-back" aria-hidden="true"><span class="gm-back-mark">&#10022;</span></span>' +
        '<span class="gm-face gm-front"><img src="/logos/thumbs/' + encodeURIComponent(n) + '.png" alt="" draggable="false"><i>' + escHtml(n) + '</i></span></span></button>';
    }).join('');
  }
  $('pairs-grid').addEventListener('click', function (e) {
    var el = e.target.closest('.gm-card');
    if (!el || P.lock || el.classList.contains('is-up') || el.classList.contains('is-done')) return;
    if (!P.t0) { P.t0 = Date.now(); P.timer = setInterval(function () { $('pairs-time').textContent = fmtTime(Math.floor((Date.now() - P.t0) / 1000)); }, 1000); }
    el.classList.add('is-up'); el.setAttribute('aria-label', el.getAttribute('data-n')); Sfx.play('tap');
    P.open.push(el);
    if (P.open.length < 2) return;
    P.flips++; $('pairs-flips').textContent = P.flips; $('pairs-flips-l').textContent = P.flips === 1 ? 'flip' : 'flips'; bump($('pairs-flips'));
    var a = P.open[0], c = P.open[1], id = P.id; P.open = []; P.lock = true;
    if (a.getAttribute('data-n') === c.getAttribute('data-n')) {
      setTimeout(function () {
        if (id !== P.id) return;
        a.classList.add('is-done'); c.classList.add('is-done'); P.lock = false; P.left--; Sfx.play('good');
        $('pairs-live').textContent = 'Pair found: ' + a.getAttribute('data-n') + '.';
        if (!P.left) setTimeout(function () { if (id === P.id) pairsWin(); }, reduce ? 0 : 450);
      }, reduce ? 0 : 420);
    } else {
      setTimeout(function () { if (id !== P.id) return; a.classList.add('is-miss'); c.classList.add('is-miss'); }, reduce ? 0 : 560);
      setTimeout(function () { if (id !== P.id) return; [a, c].forEach(function (x) { x.classList.remove('is-up', 'is-miss'); x.setAttribute('aria-label', 'Card face down'); }); P.lock = false; }, reduce ? 350 : 1100);
    }
  });
  function pairsWin() {
    clearInterval(P.timer); Sfx.play('win');
    var t = Math.max(1, Math.floor((Date.now() - P.t0) / 1000)), s = P.flips <= Math.ceil(P.n * 1.4) ? 3 : P.flips <= P.n * 2 ? 2 : 1;
    var b = best('pairs' + P.n), isBest = !b || P.flips < b.f || (P.flips === b.f && t < b.t);
    if (isBest) { setBest('pairs' + P.n, { f: P.flips, t: t }); $('pairs-best').textContent = 'Best ' + P.flips + ' flips · ' + fmtTime(t); }
    var d = $('pairs-done');
    d.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">All ' + P.n + ' pairs found</p><p class="gm-done-s">' + P.flips + ' flips · ' + fmtTime(t) + '</p>' +
      (isBest ? '<p class="gm-newbest">New best!</p>' : '') + '<div class="gm-done-row">' + shareBtn() + '<button type="button" class="hero-cta gm-done-btn">Play again</button></div></div>';
    var found = []; Array.prototype.forEach.call($('pairs-grid').querySelectorAll('.gm-card'), function (c) { var n = c.getAttribute('data-n'); if (found.indexOf(n) < 0) found.push(n); });
    share(d, 'Emblem Pairs: all ' + P.n + ' pairs in ' + P.flips + ' flips at The Epoch Institute', 'pairs', { title: 'Emblem Pairs', score: String(P.flips), unit: 'flips to match all ' + P.n + ' pairs', stars: s,
      emblems: found.map(function (n) { return '/logos/thumbs/' + encodeURIComponent(n) + '.png'; }), note: fmtTime(t) + (isBest ? ' · a new best' : '') });
    d.hidden = false; confetti(d);
    d.querySelector('.gm-done-btn').addEventListener('click', newPairs);
    d.querySelector('.gm-done-btn').focus({ preventScroll: true });
    $('pairs-live').textContent = 'All pairs found in ' + P.flips + ' flips.';
  }
  $('pairs-new').addEventListener('click', newPairs);
  newPairs();

  // ── Order the Ages and Order the Ranks: one board ────────────────────────────
  // put cards in order: drag one by its grip (the others slide out of its way), use the arrows, or tap two cards to
  // swap them; each change glides (FLIP). A check marks every card right or wrong, one after another. G: { pre (the
  // ids: <pre>-list, -checks, -check, -done), key, label, img, reveal (shown on the card once solved), rank (the order
  // to reach, ascending), onWin(S) }. Returns the board's state, with deal(items) and render(deal).
  function orderBoard(G) {
    var S = { id: 0, items: [], sel: null, checks: 0, done: false }, list = $(G.pre + '-list'), drag = null;
    function render(deal) {
      list.classList.toggle('is-solved', S.done);
      list.innerHTML = S.items.map(function (e, i) {
        return '<li class="gm-orow' + (S.done ? ' is-right' : '') + (deal && !reduce ? ' is-deal' : '') + '" data-k="' + escHtml(G.key(e)) + '" style="--d:' + (reduce ? 0 : i * (S.done ? 130 : 60)) + 'ms">' +
          '<button type="button" class="gm-ocard" data-i="' + i + '" aria-label="' + escHtml(G.label(e)) + ', position ' + (i + 1) + ' of ' + S.items.length + '"' + (S.done ? ' disabled' : '') + '>' +
          (G.img(e) ? '<img src="' + escHtml(G.img(e)) + '" alt="" draggable="false">' : '<span class="gm-oph">' + (i + 1) + '</span>') +
          '<span class="gm-on">' + escHtml(G.label(e)) + (S.done && G.reveal(e) ? '<span class="gm-oy">' + escHtml(G.reveal(e)) + '</span>' : '') + '</span></button>' +
          (S.done ? '' : '<span class="gm-omove"><button type="button" data-mv="-1" data-i="' + i + '" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>&#9650;</button><button type="button" data-mv="1" data-i="' + i + '" aria-label="Move down"' + (i === S.items.length - 1 ? ' disabled' : '') + '>&#9660;</button></span><span class="gm-grip" data-i="' + i + '" title="Drag to move" aria-hidden="true">&#10303;</span>') +
          '</li>';
      }).join('');
    }
    // re-render with every card gliding from where it was to where it now is (FLIP)
    function flipRender(mutate) {
      var first = {};
      Array.prototype.forEach.call(list.children, function (r) { first[r.getAttribute('data-k')] = r.getBoundingClientRect().top; });
      mutate(); render(false);
      if (reduce) return;
      Array.prototype.forEach.call(list.children, function (r) {
        var f = first[r.getAttribute('data-k')]; if (f == null) return;
        var dy = f - r.getBoundingClientRect().top; if (!dy) return;
        r.style.transition = 'none'; r.style.transform = 'translateY(' + dy + 'px)';
        requestAnimationFrame(function () { requestAnimationFrame(function () { r.style.transition = ''; r.style.transform = ''; }); });
      });
    }
    function moveItem(from, to, focusMv) {
      if (S.done || to < 0 || to >= S.items.length || from === to) return;
      S.sel = null;
      flipRender(function () { var it = S.items.splice(from, 1)[0]; S.items.splice(to, 0, it); });
      if (focusMv) { var b = list.querySelector('[data-mv="' + focusMv + '"][data-i="' + to + '"]'); if (b && !b.disabled) b.focus(); else { var c = list.querySelector('.gm-ocard[data-i="' + to + '"]'); if (c) c.focus(); } }
    }
    list.addEventListener('click', function (e) {
      var mv = e.target.closest('[data-mv]');
      if (mv) { var i = +mv.getAttribute('data-i'), d = +mv.getAttribute('data-mv'); moveItem(i, i + d, d); return; }
      var card = e.target.closest('.gm-ocard'); if (!card || S.done) return;
      var j = +card.getAttribute('data-i'), rows = list.children;
      if (S.sel === null) { S.sel = j; rows[j].classList.add('is-sel'); return; }
      if (S.sel === j) { S.sel = null; rows[j].classList.remove('is-sel'); return; }
      var a = S.sel; S.sel = null;
      flipRender(function () { var t = S.items[a]; S.items[a] = S.items[j]; S.items[j] = t; });
    });
    // drag by the handle: the card follows the pointer and the others slide out of its way
    list.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('.gm-grip'); if (!g || S.done) return;
      e.preventDefault();
      var rows = Array.prototype.slice.call(list.children), i = +g.getAttribute('data-i');
      var rects = rows.map(function (r) { return r.getBoundingClientRect(); });
      drag = { i: i, to: i, row: rows[i], rows: rows, rects: rects, y0: e.clientY, id: e.pointerId, slot: rects.length > 1 ? rects[1].top - rects[0].top : rects[0].height };
      try { g.setPointerCapture(e.pointerId); } catch (err) {}
      drag.row.classList.add('is-drag');
    });
    list.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dy = e.clientY - drag.y0, r0 = drag.rects[drag.i], c = r0.top + r0.height / 2 + dy, to = drag.i;
      drag.rects.forEach(function (r, k) { var mid = r.top + r.height / 2; if (k < drag.i && c < mid) to = Math.min(to, k); if (k > drag.i && c > mid) to = Math.max(to, k); });
      drag.to = to;
      drag.row.style.transform = 'translateY(' + dy + 'px)';
      drag.rows.forEach(function (r, k) {
        if (k === drag.i) return;
        var s = (drag.i < to && k > drag.i && k <= to) ? -drag.slot : (drag.i > to && k >= to && k < drag.i) ? drag.slot : 0;
        r.style.transform = s ? 'translateY(' + s + 'px)' : '';
      });
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null; d.row.classList.remove('is-drag');
      if (d.to === d.i) { d.rows.forEach(function (r) { r.style.transform = ''; }); return; }
      S.sel = null;
      flipRender(function () { var it = S.items.splice(d.i, 1)[0]; S.items.splice(d.to, 0, it); });
    }
    list.addEventListener('pointerup', endDrag);
    list.addEventListener('pointercancel', endDrag);
    $(G.pre + '-check').addEventListener('click', function () {
      if (S.done) return;
      S.checks++; $(G.pre + '-checks').textContent = S.checks; bump($(G.pre + '-checks'));
      var sorted = S.items.slice().sort(function (a, b) { return G.rank(a) - G.rank(b); }), all = true, rows = list.children, id = S.id;
      S.items.forEach(function (it, i) {
        var ok = G.rank(it) === G.rank(sorted[i]); if (!ok) all = false;
        var r = rows[i]; r.classList.remove('is-right', 'is-wrong', 'is-sel');
        setTimeout(function () { if (id === S.id) r.classList.add(ok ? 'is-right' : 'is-wrong'); }, reduce ? 0 : i * 110);
      });
      S.sel = null; Sfx.play(all ? 'good' : 'bad');
      if (all) { $(G.pre + '-check').disabled = true; setTimeout(function () { if (id === S.id) { S.done = true; render(false); $(G.pre + '-check').hidden = true; Sfx.play('win'); G.onWin(S); } }, reduce ? 0 : S.items.length * 110 + 300); }
    });
    S.deal = function (items) {
      S.id++; S.items = items; S.sel = null; S.checks = 0; S.done = false; drag = null;
      $(G.pre + '-checks').textContent = '0'; $(G.pre + '-done').hidden = true; $(G.pre + '-check').disabled = false; $(G.pre + '-check').hidden = false;
      render(true);
    };
    S.render = render;
    return S;
  }

  // ── Order the Ages ───────────────────────────────────────────────────────────
  // cards from the curated pictures, ordered by the year the builder worked out (an event's first year, a person's
  // birth); the cards of a round lie far enough apart to tell (more cards: closer together)
  function yearOf(e) { return e.lo; }
  var O = orderBoard({ pre: 'order', key: function (e) { return e.slug; }, label: function (e) { return e.name; }, img: function (e) { return e.img; }, reveal: function (e) { return e.dates; }, rank: yearOf, onWin: orderWin });
  var orderLevel = seg('order', 5, function () { newOrder(); }, 4, [4, 6]);
  function newOrder() {
    var n = +orderLevel(), gap = n <= 4 ? 150 : n === 5 ? 80 : 40, pool = shuffle(DATED.filter(function (c) { return !kids() || c.kid; })), pick = [];
    for (var i = 0; i < pool.length && pick.length < n; i++) { if (pick.every(function (p) { return Math.abs(p.lo - pool[i].lo) >= gap; })) pick.push(pool[i]); }
    var b = best('order' + n); $('order-best').textContent = b ? 'Best ' + b + (b === 1 ? ' check' : ' checks') : '';
    O.deal(shuffle(pick));
  }
  function orderWin() {
    var n = O.items.length, s = O.checks === 1 ? 3 : O.checks === 2 ? 2 : 1, b = best('order' + n), isBest = !b || O.checks < b;
    if (isBest) { setBest('order' + n, O.checks); $('order-best').textContent = 'Best ' + O.checks + (O.checks === 1 ? ' check' : ' checks'); }
    var d = $('order-done');
    d.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + (O.checks === 1 ? 'Right first time!' : 'In order after ' + O.checks + ' checks') + '</p>' +
      (isBest ? '<p class="gm-newbest">New best!</p>' : '') + '<div class="gm-done-row">' + shareBtn() + '<button type="button" class="hero-cta gm-done-btn">Next round</button></div></div>';
    share(d, 'Order the Ages: ' + (O.checks === 1 ? 'right first time' : 'in order after ' + O.checks + ' checks') + ' at The Epoch Institute', 'order', { title: 'Order the Ages', score: n + '/' + n,
      unit: O.checks === 1 ? 'in order, right first time' : 'in order after ' + O.checks + ' checks', stars: s, pics: O.items.map(function (e) { return { src: e.img, label: e.name, sub: shortDates(e) }; }) });
    d.hidden = false; confetti(d);
    d.querySelector('.gm-done-btn').addEventListener('click', function () { newOrder(); $('order-list').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); });
  }
  $('order-new').addEventListener('click', newOrder);
  newOrder();

  // ── Order the Ranks ──────────────────────────────────────────────────────────
  // a society's ranks, highest first (ranks-data.js, from the social ladders: only the ranks whose place the sources
  // agree on, one per level; loaded when the tab first opens). Easy, Medium, Hard = 4, 5, 6 ranks of one society; a
  // society that has too few for the level sits it out, and no society comes twice in a row. In Kids mode only the
  // ladders written for children, and each rank's line for young readers when solved.
  var RK = { all: null, loading: false, last: null, soc: null };
  var R = orderBoard({ pre: 'ranks', key: function (t) { return String(t[6]); }, label: function (t) { return t[0]; }, img: function (t) { return t[5]; }, reveal: function (t) { return t[1]; }, rank: function (t) { return t[2]; }, onWin: ranksWin });
  var ranksLevel = seg('ranks', 5, function () { newRanks(); }, 4, [4, 6]);
  function ranksLoad(then) {
    if (RK.all) return then();
    if (RK.loading) return;
    RK.loading = true; $('ranks-soc').textContent = 'Loading the ladders…';
    var s = document.createElement('script'); s.src = typeof RANKS_SRC !== 'undefined' ? RANKS_SRC : '/ranks-data.js';
    s.onload = function () { RK.all = window.GAME_RANKS || []; RK.loading = false; then(); };
    s.onerror = function () { RK.loading = false; $('ranks-soc').textContent = 'The ladders could not load. Check your connection and try again.'; };
    document.head.appendChild(s);
  }
  function newRanks() {
    ranksLoad(function () {
      var n = +ranksLevel(), pool = RK.all.filter(function (x) { return x[4].length >= n && (!kids() || x[3]) && x[0] !== RK.last; });
      if (!pool.length) pool = RK.all.filter(function (x) { return x[4].length >= n; });
      if (!pool.length) return;
      var so = pool[Math.floor(Math.random() * pool.length)], pick = shuffle(so[4].slice()).slice(0, n), deal = shuffle(pick.slice());
      for (var k = 0; k < 6 && deal.every(function (t, i) { return i === 0 || deal[i - 1][2] < t[2]; }); k++) deal = shuffle(pick.slice());   // never dealt in order
      RK.last = so[0]; RK.soc = so;
      $('ranks-soc').innerHTML = '<a href="/societies/' + escHtml(so[0]) + '">' + escHtml(so[2]) + '</a>';
      var b = best('ranks' + n); $('ranks-best').textContent = b ? 'Best ' + b + (b === 1 ? ' check' : ' checks') : '';
      R.deal(deal);
    });
  }
  // the pictures' credits (ranks-data.js: author and licence, the Commons page), one line a rank
  function rkCredits(items) {
    var l = items.filter(function (t) { return t[7]; }).map(function (t) { return '<b>' + escHtml(t[0]) + '</b>: ' + escHtml(t[7]) + (t[8] ? ' &middot; <a href="' + escHtml(t[8]) + '" target="_blank" rel="noopener">Wikimedia Commons</a>' : ''); });
    return '';   // credited on /credits/ladders
  }
  function ranksWin() {
    var so = RK.soc, n = R.items.length, s = R.checks === 1 ? 3 : R.checks === 2 ? 2 : 1, b = best('ranks' + n), isBest = !b || R.checks < b;
    if (isBest) { setBest('ranks' + n, R.checks); $('ranks-best').textContent = 'Best ' + R.checks + (R.checks === 1 ? ' check' : ' checks'); }
    var d = $('ranks-done');
    d.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + (R.checks === 1 ? 'Right first time!' : 'In order after ' + R.checks + ' checks') + '</p>' +
      (isBest ? '<p class="gm-newbest">New best!</p>' : '') +
      '<ol class="gm-rk-why">' + R.items.map(function (t) { return '<li><b>' + escHtml(t[0]) + '</b> ' + escHtml(kids() ? t[4] : t[3]) + '</li>'; }).join('') + '</ol>' +
      '<p class="gm-rk-more"><a href="/societies/' + escHtml(so[0]) + '">The whole ladder of ' + escHtml(so[2]) + ' &rarr;</a></p>' +
      rkCredits(R.items) +
      '<div class="gm-done-row">' + shareBtn() + '<button type="button" class="hero-cta gm-done-btn">Next round</button></div></div>';
    share(d, 'Order the Ranks (' + so[1] + '): ' + (R.checks === 1 ? 'right first time' : 'in order after ' + R.checks + ' checks') + ' at The Epoch Institute', 'ranks', { title: 'Order the Ranks', score: n + '/' + n,
      unit: so[1] + (R.checks === 1 ? ', right first time' : ', after ' + R.checks + ' checks'), stars: s, pics: R.items.map(function (t, i) { return { src: t[5], label: t[0], sub: String(i + 1) }; }) });
    d.hidden = false; confetti(d);
    d.querySelector('.gm-done-btn').addEventListener('click', function () { newRanks(); $('ranks-list').scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); });
  }
  $('ranks-new').addEventListener('click', newRanks);
  MODS.ranks = { show: function () { if (!R.items.length) newRanks(); } };

  // ── Globe Hunt ───────────────────────────────────────────────────────────────
  var Hunt = (function () {
    var cv = $('hunt-globe'), ctx = null, proj = null, path = null, geo = null, grat = null;
    var H = { ready: false, loading: false, round: 0, score: 0, results: [], target: null, answered: false, hint: false,
      rot: [-15, -20], k: 1, vel: [0, 0], dpr: 1, R: 100 };
    var pools = { famous: [], all: [] }, regions = [], view = null, anim = null, raf = null, ptrs = {}, drag = null, level = null, good = [-15, -20, 1], used = {};
    // Born Where? (Nov 2026): a third pool, the birthplaces of well-known people (born-data.js, loaded when first chosen);
    // it has a tab and a card of its own (MODE_TABS below). pend: a level asked for before the globe is ready.
    var pend = null, HOW0 = null;
    function isBorn() { return level ? level() === 'born' : (pend || best('lvl-hunt')) === 'born'; }
    function ask(t) { return t.born ? 'where was <b>' + escHtml(t.n) + '</b> <span class="gm-hunt-d">(' + escHtml(t.d) + ')</span> born?' : 'where was the <b>' + escHtml(t.n) + '</b>?'; }
    function loadBorn() {
      $('hunt-q').textContent = 'Loading the people…';
      (window.BORN ? Promise.resolve() : loadScript(BORN_SRC)).then(function () {
        pools.born = BORN.map(function (r) { return { n: r[0], d: r[1], lat: r[2], lng: r[3], g: r[4], gn: r[4], place: r[5], slug: r[6], born: 1 }; });
        if (isBorn()) newGame();
      }).catch(function () { $('hunt-q').textContent = 'The people could not load. Check your connection and try again.'; });
    }
    function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
    function start() {
      if (H.ready || H.loading) return;
      H.loading = true;
      (window.d3 && d3.geoOrthographic ? Promise.resolve() : loadScript('/d3-geo.js?v=1'))
        .then(function () { return window.ATLAS_GLOBE ? null : loadScript(HUNT_SRC.land); })
        .then(function () { return window.ATLAS ? null : loadScript(HUNT_SRC.data); })
        .then(init)
        .catch(function () { H.loading = false; $('hunt-q').textContent = 'The globe could not load. Check your connection and try again.'; });
    }
    function init() {
      regions = ATLAS.regions || [];
      ATLAS.rows.forEach(function (r) {
        if (r[6] & 2) return;   // only states with a known seat
        var p = { n: r[1], lng: r[9], lat: r[10], g: r[8] };
        pools.all.push(p); if (r[6] & 1) pools.famous.push(p);
      });
      geo = { type: 'MultiPolygon', coordinates: ATLAS_GLOBE.rings.map(function (fl) {
        var ring = []; for (var i = 0; i < fl.length; i += 2) ring.push([fl[i] / 100, fl[i + 1] / 100]);
        if (d3.geoArea({ type: 'Polygon', coordinates: [ring] }) > 2 * Math.PI) ring.reverse();
        return [ring];
      }) };
      grat = d3.geoGraticule().step([20, 20])();
      proj = d3.geoOrthographic().clipAngle(90);
      ctx = cv.getContext('2d'); path = d3.geoPath(proj, ctx);
      level = seg('hunt', 'famous', function () { newGame(); markTab(); });
      if (pend) { var pv = pend; pend = null; level.set(pv); }
      size(); window.addEventListener('resize', size);
      wire();
      new MutationObserver(function () { draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      H.ready = true; H.loading = false;
      newGame();
    }
    function size() {
      var w = cv.parentNode.clientWidth; if (!w) return;   // the tab is hidden: keep the last size (refresh() runs when it shows)
      H.dpr = Math.min(2, window.devicePixelRatio || 1);
      var h = Math.round(Math.min(w * 0.78, 540));
      cv.style.height = h + 'px'; cv.width = Math.round(w * H.dpr); cv.height = Math.round(h * H.dpr);
      H.R = Math.min(cv.width, cv.height) / 2 - 10 * H.dpr;
      draw();
    }
    function colours() {
      var cs = getComputedStyle(document.documentElement);
      return { g: (cs.getPropertyValue('--gold-rgb') || '201,168,76').trim(), gold: (cs.getPropertyValue('--gold') || '#c9a84c').trim(),
        goldL: (cs.getPropertyValue('--gold-light') || '#e8c97a').trim(), err: (cs.getPropertyValue('--error') || '#c0392b').trim(), bg: (cs.getPropertyValue('--bg') || '#0b0c10').trim() };
    }
    function onFront(ll) {
      var cl = -H.rot[0] * Math.PI / 180, cp = -H.rot[1] * Math.PI / 180, la = ll[1] * Math.PI / 180, lo = ll[0] * Math.PI / 180;
      return Math.cos(la) * Math.cos(cp) * Math.cos(lo - cl) + Math.sin(la) * Math.sin(cp) > 0.001;
    }
    function pin(ll, col, s) {
      if (!onFront(ll) || s <= 0) return;
      var p = proj(ll); if (!p) return;
      var d = H.dpr, x = ctx, h = 22 * d * s, r = 7 * d * s;
      x.save();
      x.beginPath(); x.ellipse(p[0], p[1], 6 * d * s, 2.4 * d * s, 0, 0, 6.2832); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fill();
      x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] - r * 0.62, p[1] - h + r * 0.6); x.arc(p[0], p[1] - h, r, Math.PI * 0.82, Math.PI * 0.18, false); x.closePath();
      x.fillStyle = col; x.fill(); x.lineWidth = 1.2 * d; x.strokeStyle = 'rgba(0,0,0,0.45)'; x.stroke();
      x.beginPath(); x.arc(p[0], p[1] - h, r * 0.38, 0, 6.2832); x.fillStyle = 'rgba(255,255,255,0.85)'; x.fill();
      x.restore();
    }
    function draw(now) {
      if (!ctx) return;
      // a rotation or zoom that is not a number would blank the globe for good: fall back to the last good view
      if (isFinite(H.rot[0]) && isFinite(H.rot[1]) && isFinite(H.k)) good = [H.rot[0], H.rot[1], H.k];
      else { H.rot = [good[0], good[1]]; H.k = good[2]; H.vel = [0, 0]; }
      var c = colours(), d = H.dpr, x = ctx, t = now || performance.now();
      proj.scale(H.R * H.k).translate([cv.width / 2, cv.height / 2]).rotate([H.rot[0], H.rot[1], 0]);
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      x.save(); x.shadowColor = 'rgba(' + c.g + ',0.4)'; x.shadowBlur = 18 * d;
      x.beginPath(); path({ type: 'Sphere' }); x.fillStyle = 'rgba(' + c.g + ',0.05)'; x.fill(); x.restore();
      x.beginPath(); path(grat); x.strokeStyle = 'rgba(' + c.g + ',0.14)'; x.lineWidth = 0.6 * d; x.stroke();
      x.beginPath(); path(geo); x.fillStyle = 'rgba(' + c.g + ',0.14)'; x.fill();
      x.strokeStyle = 'rgba(' + c.g + ',0.45)'; x.lineWidth = 0.7 * d; x.lineJoin = 'round'; x.stroke();
      x.beginPath(); path({ type: 'Sphere' }); x.strokeStyle = 'rgba(' + c.g + ',0.42)'; x.lineWidth = d; x.stroke();
      if (!view) return;
      if (view.arc > 0) {   // the great circle from the guess towards the answer, drawn as it grows
        var n = 64, upto = Math.max(1, Math.round(n * view.arc)), pts = [];
        for (var i = 0; i <= upto; i++) pts.push(view.interp(i / n));
        x.beginPath(); path({ type: 'LineString', coordinates: pts });
        x.strokeStyle = c.goldL; x.lineWidth = 2.2 * d; x.setLineDash([7 * d, 6 * d]); x.lineDashOffset = -t / 40; x.stroke(); x.setLineDash([]);
      }
      if (view.truthOn && onFront(view.truth)) {   // the answer: a gold dot with a slow pulse
        var q = proj(view.truth);
        if (q) {
          var ph = reduce ? 0.35 : ((t - view.truthAt) % 1400) / 1400;
          x.beginPath(); x.arc(q[0], q[1], (8 + ph * 26) * d, 0, 6.2832); x.strokeStyle = 'rgba(' + c.g + ',' + (0.85 * (1 - ph)).toFixed(3) + ')'; x.lineWidth = 2 * d; x.stroke();
          x.beginPath(); x.arc(q[0], q[1], 7 * d, 0, 6.2832); x.fillStyle = c.gold; x.fill(); x.lineWidth = 2 * d; x.strokeStyle = c.bg; x.stroke();
        }
      }
      pin(view.guess, c.err, view.pin);
    }
    function wantFrames() { return !!anim || (drag === null && (Math.abs(H.vel[0]) > 0.02 || Math.abs(H.vel[1]) > 0.02)) || (view && (view.truthOn || view.arc > 0) && !reduce); }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    function loop(now) {
      raf = null;
      if (anim) {
        var p = Math.min(1, (now - anim.t0) / anim.ms), e = ease(p);
        H.rot[0] = anim.r0[0] + anim.dl * e; H.rot[1] = anim.r0[1] + (anim.r1[1] - anim.r0[1]) * e; H.k = anim.k0 + (anim.k1 - anim.k0) * e;
        if (anim.tick) anim.tick(p, now);
        if (p >= 1) { var done = anim.done; anim = null; if (done) done(); }
      } else if (!drag && (Math.abs(H.vel[0]) > 0.02 || Math.abs(H.vel[1]) > 0.02)) {   // the globe coasts after a flick
        H.rot[0] += H.vel[0]; H.rot[1] = Math.max(-85, Math.min(85, H.rot[1] + H.vel[1]));
        H.vel[0] *= 0.93; H.vel[1] *= 0.93;
      }
      draw(now);
      if (wantFrames()) kick();
    }
    function turnTo(lng, lat, k, ms, tick, done) {
      var r0 = H.rot.slice(), r1 = [-lng, Math.max(-80, Math.min(80, -lat))], dl = r1[0] - r0[0];
      while (dl > 180) dl -= 360; while (dl < -180) dl += 360;
      H.vel = [0, 0];
      if (reduce) { H.rot = [r0[0] + dl, r1[1]]; H.k = k; if (tick) tick(1, performance.now()); if (done) done(); draw(); return; }
      anim = { t0: performance.now(), ms: ms, r0: r0, r1: r1, dl: dl, k0: H.k, k1: k, tick: tick, done: done };
      kick();
    }
    function wire() {
      function degPerPx() { return 57.296 / (H.R / H.dpr * H.k); }
      cv.addEventListener('pointerdown', function (e) {
        ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
        var ids = Object.keys(ptrs);
        if (ids.length === 1) { drag = { x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), moved: false }; H.vel = [0, 0]; if (anim && !view) anim = null; }
        else if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; drag = { pinch: Math.hypot(a.x - b.x, a.y - b.y) || 1, k: H.k, moved: true }; }
      });
      cv.addEventListener('pointermove', function (e) {
        if (ptrs[e.pointerId]) ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
        if (!drag) return;
        var ids = Object.keys(ptrs);
        if (drag.pinch) {
          if (ids.length !== 2) return;
          var a = ptrs[ids[0]], b = ptrs[ids[1]];
          setK(drag.k * Math.hypot(a.x - b.x, a.y - b.y) / drag.pinch); return;
        }
        if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 6) drag.moved = true;
        if (!drag.moved) return;
        var s = degPerPx(), dx = e.clientX - drag.lx, dy = e.clientY - drag.ly, now = performance.now(), dt = Math.max(8, now - drag.lt);
        H.rot[0] += dx * s; H.rot[1] = Math.max(-85, Math.min(85, H.rot[1] - dy * s));
        H.vel = [dx * s * 16 / dt, -dy * s * 16 / dt];
        drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
        draw();
      });
      // a finger left after a pinch carries on as a fresh drag (it must never be read as a tap)
      function afterPinch() {
        var ids = Object.keys(ptrs);
        if (ids.length === 1 && drag && drag.pinch) { var p = ptrs[ids[0]]; drag = { x0: p.x, y0: p.y, lx: p.x, ly: p.y, lt: performance.now(), moved: true }; H.vel = [0, 0]; }
        else if (!ids.length) drag = null;
      }
      function up(e) {
        var had = !!ptrs[e.pointerId]; delete ptrs[e.pointerId];
        if (!drag || Object.keys(ptrs).length) { afterPinch(); return; }
        var d0 = drag; drag = null;
        if (performance.now() - d0.lt > 80) H.vel = [0, 0];   // a slow release does not coast
        if (had && !d0.moved && !d0.pinch && H.target && !H.answered && !anim) {
          var b = cv.getBoundingClientRect(), ll = proj.invert([(e.clientX - b.left) * H.dpr, (e.clientY - b.top) * H.dpr]);
          if (ll && isFinite(ll[0]) && d3.geoDistance(ll, [-H.rot[0], -H.rot[1]]) < Math.PI / 2) guess(ll);
        }
        kick();
      }
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', function (e) { delete ptrs[e.pointerId]; if (Object.keys(ptrs).length) afterPinch(); else drag = null; kick(); });
      cv.addEventListener('wheel', function (e) { e.preventDefault(); setK((anim ? anim.k1 : H.k) * Math.pow(1.0015, -e.deltaY)); }, { passive: false });
      // keyboard: arrows turn the globe, + and - zoom, Enter or Space drops the pin at the centre (marked when focused)
      cv.addEventListener('keydown', function (e) {
        var s = 12 / H.k, k = e.key;
        if (k === 'ArrowLeft') H.rot[0] += s; else if (k === 'ArrowRight') H.rot[0] -= s;
        else if (k === 'ArrowUp') H.rot[1] = Math.max(-85, H.rot[1] - s); else if (k === 'ArrowDown') H.rot[1] = Math.min(85, H.rot[1] + s);
        else if (k === '+' || k === '=') zoomBy(1.5); else if (k === '-' || k === '_') zoomBy(1 / 1.5);
        else if (k === 'Enter' || k === ' ') { if (H.target && !H.answered && !anim) guess([-H.rot[0], -H.rot[1]]); }
        else return;
        e.preventDefault(); H.vel = [0, 0]; if (!anim) draw();
      });
      $('hunt-zin').addEventListener('click', function () { zoomBy(1.5); });
      $('hunt-zout').addEventListener('click', function () { zoomBy(1 / 1.5); });
      $('hunt-hint').addEventListener('click', function () {
        if (H.hint || H.answered || !H.target) return;
        H.hint = true; $('hunt-hint').disabled = true;
        var reg = H.target.gn || regions[H.target.g];
        $('hunt-q').innerHTML = 'Round ' + H.round + ' of 5: ' + ask(H.target) + ' <span class="gm-hint-text">Hint: ' + (reg ? 'somewhere in ' + escHtml(reg) : 'no region recorded') + '</span>';
      });
      $('hunt-new').addEventListener('click', function () { if (H.ready) newGame(); });
    }
    // zooming never replaces a running animation (the swing to an answer ends by showing the result): it retargets it
    function setK(k) {
      k = Math.max(1, Math.min(6, k)); if (!isFinite(k)) return;
      if (anim) { anim.k1 = k; kick(); } else { H.k = k; draw(); }
    }
    function zoomBy(f) {
      var k1 = Math.max(1, Math.min(6, (anim ? anim.k1 : H.k) * f));
      if (anim || reduce) { setK(k1); return; }
      anim = { t0: performance.now(), ms: 260, r0: H.rot.slice(), r1: H.rot.slice(), dl: 0, k0: H.k, k1: k1 }; kick();
    }
    function kmBetween(a, b) { return Math.round(d3.geoDistance(a, b) * 6371); }
    function paintRounds() {
      Array.prototype.forEach.call($('hunt-rounds').children, function (li, i) {
        var r = H.results[i]; li.className = r ? (r.pts >= 80 ? 'r-gold' : r.pts >= 40 ? 'r-silver' : r.pts > 0 ? 'r-bronze' : 'r-miss') : (i === H.round - 1 ? 'is-now' : '');
        li.title = r ? r.n + ': ' + r.km.toLocaleString('en-GB') + ' km, ' + r.pts + ' points' : '';
      });
    }
    // a game visits five different regions of the world, in a fresh order, and never asks for a state twice
    function newGame() {
      var how = $('game-hunt').querySelector('.gm-howto'); if (HOW0 === null) HOW0 = how.textContent;
      how.textContent = isBorn() ? 'A person of history is named: find where they were born. Drag to turn the globe, zoom with the wheel or the buttons, and tap to place your guess. Five people from five parts of the world, up to 100 points each.' : HOW0;
      if (isBorn() && !pools.born) { loadBorn(); return; }
      H.round = 0; H.score = 0; H.results = []; view = null; used = {};
      var pool = pools[level()] || pools.famous, byReg = {};
      pool.forEach(function (p) { byReg[p.g] = (byReg[p.g] || 0) + 1; });
      H.plan = shuffle(Object.keys(byReg).filter(function (g) { return byReg[g] >= 3; })).slice(0, 5);
      $('hunt-score').textContent = '0'; $('hunt-done').hidden = true;
      var b = best('hunt-' + level()); $('hunt-best').textContent = b ? 'Best ' + b : '';
      nextRound();
    }
    function nextRound() {
      var pool = pools[level()] || pools.famous;
      H.round++; H.answered = false; H.hint = false; view = null;
      var g = H.plan[H.round - 1], left = pool.filter(function (p) { return !used[p.n] && (g == null || String(p.g) === g); });
      if (!left.length) left = pool.filter(function (p) { return !used[p.n]; });
      H.target = left[Math.floor(Math.random() * left.length)]; used[H.target.n] = 1;
      $('hunt-res').hidden = true; $('hunt-hint').hidden = false; $('hunt-hint').disabled = false;
      var q = $('hunt-q'); q.classList.remove('gm-enter'); void q.offsetWidth; q.classList.add('gm-enter');
      q.innerHTML = 'Round ' + H.round + ' of 5: ' + ask(H.target);
      paintRounds();
      // a fresh view that does not give the answer away
      turnTo(Math.random() * 360 - 180, Math.random() * 50 - 10, 1, 900);
    }
    function guess(ll) {
      H.answered = true; $('hunt-hint').hidden = true;
      var truth = [H.target.lng, H.target.lat], km = kmBetween(ll, truth), pts = Math.max(0, Math.round((5000 - Math.min(km, 5000)) / 50));
      if (H.hint) pts = Math.max(0, pts - 20);
      H.score += pts; H.results.push({ n: H.target.n, km: km, pts: pts });
      var interp = d3.geoInterpolate(ll, truth), mid = interp(0.5), ang = d3.geoDistance(ll, truth);
      view = { guess: ll, truth: truth, interp: interp, arc: 0, pin: 0, truthOn: false, truthAt: 0 };
      var t0 = performance.now(), k1 = Math.max(1, Math.min(3.2, 1.75 / (ang + 0.45)));
      // the pin drops, then the globe swings to show both points while the arc is drawn
      turnTo(mid[0], mid[1], k1, reduce ? 0 : 1200, function (p, now) {
        var tp = (now - t0) / 300; view.pin = tp >= 1 ? 1 : 1.25 * Math.sin(Math.min(1, tp) * Math.PI * 0.62) / Math.sin(Math.PI * 0.62);
        view.arc = Math.max(0, Math.min(1, (p - 0.15) / 0.75));
      }, function () {
        view.pin = 1; view.arc = 1; view.truthOn = true; view.truthAt = performance.now(); kick();
        reveal(km, pts);
      });
    }
    function reveal(km, pts) {
      var verdict = km <= 300 ? 'Bullseye!' : km <= 1000 ? 'Very close!' : km <= 2500 ? 'Warm.' : 'A long way off.';
      Sfx.play(pts >= 40 ? 'good' : 'bad');
      var res = $('hunt-res');
      res.innerHTML = '<p class="gm-res-v">' + verdict + '</p><p class="gm-res-d">' + (H.target.born ? '<a href="/encyclopedia/' + escHtml(H.target.slug) + '"><b>' + escHtml(H.target.n) + '</b></a> was born in <b>' + escHtml(H.target.place) + '</b>, ' : '<b>' + escHtml(H.target.n) + '</b> lay ') + '<b class="gm-res-km">0</b> km from your pin · <b class="gm-res-pts">+0</b> points' + (H.hint ? ' <span class="gm-res-hint">(hint −20)</span>' : '') + '</p>' +
        '<button type="button" class="hero-cta gm-res-next">' + (H.round < 5 ? 'Next round &rarr;' : 'See your score') + '</button>';
      res.hidden = false; res.classList.remove('gm-enter'); void res.offsetWidth; res.classList.add('gm-enter');
      countUp(res.querySelector('.gm-res-km'), km, 800);
      var ptsEl = res.querySelector('.gm-res-pts');
      if (reduce) ptsEl.textContent = '+' + pts; else { var t0 = performance.now(); (function f(now) { var p = Math.min(1, (now - t0) / 800); ptsEl.textContent = '+' + Math.round(pts * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0); }
      countUp($('hunt-score'), H.score, 800); bump($('hunt-score'));
      paintRounds();
      var btn = res.querySelector('.gm-res-next');
      btn.addEventListener('click', function () { res.hidden = true; if (H.round < 5) nextRound(); else finish(); });
      btn.focus({ preventScroll: true });
    }
    function finish() {
      var lvl = level(), b = best('hunt-' + lvl), isBest = !b || H.score > b, s = H.score >= 400 ? 3 : H.score >= 250 ? 2 : 1;
      if (isBest) { setBest('hunt-' + lvl, H.score); $('hunt-best').textContent = 'Best ' + H.score; }
      $('hunt-q').innerHTML = 'Game over: <b>' + H.score + '</b> of 500 points.'; Sfx.play('win');
      var d = $('hunt-done');
      d.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + H.score + ' of 500 points</p>' + (isBest ? '<p class="gm-newbest">New best!</p>' : '') +
        '<ol class="gm-sum">' + H.results.map(function (r) { return '<li><span>' + escHtml(r.n) + '</span><span>' + r.km.toLocaleString('en-GB') + ' km</span><b>+' + r.pts + '</b></li>'; }).join('') + '</ol>' +
        '<div class="gm-done-row">' + shareBtn() + '<button type="button" class="hero-cta gm-done-btn">Play again</button></div></div>';
      var gname = lvl === 'born' ? 'Born Where?' : 'Globe Hunt';
      share(d, gname + ': ' + H.score + ' of 500 points at The Epoch Institute', lvl === 'born' ? 'hunt-born' : 'hunt', { title: gname, score: String(H.score), unit: 'of 500 points', stars: s,
        rows: H.results.map(function (r) { return [r.n, r.km.toLocaleString('en-GB') + ' km', '+' + r.pts]; }), note: lvl === 'born' ? 'Where they were born' : lvl === 'all' ? 'All states' : 'Famous states' });
      d.hidden = false; confetti(d);
      d.querySelector('.gm-done-btn').addEventListener('click', newGame);
      view = null; draw();
    }
    function show(sub) { if (!sub) return; if (level) level.set(sub); else pend = sub; }   // #hunt-born, or the plain tab leaving it (famous)
    return { start: start, refresh: function () { if (H.ready) size(); }, show: show, sub: show, born: isBorn };
  })();
  MODS.hunt = Hunt;

  // ── Which Came First? ────────────────────────────────────────────────────────
  // two curated pictures; tap the earlier one. The gaps narrow as the streak grows (a ladder, not a lottery), no
  // picture comes back in the same game, and the kinds of pair change from one round to the next. Three lives.
  // The Daily Ten: the same ten pairs for everyone on a given day (UTC, like the daily quiz), closer and closer, one go.
  var First = (function () {
    var F = { id: 0, lives: 3, streak: 0, used: {}, pair: null, kinds: '', busy: false, done: false, daily: null, trail: [] };
    var level = seg('first', 'daily', function () { newGame(); });   // newcomers start with the Daily Ten
    var QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 9, 26) / 864e5);   // Daily Ten #1: 26 October 2026
    var BANDS = [[900, 0], [600, 0], [400, 2500], [250, 1500], [180, 900], [120, 600], [80, 400], [50, 250], [30, 150], [15, 90]];
    function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    // a pair that answers itself (Hammurabi and the Code of Hammurabi) is never dealt
    function related(a, c) { var x = a.name.toLowerCase(), y = c.name.toLowerCase(); return x.indexOf(y) >= 0 || y.indexOf(x) >= 0; }
    // the day's ten pairs: a seeded shuffle of the pictures fit for every reader, then for each step of the ladder the
    // first unused pair inside its gap
    function dailyPairs(day) {
      var r = rng(day * 7919 + 17), pool = DATED.filter(function (c) { return c.kid; }), used = {}, out = [];
      for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
      BANDS.forEach(function (b) {
        var found = null;
        for (var pass = 0; pass < 2 && !found; pass++) {
          for (var a = 0; a < pool.length && !found; a++) {
            if (used[pool[a].slug]) continue;
            for (var c = a + 1; c < pool.length; c++) {
              if (used[pool[c].slug] || pool[a].lo === pool[c].lo || related(pool[a], pool[c])) continue;
              var d = Math.abs(pool[a].lo - pool[c].lo);
              if (pass ? d >= 15 : d >= b[0] && (!b[1] || d <= b[1])) { found = [pool[a], pool[c]]; break; }
            }
          }
        }
        if (!found) return;
        used[found[0].slug] = used[found[1].slug] = 1;
        if (r() < 0.5) found.reverse();
        out.push(found);
      });
      return out;
    }
    function isDaily() { return level() === 'daily'; }
    function lasted() { return level() === 'lasted'; }
    function key(c) { return lasted() ? -c.dur : c.lo; }   // what a pair is compared by: the first year, or how long it lasted (the longer first)
    var DDAY = QDAY;   // the day whose ten is dealt: today, or an earlier day asked for from /past-games
    function dailySaved() { return best('daily-' + DDAY) || { m: '' }; }
    function paintMode() {
      var d = isDaily();
      $('first-lives').hidden = d; $('first-new').hidden = d;
      $('first-unit').textContent = d ? 'of 10 right' : 'in a row';
      $('first-howto').textContent = d
        ? 'Today’s ten pairs, the same for everyone: tap the one that came first (for a person, the year they were born). The gaps close as you go. One go a day: share your score, and come back tomorrow for a new ten.'
        : lasted() ? 'Two states or empires of the past: tap the one that lasted longer. Every right answer grows your streak, and the gaps get closer as you go. You have three lives.'
        : 'Two moments from history: tap the one that came first (for a person, the year they were born). Every right answer grows your streak, and the gaps get closer as you go. You have three lives.';
      $('first-duel').classList.toggle('is-lasted', lasted()); markTab();
    }
    var LADDER = [[3, 800, 0], [6, 300, 2200], [10, 120, 900], [15, 50, 400], [1e9, 15, 180]];   // [while the streak is below, nearest gap, widest gap (0: any)]
    function pool() {
      var lv = level(), k = kids();
      if (lv === 'ideas') return IDEAS.filter(function (c) { return !k || c.kid; });
      if (lv === 'lasted') return SPANS;
      return DATED.filter(function (c) { return (!k || c.kid) && (lv === 'all' || (lv === 'people' ? c.kind === 'Person' : c.kind !== 'Person')); });
    }
    function band() { for (var i = 0; i < LADDER.length; i++) if (F.streak < LADDER[i][0]) return kids() ? [Math.max(300, LADDER[i][1]), 0] : [LADDER[i][1], LADDER[i][2]]; return [15, 0]; }
    function pick() {
      var all = pool(), p = all.filter(function (c) { return !F.used[c.slug]; }), b = band();
      if (level() === 'ideas') b = [Math.max(b[0], 100), b[1] ? Math.max(b[1], 1500) : 0];   // a culture's first year is often approximate
      if (lasted()) b = [Math.max(20, Math.round(b[0] / 4)), 0];   // lifespans lie closer together than first years: 200 years apart, then 75, 30, 20
      if (p.length < 12) { F.used = {}; p = all; }
      if (p.length < 2) return null;
      for (var t = 0; t < 800; t++) {
        var a = p[Math.floor(Math.random() * p.length)], c = p[Math.floor(Math.random() * p.length)];
        if (a === c || key(a) === key(c) || related(a, c)) continue;
        var d = Math.abs(key(a) - key(c));
        if (d < b[0] && t < 700) continue;
        if (b[1] && d > b[1] && t < 500) continue;
        var kk = [a.kind, c.kind].sort().join('|'); if (kk === F.kinds && t < 300) continue;
        F.kinds = kk; return [a, c];
      }
      return null;
    }
    function lives() {
      $('first-lives').innerHTML = [0, 1, 2].map(function (i) { return '<i class="' + (i < F.lives ? 'on' : '') + '">&#9829;</i>'; }).join('');
      $('first-lives').setAttribute('aria-label', F.lives + (F.lives === 1 ? ' life' : ' lives') + ' left');
    }
    function newGame() {
      F.id++; F.lives = 3; F.streak = 0; F.used = {}; F.kinds = ''; F.done = false; F.daily = null; F.trail = [];
      paintMode();
      $('first-streak').textContent = '0'; $('first-done').hidden = true; $('first-done').classList.remove('gm-done-inline'); lives();
      if (isDaily()) {   // today's ten, resumed where it was left (one go a day)
        F.daily = { pairs: dailyPairs(DDAY), m: String(dailySaved().m || '') };
        F.streak = (F.daily.m.match(/1/g) || []).length; $('first-streak').textContent = F.streak;
        var sk = best('daily-streak'); $('first-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Played ' + sk.n + ' days in a row' : '';
        if (F.daily.m.length >= F.daily.pairs.length) { finishDaily(); return; }
        next(); return;
      }
      var b = best('first-' + level()); $('first-best').textContent = b ? 'Best ' + b + ' in a row' : '';
      next();
    }
    function next() {
      F.busy = false; F.pair = F.daily ? F.daily.pairs[F.daily.m.length] : pick();
      $('first-res').innerHTML = F.daily ? '<p class="gm-fc-count">Pair ' + (F.daily.m.length + 1) + ' of ' + F.daily.pairs.length + '</p>' : '';
      if (!F.pair) { $('first-duel').innerHTML = '<p class="gm-howto">There are not enough pictures for this choice.</p>'; return; }
      if (!F.daily) F.pair.forEach(function (c) { F.used[c.slug] = 1; });
      $('first-duel').innerHTML = F.pair.map(function (c, i) {
        return '<button type="button" class="gm-fc" data-i="' + i + '" style="--d:' + (reduce ? 0 : i * 90) + 'ms"><span class="gm-fc-img"><img src="' + escHtml(c.img) + '" alt="" draggable="false"></span>' +
          '<span class="gm-fc-b"><span class="gm-fc-k">' + escHtml(c.kind) + '</span><span class="gm-fc-n">' + escHtml(c.name) + '</span><span class="gm-fc-y"></span></span></button>';
      }).join('<span class="gm-fc-or" aria-hidden="true">or</span>');
    }
    function answer(i) {
      if (F.busy || F.done || !F.pair) return; F.busy = true;
      var pr = F.pair, first = key(pr[0]) < key(pr[1]) ? 0 : 1, ok = i === first, id = F.id;
      Array.prototype.forEach.call($('first-duel').querySelectorAll('.gm-fc'), function (b, k) {
        b.disabled = true; b.classList.add(k === first ? 'is-first' : 'is-second'); if (k === i) b.classList.add(ok ? 'is-right' : 'is-wrong');
        var y = b.querySelector('.gm-fc-y'); y.textContent = lasted() ? pr[k].dur.toLocaleString('en-GB') + ' years · ' + pr[k].dates : pr[k].dates; y.classList.add('is-on');
      });
      var d = Math.abs(key(pr[0]) - key(pr[1])), a = pr[first], c = pr[1 - first];
      function born(x) { return x.kind === 'Person' ? ' (born ' + fmtYear(x.lo) + ')' : ''; }
      var why = '<p class="gm-fc-v">' + (ok ? 'Right!' : 'Not this time.') + ' <span>' + (lasted()
        ? entryLink(a) + ' lasted ' + a.dur.toLocaleString('en-GB') + ' years, ' + d.toLocaleString('en-GB') + ' more than ' + entryLink(c) + ' (' + c.dur.toLocaleString('en-GB') + ').'
        : entryLink(a) + born(a) + ' came ' + d.toLocaleString('en-GB') + ' year' + (d === 1 ? '' : 's') + ' before ' + entryLink(c) + born(c) + '.') + '</span></p>' +
        '';
      if (F.daily) {   // no lives: every answer counts, saved at once
        F.daily.m += ok ? '1' : '0'; setBest('daily-' + DDAY, { m: F.daily.m });
        if (ok) { F.streak++; $('first-streak').textContent = F.streak; bump($('first-streak')); }
        Sfx.play(ok ? 'good' : 'bad');
        var last = F.daily.m.length >= F.daily.pairs.length;
        $('first-res').innerHTML = why + '<button type="button" class="hero-cta gm-fc-next">' + (last ? 'See your score' : 'Next pair') + ' &rarr;</button>';
        var db = $('first-res').querySelector('.gm-fc-next'); db.addEventListener('click', last ? finishDaily : next); db.focus({ preventScroll: true });
        return;
      }
      if (ok) { F.streak++; $('first-streak').textContent = F.streak; bump($('first-streak')); Sfx.play('good'); F.trail.push(a); }
      else { F.lives--; lives(); bump($('first-lives')); Sfx.play('bad'); }
      $('first-res').innerHTML = why + (F.lives ? '<button type="button" class="hero-cta gm-fc-next">Next pair &rarr;</button>' : '');
      if (!F.lives) { setTimeout(function () { if (id === F.id) finish(); }, reduce ? 0 : 1300); return; }
      var nb = $('first-res').querySelector('.gm-fc-next'); nb.addEventListener('click', next); nb.focus({ preventScroll: true });
    }
    $('first-duel').addEventListener('click', function (e) { var b = e.target.closest('.gm-fc'); if (b) answer(+b.getAttribute('data-i')); });
    function finish() {
      F.done = true;
      var lv = level(), b = best('first-' + lv), isBest = F.streak > 0 && (!b || F.streak > b), s = F.streak >= 12 ? 3 : F.streak >= 6 ? 2 : 1;
      if (isBest) { setBest('first-' + lv, F.streak); $('first-best').textContent = 'Best ' + F.streak + ' in a row'; }
      var dn = $('first-done');
      dn.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + F.streak + ' in a row</p><p class="gm-done-s">' + (F.streak >= 12 ? 'A true time traveller!' : F.streak >= 6 ? 'A fine sense of time.' : 'Every game teaches a few dates.') + '</p>' +
        (isBest ? '<p class="gm-newbest">New best!</p>' : '') + '<div class="gm-done-row">' + shareBtn() + '<button type="button" class="hero-cta gm-done-btn">Play again</button></div>' +
        '<p class="gm-done-more"><a href="#first-daily" data-daily>Try today&rsquo;s Daily Ten &rarr;</a></p></div>';
      var gn = lv === 'lasted' ? 'Longer or Shorter?' : 'Which Came First?';
      share(dn, gn + ' ' + F.streak + ' in a row at The Epoch Institute', lv === 'lasted' ? 'first-lasted' : 'first', { title: gn, score: String(F.streak), unit: 'right in a row', stars: s,
        pics: F.trail.slice(-6).map(function (c) { return { src: c.img, label: c.name, sub: lv === 'lasted' ? c.dur.toLocaleString('en-GB') + ' years' : shortDates(c) }; }), note: F.trail.length ? 'The last ones I got right' : '' });
      dn.hidden = false; confetti(dn); Sfx.play('win');
      dn.querySelector('.gm-done-btn').addEventListener('click', newGame); dn.querySelector('.gm-done-btn').focus({ preventScroll: true });
      dn.querySelector('[data-daily]').addEventListener('click', function (e) { e.preventDefault(); level.set('daily'); });
    }
    // the Daily Ten's score: the day's squares to share, the streak of days played, the time to the next ten
    function finishDaily() {
      F.done = true;
      var m = F.daily.m, n = (m.match(/1/g) || []).length, tot = F.daily.pairs.length, num = Math.max(1, DDAY - DAY0 + 1);
      var sk = best('daily-streak') || { n: 0, last: 0 };
      if (DDAY === QDAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('daily-streak', sk); }
      var squares = m.split('').map(function (x) { return x === '1' ? '🟩' : '🟥'; }).join('');
      var dn = $('first-done'), s = n >= 9 ? 3 : n >= 6 ? 2 : 1;
      dn.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + n + ' of ' + tot + ' right</p>' +
        '<p class="gm-daily-sq" aria-label="' + n + ' right, ' + (tot - n) + ' wrong">' + squares + '</p>' +
        '<p class="gm-done-s">Daily Ten #' + num + (DDAY !== QDAY ? ' (an earlier one)' : sk.n > 1 ? ' · played ' + sk.n + ' days in a row' : '') + ' · a new ten in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '<button type="button" class="hero-cta gm-done-btn">Play the endless game</button></div>' + newsletterPrompt('daily-ten') + '</div>';
      share(dn, 'Epoch Daily Ten #' + num + ': ' + n + '/' + tot + '\n' + squares, 'first-daily', { title: 'Daily Ten #' + num, score: n + '/' + tot, unit: 'right today', stars: s, squares: m,
        note: sk.n > 1 && DDAY === QDAY ? 'Played ' + sk.n + ' days in a row' : new Date(DDAY * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), cta: 'Ten new pairs every day', url: 'the-epoch-institute.org/games#first-daily' });
      // the board is emptied, so the card stands in its place instead of over it (an overlay of an empty board clipped it)
      dn.classList.add('gm-done-inline'); dn.hidden = false; $('first-duel').innerHTML = ''; $('first-res').innerHTML = '';
      if (!dailyShown) { confetti(dn); Sfx.play('win'); }
      dailyShown = true;
      dn.querySelector('.gm-done-btn').addEventListener('click', function () { level.set('all'); });
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    var dailyShown = false;
    $('first-new').addEventListener('click', newGame);
    var started = false;
    function show(sub) {
      if (sub === 'daily' || (!sub && isDaily() && DDAY !== QDAY)) {   // #first-daily, or an earlier day's ten (#first-daily-9)
        var w = WANT.first, d = w ? Math.max(DAY0, Math.min(QDAY, DAY0 + w - 1)) : QDAY; delete WANT.first;
        if (d !== DDAY) { DDAY = d; if (isDaily()) { started = true; newGame(); return; } }
      }
      if (sub === 'daily' && !isDaily()) { started = true; level.set('daily'); return; }   // #first-daily
      if (sub === 'lasted' && !lasted()) { started = true; level.set('lasted'); return; }   // #first-lasted
      if (!started) { started = true; newGame(); }
    }
    return { show: show, sub: show, lasted: lasted, open: function () { show('daily'); } };
  })();
  MODS.first = First;

  // ── Picture Puzzle ───────────────────────────────────────────────────────────
  // a curated picture, cropped square and cut into tiles that never start in their place; tap two tiles to swap them
  // or drag one onto another. A tile in its place glows and stays. Pictures come in sets, played in order.
  var Puzzle = (function () {
    var SETS = (typeof GAME_PUZZLES !== 'undefined' ? GAME_PUZZLES : []).map(function (s) {
      return { set: s.set, items: s.items.filter(function (k) { return BYSLUG[k] && BYSLUG[k].big; }) };
    }).filter(function (s) { return s.items.length; });
    var Z = { id: 0, n: 3, card: null, order: [], sel: null, moves: 0, t0: 0, timer: null, done: false, url: '', drag: null };
    document.querySelector('.gm-seg[data-for="pzset"]').innerHTML = SETS.map(function (s, i) { return '<button type="button" data-v="' + i + '">' + escHtml(s.set) + '</button>'; }).join('');
    var size = seg('puzzle', 3, function () { load(Z.card); }, 3, [3, 4]);
    var setLv = seg('pzset', 0, function () { load(firstUnsolved()); });
    function solved() { var s = store()['pz-solved']; return Array.isArray(s) ? s : []; }
    function curSet() { return SETS[+setLv()] || SETS[0]; }
    function firstUnsolved() { var s = curSet(), done = solved(); if (!s) return null; for (var i = 0; i < s.items.length; i++) if (done.indexOf(s.items[i]) < 0) return BYSLUG[s.items[i]]; return BYSLUG[s.items[0]]; }
    function strip() {
      var s = curSet(), done = solved(); if (!s) return;
      $('puzzle-strip').innerHTML = s.items.map(function (k) {
        var c = BYSLUG[k], ok = done.indexOf(k) >= 0, cur = Z.card && Z.card.slug === k;
        return '<li><button type="button" data-k="' + escHtml(k) + '" class="' + (ok ? 'is-solved' : '') + (cur ? ' is-cur' : '') + '" aria-label="' + escHtml(ok ? c.name + ', solved' : 'Puzzle ' + (s.items.indexOf(k) + 1)) + '"' + (cur ? ' aria-current="true"' : '') + '>' +
          '<img src="' + escHtml(c.img) + '" alt="" loading="lazy">' + (ok ? '' : '<span aria-hidden="true">?</span>') + '</button></li>';
      }).join('');
      $('puzzle-prog').textContent = s.items.filter(function (k) { return done.indexOf(k) >= 0; }).length + ' of ' + s.items.length + ' solved';
    }
    function load(c) {
      if (!c) return;
      var id = ++Z.id; Z.card = c; Z.done = false; Z.sel = null; Z.moves = 0; Z.t0 = 0; clearInterval(Z.timer); Z.timer = null; Z.drag = null;
      Z.n = +size(); $('puzzle-moves').textContent = '0'; $('puzzle-time').textContent = '0:00'; $('puzzle-done').hidden = true;
      $('puzzle-credit').innerHTML = credit(c); strip();
      var board = $('puzzle-board'); board.className = 'gm-pz is-loading'; board.innerHTML = ''; board.setAttribute('aria-label', 'Picture puzzle');
      var im = new Image();
      im.onload = function () {
        if (id !== Z.id) return;
        var side = Math.min(im.naturalWidth, im.naturalHeight), px = Math.min(side, 800), cv = document.createElement('canvas');
        cv.width = cv.height = px;
        // a square from the middle of a wide picture, from the upper part of a tall one (faces, the tops of buildings)
        cv.getContext('2d').drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) * 0.3, side, side, 0, 0, px, px);
        try { Z.url = cv.toDataURL('image/jpeg', 0.88); } catch (e) { Z.url = c.big; }
        deal();
      };
      im.onerror = function () { if (id === Z.id) { board.className = 'gm-pz'; board.innerHTML = '<p class="gm-pz-err">The picture could not load. Try another one below.</p>'; } };
      im.src = c.big;
    }
    function deal() {
      var N = Z.n, T = N * N, ord;
      do { ord = shuffle(Array.apply(null, { length: T }).map(function (_, i) { return i; })); } while (ord.some(function (t, s) { return t === s; }));   // no tile starts in its place
      Z.order = ord;
      var board = $('puzzle-board'); board.className = 'gm-pz'; board.style.setProperty('--n', N); board.style.setProperty('--pic', 'url("' + Z.url + '")');
      board.innerHTML = ord.map(function (t, s) {
        return '<div class="gm-pt" data-t="' + t + '" tabindex="0" role="button" aria-label="Picture piece" style="--x:' + (s % N) + ';--y:' + Math.floor(s / N) + ';--bx:' + ((t % N) / (N - 1) * 100) + '%;--by:' + (Math.floor(t / N) / (N - 1) * 100) + '%;--d:' + (reduce ? 0 : s * 16) + 'ms"></div>';
      }).join('');
    }
    function tileAt(slot) { return $('puzzle-board').querySelector('.gm-pt[data-t="' + Z.order[slot] + '"]'); }
    function slotOf(el) { return Z.order.indexOf(+el.getAttribute('data-t')); }
    function place(el, slot) { el.style.setProperty('--x', slot % Z.n); el.style.setProperty('--y', Math.floor(slot / Z.n)); el.style.transform = ''; }
    function swap(a, b) {
      if (a === b || Z.done) return;
      var ea = tileAt(a), eb = tileAt(b), t = Z.order[a]; Z.order[a] = Z.order[b]; Z.order[b] = t;
      place(ea, b); place(eb, a); Z.moves++; $('puzzle-moves').textContent = Z.moves; bump($('puzzle-moves'));
      if (!Z.t0) { Z.t0 = Date.now(); Z.timer = setInterval(function () { $('puzzle-time').textContent = fmtTime(Math.floor((Date.now() - Z.t0) / 1000)); }, 1000); }
      var home = 0; [[ea, b], [eb, a]].forEach(function (p) { if (+p[0].getAttribute('data-t') === p[1]) { p[0].classList.add('is-home'); p[0].setAttribute('aria-label', 'Picture piece, in place'); home++; } });
      Sfx.play(home ? 'good' : 'tap');
      if (Z.order.every(function (x, s) { return x === s; })) win();
    }
    function clearSel() { if (Z.sel != null) { var s = tileAt(Z.sel); if (s) s.classList.remove('is-sel'); } Z.sel = null; }
    function tap(slot) {
      var el = tileAt(slot); if (!el || el.classList.contains('is-home') || Z.done) return;
      if (Z.sel == null) { Z.sel = slot; el.classList.add('is-sel'); Sfx.play('tap'); return; }
      if (Z.sel === slot) { clearSel(); return; }
      var a = Z.sel; clearSel(); swap(a, slot);
    }
    var board = $('puzzle-board');
    board.addEventListener('pointerdown', function (e) {
      var el = e.target.closest('.gm-pt'); if (!el || Z.done || el.classList.contains('is-home') || Z.drag) return;
      e.preventDefault();
      Z.drag = { el: el, from: slotOf(el), x0: e.clientX, y0: e.clientY, id: e.pointerId, moved: false, r: board.getBoundingClientRect() };
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });
    board.addEventListener('pointermove', function (e) {
      var d = Z.drag; if (!d || e.pointerId !== d.id) return;
      var dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (!d.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      d.moved = true; d.el.classList.add('is-drag'); d.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    });
    board.addEventListener('pointerup', function (e) {
      var d = Z.drag; if (!d || e.pointerId !== d.id) return; Z.drag = null;
      d.el.classList.remove('is-drag');
      if (!d.moved) { tap(d.from); return; }
      var cs = d.r.width / Z.n, col = Math.floor((e.clientX - d.r.left) / cs), row = Math.floor((e.clientY - d.r.top) / cs), to = row * Z.n + col;
      if (col < 0 || row < 0 || col >= Z.n || row >= Z.n || to === d.from || tileAt(to).classList.contains('is-home')) { d.el.style.transform = ''; return; }
      clearSel(); swap(d.from, to);
    });
    board.addEventListener('pointercancel', function (e) { var d = Z.drag; if (d && e.pointerId === d.id) { Z.drag = null; d.el.classList.remove('is-drag'); d.el.style.transform = ''; } });
    // keyboard: arrows move between pieces, Enter or Space picks one and then swaps it with the next one picked
    board.addEventListener('keydown', function (e) {
      var el = e.target.closest('.gm-pt'); if (!el || Z.done) return;
      var s = slotOf(el), N = Z.n, to = null;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(s); return; }
      if (e.key === 'ArrowLeft' && s % N) to = s - 1; else if (e.key === 'ArrowRight' && s % N < N - 1) to = s + 1;
      else if (e.key === 'ArrowUp' && s >= N) to = s - N; else if (e.key === 'ArrowDown' && s < N * (N - 1)) to = s + N;
      if (to != null) { e.preventDefault(); tileAt(to).focus(); }
    });
    $('puzzle-peek').addEventListener('click', function () {
      var b = $('puzzle-board'); if (!Z.url || Z.done || b.classList.contains('is-peek')) return;
      b.classList.add('is-peek'); setTimeout(function () { b.classList.remove('is-peek'); }, 1600);
    });
    function nextAfter(c) {
      var s = curSet(), i = s.items.indexOf(c.slug), done = solved();
      for (var k = 1; k <= s.items.length; k++) { var x = s.items[(i + k) % s.items.length]; if (done.indexOf(x) < 0) return BYSLUG[x]; }
      return BYSLUG[s.items[(i + 1) % s.items.length]];
    }
    function win() {
      Z.done = true; clearInterval(Z.timer);
      var id = Z.id, c = Z.card, t = Z.t0 ? Math.max(1, Math.floor((Date.now() - Z.t0) / 1000)) : 0, T = Z.n * Z.n, s = Z.moves <= T ? 3 : Z.moves <= Math.round(T * 1.5) ? 2 : 1;
      var done = solved(); if (done.indexOf(c.slug) < 0) { done.push(c.slug); setBest('pz-solved', done); }
      $('puzzle-board').classList.add('is-solved'); Sfx.play('win'); strip();
      setTimeout(function () {
        if (id !== Z.id) return;
        var nx = nextAfter(c), dn = $('puzzle-done');
        dn.innerHTML = '<div class="gm-done-card gm-pz-card">' + stars(s) + '<p class="gm-done-t">' + escHtml(c.name) + '</p><p class="gm-done-s">' + Z.moves + ' moves' + (t ? ' · ' + fmtTime(t) : '') + '</p>' +
          '<p class="gm-pz-cap">' + escHtml(c.cap) + ' ' + entryLink(c, 'Read more &rarr;') + '</p><div class="gm-done-row">' + shareBtn() + '<button type="button" class="hero-cta gm-done-btn">' + (nx && nx !== c ? 'Next picture &rarr;' : 'Play again') + '</button></div></div>';
        share(dn, 'Picture Puzzle: ' + c.name + ' in ' + Z.moves + ' moves at The Epoch Institute', 'puzzle', { title: 'Picture Puzzle', score: String(Z.moves), unit: 'moves on a ' + Z.n + ' × ' + Z.n + ' board' + (t ? ' · ' + fmtTime(t) : ''), stars: s, hero: { src: c.big, label: c.name } });
        dn.hidden = false; confetti(dn);
        dn.querySelector('.gm-done-btn').addEventListener('click', function () { load(nx || c); });
        dn.querySelector('.gm-done-btn').focus({ preventScroll: true });
      }, reduce ? 0 : 1000);
    }
    $('puzzle-new').addEventListener('click', function () { load(Z.card); });
    $('puzzle-strip').addEventListener('click', function (e) { var b = e.target.closest('button[data-k]'); if (b) load(BYSLUG[b.getAttribute('data-k')]); });
    var started = false;
    return { show: function () { if (!started) { started = true; load(firstUnsolved()); } } };
  })();
  MODS.puzzle = Puzzle;

  // ── Word Hunt ────────────────────────────────────────────────────────────────
  // themed word searches; every grid is built so that each word fits and appears exactly once, in any direction
  var Words = (function () {
    var THEMES = typeof GAME_WORDS !== 'undefined' ? GAME_WORDS : [];
    var ALL8 = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
    var LV = { easy: { n: 8, max: 8, count: 6, dirs: [[0, 1], [1, 0]] }, medium: { n: 10, max: 10, count: 8, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]] }, hard: { n: 12, max: 12, count: 10, dirs: ALL8 } };
    var W = { id: 0, theme: null, list: [], grid: [], place: {}, n: 8, found: {}, nf: 0, t0: 0, timer: null, sel: null, drag: null, done: false };
    var level = seg('words', 'easy', function () { build(); }, 'easy', ['easy', 'hard']);
    var themeBox = $('words-themes');
    themeBox.innerHTML = THEMES.map(function (t) { return '<button type="button" class="gm-wt" data-k="' + escHtml(t.k) + '" aria-pressed="false">' + (t.img ? '<img src="' + escHtml(t.img) + '" alt="" loading="lazy">' : '') + '<span>' + escHtml(t.t) + '</span></button>'; }).join('');
    themeBox.addEventListener('click', function (e) { var b = e.target.closest('.gm-wt'); if (b) choose(b.getAttribute('data-k')); });
    function choose(k) {
      var t = THEMES.filter(function (x) { return x.k === k; })[0] || THEMES[0]; if (!t) return;
      W.theme = t; setBest('words-theme', t.k);
      Array.prototype.forEach.call(themeBox.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-k') === t.k)); });
      build();
    }
    function fits(g, n, w, r, c, d) { for (var i = 0; i < w.length; i++) { var rr = r + d[0] * i, cc = c + d[1] * i; if (rr < 0 || cc < 0 || rr >= n || cc >= n) return false; var x = g[rr * n + cc]; if (x && x !== w[i]) return false; } return true; }
    function count(g, n, w) {   // how often w can be read in the grid, in all eight directions
      var k = 0, seen = {};
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
        if (g[r * n + c] !== w[0]) continue;
        ALL8.forEach(function (d) {
          for (var i = 0; i < w.length; i++) { var rr = r + d[0] * i, cc = c + d[1] * i; if (rr < 0 || cc < 0 || rr >= n || cc >= n || g[rr * n + cc] !== w[i]) return; }
          var a = r * n + c, b = (r + d[0] * (w.length - 1)) * n + c + d[1] * (w.length - 1), key = Math.min(a, b) + '-' + Math.max(a, b);
          if (!seen[key]) { seen[key] = 1; k++; }
        });
      }
      return k;
    }
    function generate(words, n, dirs) {
      for (var attempt = 0; attempt < 120; attempt++) {
        var g = new Array(n * n), place = {}, ok = true, order = words.slice().sort(function (a, b) { return b.length - a.length; });
        for (var wi = 0; wi < order.length; wi++) {
          var w = order[wi], opts = [];
          dirs.forEach(function (d) { for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (fits(g, n, w, r, c, d)) opts.push([r, c, d]); });
          if (!opts.length) { ok = false; break; }
          var o = opts[Math.floor(Math.random() * opts.length)], cells = [];
          for (var i = 0; i < w.length; i++) { var idx = (o[0] + o[2][0] * i) * n + (o[1] + o[2][1] * i); g[idx] = w[i]; cells.push(idx); }
          place[w] = cells;
        }
        if (!ok) continue;
        for (var fill = 0; fill < 60; fill++) {
          var gg = g.slice(); for (var k = 0; k < gg.length; k++) if (!gg[k]) gg[k] = String.fromCharCode(65 + Math.floor(Math.random() * 26));
          if (words.every(function (x) { return count(gg, n, x) === 1; })) return { grid: gg, place: place };
        }
      }
      return null;
    }
    function build() {
      var t = W.theme; if (!t) return;
      var lvName = level(), lv = LV[lvName] || LV.easy, cand = t.words.filter(function (w) { return w[0].length <= lv.max; }), pick = shuffle(cand.slice()).slice(0, lv.count), res = null;
      while (!res && pick.length) { res = generate(pick.map(function (w) { return w[0]; }), lv.n, lv.dirs); if (!res) pick = pick.slice(0, -1); }
      if (!res) return;
      W.id++; W.n = lv.n; W.grid = res.grid; W.place = res.place; W.list = pick; W.found = {}; W.nf = 0; W.sel = null; W.drag = null; W.done = false; W.t0 = 0; clearInterval(W.timer); W.timer = null;
      var g = $('words-grid'); g.style.setProperty('--n', W.n);
      g.innerHTML = W.grid.map(function (ch, i) { return '<span class="gm-wc" data-i="' + i + '">' + ch + '</span>'; }).join('');
      g.setAttribute('aria-label', 'A ' + W.n + ' by ' + W.n + ' grid of letters with ' + pick.length + ' hidden words');
      var hard = lvName === 'hard';
      $('words-list').className = 'gm-wh-list' + (hard ? ' is-clues' : '');
      $('words-list').innerHTML = W.list.map(function (w) {
        return '<li data-w="' + w[0] + '"><span class="gm-wl-w">' + (hard ? '<span class="gm-wl-blank">' + w[0].length + ' letters</span>' : '') + '<span class="gm-wl-word">' + w[0] + '</span></span><span class="gm-wl-c">' + escHtml(w[1]) + (w[2] ? ' <a href="' + escHtml(w[2]) + '">Read more</a>' : '') + '</span></li>';
      }).join('');
      $('words-found').textContent = '0'; $('words-total').textContent = String(W.list.length); $('words-time').textContent = '0:00'; $('words-done').hidden = true;
      var b = best('words-' + t.k + '-' + lvName); $('words-best').textContent = b ? 'Best ' + fmtTime(b) : '';
      $('words-intro').textContent = t.intro;
    }
    function startClock() { if (!W.t0) { W.t0 = Date.now(); W.timer = setInterval(function () { $('words-time').textContent = fmtTime(Math.floor((Date.now() - W.t0) / 1000)); }, 1000); } }
    function cellsEl() { return $('words-grid').children; }
    function mark(path, cls, on) { var cs = cellsEl(); path.forEach(function (i) { cs[i].classList.toggle(cls, on); }); }
    // the straight line of cells from a towards b (snapped to the nearest of the eight directions)
    function snap(a, b) {
      var n = W.n, r0 = Math.floor(a / n), c0 = a % n, dr = Math.floor(b / n) - r0, dc = b % n - c0;
      if (!dr && !dc) return [a];
      var k = Math.round(Math.atan2(dr, dc) / (Math.PI / 4)), d = [Math.round(Math.sin(k * Math.PI / 4)), Math.round(Math.cos(k * Math.PI / 4))], len = Math.max(Math.abs(dr), Math.abs(dc)), out = [];
      for (var i = 0; i <= len; i++) { var rr = r0 + d[0] * i, cc = c0 + d[1] * i; if (rr < 0 || cc < 0 || rr >= n || cc >= n) break; out.push(rr * n + cc); }
      return out;
    }
    function check(path) {
      if (path.length < 2) return false;
      for (var i = 0; i < W.list.length; i++) {
        var w = W.list[i][0], cells = W.place[w];
        if (W.found[w] != null || !cells || cells.length !== path.length) continue;
        var fw = cells.every(function (c, k) { return c === path[k]; }), bw = cells.every(function (c, k) { return c === path[path.length - 1 - k]; });
        if (fw || bw) { found(w); return true; }
      }
      mark(path, 'is-miss', true); var id = W.id; Sfx.play('bad');
      setTimeout(function () { if (id === W.id) mark(path, 'is-miss', false); }, 450);
      return false;
    }
    function found(w) {
      var hue = W.nf % 6; W.found[w] = hue; W.nf++;
      var cs = cellsEl(); W.place[w].forEach(function (i, k) { cs[i].classList.add('is-found', 'h' + hue); cs[i].style.setProperty('--k', k); });
      var li = $('words-list').querySelector('li[data-w="' + w + '"]'); if (li) li.classList.add('is-found');
      $('words-found').textContent = String(W.nf); bump($('words-found')); Sfx.play('good'); startClock();
      if (W.nf === W.list.length) win();
    }
    function win() {
      W.done = true; clearInterval(W.timer);
      var t = W.t0 ? Math.max(1, Math.floor((Date.now() - W.t0) / 1000)) : 1, per = t / W.list.length, s = per <= 15 ? 3 : per <= 35 ? 2 : 1, key = 'words-' + W.theme.k + '-' + level(), b = best(key), isBest = !b || t < b, id = W.id;
      if (isBest) { setBest(key, t); $('words-best').textContent = 'Best ' + fmtTime(t); }
      Sfx.play('win');
      setTimeout(function () {
        if (id !== W.id) return;
        var dn = $('words-done'), i = THEMES.indexOf(W.theme), nx = THEMES[(i + 1) % THEMES.length];
        dn.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">All ' + W.list.length + ' words found</p><p class="gm-done-s">' + escHtml(W.theme.t) + ' · ' + fmtTime(t) + '</p>' + (isBest ? '<p class="gm-newbest">New best!</p>' : '') +
          '<p class="gm-pz-cap"><a href="/kids#t-' + escHtml(W.theme.k) + '">Explore ' + escHtml(W.theme.t) + ' in the Kids corner &rarr;</a></p>' +
          '<div class="gm-done-row">' + shareBtn() + '<button type="button" class="hero-cta gm-done-btn">Next theme: ' + escHtml(nx.t) + ' &rarr;</button></div></div>';
        share(dn, 'Word Hunt, ' + W.theme.t + ': all ' + W.list.length + ' words in ' + fmtTime(t) + ' at The Epoch Institute', 'words-' + W.theme.k, { title: 'Word Hunt · ' + W.theme.t, score: fmtTime(t), unit: 'to find all ' + W.list.length + ' words', stars: s,
          words: W.list.map(function (w) { return w[0]; }), wordPic: W.theme.img });
        dn.hidden = false; confetti(dn);
        dn.querySelector('.gm-done-btn').addEventListener('click', function () { choose(nx.k); });
        dn.querySelector('.gm-done-btn').focus({ preventScroll: true });
      }, reduce ? 0 : 600);
    }
    // pointer: drag across letters, or tap the first letter and then the last
    var grid = $('words-grid');
    function cellAt(x, y) { var el = document.elementFromPoint(x, y), c = el && el.closest ? el.closest('.gm-wc') : null; return c && grid.contains(c) ? +c.getAttribute('data-i') : null; }
    grid.addEventListener('pointerdown', function (e) {
      var c = e.target.closest('.gm-wc'); if (!c || W.done || W.drag) return;
      e.preventDefault();
      W.drag = { a: +c.getAttribute('data-i'), path: [+c.getAttribute('data-i')], id: e.pointerId, moved: false };
      try { grid.setPointerCapture(e.pointerId); } catch (err) {}
      mark(W.drag.path, 'is-sel', true);
    });
    grid.addEventListener('pointermove', function (e) {
      var d = W.drag; if (!d || e.pointerId !== d.id) return;
      var b = cellAt(e.clientX, e.clientY); if (b == null) return;
      var p = snap(d.a, b); if (p.join() === d.path.join()) return;
      mark(d.path, 'is-sel', false); d.path = p; mark(p, 'is-sel', true); if (p.length > 1) d.moved = true;
    });
    function endPointer(e) {
      var d = W.drag; if (!d || e.pointerId !== d.id) return; W.drag = null;
      mark(d.path, 'is-sel', false);
      if (d.moved) { clearAnchor(); startClock(); check(d.path); return; }
      // a tap: the first tap marks a letter, the second checks the line between the two
      if (W.sel == null) { W.sel = d.a; cellsEl()[d.a].classList.add('is-anchor'); Sfx.play('tap'); return; }
      if (W.sel === d.a) { clearAnchor(); return; }
      var a = W.sel, p = snap(a, d.a); clearAnchor();
      if (p[p.length - 1] === d.a) { startClock(); check(p); } else { W.sel = d.a; cellsEl()[d.a].classList.add('is-anchor'); }
    }
    function clearAnchor() { if (W.sel != null) cellsEl()[W.sel].classList.remove('is-anchor'); W.sel = null; }
    grid.addEventListener('pointerup', endPointer);
    grid.addEventListener('pointercancel', function (e) { var d = W.drag; if (d && e.pointerId === d.id) { W.drag = null; mark(d.path, 'is-sel', false); } });
    // keyboard (and anyone who prefers typing): type a word you have spotted
    $('words-type').addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = $('words-input'), v = inp.value.toUpperCase().replace(/[^A-Z]/g, ''), hit = W.list.some(function (w) { return w[0] === v; });
      if (hit && W.found[v] == null && !W.done) { found(v); inp.value = ''; }
      else { inp.classList.remove('is-miss'); void inp.offsetWidth; inp.classList.add('is-miss'); Sfx.play('bad'); $('words-say').textContent = hit ? 'Already found.' : 'That word is not hidden here.'; }
    });
    $('words-new').addEventListener('click', build);
    var started = false;
    function show(sub) {
      if (sub && THEMES.some(function (t) { return t.k === sub; })) { started = true; choose(sub); return; }
      if (!started) { started = true; var k = best('words-theme'); choose(THEMES.some(function (t) { return t.k === k; }) ? k : THEMES.length ? THEMES[0].k : null); }
    }
    return { show: show, sub: show };
  })();
  MODS.words = Words;

  // ── Guess the Year ───────────────────────────────────────────────────────────
  // five rounds, one picture from each age, in a fresh order. The slider gives more room to recent centuries. Points
  // fall with the distance from the true date, and the allowance grows with age (a quarter of the years since then).
  var Year = (function () {
    var ERAS = [[-5000, 499], [500, 1449], [1450, 1799], [1800, 1899], [1900, 2100]], MIN = -3000, MAX = 2025, K = 2.2;
    var Y = { id: 0, round: 0, score: 0, results: [], plan: [], card: null, answered: false, cur: 1000 };
    function pool() { var k = kids(); return DATED.filter(function (c) { return c.big && c.kind !== 'Person' && c.hi - c.lo <= 25 && (!k || c.kid); }); }
    function toYear(p) { return Math.round(MAX - (MAX - MIN) * Math.pow(1 - p / 1000, K)); }
    function toPos(y) { y = Math.max(MIN, Math.min(MAX, y)); return 1000 * (1 - Math.pow((MAX - y) / (MAX - MIN), 1 / K)); }
    var range = $('year-range'), out = $('year-out');
    function setYear(y, fromRange) {
      y = Math.max(MIN, Math.min(MAX, Math.round(y))); if (y === 0) y = 1;
      Y.cur = y; out.textContent = fmtYear(y); range.setAttribute('aria-valuetext', fmtYear(y));
      if (!fromRange) range.value = String(Math.round(toPos(y)));
    }
    range.addEventListener('input', function () { setYear(toYear(+range.value), true); });
    range.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); guess(); } });
    $('year-fine').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-d]'); if (!b || Y.answered) return;
      var d = +b.getAttribute('data-d'), y = Y.cur + d; if (y === 0 || (Y.cur > 0) !== (y > 0) && Math.abs(d) === 1) y = d < 0 ? -1 : 1;
      setYear(y);
    });
    // the scale under the slider; a year that would touch its neighbour is left out (phones, Kids mode's larger type),
    // and the two ends always stay
    $('year-scale').innerHTML = [-3000, -1000, 1, 500, 1000, 1500, 1800, 1900, 2000].map(function (y) {
      return '<span style="left:' + (toPos(y) / 10).toFixed(2) + '%">' + (y < 0 ? (-y) + ' BCE' : y === 1 ? '1 CE' : y) + '</span>';
    }).join('');
    function fitScale() {
      var sp = $('year-scale').children, n = sp.length, last = null, i;
      for (i = 0; i < n; i++) sp[i].hidden = false;
      if (!$('year-scale').offsetWidth) return;
      var end = sp[n - 1].getBoundingClientRect();
      for (i = 0; i < n - 1; i++) {
        var r = sp[i].getBoundingClientRect();
        if ((last && r.left < last.right + 8) || (i > 0 && r.right > end.left - 8)) sp[i].hidden = true; else last = r;
      }
    }
    window.addEventListener('resize', fitScale);
    document.addEventListener('epoch:kids', function () { setTimeout(fitScale, 60); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitScale);
    function rounds() {
      Array.prototype.forEach.call($('year-rounds').children, function (li, i) {
        var r = Y.results[i]; li.className = r ? (r.pts >= 80 ? 'r-gold' : r.pts >= 40 ? 'r-silver' : r.pts > 0 ? 'r-bronze' : 'r-miss') : (i === Y.round - 1 ? 'is-now' : '');
      });
    }
    function newGame() {
      Y.id++; Y.round = 0; Y.score = 0; Y.results = [];
      var p = pool(), used = [];
      Y.plan = shuffle(ERAS.slice()).map(function (e) { var c = shuffle(p.filter(function (x) { return x.lo >= e[0] && x.lo <= e[1] && used.indexOf(x) < 0; }))[0]; if (c) used.push(c); return c || null; });
      Y.plan = Y.plan.map(function (c) { if (c) return c; var spare = shuffle(p.filter(function (x) { return used.indexOf(x) < 0; }))[0]; if (spare) used.push(spare); return spare; }).filter(function (c) { return c; });
      $('year-score').textContent = '0'; $('year-done').hidden = true;
      var b = best('year'); $('year-best').textContent = b ? 'Best ' + b : '';
      next();
    }
    function next() {
      Y.round++; Y.answered = false; var c = Y.card = Y.plan[Y.round - 1];
      if (!c) return;
      rounds();
      var img = $('year-img'); img.classList.remove('is-in'); img.onload = function () { img.classList.add('is-in'); }; img.src = c.big; img.alt = c.name;
      $('year-q').innerHTML = 'Round ' + Y.round + ' of ' + Y.plan.length + ': ' + (c.kind === 'Event' ? 'when did this happen?' : 'when was this made?') + ' <b>' + escHtml(c.name) + '</b>';
      $('year-credit').innerHTML = credit(c);
      $('year-res').hidden = true; $('year-pick').hidden = false; $('year-go').disabled = false; setYear(1000);
    }
    function guess() {
      if (Y.answered || !Y.card) return; Y.answered = true; $('year-go').disabled = true;
      var c = Y.card, y = Y.cur, d = y < c.lo ? c.lo - y : y > c.hi ? y - c.hi : 0, tol = Math.max(20, 0.25 * (2030 - c.lo)), pts = Math.round(100 * Math.max(0, 1 - d / (2 * tol)));
      Y.score += pts; Y.results.push({ n: c.name, d: d, pts: pts });
      Sfx.play(pts >= 50 ? 'good' : 'bad');
      var verdict = d === 0 ? 'Spot on!' : pts >= 80 ? 'Very close!' : pts >= 50 ? 'Close.' : pts > 0 ? 'Warm.' : 'A long way off.';
      var res = $('year-res'), you = toPos(y) / 10, a = toPos(c.lo) / 10, b = toPos(c.hi) / 10;
      res.innerHTML = '<div class="gm-yr-line" aria-hidden="true"><span class="gm-yr-true" style="--a:' + a.toFixed(2) + '%;--b:' + Math.max(b, a + 0.6).toFixed(2) + '%"></span><span class="gm-yr-you" style="--a:' + you.toFixed(2) + '%"></span></div>' +
        '<p class="gm-res-v">' + verdict + '</p><p class="gm-res-d"><b>' + escHtml(c.name) + '</b>: ' + escHtml(c.dates) + '. You said ' + fmtYear(y) + (d ? ', ' + d.toLocaleString('en-GB') + ' year' + (d === 1 ? '' : 's') + ' away' : '') + ' · <b class="gm-res-pts">+' + pts + '</b> points</p>' +
        '<p class="gm-yr-cap">' + escHtml(c.cap) + ' ' + entryLink(c, 'Read more &rarr;') + '</p>' +
        '<button type="button" class="hero-cta gm-res-next">' + (Y.round < Y.plan.length ? 'Next round &rarr;' : 'See your score') + '</button>';
      res.hidden = false; $('year-pick').hidden = true; res.classList.remove('gm-enter'); void res.offsetWidth; res.classList.add('gm-enter');
      countUp($('year-score'), Y.score, 700); bump($('year-score')); rounds();
      var nb = res.querySelector('.gm-res-next'); nb.addEventListener('click', function () { if (Y.round < Y.plan.length) next(); else finish(); }); nb.focus({ preventScroll: true });
    }
    $('year-go').addEventListener('click', guess);
    function finish() {
      var b = best('year'), isBest = !b || Y.score > b, s = Y.score >= 400 ? 3 : Y.score >= 250 ? 2 : 1;
      if (isBest) { setBest('year', Y.score); $('year-best').textContent = 'Best ' + Y.score; }
      $('year-res').hidden = true; $('year-q').innerHTML = 'Game over: <b>' + Y.score + '</b> of ' + (Y.plan.length * 100) + ' points.';
      var dn = $('year-done');
      dn.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + Y.score + ' of ' + (Y.plan.length * 100) + ' points</p>' + (isBest ? '<p class="gm-newbest">New best!</p>' : '') +
        '<ol class="gm-sum">' + Y.results.map(function (r) { return '<li><span>' + escHtml(r.n) + '</span><span>' + (r.d ? r.d.toLocaleString('en-GB') + ' yrs off' : 'spot on') + '</span><b>+' + r.pts + '</b></li>'; }).join('') + '</ol>' +
        '<div class="gm-done-row">' + shareBtn() + '<button type="button" class="hero-cta gm-done-btn">Play again</button></div></div>';
      share(dn, 'Guess the Year: ' + Y.score + ' of ' + (Y.plan.length * 100) + ' points at The Epoch Institute', 'year', { title: 'Guess the Year', score: String(Y.score), unit: 'of ' + (Y.plan.length * 100) + ' points', stars: s,
        pics: Y.plan.map(function (c, i) { var r = Y.results[i] || { pts: 0 }; return { src: c.img, label: c.name, sub: '+' + r.pts }; }) });
      dn.hidden = false; confetti(dn); Sfx.play('win');
      dn.querySelector('.gm-done-btn').addEventListener('click', newGame); dn.querySelector('.gm-done-btn').focus({ preventScroll: true });
    }
    $('year-new').addEventListener('click', newGame);
    var started = false;
    return { show: function () { if (!started) { started = true; newGame(); } fitScale(); } };
  })();
  MODS.year = Year;

  // ── History Connections ──────────────────────────────────────────────────────
  // Sixteen tiles to sort into four groups of four (connections-data.js, from scripts/connections.tsv): one puzzle a
  // day for everyone (UTC; #1 is 26 October 2026), four mistakes allowed, "One away" when three of the four belong
  // together, and a guess already made is not counted twice. The day's game (resumed after a reload), its squares and
  // the streak of days played are kept in epoch-games (conn-<number>, conn-streak); an earlier puzzle can be played
  // again for practice, which is not kept.
  var Conn = (function () {
    var PZ = typeof CONN_PUZZLES !== 'undefined' ? CONN_PUZZLES : [];
    var QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 9, 26) / 864e5), TODAY = Math.max(1, QDAY - DAY0 + 1);
    var EMO = ['', '🟨', '🟩', '🟦', '🟪'], K = { id: 0, num: 0, pz: null, items: [], order: [], sel: [], s: [], m: 0, h: [], k: [], done: false, practice: false, busy: false };
    function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function puzzle(num) { return PZ.length ? PZ[(num - 1) % PZ.length] : null; }
    function live(t) { $('conn-live').textContent = t; }
    function save() { setBest('conn-' + K.num, { s: K.s, m: K.m, h: K.h, k: K.k, done: K.done }); }
    function load(num, practice) {
      K.id++; K.num = num; K.practice = practice; K.pz = puzzle(num); K.sel = []; K.busy = false;
      if (!K.pz) { $('conn-grid').innerHTML = '<p class="gm-howto">The puzzles are on their way.</p>'; return; }
      var sv = best('conn-' + num);
      K.s = sv && sv.s ? sv.s.slice() : []; K.m = sv ? sv.m || 0 : 0; K.h = sv && sv.h ? sv.h.slice() : []; K.k = sv && sv.k ? sv.k.slice() : []; K.done = !!(sv && sv.done);
      K.items = []; K.pz.g.forEach(function (g, gi) { g[2].forEach(function (it) { K.items.push({ t: it[0], slug: it[1], g: gi }); }); });
      var r = rng(num * 7907 + 3); K.order = K.items.map(function (_, i) { return i; });   // the day's tile order is the same for everyone
      for (var i = K.order.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = K.order[i]; K.order[i] = K.order[j]; K.order[j] = t; }
      $('conn-done').hidden = true; $('conn-done').innerHTML = '';
      render(); live('');
      if (K.done) finish(true);
    }
    function band(gi, reveal) {
      var g = K.pz.g[gi];
      return '<div class="gm-cband gm-cl' + g[1] + (reveal ? ' is-reveal' : '') + '"><p class="gm-cband-t">' + escHtml(g[0]) + '</p><p class="gm-cband-i">' + g[2].map(function (it) { return escHtml(it[0]); }).join(' · ') + '</p></div>';
    }
    function dots() {
      var left = 4 - K.m;
      $('conn-left').innerHTML = 'Mistakes left <span>' + [0, 1, 2, 3].map(function (i) { return '<i class="' + (i < left ? 'on' : '') + '"></i>'; }).join('') + '</span>';
      $('conn-left').setAttribute('aria-label', left + (left === 1 ? ' mistake' : ' mistakes') + ' left');
    }
    function buttons() { $('conn-go').disabled = K.sel.length !== 4 || K.done; $('conn-clear').disabled = !K.sel.length || K.done; $('conn-shuffle').disabled = K.done; }
    function render() {
      $('conn-num').innerHTML = (K.practice ? 'Earlier: ' : 'Today: ') + 'Connections <b>#' + K.num + '</b>';
      var sk = best('conn-streak'); $('conn-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Played ' + sk.n + ' days in a row' : '';
      dots();
      $('conn-solved').innerHTML = K.s.map(function (gi) { return band(gi); }).join('');
      var left = K.order.filter(function (i) { return K.s.indexOf(K.items[i].g) < 0; });
      $('conn-grid').innerHTML = K.done ? '' : left.map(function (i) { return '<button type="button" class="gm-ct" data-i="' + i + '" aria-pressed="' + (K.sel.indexOf(i) >= 0) + '"><span>' + escHtml(K.items[i].t) + '</span></button>'; }).join('');
      buttons();
    }
    $('conn-grid').addEventListener('click', function (e) {
      var b = e.target.closest('.gm-ct'); if (!b || K.done || K.busy) return;
      var i = +b.getAttribute('data-i'), at = K.sel.indexOf(i);
      if (at >= 0) K.sel.splice(at, 1); else if (K.sel.length < 4) K.sel.push(i); else return;
      b.setAttribute('aria-pressed', String(at < 0)); Sfx.play('tap'); buttons(); live('');
    });
    function submit() {
      if (K.sel.length !== 4 || K.done || K.busy) return;
      var key = K.sel.slice().sort(function (a, b) { return a - b; }).join(',');
      if (K.k.indexOf(key) >= 0) { live('You have tried those four already.'); return; }
      var gs = K.sel.map(function (i) { return K.items[i].g; }), cnt = {}, top = 0, topG = -1;
      gs.forEach(function (g) { cnt[g] = (cnt[g] || 0) + 1; if (cnt[g] > top) { top = cnt[g]; topG = g; } });
      K.k.push(key); K.h.push(gs.map(function (g) { return K.pz.g[g][1]; }));
      var id = K.id, tiles = K.sel.map(function (i) { return $('conn-grid').querySelector('[data-i="' + i + '"]'); });
      K.busy = true;
      if (top === 4) {
        Sfx.play('good'); tiles.forEach(function (t) { if (t) t.classList.add('gm-ct-hit'); });
        K.s.push(topG); K.sel = []; if (K.s.length === 4) K.done = true; save();
        setTimeout(function () { if (id !== K.id) return; K.busy = false; render(); live('Right: ' + K.pz.g[topG][0] + '.'); if (K.done) finish(); }, reduce ? 0 : 420);
      } else {
        K.m++; if (K.m >= 4) K.done = true; save(); Sfx.play('bad');
        tiles.forEach(function (t) { if (t) { t.classList.remove('gm-shake'); void t.offsetWidth; t.classList.add('gm-shake'); } });
        dots(); bump($('conn-left')); live(top === 3 ? 'One away…' : 'Not a group.');
        setTimeout(function () { if (id !== K.id) return; K.busy = false; if (K.done) { K.sel = []; render(); finish(); } else buttons(); }, reduce ? 0 : 520);
      }
    }
    $('conn-go').addEventListener('click', submit);
    $('conn-clear').addEventListener('click', function () { K.sel = []; render(); live(''); });
    $('conn-shuffle').addEventListener('click', function () {
      var rest = K.order.filter(function (i) { return K.s.indexOf(K.items[i].g) < 0; }); shuffle(rest);
      K.order = K.order.filter(function (i) { return K.s.indexOf(K.items[i].g) >= 0; }).concat(rest); render();
    });
    // the end: the groups not found (in order of difficulty), the squares to share, every tile's encyclopedia entry
    function finish(again) {
      K.done = true;
      var won = K.s.length === 4, rest = [0, 1, 2, 3].filter(function (gi) { return K.s.indexOf(gi) < 0; }).sort(function (a, b) { return K.pz.g[a][1] - K.pz.g[b][1]; });
      $('conn-solved').innerHTML = K.s.map(function (gi) { return band(gi); }).join('') + rest.map(function (gi) { return band(gi, true); }).join('');
      $('conn-grid').innerHTML = ''; buttons();
      var sk = best('conn-streak') || { n: 0, last: 0 };
      if (!K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('conn-streak', sk); }
      var squares = K.h.map(function (row) { return row.map(function (l) { return EMO[l]; }).join(''); }).join('\n');
      var s = won ? (K.m === 0 ? 3 : K.m <= 2 ? 2 : 1) : 0, dn = $('conn-done');
      dn.innerHTML = '<div class="gm-done-card">' + (won ? stars(s) : '') + '<p class="gm-done-t">' + (won ? (K.m ? 'Solved, with ' + K.m + (K.m === 1 ? ' mistake' : ' mistakes') : 'Solved without a mistake!') : 'Out of guesses: ' + K.s.length + ' of 4 groups') + '</p>' +
        '<p class="gm-daily-sq gm-conn-sq" aria-label="Your guesses, in colours of the groups">' + squares.replace(/\n/g, '<br>') + '</p>' +
        '<p class="gm-done-s">Connections #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 ? ' · played ' + sk.n + ' days in a row' : '')) + ' · a new puzzle in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '</div>' +
        '<div class="gm-conn-links">' + [0, 1, 2, 3].sort(function (a, b) { return K.pz.g[a][1] - K.pz.g[b][1]; }).map(function (gi) { var g = K.pz.g[gi]; return '<p><i class="gm-cdot gm-cl' + g[1] + '"></i><b>' + escHtml(g[0]) + ':</b> ' + g[2].map(function (it) { return '<a href="' + escHtml(it[1].charAt(0) === '/' ? it[1] : '/encyclopedia/' + encodeURIComponent(it[1])) + '">' + escHtml(it[0]) + '</a>'; }).join(', ') + '</p>'; }).join('') + '</div>' +
        (K.practice ? '' : newsletterPrompt('connections')) + '</div>';
      share(dn, 'Epoch Connections #' + K.num + '\n' + squares, 'conn', { title: 'Connections #' + K.num, score: K.s.length + '/4', unit: won ? (K.m ? K.m + (K.m === 1 ? ' mistake' : ' mistakes') : 'no mistakes') : 'groups found', stars: won ? s : null, grid: K.h,
        note: sk.n > 1 && !K.practice ? 'Played ' + sk.n + ' days in a row' : '', cta: 'A new puzzle every day', url: 'the-epoch-institute.org/games#conn' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again) { if (won) { confetti(dn); Sfx.play('win'); } }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    // earlier puzzles, for practice
    var pick = $('conn-pick');
    function options() {
      var n = Math.min(TODAY - 1, PZ.length - 1), h = '<option value="' + TODAY + '">Today&rsquo;s puzzle (#' + TODAY + ')</option>';
      for (var i = TODAY - 1; i >= Math.max(1, TODAY - n); i--) h += '<option value="' + i + '">#' + i + (best('conn-' + i) && best('conn-' + i).done ? ' (played)' : '') + '</option>';
      pick.innerHTML = h; pick.parentNode.hidden = TODAY < 2 || !PZ.length;
    }
    pick.addEventListener('change', function () { WANT.conn = +pick.value; pastFirst('conn', pick, TODAY, load); });
    var started = false;
    return { show: function () { if (!started) { started = true; options(); pastFirst('conn', pick, TODAY, load); } }, open: function () { if (started && WANT.conn) pastFirst('conn', pick, TODAY, load); } };
  })();
  MODS.conn = Conn;

  // ── History Crossword ────────────────────────────────────────────────────────
  // A 12 x 12 crossword of history a day, the same for everyone (UTC; #1 is 27 October 2026), from crossword-data.js
  // (loaded when the tab first opens; scripts/make-crosswords.ps1 and scripts/crossword-words.tsv). Tap a square, tap
  // it again to turn, and type: the letters on screen on touch screens, the keyboard elsewhere (arrows move, Tab goes to
  // the next clue, Space turns). Check marks the wrong letters, Reveal gives a letter or a word, Show the answers ends the
  // game. The day's grid, time, checks and reveals are kept in epoch-games (cw-<number>), with the streak of days
  // solved (cw-streak); an earlier puzzle can be played again for practice, which is not kept.
  var Cross = (function () {
    var N = 12, QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 9, 27) / 864e5), TODAY = Math.max(1, QDAY - DAY0 + 1);
    var D = null, K = { id: 0, num: 0, ws: [], at: [], sol: [], g: [], cur: -1, dir: 0, t: 0, c: 0, r: 0, wrong: {}, shown: {}, done: false, gave: false, practice: false };
    var grid = $('cw-grid'), touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    function live(t) { $('cw-live').textContent = t; }
    function helpOn(on) { ['cw-check', 'cw-rletter', 'cw-rword', 'cw-show'].forEach(function (id) { $(id).disabled = !on; }); }
    function puzzle(num) { return D && D.p.length ? D.p[(num - 1) % D.p.length] : null; }
    function clock(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    function enumOf(a) { return '(' + a.split(/[ -]/).map(function (w) { return w.length; }).join(',') + ')'; }
    function save() {
      if (!K.num) return;
      setBest('cw-' + K.num, { g: K.g.map(function (ch) { return ch || '.'; }).join(''), t: K.t, c: K.c, r: K.r, w: Object.keys(K.wrong).map(Number), s: Object.keys(K.shown).map(Number), done: K.done, gave: K.gave });
    }
    // the answers, their cells and numbers (a number for every cell that starts an answer, row by row)
    function load(num, practice) {
      K.id++; K.num = num; K.practice = practice;
      var pz = puzzle(num);
      if (!pz) { grid.innerHTML = '<p class="gm-howto">The crosswords are on their way.</p>'; return; }
      K.ws = []; K.sol = new Array(N * N).fill(''); K.at = new Array(N * N);
      for (var i = 0; i < pz.length; i += 4) {
        var w = D.w[pz[i]], d = pz[i + 1], r0 = pz[i + 2], c0 = pz[i + 3], letters = w[0].replace(/[ -]/g, ''), cells = [];
        for (var k = 0; k < letters.length; k++) { var ix = (r0 + (d ? k : 0)) * N + c0 + (d ? 0 : k); cells.push(ix); K.sol[ix] = letters[k]; (K.at[ix] = K.at[ix] || [])[d] = K.ws.length; }
        K.ws.push({ d: d, cells: cells, ans: w[0], clue: w[1], slug: w[2], start: cells[0] });
      }
      var starts = K.ws.map(function (w) { return w.start; }).filter(function (v, j, a) { return a.indexOf(v) === j; }).sort(function (a, b) { return a - b; });
      K.ws.forEach(function (w) { w.num = starts.indexOf(w.start) + 1; });
      K.order = K.ws.map(function (_, j) { return j; }).sort(function (a, b) { return K.ws[a].d - K.ws[b].d || K.ws[a].num - K.ws[b].num; });
      var sv = best('cw-' + num);
      K.g = sv && sv.g ? sv.g.split('').map(function (ch) { return ch === '.' ? '' : ch; }) : new Array(N * N).fill('');
      K.t = sv ? sv.t || 0 : 0; K.c = sv ? sv.c || 0 : 0; K.r = sv ? sv.r || 0 : 0; K.done = !!(sv && sv.done); K.gave = !!(sv && sv.gave);
      K.wrong = {}; (sv && sv.w || []).forEach(function (ix) { K.wrong[ix] = 1; }); K.shown = {}; (sv && sv.s || []).forEach(function (ix) { K.shown[ix] = 1; });
      K.cur = K.ws[K.order[0]].start; K.dir = K.ws[K.order[0]].d;
      $('cw-done').hidden = true; $('cw-done').innerHTML = ''; helpOn(true);
      build(); clues(); paint(); stats(); live('');
      if (K.done) finish(true);
    }
    function build() {
      var h = '', numAt = {};
      K.ws.forEach(function (w) { numAt[w.start] = w.num; });
      for (var ix = 0; ix < N * N; ix++) {
        if (!K.sol[ix]) { h += '<span class="gm-cw-x" aria-hidden="true"></span>'; continue; }
        h += '<span class="gm-cw-c" data-i="' + ix + '">' + (numAt[ix] ? '<i>' + numAt[ix] + '</i>' : '') + '<b></b></span>';
      }
      grid.innerHTML = h;
    }
    function clues() {
      [0, 1].forEach(function (d) {
        $(d ? 'cw-down' : 'cw-across').innerHTML = K.order.filter(function (j) { return K.ws[j].d === d; }).map(function (j) {
          var w = K.ws[j]; return '<li data-w="' + j + '"><button type="button"><b>' + w.num + '</b> ' + escHtml(w.clue) + ' <span>' + enumOf(w.ans) + '</span></button></li>';
        }).join('');
      });
    }
    function word() { var a = K.at[K.cur]; return a ? (a[K.dir] != null ? a[K.dir] : a[1 - K.dir]) : null; }
    function paint() {
      var wj = word(), w = wj != null ? K.ws[wj] : null;
      if (w) K.dir = w.d;
      Array.prototype.forEach.call(grid.querySelectorAll('.gm-cw-c'), function (el) {
        var ix = +el.getAttribute('data-i');
        el.querySelector('b').textContent = K.done && K.gave && !K.g[ix] ? K.sol[ix] : K.g[ix];
        el.classList.toggle('is-word', !!w && w.cells.indexOf(ix) >= 0 && !K.done);
        el.classList.toggle('is-cur', ix === K.cur && !K.done);
        el.classList.toggle('is-wrong', !!K.wrong[ix]);
        el.classList.toggle('is-shown', !!K.shown[ix] || (K.done && K.gave && !K.g[ix]));
      });
      Array.prototype.forEach.call(document.querySelectorAll('#cw-across li, #cw-down li'), function (li) {
        var j = +li.getAttribute('data-w'), ww = K.ws[j];
        li.classList.toggle('is-on', j === wj && !K.done);
        li.classList.toggle('is-full', ww.cells.every(function (ix) { return K.g[ix]; }));
      });
      $('cw-clue').innerHTML = w && !K.done ? '<b>' + w.num + ' ' + (w.d ? 'Down' : 'Across') + '</b> ' + escHtml(w.clue) + ' <span>' + enumOf(w.ans) + '</span>' : '';
    }
    function stats() {
      $('cw-num').innerHTML = (K.practice ? 'Earlier: ' : K.num === TODAY ? 'Today: ' : '') + 'Crossword <b>#' + K.num + '</b>';
      $('cw-time').textContent = kids() ? '' : clock(K.t);
      var sk = best('cw-streak'); $('cw-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Solved ' + sk.n + ' days in a row' : '';
    }
    // the clock runs while the page is in view and the game is on
    setInterval(function () { if (!K.num || K.done || document.hidden || current !== 'cross') return; K.t++; if (!kids()) $('cw-time').textContent = clock(K.t); if (K.t % 10 === 0) save(); }, 1000);
    function select(ix, dir) { if (!K.sol[ix]) return; K.cur = ix; if (dir != null) K.dir = dir; paint(); }
    function step(n) {   // to the next (n = 1) or previous cell of the current answer
      var w = K.ws[word()], k = w.cells.indexOf(K.cur) + n; if (k >= 0 && k < w.cells.length) K.cur = w.cells[k];
    }
    function goWord(n) {
      var at = K.order.indexOf(word()), j = K.order[(at + n + K.order.length) % K.order.length], w = K.ws[j];
      K.dir = w.d; K.cur = w.cells.filter(function (ix) { return !K.g[ix]; })[0]; if (K.cur == null) K.cur = w.start; paint();
    }
    function type(ch) {
      if (K.done || K.cur < 0) return;
      if (K.shown[K.cur]) { step(1); paint(); return; }
      K.g[K.cur] = ch; delete K.wrong[K.cur]; Sfx.play('tap');
      step(1); paint(); save(); full();
    }
    function erase() {
      if (K.done || K.cur < 0) return;
      if (!K.g[K.cur] || K.shown[K.cur]) step(-1);
      if (!K.shown[K.cur]) { K.g[K.cur] = ''; delete K.wrong[K.cur]; }
      paint(); save();
    }
    function move(dr, dc) {
      var r = Math.floor(K.cur / N), c = K.cur % N;
      for (var s = 1; s < N; s++) { var rr = r + dr * s, cc = c + dc * s; if (rr < 0 || rr >= N || cc < 0 || cc >= N) return; if (K.sol[rr * N + cc]) { select(rr * N + cc, dr ? 1 : 0); return; } }
    }
    // a full grid: solved, or a hint that something is wrong
    function full() {
      if (K.sol.some(function (ch, ix) { return ch && !K.g[ix]; })) return;
      if (K.sol.every(function (ch, ix) { return !ch || K.g[ix] === ch; })) { K.done = true; save(); finish(); }
      else live('The grid is full, but something is not right yet: Check will show you where.');
    }
    grid.addEventListener('click', function (e) {
      var el = e.target.closest('.gm-cw-c'); if (!el || K.done) return;
      var ix = +el.getAttribute('data-i'), a = K.at[ix];
      if (ix === K.cur && a[0] != null && a[1] != null) K.dir = 1 - K.dir;   // a second tap turns
      select(ix); if (!touch) grid.focus();
    });
    grid.addEventListener('keydown', function (e) {
      if (K.done || e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key;
      if (/^[a-z]$/i.test(k)) { e.preventDefault(); type(k.toUpperCase()); }
      else if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); erase(); }
      else if (k === 'ArrowRight') { e.preventDefault(); move(0, 1); } else if (k === 'ArrowLeft') { e.preventDefault(); move(0, -1); }
      else if (k === 'ArrowDown') { e.preventDefault(); move(1, 0); } else if (k === 'ArrowUp') { e.preventDefault(); move(-1, 0); }
      else if (k === 'Tab') { e.preventDefault(); goWord(e.shiftKey ? -1 : 1); }
      else if (k === ' ' || k === 'Enter') { e.preventDefault(); var a = K.at[K.cur]; if (a[0] != null && a[1] != null) { K.dir = 1 - K.dir; paint(); } }
    });
    $('cw-prev').addEventListener('click', function () { goWord(-1); }); $('cw-next').addEventListener('click', function () { goWord(1); });
    ['cw-across', 'cw-down'].forEach(function (id) { $(id).addEventListener('click', function (e) { var li = e.target.closest('li'); if (!li || K.done) return; var w = K.ws[+li.getAttribute('data-w')]; K.dir = w.d; select(w.cells.filter(function (ix) { return !K.g[ix]; })[0] || w.start); if (!touch) grid.focus(); }); });
    // the letters on screen (touch screens): the page never brings up the phone's own keyboard
    $('cw-kb').innerHTML = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map(function (row, i) {
      return '<div>' + row.split('').map(function (ch) { return '<button type="button" data-k="' + ch + '">' + ch + '</button>'; }).join('') + (i === 2 ? '<button type="button" class="gm-cw-del" data-k="del" aria-label="Delete">&#9003;</button>' : '') + '</div>';
    }).join('');
    $('cw-kb').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var k = b.getAttribute('data-k'); if (k === 'del') erase(); else type(k); });
    // help: Check marks the wrong letters; Reveal gives the square or the answer; Show the answers ends the game
    $('cw-check').addEventListener('click', function () {
      if (K.done) return; var n = 0;
      K.sol.forEach(function (ch, ix) { if (ch && K.g[ix] && K.g[ix] !== ch) { K.wrong[ix] = 1; n++; } });
      K.c++; paint(); save(); live(n ? n + (n === 1 ? ' letter is' : ' letters are') + ' wrong: they are marked.' : 'Every letter so far is right.');
    });
    function reveal(cells) {
      cells.forEach(function (ix) { if (K.g[ix] !== K.sol[ix]) { K.g[ix] = K.sol[ix]; K.shown[ix] = 1; delete K.wrong[ix]; } });
      K.r++; paint(); save(); full();
    }
    $('cw-rletter').addEventListener('click', function () { if (!K.done && K.cur >= 0) { reveal([K.cur]); } });
    $('cw-rword').addEventListener('click', function () { if (!K.done && K.cur >= 0) reveal(K.ws[word()].cells); });
    var sure = 0;
    $('cw-show').addEventListener('click', function () {
      if (K.done) return; var b = this;
      if (!sure) { b.textContent = 'Sure? Show them'; sure = setTimeout(function () { sure = 0; b.textContent = 'Show the answers'; }, 3500); return; }
      clearTimeout(sure); sure = 0; b.textContent = 'Show the answers';
      K.done = true; K.gave = true; save(); finish();
    });
    // the end: time and help, the answers with their entries, the poster (the grid's shape, no letters)
    function finish(again) {
      K.done = true; paint(); stats(); helpOn(false);
      var solved = !K.gave, s = !solved ? 0 : K.r ? 1 : K.c ? 2 : 3, sk = best('cw-streak') || { n: 0, last: 0 };
      if (solved && !K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('cw-streak', sk); }
      var help = K.r ? K.r + (K.r === 1 ? ' reveal' : ' reveals') : K.c ? K.c + (K.c === 1 ? ' check' : ' checks') : 'no help', t = clock(K.t);
      var title = solved ? (kids() ? 'Solved' : 'Solved in ' + t) + (help === 'no help' ? ' with no help!' : ', with ' + help) : 'The answers';
      var ans = function (d) { return K.order.filter(function (j) { return K.ws[j].d === d; }).map(function (j) { var w = K.ws[j]; return '<li><b>' + w.num + '</b> <a href="/encyclopedia/' + encodeURIComponent(w.slug) + '">' + escHtml(w.ans) + '</a></li>'; }).join(''); };
      var dn = $('cw-done');
      dn.innerHTML = '<div class="gm-done-card">' + (solved ? stars(s) : '') + '<p class="gm-done-t">' + escHtml(title) + '</p>' +
        '<p class="gm-done-s">Crossword #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 && solved ? ' · solved ' + sk.n + ' days in a row' : '')) + ' · a new crossword in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '</div>' +
        '<div class="gm-cw-ans"><div><p class="gm-cw-h">Across</p><ol>' + ans(0) + '</ol></div><div><p class="gm-cw-h">Down</p><ol>' + ans(1) + '</ol></div></div>' +
        (K.practice ? '' : newsletterPrompt('crossword')) + '</div>';
      var shape = []; for (var r = 0; r < N; r++) { var row = ''; for (var c = 0; c < N; c++) row += K.sol[r * N + c] ? '1' : '0'; shape.push(row); }
      share(dn, 'Epoch Crossword #' + K.num + ': ' + (solved ? (kids() ? 'solved' : t) + ', ' + help : 'answers shown'), 'cross', { title: 'Crossword #' + K.num, score: solved ? (kids() ? '✓' : t) : '—', unit: solved ? help : 'answers shown', stars: solved ? s : null, cw: shape,
        note: sk.n > 1 && solved && !K.practice ? 'Solved ' + sk.n + ' days in a row' : '', cta: 'A new crossword every day', url: 'the-epoch-institute.org/games#cross' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again && solved) { confetti(dn); Sfx.play('win'); }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    // earlier puzzles, for practice
    var pick = $('cw-pick');
    function options() {
      var n = Math.min(TODAY - 1, D.p.length - 1), h = '<option value="' + TODAY + '">Today&rsquo;s crossword (#' + TODAY + ')</option>';
      for (var i = TODAY - 1; i >= Math.max(1, TODAY - n); i--) h += '<option value="' + i + '">#' + i + (best('cw-' + i) && best('cw-' + i).done ? ' (played)' : '') + '</option>';
      pick.innerHTML = h; pick.parentNode.hidden = TODAY < 2;
    }
    pick.addEventListener('change', function () { WANT.cross = +pick.value; pastFirst('cross', pick, TODAY, load); });
    var started = false;
    return { show: function () {
      if (started) return; started = true;
      $('cw-kb').hidden = !touch;
      var s = document.createElement('script'); s.src = typeof CW_SRC !== 'undefined' ? CW_SRC : '/crossword-data.js';
      s.onload = function () { D = typeof CW_DATA !== 'undefined' ? CW_DATA : null; if (!D) return; options(); pastFirst('cross', pick, TODAY, load); };
      s.onerror = function () { grid.innerHTML = '<p class="gm-howto">The crossword could not be loaded. Please try again later.</p>'; };
      document.head.appendChild(s);
    }, open: function () { if (D && WANT.cross) pastFirst('cross', pick, TODAY, load); } };
  })();
  MODS.cross = Cross;

  // ── Who Said It? ─────────────────────────────────────────────────────────────
  // Five quotations a day, the same for everyone (UTC; #1 is 28 October 2026), from said-data.js (loaded when the tab
  // first opens; scripts/fetch-quotes.ps1 imports each quotation's exact words from a free source, nothing is typed):
  // choose who said it among four portraits, in an order fixed for the day. The answer names the work, the translation
  // and the source. The day's answers and the streak are kept in epoch-games (said-<number> {m: '10110', done},
  // said-streak); an earlier round can be played again for practice, which is not kept.
  var Said = (function () {
    var D = null, N = 5, QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 9, 28) / 864e5), TODAY = Math.max(1, QDAY - DAY0 + 1);
    var K = { id: 0, num: 0, qs: [], i: 0, m: '', done: false, practice: false, answered: false }, board = $('said-board');
    function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function round(num) { var out = []; for (var k = 0; k < N; k++) out.push(D.q[((num - 1) * N + k) % D.q.length]); return out; }
    function person(i) { var p = D.p[i]; return { slug: p[0], name: p[1], dates: p[2], img: p[3] }; }
    function save() { setBest('said-' + K.num, { m: K.m, done: K.done }); }
    function load(num, practice) {
      K.id++; K.num = num; K.practice = practice; K.qs = round(num);
      var sv = best('said-' + num);
      K.m = sv && sv.m ? String(sv.m) : ''; K.done = !!(sv && sv.done); K.i = K.m.length; K.answered = false;
      $('said-num').innerHTML = (practice ? 'Earlier: ' : 'Today: ') + 'Who Said It? <b>#' + num + '</b>';
      var sk = best('said-streak'); $('said-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Played ' + sk.n + ' days in a row' : '';
      $('said-done').hidden = true; $('said-done').innerHTML = '';
      if (K.done || K.i >= N) finish(true); else ask();
    }
    function dots() { return '<ol class="gm-said-dots" aria-hidden="true">' + K.qs.map(function (q, k) { return '<li class="' + (k < K.m.length ? (K.m.charAt(k) === '1' ? 'ok' : 'no') : k === K.i && !K.done ? 'now' : '') + '"></li>'; }).join('') + '</ol>'; }
    function order(q, k) {   // the speaker and the three others, shuffled the same way for everyone that day
      var a = [q[1]].concat(q[7]), r = rng(K.num * 131 + k * 17 + 7);
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    function face(p, cls) { return p.img ? '<img class="' + cls + '" src="' + escHtml(p.img) + '" alt="" width="64" height="64" loading="lazy">' : '<span class="' + cls + ' gm-said-mono" aria-hidden="true">' + escHtml(p.name.charAt(0)) + '</span>'; }
    function source(q) {   // the work, the translation ("original": written in English), how the words reach us, the page
      return '<p class="gm-said-src">' + escHtml(q[2]) + (q[3] && q[3] !== 'original' ? ', ' + escHtml(q[3]) : '') + (q[8] ? '; ' + escHtml(q[8]) : '') + '. <a href="' + escHtml(q[4]) + '" target="_blank" rel="noopener">' + escHtml(q[5]) + '</a>' + (q[6] ? ' &middot; ' + escHtml(q[6]) : '') + '</p>';
    }
    function ask() {
      var q = K.qs[K.i]; K.answered = false;
      board.innerHTML = dots() + '<figure class="gm-said-q"><blockquote><p>' + escHtml(q[0]) + '</p></blockquote><figcaption>Quotation ' + (K.i + 1) + ' of ' + N + ': who said it?</figcaption></figure>' +
        '<div class="gm-said-opts" role="group" aria-label="Who said it?">' + order(q, K.i).map(function (pi) { var p = person(pi); return '<button type="button" class="gm-said-o" data-p="' + pi + '">' + face(p, 'gm-said-img') + '<span class="gm-said-n">' + escHtml(p.name) + '</span><span class="gm-said-d">' + escHtml(p.dates) + '</span></button>'; }).join('') + '</div>' +
        '<div class="gm-said-res" aria-live="polite"></div>';
    }
    function pick(pi) {
      if (K.answered || K.done) return; K.answered = true;
      var q = K.qs[K.i], ok = pi === q[1], sp = person(q[1]);
      K.m += ok ? '1' : '0'; save(); Sfx.play(ok ? 'good' : 'bad');
      [].forEach.call(board.querySelectorAll('.gm-said-o'), function (b) { var p = +b.getAttribute('data-p'); b.disabled = true; if (p === q[1]) b.classList.add('is-right'); else if (p === pi) b.classList.add('is-wrong'); });
      board.querySelector('.gm-said-dots').outerHTML = dots();
      board.querySelector('.gm-said-res').innerHTML = '<p class="gm-said-who"><b>' + (ok ? 'Right!' : 'Not this time.') + '</b> ' + escHtml(sp.name) + ' <span>(' + escHtml(sp.dates) + ')</span></p>' + source(q) +
        '<p class="gm-said-acts"><a href="/encyclopedia/' + encodeURIComponent(sp.slug) + '">About ' + escHtml(sp.name) + ' &rarr;</a><button type="button" class="hero-cta" data-next>' + (K.i + 1 < N ? 'Next quotation &rarr;' : 'See your score') + '</button></p>';
      var nb = board.querySelector('[data-next]'); if (nb) nb.focus({ preventScroll: true });
    }
    board.addEventListener('click', function (e) {
      var b = e.target.closest('.gm-said-o'); if (b) { pick(+b.getAttribute('data-p')); return; }
      if (e.target.closest('[data-next]')) { K.i++; if (K.i < N) { ask(); var f = board.querySelector('.gm-said-o'); if (f) f.focus({ preventScroll: true }); } else finish(); }
    });
    // the end: the score and its squares, the five quotations with their speakers and sources, the countdown, Share
    function finish(again) {
      K.done = true; save();
      var n = K.m.split('').filter(function (x) { return x === '1'; }).length, s = n === N ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0;
      var squares = K.m.split('').map(function (x) { return x === '1' ? '🟩' : '🟥'; }).join(''), sk = best('said-streak') || { n: 0, last: 0 };
      if (!K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('said-streak', sk); }
      board.innerHTML = dots() + '<ol class="gm-said-rev">' + K.qs.map(function (q, k) { var sp = person(q[1]); return '<li class="' + (K.m.charAt(k) === '1' ? 'ok' : 'no') + '">' + face(sp, 'gm-said-img') + '<div><p class="gm-said-rq">&ldquo;' + escHtml(q[0]) + '&rdquo;</p><p class="gm-said-who"><a href="/encyclopedia/' + encodeURIComponent(sp.slug) + '">' + escHtml(sp.name) + '</a> <span>(' + escHtml(sp.dates) + ')</span></p>' + source(q) + '</div></li>'; }).join('') + '</ol>';
      var dn = $('said-done');
      dn.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + (n === N ? 'All five right!' : n + ' of ' + N + ' right') + '</p>' +
        '<p class="gm-daily-sq" aria-label="Your answers: ' + n + ' right">' + squares + '</p>' +
        '<p class="gm-done-s">Who Said It? #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 ? ' · played ' + sk.n + ' days in a row' : '')) + ' · five new quotations in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '</div>' + (K.practice ? '' : newsletterPrompt('said')) + '</div>';
      share(dn, 'Epoch Who Said It? #' + K.num + ': ' + n + '/' + N + '\n' + squares, 'said', { title: 'Who Said It? #' + K.num, score: n + '/' + N, unit: 'right today', stars: s, squares: K.m,
        note: sk.n > 1 && !K.practice ? 'Played ' + sk.n + ' days in a row' : '', cta: 'Five quotations every day', url: 'the-epoch-institute.org/games#said' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again && n >= 4) { confetti(dn); Sfx.play('win'); }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    // earlier rounds, for practice
    var pickEl = $('said-pick');
    function options() {
      var n = Math.min(TODAY - 1, 60), h = '<option value="' + TODAY + '">Today&rsquo;s quotations (#' + TODAY + ')</option>';
      for (var i = TODAY - 1; i >= Math.max(1, TODAY - n); i--) h += '<option value="' + i + '">#' + i + (best('said-' + i) && best('said-' + i).done ? ' (played)' : '') + '</option>';
      pickEl.innerHTML = h; pickEl.parentNode.hidden = TODAY < 2;
    }
    pickEl.addEventListener('change', function () { WANT.said = +pickEl.value; pastFirst('said', pickEl, TODAY, load); });
    var started = false;
    return { show: function () {
      if (started) return; started = true;
      var s = document.createElement('script'); s.src = typeof SAID_SRC !== 'undefined' ? SAID_SRC : '/said-data.js';
      s.onload = function () { D = typeof SAID !== 'undefined' ? SAID : null; if (!D || !D.q.length) { board.innerHTML = '<p class="gm-howto">The quotations are on their way.</p>'; return; } options(); pastFirst('said', pickEl, TODAY, load); };
      s.onerror = function () { board.innerHTML = '<p class="gm-howto">The quotations could not be loaded. Please try again later.</p>'; };
      document.head.appendChild(s);
    }, open: function () { if (D && WANT.said) pastFirst('said', pickEl, TODAY, load); } };
  })();
  MODS.said = Said;

  // ── Where Is This Song From? (#songq, Nov 2026): five songs a day, the same for everyone (UTC; #1 = 3 Nov 2026), dealt
  // in order from songq-data.js (SONGQ, by the builder: the songs whose words are printed). A few lines of each in its
  // own words (the English below, shown on request), and four regions to choose from: the song's own and three others
  // drawn by the day. epoch-games songq-<number> {m: '10110', done}, songq-streak {n, last, b}. Kids mode: Kids songs.
  var SongQ = (function () {
    var D = null, N = 5, QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 10, 3) / 864e5), TODAY = Math.max(1, QDAY - DAY0 + 1);
    var K = { num: 0, qs: [], i: 0, m: '', done: false, practice: false, answered: false }, board = $('songq-board');
    var REG = ['Ancient Near East', 'Egypt & North Africa', 'Sub-Saharan Africa', 'Europe', 'Islamic Caliphates & Middle East', 'Central & East Asia', 'South & Southeast Asia', 'Americas', 'Oceania'];
    function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function pool() { return kids() ? D.filter(function (s) { return s[8]; }) : D; }
    // a song dealt again (the pool goes round every P.length / 5 days) shows its next stanza: pass n, stanza n mod count
    function stanza(s, pass) { var o = s[6]; if (!o.length || typeof o[0] === 'string') return s; var j = pass % o.length, q = s.slice(); q[6] = o[j]; q[7] = s[7][j] || []; return q; }
    function round(num) { var P = pool(), out = []; for (var k = 0; k < N && P.length; k++) { var i = (num - 1) * N + k; out.push(stanza(P[i % P.length], Math.floor(i / P.length))); } return out; }
    function key(num) { return 'songq-' + (kids() ? 'k' : '') + num; }
    function save() { setBest(key(K.num), { m: K.m, done: K.done }); }
    function load(num, practice) {
      K.num = num; K.practice = practice; K.qs = round(num);
      var sv = best(key(num));
      K.m = sv && sv.m ? String(sv.m) : ''; K.done = !!(sv && sv.done); K.i = K.m.length; K.answered = false;
      $('songq-num').innerHTML = (practice ? 'Earlier: ' : 'Today: ') + 'Where Is This Song From? <b>#' + num + '</b>';
      var sk = best('songq-streak'); $('songq-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Played ' + sk.n + ' days in a row' : '';
      $('songq-done').hidden = true; $('songq-done').innerHTML = '';
      if (K.done || K.i >= N) finish(true); else ask();
    }
    function dots() { return '<ol class="gm-said-dots" aria-hidden="true">' + K.qs.map(function (q, k) { return '<li class="' + (k < K.m.length ? (K.m.charAt(k) === '1' ? 'ok' : 'no') : k === K.i && !K.done ? 'now' : '') + '"></li>'; }).join('') + '</ol>'; }
    function options(q, k) {   // the song's region and three others, the same for everyone that day
      var r = rng(K.num * 97 + k * 13 + 3), others = REG.filter(function (x) { return x !== q[2]; });
      for (var i = others.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = others[i]; others[i] = others[j]; others[j] = t; }
      var a = [q[2]].concat(others.slice(0, 3));
      for (i = a.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    function lines(arr) { return arr.map(function (l) { return '<span>' + escHtml(l) + '</span>'; }).join(''); }
    function ask() {
      var q = K.qs[K.i]; K.answered = false;
      board.innerHTML = dots() + '<figure class="gm-said-q gm-songq-q"><blockquote><p class="gm-songq-l">' + lines(q[6]) + '</p></blockquote>' +
        (q[7].length ? '<details class="gm-songq-en"><summary>Show the English</summary><p class="gm-songq-l">' + lines(q[7]) + '</p></details>' : '') +
        '<figcaption>Song ' + (K.i + 1) + ' of ' + N + ': where is it from?</figcaption></figure>' +
        '<div class="gm-said-opts gm-songq-opts" role="group" aria-label="Where is it from?">' + options(q, K.i).map(function (r) { return '<button type="button" class="gm-said-o gm-songq-o" data-r="' + escHtml(r) + '"><span class="gm-said-n">' + escHtml(r) + '</span></button>'; }).join('') + '</div>' +
        '<div class="gm-said-res" aria-live="polite"></div>';
    }
    function pick(r) {
      if (K.answered || K.done) return; K.answered = true;
      var q = K.qs[K.i], ok = r === q[2];
      K.m += ok ? '1' : '0'; save(); Sfx.play(ok ? 'good' : 'bad');
      [].forEach.call(board.querySelectorAll('.gm-songq-o'), function (b) { var v = b.getAttribute('data-r'); b.disabled = true; if (v === q[2]) b.classList.add('is-right'); else if (v === r) b.classList.add('is-wrong'); });
      board.querySelector('.gm-said-dots').outerHTML = dots();
      board.querySelector('.gm-said-res').innerHTML = '<p class="gm-said-who"><b>' + (ok ? 'Right!' : 'Not this time.') + '</b> ' + escHtml(q[1]) + ' <span>(' + escHtml(q[5]) + ')</span></p>' +
        '<p class="gm-said-src">' + escHtml(q[3]) + ' &middot; ' + escHtml(q[4]) + ' &middot; ' + escHtml(q[2]) + '</p>' +
        '<p class="gm-said-acts"><a href="/songs/' + encodeURIComponent(q[0]) + '">Its story, words and a performance &rarr;</a><button type="button" class="hero-cta" data-next>' + (K.i + 1 < N ? 'Next song &rarr;' : 'See your score') + '</button></p>';
      var nb = board.querySelector('[data-next]'); if (nb) nb.focus({ preventScroll: true });
    }
    board.addEventListener('click', function (e) {
      var b = e.target.closest('.gm-songq-o'); if (b) { pick(b.getAttribute('data-r')); return; }
      if (e.target.closest('[data-next]')) { K.i++; if (K.i < N) { ask(); var f = board.querySelector('.gm-songq-o'); if (f) f.focus({ preventScroll: true }); } else finish(); }
    });
    function finish(again) {
      K.done = true; save();
      var n = K.m.split('').filter(function (x) { return x === '1'; }).length, s = n === N ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0;
      var squares = K.m.split('').map(function (x) { return x === '1' ? '🟩' : '🟥'; }).join(''), sk = best('songq-streak') || { n: 0, last: 0 };
      if (!K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('songq-streak', sk); }
      board.innerHTML = dots() + '<ol class="gm-said-rev gm-songq-rev">' + K.qs.map(function (q, k) { return '<li class="' + (K.m.charAt(k) === '1' ? 'ok' : 'no') + '"><span class="gm-said-img gm-said-mono" aria-hidden="true">&#9835;</span><div><p class="gm-said-rq gm-songq-l">' + lines(q[6].slice(0, 2)) + '</p><p class="gm-said-who"><a href="/songs/' + encodeURIComponent(q[0]) + '">' + escHtml(q[1]) + '</a> <span>(' + escHtml(q[5]) + ')</span></p><p class="gm-said-src">' + escHtml(q[3]) + ' &middot; ' + escHtml(q[2]) + '</p></div></li>'; }).join('') + '</ol>';
      var dn = $('songq-done');
      dn.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + (n === N ? 'All five placed!' : n + ' of ' + N + ' right') + '</p>' +
        '<p class="gm-daily-sq" aria-label="Your answers: ' + n + ' right">' + squares + '</p>' +
        '<p class="gm-done-s">Where Is This Song From? #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 ? ' · played ' + sk.n + ' days in a row' : '')) + ' · five new songs in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '</div>' + (K.practice ? '' : newsletterPrompt('songq')) + '</div>';
      share(dn, 'Epoch Where Is This Song From? #' + K.num + ': ' + n + '/' + N + '\n' + squares, 'songq', { title: 'Where Is This Song From? #' + K.num, score: n + '/' + N, unit: 'placed today', stars: s, squares: K.m,
        note: sk.n > 1 && !K.practice ? 'Played ' + sk.n + ' days in a row' : '', cta: 'Five songs every day', url: 'the-epoch-institute.org/games#songq' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again && n >= 4) { confetti(dn); Sfx.play('win'); }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    var pickEl = $('songq-pick');
    function opts() {
      var n = Math.min(TODAY - 1, 60), h = '<option value="' + TODAY + '">Today&rsquo;s songs (#' + TODAY + ')</option>';
      for (var i = TODAY - 1; i >= Math.max(1, TODAY - n); i--) h += '<option value="' + i + '">#' + i + (best(key(i)) && best(key(i)).done ? ' (played)' : '') + '</option>';
      pickEl.innerHTML = h; pickEl.parentNode.hidden = TODAY < 2;
    }
    pickEl.addEventListener('change', function () { WANT.songq = +pickEl.value; pastFirst('songq', pickEl, TODAY, load); });
    var started = false;
    return { show: function () {
      if (started) return; started = true;
      var s = document.createElement('script'); s.src = typeof SONGQ_SRC !== 'undefined' ? SONGQ_SRC : '/songq-data.js';
      s.onload = function () { D = typeof SONGQ !== 'undefined' ? SONGQ : null; if (!D || !D.length) { board.innerHTML = '<p class="gm-howto">The songs are on their way.</p>'; return; } opts(); pastFirst('songq', pickEl, TODAY, load); };
      s.onerror = function () { board.innerHTML = '<p class="gm-howto">The songs could not be loaded. Please try again later.</p>'; };
      document.head.appendChild(s);
    }, round: function (n) { return round(n); }, open: function () { if (D && WANT.songq) pastFirst('songq', pickEl, TODAY, load); } };
  })();
  MODS.songq = SongQ;
  window.epochSongQ = SongQ;

  // ── Six Degrees (#six, Nov 2026): one puzzle a day, the same for everyone (UTC; #1 = 6 Nov 2026): go from one entry to
  // another by following the gold links in each entry's description. sixdeg-data.js (SIXD: the puzzles with a shortest
  // route, by scripts/tools/make-six-degrees.js) is loaded when the tab first opens; the links of each entry come from
  // data/sixdeg/<first character>.json, fetched as the player moves. epoch-games sixd-<number> {p: route so far, c:
  // clicks, done, gave}, sixd-streak {n, last, b}. Back undoes a step (the click still counts); Show a route ends the game.
  var SixD = (function () {
    var D = null, QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 10, 6) / 864e5), TODAY = Math.max(1, QDAY - DAY0 + 1);
    var K = { num: 0, pz: null, p: [], c: 0, done: false, gave: false, practice: false }, board = $('six-board'), files = {}, names = {}, busy = false;
    function file(s) {
      var ch = s.slice(0, 2);
      if (!files[ch]) files[ch] = fetch('/data/sixdeg/' + ch + '.json?v=' + D.v).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      return files[ch].then(function (j) { return j[s] || null; });
    }
    function pic(s, has, cls) {
      var u = encodeURIComponent(s);
      return has ? '<img class="' + cls + '" src="/images/encyclopedia/thumbs/' + u + '.jpg" alt="" loading="lazy" data-full="/images/encyclopedia/' + u + '.jpg">' : '<span class="' + cls + ' gm-six-mono" aria-hidden="true"></span>';
    }
    // a picture without a 112 px copy falls back to the full one
    board.addEventListener('error', function (e) { var im = e.target; if (im.tagName === 'IMG' && im.getAttribute('data-full') && im.src.indexOf('/thumbs/') > 0) im.src = im.getAttribute('data-full'); }, true);
    function name(s) { return (D.n[s] && D.n[s][0]) || names[s] || s.replace(/-/g, ' '); }
    function end(s) { var n = D.n[s]; return '<span class="gm-six-end">' + pic(s, n[2], 'gm-six-img') + '<span><b>' + escHtml(n[0]) + '</b>' + (n[1] ? '<i>' + escHtml(n[1]) + '</i>' : '') + '</span></span>'; }
    function goal() { return '<div class="gm-six-goal"><span class="gm-six-pair"><span class="gm-six-lbl">From</span>' + end(K.pz[0]) + '</span><span class="gm-six-pair"><span class="gm-six-lbl">to</span>' + end(K.pz[1]) + '</span></div>'; }
    function trail(route, links) { return '<ol class="gm-six-trail' + (links ? ' gm-six-best' : '') + '">' + route.map(function (s) { return '<li>' + (links ? '<a href="/encyclopedia/' + encodeURIComponent(s) + '">' + escHtml(name(s)) + '</a>' : escHtml(name(s))) + '</li>'; }).join('') + '</ol>'; }
    function save() { setBest('sixd-' + K.num, { p: K.p, c: K.c, done: K.done, gave: K.gave }); }
    function load(num, practice) {
      K.num = num; K.pz = D.p[(num - 1) % D.p.length]; K.practice = practice;
      var sv = best('sixd-' + num);
      K.p = sv && sv.p && sv.p.length ? sv.p.slice() : [K.pz[0]]; K.c = sv ? +sv.c || 0 : 0; K.done = !!(sv && sv.done); K.gave = !!(sv && sv.gave);
      $('six-num').innerHTML = (practice ? 'Earlier: ' : 'Today: ') + 'Six Degrees <b>#' + num + '</b>';
      var sk = best('sixd-streak'); $('six-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Played ' + sk.n + ' days in a row' : '';
      $('six-done').hidden = true; $('six-done').innerHTML = '';
      // the names of a saved route come back with its entries' files
      Promise.all(K.p.map(function (s) { return file(s).then(function (r) { if (r) names[s] = r[0]; }); })).catch(function () {}).then(function () { if (K.done) finish(true); else draw(); });
    }
    function draw() {
      var here = K.p[K.p.length - 1];
      board.innerHTML = goal() + '<p class="gm-six-count">Clicks: <b>' + K.c + '</b> &middot; the shortest route takes ' + K.pz[2] + '</p>' + trail(K.p) + '<div class="gm-six-here"><p class="gm-howto">Loading&hellip;</p></div>';
      file(here).then(function (r) {
        var box = board.querySelector('.gm-six-here');
        if (!r) { box.innerHTML = '<p class="gm-howto">This entry could not be found.</p>'; busy = false; return; }
        names[here] = r[0];
        var links = r[3].slice().sort(function (a, b) { return a[1].localeCompare(b[1]); });
        links.forEach(function (l) { names[l[0]] = l[1]; });
        box.innerHTML = '<div class="gm-six-card">' + pic(here, r[2], 'gm-six-big') + '<div><p class="gm-six-now">You are at <a href="/encyclopedia/' + encodeURIComponent(here) + '" target="_blank" rel="noopener">' + escHtml(r[0]) + '</a>' + (r[1] ? ' <i>' + escHtml(r[1]) + '</i>' : '') + '</p>' +
          '<p class="gm-six-hint">' + (links.length ? 'Its description links ' + links.length + (links.length === 1 ? ' entry' : ' entries') + '. Choose the next step:' : 'Its description links no other entry: go back a step.') + '</p></div></div>' +
          '<div class="gm-six-links" role="group" aria-label="Linked entries">' + links.map(function (l) { return '<button type="button" class="gm-six-l" data-s="' + escHtml(l[0]) + '">' + escHtml(l[1]) + '</button>'; }).join('') + '</div>' +
          '<p class="gm-six-acts">' + (K.p.length > 1 ? '<button type="button" class="gm-six-back">&larr; Back a step</button>' : '') + '<button type="button" class="gm-six-give">Show a route</button></p>';
        busy = false;
      }).catch(function () { board.querySelector('.gm-six-here').innerHTML = '<p class="gm-howto">The links could not be loaded. Please try again later.</p>'; busy = false; });
    }
    board.addEventListener('click', function (e) {
      if (K.done || busy) return;
      var b = e.target.closest('.gm-six-l');
      if (b) { busy = true; var s = b.getAttribute('data-s'); K.c++; K.p.push(s); if (s === K.pz[1]) K.done = true; save(); Sfx.play('good'); if (K.done) { busy = false; finish(); } else draw(); return; }
      if (e.target.closest('.gm-six-back')) { busy = true; K.p.pop(); save(); draw(); return; }
      if (e.target.closest('.gm-six-give')) { K.gave = true; K.done = true; save(); finish(); }
    });
    function finish(again) {
      var won = K.p[K.p.length - 1] === K.pz[1] && !K.gave, par = K.pz[2], s = !won ? 0 : K.c <= par ? 3 : K.c <= par + 2 ? 2 : 1;
      var sk = best('sixd-streak') || { n: 0, last: 0 };
      if (won && !K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('sixd-streak', sk); }
      var steps = K.p.length - 1;
      board.innerHTML = goal() + (won ? '<p class="gm-six-count">Your route, in ' + K.c + ' click' + (K.c === 1 ? '' : 's') + ':</p>' + trail(K.p, true)
        : steps ? '<p class="gm-six-count">How far you got, ' + steps + ' step' + (steps === 1 ? '' : 's') + ' from the start:</p>' + trail(K.p, true) : '') +
        '<p class="gm-six-count">' + (won ? 'A shortest route' : 'The shortest route') + ', in ' + par + ' clicks (each step is an entry named in the description of the one before it):</p>' + trail(K.pz[3], true);
      var dn = $('six-done');
      dn.innerHTML = '<div class="gm-done-card' + (won ? '' : ' gm-six-shown') + '">' + (won ? stars(s) : '') + '<p class="gm-done-t">' + (won ? (K.c <= par ? 'The shortest route!' : 'You got there in ' + K.c + ' clicks') : 'Here is the way through') + '</p>' +
        (won ? '' : '<p class="gm-done-s">You asked to see a route, so this puzzle is not scored. Follow the steps above to see how ' + escHtml(name(K.pz[0])) + ' leads to ' + escHtml(name(K.pz[1])) + '.</p>') +
        '<p class="gm-done-s">Six Degrees #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 && won ? ' · played ' + sk.n + ' days in a row' : '')) + ' · a new puzzle in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + (won ? shareBtn() : '<a class="gm-share gm-six-more" href="/past-games#six">Try an earlier puzzle</a>') + '</div>' + (K.practice ? '' : newsletterPrompt('six')) + '</div>';
      if (won) share(dn, 'Epoch Six Degrees #' + K.num + ': ' + (won ? name(K.pz[0]) + ' to ' + name(K.pz[1]) + ' in ' + K.c + ' clicks (shortest ' + par + ')' : 'not this time'), 'six',
        { title: 'Six Degrees #' + K.num, score: won ? String(K.c) : '-', unit: won ? (K.c === 1 ? 'click' : 'clicks') + ' (shortest ' + par + ')' : 'route shown', stars: s, cta: 'From one entry to another, a new pair every day', url: 'the-epoch-institute.org/games#six' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again && won) { confetti(dn); Sfx.play('win'); }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    var pickEl = $('six-pick');
    function options() {
      var h = '<option value="' + TODAY + '">Today&rsquo;s puzzle (#' + TODAY + ')</option>';
      for (var i = TODAY - 1; i >= Math.max(1, TODAY - 60); i--) h += '<option value="' + i + '">#' + i + (best('sixd-' + i) && best('sixd-' + i).done ? ' (played)' : '') + '</option>';
      pickEl.innerHTML = h; pickEl.parentNode.hidden = TODAY < 2;
    }
    pickEl.addEventListener('change', function () { WANT.six = +pickEl.value; pastFirst('six', pickEl, TODAY, load); });
    var started = false;
    return { show: function () {
      if (started) return; started = true;
      var s = document.createElement('script'); s.src = typeof SIXD_SRC !== 'undefined' ? SIXD_SRC : '/sixdeg-data.js';
      s.onload = function () { D = typeof SIXD !== 'undefined' ? SIXD : null; if (!D || !D.p.length) { board.innerHTML = '<p class="gm-howto">The puzzles are on their way.</p>'; return; } options(); pastFirst('six', pickEl, TODAY, load); };
      s.onerror = function () { board.innerHTML = '<p class="gm-howto">The puzzle could not be loaded. Please try again later.</p>'; };
      document.head.appendChild(s);
    }, state: function () { return K; }, open: function () { if (D && WANT.six) pastFirst('six', pickEl, TODAY, load); } };
  })();
  MODS.six = SixD;
  window.epochSixD = SixD;

  // ── Quote Cipher ─────────────────────────────────────────────────────────────
  // A quotation a day as a letter-substitution puzzle, the same for everyone (UTC; #1 is 14 November 2026), from
  // cipher-data.js (scripts/tools/make-cipher.js: the quotations of Who Said It?, imported from their sources). The key
  // is a shuffle of the alphabet seeded by the puzzle's number, in which no letter stands for itself. A square is a
  // button showing the reader's letter over the cipher's; a letter typed fills every square of that sign. Kept in
  // epoch-games: cipher-<number> {g: the 26 guesses by cipher letter ('.' none), v: the cipher letters revealed, h: hints,
  // c: checks, done, gave}, cipher-streak {n, last, b} for days solved without showing the answer. Kids mode starts with
  // the three commonest letters given.
  var Cipher = (function () {
    var D = null, A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', QDAY = Math.floor(Date.now() / 864e5), TODAY = 1;
    var K = { id: 0, num: 0, q: null, enc: {}, dec: {}, g: {}, v: {}, h: 0, c: 0, done: false, gave: false, sel: '', wrong: {} };
    var text = $('cp-text'), msg = $('cp-msg'), askGive = 0, touchKb = false;
    function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function makeKey(num) {   // plain letter -> cipher letter; never itself
      var r = rng(num * 7919 + 13), a = A.split(''), i, j, t, ok = false;
      while (!ok) { for (i = 25; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } ok = a.every(function (c, k) { return c !== A.charAt(k); }); }
      K.enc = {}; K.dec = {}; a.forEach(function (c, k) { K.enc[A.charAt(k)] = c; K.dec[c] = A.charAt(k); });
    }
    function signs() { var seen = {}, out = []; K.q[0].toUpperCase().replace(/[A-Z]/g, function (p) { var c = K.enc[p]; if (!seen[c]) { seen[c] = 1; out.push(c); } return p; }); return out; }   // the cipher letters, in reading order
    function save() { setBest('cipher-' + K.num, { g: A.split('').map(function (c) { return K.g[c] || '.'; }).join(''), v: Object.keys(K.v).join(''), h: K.h, c: K.c, done: K.done, gave: K.gave }); }
    function solved() { return signs().every(function (c) { return K.g[c] === K.dec[c]; }); }
    function render() {
      var used = {}; Object.keys(K.g).forEach(function (c) { if (K.g[c]) used[K.g[c]] = (used[K.g[c]] || 0) + 1; });
      text.innerHTML = K.q[0].split(/(\s+)/).map(function (w) {
        if (!w.trim()) return ' ';
        return '<span class="gm-cp-w">' + w.split('').map(function (ch) {
          var up = ch.toUpperCase(); if (up < 'A' || up > 'Z' || up.length !== 1) return '<span class="gm-cp-p">' + escHtml(ch) + '</span>';
          var c = K.enc[up], g = K.g[c] || '';
          return '<button type="button" class="gm-cp-c' + (c === K.sel ? ' is-sel' : '') + (K.v[c] ? ' is-given' : '') + (K.wrong[c] ? ' is-wrong' : '') + (g && used[g] > 1 ? ' is-twice' : '') + '" data-c="' + c + '"' + (K.done ? ' disabled' : '') +
            ' aria-label="Sign ' + c + (g ? ', your letter ' + g : ', empty') + '"><b>' + (g || '&nbsp;') + '</b><i>' + c + '</i></button>';
        }).join('') + '</span>';
      }).join('');
      Array.prototype.forEach.call($('cp-kb').querySelectorAll('button[data-k]'), function (b) { b.classList.toggle('is-used', !!used[b.getAttribute('data-k')]); });
      ['cp-hint', 'cp-check', 'cp-clear', 'cp-give'].forEach(function (id) { $(id).disabled = K.done; });
      $('cp-kb').hidden = K.done || !touchKb;   // the letters on screen leave with the last square
    }
    function select(c, focus) { K.sel = c; render(); if (focus) { var b = text.querySelector('.gm-cp-c[data-c="' + c + '"]'); if (b) b.focus({ preventScroll: true }); } }
    function next(dir) {   // the next sign in reading order, an empty one first
      var s = signs(), i = s.indexOf(K.sel), n = s.length, k, c;
      for (k = 1; k <= n; k++) { c = s[((i + dir * k) % n + n) % n]; if (!K.g[c]) return c; }
      return s[((i + dir) % n + n) % n];
    }
    function type(L) {
      if (K.done || !K.sel || K.v[K.sel]) { if (K.sel && K.v[K.sel]) select(next(1), true); return; }
      K.g[K.sel] = L; delete K.wrong[K.sel]; askGive = 0; Sfx.play('flip');
      var s = signs(), full = s.every(function (c) { return K.g[c]; });
      if (full && solved()) { finish(false); return; }
      msg.textContent = full ? 'Every square is filled, but it does not read right yet. Look for a word that is not a word.' : '';
      save(); select(full ? K.sel : next(1), true);
    }
    function erase() { if (K.done || !K.sel || K.v[K.sel]) return; delete K.g[K.sel]; delete K.wrong[K.sel]; msg.textContent = ''; save(); select(K.sel, true); }
    function hint() {
      if (K.done) return; var c = K.sel && K.g[K.sel] !== K.dec[K.sel] ? K.sel : signs().filter(function (x) { return K.g[x] !== K.dec[x]; })[0]; if (!c) return;
      K.g[c] = K.dec[c]; K.v[c] = 1; delete K.wrong[c]; K.h++; askGive = 0;
      if (solved()) { finish(false); return; }
      msg.textContent = 'The sign ' + c + ' is the letter ' + K.dec[c] + '.'; save(); K.sel = c; select(next(1), true);
    }
    function check() {
      if (K.done) return; var bad = signs().filter(function (c) { return K.g[c] && K.g[c] !== K.dec[c]; });
      K.c++; K.wrong = {}; bad.forEach(function (c) { K.wrong[c] = 1; });
      msg.textContent = bad.length ? bad.length + (bad.length === 1 ? ' letter is' : ' letters are') + ' not right (marked).' : 'Every letter you have placed is right.';
      save(); render();
    }
    function clear() { if (K.done) return; signs().forEach(function (c) { if (!K.v[c]) delete K.g[c]; }); K.wrong = {}; msg.textContent = ''; save(); select(next(1), true); }
    function give() {
      if (K.done) return;
      if (!askGive) { askGive = 1; msg.textContent = 'Show the whole answer? Press “Show the answer” once more to end today’s cipher.'; return; }
      K.gave = true; signs().forEach(function (c) { K.g[c] = K.dec[c]; }); finish(false);
    }
    function load(num) {
      K.id++; K.num = num; K.q = D.q[(num - 1) % D.q.length]; makeKey(num); K.g = {}; K.v = {}; K.wrong = {}; K.h = 0; K.c = 0; K.done = false; K.gave = false; askGive = 0; msg.textContent = '';
      var sv = best('cipher-' + num);
      if (sv && sv.g) { String(sv.g).split('').forEach(function (L, i) { if (L !== '.') K.g[A.charAt(i)] = L; }); String(sv.v || '').split('').forEach(function (c) { if (c) K.v[c] = 1; }); K.h = sv.h || 0; K.c = sv.c || 0; K.done = !!sv.done; K.gave = !!sv.gave; }
      else if (kids()) {   // Kids mode: the three commonest letters are given
        var n = {}; K.q[0].toUpperCase().replace(/[A-Z]/g, function (p) { n[p] = (n[p] || 0) + 1; return p; });
        Object.keys(n).sort(function (a, b) { return n[b] - n[a] || (a < b ? -1 : 1); }).slice(0, 3).forEach(function (p) { var c = K.enc[p]; K.g[c] = p; K.v[c] = 1; });
      }
      $('cp-num').innerHTML = (num === TODAY ? 'Today: ' : 'Earlier: ') + 'Quote Cipher <b>#' + num + '</b>';
      var sk = best('cipher-streak'); $('cp-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Solved ' + sk.n + ' days in a row' : '';
      $('cp-done').hidden = true; $('cp-done').innerHTML = '';
      if (K.done) finish(true); else { K.sel = ''; K.sel = next(1); render(); }
    }
    function finish(again) {
      K.done = true; K.sel = ''; K.wrong = {}; save(); render(); msg.textContent = '';
      var q = K.q, s = K.gave ? 0 : !K.h && !K.c ? 3 : K.h <= 2 ? 2 : 1, sk = best('cipher-streak') || { n: 0, last: 0 };
      if (!K.gave && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('cipher-streak', sk); }
      var help = K.gave ? 'answer shown' : !K.h && !K.c ? 'no help' : (K.h ? K.h + (K.h === 1 ? ' letter' : ' letters') + ' revealed' : '') + (K.h && K.c ? ', ' : '') + (K.c ? K.c + (K.c === 1 ? ' check' : ' checks') : '');
      var dn = $('cp-done');
      dn.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + (K.gave ? 'Here is the answer' : 'Solved!') + '</p>' +
        '<blockquote class="gm-cp-q">&ldquo;' + escHtml(q[0]) + '&rdquo;</blockquote>' +
        '<p class="gm-said-who"><a href="/encyclopedia/' + encodeURIComponent(q[2]) + '">' + escHtml(q[1]) + '</a></p>' +
        '<p class="gm-said-src">' + escHtml(q[3]) + (q[4] && q[4] !== 'original' ? ', ' + escHtml(q[4]) : '') + (q[7] ? '; ' + escHtml(q[7]) : '') + '. <a href="' + escHtml(q[5]) + '" target="_blank" rel="noopener">' + escHtml(q[6]) + '</a>' + (q[8] ? ' &middot; ' + escHtml(q[8]) : '') + '</p>' +
        '<p class="gm-done-s">Quote Cipher #' + K.num + ' · ' + help + (sk.n > 1 && !K.gave ? ' · solved ' + sk.n + ' days in a row' : '') + ' · a new cipher in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '</div>' + newsletterPrompt('cipher') + '</div>';
      share(dn, 'Epoch Quote Cipher #' + K.num + ': ' + (K.gave ? 'answer shown' : 'solved, ' + help), 'cipher', { title: 'Quote Cipher #' + K.num, score: K.gave ? '–' : 'Solved', unit: help, stars: s,
        note: sk.n > 1 && !K.gave ? 'Solved ' + sk.n + ' days in a row' : '', cta: 'A quotation in cipher every day', url: 'the-epoch-institute.org/games#cipher' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again && !K.gave) { confetti(dn); Sfx.play('win'); }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    text.addEventListener('click', function (e) { var b = e.target.closest('.gm-cp-c'); if (b && !K.done) select(b.getAttribute('data-c'), true); });
    text.addEventListener('keydown', function (e) {
      if (K.done || e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) { e.preventDefault(); type(e.key.toUpperCase()); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); erase(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var s = signs(), i = s.indexOf(K.sel), d = e.key === 'ArrowRight' ? 1 : -1; select(s[((i + d) % s.length + s.length) % s.length], true); }
    });
    $('cp-kb').innerHTML = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map(function (row, i) {
      return '<div>' + row.split('').map(function (c) { return '<button type="button" data-k="' + c + '">' + c + '</button>'; }).join('') + (i === 2 ? '<button type="button" class="gm-cw-del" data-k="del" aria-label="Delete">&#9003;</button>' : '') + '</div>';
    }).join('');
    $('cp-kb').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var k = b.getAttribute('data-k'); if (k === 'del') erase(); else type(k); });
    $('cp-hint').addEventListener('click', hint); $('cp-check').addEventListener('click', check); $('cp-clear').addEventListener('click', clear); $('cp-give').addEventListener('click', give);
    var started = false;
    return { show: function () {
      if (started) return; started = true;
      touchKb = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); $('cp-kb').hidden = !touchKb;
      var s = document.createElement('script'); s.src = typeof CIPHER_SRC !== 'undefined' ? CIPHER_SRC : '/cipher-data.js';
      s.onload = function () { D = typeof CIPHER !== 'undefined' ? CIPHER : null; if (!D || !D.q.length) { text.innerHTML = '<p class="gm-howto">The cipher is on its way.</p>'; return; } TODAY = Math.max(1, QDAY - D.d0 + 1); pastFirst('cipher', null, TODAY, load); };
      s.onerror = function () { text.innerHTML = '<p class="gm-howto">The cipher could not be loaded. Please try again later.</p>'; };
      document.head.appendChild(s);
    }, state: function () { return K; }, type: type, select: select, open: function () { if (D && WANT.cipher) pastFirst('cipher', null, TODAY, load); } };
  })();
  MODS.cipher = Cipher;
  window.epochCipher = Cipher;

  // ── Finish the Line (#line, Nov 2026): five songs a day, the same for everyone (UTC; #1 = 15 Nov 2026), from
  // line-data.js (LINEQ, by scripts/tools/make-finish-line.js: songs whose printed words suit every reader, in English
  // or with an English translation line for line). Up to three lines of a stanza are shown and four lines of the same
  // song offered: which comes next? epoch-games line-<number> {m: '10110', done}, line-streak {n, last, b}.
  var Line = (function () {
    var D = null, N = 5, QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 10, 15) / 864e5), TODAY = Math.max(1, QDAY - DAY0 + 1);
    var K = { num: 0, qs: [], i: 0, m: '', done: false, practice: false, answered: false }, board = $('line-board');
    function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function round(num) { var out = []; for (var k = 0; k < N; k++) out.push(D.p[((num - 1) * N + k) % D.p.length]); return out; }
    function key(num) { return 'line-' + num; }
    function save() { setBest(key(K.num), { m: K.m, done: K.done }); }
    function load(num, practice) {
      K.num = num; K.practice = practice; K.qs = round(num);
      var sv = best(key(num));
      K.m = sv && sv.m ? String(sv.m) : ''; K.done = !!(sv && sv.done); K.i = K.m.length; K.answered = false;
      $('line-num').innerHTML = (practice ? 'Earlier: ' : 'Today: ') + 'Finish the Line <b>#' + num + '</b>';
      var sk = best('line-streak'); $('line-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Played ' + sk.n + ' days in a row' : '';
      $('line-done').hidden = true; $('line-done').innerHTML = '';
      if (K.done || K.i >= N) finish(true); else ask();
    }
    function dots() { return '<ol class="gm-said-dots" aria-hidden="true">' + K.qs.map(function (q, k) { return '<li class="' + (k < K.m.length ? (K.m.charAt(k) === '1' ? 'ok' : 'no') : k === K.i && !K.done ? 'now' : '') + '"></li>'; }).join('') + '</ol>'; }
    function options(q, k) {   // the line and the three wrong ones, in the same order for everyone
      var r = rng(K.num * 131 + k * 17 + 5), a = [q[1], q[3], q[4], q[5]];
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    // a line in its own words, its English under it where the song is not in English
    function line(s, i) { return '<span class="gm-line-l"><span' + (s[6] && s[7] ? ' lang="' + escHtml(s[7]) + '"' : '') + '>' + escHtml(s[5][i]) + '</span>' + (s[6] ? '<i>' + escHtml(s[6][i]) + '</i>' : '') + '</span>'; }
    function shown(q) { var s = D.s[q[0]], h = ''; for (var k = q[2]; k > 0; k--) h += line(s, q[1] - k); return h; }
    function ask() {
      var q = K.qs[K.i], s = D.s[q[0]]; K.answered = false;
      board.innerHTML = dots() + '<figure class="gm-said-q gm-line-q"><blockquote><p class="gm-line-ls">' + shown(q) + '<span class="gm-line-l gm-line-gap" aria-hidden="true">&hellip;</span></p></blockquote>' +
        '<figcaption>Song ' + (K.i + 1) + ' of ' + N + ' &middot; ' + (s[6] ? 'sung in ' + escHtml(s[4]) : 'a song in English') + ': which line comes next?</figcaption></figure>' +
        '<div class="gm-said-opts gm-line-opts" role="group" aria-label="Which line comes next?">' + options(q, K.i).map(function (i) { return '<button type="button" class="gm-said-o gm-line-o" data-i="' + i + '">' + line(s, i) + '</button>'; }).join('') + '</div>' +
        '<div class="gm-said-res" aria-live="polite"></div>';
    }
    function pick(i) {
      if (K.answered || K.done) return; K.answered = true;
      var q = K.qs[K.i], s = D.s[q[0]], ok = i === q[1];
      K.m += ok ? '1' : '0'; save(); Sfx.play(ok ? 'good' : 'bad');
      [].forEach.call(board.querySelectorAll('.gm-line-o'), function (b) { var v = +b.getAttribute('data-i'); b.disabled = true; if (v === q[1]) b.classList.add('is-right'); else if (v === i) b.classList.add('is-wrong'); });
      board.querySelector('.gm-said-dots').outerHTML = dots();
      var gap = board.querySelector('.gm-line-gap'); if (gap) gap.outerHTML = line(s, q[1]).replace('gm-line-l', 'gm-line-l gm-line-ans');
      board.querySelector('.gm-said-res').innerHTML = '<p class="gm-said-who"><b>' + (ok ? 'Right!' : 'Not this time.') + '</b> ' + escHtml(s[1]) + ' <span>(' + escHtml(s[2]) + ')</span></p>' +
        '<p class="gm-said-src">' + escHtml(s[3]) + ' &middot; ' + escHtml(s[4]) + '</p>' +
        '<p class="gm-said-acts"><a href="/songs/' + encodeURIComponent(s[0]) + '">Its story and all its words &rarr;</a><button type="button" class="hero-cta" data-next>' + (K.i + 1 < N ? 'Next song &rarr;' : 'See your score') + '</button></p>';
      var nb = board.querySelector('[data-next]'); if (nb) nb.focus({ preventScroll: true });
    }
    board.addEventListener('click', function (e) {
      var b = e.target.closest('.gm-line-o'); if (b) { pick(+b.getAttribute('data-i')); return; }
      if (e.target.closest('[data-next]')) { K.i++; if (K.i < N) { ask(); var f = board.querySelector('.gm-line-o'); if (f) f.focus({ preventScroll: true }); } else finish(); }
    });
    function finish(again) {
      K.done = true; save();
      var n = K.m.split('').filter(function (x) { return x === '1'; }).length, st = n === N ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0;
      var squares = K.m.split('').map(function (x) { return x === '1' ? '🟩' : '🟥'; }).join(''), sk = best('line-streak') || { n: 0, last: 0 };
      if (!K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('line-streak', sk); }
      board.innerHTML = dots() + '<ol class="gm-said-rev gm-songq-rev">' + K.qs.map(function (q, k) { var s = D.s[q[0]]; return '<li class="' + (K.m.charAt(k) === '1' ? 'ok' : 'no') + '"><span class="gm-said-img gm-said-mono" aria-hidden="true">&#9834;</span><div><p class="gm-said-rq gm-line-ls">' + line(s, q[1] - 1) + line(s, q[1]) + '</p><p class="gm-said-who"><a href="/songs/' + encodeURIComponent(s[0]) + '">' + escHtml(s[1]) + '</a> <span>(' + escHtml(s[2]) + ')</span></p><p class="gm-said-src">' + escHtml(s[3]) + ' &middot; ' + escHtml(s[4]) + '</p></div></li>'; }).join('') + '</ol>';
      var dn = $('line-done');
      dn.innerHTML = '<div class="gm-done-card">' + stars(st) + '<p class="gm-done-t">' + (n === N ? 'All five lines!' : n + ' of ' + N + ' right') + '</p>' +
        '<p class="gm-daily-sq" aria-label="Your answers: ' + n + ' right">' + squares + '</p>' +
        '<p class="gm-done-s">Finish the Line #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 ? ' · played ' + sk.n + ' days in a row' : '')) + ' · five new songs in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '</div>' + (K.practice ? '' : newsletterPrompt('line')) + '</div>';
      share(dn, 'Epoch Finish the Line #' + K.num + ': ' + n + '/' + N + '\n' + squares, 'line', { title: 'Finish the Line #' + K.num, score: n + '/' + N, unit: 'lines today', stars: st, squares: K.m,
        note: sk.n > 1 && !K.practice ? 'Played ' + sk.n + ' days in a row' : '', cta: 'Five songs every day', url: 'the-epoch-institute.org/games#line' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again && n >= 4) { confetti(dn); Sfx.play('win'); }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    var pickEl = $('line-pick');
    function opts() {
      var n = Math.min(TODAY - 1, 60), h = '<option value="' + TODAY + '">Today&rsquo;s songs (#' + TODAY + ')</option>';
      for (var i = TODAY - 1; i >= Math.max(1, TODAY - n); i--) h += '<option value="' + i + '">#' + i + (best(key(i)) && best(key(i)).done ? ' (played)' : '') + '</option>';
      pickEl.innerHTML = h; pickEl.parentNode.hidden = TODAY < 2;
    }
    pickEl.addEventListener('change', function () { WANT.line = +pickEl.value; pastFirst('line', pickEl, TODAY, load); });
    var started = false;
    return { show: function () {
      if (started) return; started = true;
      var s = document.createElement('script'); s.src = typeof LINE_SRC !== 'undefined' ? LINE_SRC : '/line-data.js';
      s.onload = function () { D = typeof LINEQ !== 'undefined' ? LINEQ : null; if (!D || !D.p || !D.p.length) { board.innerHTML = '<p class="gm-howto">The songs are on their way.</p>'; return; } opts(); pastFirst('line', pickEl, TODAY, load); };
      s.onerror = function () { board.innerHTML = '<p class="gm-howto">The songs could not be loaded. Please try again later.</p>'; };
      document.head.appendChild(s);
    }, open: function () { if (D && WANT.line) pastFirst('line', pickEl, TODAY, load); }, state: function () { return { num: K.num, i: K.i, m: K.m, done: K.done, answer: K.qs[K.i] ? K.qs[K.i][1] : null }; } };
  })();
  MODS.line = Line;
  window.epochLine = Line;

  // ── Whose Life? (#whose, Nov 2026): one Great Life a day, the same for everyone (UTC; #1 = 24 Nov 2026), from
  // whose-data.js (WHOSE, by scripts/tools/make-whose-life.js: each life's own "Did you know?", a key event, a takeaway,
  // what it is known for and who the person was, the name masked). Five clues, the hardest first; ten lives to choose
  // among; a wrong answer brings the next clue. epoch-games whose-<number> {g: the lives chosen, in order, done, w},
  // whose-streak {n, last, b}.
  var Whose = (function () {
    var D = null, N = 5, QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 10, 24) / 864e5), TODAY = Math.max(1, QDAY - DAY0 + 1);
    var K = { num: 0, p: null, g: [], done: false, won: false, practice: false }, board = $('whose-board');
    function key(num) { return 'whose-' + num; }
    function save() { setBest(key(K.num), { g: K.g, done: K.done, w: K.won ? 1 : 0 }); }
    function clues(p) { var l = D.l[p[0]]; return [l[4], l[5][p[1] % l[5].length], l[6][p[1] % l[6].length], l[7], l[8]]; }
    function choices(p) { return [p[0]].concat(p[2]).sort(function (a, b) { return D.l[a][0] < D.l[b][0] ? -1 : 1; }); }   // by name: the same order for everyone
    function emblem(i) { return '/logos/thumbs/' + encodeURIComponent(D.l[i][0]).replace(/'/g, '%27') + '.png'; }
    function load(num, practice) {
      K.num = num; K.practice = practice; K.p = D.p[(num - 1) % D.p.length];
      var sv = best(key(num)), ok = function (i) { return i === K.p[0] || K.p[2].indexOf(i) >= 0; };
      K.g = sv && sv.g ? sv.g.filter(ok).slice(0, N) : []; K.won = K.g.indexOf(K.p[0]) >= 0; K.done = K.won || K.g.length >= N || !!(sv && sv.done);
      $('whose-num').innerHTML = (practice ? 'Earlier: ' : 'Today: ') + 'Whose Life? <b>#' + num + '</b>';
      var sk = best('whose-streak'); $('whose-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Played ' + sk.n + ' days in a row' : '';
      $('whose-done').hidden = true; $('whose-done').innerHTML = '';
      draw(); if (K.done) finish(true);
    }
    // a name the data hides inside another name ("great-grandson of ▢▢▢ I") is drawn as a plain label, not as three
    // box signs, which read as letters the font lacks
    function hid(s) { return s.replace(/▢{3}/g, '<span class="gm-whose-hid">name hidden</span>'); }
    function dots() { var h = '<ol class="gm-said-dots" aria-hidden="true">'; for (var k = 0; k < N; k++) h += '<li class="' + (k < K.g.length ? (K.g[k] === K.p[0] ? 'ok' : 'no') : k === K.g.length && !K.done ? 'now' : '') + '"></li>'; return h + '</ol>'; }
    function draw() {
      var c = clues(K.p), shown = K.done ? N : Math.min(N, K.g.length + 1), h = dots() + '<ol class="gm-whose-clues">';
      for (var k = 0; k < shown; k++) h += '<li' + (k === shown - 1 && !K.done ? ' class="is-new"' : '') + '><b>Clue ' + (k + 1) + '</b>' + hid(escHtml(c[k])) + '</li>';
      h += '</ol>';
      if (!K.done) h += '<p class="gm-whose-ask" aria-live="polite">' + (K.g.length ? 'Not ' + escHtml(D.l[K.g[K.g.length - 1]][0]) + '. ' : '') + 'Whose life is it? ' + (shown < N ? 'A wrong answer brings the next clue.' : 'This is the last clue.') + '</p>';
      h += '<div class="gm-whose-opts" role="group" aria-label="Whose life is it?">' + choices(K.p).map(function (i) {
        var was = K.g.indexOf(i) >= 0, right = i === K.p[0];
        return '<button type="button" class="gm-whose-o' + (was && !right ? ' is-wrong' : '') + (K.done && right ? ' is-right' : '') + '" data-i="' + i + '"' + (was || K.done ? ' disabled' : '') + '><img src="' + emblem(i) + '" alt="" width="56" height="56" loading="lazy"><span>' + escHtml(D.l[i][0]) + '</span></button>';
      }).join('') + '</div>';
      board.innerHTML = h;
    }
    function pick(i) {
      if (K.done || K.g.indexOf(i) >= 0) return; K.g.push(i); var ok = i === K.p[0]; Sfx.play(ok ? 'good' : 'bad');
      if (ok || K.g.length >= N) { K.done = true; K.won = ok; save(); draw(); finish(); return; }
      save(); draw(); var nw = board.querySelector('.gm-whose-clues .is-new'); if (nw && nw.scrollIntoView) nw.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
    board.addEventListener('click', function (e) { var b = e.target.closest('.gm-whose-o'); if (b && !b.disabled) pick(+b.getAttribute('data-i')); });
    function finish(again) {
      var l = D.l[K.p[0]], n = K.g.length, st = !K.won ? 0 : n <= 2 ? 3 : n === 3 ? 2 : 1, m = K.g.map(function (i) { return i === K.p[0] ? '1' : '0'; }).join('');
      var squares = m.split('').map(function (x) { return x === '1' ? '🟩' : '🟥'; }).join(''), sk = best('whose-streak') || { n: 0, last: 0 };
      if (!K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('whose-streak', sk); }
      var dn = $('whose-done'), score = K.won ? n + '/' + N : 'X/' + N;
      dn.innerHTML = '<div class="gm-done-card">' + stars(st) + '<p class="gm-done-t">' + (K.won ? (n === 1 ? 'On the first clue!' : 'Found on clue ' + n + ' of ' + N) : 'Not this time') + '</p>' +
        '<p class="gm-whose-ans"><img src="' + emblem(K.p[0]) + '" alt="" width="72" height="72"><span><b>' + escHtml(l[0]) + '</b><i>' + escHtml(l[2]) + '</i><a href="/life/' + encodeURIComponent(l[1]) + '">Read the whole life &rarr;</a></span></p>' +
        '<p class="gm-daily-sq" aria-label="Your answers">' + squares + '</p>' +
        '<p class="gm-done-s">Whose Life? #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 ? ' · played ' + sk.n + ' days in a row' : '')) + ' · a new life in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '</div>' + (K.practice ? '' : newsletterPrompt('whose')) + '</div>';
      share(dn, 'Epoch Whose Life? #' + K.num + ': ' + score + '\n' + squares, 'whose', { title: 'Whose Life? #' + K.num, score: score, unit: K.won ? (n === 1 ? 'clue needed' : 'clues needed') : 'not found today', stars: st, squares: m,
        note: sk.n > 1 && !K.practice ? 'Played ' + sk.n + ' days in a row' : '', cta: 'A great life every day', url: 'the-epoch-institute.org/games#whose' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again && K.won && n <= 3) { confetti(dn); Sfx.play('win'); }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    var pickEl = $('whose-pick');
    function opts() {
      var n = Math.min(TODAY - 1, 60), h = '<option value="' + TODAY + '">Today&rsquo;s life (#' + TODAY + ')</option>';
      for (var i = TODAY - 1; i >= Math.max(1, TODAY - n); i--) h += '<option value="' + i + '">#' + i + (best(key(i)) && best(key(i)).done ? ' (played)' : '') + '</option>';
      pickEl.innerHTML = h; pickEl.parentNode.hidden = TODAY < 2;
    }
    pickEl.addEventListener('change', function () { WANT.whose = +pickEl.value; pastFirst('whose', pickEl, TODAY, load); });
    var started = false;
    return { show: function () {
      if (started) return; started = true;
      var s = document.createElement('script'); s.src = typeof WHOSE_SRC !== 'undefined' ? WHOSE_SRC : '/whose-data.js';
      s.onload = function () { D = typeof WHOSE !== 'undefined' ? WHOSE : null; if (!D || !D.p || !D.p.length) { board.innerHTML = '<p class="gm-howto">The lives are on their way.</p>'; return; } opts(); pastFirst('whose', pickEl, TODAY, load); };
      s.onerror = function () { board.innerHTML = '<p class="gm-howto">The lives could not be loaded. Please try again later.</p>'; };
      document.head.appendChild(s);
    }, open: function () { if (D && WANT.whose) pastFirst('whose', pickEl, TODAY, load); },
      state: function () { return { num: K.num, guesses: K.g.slice(), done: K.done, won: K.won, answer: K.p ? K.p[0] : null, choices: K.p ? choices(K.p) : [], name: K.p && D ? D.l[K.p[0]][0] : '' }; } };
  })();
  MODS.whose = Whose;
  window.epochWhose = Whose;

  // ── Which Battle Is This? (#battle, Nov 2026): one battle a day, the same for everyone (UTC; #1 = 27 Nov 2026), from
  // battleq-data.js (BATTLEQ, by scripts/tools/make-battle-game.js: the day's battle and seven others) and the battle's
  // own field (data/battles/<slug>.json, drawn by battle-map.js as on its profile). The field is shown with its names
  // taken off (masked); each wrong answer puts a kind of name back: the ground, the century and region, the two sides
  // and their formations, the commanders. Five answers at most. epoch-games battleq-<number> {g: the battles chosen, in
  // order, done, w}, battleq-streak {n, last, b}.
  var BattleQ = (function () {
    var D = null, N = 5, QDAY = Math.floor(Date.now() / 864e5), DAY0 = Math.floor(Date.UTC(2026, 10, 27) / 864e5), TODAY = Math.max(1, QDAY - DAY0 + 1);
    var K = { num: 0, p: null, g: [], done: false, won: false, practice: false, F: null, bf: null, lv: -1 }, board = $('battle-board'), stage = $('battle-field'), V = '';
    function key(num) { return 'battleq-' + num; }
    function save() { setBest(key(K.num), { g: K.g, done: K.done, w: K.won ? 1 : 0 }); }
    function choices(p) { return [p[0]].concat(p[1]).sort(function (a, b) { return D.b[a][0] < D.b[b][0] ? -1 : 1; }); }   // by name: the same order for everyone
    function emblem(i) { return '/logos/thumbs/' + encodeURIComponent(D.b[i][0]).replace(/'/g, '%27') + '.png'; }
    function level() { return K.done ? N : Math.min(N - 1, K.g.length); }
    function masked(F, lv) {   // a copy of the field with the names of the levels not yet reached taken off
      var d = JSON.parse(JSON.stringify(F)); if (lv >= N) return d;
      d.name = 'battle of the day'; d.note = '';
      d.phases.forEach(function (p) { p.title = ''; p.text = ''; delete p.when; });
      if (lv < 1) { (d.terrain || []).forEach(function (t) { delete t.name; }); if (d.field) d.field.edges = []; }
      if (lv < 3) { d.sides.forEach(function (s, i) { s.name = i ? 'The other side' : 'One side'; }); d.units.forEach(function (u) { u.name = ''; u.short = ''; }); }
      if (lv < 4) d.units.forEach(function (u) { delete u.leader; delete u.pic; });
      return d;
    }
    function field() {
      var lv = level(); if (!K.F || typeof BattleMap === 'undefined' || lv === K.lv) return;
      var at = K.bf && lv < N ? K.bf.phase() : 0; if (K.bf) K.bf.stop(); K.lv = lv;
      stage.innerHTML = ''; var d = document.createElement('div'); d.className = 'battle-field' + (lv < N ? ' is-masked' : ''); stage.appendChild(d);
      K.bf = BattleMap.mount(d, masked(K.F, lv)); if (at) K.bf.go(at);
    }
    function need(cb) {
      if (typeof BattleMap !== 'undefined') return cb();
      var s = document.createElement('script'); s.src = '/battle-map.js'; s.onload = cb;
      s.onerror = function () { stage.innerHTML = '<p class="gm-howto">The field could not be loaded. Please try again later.</p>'; }; document.head.appendChild(s);
    }
    function load(num, practice) {
      K.num = num; K.practice = practice; K.p = D.p[(num - 1) % D.p.length]; K.F = null; K.lv = -1; if (K.bf) { K.bf.stop(); K.bf = null; }
      var sv = best(key(num)), ok = function (i) { return i === K.p[0] || K.p[1].indexOf(i) >= 0; };
      K.g = sv && sv.g ? sv.g.filter(ok).slice(0, N) : []; K.won = K.g.indexOf(K.p[0]) >= 0; K.done = K.won || K.g.length >= N || !!(sv && sv.done);
      $('battle-num').innerHTML = (practice ? 'Earlier: ' : 'Today: ') + 'Which Battle Is This? <b>#' + num + '</b>';
      var sk = best('battleq-streak'); $('battle-best').textContent = sk && sk.n > 1 && sk.last >= QDAY - 1 ? 'Played ' + sk.n + ' days in a row' : '';
      $('battle-done').hidden = true; $('battle-done').innerHTML = '';
      stage.innerHTML = '<p class="gm-howto">The field is loading&hellip;</p>';
      draw(); if (K.done) finish(true);
      var p = K.p, slug = D.b[p[0]][1];
      need(function () {
        fetch('/data/battles/' + slug + '.json' + V).then(function (r) { return r.json(); }).then(function (F) { if (K.p !== p) return; K.F = F; field(); })
          .catch(function () { if (K.p === p) stage.innerHTML = '<p class="gm-howto">The field could not be loaded. Please try again later.</p>'; });
      });
    }
    function clues() {
      var b = D.b[K.p[0]];
      return ['The field as it was fought, with every name taken off. Press Play to watch it.', 'The names of the ground are back on the plan.',
        'It was fought in the ' + b[4] + ', in this part of the world: ' + b[3] + '.', 'The two sides and their formations are named on the plan.', 'The commanders are named, where the plan names them.'];
    }
    function dots() { var h = '<ol class="gm-said-dots" aria-hidden="true">'; for (var k = 0; k < N; k++) h += '<li class="' + (k < K.g.length ? (K.g[k] === K.p[0] ? 'ok' : 'no') : k === K.g.length && !K.done ? 'now' : '') + '"></li>'; return h + '</ol>'; }
    function draw() {
      var c = clues(), shown = K.done ? N : Math.min(N, K.g.length + 1), h = dots() + '<ol class="gm-whose-clues">';
      for (var k = 0; k < shown; k++) h += '<li' + (k === shown - 1 && !K.done ? ' class="is-new"' : '') + '><b>Clue ' + (k + 1) + '</b>' + escHtml(c[k]) + '</li>';
      h += '</ol>';
      if (!K.done) h += '<p class="gm-whose-ask" aria-live="polite">' + (K.g.length ? 'Not the ' + escHtml(D.b[K.g[K.g.length - 1]][0]) + '. ' : '') + 'Which battle is it? ' + (shown < N ? 'A wrong answer puts more names on the plan.' : 'This is the last clue.') + '</p>';
      h += '<div class="gm-whose-opts gm-bq-opts" role="group" aria-label="Which battle is it?">' + choices(K.p).map(function (i) {
        var was = K.g.indexOf(i) >= 0, right = i === K.p[0];
        return '<button type="button" class="gm-whose-o' + (was && !right ? ' is-wrong' : '') + (K.done && right ? ' is-right' : '') + '" data-i="' + i + '"' + (was || K.done ? ' disabled' : '') + '><img src="' + emblem(i) + '" alt="" width="56" height="56" loading="lazy"><span>' + escHtml(D.b[i][0]) + '</span></button>';
      }).join('') + '</div>';
      board.innerHTML = h;
    }
    function pick(i) {
      if (K.done || K.g.indexOf(i) >= 0) return; K.g.push(i); var ok = i === K.p[0]; Sfx.play(ok ? 'good' : 'bad');
      if (ok || K.g.length >= N) { K.done = true; K.won = ok; save(); draw(); field(); finish(); return; }
      save(); draw(); field();
    }
    board.addEventListener('click', function (e) { var b = e.target.closest('.gm-whose-o'); if (b && !b.disabled) pick(+b.getAttribute('data-i')); });
    function finish(again) {
      var l = D.b[K.p[0]], n = K.g.length, st = !K.won ? 0 : n <= 2 ? 3 : n === 3 ? 2 : 1, m = K.g.map(function (i) { return i === K.p[0] ? '1' : '0'; }).join('');
      var squares = m.split('').map(function (x) { return x === '1' ? '🟩' : '🟥'; }).join(''), sk = best('battleq-streak') || { n: 0, last: 0 };
      if (!K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('battleq-streak', sk); }
      var dn = $('battle-done'), score = K.won ? n + '/' + N : 'X/' + N;
      dn.innerHTML = '<div class="gm-done-card">' + stars(st) + '<p class="gm-done-t">' + (K.won ? (n === 1 ? 'From the bare field!' : 'Found on clue ' + n + ' of ' + N) : 'Not this time') + '</p>' +
        '<p class="gm-whose-ans"><img src="' + emblem(K.p[0]) + '" alt="" width="72" height="72"><span><b>' + escHtml(l[0]) + '</b><i>' + escHtml(l[2]) + '</i><a href="/battle/' + encodeURIComponent(l[1]) + '">Read how it was fought &rarr;</a></span></p>' +
        '<p class="gm-daily-sq" aria-label="Your answers">' + squares + '</p>' +
        '<p class="gm-done-s">Which Battle Is This? #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 ? ' · played ' + sk.n + ' days in a row' : '')) + ' · a new battle in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '</div>' + (K.practice ? '' : newsletterPrompt('battle')) + '</div>';
      share(dn, 'Epoch Which Battle Is This? #' + K.num + ': ' + score + '\n' + squares, 'battle', { title: 'Which Battle Is This? #' + K.num, score: score, unit: K.won ? (n === 1 ? 'clue needed' : 'clues needed') : 'not found today', stars: st, squares: m,
        note: sk.n > 1 && !K.practice ? 'Played ' + sk.n + ' days in a row' : '', cta: 'A battle every day', url: 'the-epoch-institute.org/games#battle' });
      dn.classList.add('gm-done-inline'); dn.hidden = false;
      if (!again && K.won && n <= 3) { confetti(dn); Sfx.play('win'); }
      var cd = dn.querySelector('[data-countdown]');
      (function tick() { if (!cd.isConnected) return; var ms = (QDAY + 1) * 864e5 - Date.now(); if (ms <= 0) { cd.textContent = 'a moment'; return; } var h = Math.floor(ms / 36e5), mm = Math.floor(ms % 36e5 / 6e4); cd.textContent = (h ? h + ' h ' : '') + mm + ' min'; setTimeout(tick, 30000); })();
    }
    var pickEl = $('battle-pick');
    function opts() {
      var n = Math.min(TODAY - 1, 60), h = '<option value="' + TODAY + '">Today&rsquo;s battle (#' + TODAY + ')</option>';
      for (var i = TODAY - 1; i >= Math.max(1, TODAY - n); i--) h += '<option value="' + i + '">#' + i + (best(key(i)) && best(key(i)).done ? ' (played)' : '') + '</option>';
      pickEl.innerHTML = h; pickEl.parentNode.hidden = TODAY < 2;
    }
    pickEl.addEventListener('change', function () { WANT.battle = +pickEl.value; pastFirst('battle', pickEl, TODAY, load); });
    var started = false;
    return { show: function () {
      if (started) return; started = true;
      var s = document.createElement('script'); s.src = typeof BATTLEQ_SRC !== 'undefined' ? BATTLEQ_SRC : '/battleq-data.js'; V = (/\?v=\w+/.exec(s.src) || [''])[0];
      s.onload = function () { D = typeof BATTLEQ !== 'undefined' ? BATTLEQ : null; if (!D || !D.p || !D.p.length) { stage.innerHTML = ''; board.innerHTML = '<p class="gm-howto">The battles are on their way.</p>'; return; } opts(); pastFirst('battle', pickEl, TODAY, load); };
      s.onerror = function () { stage.innerHTML = ''; board.innerHTML = '<p class="gm-howto">The battles could not be loaded. Please try again later.</p>'; };
      document.head.appendChild(s);
    }, open: function () { if (D && WANT.battle) pastFirst('battle', pickEl, TODAY, load); },
      state: function () { return { num: K.num, guesses: K.g.slice(), done: K.done, won: K.won, answer: K.p ? K.p[0] : null, choices: K.p ? choices(K.p) : [], name: K.p && D ? D.b[K.p[0]][0] : '', level: K.lv, field: !!K.bf, phases: K.bf ? K.bf.phases : 0 }; },
      masked: masked };
  })();
  MODS.battle = BattleQ;
  window.epochBattleQ = BattleQ;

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
      var squares = K.m.split('').map(function (x) { return x === '1' ? '\uD83D\uDFE9' : '\uD83D\uDFE5'; }).join(''), sk = best('truth-streak') || { n: 0, last: 0 };
      if (!K.practice && K.num === TODAY && sk.last !== QDAY) { var nb = sk.last === QDAY - 1 ? sk.n + 1 : 1; sk = { n: nb, last: QDAY, b: Math.max(sk.b || 0, nb) }; setBest('truth-streak', sk); }
      board.innerHTML = dots() + '<ol class="gm-truth-rev">' + K.ids.map(function (id, k) { var st = D.s[id], my = D.m[st[2]];
        return '<li class="' + (K.m.charAt(k) === '1' ? 'ok' : 'no') + '"><p class="gm-truth-rq">' + escHtml(st[0]) + '</p><p class="gm-truth-rv"><b>' + escHtml(verdict(st, my)) + '</b> &middot; <a href="' + my[1] + '">' + escHtml(my[0]) + '</a></p></li>'; }).join('') + '</ol>';
      var dn = $('truth-done');
      dn.innerHTML = '<div class="gm-done-card">' + stars(s) + '<p class="gm-done-t">' + (n === N ? 'All five right!' : n + ' of ' + N + ' right') + '</p>' +
        '<p class="gm-daily-sq" aria-label="Your answers: ' + n + ' right">' + squares + '</p>' +
        '<p class="gm-done-s">True or False? #' + K.num + (K.practice ? ' (an earlier one)' : (sk.n > 1 ? ' · played ' + sk.n + ' days in a row' : '')) + ' · five new statements in <span data-countdown></span></p>' +
        '<div class="gm-done-row">' + shareBtn() + '<a class="gm-share gm-six-more" href="/myths/">All the myths</a></div>' + (K.practice ? '' : newsletterPrompt('truth')) + '</div>';
      share(dn, 'Epoch True or False? #' + K.num + ': ' + n + '/' + N + '\n' + squares, 'truth', { title: 'True or False? #' + K.num, score: n + '/' + N, unit: 'right today', stars: s, squares: K.m,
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

  // open the game from the address (#words-egypt opens Word Hunt on Ancient Egypt), else the lobby with a card for each
  openHash(); started0 = true;
})();
