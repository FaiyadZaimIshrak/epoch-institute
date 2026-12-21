// The guided tour (Dec 2026): five short steps that point at the real controls of the page, each with a ring round the
// control and a caption beside it. Back, Next and Skip on every step; Escape closes it; nothing moves under reduced
// motion. Loaded by welcome.js when it is asked for (shared-nav.js TOUR_SRC). window.epochTour.start({from, done}).
(function () {
  'use strict';
  // a step points at the first of its controls that is on screen (the bar's links on wide screens, the phone bar or the
  // menu button on narrow ones); a step with none is left out
  function menu(name) { return function () { var b = document.querySelectorAll('.nav-links .nav-parent-btn'); for (var i = 0; i < b.length; i++) if (b[i].textContent.trim().indexOf(name) === 0) return b[i]; return null; }; }
  var STEPS = [
    { t: 'Search everything', d: 'People, places, battles, songs, years: type a few letters and the Institute finds the page. On a keyboard, press / anywhere.',
      sel: ['.tab-bar [data-tab="search"]', '#nav-search-btn'] },
    { t: 'The menus go by subject', d: 'Read holds the encyclopedia and the profiles. People, Places, Events and Ideas each open a short list, and every list ends with everything in that subject.',
      sel: ['.nav-links'], alt: { t: 'Everything is in the menu', d: 'People, Places, Events and Ideas, each a short list. Discover, at the top, shows pictures first.', sel: ['.tab-bar [data-tab="menu"]', '#nav-hamburger'] } },
    { t: 'Discover: pictures first', d: 'Not sure where to begin? Look through pictures from every age and open whatever catches your eye.',
      sel: ['.nav-links a[href="/discover"]'] },
    { t: 'Something new every day', d: 'Today gathers this day in history, the song of the day and the daily games, the same for everyone.',
      sel: ['.tab-bar a[href="/today"]'], alt: { t: 'Something new every day', d: 'Events holds Today in History, this month and the year by year. Today\u2019s Page, under Play, gathers the day\u2019s games and song.', sel: [menu('Events')] } },
    { t: 'Play', d: 'Twenty games made from the collection: a daily quiz, puzzles, maps and battles. Your scores stay in this browser.',
      sel: ['.tab-bar a[href="/games"]', menu('Play')] },
    { t: 'Your shelf and your look', d: 'The bookmark keeps pages for later and remembers what you read. The star switches to Kids mode, and the sun or moon changes the colours.',
      sel: ['.nav-toggles', '#nav-shelf-btn'] }
  ];
  function shown(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && r.bottom > 0 && r.top < window.innerHeight; }
  function find(list) { for (var i = 0; i < list.length; i++) { var el = typeof list[i] === 'function' ? list[i]() : document.querySelector(list[i]); if (shown(el)) return el; } return null; }
  function plan() {
    var out = [];
    STEPS.forEach(function (s) {
      var el = find(s.sel), step = s;
      if (!el && s.alt) { el = find(s.alt.sel); step = s.alt; }
      if (el) out.push({ t: step.t, d: step.d, el: el });
    });
    return out;
  }
  var ROOT = null, opts = null, steps = [], at = 0, lastFocus = null;
  function end(finished) {
    if (!ROOT) return;
    ROOT.remove(); ROOT = null;
    document.removeEventListener('keydown', keys, true); window.removeEventListener('resize', draw); window.removeEventListener('scroll', draw, true);
    if (lastFocus && document.contains(lastFocus) && !finished) { try { lastFocus.focus(); } catch (e) {} }
    var done = opts && opts.done; opts = null;
    if (done) done(!!finished);
  }
  function keys(e) {
    if (!ROOT) return;
    if (e.key === 'Escape') { e.preventDefault(); end(false); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); move(1); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); return; }
    if (e.key !== 'Tab') return;
    var f = ROOT.querySelectorAll('button'), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (!ROOT.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  }
  function move(by) {
    var n = at + by;
    if (n < 0) return;
    if (n >= steps.length) { end(true); return; }
    at = n; draw(true);
  }
  function draw(fresh) {
    if (!ROOT) return;
    var s = steps[at], r = s.el.getBoundingClientRect(), pad = 6, W = window.innerWidth, H = window.innerHeight;
    var ring = ROOT.querySelector('.tr-ring'), box = ROOT.querySelector('.tr-box');
    var x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(W - 8, r.width + pad * 2), h = Math.min(H - 8, r.height + pad * 2);
    if (x + w > W - 4) x = W - 4 - w;
    ring.style.left = x + 'px'; ring.style.top = y + 'px'; ring.style.width = w + 'px'; ring.style.height = h + 'px';
    if (fresh === true) {
      box.querySelector('.tr-n').textContent = (at + 1) + ' of ' + steps.length;
      box.querySelector('.tr-t').textContent = s.t;
      box.querySelector('.tr-d').textContent = s.d;
      box.querySelector('.tr-back').disabled = at === 0;
      box.querySelector('.tr-next').textContent = at === steps.length - 1 ? 'Finish' : 'Next';
    }
    // the caption stands under the control, or over it when the control is at the foot of the screen
    var bw = Math.min(340, W - 24); box.style.width = bw + 'px';
    var bx = Math.min(Math.max(12, r.left + r.width / 2 - bw / 2), W - 12 - bw), bh = box.offsetHeight;
    var below = y + h + 12, above = y - 12 - bh, by = (below + bh <= H - 8 || above < 8) ? below : above;
    box.style.left = bx + 'px'; box.style.top = Math.max(8, Math.min(by, H - 8 - bh)) + 'px';
    if (fresh === true) box.querySelector('.tr-next').focus();
  }
  function start(o) {
    if (ROOT || document.documentElement.getAttribute('data-kids') === '1') return false;
    // the phone menu and any open panel would cover the controls
    var dd = document.getElementById('nav-dropdown'); if (dd && dd.classList.contains('open')) { var hb = document.getElementById('nav-hamburger'); if (hb) hb.click(); }
    steps = plan(); if (!steps.length) { if (o && o.done) o.done(false); return false; }
    opts = o || {}; at = 0; lastFocus = opts.from || document.activeElement;
    ROOT = document.createElement('div'); ROOT.className = 'tr-root';
    ROOT.innerHTML = '<div class="tr-ring" aria-hidden="true"></div>' +
      '<div class="tr-box" role="dialog" aria-modal="true" aria-labelledby="tr-t" aria-describedby="tr-d"><p class="tr-n" aria-hidden="true"></p>' +
      '<h2 class="tr-t" id="tr-t" aria-live="polite"></h2><p class="tr-d" id="tr-d"></p>' +
      '<p class="tr-acts"><button type="button" class="tr-skip">Skip the tour</button><span><button type="button" class="tr-back">Back</button><button type="button" class="tr-next">Next</button></span></p></div>';
    document.body.appendChild(ROOT);
    ROOT.querySelector('.tr-skip').addEventListener('click', function () { end(false); });
    ROOT.querySelector('.tr-back').addEventListener('click', function () { move(-1); });
    ROOT.querySelector('.tr-next').addEventListener('click', function () { move(1); });
    document.addEventListener('keydown', keys, true); window.addEventListener('resize', draw); window.addEventListener('scroll', draw, true);
    draw(true);
    return true;
  }
  window.epochTour = { start: start, end: function () { end(false); }, steps: function () { return plan().map(function (s) { return s.t; }); }, at: function () { return ROOT ? at : -1; } };
})();
