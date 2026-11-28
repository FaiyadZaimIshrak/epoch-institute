// world-turn.js - a world map of two hemispheres (svg.map-globes, written by scripts/build-pages.ps1 MapWorld and
// scripts/tools/make-kind-indexes.js) becomes one globe the reader turns, with the same dots and links. Loaded by
// enc-page.js when "Turn the globe" is first pressed; needs d3-geo (/d3-geo.js) and maps/globe-land.js (ATLAS_GLOBE).
// The dots' places are read back from the picture: the western disc is centred on 115 W at 5000,5000, the eastern on
// 65 E at 15400,5000, both of radius 4900. WorldTurn.mount(svg) returns {turn(lng, lat), view(), back()}.
(function (root) {
  'use strict';
  var D2R = Math.PI / 180, R = 4900, NS = 'http://www.w3.org/2000/svg';
  function inv(x, y) {   // a point of the two-hemisphere picture as [lng, lat]
    var west = x < 10200, X = (x - (west ? 5000 : 15400)) / R, Y = (5000 - y) / R, rho = Math.sqrt(X * X + Y * Y), l0 = west ? -115 : 65;
    if (rho < 1e-9) return [l0, 0];
    if (rho > 1) { X /= rho; Y /= rho; rho = 1; }
    var c = Math.asin(rho), sc = Math.sin(c), lng = l0 + Math.atan2(X * sc, rho * Math.cos(c)) / D2R;
    while (lng > 180) lng -= 360; while (lng < -180) lng += 360;
    return [lng, Math.asin(Math.max(-1, Math.min(1, Y * sc / rho))) / D2R];
  }
  var land = null;
  function landGeo() {   // coasts thinned to about 0.4 of a degree, rings wound as d3 wants them
    if (land) return land;
    var d3 = root.d3, polys = root.ATLAS_GLOBE.rings.map(function (fl) {
      var ring = [], px = 1e9, py = 1e9;
      for (var i = 0; i < fl.length; i += 2) {
        var x = fl[i] / 100, y = fl[i + 1] / 100;
        if (Math.abs(x - px) + Math.abs(y - py) >= 0.4 || i >= fl.length - 2) { ring.push([x, y]); px = x; py = y; }
      }
      if (ring.length < 4) return null;
      if (d3.geoArea({ type: 'Polygon', coordinates: [ring] }) > 2 * Math.PI) ring.reverse();
      return [ring];
    }).filter(Boolean);
    return (land = { type: 'MultiPolygon', coordinates: polys });
  }
  function el(name, cls) { var e = document.createElementNS(NS, name); if (cls) e.setAttribute('class', cls); return e; }

  function mount(svg) {
    var d3 = root.d3, before = { html: svg.innerHTML, vb: svg.getAttribute('viewBox'), label: svg.getAttribute('aria-label'), tab: svg.getAttribute('tabindex') };
    var proj = d3.geoOrthographic().scale(R).translate([5000, 5000]).clipAngle(90), path = d3.geoPath(proj);
    if (path.digits) path.digits(0);
    // the dots (zero-length strokes, one path per class) and the circles (bubbles, some inside links)
    var dots = [], circles = [], sx = 0, sy = 0, sz = 0;
    function seen(ll) { var la = ll[1] * D2R, lo = ll[0] * D2R, c = Math.cos(la); sx += c * Math.cos(lo); sy += c * Math.sin(lo); sz += Math.sin(la); }
    [].forEach.call(svg.querySelectorAll('path[d]'), function (p) {
      var d = p.getAttribute('d'); if (!/^(M-?\d+ -?\d+h0)+$/.test(d)) return;
      var pts = [], re = /M(-?\d+) (-?\d+)h0/g, m; while ((m = re.exec(d))) { var ll = inv(+m[1], +m[2]); pts.push(ll); seen(ll); }
      dots.push({ el: p, pts: pts });
    });
    [].forEach.call(svg.querySelectorAll('circle[cx]'), function (c) {
      var ll = inv(+c.getAttribute('cx'), +c.getAttribute('cy')), a = c.parentNode && c.parentNode.nodeName.toLowerCase() === 'a' ? c.parentNode : c; seen(ll);
      circles.push({ el: c, hide: a, ll: ll });
    });
    [].forEach.call(svg.querySelectorAll('image'), function (im) { im.parentNode.removeChild(im); });
    var sphere = el('circle', 'map-sphere'), grat = el('path', 'map-grat'), ground = el('path', 'map-land');
    sphere.setAttribute('cx', 5000); sphere.setAttribute('cy', 5000); sphere.setAttribute('r', R);
    svg.insertBefore(ground, svg.firstChild); svg.insertBefore(grat, ground); svg.insertBefore(sphere, grat);
    svg.setAttribute('viewBox', '-60 -60 10120 10120'); svg.classList.add('is-turning'); svg.setAttribute('tabindex', '0');
    if (before.label) svg.setAttribute('aria-label', before.label.replace(/^The world as two globes/, 'The world as one globe that turns (drag it, or use the arrow keys)'));
    var graticule = d3.geoGraticule().step([30, 30])(), geo = landGeo();
    // it opens on the middle of its dots, a little north of the equator at most
    var lng = 20, lat = 20, n = Math.sqrt(sx * sx + sy * sy + sz * sz);
    if (n > 1e-6 && Math.sqrt(sx * sx + sy * sy) / n > 0.05) { lng = Math.atan2(sy, sx) / D2R; lat = Math.max(-25, Math.min(40, Math.asin(sz / n) / D2R)); }
    var queued = false, alive = true;
    function draw() {
      queued = false; if (!alive) return;
      proj.rotate([-lng, -lat, 0]);
      grat.setAttribute('d', path(graticule) || ''); ground.setAttribute('d', path(geo) || '');
      var cl = lng * D2R, cp = lat * D2R, ax = Math.cos(cp) * Math.cos(cl), ay = Math.cos(cp) * Math.sin(cl), az = Math.sin(cp);
      function front(ll) { var la = ll[1] * D2R, lo = ll[0] * D2R, c = Math.cos(la); return c * Math.cos(lo) * ax + c * Math.sin(lo) * ay + Math.sin(la) * az > 0.02; }
      dots.forEach(function (o) {
        var s = '';
        for (var i = 0; i < o.pts.length; i++) { if (!front(o.pts[i])) continue; var q = proj(o.pts[i]); if (q) s += 'M' + Math.round(q[0]) + ' ' + Math.round(q[1]) + 'h0'; }
        o.el.setAttribute('d', s || 'M0 0'); o.el.style.display = s ? '' : 'none';
      });
      circles.forEach(function (o) {
        var q = front(o.ll) ? proj(o.ll) : null;
        if (!q) { o.hide.style.display = 'none'; return; }
        o.hide.style.display = ''; o.el.setAttribute('cx', Math.round(q[0])); o.el.setAttribute('cy', Math.round(q[1]));
      });
    }
    function ask() { if (!queued) { queued = true; (root.requestAnimationFrame || setTimeout)(draw); } }
    function turn(lo, la) {
      if (!isFinite(lo) || !isFinite(la)) return;
      lng = ((lo + 540) % 360) - 180; lat = Math.max(-80, Math.min(80, la)); ask();
    }
    // drag: a finger turns it sideways only (up and down stays the page's scroll), a mouse both ways
    var drag = null, moved = false;
    function down(ev) { if (ev.button) return; drag = { x: ev.clientX, y: ev.clientY, lng: lng, lat: lat, id: ev.pointerId, touch: ev.pointerType === 'touch' }; moved = false; }
    function move(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var w = svg.getBoundingClientRect().width || 300, k = 180 / w, dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!moved) { moved = true; svg.classList.add('is-dragging'); try { svg.setPointerCapture(drag.id); } catch (e) {} }
      turn(drag.lng - dx * k, drag.touch ? drag.lat : drag.lat + dy * k);
    }
    function up(ev) { if (!drag || (ev && ev.pointerId !== drag.id)) return; drag = null; svg.classList.remove('is-dragging'); }
    function click(ev) { if (moved) { ev.preventDefault(); ev.stopPropagation(); moved = false; } }   // a drag that ends on a link opens nothing
    function key(ev) {
      var k = ev.key, st = ev.shiftKey ? 45 : 15;
      if (k === 'ArrowLeft') turn(lng - st, lat); else if (k === 'ArrowRight') turn(lng + st, lat);
      else if (k === 'ArrowUp') turn(lng, lat + st); else if (k === 'ArrowDown') turn(lng, lat - st); else return;
      ev.preventDefault();
    }
    svg.addEventListener('pointerdown', down); svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('click', click, true); svg.addEventListener('keydown', key);
    draw();
    return {
      turn: turn,
      by: function (dl) { turn(lng + dl, lat); },
      view: function () { return { lng: lng, lat: lat, dots: dots.reduce(function (s, o) { return s + o.pts.length; }, 0) + circles.length }; },
      back: function () {
        alive = false;
        svg.removeEventListener('pointerdown', down); svg.removeEventListener('pointermove', move);
        svg.removeEventListener('pointerup', up); svg.removeEventListener('pointercancel', up);
        svg.removeEventListener('click', click, true); svg.removeEventListener('keydown', key);
        svg.innerHTML = before.html; svg.setAttribute('viewBox', before.vb); svg.classList.remove('is-turning', 'is-dragging');
        if (before.label) svg.setAttribute('aria-label', before.label);
        if (before.tab === null) svg.removeAttribute('tabindex'); else svg.setAttribute('tabindex', before.tab);
      }
    };
  }
  root.WorldTurn = { mount: mount, inv: inv };
})(window);
