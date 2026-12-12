// /discord, "The House on Discord" (Dec 2026): the server's rooms drawn as a house (scripts/tools/make-discord.js writes
// the page and window.EPOCH_DISCORD). Choosing a room (click, tap, Enter, or the arrow keys walking the lantern) opens
// its panel: the channels and a prompt of the day from the site's own pages, chosen by the UTC day. "Which room is
// yours?" asks three questions; the front door swings open on the invite. Nothing is loaded from Discord.
(function () {
  var D = window.EPOCH_DISCORD; if (!D) return;
  var DAY = Math.floor(Date.now() / 864e5), kids = function () { return document.documentElement.getAttribute('data-kids') === '1'; };
  var esc = typeof escHtml === 'function' ? escHtml : function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pick = function (list, salt) { return list.length ? list[(DAY * 7 + salt) % list.length] : null; };
  var byId = {}; D.rooms.forEach(function (r) { byId[r.id] = r; });
  var house = document.querySelector('.dsc-house'), lantern = house && house.querySelector('.dsc-lantern');
  var rooms = house ? Array.prototype.slice.call(house.querySelectorAll('.dsc-room')) : [];
  var panel = { h: document.getElementById('dsc-panel-h'), l: document.getElementById('dsc-panel-l'), ch: document.getElementById('dsc-panel-ch'), pr: document.getElementById('dsc-prompt') };
  var state = { room: null };
  if (!house) return;
  document.documentElement.classList.add('dsc-js');

  // the day's event, fetched once (the same file the home page and Today in History read)
  var dayFile = null;
  function today() {
    if (!dayFile) { var d = new Date(), k = ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
      dayFile = fetch('/data/days/' + k + '.json?v=' + D.daysV).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
    return dayFile;
  }
  var MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  function dayUrl() { var d = new Date(); return '/today-in-history/' + MONTHS[d.getUTCMonth()] + '-' + d.getUTCDate(); }
  function myth() { var pool = D.myths.filter(function (m) { return !kids() || m[3]; }); return pick(pool, 1); }
  function line(k, html, chan) { return '<p class="dsc-prompt-k">' + k + '</p>' + html + (chan ? '<p class="dsc-prompt-ch">Bring it to <b>' + chan + '</b></p>' : ''); }

  // the prompt of the day for each room, linked to the page it comes from
  function prompt(id, box) {
    var m, q, e, g;
    switch (id) {
      case 'debate': m = myth(); box.innerHTML = line('Today’s question', '<p class="dsc-prompt-q">True or false: ' + esc(m[0]) + '?</p><a class="dsc-prompt-a" href="' + m[1] + '">Read the verdict</a>', '#controversial-questions'); break;
      case 'library': q = pick(D.quotes, 3); box.innerHTML = line('Words for today', '<blockquote class="dsc-prompt-q">“' + esc(q[0]) + '”</blockquote><a class="dsc-prompt-a" href="/encyclopedia/' + q[2] + '">' + esc(q[1]) + '</a>', '#philosophy'); break;
      case 'thinking': e = pick(D.essays, 5); box.innerHTML = line('Today’s big question', '<p class="dsc-prompt-q">' + esc(e[0]) + '</p><a class="dsc-prompt-a" href="' + e[1] + '">Read the essay</a>', '#the-big-questions'); break;
      case 'common': g = pick(D.games, 2); box.innerHTML = line('Today’s game', '<p class="dsc-prompt-q">Play ' + esc(g[0]) + ', then compare scores.</p><a class="dsc-prompt-a" href="/games#' + g[1] + '">Play it</a>', '#general'); break;
      case 'entrance': box.innerHTML = line('New here?', '<p class="dsc-prompt-q">Read the house rules in #rules-and-guidelines, then say who you are in #welcome.</p><a class="dsc-prompt-a" href="#door">To the front door</a>'); break;
      case 'archive': case 'lounge':
        box.innerHTML = line(id === 'archive' ? 'On this day' : 'Talk it over', '<p class="dsc-prompt-q">…</p>', id === 'archive' ? '#history' : 'The Lounge');
        today().then(function (j) {
          var ev = j.hero || (j.events || [])[0]; if (!ev || state.room !== id) return;
          var t = (ev.yearDisplay || ev.year) + ': ' + ev.title;
          box.querySelector('.dsc-prompt-q').innerHTML = esc(t) + ' <a class="dsc-prompt-a" href="' + dayUrl() + '">The whole day</a>';
        }).catch(function () { var p = box.querySelector('.dsc-prompt-q'); if (p) p.innerHTML = '<a class="dsc-prompt-a" href="' + dayUrl() + '">Today in history</a>'; });
        break;
      case 'latenight': e = pick(D.essays, 9); box.innerHTML = line('A question for after dark', '<p class="dsc-prompt-q">' + esc(e[0]) + '</p><a class="dsc-prompt-a" href="' + e[1] + '">Read before you talk</a>', 'Late Night Conversations'); break;
    }
  }

  function chips(r) {
    return r.ch.map(function (c) { var v = c[2] === 'voice';
      return '<li><span class="dsc-chip' + (v ? ' is-voice' : '') + '"><span class="dsc-chip-ic" aria-hidden="true">' + (v ? '🔊' : '#') + '</span>' + esc(c[0]) + '</span> <span class="dsc-chip-l">' + esc(c[1]) + '</span></li>'; }).join('');
  }
  function centre(g) { var b = g.getBBox(), t = g.transform.baseVal.consolidate().matrix; return [t.e + b.x + b.width / 2, t.f + b.y + b.height / 2 - 12]; }
  function choose(id, focus) {
    var r = byId[id]; if (!r) return; state.room = id;
    rooms.forEach(function (g) { var on = g.getAttribute('data-room') === id; g.classList.toggle('is-on', on); g.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var g = house.querySelector('.dsc-room[data-room="' + id + '"]'), c = centre(g);
    lantern.style.transform = 'translate(' + c[0] + 'px,' + c[1] + 'px)';
    panel.h.textContent = r.name; panel.l.textContent = r.line; panel.ch.innerHTML = chips(r);
    panel.pr.hidden = false; prompt(id, panel.pr);
    document.getElementById('dsc-panel').classList.add('is-open');
    if (focus) g.focus();
    try { history.replaceState(null, '', '#room-' + id); } catch (e) {}
  }
  rooms.forEach(function (g) {
    g.addEventListener('click', function () { choose(g.getAttribute('data-room')); });
    g.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(g.getAttribute('data-room')); return; }
      var dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!dir) return;
      e.preventDefault();
      var here = centre(g), best = null, bd = 1e9;
      rooms.forEach(function (o) { if (o === g) return; var c = centre(o), dx = c[0] - here[0], dy = c[1] - here[1];
        var along = dx * dir[0] + dy * dir[1], across = Math.abs(dir[0] ? dy : dx);
        if (along <= 10) return;                                                         // only rooms that way
        var d = along + across * 2;                                                      // the nearest, keeping to the line
        if (d < bd) { bd = d; best = o; } });
      if (best) choose(best.getAttribute('data-room'), true);
    });
  });
  document.getElementById('dsc-to-door').addEventListener('click', function () { var d = document.getElementById('door'); d.scrollIntoView({ behavior: 'smooth', block: 'center' }); });

  // which room is yours? three questions, the last only adds a voice room
  var quiz = document.getElementById('dsc-quiz'), ans = [];
  function ask(i) {
    if (i >= D.quiz.length) return result();
    var Q = D.quiz[i];
    quiz.innerHTML = '<p class="dsc-quiz-step">Question ' + (i + 1) + ' of ' + D.quiz.length + '</p><p class="dsc-quiz-q">' + esc(Q[0]) + '</p><div class="dsc-quiz-opts">' +
      Q[1].map(function (o, k) { return '<button type="button" data-k="' + k + '">' + esc(o[0]) + '</button>'; }).join('') + '</div>';
    Array.prototype.forEach.call(quiz.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { ans[i] = Q[1][+b.getAttribute('data-k')][1]; ask(i + 1); }); });
  }
  function result() {
    var score = {}; ans.forEach(function (a) { if (a && a !== 'voice') score[a] = (score[a] || 0) + 1; });
    var top = Object.keys(score).sort(function (a, b) { return score[b] - score[a]; })[0] || 'common';
    if (ans[0] && score[ans[0]] === score[top]) top = ans[0];                         // a tie goes to the first answer
    var voice = ans[ans.length - 1] === 'voice', also = voice ? (top === 'thinking' || top === 'library' ? 'latenight' : 'lounge') : null, r = byId[top];
    quiz.innerHTML = '<p class="dsc-quiz-step">Your room</p><p class="dsc-quiz-res">' + esc(r.name) + '</p><p>' + esc(r.line) + (also ? ' And when you would rather talk aloud: ' + esc(byId[also].name) + '.' : '') + '</p>' +
      '<div class="dsc-quiz-opts"><button type="button" class="dsc-quiz-show">Show me the room</button><button type="button" class="dsc-quiz-again">Ask again</button></div>';
    quiz.querySelector('.dsc-quiz-show').addEventListener('click', function () { choose(top); house.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    quiz.querySelector('.dsc-quiz-again').addEventListener('click', function () { ans = []; ask(0); });
    state.quiz = top;
  }
  ask(0);

  // the front door: it swings open on the invite
  var door = document.getElementById('dsc-door'), join = document.getElementById('dsc-join');
  door.addEventListener('click', function () { door.parentNode.classList.add('is-open'); door.setAttribute('aria-hidden', 'true'); door.tabIndex = -1; setTimeout(function () { join.focus(); }, 650); });

  var m = /^#room-([a-z]+)$/.exec(location.hash);
  if (m && byId[m[1]]) choose(m[1]);
  window.epochDiscord = { choose: choose, state: state, data: D };
})();
