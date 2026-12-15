// The Mythology section's relation trees (13 Dec 2026). Read by generator.html (after scripts/myth/deities.js) and by
// Node (module.exports), so a god's page and a tradition's page draw from one implementation.
//   PT.ego(name)            a god's own branch: parents (by version), the god with consorts and siblings, children
//   PT.whole(tradition, n)  a tradition's genealogy: its n best-connected figures by generation, primordials at the left
//   PT.ties(name)           the god's other ties (identified with, rival, companion …) for a list under the tree
//   PT.all(name)            every relation of the god with its version and the source's words, for "All relations"
// The relations are the writers' (DEITY_RELATIONS, each with the article's own words); a tie stated on either figure's
// page counts for both. A version other than the figure's first is drawn dashed and named ("after Homer"): nothing is
// merged into one genealogy.
(function (root) {
  var G = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  // a version may carry a marker that keeps a namesake apart ("not the Trojan king"): the tree reads it, readers never see it
  var shown = function (v) { return String(v || '').replace(/[;,]?\s*\(?\bnot the [^);]*\)?/gi, '').replace(/^[\s;,]+|[\s;,]+$/g, ''); };
  var fold = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^(the|a|an) /i, '').toLowerCase().trim(); };
  var slugOf = function (e) { return e.slug || root.toSlug(e.name); };
  var INV = { parent: 'child', child: 'parent', spouse: 'spouse', sibling: 'sibling', 'created-by': 'created', created: 'created-by', 'born-from': 'source-of', 'identified-with': 'identified-with', 'aspect-of': 'has-aspect', rival: 'rival', 'servant-of': 'served-by', companion: 'companion' };
  function graph() {
    if (G) return G;
    var D = root.DEITIES || [], R = root.DEITY_RELATIONS || {}, bySlug = {}, byName = {};
    D.forEach(function (e) { var s = slugOf(e); bySlug[s] = e; byName[e.name] = e; });
    var nodes = {}, rel = {}, seen = {};
    function node(slug, text, trad) {
      var id = slug || ('n:' + fold(text)), e = slug && bySlug[slug];
      if (!nodes[id]) nodes[id] = { id: id, name: e ? e.name : text, url: e ? '/god/' + slugOf(e) : '', trad: e ? e.tradition : trad, ed: 0 };
      return nodes[id];
    }
    function add(a, b, r, v, q, own) {
      var k = a.id + '|' + b.id + '|' + r + '|' + v; if (seen[k]) return; seen[k] = 1;
      (rel[a.id] = rel[a.id] || []).push({ o: b.id, r: r, v: v, q: q, own: own });
    }
    Object.keys(R).forEach(function (name) {
      var e = byName[name]; if (!e) return; var me = node(slugOf(e), name, e.tradition);
      R[name].forEach(function (x) {
        var o = node(x.s || '', x.o, e.tradition); if (o === me) return;
        add(me, o, x.r, x.v || '', x.q, 1);
        add(o, me, INV[x.r] || x.r, x.v || '', x.q, 0);
      });
    });
    // a child's first version: the version of the first parent its own page names (else the first any page names)
    var mainV = {};
    Object.keys(rel).forEach(function (id) {
      var ps = rel[id].filter(function (x) { return x.r === 'parent' || x.r === 'born-from' || x.r === 'created-by'; });
      var own = ps.filter(function (x) { return x.own; }); mainV[id] = ((own[0] || ps[0]) || { v: '' }).v;
    });
    G = { nodes: nodes, rel: rel, mainV: mainV, bySlug: bySlug, byName: byName };
    return G;
  }
  // a tie of a second account: it names an account, and the figure's first account is another (a tie that names none is no second account)
  function isAlt(v, main) { return !!(v && main && v !== main); }
  function relOf(id, kinds) { var g = graph(); return (g.rel[id] || []).filter(function (x) { return kinds.indexOf(x.r) >= 0; }); }
  function idOf(name) { var g = graph(), e = g.byName[name]; return e ? slugOf(e) : null; }
  function uniq(list) { var s = {}, out = []; list.slice().sort(function (a, b) { return b.own - a.own; }).forEach(function (x) { if (!s[x.o]) { s[x.o] = 1; out.push(x); } }); return out; }
  var W = 168, H = 30, GAP = 8, COL = 230, TOP = 34;
  function box(n, x, y, cls, extra) {
    var label = n.name.length > 22 ? n.name.slice(0, 21) + '…' : n.name;
    var inner = '<rect x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '" rx="6"/><text class="pt-n" x="' + (x + 10) + '" y="' + (y + 19) + '">' + esc(label) + '</text>' + (extra || '');
    var title = '<title>' + esc(n.name) + '</title>';
    return n.url ? '<a class="pt-p' + (cls ? ' ' + cls : '') + '" href="' + n.url + '" data-id="' + esc(n.id) + '">' + title + inner + '</a>'
      : '<g class="pt-p pt-x' + (cls ? ' ' + cls : '') + '" data-id="' + esc(n.id) + '">' + title + inner + '</g>';
  }
  function curve(x1, y1, x2, y2, alt, kind) {
    var mx = (x1 + x2) / 2;
    return '<path class="pt-l' + (alt ? ' pt-alt' : '') + (kind ? ' pt-' + kind : '') + '" d="M' + x1 + ' ' + y1 + 'C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + x2 + ' ' + y2 + '"/>';
  }
  function head(x, t) { return '<text class="pt-h" x="' + x + '" y="18">' + esc(t) + '</text>'; }
  // a god's own branch
  function ego(name) {
    var g = graph(), id = idOf(name); if (!id || !g.rel[id]) return '';
    var me = g.nodes[id], mv = g.mainV[id];
    var parents = uniq(relOf(id, ['parent', 'born-from', 'created-by'])), spouses = uniq(relOf(id, ['spouse'])), sibs = uniq(relOf(id, ['sibling'])), kids = uniq(relOf(id, ['child', 'created', 'source-of']));
    if (!parents.length && !spouses.length && !sibs.length && !kids.length) return '';
    var MAXK = 30, more = kids.length > MAXK ? kids.length - MAXK : 0; kids = kids.slice(0, MAXK);
    var cols = [], x = 0, parts = [], lines = [];
    var xP = parents.length ? 0 : -1, xC = parents.length ? COL : 0, xK = xC + COL;
    // parents, grouped by version (the first version first)
    var vs = []; parents.forEach(function (p) { if (vs.indexOf(p.v) < 0) vs.push(p.v); });
    vs.sort(function (a, b) { return (a === mv ? -1 : 0) - (b === mv ? -1 : 0); });
    var y = TOP, pY = [];
    if (parents.length) parts.push(head(xP, 'Parents'));
    vs.forEach(function (v, vi) {
      if (vs.length > 1 || v) { parts.push('<text class="pt-v" x="' + xP + '" y="' + (y + 11) + '">' + esc(shown(v) ? 'after ' + shown(v) : 'other accounts') + '</text>'); y += 16; }
      parents.filter(function (p) { return p.v === v; }).forEach(function (p) {
        var n = g.nodes[p.o], tag = p.r === 'born-from' ? 'born from' : p.r === 'created-by' ? 'made by' : '';
        parts.push(box(n, xP, y, (vi && isAlt(v, mv)) ? 'pt-dim' : '', tag ? '<text class="pt-d" x="' + (xP + W - 8) + '" y="' + (y + 19) + '" text-anchor="end">' + tag + '</text>' : ''));
        pY.push([y + H / 2, isAlt(v, mv) && vs.length > 1, p.r]); y += H + GAP;
      });
      y += 6;
    });
    var hP = y;
    // the god, then consorts, then siblings
    y = TOP; parts.push(head(xC, me.name.length > 24 ? 'This figure' : me.name));
    var meY = y; parts.push(box(me, xC, y, 'pt-me')); y += H + GAP;
    if (spouses.length) {
      parts.push('<text class="pt-v" x="' + xC + '" y="' + (y + 11) + '">consorts</text>'); y += 16;
      spouses.forEach(function (s) { parts.push(box(g.nodes[s.o], xC, y, 'pt-sp')); lines.push('<path class="pt-w" d="M' + (xC - 6) + ' ' + (meY + H / 2) + 'V' + (y + H / 2) + 'H' + xC + '"/>'); y += H + GAP; });
    }
    if (sibs.length) {
      y += 6; parts.push('<text class="pt-v" x="' + xC + '" y="' + (y + 11) + '">siblings</text>'); y += 16;
      sibs.slice(0, 20).forEach(function (s) { parts.push(box(g.nodes[s.o], xC, y, 'pt-sib')); y += H + GAP; });
      if (sibs.length > 20) { parts.push('<text class="pt-d" x="' + xC + '" y="' + (y + 12) + '">and ' + (sibs.length - 20) + ' more</text>'); y += 20; }
    }
    var hC = y;
    pY.forEach(function (p) { lines.push(curve(xP + W, p[0], xC, meY + H / 2, p[1], p[2] === 'parent' ? '' : 'made')); });
    // children
    y = TOP;
    if (kids.length) {
      parts.push(head(xK, 'Children'));
      kids.forEach(function (k) {
        var alt = isAlt(k.v, g.mainV[k.o]) && (g.rel[k.o] || []).some(function (x) { return x.r === 'parent' && x.v !== k.v; });
        parts.push(box(g.nodes[k.o], xK, y, alt ? 'pt-dim' : '')); lines.push(curve(xC + W, meY + H / 2, xK, y + H / 2, alt, k.r === 'child' ? '' : 'made')); y += H + GAP;
      });
      if (more) { parts.push('<text class="pt-d" x="' + xK + '" y="' + (y + 12) + '">and ' + more + ' more, in the list below</text>'); y += 20; }
    }
    var hK = y, width = (kids.length ? xK : xC) + W + 2, height = Math.max(hP, hC, hK) + 4;
    return '<svg class="pt-svg" viewBox="-8 0 ' + (width + 16) + ' ' + height + '" width="' + (width + 16) + '" height="' + height + '" role="group" aria-label="' + esc('Relations of ' + me.name) + '">' + lines.join('') + parts.join('') + '</svg>';
  }
  // a tradition's genealogy: the figures with pages that have parent ties, the best connected first, laid out by generation
  function whole(trad, max) {
    var g = graph(); max = max || 90;
    var ids = Object.keys(g.nodes).filter(function (id) { var n = g.nodes[id]; return n.url && n.trad === trad && relOf(id, ['parent', 'child']).length; });
    var deg = {}; ids.forEach(function (id) { deg[id] = (g.rel[id] || []).length; });
    ids.sort(function (a, b) { return deg[b] - deg[a] || g.nodes[a].name.localeCompare(g.nodes[b].name); });
    var keep = {}; ids.slice(0, max).forEach(function (id) { keep[id] = 1; });
    var parentsOf = {}; Object.keys(keep).forEach(function (id) {
      parentsOf[id] = uniq(relOf(id, ['parent'])).filter(function (p) { return keep[p.o]; }).map(function (p) { return { o: p.o, alt: isAlt(p.v, g.mainV[id]) }; });
    });
    var depth = {}; Object.keys(keep).forEach(function (id) { depth[id] = 0; });
    for (var it = 0; it < 30; it++) { var ch = 0; Object.keys(keep).forEach(function (id) { parentsOf[id].forEach(function (p) { if (p.alt) return; if (depth[p.o] + 1 > depth[id] && depth[p.o] < 20) { depth[id] = depth[p.o] + 1; ch = 1; } }); }); if (!ch) break; }
    var cols = []; Object.keys(keep).forEach(function (id) { (cols[depth[id]] = cols[depth[id]] || []).push(id); });
    cols = cols.filter(Boolean);
    var pos = {};
    cols.forEach(function (c, ci) { c.sort(function (a, b) { return g.nodes[a].name.localeCompare(g.nodes[b].name); }); c.forEach(function (id, i) { pos[id] = { c: ci, i: i }; }); });
    // order each column by the mean place of its parents (three passes)
    for (var pass = 0; pass < 3; pass++) cols.forEach(function (c, ci) {
      if (!ci) return;
      var bc = {}; c.forEach(function (id) { var ps = parentsOf[id].filter(function (p) { return pos[p.o] && pos[p.o].c < ci; }); bc[id] = ps.length ? ps.reduce(function (s, p) { return s + pos[p.o].i; }, 0) / ps.length : 1e3; });
      c.sort(function (a, b) { return bc[a] - bc[b] || g.nodes[a].name.localeCompare(g.nodes[b].name); }); c.forEach(function (id, i) { pos[id].i = i; });
    });
    var tallest = Math.max.apply(null, cols.map(function (c) { return c.length; }));
    var colH = tallest * (H + GAP);
    var parts = [], lines = [], xy = {};
    cols.forEach(function (c, ci) {
      var off = TOP + (colH - c.length * (H + GAP)) / 2;
      c.forEach(function (id, i) { xy[id] = [ci * COL, off + i * (H + GAP)]; parts.push(box(g.nodes[id], xy[id][0], xy[id][1], '')); });
    });
    Object.keys(keep).forEach(function (id) { parentsOf[id].forEach(function (p) { var a = xy[p.o], b = xy[id]; if (!a || !b || a[0] >= b[0]) return; lines.push(curve(a[0] + W, a[1] + H / 2, b[0], b[1] + H / 2, p.alt, '').replace('<path ', '<path data-a="' + esc(p.o) + '" data-b="' + esc(id) + '" ')); }); });
    if (!parts.length) return '';
    var width = (cols.length - 1) * COL + W + 2, height = TOP + colH + 4;
    var heads = cols.map(function (c, ci) { return head(ci * COL, ci === 0 ? 'Eldest' : 'Generation ' + (ci + 1)); }).join('');
    return '<svg class="pt-svg pt-whole" viewBox="-8 0 ' + (width + 16) + ' ' + height + '" width="' + (width + 16) + '" height="' + height + '" role="group" aria-label="Family tree">' + heads + lines.join('') + parts.join('') + '</svg>';
  }
  var TIE = { 'identified-with': 'Identified with', 'has-aspect': 'Has the aspect', 'aspect-of': 'An aspect of', rival: 'Rival of', companion: 'Companion of', 'servant-of': 'Served', 'served-by': 'Served by' };
  function ties(name) {
    var g = graph(), id = idOf(name); if (!id) return [];
    return uniq((g.rel[id] || []).filter(function (x) { return TIE[x.r]; })).map(function (x) { return { label: TIE[x.r], n: g.nodes[x.o], v: shown(x.v) }; });
  }
  var WORD = { parent: 'Parent', child: 'Child', spouse: 'Consort', sibling: 'Sibling', 'created-by': 'Made by', created: 'Made', 'born-from': 'Born from', 'source-of': 'Gave birth to', 'identified-with': 'Identified with', 'aspect-of': 'An aspect of', 'has-aspect': 'Has the aspect', rival: 'Rival', 'servant-of': 'Served', 'served-by': 'Served by', companion: 'Companion' };
  function all(name) {
    var g = graph(), id = idOf(name); if (!id) return [];
    return (g.rel[id] || []).filter(function (x) { return x.own; }).map(function (x) { return { word: WORD[x.r] || x.r, n: g.nodes[x.o], v: shown(x.v), q: x.q }; });
  }
  // the figures of a tradition with pages, by rank, for the tradition's list
  function figures(trad) { return (root.DEITIES || []).filter(function (e) { return e.tradition === trad; }); }
  var PT = { ego: ego, whole: whole, ties: ties, all: all, figures: figures, graph: graph, reset: function () { G = null; } };
  root.PT = PT;
  if (typeof module !== 'undefined') module.exports = PT;
})(typeof window !== 'undefined' ? window : globalThis);
