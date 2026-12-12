// today.js - /today, "Today at the Institute" (Nov 2026): the day's things in one place. The anniversary and events,
// the people born and the Song of the Day come from data/days/<mm-dd>.json (TODAY_DAYS_V); the daily quiz and the
// eight daily games show this browser's own results (localStorage epoch-quiz, epoch-games: the records the games keep);
// the run of days is epoch-visits. History Now's lists on the page are now.js's. ?day=mm-dd previews another day's
// events. Needs shared-nav.js (escHtml, kidsGentle). window.epochToday for tests.
(function () {
  'use strict';
  var esc = window.escHtml || function (s) { return String(s); }, $ = function (id) { return document.getElementById(id); };
  var kids = document.documentElement.getAttribute('data-kids') === '1';
  var Q = Math.floor(Date.now() / 864e5), now = new Date(Q * 864e5), pv = /[?&]day=(\d\d)-(\d\d)/.exec(location.search);
  var mm = pv ? pv[1] : ('0' + (now.getUTCMonth() + 1)).slice(-2), dd = pv ? pv[2] : ('0' + now.getUTCDate()).slice(-2);
  var MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  var dayUrl = '/today-in-history/' + MON[+mm - 1] + '-' + (+dd), dayName = (+dd) + ' ' + MON[+mm - 1].charAt(0).toUpperCase() + MON[+mm - 1].slice(1);
  var Y = now.getUTCFullYear(), ago = function (y) { return Y - y - (y < 0 ? 1 : 0); };
  $('td-date').textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  // ── the myth of the day: the same as /discord's Debate Room (DAY * 7 + 1 of the pool), only those for children in
  // Kids mode; the question only, so the verdict is read on its page
  (function () {
    var pool = (window.TODAY_MYTHS || []).filter(function (m) { return !kids || m[2]; }), m = pool.length ? pool[(Q * 7 + 1) % pool.length] : null;
    if (!m || !$('td-myth')) { if ($('td-myth-sec')) $('td-myth-sec').hidden = true; return; }
    $('td-myth').innerHTML = '<a class="td-songc td-mythc" href="' + esc(m[1]) + '"><span class="td-k">Myths and Conspiracies</span><span class="td-hero-t">' + esc(m[0]) + '</span>' +
      '<span class="td-game-s">The verdict, how it began and how it lives on &rarr;</span></a>';
  })();

  // ── the games ───────────────────────────────────────────────────────────────────────────────────────────────
  var G = {}; try { G = JSON.parse(localStorage.getItem('epoch-games') || '{}') || {}; } catch (e) {}
  var d0 = function (m, d) { return Math.floor(Date.UTC(2026, m, d) / 864e5); }, ones = function (m) { return (m.match(/1/g) || []).length; };
  var five = function (key) { return function (n) { var r = G[key + n]; return r && r.m ? [ones(r.m) + '/5' + (r.m.length < 5 ? ' so far' : ''), r.m.length >= 5] : null; }; };
  var GAMES = [
    ['Daily Ten', '/games#first-daily', 'Ten pairs: which came first?', d0(9, 26), function (n, q) { var r = G['daily-' + q]; return r && r.m ? [ones(r.m) + '/10' + (r.m.length < 10 ? ' so far' : ''), r.m.length >= 10] : null; }],
    ['Connections', '/games#conn', 'Sixteen tiles, four groups', d0(9, 26), function (n) { var r = G['conn-' + n]; return r ? [r.done ? ((r.s || []).length === 4 ? 'Solved' : (r.s || []).length + ' of 4 groups') : 'In progress', !!r.done] : null; }],
    ['Crossword', '/games#cross', 'A history crossword', d0(9, 27), function (n) { var r = G['cw-' + n]; return r ? [r.gave ? 'Answers shown' : r.done ? 'Solved' : 'In progress', !!(r.done || r.gave)] : null; }],
    ['Who Said It?', '/games#said', 'Five quotations, four faces each', d0(9, 28), five('said-')],
    ['Where Is This Song From?', '/games#songq', 'Five songs, four regions', d0(10, 3), five(kids ? 'songq-k' : 'songq-')],
    ['Six Degrees', '/games#six', 'From one entry to another by its links', d0(10, 6), function (n) { var r = G['sixd-' + n]; return r ? [r.gave ? 'Route shown' : r.done ? 'Solved in ' + r.c + ' clicks' : 'In progress', !!(r.done || r.gave)] : null; }],
    ['Quote Cipher', '/games#cipher', 'A quotation in code', d0(10, 14), function (n) { var r = G['cipher-' + n]; return r ? [r.gave ? 'Answer shown' : r.done ? 'Solved' : 'In progress', !!(r.done || r.gave)] : null; }],
    ['Finish the Line', '/games#line', 'Which line of the song comes next?', d0(10, 15), five('line-')],
    ['Whose Life?', '/games#whose', 'A great life in five clues', d0(10, 24), function (n) { var r = G['whose-' + n]; return r && r.g && r.g.length ? [r.done ? (r.w ? 'Found on clue ' + r.g.length : 'Not found') : 'In progress', !!r.done] : null; }],
    ['True or False?', '/games#truth', 'Five claims: true, or a myth?', d0(11, 12), function (n) { var r = G['truth-' + n]; return r && r.m ? [r.m.length >= 5 ? ones(r.m) + '/5' : 'Begun', r.m.length >= 5] : null; }],
    ['Which Battle Is This?', '/games#battle', 'A battle\u2019s field without its names', d0(10, 27), function (n) { var r = G['battleq-' + n]; return r && r.g && r.g.length ? [r.done ? (r.w ? 'Found on clue ' + r.g.length : 'Not found') : 'In progress', !!r.done] : null; }]
  ];
  var quiz = null; try { quiz = JSON.parse(localStorage.getItem('epoch-quiz') || 'null'); } catch (e) {}
  var rows = [['Daily Quiz', '/quiz', 'Name it from the clues', quiz && quiz.day === Q ? [quiz.done ? (quiz.won ? 'Solved' : 'Not this time') : 'In progress', !!quiz.done] : null]]
    .concat(GAMES.filter(function (g) { return !kids || g[1] !== '/games#battle'; }).map(function (g) { var n = Math.max(1, Q - g[3] + 1); return [g[0], g[1], g[2], g[4](n, Q)]; }));
  var done = rows.filter(function (r) { return r[3] && r[3][1]; }).length;
  $('td-games').innerHTML = rows.map(function (r) {
    return '<li><a class="td-game' + (r[3] && r[3][1] ? ' is-done' : '') + '" href="' + r[1] + '"><span class="td-game-n">' + esc(r[0]) + '</span><span class="td-game-d">' + esc(r[2]) + '</span>' +
      '<span class="td-game-s">' + (r[3] ? esc(r[3][0]) : 'Play &rarr;') + '</span></a></li>';
  }).join('');
  $('td-done').textContent = done + ' of ' + rows.length + ' done today';
  // the run of days with a visit (shared-nav.js keeps epoch-visits)
  var visits = []; try { visits = JSON.parse(localStorage.getItem('epoch-visits') || '[]') || []; } catch (e) {}
  var run = 0; for (var k = visits.length - 1, want = Q; k >= 0 && visits[k] >= want - 0; k--) { if (visits[k] === want) { run++; want--; } else if (visits[k] < want) break; }
  $('td-run').textContent = run > 1 ? run + ' days in a row at the Institute' : 'Come back tomorrow to start a run of days';

  // ── the day ─────────────────────────────────────────────────────────────────────────────────────────────────
  var S = { day: null };
  fetch('/data/days/' + mm + '-' + dd + '.json?v=' + (window.TODAY_DAYS_V || '')).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return; S.day = d;
    var ok = function (e) { return !kids || typeof kidsGentle !== 'function' || kidsGentle(e.title, e.description); };
    var evs = d.events.filter(ok), hero = d.events[d.hero] && ok(d.events[d.hero]) ? d.events[d.hero] : evs[0], rest = evs.filter(function (e) { return e !== hero; });
    // the three others: the roundest anniversaries first, then the oldest
    rest.sort(function (a, b) { var ra = ago(a.year) % 100 === 0 ? 0 : ago(a.year) % 50 === 0 ? 1 : 2, rb = ago(b.year) % 100 === 0 ? 0 : ago(b.year) % 50 === 0 ? 1 : 2; return ra - rb || a.year - b.year; });
    var yrs = function (e) { var n = ago(e.year); return n > 0 ? n.toLocaleString('en-GB') + (n === 1 ? ' year ago' : ' years ago') : ''; };
    if (hero) $('td-day').innerHTML = '<a class="td-hero" href="' + dayUrl + '">' + (d.pic && d.hero >= 0 && hero === d.events[d.hero] ? '<img src="' + esc(d.pic[0]) + '" alt="" width="320" height="200">' : '') +
      '<span class="td-hero-b"><span class="td-k">' + esc(yrs(hero)) + ' &middot; ' + esc(hero.yearDisplay) + '</span><span class="td-hero-t">' + esc(hero.title) + '</span><span class="td-hero-d">' + esc(hero.description) + '</span></span></a>' +
      '<ul class="td-evs">' + rest.slice(0, 3).map(function (e) { return '<li><a href="' + dayUrl + '"><b>' + esc(e.yearDisplay) + '</b> ' + esc(e.title) + '</a></li>'; }).join('') + '</ul>' +
      '<p class="now-note"><a href="' + dayUrl + '">All ' + d.events.length + ' events of ' + dayName + ', and who was born and died &rarr;</a></p>';
    if (d.born && d.born.length) $('td-born').innerHTML = d.born.slice(0, 4).map(function (b) {
      return '<li><a href="/encyclopedia/' + esc(b[0]) + '">' + (b[3] ? '<img src="' + esc(b[3]) + '" alt="" width="56" height="56" loading="lazy">' : '') + '<span><b>' + esc(b[1]) + '</b><i>' + esc(b[2]) + '</i></span></a></li>';
    }).join(''); else $('td-born-sec').hidden = true;
    if (d.song) $('td-song').innerHTML = '<a class="td-songc" href="/songs/' + esc(d.song[0]) + '"><span class="td-k">' + esc(d.song[2]) + ' &middot; ' + esc(d.song[3]) + '</span><span class="td-hero-t">' + esc(d.song[1]) + '</span><span class="td-hero-d">' + esc(d.song[4]) + '</span>' +
      '<span class="td-game-s">' + (d.song[6] ? 'Its story, and a performance to hear &rarr;' : 'Its story &rarr;') + '</span></a>';
    else $('td-song-sec').hidden = true;
  }).catch(function () {});
  // ── Come back tomorrow (14 Nov 2026, the growth plan's E1 and E2): the newsletter line for readers who have not signed
  // up (never in Kids mode), and from the second day with a visit a way to keep this page on the home screen: the
  // browser's own install prompt where it offers one (Chrome, Edge), the Share menu's steps on iPhones and iPads.
  var keep = $('td-keep'), inst = $('td-install'), shown = function () { if (keep) keep.hidden = false; };
  if (keep && !kids) {
    var signed = false; try { signed = !!localStorage.getItem('epoch-nl'); } catch (e) {}
    if (!signed && typeof newsletterPrompt === 'function') { $('td-nl').innerHTML = '<form class="gm-nl" data-nl="today" novalidate><p class="gm-nl-t">Today in history, the week&#8217;s puzzles and what is new, once a week by email</p><span class="gm-nl-row"><input type="email" required placeholder="your@email.com" aria-label="Your email address"><button type="submit">Sign up</button></span><p class="gm-nl-msg" aria-live="polite"></p></form>'; shown(); }
    var alone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (inst && !alone && visits.length >= 2) {
      if (/iPhone|iPad|iPod/.test(navigator.userAgent) && !window.EPOCH_INAPP) { inst.textContent = 'To keep Today one tap away: press Share in your browser, then “Add to Home Screen”.'; inst.hidden = false; shown(); }
      window.addEventListener('beforeinstallprompt', function (ev) {
        ev.preventDefault(); S.install = ev;
        inst.innerHTML = 'Keep Today one tap away. <button type="button" class="td-install-b">Add it to your home screen</button>'; inst.hidden = false; shown();
        inst.querySelector('button').addEventListener('click', function () { try { ev.prompt(); } catch (e) {} if (typeof gaEvent === 'function') gaEvent('install_prompt', { source: '/today' }); inst.hidden = true; });
      });
    }
    // a daily reminder without an account (26 Nov 2026): a calendar file made here, one event a day at 08:00 by the
    // reader's own clock, linking this page; nothing is sent anywhere. Not in in-app browsers (a download goes nowhere).
    var cal = $('td-cal');
    if (cal && visits.length >= 2 && !window.EPOCH_INAPP) {
      cal.innerHTML = 'Or let your calendar remind you. <a class="td-install-b td-cal-b" download="epoch-today.ics" href="#">Add a daily reminder</a>';
      var cb = cal.querySelector('a'), set = function () { cb.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsText(new Date())); };
      cb.addEventListener('pointerdown', set); cb.addEventListener('focus', set); set();
      cb.addEventListener('click', function () { if (typeof gaEvent === 'function') gaEvent('calendar_reminder', { source: '/today' }); });
      cal.hidden = false; shown();
    }
  }
  // the calendar file: a floating local time (no time zone), so 08:00 is the reader's 08:00 wherever they are
  function icsText(now) {
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; }, t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    var stamp = now.getUTCFullYear() + p2(now.getUTCMonth() + 1) + p2(now.getUTCDate()) + 'T' + p2(now.getUTCHours()) + p2(now.getUTCMinutes()) + p2(now.getUTCSeconds()) + 'Z';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Epoch Institute//Today//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:today-reminder@the-epoch-institute.org', 'DTSTAMP:' + stamp, 'DTSTART:' + t.getFullYear() + p2(t.getMonth() + 1) + p2(t.getDate()) + 'T080000', 'DURATION:PT10M', 'RRULE:FREQ=DAILY',
      'SUMMARY:Today at the Institute', 'DESCRIPTION:Today in history\\, the song of the day and the daily games: https://the-epoch-institute.org/today',
      'URL:https://the-epoch-institute.org/today', 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  }
  window.epochToday = { rows: rows, done: done, run: run, state: S, ics: icsText };
})();
