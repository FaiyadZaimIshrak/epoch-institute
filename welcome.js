// The welcome (Dec 2026): a card for a first-time visitor that offers a one-minute tour, two questions about what they
// like and how much history they know, and the weekly letter; and, later, one small card for the letter.
// Loaded by shared-nav.js only when it is needed (WELCOME_SRC). Nothing here runs in Kids mode. What the reader
// answers stays in this browser: localStorage epoch-welcome {c: choice, d: UTC day}, epoch-prefs {i: [subjects],
// lv: 1-3, ts}, epoch-nl-ask {n: times shown, d: UTC day}. window.epochWelcome is the page's way in.
(function () {
  'use strict';
  var html = document.documentElement, DAY = Math.floor(Date.now() / 864e5);
  var SUBJECTS = [['p', 'People'], ['s', 'Empires and states'], ['w', 'Wars and battles'], ['f', 'Faiths and ideas'], ['m', 'Myths and legends'],
    ['a', 'Songs, art and fiction'], ['i', 'Inventions and everyday life'], ['g', 'Maps and places']];
  var LEVELS = [[1, 'New to it', 'Start me with the well-known stories'], [2, 'I know the outlines', 'A mix of the familiar and the new'], [3, 'I read a lot of it', 'Show me what is less often told']];
  // where each subject starts, for the last screen
  var STARTS = { p: ['/life/', 'Great Lives'], s: ['/empire/', 'Empires and states'], w: ['/battle/', 'Battles, with their fields drawn'], f: ['/religions', 'Faiths side by side'],
    m: ['/mythology/', 'Mythology'], a: ['/songs/', 'Songs in History'], i: ['/inventions', 'The inventions tree'], g: ['/atlas', 'The atlas'] };
  var BY_LEVEL = { 1: ['/paths/', 'Reading paths: a story, stop by stop'], 2: ['/discover', 'Discover: pictures from every age'], 3: ['/research-series', 'The Research Series'] };

  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ga(n, p) { try { if (typeof gaEvent === 'function') gaEvent(n, p); } catch (e) {} }
  function kids() { return html.getAttribute('data-kids') === '1'; }
  function prefs() { var p = get('epoch-prefs', null); return p && typeof p === 'object' ? { i: Array.isArray(p.i) ? p.i : [], lv: +p.lv || 0, ts: p.ts || 0 } : { i: [], lv: 0, ts: 0 }; }
  function answered(c) {
    put('epoch-welcome', { c: c, d: DAY }); try { localStorage.setItem('epoch-start-seen', '1'); } catch (e) {}
    var b = document.getElementById('home-start-banner'); if (b) b.hidden = true;
    closeCard();
    ga('welcome_choice', { choice: c });
  }

  // ── the bars already at the foot of the page: a card stands above them ──
  function footRoom() {
    var room = 18, c = document.getElementById('consent-bar'), t = document.querySelector('.tab-bar'), j = document.querySelector('.path-journey'), l = document.querySelector('.listen-bar');
    if (t && getComputedStyle(t).display !== 'none') room += t.offsetHeight;
    if (c) room += c.offsetHeight + 12;
    if (j && j.offsetHeight) room += j.offsetHeight + 8;
    if (l && l.offsetHeight && window.innerWidth < 700) room += l.offsetHeight + 8;
    if (window.innerWidth > 600) room += 56;          // the Back to top button keeps its corner
    return room;
  }
  var CARD = null, cardTimer = 0;
  function place() { if (CARD) CARD.style.bottom = 'calc(' + footRoom() + 'px + env(safe-area-inset-bottom, 0px))'; }
  function closeCard() { if (CARD) { CARD.remove(); CARD = null; clearInterval(cardTimer); } }
  function showCard(cls, label, inner) {
    closeCard();
    CARD = document.createElement('aside'); CARD.className = 'wl-card ' + cls; CARD.setAttribute('aria-label', label);
    CARD.innerHTML = inner;
    document.body.appendChild(CARD); place();
    cardTimer = setInterval(place, 1200);              // the cookie bar goes, the Listen bar comes
    requestAnimationFrame(function () { if (CARD) CARD.classList.add('is-in'); });
    return CARD;
  }

  // ── the welcome card on a reading page (the home page has it in its own markup) ──
  function card() {
    if (kids() || raw('epoch-welcome') || CARD) return;
    showCard('wl-welcome', 'Welcome',
      '<button type="button" class="wl-x" data-welcome="skip" aria-label="Skip the welcome">&#10005;</button>' +
      '<p class="wl-card-t">Welcome to the Epoch Institute</p>' +
      '<p class="wl-card-d">New here? Take a one-minute tour, or tell us what you like and we will pick pages for you.</p>' +
      '<p class="wl-card-a"><button type="button" class="wl-btn wl-btn-go" data-welcome="tour">Take the tour</button>' +
      '<button type="button" class="wl-btn" data-welcome="prefs">Tell us what you like</button></p>');
    ga('welcome_shown', { where: 'card' });
  }

  // ── the letter, asked once more later: a small card, twice at most and a fortnight apart ──
  function nlCard() {
    if (kids() || raw('epoch-nl') || CARD || document.querySelector('.wl-back')) return;
    var ask = get('epoch-nl-ask', { n: 0, d: 0 }); if (!ask || typeof ask !== 'object') ask = { n: 0, d: 0 };
    if (ask.n >= 2 || (ask.d && DAY - ask.d < 14)) return;
    put('epoch-nl-ask', { n: ask.n + 1, d: DAY });
    var c = showCard('wl-nl', 'The weekly letter',
      '<button type="button" class="wl-x" aria-label="Close">&#10005;</button>' +
      '<p class="wl-card-t">A letter from history, once a week</p>' +
      '<p class="wl-card-d">This week in history, a story and what is new at the Institute. Free; leave whenever you like.</p>' +
      '<form class="wl-nl-form" novalidate><input type="email" required placeholder="your@email.com" aria-label="Your email address" autocomplete="email">' +
      '<button type="submit" class="wl-btn wl-btn-go">Sign up</button></form><p class="wl-msg" role="status"></p>');
    c.querySelector('.wl-x').addEventListener('click', function () { closeCard(); ga('newsletter_prompt', { act: 'closed' }); });
    letterForm(c.querySelector('form'), c.querySelector('.wl-msg'), 'card', function () { setTimeout(closeCard, 2600); });
    ga('newsletter_prompt', { act: 'shown' });
  }
  function letterForm(form, msg, source, done) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = form.querySelector('input'), email = inp.value.trim(), btn = form.querySelector('button');
      if (typeof isValidEmail === 'function' ? !isValidEmail(email) : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = 'Please check the address.'; inp.focus(); return; }
      btn.disabled = true; msg.textContent = 'Signing you up…';
      subscribeNewsletter(email, source).then(function () {
        try { localStorage.setItem('epoch-nl', '1'); } catch (e2) {}
        msg.textContent = 'Thank you. The next letter will come to you.'; form.hidden = true; if (done) done();
      }).catch(function (err) {
        btn.disabled = false;
        msg.textContent = 'That did not go through' + (err && err.message && !/^HTTP/.test(err.message) ? ': ' + err.message : '') + '. You can also write to info@the-epoch-institute.org.';
      });
    });
  }

  // ── the questions: what you like, how much you know, the letter, where to start ──
  var DLG = null, lastFocus = null;
  function closeDlg() {
    if (!DLG) return;
    DLG.remove(); DLG = null; document.removeEventListener('keydown', dlgKeys, true);
    document.body.classList.remove('wl-open');
    if (lastFocus && document.contains(lastFocus)) { try { lastFocus.focus(); } catch (e) {} }
  }
  function dlgKeys(e) {
    if (!DLG) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDlg(); return; }
    if (e.key !== 'Tab') return;
    var f = [].filter.call(DLG.querySelectorAll('button, input, a[href]'), function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (!DLG.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  }
  function questions(from) {
    if (kids() || DLG) return;
    lastFocus = from || document.activeElement;
    var P = prefs(), pick = {}, lv = P.lv, step = 0, steps = raw('epoch-nl') ? ['like', 'level', 'done'] : ['like', 'level', 'letter', 'done'];
    P.i.forEach(function (k) { pick[k] = 1; });
    DLG = document.createElement('div'); DLG.className = 'wl-back';
    DLG.innerHTML = '<div class="wl-dlg" role="dialog" aria-modal="true" aria-labelledby="wl-t"><button type="button" class="wl-x" aria-label="Close">&#10005;</button><div class="wl-body"></div></div>';
    document.body.appendChild(DLG); document.body.classList.add('wl-open');
    document.addEventListener('keydown', dlgKeys, true);
    DLG.addEventListener('mousedown', function (e) { if (e.target === DLG) closeDlg(); });
    DLG.querySelector('.wl-x').addEventListener('click', closeDlg);
    var body = DLG.querySelector('.wl-body');
    function save() {
      var list = SUBJECTS.map(function (s) { return s[0]; }).filter(function (k) { return pick[k]; });
      put('epoch-prefs', { i: list, lv: lv || 0, ts: Date.now() });
      try { window.dispatchEvent(new CustomEvent('epoch:prefs')); } catch (e) {}
      return list;
    }
    function head(title, sub) {
      var n = steps.length - 1;
      return (step < n ? '<p class="wl-step">Step ' + (step + 1) + ' of ' + n + '</p>' : '') + '<h2 class="wl-t" id="wl-t" tabindex="-1">' + title + '</h2><p class="wl-sub">' + sub + '</p>';
    }
    function acts(next) { return '<p class="wl-acts">' + (step ? '<button type="button" class="wl-btn wl-back-btn">Back</button>' : '<span></span>') + '<button type="button" class="wl-btn wl-btn-go wl-next">' + next + '</button></p>'; }
    function draw() {
      var s = steps[step];
      if (s === 'like') {
        body.innerHTML = head('What do you like?', 'Pick as many as you wish. Your answers stay in this browser.') +
          '<div class="wl-chips" role="group" aria-label="Subjects">' + SUBJECTS.map(function (x) { return '<button type="button" class="wl-chip" data-k="' + x[0] + '" aria-pressed="' + (pick[x[0]] ? 'true' : 'false') + '">' + x[1] + '</button>'; }).join('') + '</div>' + acts('Next');
        body.querySelector('.wl-chips').addEventListener('click', function (e) {
          var b = e.target.closest('.wl-chip'); if (!b) return;
          var k = b.getAttribute('data-k'); pick[k] = pick[k] ? 0 : 1; b.setAttribute('aria-pressed', pick[k] ? 'true' : 'false');
        });
      } else if (s === 'level') {
        body.innerHTML = head('How much history do you know?', 'It decides what we offer first, never what a page says.') +
          '<div class="wl-levels" role="radiogroup" aria-label="How much history you know">' + LEVELS.map(function (x) { return '<button type="button" class="wl-level" role="radio" data-lv="' + x[0] + '" aria-checked="' + (lv === x[0] ? 'true' : 'false') + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>'; }).join('') + '</div>' + acts('Next');
        body.querySelector('.wl-levels').addEventListener('click', function (e) {
          var b = e.target.closest('.wl-level'); if (!b) return;
          lv = +b.getAttribute('data-lv');
          [].forEach.call(body.querySelectorAll('.wl-level'), function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
        });
      } else if (s === 'letter') {
        body.innerHTML = head('A letter from history, once a week?', 'This week in history, a story and what is new at the Institute. Free; leave whenever you like.') +
          '<form class="wl-nl-form" novalidate><input type="email" required placeholder="your@email.com" aria-label="Your email address" autocomplete="email"><button type="submit" class="wl-btn wl-btn-go">Sign up</button></form>' +
          '<p class="wl-msg" role="status"></p><p class="wl-acts"><button type="button" class="wl-btn wl-back-btn">Back</button><button type="button" class="wl-btn wl-next">No thanks</button></p>';
        var list = save();
        letterForm(body.querySelector('form'), body.querySelector('.wl-msg'), 'welcome|' + list.join('') + '|lv' + (lv || 0), function () { setTimeout(function () { if (DLG && steps[step] === 'letter') { step++; draw(); } }, 1400); });
      } else {
        var chosen = save(), links = chosen.slice(0, 4).map(function (k) { return STARTS[k]; });
        if (lv && BY_LEVEL[lv]) links.push(BY_LEVEL[lv]);
        if (!links.length) links = [BY_LEVEL[2], STARTS.p, STARTS.g];
        body.innerHTML = head('You are all set', 'Good places to begin:') +
          '<ul class="wl-starts">' + links.map(function (l) { return '<li><a href="' + l[0] + '">' + esc(l[1]) + ' <span aria-hidden="true">&rarr;</span></a></li>'; }).join('') + '</ul>' +
          '<p class="wl-more"><a href="/start">Find a reading path in four questions</a> &middot; <a href="/">Go to the home page</a></p>' +
          '<p class="wl-acts"><span></span><button type="button" class="wl-btn wl-btn-go wl-next">Done</button></p>';
        ga('prefs_saved', { subjects: chosen.join(''), level: lv || 0 });
      }
      var nx = body.querySelector('.wl-next'), bk = body.querySelector('.wl-back-btn');
      if (nx) nx.addEventListener('click', function () { if (steps[step] === 'done') { closeDlg(); return; } if (steps[step] !== 'letter') save(); step++; draw(); });
      if (bk) bk.addEventListener('click', function () { step--; draw(); });
      var t = body.querySelector('.wl-t'); if (t) t.focus();
    }
    draw();
  }

  // ── the tour: its own file, loaded when it is asked for ──
  function tour(from) {
    var src = window.TOUR_SRC || '/tour.js';
    function run() { window.epochTour.start({ from: from, done: function (finished) { ga('tour_done', { finished: finished ? 1 : 0 }); if (finished && !prefs().ts) questions(from); } }); }
    if (window.epochTour) { run(); return; }
    var s = document.createElement('script'); s.src = src; s.onload = run; document.head.appendChild(s);
  }

  function go(what, from) {
    if (kids()) return;
    if (what === 'skip') { answered('skip'); return; }
    if (what === 'tour') { answered('tour'); tour(from); return; }
    if (what === 'prefs') { if (!raw('epoch-welcome')) answered('prefs'); else closeCard(); questions(from); return; }
    if (what === 'nl') nlCard();
  }
  window.epochWelcome = { go: go, card: card, nlCard: nlCard, questions: questions, tour: tour, prefs: prefs, close: function () { closeCard(); closeDlg(); } };
})();
