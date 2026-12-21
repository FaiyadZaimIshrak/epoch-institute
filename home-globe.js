// home-globe.js - the home page's hero globe. It turns slowly and runs through the ages: every recorded state is a dot
// from its founding to its end (a ring opens where one is founded, a dot fades where one ends), the great empires are
// named beside theirs, and the pointer turns it. Runs in a worker on an OffscreenCanvas where the browser can, so its
// drawing never holds up the page (on the page a slowed phone spent 80-115 ms on each frame); else index loads it on
// the page. Needs d3-geo (/d3-geo.js) and maps/globe-land.js (ATLAS_GLOBE): the worker imports both itself, and then
// maps/home-years.js (HOME_YEARS, written by build-pages.ps1); until that arrives, and if it never does, the globe
// shows the states of 1000 CE it was given (o.pts).
// HomeGlobe(canvas, {pts: [[lng, lat, profile 0/1]], dpr, coarse, tilt, tick}) returns
//   size(w, h, dpr, r, cx, cy, q)  the canvas's box in CSS pixels; r, cx, cy: the sphere, when it is larger than the box;
//                               q: [left, top, right, bottom] where the page's own words stand (no name is put there)
//   colours({g, gold, text, bg}), run(on), tilt(deg)
//   years(HOME_YEARS)           begins the run through the ages (from 1000 CE)
//   grab(on, v), drag(dx, dy)   the pointer holds and turns it; v: the speed it is let go with, degrees a millisecond
//   seek(f), play(on)           f: 0 to 1 along the run
// tick({y, n, f, p}) is called about eight times a second: the year, the states alive, the place in the run, playing.
(function (root) {
  'use strict';
  var D2R = Math.PI / 180;
  // the run: [from, to, years a second]. More room for recent centuries; then a rest at the present day
  var SEG = [[-3000, -1000, 150], [-1000, 500, 75], [500, 1500, 50], [1500, 1900, 28], [1900, 2025, 12]], REST = 4500, TOTAL = REST;
  SEG.forEach(function (s) { s[3] = (s[1] - s[0]) / s[2] * 1000; TOTAL += s[3]; });
  function yearAt(t) {   // [year, years a second there]
    for (var i = 0; i < SEG.length; i++) { var s = SEG[i]; if (t < s[3]) return [s[0] + (s[1] - s[0]) * t / s[3], s[2]]; t -= s[3]; }
    return [2025, 12];
  }
  function timeOf(y) {
    var t = 0;
    for (var i = 0; i < SEG.length; i++) { var s = SEG[i]; if (y <= s[1]) return t + Math.max(0, y - s[0]) / (s[1] - s[0]) * s[3]; t += s[3]; }
    return t;
  }
  function mk(w, h) {   // a canvas for the parts that never turn
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    var c = root.document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function HomeGlobe(cv, o) {
    var d3 = root.d3;
    // coastlines thinned to about a third of a degree: at this size the rest is under a pixel and only costs time
    var polys = root.ATLAS_GLOBE.rings.map(function (fl) {
      var ring = [], px = 1e9, py = 1e9;
      for (var i = 0; i < fl.length; i += 2) {
        var x = fl[i] / 100, y = fl[i + 1] / 100;
        if (Math.abs(x - px) + Math.abs(y - py) >= 0.3 || i >= fl.length - 2) { ring.push([x, y]); px = x; py = y; }
      }
      if (ring.length < 4) return null;
      if (d3.geoArea({ type: 'Polygon', coordinates: [ring] }) > 2 * Math.PI) ring.reverse();
      return [ring];
    }).filter(Boolean);
    var geo = { type: 'MultiPolygon', coordinates: polys }, grat = d3.geoGraticule().step([20, 20])();
    var ctx = cv.getContext('2d'), proj = d3.geoOrthographic().clipAngle(90), path = d3.geoPath(proj, ctx);
    // a phone: 15 frames a second (the turn is slow enough to look the same); 60 while a finger or the mouse turns it
    var dpr = o.dpr, step = o.coarse ? 66 : 33, running = false, looping = false, last = null, lastDraw = 0;
    var SPIN = 0.004, lng = 20, lat0 = o.tilt == null ? 16 : o.tilt, lat = lat0, spin = SPIN, held = false, freeAt = 0;   // a turn in about 90 seconds
    var R = 0, cx = 0, cy = 0, geom = null, quiet = null;
    var g = '201,168,76', gold = '#c9a84c', text = '#e8e0d0', ground = '#0b0c10', bg = mk(1, 1), rim = mk(1, 1);   // the sphere's glow and rim: drawn once
    var later = root.requestAnimationFrame ? root.requestAnimationFrame.bind(root) : function (f) { setTimeout(function () { f(performance.now()); }, 16); };
    // the states: unit vectors, first and last year, kind (0 a state, 1 with a profile, 2 a great empire), names
    var N = 0, X, Y, Z, S, E, K, NAME = {}, EXTRA = null, timed = false;
    var tl = timeOf(1000), playing = true, year = 1000, pace = 50, alive = 0, lastTick = 0;
    var B = [null, null, null], BN = [0, 0, 0], lab = {}, labW = {}, labFont = '';
    function load(n, at) {
      N = n; X = new Float32Array(n); Y = new Float32Array(n); Z = new Float32Array(n); S = new Int32Array(n); E = new Int32Array(n); K = new Uint8Array(n);
      for (var i = 0; i < n; i++) {
        var p = at(i), la = p[1] * D2R, lo = p[0] * D2R, c = Math.cos(la);
        X[i] = c * Math.cos(lo); Y[i] = c * Math.sin(lo); Z[i] = Math.sin(la); S[i] = p[2]; E[i] = p[3]; K[i] = p[4];
      }
      B = [new Float32Array(2 * n), new Float32Array(2 * n), new Float32Array(2 * n)]; lab = {};
    }
    load(o.pts.length, function (i) { var p = o.pts[i]; return [p[0], p[1], -99999, 99999, p[2] ? 1 : 0]; });
    function fit() { proj.scale(R).translate([cx, cy]).clipExtent([[-4, -4], [cv.width + 4, cv.height + 4]]); }
    function still() {
      if (!cv.width) return;
      if (geom) { R = geom[0] * dpr; cx = geom[1] * dpr; cy = geom[2] * dpr; }
      else { R = Math.min(cv.width, cv.height) / 2 - 6 * dpr; cx = cv.width / 2; cy = cv.height / 2; }
      fit(); bg.width = rim.width = cv.width; bg.height = rim.height = cv.height;
      var b = bg.getContext('2d'), r = rim.getContext('2d'), big = R > 300 * dpr;
      // the air round it, then the sphere lit from the upper left
      var air = b.createRadialGradient(cx, cy, R * 0.985, cx, cy, R + (big ? 54 : 22) * dpr);
      air.addColorStop(0, 'rgba(' + g + ',' + (big ? 0.3 : 0.22) + ')'); air.addColorStop(0.35, 'rgba(' + g + ',0.09)'); air.addColorStop(1, 'rgba(' + g + ',0)');
      b.beginPath(); b.arc(cx, cy, R + (big ? 54 : 22) * dpr, 0, 6.2832); b.fillStyle = air; b.fill();
      b.save(); b.globalCompositeOperation = 'destination-out'; b.beginPath(); b.arc(cx, cy, R, 0, 6.2832); b.fill(); b.restore();
      var lit = b.createRadialGradient(cx - R * 0.32, cy - R * 0.62, R * 0.05, cx, cy, R * 1.05);
      lit.addColorStop(0, 'rgba(' + g + ',0.11)'); lit.addColorStop(0.55, 'rgba(' + g + ',0.045)'); lit.addColorStop(1, 'rgba(' + g + ',0.015)');
      b.beginPath(); b.arc(cx, cy, R, 0, 6.2832); b.fillStyle = lit; b.fill();
      r.beginPath(); r.arc(cx, cy, R, 0, 6.2832); r.strokeStyle = 'rgba(' + g + ',0.55)'; r.lineWidth = dpr; r.stroke();
      labFont = '600 ' + Math.round((o.coarse ? 11.5 : 12.5) * dpr) + 'px Georgia, "Times New Roman", serif'; labW = {};
      lastDraw = 0; if (!looping) draw(performance.now());   // a still frame at once (a hidden or paused globe keeps its face)
    }
    function dots(k, r) {
      var a = B[k], n = BN[k]; ctx.beginPath();
      for (var i = 0; i < n; i += 2) { ctx.moveTo(a[i] + r, a[i + 1]); ctx.arc(a[i], a[i + 1], r, 0, 6.2832); }
      ctx.fill();
    }
    function draw(now) {
      var dt = last === null ? 0 : Math.min(120, now - last); last = now;
      if (running && !held) {
        lng = (lng + dt * spin) % 360; spin += (SPIN - spin) * Math.min(1, dt / 1400);
        if (now - freeAt > 5000) lat += (lat0 - lat) * Math.min(1, dt / 2600);   // back to its own tilt, slowly
      }
      if (running && playing && timed) tl = (tl + dt) % TOTAL;
      var ya = yearAt(tl); year = Math.round(ya[0]); pace = ya[1];
      fit(); proj.rotate([-lng, -lat, 0]);
      var W = cv.width, H = cv.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.drawImage(bg, 0, 0);
      ctx.beginPath(); path(grat); ctx.strokeStyle = 'rgba(' + g + ',0.12)'; ctx.lineWidth = 0.6 * dpr; ctx.stroke();
      ctx.beginPath(); path(geo); ctx.fillStyle = 'rgba(' + g + ',0.2)'; ctx.fill();
      ctx.strokeStyle = 'rgba(' + g + ',0.55)'; ctx.lineWidth = 0.7 * dpr; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.drawImage(rim, 0, 0);
      // the states: east, north and outward at the middle of the face give each dot its place without the projection
      var l0 = lng * D2R, p0 = lat * D2R, sl = Math.sin(l0), cl = Math.cos(l0), sp = Math.sin(p0), cp = Math.cos(p0);
      var ex = -sl, ey = cl, nx = -sp * cl, ny = -sp * sl, nz = cp, ox = cp * cl, oy = cp * sl, oz = sp;
      var born = 1.3 * pace, gone = 0.9 * pace, sp1 = [], cand = [], i, n = 0;
      BN[0] = BN[1] = BN[2] = 0;
      for (i = 0; i < N; i++) {
        var s = S[i]; if (s > year) continue;
        var over = year - E[i]; if (over > gone) continue;
        if (over <= 0) n++;
        var z = X[i] * ox + Y[i] * oy + Z[i] * oz; if (z < 0.02) continue;
        var px = cx + R * (X[i] * ex + Y[i] * ey), py = cy - R * (X[i] * nx + Y[i] * ny + Z[i] * nz);
        if (py > H + 12 || py < -12 || px < -12 || px > W + 12) continue;
        var k = K[i], age = year - s;
        if (timed && (over > 0 || age < born)) sp1.push(i, px, py, over > 0 ? 1 - over / gone : 1, age < born ? age / born : 1);
        else { var a = B[k], m = BN[k]; a[m] = px; a[m + 1] = py; BN[k] = m + 2; }
        if (k === 2 && over <= 0 && z > 0.3 && py > 14 * dpr && py < H - 10 * dpr) cand.push([i, px, py, z]);
      }
      if (timed && EXTRA) for (i = 0; i < EXTRA.length; i += 2) if (EXTRA[i] <= year && year <= EXTRA[i + 1]) n++;
      alive = n;
      ctx.fillStyle = text; ctx.globalAlpha = 0.62; dots(0, 1.5 * dpr);
      ctx.fillStyle = gold; ctx.globalAlpha = 0.95; dots(1, 2.3 * dpr);
      ctx.globalAlpha = 0.17; dots(2, 7.5 * dpr); ctx.globalAlpha = 1; dots(2, 3.5 * dpr);
      ctx.fillStyle = text; ctx.globalAlpha = 0.9; dots(2, 1.2 * dpr);
      // states just founded (a ring opens) and just ended (the dot fades)
      for (i = 0; i < sp1.length; i += 5) {
        var kk = K[sp1[i]], qx = sp1[i + 1], qy = sp1[i + 2], al = sp1[i + 3], gr = sp1[i + 4], rr = (kk === 2 ? 3.5 : kk === 1 ? 2.3 : 1.5) * dpr;
        if (gr < 1) {
          ctx.globalAlpha = (1 - gr) * (kk ? 0.9 : 0.55); ctx.strokeStyle = kk ? gold : text; ctx.lineWidth = (kk === 2 ? 1.6 : 1) * dpr;
          ctx.beginPath(); ctx.arc(qx, qy, rr + (kk === 2 ? 26 : kk === 1 ? 15 : 9) * dpr * gr, 0, 6.2832); ctx.stroke();
          rr *= 1 + (1 - gr) * 0.7;
        }
        ctx.globalAlpha = al * (kk ? 0.95 : 0.62); ctx.fillStyle = kk ? gold : text;
        ctx.beginPath(); ctx.arc(qx, qy, rr, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (timed) names(cand, dt, W);
      if (timed && o.tick && now - lastTick > 120) { lastTick = now; o.tick({ y: year, n: alive, f: tl / TOTAL, p: playing }); }
    }
    // the great empires alive, named beside their dots: those nearest the middle of the face first, none over another;
    // a name comes and goes softly, and one that is shown keeps its place before a new one takes it
    function names(cand, dt, W) {
      ctx.font = labFont; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      cand.sort(function (a, b) { return ((lab[b[0]] > 0.5) - (lab[a[0]] > 0.5)) || (b[3] - a[3]); });
      var max = o.coarse ? 4 : 9, took = [], on = {}, h = 9 * dpr, i, j;
      for (i = 0; i < cand.length && took.length < max; i++) {
        var c = cand[i], nm = NAME[c[0]]; if (!nm) continue;
        var w = labW[c[0]] || (labW[c[0]] = ctx.measureText(nm).width), left = c[1] + 9 * dpr + w > W - 8 * dpr;
        var x0 = left ? c[1] - 9 * dpr - w : c[1] + 9 * dpr, hit = x0 < 8 * dpr;
        if (quiet && !hit) hit = x0 < quiet[2] * dpr && x0 + w > quiet[0] * dpr && c[2] + h > quiet[1] * dpr && c[2] - h < quiet[3] * dpr;
        for (j = 0; j < took.length && !hit; j++) { var t = took[j]; hit = x0 < t[0] + t[2] + 10 * dpr && x0 + w + 10 * dpr > t[0] && Math.abs(c[2] - t[1]) < 2 * h; }
        if (hit) continue;
        took.push([x0, c[2], w]); on[c[0]] = [x0, c[2]];
      }
      for (var key in lab) if (!on[key]) { lab[key] -= dt / 260; if (lab[key] <= 0) delete lab[key]; }
      for (key in on) {
        var a = lab[key] = Math.min(1, (lab[key] || 0) + dt / 420), q = on[key];
        ctx.globalAlpha = a * 0.8; ctx.strokeStyle = ground; ctx.lineWidth = 3.2 * dpr; ctx.strokeText(NAME[key], q[0], q[1]);
        ctx.globalAlpha = a; ctx.fillStyle = text; ctx.fillText(NAME[key], q[0], q[1]);
      }
      ctx.globalAlpha = 1;
    }
    function frame(now) {
      if (!running) { looping = false; return; }
      later(frame);
      if (lastDraw && now - lastDraw < (held ? 15 : step)) return;
      lastDraw = now; draw(now);
    }
    function kick() { if (running && !looping) { looping = true; last = null; later(frame); } }
    function once() { if (!looping) draw(performance.now()); }
    return {
      size: function (w, h, d, r, x, y, q) {
        if (d) dpr = d; geom = r ? [r, x, y] : null; quiet = q || null;
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); still();
      },
      colours: function (c) { if (c) { g = c.g; gold = c.gold; text = c.text; if (c.bg) ground = c.bg; } still(); },
      run: function (on) { running = !!on; if (running) kick(); else last = null; },
      tilt: function (d) { if (lat === lat0) lat = d; lat0 = d; once(); },
      years: function (d) {
        if (!d || !d.s || d.s.length < 5) return false;
        var a = d.s; load(a.length / 5 | 0, function (i) { return [a[5 * i] / 100, a[5 * i + 1] / 100, a[5 * i + 2], a[5 * i + 3], a[5 * i + 4]]; });
        NAME = d.n || {}; EXTRA = d.x || null; timed = true; once(); return true;
      },
      grab: function (on, v) {
        held = !!on; if (held) { spin = 0; return; }
        freeAt = last || 0; spin = Math.max(-0.3, Math.min(0.3, v || 0));
      },
      drag: function (dx, dy) {
        var k = 57.3 * dpr / (R || 1);
        lng = (lng - dx * k) % 360; lat = Math.max(-62, Math.min(72, lat + dy * k)); once();
      },
      seek: function (f) { tl = Math.max(0, Math.min(0.9999, f)) * TOTAL; once(); },
      play: function (on) { playing = !!on; }
    };
  }
  HomeGlobe.timeOf = function (y) { return timeOf(y) / TOTAL; };
  root.HomeGlobe = HomeGlobe;
  // in a worker: the page hands over its canvas, then posts sizes, colours, the pointer and whether the globe is on screen
  if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
    var hg = null;
    root.onmessage = function (e) {
      var m = e.data;
      if (m.t === 'init') {
        // the two files come cold from the host after every deploy (Cloudflare is purged), and the host drops a
        // connection now and then: a failed download is tried again, then reported, so the page can draw the globe
        // itself (until Nov 2026 the worker died silently and the flat map stayed)
        var tries = 0, waits = [500, 1500, 4000];
        var go = function () {
          try {
            if (!root.d3) root.importScripts(m.d3 + (tries ? '&again=' + tries : ''));
            if (!root.ATLAS_GLOBE) root.importScripts(m.land + (tries ? '&again=' + tries : ''));
          } catch (err) {
            if (tries < waits.length) { setTimeout(go, waits[tries++]); return; }
            root.postMessage({ t: 'fail' }); return;
          }
          hg = HomeGlobe(m.canvas, { pts: m.pts, dpr: m.dpr, coarse: m.coarse, tilt: m.tilt, tick: function (k) { k.t = 'tick'; root.postMessage(k); } });
          hg.colours(m.colours); hg.size(m.w, m.h, m.dpr, m.r, m.cx, m.cy, m.q); hg.run(m.run);
          root.postMessage({ t: 'ready' });
          // the years: wanted, never needed (without them the globe goes on turning at 1000 CE)
          var yt = 0, years = function () {
            try { root.importScripts(m.years + (yt ? '&again=' + yt : '')); } catch (err) { if (yt < 2) setTimeout(years, waits[yt++]); return; }
            if (hg.years(root.HOME_YEARS)) root.postMessage({ t: 'years' });
          };
          if (m.years) setTimeout(years, 60);
        };
        go();
      } else if (!hg) return;
      else if (m.t === 'size') hg.size(m.w, m.h, m.dpr, m.r, m.cx, m.cy, m.q);
      else if (m.t === 'colours') hg.colours(m.colours);
      else if (m.t === 'run') hg.run(m.on);
      else if (m.t === 'tilt') hg.tilt(m.d);
      else if (m.t === 'grab') hg.grab(m.on, m.v);
      else if (m.t === 'drag') hg.drag(m.dx, m.dy);
      else if (m.t === 'seek') hg.seek(m.f);
      else if (m.t === 'play') hg.play(m.on);
    };
  }
})(typeof self !== 'undefined' ? self : this);
