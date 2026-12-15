// The Mythology section's relation trees (13 Dec 2026): the trees are inline SVG written by scripts/myth/pantheon-tree.js,
// readable without this script. It adds: a pointer drags the tree inside its box; + and − zoom it; on a tradition's tree a
// figure under the pointer or focus lights its ancestors and descendants (a first tap lights, a second opens the page).
(function () {
  function lineage(svg, id) {
    var up = {}, down = {}, lines = svg.querySelectorAll('.pt-l[data-a]'), on = {}; on[id] = 1;
    var walk = function (start, dir) {
      var stack = [start], seen = {}; seen[start] = 1;
      while (stack.length) { var cur = stack.pop();
        for (var i = 0; i < lines.length; i++) { var a = lines[i].getAttribute('data-a'), b = lines[i].getAttribute('data-b'), from = dir ? a : b, to = dir ? b : a;
          if (from === cur && !seen[to]) { seen[to] = 1; on[to] = 1; stack.push(to); } } }
    };
    walk(id, 1); walk(id, 0);
    return on;
  }
  function light(svg, id) {
    var nodes = svg.querySelectorAll('.pt-p'), lines = svg.querySelectorAll('.pt-l[data-a]');
    if (!id) { svg.classList.remove('pt-hl'); for (var i = 0; i < nodes.length; i++) nodes[i].classList.remove('is-on'); for (var j = 0; j < lines.length; j++) lines[j].classList.remove('is-on'); return; }
    var on = lineage(svg, id); svg.classList.add('pt-hl');
    for (var k = 0; k < nodes.length; k++) nodes[k].classList.toggle('is-on', !!on[nodes[k].getAttribute('data-id')]);
    for (var m = 0; m < lines.length; m++) lines[m].classList.toggle('is-on', !!(on[lines[m].getAttribute('data-a')] && on[lines[m].getAttribute('data-b')]));
  }
  function mount(box) {
    var wrap = box.querySelector('.pt-wrap'), svg = wrap && wrap.querySelector('svg'); if (!svg || box.getAttribute('data-pt-on')) return;
    box.setAttribute('data-pt-on', '1');
    var w0 = +svg.getAttribute('width'), h0 = +svg.getAttribute('height'), z = 1;
    // zoom, for a tree wider than its box
    if (w0 > wrap.clientWidth + 40) {
      var bar = document.createElement('div'); bar.className = 'pt-zoom';
      bar.innerHTML = '<button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="1" aria-label="Zoom in">+</button>';
      box.insertBefore(bar, wrap);
      bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return;
        z = Math.max(0.35, Math.min(1.6, z * (b.getAttribute('data-z') === '1' ? 1.25 : 0.8)));
        svg.setAttribute('width', Math.round(w0 * z)); svg.setAttribute('height', Math.round(h0 * z)); });
    }
    // a mouse drags the tree (touch scrolls the box as it is)
    var drag = null;
    wrap.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; drag = { x: e.clientX, y: e.clientY, l: wrap.scrollLeft, t: wrap.scrollTop, moved: 0 }; });
    window.addEventListener('pointermove', function (e) { if (!drag) return; var dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = 1; wrap.scrollLeft = drag.l - dx; wrap.scrollTop = drag.t - dy; });
    window.addEventListener('pointerup', function () { if (drag && drag.moved) { wrap.setAttribute('data-dragged', '1'); setTimeout(function () { wrap.removeAttribute('data-dragged'); }, 0); } drag = null; });
    wrap.addEventListener('click', function (e) { if (wrap.getAttribute('data-dragged')) { e.preventDefault(); e.stopPropagation(); } }, true);
    if (box.getAttribute('data-pt') !== 'whole') return;
    // the lineage
    var lit = null;
    svg.addEventListener('pointerover', function (e) { if (e.pointerType === 'touch') return; var n = e.target.closest('.pt-p'); light(svg, n ? n.getAttribute('data-id') : null); });
    svg.addEventListener('pointerleave', function () { if (!lit) light(svg, null); });
    svg.addEventListener('focusin', function (e) { var n = e.target.closest('.pt-p'); if (n) light(svg, n.getAttribute('data-id')); });
    svg.addEventListener('click', function (e) {
      var n = e.target.closest('.pt-p'); if (!n) { lit = null; light(svg, null); return; }
      var id = n.getAttribute('data-id');
      if (matchMedia('(hover: none)').matches && lit !== id) { e.preventDefault(); lit = id; light(svg, id); }
    });
  }
  function init() { var boxes = document.querySelectorAll('.pt-box'); for (var i = 0; i < boxes.length; i++) mount(boxes[i]); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.epochPantheon = { light: light, init: init };
})();
