// The torchlit wall (Dec 2026): behind a page, in its empty margins only, stands a wall of real inscriptions and
// drawings (wall-data.js, written by scripts/tools/make-wall.js from scripts/wall.tsv). They are all but invisible
// until the pointer, which carries a light, comes near: then they glow, a line says what each is, and a click opens
// its page. Loaded by shared-nav.js after the page is idle; never in Kids mode, under reduced motion or Save-Data, in
// the high-contrast look or in print.
// Two parts. The margins (with a mouse, on a window of 1000 px or more, not on the canvas tools): carvings beside the
// page's column, small ones where the margin is narrow. The frieze (every page, every device): a band of carvings
// above the footer, div.wall-frieze, whose room shared-nav.js keeps when it draws the footer; on a touch screen the
// light crosses it as it is scrolled through, or goes where a finger is put.
//
// Nothing here may ever stand behind or over the page's own words:
//   1. scan() reads where everything the page shows is (text, pictures, controls, boxes with a ground or a rule);
//   2. place() puts carvings only where a whole box with its caption is clear of all of it, with room to spare;
//   3. before a carving is first lit, verify() asks the browser what lies under it and gives it up if anything does;
//   4. when the page changes height the wall is hidden at once and laid out again.
// The carvings are elements in page coordinates, so they scroll with the page exactly; only the light follows the
// pointer. window.epochWall for tests.
(function () {
  'use strict';
  if (window.epochWall) return;
  var WALL_DATA_SRC = '/wall-data.js?v=e0db480330';
  var doc = document, html = doc.documentElement, body = doc.body;
  var R = 250, STRIP = 430, PADO = 22, PADI = 36, ZX = 26, ZY = 18, MINS = 0.72, MINW = 58, BAND = 8, SVGNS = 'http://www.w3.org/2000/svg';
  var TOOLS = /^\/(atlas|timeline|inventions|explorer|connections|race|journeys|faiths)$/;      // pages that draw and move things of their own: the frieze only
  var full = false, fz = null, fcap = null, fzBox = null, touchT = 0, moused = false, tapNamed = null;
  var on = false, stale = true, D = null, loading = null, root = null, light = null, style = null, ro = null;
  var W = 0, VH = 0, DH = 0, zones = [], fixedEls = [], fixedSet = null, bareMap = null, items = [], lit = {}, held = {}, capOn = null;
  var tx = -1, ty = -1, seen = false, ground = true, raf = 0, relay = 0, idleT = 0, moveT = 0, gid = 0, mcv = null;
  var FL = null, FR = null, NB = 0, mo = null, pend = null, pendRaf = 0, quietT = 0, lastLay = 0;

  // ── when it may show ──────────────────────────────────────────────────────────────────────────────────────────────
  function mq(q) { return !!(window.matchMedia && matchMedia(q).matches); }
  function mode() {                // 0 nothing, 1 the frieze only, 2 the margins and the frieze
    var off = false; try { off = localStorage.getItem('epoch-wall') === 'off'; } catch (e) {}
    if (off || html.getAttribute('data-kids') === '1' || html.getAttribute('data-skin') === 'contrast' || mq('(prefers-reduced-motion: reduce)') || mq('print') ||
      (navigator.connection && navigator.connection.saveData) || !('ResizeObserver' in window)) return 0;
    if (mq('(hover: hover) and (pointer: fine)') && html.clientWidth >= 1000 && !TOOLS.test(location.pathname.replace(/\/+$/, ''))) return 2;
    return doc.querySelector('.wall-frieze') ? 1 : 0;
  }
  function allowed() { return mode() > 0; }

  var CSS = '.wall{position:absolute;left:0;top:0;width:100%;height:0;overflow:hidden;contain:strict;pointer-events:none;z-index:1;opacity:1;transition:opacity .45s}' +
    '.wall.is-stale{opacity:0;transition:none}' +
    '.wall-it{position:absolute;display:block;color:rgb(var(--gold-light-rgb));text-decoration:none!important;pointer-events:none;-webkit-user-select:none;user-select:none;cursor:pointer;outline:0}' +
    '.wall-it.is-lit{pointer-events:auto}' +
    '.wall-art{display:block;margin:0 auto;overflow:visible}' +
    '.wall-b{opacity:.075;fill:currentColor;stroke:currentColor}[data-theme="light"] .wall-b{opacity:.115}' +
    '.wall-frieze .wall-it{pointer-events:auto}.wall-frieze .wall-b{opacity:.2}[data-theme="light"] .wall-frieze .wall-b{opacity:.26}' +
    '.wall-fcap{position:absolute;left:14px;right:14px;bottom:9px;margin:0;font:400 12.5px/1.38 "Source Sans 3","Source Sans 3 Fallback","Segoe UI",Arial,sans-serif;letter-spacing:.01em;text-align:center;color:var(--muted);opacity:0;transition:opacity .5s;pointer-events:none;-webkit-user-select:none;user-select:none}' +
    '.wall-fcap.is-on{opacity:1;transition:opacity .25s}.wall-fcap::before{content:attr(data-l);font-weight:600;color:rgb(var(--gold-light-rgb));margin-right:.5em}.wall-fcap::after{content:attr(data-d)}' +
    '.wall-l{opacity:0;transition:opacity 1.7s ease-out}.wall-it.is-lit .wall-l{opacity:1;transition:opacity .2s ease-out}' +
    '.wall-pf{stroke:none}.wall-ps{fill:none;stroke-linecap:round;stroke-linejoin:round}' +
    '.wall-s0,.wall-s1,.wall-s2{stop-color:rgb(var(--gold-light-rgb))}.wall-s0{stop-opacity:.98}.wall-s1{stop-opacity:.4}.wall-s2{stop-opacity:.1}' +
    '[data-theme="dark"] .wall-it.is-lit .wall-art{filter:drop-shadow(0 0 5px rgba(255,176,84,.3))}' +
    '.wall-cap{display:block;margin:8px auto 0;font:400 12.5px/1.38 "Source Sans 3","Source Sans 3 Fallback","Segoe UI",Arial,sans-serif;letter-spacing:.01em;text-align:center;color:var(--muted);opacity:0;transition:opacity .6s}' +
    '.wall-cap::before{content:attr(data-l);display:block;font-weight:600;color:rgb(var(--gold-light-rgb))}.wall-cap::after{content:attr(data-d)}' +
    '.wall-it.is-cap .wall-cap{opacity:1;transition:opacity .3s}.wall-it:hover .wall-cap::before{text-decoration:underline;text-underline-offset:2px}' +
    '.wall-light{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:-1;opacity:0;transition:opacity .7s;will-change:transform,opacity}' +
    '.wall-light.is-on{opacity:1}.wall-light.is-on.is-dim{opacity:.38}.wall-light:not(.is-on) .wall-glow{animation-play-state:paused}' +
    '.wall-glow{position:absolute;left:-330px;top:-330px;width:660px;height:660px;border-radius:50%;animation:wall-flick 2.9s infinite;' +
    'background:radial-gradient(circle,rgba(255,178,84,.24) 0,rgba(255,162,68,.13) 17%,rgba(255,150,60,.05) 46%,rgba(255,150,60,0) 70%)}' +
    '[data-theme="light"] .wall-glow{background:radial-gradient(circle,rgba(206,142,44,.2) 0,rgba(206,142,44,.08) 42%,rgba(206,142,44,0) 70%)}' +
    '@keyframes wall-flick{0%,100%{transform:scale(1);opacity:1}11%{transform:scale(1.035);opacity:.93}24%{transform:scale(.985);opacity:1}39%{transform:scale(1.045);opacity:.9}55%{transform:scale(.99);opacity:.97}71%{transform:scale(1.03);opacity:.92}86%{transform:scale(.98);opacity:1}}' +
    '.wall-light b{position:absolute;left:0;top:0;width:2px;height:2px;margin:-1px;border-radius:50%;background:#ffc874;opacity:0}' +
    '[data-theme="dark"] .wall-light.is-warm b{animation:wall-spark var(--d) linear var(--w) infinite}' +
    '@keyframes wall-spark{0%{transform:translate(var(--x0),4px);opacity:0}12%{opacity:.85}100%{transform:translate(var(--x1),var(--y1));opacity:0}}' +
    '.wall-ring{position:fixed;left:0;top:0;width:1500px;height:1500px;margin:-750px 0 0 -750px;border-radius:50%;pointer-events:none;z-index:-1;' +
    'background:radial-gradient(circle,rgba(255,190,104,0) 66.5%,rgba(255,190,104,.3) 68.2%,rgba(255,190,104,0) 70%);animation:wall-ring 1.25s ease-out forwards}' +
    '[data-theme="light"] .wall-ring{background:radial-gradient(circle,rgba(170,104,20,0) 66.5%,rgba(170,104,20,.26) 68.2%,rgba(170,104,20,0) 70%)}' +
    '@keyframes wall-ring{0%{transform:scale(.02);opacity:1}100%{transform:scale(1);opacity:0}}' +
    '[data-kids="1"] .wall,[data-kids="1"] .wall-light,[data-kids="1"] .wall-ring{display:none!important}' +
    '@media print{.wall,.wall-light,.wall-ring{display:none!important}}';

  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function idle(f, ms) { if ('requestIdleCallback' in window) requestIdleCallback(f, { timeout: ms || 800 }); else setTimeout(f, 60); }

  // ── 1. where the page's own things are ────────────────────────────────────────────────────────────────────────────
  var SKIP = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TEMPLATE: 1, NOSCRIPT: 1, BR: 1, WBR: 1, TITLE: 1 };
  var SOLID = { IMG: 1, CANVAS: 1, VIDEO: 1, IFRAME: 1, PICTURE: 1, INPUT: 1, BUTTON: 1, SELECT: 1, TEXTAREA: 1, HR: 1, OBJECT: 1, EMBED: 1, AUDIO: 1, SVG: 1, TABLE: 1, PROGRESS: 1, METER: 1 };
  function clearCol(c) { return !c || c === 'transparent' || /,\s*0\)$/.test(c); }
  function ownText(el) { for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true; return false; }
  function grounded(el, cs) { return !!SOLID[el.tagName.toUpperCase()] || !clearCol(cs.backgroundColor) || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none'; }
  function sides(cs) {
    var o = [];
    ['Top', 'Right', 'Bottom', 'Left'].forEach(function (s) { if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none' && !clearCol(cs['border' + s + 'Color'])) o.push(s); });
    return o;
  }
  function pseudo(el) {
    var a = getComputedStyle(el, '::before').content, b = getComputedStyle(el, '::after').content;
    return (a && a !== 'none' && a !== 'normal') || (b && b !== 'none' && b !== 'normal');
  }
  // an element that shows nothing of its own: the wall may be seen through it
  function bare(el) {
    if (!el || el === html || el === body) return true;
    if ((root && root.contains(el)) || (fz && fz.contains(el))) return true;
    var v = bareMap.get(el); if (v !== undefined) return v;
    var cs = getComputedStyle(el);
    v = !(grounded(el, cs) || ownText(el) || (!el.firstElementChild && sides(cs).length) || (pseudo(el) && el.getBoundingClientRect().width < W * 0.9));
    bareMap.set(el, v); return v;
  }
  function scan() {
    zones = []; fixedEls = []; fixedSet = new WeakSet(); bareMap = new WeakMap();
    var sx = window.scrollX || 0, sy = window.scrollY || 0;
    function add(l, t, r, b) { if (r - l < 3 && b - t < 3) return; if (r < 0 || l > W) return; zones.push([l + sx - ZX, t + sy - ZY, r + sx + ZX, b + sy + ZY]); }
    (function walk(el) {
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (c === root || c === light || c === fz || SKIP[c.tagName] || c.className === 'wall-ring') continue;
        var cs = getComputedStyle(c); if (cs.display === 'none') continue;
        // a fixed bar may cover a carving for a while; a fixed layer that lets the pointer through (the winter look's
        // snow, the New Year's fireworks: canvases over the whole window) covers nothing. Counted as a cover, the snow
        // kept every carving dark on any page where it had begun before the wall was laid out (20 Dec 2026).
        if (cs.position === 'fixed') { if (cs.pointerEvents !== 'none' && cs.visibility !== 'hidden') { fixedEls.push(c); fixedSet.add(c); } continue; }
        var r = c.getBoundingClientRect();
        if (cs.display === 'contents' || (r.width === 0 && r.height === 0)) { walk(c); continue; }
        if (cs.visibility === 'hidden') continue;
        if (cs.position === 'sticky') {                    // it travels the length of its parent: that whole column is its own
          var pr = (c.parentElement || body).getBoundingClientRect(); add(r.left, Math.min(pr.top, r.top), r.right, Math.max(pr.bottom, r.bottom)); continue;
        }
        if (grounded(c, cs)) { add(r.left, r.top, r.right, r.bottom); continue; }
        if (ownText(c)) {
          if (r.width > W * 0.55) {                        // a wide block: only where its lines really are
            var rg = doc.createRange(); rg.selectNodeContents(c); var q = rg.getClientRects();
            for (var i = 0; i < q.length; i++) add(q[i].left, q[i].top, q[i].right, q[i].bottom);
            if (!q.length) add(r.left, r.top, r.right, r.bottom);
          } else add(r.left, r.top, r.right, r.bottom);
          continue;
        }
        var bs = sides(cs);
        if (bs.length) {
          if (!c.firstElementChild) { add(r.left, r.top, r.right, r.bottom); continue; }
          bs.forEach(function (s) { if (s === 'Top') add(r.left, r.top, r.right, r.top + 3); else if (s === 'Bottom') add(r.left, r.bottom - 3, r.right, r.bottom); else if (s === 'Left') add(r.left, r.top, r.left + 3, r.bottom); else add(r.right - 3, r.top, r.right, r.bottom); });
        }
        if (pseudo(c)) {
          if (r.width < W * 0.9) { add(r.left, r.top, r.right, r.bottom); continue; }
          add(r.left, r.top, r.right, r.top + 4); add(r.left, r.bottom - 4, r.right, r.bottom);
        }
        walk(c);
      }
    })(body);
  }

  // ── 2. where a carving may stand ──────────────────────────────────────────────────────────────────────────────────
  function capHeight(it, cw) {
    if (!mcv) mcv = doc.createElement('canvas').getContext('2d');
    function lines(text, font) {
      if (!text) return 0; mcv.font = font; var n = 1, x = 0, sp = mcv.measureText(' ').width;
      text.split(' ').forEach(function (w) { var ww = mcv.measureText(w).width * 1.03; if (x && x + sp + ww > cw) { n++; x = ww; } else x += (x ? sp : 0) + ww; });
      return n;
    }
    var f = '12.5px "Source Sans 3","Source Sans 3 Fallback","Segoe UI",Arial,sans-serif';
    return Math.ceil((lines(it[7], '600 ' + f) + (cw < 128 ? 0 : lines(it[8], '400 ' + f))) * 17.25) + 2;
  }
  function place(kept) {
    var out = [], rnd = rng(hash(location.pathname) + W * 7), I = D.i, deck = [], k, lastKind = -1, recent = [], has = {}, lastAt = {};
    kept.forEach(function (a) { has[a.i] = 1; });
    for (k = 0; k < I.length; k++) if (!has[k]) deck.push(k);
    for (k = deck.length - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)), t = deck[k]; deck[k] = deck[j]; deck[j] = t; }
    var ft = doc.querySelector('body > footer, footer.site-footer, footer'), lim = DH - 30;
    if (ft) lim = Math.min(lim, ft.getBoundingClientRect().top + (window.scrollY || 0) - 30);
    if (fz && fz.offsetHeight) lim = Math.min(lim, fz.getBoundingClientRect().top + (window.scrollY || 0) - 26);
    var nb = Math.max(1, Math.ceil(lim / BAND)), fl = new Float32Array(nb), fr = new Float32Array(nb);
    for (k = 0; k < nb; k++) { fl[k] = STRIP + 200; fr[k] = STRIP + 200; }
    zones.forEach(function (z) {
      var a = Math.max(0, Math.floor(z[1] / BAND)), b = Math.min(nb - 1, Math.floor(z[3] / BAND)), l = Math.max(0, z[0] + ZX), r = Math.max(0, W - (z[2] - ZX));
      for (var i = a; i <= b; i++) { if (l < fl[i]) fl[i] = l; if (r < fr[i]) fr[i] = r; }
    });
    FL = fl; FR = fr; NB = nb;
    function free(arr, y0, y1) { if (y1 >= lim || y0 < 0) return 0; var m = 1e9; for (var i = Math.floor(y0 / BAND), e = Math.floor(y1 / BAND); i <= e && i < nb; i++) if (arr[i] < m) m = arr[i]; return m; }
    function take(usable, mins, y) {                   // the next carving that fits, of another kind than the last and not a script just shown
      var pass, i, c;
      for (pass = 0; pass < 2; pass++) for (i = 0; i < Math.min(deck.length, pass ? 40 : 16); i++) {
        c = deck[i]; if (I[c][2] * mins > usable || (lastAt[c] !== undefined && y - lastAt[c] < 2600)) continue;
        if (!pass && (I[c][1] === lastKind && rnd() < 0.8 || recent.indexOf(I[c][7]) >= 0)) continue;
        deck.splice(i, 1); deck.push(c); return c;
      }
      return -1;
    }
    var ys = [128 + rnd() * 120, 250 + rnd() * 170], done = [false, false], guard = 0;
    while ((!done[0] || !done[1]) && out.length < 110 && guard++ < 6000) {
      var side = done[0] ? 1 : done[1] ? 0 : (ys[0] <= ys[1] ? 0 : 1), arr = side ? fr : fl, y = ys[side];
      if (y > lim - 90) { done[side] = true; continue; }
      // a narrow margin (a window not much wider than the page) takes small carvings, close to the page and to the edge
      var f0 = free(arr, y, y + 70), band = Math.min(f0, STRIP), slim = band < 200, pi = slim ? 20 : PADI, po = slim ? 9 : PADO, usable = band - pi - (band < f0 ? 6 : po);
      if (usable < MINW) { ys[side] = y + 44; continue; }
      var pick = take(usable, slim ? 0.5 : MINS, y); if (pick < 0) { ys[side] = y + 90; continue; }
      var it = I[pick], sc = Math.min(1, usable / it[2]); if (sc > 0.86) sc *= 0.9 + rnd() * 0.1;
      var w = it[2] * sc, ah = it[3] * sc, cw = Math.min(usable, Math.max(w, 172)), ch = capHeight(it, cw), bw = Math.max(w, cw), h = ah + 8 + ch;
      var f1 = free(arr, y - 12, y + h + 12), band1 = Math.min(f1, STRIP), room = band1 - pi - (band1 < f1 ? 6 : po) - bw;
      if (room < 0) { ys[side] = y + 36; deck.unshift(deck.pop()); continue; }
      var x = side ? W - f1 + pi + room * rnd() * 0.8 : f1 - pi - bw - room * rnd() * 0.8;
      out.push({ i: pick, id: it[0], side: side, x: Math.round(x), y: Math.round(y), bw: Math.round(bw), w: w, ah: ah, h: h, cw: cw, sc: sc, rot: it[1] === 0 || D.k[it[1]] === 'pattern' ? (rnd() - 0.5) * 4.4 : 0, el: null, art: null, grad: null, ok: null });
      lastKind = it[1]; lastAt[pick] = y; recent.push(it[7]); if (recent.length > 7) recent.shift();
      ys[side] = y + h + 58 + rnd() * 130;
    }
    return out;
  }
  // the frieze: one row of carvings across the band above the footer, of mixed kinds, none that stands in the margins
  function frieze() {
    var out = []; fzBox = null; if (!fz || !fz.offsetHeight) return out;
    var r = fz.getBoundingClientRect(), sx = window.scrollX || 0, sy = window.scrollY || 0, fw = r.width, fh = r.height, capH = fw < 600 ? 58 : 40, artH = fh - capH - 22;
    fzBox = [r.left + sx, r.top + sy, r.right + sx, r.bottom + sy];
    var rnd = rng(hash(location.pathname + '|frieze') + Math.round(fw)), I = D.i, deck = [], k, x = 0, row = [], lastKind = -1, labels = {};
    for (k = 0; k < I.length; k++) deck.push(k);
    for (k = deck.length - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)), t = deck[k]; deck[k] = deck[j]; deck[j] = t; }
    var room = fw - 44, maxW = Math.min(210, room * 0.46);
    for (k = 0; k < deck.length && row.length < 14; k++) {
      var it = I[deck[k]], sc = Math.min(1, artH / it[3], maxW / it[2]);
      if (sc < 0.56 || labels[it[7]] || (it[1] === lastKind && rnd() < 0.7)) continue;
      var w = it[2] * sc, gap = row.length ? 40 + rnd() * 44 : 0; if (x + gap + w > room) { if (row.length && w > 60) continue; if (row.length) break; }
      x += gap; row.push({ i: deck[k], id: it[0], rx: x, w: w, ah: it[3] * sc, sc: sc }); x += w; lastKind = it[1]; labels[it[7]] = 1;
    }
    var off = (fw - x) / 2;
    row.forEach(function (a) {
      var lx = Math.round(off + a.rx), ly = Math.round(12 + (artH - a.ah) / 2);
      out.push({ i: a.i, id: a.id, side: 2, fz: true, lx: lx, ly: ly, x: Math.round(fzBox[0] + lx), y: Math.round(fzBox[1] + ly), bw: Math.round(a.w), w: a.w, ah: a.ah, h: a.ah, cw: 0, sc: a.sc, rot: 0, el: null, art: null, grad: null, ok: true });
    });
    return out;
  }
  function inBand(px, py) { return !!fzBox && px >= fzBox[0] && px <= fzBox[2] && py >= fzBox[1] && py <= fzBox[3]; }

  // ── drawing them ──────────────────────────────────────────────────────────────────────────────────────────────────
  function svg(name, at) { var e = doc.createElementNS(SVGNS, name); for (var k in at) e.setAttribute(k, at[k]); return e; }
  function render(list) {
    var old = {}, k; items.forEach(function (a) { if (a.el) old[a.key] = a; });
    list.forEach(function (a) {
      a.key = a.fz ? 'f:' + a.id + ':' + a.lx + ':' + a.ly + ':' + Math.round(a.w) : a.id + ':' + a.x + ':' + a.y + ':' + a.bw + ':' + Math.round(a.w);
      var o = old[a.key];
      if (o) { a.el = o.el; a.art = o.art; a.grad = o.grad; a.hold = o.hold; a.ok = a.fz ? true : null; delete old[a.key]; return; }
      var it = D.i[a.i], el = doc.createElement('a');
      el.className = 'wall-it'; el.href = it[9]; el.tabIndex = -1; el.setAttribute('aria-hidden', 'true');
      el.setAttribute('data-ga', 'wall_click'); el.setAttribute('data-ga-src', it[0]);
      var hold = doc.createElement('span'); hold.style.cssText = 'display:block;height:' + a.ah.toFixed(1) + 'px'; el.appendChild(hold); a.el = el; a.hold = hold;
      if (a.fz) { el.style.cssText = 'left:' + a.lx + 'px;top:' + a.ly + 'px;width:' + a.bw + 'px'; fz.appendChild(el); return; }
      el.style.cssText = 'left:' + a.x + 'px;top:' + a.y + 'px;width:' + a.bw + 'px';
      var cap = doc.createElement('span'); cap.className = 'wall-cap'; cap.style.width = Math.round(a.cw) + 'px'; cap.setAttribute('data-l', it[7]); if (it[8] && a.cw >= 128) cap.setAttribute('data-d', it[8]);
      el.appendChild(cap); root.appendChild(el);
    });
    for (k in old) { if (old[k].el.parentNode) old[k].el.parentNode.removeChild(old[k].el); }
    items = list; lit = {}; capOn = null; if (fcap) fcap.classList.remove('is-on');
    items.forEach(function (a) { a.el.classList.remove('is-lit', 'is-cap'); });
  }
  // the carving itself is made when the light first comes near
  function ensure(a) {
    if (a.art) return;
    var it = D.i[a.i], u = D.u, n = ++gid, vw = it[2] * u, vh = it[3] * u;
    var s = svg('svg', { 'class': 'wall-art', viewBox: '0 0 ' + vw + ' ' + vh, width: a.w.toFixed(1), height: a.ah.toFixed(1), 'aria-hidden': 'true', focusable: 'false' });
    if (a.rot) s.style.transform = 'rotate(' + a.rot.toFixed(2) + 'deg)';
    var defs = svg('defs', {}), g = svg('radialGradient', { id: 'wall-g' + n, gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: (R / a.sc * u).toFixed(0) });
    g.appendChild(svg('stop', { offset: '0', 'class': 'wall-s0' })); g.appendChild(svg('stop', { offset: '.52', 'class': 'wall-s1' })); g.appendChild(svg('stop', { offset: '1', 'class': 'wall-s2' }));
    defs.appendChild(g);
    var shape = svg('g', { id: 'wall-p' + n });
    if (it[4]) shape.appendChild(svg('path', { d: it[4], 'class': 'wall-pf' }));
    if (it[5]) shape.appendChild(svg('path', { d: it[5], 'class': 'wall-ps', 'stroke-width': it[6] }));
    defs.appendChild(shape); s.appendChild(defs);
    var b = svg('use', { 'class': 'wall-b' }), l = svg('use', { 'class': 'wall-l', fill: 'url(#wall-g' + n + ')', stroke: 'url(#wall-g' + n + ')' });
    b.setAttribute('href', '#wall-p' + n); l.setAttribute('href', '#wall-p' + n);
    s.appendChild(b); s.appendChild(l);
    a.el.replaceChild(s, a.hold); a.hold = null; a.art = s; a.grad = g;
  }

  // ── 3. the browser's own word on what lies under a carving ────────────────────────────────────────────────────────
  function under(px, py) {           // 0 bare ground, 1 something of the page's, 2 something fixed over the page (a bar)
    var el = doc.elementFromPoint(px, py); if (!el) return 0;
    for (var p = el; p && p !== body; p = p.parentElement) if (fixedSet.has(p)) return 2;
    if (bare(el)) return 0;
    for (p = el; p && p !== body; p = p.parentElement) if (getComputedStyle(p).position === 'fixed') { fixedSet.add(p); fixedEls.push(p); return 2; }   // a bar that came later
    return 1;
  }
  function verify(a, sx, sy) {       // null: not all of it is on screen yet
    var x0 = a.x - sx, y0 = a.y - sy, x1 = x0 + a.bw, y1 = y0 + a.h;
    if (y0 < 0 || y1 > VH || x0 < 0 || x1 > W) return null;
    var cover = false;
    for (var i = 0; i <= 4; i++) for (var j = 0; j <= 4; j++) {
      var u = under(x0 + 2 + (a.bw - 4) * i / 4, y0 + 2 + (a.h - 4) * j / 4);
      if (u === 1) return false; if (u === 2) cover = true;
    }
    return cover ? null : true;
  }
  function covered(a, sx, sy) {      // under a fixed bar just now?
    var x0 = a.x - sx, y0 = a.y - sy, x1 = x0 + a.bw, y1 = y0 + a.h;
    for (var i = 0; i < fixedEls.length; i++) { var r = fixedEls[i].getBoundingClientRect(); if (r.width && r.height && x1 > r.left && x0 < r.right && y1 > r.top && y0 < r.bottom) return true; }
    return false;
  }

  // ── the light ─────────────────────────────────────────────────────────────────────────────────────────────────────
  function update() {
    raf = 0; if (!on || stale || !D) return;
    var sx = window.scrollX || 0, sy = window.scrollY || 0, now = {}, best = null, bd = 1e9, i, a;
    // the carvings of this screen and the next stand ready, faint, before any light reaches them
    for (i = 0; i < items.length; i++) { a = items[i]; if (!a.art && a.ok !== false && a.y + a.h > sy - 300 && a.y < sy + VH + 500) ensure(a); }
    if (!seen) attract(sx, sy); else if (!moused && Date.now() - touchT > 2600 && !bandLight(sx, sy)) { dark(); return; }
    if (tx < 0) return;
    light.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
    var px = tx + sx, py = ty + sy;
    for (i = 0; i < items.length; i++) {
      a = items[i];
      var ax = a.x + (a.bw - a.w) / 2, dx = Math.max(ax - px, 0, px - (ax + a.w)), dy = Math.max(a.y - py, 0, py - (a.y + a.ah)), d = Math.sqrt(dx * dx + dy * dy);
      if (d >= R || a.ok === false) continue;
      if (a.ok === null) { a.ok = verify(a, sx, sy); if (a.ok === false) { a.el.style.display = 'none'; continue; } if (a.ok === null) continue; }
      if (covered(a, sx, sy)) continue;
      ensure(a);
      a.grad.setAttribute('cx', ((px - ax) / a.sc * D.u).toFixed(0)); a.grad.setAttribute('cy', ((py - a.y) / a.sc * D.u).toFixed(0));
      now[i] = 1; if (!lit[i]) a.el.classList.add('is-lit');
      if (d < R * 0.52 && d < bd) { bd = d; best = a; }
    }
    for (var k in lit) if (!now[k] && !held[k] && items[k]) items[k].el.classList.remove('is-lit');
    lit = now;
    if (best !== capOn) setCap(best);
  }
  function setCap(best) {
    if (capOn) capOn.el.classList.remove('is-cap'); if (best) best.el.classList.add('is-cap'); capOn = best;
    if (!fcap) return;
    if (best && best.fz) { var it = D.i[best.i]; fcap.setAttribute('data-l', it[7]); fcap.setAttribute('data-d', it[8] || ''); fcap.classList.add('is-on'); } else fcap.classList.remove('is-on');
  }
  // without a pointer (a touch screen, or before the mouse has moved): the light crosses the frieze as it is scrolled through
  function bandLight(sx, sy) {
    if (!fzBox) return false;
    var top = fzBox[1] - sy, h = fzBox[3] - fzBox[1]; if (top > VH - 30 || top + h < 40) return false;
    var p = Math.min(1, Math.max(0, (VH - 30 - top) / Math.max(120, Math.min(VH * 0.62, h + 260)))), w = fzBox[2] - fzBox[0];
    tx = fzBox[0] - sx + 36 + p * (w - 72); ty = top + (h - 30) * 0.44; light.classList.add('is-on'); light.classList.remove('is-dim'); ground = true; return true;
  }
  function dark() { tx = ty = -1; light.classList.remove('is-on'); for (var k in lit) if (items[k]) items[k].el.classList.remove('is-lit'); lit = {}; if (capOn) setCap(null); }
  function ask() { if (!raf) raf = requestAnimationFrame(update); }
  // before the pointer has moved: the light rests on a carving that is in view, so that the wall is found
  function attract(sx, sy) {
    var pick = null;
    for (var i = 0; i < items.length; i++) { var a = items[i]; if (!a.fz && a.ok !== false && a.y - sy > 96 && a.y + a.h - sy < VH - 40) { pick = a; if (a.y - sy > VH * 0.2) break; } }
    if (!pick) { if (!bandLight(sx, sy)) dark(); return; }
    tx = pick.x + pick.bw / 2 - sx; ty = pick.y + pick.ah / 2 - sy; light.classList.add('is-on');
  }
  function inMargin(px, py) {      // page coordinates: left of everything the page shows on this line, or right of it
    var i = Math.floor(py / BAND); if (!FL || i < 0 || i >= NB) return false;
    return px < FL[i] - 6 || px > W - FR[i] + 6;
  }
  function onMove(e) {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    tx = e.clientX; ty = e.clientY; seen = true; moused = true;
    var mx = tx + (window.scrollX || 0), my = ty + (window.scrollY || 0), g = !stale && (inBand(mx, my) || (inMargin(mx, my) && bare(e.target)));
    if (g !== ground) { ground = g; light.classList.toggle('is-dim', !g); }
    light.classList.add('is-on'); light.classList.toggle('is-warm', g);
    clearTimeout(idleT); idleT = setTimeout(function () { if (light) light.classList.add('is-dim'); ground = false; }, 7000);
    clearTimeout(moveT); moveT = setTimeout(function () { if (light) light.classList.remove('is-warm'); }, 1400);
    ask();
  }
  function onOut(e) {
    if (e.relatedTarget || !seen) return;
    light.classList.remove('is-on'); tx = ty = -1;
    for (var k in lit) if (items[k] && !held[k]) items[k].el.classList.remove('is-lit'); lit = {};
    if (capOn) setCap(null);
  }
  function onTouch(e) {            // a finger put on the frieze carries the light
    var t = e.touches && e.touches[0];
    if (e.type === 'touchstart') { var te = e.target.closest && e.target.closest('.wall-frieze a.wall-it'); tapNamed = te && capOn && capOn.el === te ? te : null; }
    if (!t || stale || !inBand(t.clientX + (window.scrollX || 0), t.clientY + (window.scrollY || 0))) return;
    tx = t.clientX; ty = t.clientY; seen = true; touchT = Date.now(); light.classList.add('is-on'); light.classList.remove('is-dim'); ask();
  }
  // by touch: the first tap lights a carving of the frieze and names it, the second opens its page. Heard before the
  // page's own click handlers (which follow a link at once), so the first tap goes nowhere.
  function onTap(e) {
    var fa = e.target.closest && e.target.closest('.wall-frieze a.wall-it'); if (!fa || moused || !on) return;
    var hit = null; items.forEach(function (a) { if (a.el === fa) hit = a; });
    if (!hit || tapNamed === fa) return;
    e.preventDefault(); e.stopPropagation();
    var r = fa.getBoundingClientRect(); tx = r.left + r.width / 2; ty = r.top + r.height / 2; seen = true; touchT = Date.now(); light.classList.add('is-on'); light.classList.remove('is-dim'); ask();
  }
  // a click on bare ground sends a ring of light across the wall
  function onClick(e) {
    var cx0 = e.clientX + (window.scrollX || 0), cy0 = e.clientY + (window.scrollY || 0);
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || stale || (e.target.closest && e.target.closest('a.wall-it')) || !(inBand(cx0, cy0) ? (e.target === fz || e.target === fcap) : (bare(e.target) && inMargin(cx0, cy0)))) return;
    var ring = doc.createElement('div'); ring.className = 'wall-ring'; ring.setAttribute('aria-hidden', 'true'); ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px';
    body.appendChild(ring); setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 1400);
    var sx = window.scrollX || 0, sy = window.scrollY || 0, px = e.clientX + sx, py = e.clientY + sy;
    items.forEach(function (a, i) {
      var cx = a.x + a.bw / 2, cy = a.y + a.ah / 2, d = Math.hypot(cx - px, cy - py);
      if (d > 720 || a.ok === false || a.y - sy < 0 || a.y + a.h - sy > VH) return;
      setTimeout(function () {
        if (!on || stale || items[i] !== a) return;
        if (a.ok === null) a.ok = verify(a, window.scrollX || 0, window.scrollY || 0);
        if (a.ok !== true || covered(a, window.scrollX || 0, window.scrollY || 0)) return;
        ensure(a);
        if (!lit[i]) { a.grad.setAttribute('cx', (a.w / 2 / a.sc * D.u).toFixed(0)); a.grad.setAttribute('cy', (a.ah / 2 / a.sc * D.u).toFixed(0)); }
        held[i] = 1; a.el.classList.add('is-lit');
        setTimeout(function () { delete held[i]; if (items[i] === a && !lit[i]) a.el.classList.remove('is-lit'); }, 900);
      }, d / 0.62);
    });
  }

  // ── 4. laying it out, and again when the page changes ─────────────────────────────────────────────────────────────
  function height() { return Math.ceil(body.getBoundingClientRect().bottom + (window.scrollY || 0)); }
  function layout() {
    relay = 0; if (!on || !D) return;
    if (!allowed()) { stop(); return; }
    var m = mode(); if ((m === 2) !== full) { stop(); start(); return; }
    W = html.clientWidth; VH = window.innerHeight; DH = height(); root.style.height = DH + 'px';
    var nf = doc.querySelector('.wall-frieze');
    if (nf !== fz) { fz = nf; fcap = null; }
    if (fz && !fcap) { fcap = doc.createElement('p'); fcap.className = 'wall-fcap'; fz.appendChild(fcap); }
    var band = frieze(), list = []; if (full) { scan(); list = place(band); } else { zones = []; fixedEls = []; fixedSet = new WeakSet(); bareMap = new WeakMap(); FL = FR = null; }
    render(list.concat(band));
    stale = false; lastLay = Date.now(); root.classList.remove('is-stale'); ask();
  }
  function quiet() {               // what is lit is asked about again at once; the layout follows, without hiding the wall
    if (!on || stale) return;
    items.forEach(function (a) { if (a.ok === true && !a.fz) a.ok = null; });      // the frieze is the wall's own ground: never in doubt
    clearTimeout(quietT); quietT = setTimeout(function () { idle(function () { if (on && !stale) layout(); }, 600); }, Math.max(380, 2400 - (Date.now() - lastLay)));
  }
  function onMut(list) {
    if (!on || stale || !FL) return;
    for (var i = 0; i < list.length; i++) {
      var m = list[i], el = m.target;
      if (el === root || el === light || root.contains(el) || el === doc.head || (fz && fz.contains(el))) continue;
      if (el === body) { var ours = true, j; for (j = 0; j < m.addedNodes.length; j++) if (!/^wall/.test(m.addedNodes[j].className || '')) ours = false; for (j = 0; j < m.removedNodes.length; j++) if (!/^wall/.test(m.removedNodes[j].className || '')) ours = false; if (ours) continue; }
      if (!pend) pend = new Set(); pend.add(el);
    }
    if (pend && pend.size && !pendRaf) pendRaf = requestAnimationFrame(function () {
      pendRaf = 0; var p = pend, need = false, hit = false, sx = window.scrollX || 0, sy = window.scrollY || 0; pend = null;
      if (!on || stale || !FL) return;
      p.forEach(function (el) {
        if (hit || !el.isConnected) return;
        var r = el.getBoundingClientRect(); if (!r.width && !r.height) return;
        // it stands on a carving of the margins: the wall goes at once (nothing of the wall may stand on the page)
        var cs = getComputedStyle(el); if (cs.pointerEvents !== 'none' || cs.position !== 'fixed') items.forEach(function (a) { if (!hit && !a.fz && r.left + sx < a.x + Math.max(a.bw, a.w) && r.right + sx > a.x && r.top + sy < a.y + a.h && r.bottom + sy > a.y) hit = true; });
        if (hit || need) return;
        for (var i = Math.max(0, Math.floor((r.top + sy) / BAND)), e = Math.min(NB - 1, Math.floor((r.bottom + sy) / BAND)); i <= e; i++) if (r.left + sx < FL[i] - 0.5 || W - (r.right + sx) < FR[i] - 0.5) { need = true; return; }
      });
      if (hit) dirty(); else if (need) quiet();
    });
  }
  function dirty() {
    if (!on) return;
    stale = true; root.classList.add('is-stale'); root.style.height = height() + 'px';
    clearTimeout(relay); relay = setTimeout(function () { idle(layout, 500); }, 240);
  }
  function load(cb) {
    if (D) return cb();
    if (window.WALL_DATA) { D = window.WALL_DATA; return cb(); }
    if (!loading) { loading = []; var s = doc.createElement('script'); s.src = WALL_DATA_SRC; s.onload = function () { D = window.WALL_DATA; var l = loading; loading = null; if (D) l.forEach(function (f) { f(); }); }; s.onerror = function () { loading = null; stop(); }; doc.head.appendChild(s); }
    loading.push(cb);
  }
  function start() {
    var m0 = mode(); if (on || !m0) return;
    on = true; full = m0 === 2; stale = true; seen = false; moused = false; tx = ty = -1; ground = true;
    if (!style) { style = doc.createElement('style'); style.textContent = CSS; doc.head.appendChild(style); }
    root = doc.createElement('div'); root.className = 'wall is-stale'; root.setAttribute('aria-hidden', 'true');
    light = doc.createElement('div'); light.className = 'wall-light'; light.setAttribute('aria-hidden', 'true');
    var h = '<div class="wall-glow"></div>', r = rng(9);
    for (var i = 0; i < 7; i++) h += '<b style="--d:' + (1.1 + r() * 1.3).toFixed(2) + 's;--w:-' + (r() * 2).toFixed(2) + 's;--x0:' + Math.round((r() - 0.5) * 22) + 'px;--x1:' + Math.round((r() - 0.5) * 60) + 'px;--y1:-' + Math.round(46 + r() * 70) + 'px"></b>';
    light.innerHTML = h;
    body.appendChild(root); body.appendChild(light);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true }); window.addEventListener('touchmove', onTouch, { passive: true });
    doc.addEventListener('mouseout', onOut); doc.addEventListener('click', onClick); doc.addEventListener('click', onTap, true);
    ro = new ResizeObserver(dirty); ro.observe(body);
    if (full && 'MutationObserver' in window) { mo = new MutationObserver(onMut); mo.observe(body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); }
    load(function () { if (on) dirty(); });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (on && !stale) dirty(); });
  }
  function stop() {
    if (!on) return; on = false;
    if (ro) { ro.disconnect(); ro = null; } if (mo) { mo.disconnect(); mo = null; } pend = null; FL = FR = null;
    clearTimeout(relay); clearTimeout(quietT); clearTimeout(idleT); clearTimeout(moveT); if (raf) { cancelAnimationFrame(raf); raf = 0; }
    window.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', ask);
    window.removeEventListener('touchstart', onTouch); window.removeEventListener('touchmove', onTouch);
    doc.removeEventListener('mouseout', onOut); doc.removeEventListener('click', onClick); doc.removeEventListener('click', onTap, true);
    if (root && root.parentNode) root.parentNode.removeChild(root); if (light && light.parentNode) light.parentNode.removeChild(light);
    if (fz) { while (fz.firstChild) fz.removeChild(fz.firstChild); }
    root = light = fz = fcap = fzBox = null; items = []; lit = {}; held = {}; capOn = null;
  }
  function sync() { var m = mode(); if (!m) stop(); else if (on && (m === 2) !== full) { stop(); start(); } else start(); }

  doc.addEventListener('epoch:kids', sync); doc.addEventListener('epoch:skin', sync);
  window.addEventListener('resize', function () { if (!on || (mode() === 2) !== full) sync(); });
  if (window.matchMedia) ['(prefers-reduced-motion: reduce)', '(hover: hover) and (pointer: fine)'].forEach(function (q) { var m = matchMedia(q); if (m.addEventListener) m.addEventListener('change', sync); });

  window.epochWall = {
    sync: sync, relayout: function () { if (on) layout(); },
    state: function () { return { on: on, full: full, stale: stale, data: !!D, seen: seen, zones: zones.length, fixed: fixedEls.length, width: W, height: DH, frieze: fzBox, light: [tx, ty] }; },
    items: function () { return items.map(function (a, i) { return { id: a.id, side: a.side, frieze: !!a.fz, x: a.x, y: a.y, w: a.bw, h: a.h, ok: a.ok, lit: !!(lit[i] || held[i]), cap: capOn === a, link: D.i[a.i][9] }; }); },
    reach: R
  };
  start();
})();
