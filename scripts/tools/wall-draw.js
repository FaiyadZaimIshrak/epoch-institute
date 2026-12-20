// The drawn motifs of the torchlit wall (scripts/tools/make-wall.js): line drawings made in code, each in pixels at its
// natural size, y downwards. A drawing returns { s: Pen (lines), f: Pen (filled shapes, optional), sw: line width }.
'use strict';
var TAU = Math.PI * 2;
function Pen() { this.c = []; }
Pen.prototype.M = function (x, y) { this.c.push(['M', x, y]); return this; };
Pen.prototype.L = function (x, y) { this.c.push(['L', x, y]); return this; };
Pen.prototype.Q = function (a, b, x, y) { this.c.push(['Q', a, b, x, y]); return this; };
Pen.prototype.C = function (a, b, c, d, x, y) { this.c.push(['C', a, b, c, d, x, y]); return this; };
Pen.prototype.Z = function () { this.c.push(['Z']); return this; };
Pen.prototype.line = function (a, b, c, d) { return this.M(a, b).L(c, d); };
Pen.prototype.poly = function (pts, close) { for (var i = 0; i < pts.length; i++) this[i ? 'L' : 'M'](pts[i][0], pts[i][1]); if (close) this.Z(); return this; };
Pen.prototype.rect = function (x, y, w, h) { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true); };
// an arc of a circle from angle a0 to a1 (radians; 0 points right, angles grow clockwise on the screen)
Pen.prototype.arc = function (cx, cy, r, a0, a1, cont) { return this.earc(cx, cy, r, r, a0, a1, cont); };
Pen.prototype.earc = function (cx, cy, rx, ry, a0, a1, cont) {
  var n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 2) - 1e-9)), d = (a1 - a0) / n, k = 4 / 3 * Math.tan(d / 4), a = a0;
  this[cont ? 'L' : 'M'](cx + rx * Math.cos(a), cy + ry * Math.sin(a));
  for (var i = 0; i < n; i++, a += d) {
    var c0 = Math.cos(a), s0 = Math.sin(a), c1 = Math.cos(a + d), s1 = Math.sin(a + d);
    this.C(cx + rx * (c0 - k * s0), cy + ry * (s0 + k * c0), cx + rx * (c1 + k * s1), cy + ry * (s1 - k * c1), cx + rx * c1, cy + ry * s1);
  }
  return this;
};
Pen.prototype.circle = function (cx, cy, r) { return this.arc(cx, cy, r, 0, TAU).Z(); };
Pen.prototype.ellipse = function (cx, cy, rx, ry) { return this.earc(cx, cy, rx, ry, 0, TAU).Z(); };
// a round arch: up the left jamb, over, down the right jamb
Pen.prototype.arch = function (x, base, w, h) { var r = w / 2; return this.M(x, base).L(x, base - h + r).arc(x + r, base - h + r, r, Math.PI, TAU, true).L(x + w, base); };
// turn every point about (cx, cy) by a radians
Pen.prototype.turn = function (cx, cy, a) {
  var c = Math.cos(a), s = Math.sin(a);
  this.c.forEach(function (k) { for (var i = 1; i < k.length; i += 2) { var x = k[i] - cx, y = k[i + 1] - cy; k[i] = cx + x * c - y * s; k[i + 1] = cy + x * s + y * c; } });
  return this;
};
Pen.prototype.add = function (p) { this.c = this.c.concat(p.c); return this; };
function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

var D = {};

// three spirals that run into one another, as on the stones of Newgrange
D.spiral = function () {
  var s = new Pen(), R = 30, T = 2.75 * TAU, i, a, c = [];
  for (i = 0; i < 3; i++) { var ca = -Math.PI / 2 + i * TAU / 3; c.push([70 + Math.cos(ca) * R * 1.1547, 74 + Math.sin(ca) * R * 1.1547]); }
  for (i = 0; i < 3; i++) {                       // each spiral ends where it meets the next one
    var n = c[(i + 1) % 3], end = Math.atan2(n[1] - c[i][1], n[0] - c[i][0]), first = true;
    for (a = 0.5; a <= T + 0.001; a += 0.2) { var rr = R * a / T, an = end - (T - a); s[first ? 'M' : 'L'](c[i][0] + Math.cos(an) * rr, c[i][1] + Math.sin(an) * rr); first = false; }
    s.L(c[i][0] + Math.cos(end) * R, c[i][1] + Math.sin(end) * R);
  }
  return { s: s, sw: 2.4 };
};

// the classical labyrinth of seven circuits, drawn from its seed: a cross, four angles and four dots
D.labyrinth = function () {
  var s = new Pen(), u = 8, ox = 62, oy = 84, H = Math.PI;
  function X(x) { return ox + x * u; } function Y(y) { return oy + y * u; }
  s.line(X(0), Y(-2), X(0), Y(2)).line(X(-2), Y(0), X(2), Y(0));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { s.M(X(q[0]), Y(2 * q[1])).L(X(q[0]), Y(q[1])).L(X(2 * q[0]), Y(q[1])); });
  var k;
  // each wall leaves a point on the left, goes over the top and comes down to the next free point on the right
  for (k = 0; k < 8; k++) {
    var top = 0.5 + k;                                         // radius of the half circle over the top, about (0.5, -2)
    if (k <= 2) s.M(X(0.5 - top), Y(-2));
    else if (k <= 6) s.arc(X(-2), Y(-2), (k - 2) * u, H / 2, H);
    else { s.arc(X(-2), Y(2), u, 0, H / 2); s.arc(X(-2), Y(-2), 5 * u, H / 2, H, true); }
    s.arc(X(0.5), Y(-2), top * u, H, 2 * H, true);
    if (k >= 2) s.arc(X(2), Y(-2), (k - 1) * u, 0, H / 2, true);
    if (k === 6) s.arc(X(2), Y(2), u, H / 2, H, true);
    if (k === 7) s.arc(X(2), Y(2), 2 * u, H / 2, H, true);
  }
  return { s: s, sw: 2.2 };
};

// a quipu: a main cord, hanging cords and their knots
D.quipu = function () {
  var s = new Pen(), f = new Pen(), r = rng(7), i, n = 13;
  s.M(6, 14).Q(75, 26, 144, 12);
  for (i = 0; i < n; i++) {
    var t = (i + 0.5) / n, x = 10 + t * 130, y0 = (1 - t) * (1 - t) * 14 + 2 * t * (1 - t) * 26 + t * t * 12, len = 46 + r() * 52, sway = (r() - 0.5) * 10;
    s.M(x, y0).Q(x + sway * 0.3, y0 + len * 0.5, x + sway, y0 + len);
    var knots = 1 + Math.floor(r() * 4), k;
    for (k = 0; k < knots; k++) { var q = 0.25 + (k + r() * 0.6) * (0.62 / knots), kx = x + sway * q * q, ky = y0 + len * q; f.ellipse(kx, ky, 2.4, 1.7); }
    if (i % 4 === 1) { s.M(x + sway * 0.16, y0 + len * 0.4).Q(x + 9, y0 + len * 0.62, x + 11 + sway, y0 + len * 0.92); f.ellipse(x + 9.4, y0 + len * 0.7, 2.2, 1.6); }
  }
  return { s: s, f: f, sw: 1.7 };
};

// an abacus: two beads above the beam and five below on each rod
D.abacus = function () {
  var s = new Pen(), f = new Pen(), r = rng(21), i, j;
  s.rect(4, 4, 142, 84); s.rect(8, 8, 134, 76); s.line(8, 32, 142, 32).line(8, 36, 142, 36);
  for (i = 0; i < 9; i++) {
    var x = 20 + i * 13.8, up = Math.floor(r() * 3), dn = Math.floor(r() * 6);
    s.line(x, 8, x, 32).line(x, 36, x, 84);
    for (j = 0; j < 2; j++) { var y = j < 2 - up ? 11.6 + j * 7.2 : 28.4 - (1 - j) * 7.2; f.ellipse(x, y, 5.4, 3.2); }
    for (j = 0; j < 5; j++) { var y2 = j < dn ? 39.6 + j * 7.2 : 80.4 - (4 - j) * 7.2; f.ellipse(x, y2, 5.4, 3.2); }
  }
  return { s: s, f: f, sw: 1.6 };
};

// an armillary sphere: rings for the circles of the sky about a small Earth
D.armillary = function () {
  var s = new Pen(), f = new Pen(), cx = 62, cy = 58, R = 50;
  s.circle(cx, cy, R); s.circle(cx, cy, R - 4);
  s.ellipse(cx, cy, R - 4, 13);
  s.add(new Pen().ellipse(cx, cy, R - 4, 16).turn(cx, cy, -0.41));
  s.ellipse(cx, cy, 17, R - 4);
  s.ellipse(cx, cy, R * 0.42, 5);
  s.add(new Pen().line(cx, cy - R - 9, cx, cy + R + 4).turn(cx, cy, 0.41));
  f.circle(cx, cy, 6);
  s.M(cx, cy + R).L(cx, cy + R + 12); s.M(cx - 22, cy + R + 22).Q(cx - 20, cy + R + 12, cx, cy + R + 12).Q(cx + 20, cy + R + 12, cx + 22, cy + R + 22).Z();
  return { s: s, f: f, sw: 1.7 };
};

// an astrolabe: the limb with its scale, the pierced rete with its ring of the ecliptic, the rule across
D.astrolabe = function () {
  var s = new Pen(), f = new Pen(), cx = 60, cy = 74, R = 52, i;
  s.circle(cx, cy, R); s.circle(cx, cy, R - 7);
  for (i = 0; i < 72; i++) { var a = i * TAU / 72, r0 = R - (i % 6 ? 3.4 : 7); s.line(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * R, cy + Math.sin(a) * R); }
  s.M(cx - 9, cy - R + 1).Q(cx - 7, cy - R - 12, cx, cy - R - 13).Q(cx + 7, cy - R - 12, cx + 9, cy - R + 1); s.circle(cx, cy - R - 19, 6);
  s.circle(cx, cy + 12, 27); s.circle(cx, cy + 12, 23.5);                      // the ecliptic, off the centre
  s.arc(cx, cy, 20, Math.PI * 1.08, Math.PI * 1.92); s.arc(cx, cy - 46, 62, Math.PI * 0.3, Math.PI * 0.7);
  [[-30, -22, -8], [26, -30, 7], [-36, 8, -5], [35, 12, 6], [-14, 34, -4], [20, 36, 5]].forEach(function (p) { s.M(cx + p[0], cy + p[1]).Q(cx + p[0] + p[2], cy + p[1] - 6, cx + p[0] + p[2] * 1.6, cy + p[1] + 3); });
  s.add(new Pen().rect(cx - R + 5, cy - 2.4, 2 * R - 10, 4.8).turn(cx, cy, -0.52));
  f.circle(cx, cy, 3.4);
  return { s: s, f: f, sw: 1.5 };
};

// toothed wheels in mesh
function gear(s, cx, cy, r, n, ph, spokes) {
  var i, a, d = TAU / n, h = Math.min(4.2, r * 0.2);
  for (i = 0; i < n; i++) {
    a = ph + i * d;
    var p = [[r, a], [r + h, a + d * 0.16], [r + h, a + d * 0.42], [r, a + d * 0.58]];
    p.forEach(function (q, j) { s[i === 0 && j === 0 ? 'M' : 'L'](cx + Math.cos(q[1]) * q[0], cy + Math.sin(q[1]) * q[0]); });
  }
  s.Z(); s.circle(cx, cy, Math.max(2.4, r * 0.16));
  if (spokes) { s.circle(cx, cy, r - 5.5); for (i = 0; i < spokes; i++) { a = ph + i * TAU / spokes; s.line(cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.16, cx + Math.cos(a) * (r - 5.5), cy + Math.sin(a) * (r - 5.5)); } }
}
D.gears = function () {
  var s = new Pen();
  gear(s, 52, 58, 40, 36, 0, 4); gear(s, 108.6, 37, 16, 14, 0.36, 0); gear(s, 117, 82, 24.4, 22, 0.1, 4);
  return { s: s, sw: 1.5 };
};

// a sundial: the shadow of the gnomon falls on the hour-lines
D.sundial = function () {
  var s = new Pen(), f = new Pen(), cx = 66, cy = 16, R = 58, i;
  s.line(cx - R - 4, cy, cx + R + 4, cy); s.arc(cx, cy, R, 0, Math.PI); s.arc(cx, cy, R - 9, 0, Math.PI);
  for (i = 1; i < 12; i++) { var a = i * Math.PI / 12; s.line(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, cx + Math.cos(a) * (R - 9), cy + Math.sin(a) * (R - 9)); }
  f.poly([[cx - 2.2, cy - 10], [cx + 2.2, cy - 10], [cx + 2.2, cy + 5], [cx - 2.2, cy + 5]], true);
  f.poly([[cx, cy + 4], [cx + 31, cy + 36], [cx + 28.6, cy + 38.2]], true);
  return { s: s, f: f, sw: 1.6 };
};

// a compass rose of sixteen winds
D.rose = function () {
  var s = new Pen(), f = new Pen(), cx = 64, cy = 68, i;
  s.circle(cx, cy, 44); s.circle(cx, cy, 40);
  for (i = 0; i < 32; i++) { var t = i * TAU / 32; s.line(cx + Math.cos(t) * 40, cy + Math.sin(t) * 40, cx + Math.cos(t) * (i % 2 ? 37 : 34), cy + Math.sin(t) * (i % 2 ? 37 : 34)); }
  function point(a, len, wid) {
    var tx = cx + Math.cos(a) * len, ty = cy + Math.sin(a) * len, l = [cx + Math.cos(a - Math.PI / 2) * wid, cy + Math.sin(a - Math.PI / 2) * wid], r = [cx + Math.cos(a + Math.PI / 2) * wid, cy + Math.sin(a + Math.PI / 2) * wid];
    var m = [cx + Math.cos(a) * wid * 1.1, cy + Math.sin(a) * wid * 1.1];
    s.poly([[cx, cy], l, [tx, ty], r], true); f.poly([[cx, cy], m, [tx, ty], l], true);
  }
  for (i = 0; i < 8; i++) point(-Math.PI / 2 + Math.PI / 8 + i * TAU / 8, 25, 4.2);
  for (i = 0; i < 4; i++) point(-Math.PI / 4 + i * TAU / 4, 38, 6.4);
  for (i = 0; i < 4; i++) point(-Math.PI / 2 + i * TAU / 4, i === 0 ? 62 : 52, 8);
  return { s: s, f: f, sw: 1.4 };
};

// a spoked wheel
D.wheel = function () {
  var s = new Pen(), cx = 56, cy = 56, i;
  s.circle(cx, cy, 52); s.circle(cx, cy, 44); s.circle(cx, cy, 10); s.circle(cx, cy, 4.5);
  for (i = 0; i < 8; i++) { var a = i * TAU / 8 + 0.2, n = a + Math.PI / 2, w = 2.2; s.M(cx + Math.cos(a) * 10 + Math.cos(n) * w, cy + Math.sin(a) * 10 + Math.sin(n) * w).L(cx + Math.cos(a) * 44 + Math.cos(n) * w, cy + Math.sin(a) * 44 + Math.sin(n) * w); s.M(cx + Math.cos(a) * 10 - Math.cos(n) * w, cy + Math.sin(a) * 10 - Math.sin(n) * w).L(cx + Math.cos(a) * 44 - Math.cos(n) * w, cy + Math.sin(a) * 44 - Math.sin(n) * w); }
  for (i = 0; i < 4; i++) { var b = i * TAU / 4 + 0.6; s.line(cx + Math.cos(b) * 44, cy + Math.sin(b) * 44, cx + Math.cos(b) * 52, cy + Math.sin(b) * 52); }
  return { s: s, sw: 1.7 };
};

// a ziggurat: terraces of brick, three stairways meeting at a gate, a shrine on top
D.ziggurat = function () {
  // three battered terraces, one stair up the middle, a shrine on the top
  var s = new Pen(), g = 96, i, T = [[10, g, 22, 66, 138, 150], [34, 66, 43, 42, 117, 126], [56, 42, 62, 24, 98, 104]];
  s.line(2, g, 158, g);
  T.forEach(function (t) { s.poly([[t[0], t[1]], [t[2], t[3]], [t[4], t[3]], [t[5], t[1]]]); });
  s.rect(70, 9, 20, 15); s.rect(77, 14, 6, 10);
  s.line(72, g, 76, 24).line(88, g, 84, 24);
  for (i = 1; i < 12; i++) { var y = g - i * 6, k = (g - y) / (g - 24); s.line(72 + 4 * k + 0.6, y, 88 - 4 * k - 0.6, y); }
  [78, 52].forEach(function (y, n) { var t = T[n], k = (t[1] - y) / (t[1] - t[3]), xl = t[0] + (t[2] - t[0]) * k, xr = t[5] - (t[5] - t[4]) * k; s.line(xl + 5, y, 66, y).line(94, y, xr - 5, y); });
  return { s: s, sw: 1.6 };
};

// the three pyramids of Giza
D.pyramids = function () {
  // three pyramids, the nearer before the farther; each shows two faces
  var s = new Pen(), g = 84;
  s.line(2, g, 168, g);
  s.poly([[73.9, 62.4], [105, 14], [138.9, 66.6]]); s.line(105, 14, 118, g);            // the great one, behind
  s.poly([[8, g], [50, 34], [92, g]]); s.line(50, 34, 62, g);                            // the second, before it on the left
  s.poly([[128, g], [148, 52], [168, g]]); s.line(148, 52, 153, g);                      // the small one, on the right
  s.line(118, g, 128, g);
  return { s: s, sw: 1.7 };
};

// the Parthenon from the front: eight Doric columns under a pediment
D.parthenon = function () {
  var s = new Pen(), i;
  s.rect(4, 92, 152, 4); s.rect(8, 88, 144, 4); s.rect(12, 84, 136, 4);
  for (i = 0; i < 8; i++) {
    var x = 16 + i * 17.72;
    s.poly([[x, 84], [x + 0.9, 46], [x + 7.1, 46], [x + 8, 84]]); s.line(x + 2.7, 84, x + 3.2, 46).line(x + 5.3, 84, x + 4.8, 46);
    s.poly([[x - 0.6, 46], [x - 1.4, 43], [x + 9.4, 43], [x + 8.6, 46]], true);
  }
  s.rect(12, 38, 136, 5); s.rect(12, 30, 136, 8);
  for (i = 0; i < 15; i++) { var tx = 13 + i * 9.5; s.line(tx + 1, 30, tx + 1, 38).line(tx + 3, 30, tx + 3, 38); }
  s.poly([[9, 30], [80, 8], [151, 30]], true); s.poly([[21, 28], [80, 11.5], [139, 28]], true);
  return { s: s, sw: 1.4 };
};

// trilithons: two uprights and a lintel
D.stonehenge = function () {
  var s = new Pen(), g = 78;
  s.line(2, g, 158, g);
  function tri(x, w, h, lean) { s.poly([[x, g], [x + 2 + lean, g - h], [x + 10 + lean, g - h - 1], [x + 12, g]]); s.poly([[x + w - 12, g], [x + w - 10 - lean, g - h - 1], [x + w - 2 - lean, g - h], [x + w, g]]); s.poly([[x - 1 + lean, g - h - 1], [x, g - h - 9], [x + w, g - h - 9], [x + w + 1 - lean, g - h - 1]], true); }
  tri(10, 40, 44, 0.5); tri(58, 46, 58, 0); tri(112, 38, 40, 0.8);
  s.poly([[52, g], [53.5, g - 22], [57, g - 23], [58.5, g]]); s.poly([[104, g], [105, g - 18], [108.5, g - 19], [110, g]]);
  return { s: s, sw: 1.7 };
};

// the Pont du Gard: three tiers of arches
D.pontdugard = function () {
  var s = new Pen(), i;
  s.line(2, 30, 162, 30).line(2, 34, 162, 34);
  for (i = 0; i < 17; i++) s.arch(6 + i * 9, 48, 6.4, 12);
  s.line(2, 48, 162, 48).line(2, 51, 162, 51);
  for (i = 0; i < 5; i++) s.arch(8 + i * 30.6, 80, 25.4, 26);
  s.line(2, 80, 162, 80).line(2, 83, 162, 83);
  for (i = 0; i < 5; i++) s.arch(8 + i * 30.6, 112, 25.4, 26);
  s.M(2, 112).L(8, 112); s.M(156.4, 112).L(162, 112);
  s.M(26, 114).Q(82, 122, 140, 114);
  return { s: s, sw: 1.5 };
};

// the stepped pyramid of Chichen Itza: nine terraces, a stairway, a temple on top
D.castillo = function () {
  var s = new Pen(), g = 96, i, n = 9, w0 = 148, w1 = 60, h = 62;
  s.line(2, g, 158, g);
  for (i = 0; i < n; i++) {
    var y = g - i * h / n, y2 = g - (i + 1) * h / n, wa = w0 - (w0 - w1) * i / n, wb = w0 - (w0 - w1) * (i + 0.72) / n;
    s.M(80 - wa / 2, y).L(80 - wb / 2, y2); s.M(80 + wa / 2, y).L(80 + wb / 2, y2);
    var wn = w0 - (w0 - w1) * (i + 1) / n; s.M(80 - wb / 2, y2).L(80 - wn / 2, y2); s.M(80 + wb / 2, y2).L(80 + wn / 2, y2);
    if (i < n - 1) { s.M(80 - wn / 2, y2).L(80 - 11, y2); s.M(80 + wn / 2, y2).L(80 + 11, y2); }
  }
  s.poly([[66, g], [70, g - h], [90, g - h], [94, g]]); for (i = 1; i < 13; i++) s.line(66 + i * 0.31, g - i * 4.77, 94 - i * 0.31, g - i * 4.77);
  s.line(50, g - h, 110, g - h); s.rect(58, g - h - 16, 44, 16); s.rect(75, g - h - 11, 10, 11); s.rect(56, g - h - 19, 48, 3);
  return { s: s, sw: 1.5 };
};

// the Lighthouse of Alexandria: a square stage, an eight-sided one, a round one, a fire
D.pharos = function () {
  var s = new Pen(), f = new Pen(), g = 140, i;
  s.line(2, g, 86, g); s.poly([[8, g], [10, g - 10], [78, g - 10], [80, g]]);
  s.poly([[22, g - 10], [27, g - 78], [61, g - 78], [66, g - 10]]); s.rect(24, g - 82, 40, 4);
  for (i = 0; i < 4; i++) { s.rect(34.5 + (i % 2) * 14, g - 30 - Math.floor(i / 2) * 26, 3.4, 7); }
  s.rect(40, g - 22, 8, 12);
  s.poly([[32, g - 82], [34, g - 110], [54, g - 110], [56, g - 82]]); s.line(40, g - 82, 41, g - 110).line(48, g - 82, 47, g - 110); s.rect(31, g - 113, 26, 3);
  s.poly([[38, g - 113], [39, g - 124], [49, g - 124], [50, g - 113]]); s.poly([[36.5, g - 124], [44, g - 130], [51.5, g - 124]], true);
  f.M(44, g - 130).C(39, g - 135, 43, g - 138, 42, g - 143).C(48, g - 139, 49, g - 134, 44, g - 130).Z();
  return { s: s, f: f, sw: 1.5 };
};

// an obelisk on its base
D.obelisk = function () {
  var s = new Pen(), g = 142;
  s.line(2, g, 54, g); s.rect(12, g - 8, 32, 8); s.rect(16, g - 15, 24, 7);
  s.poly([[19, g - 15], [23, 18], [28, 6], [33, 18], [37, g - 15]]); s.line(23, 18, 33, 18); s.line(28, 6, 28, 18);
  s.line(28, 18, 28.6, g - 15);
  return { s: s, sw: 1.6 };
};

// the Great Wall: a watchtower and the wall running over the hills
D.greatwall = function () {
  var s = new Pen(), i;
  function wall(pts) {
    var j; s.poly(pts); s.poly(pts.map(function (p) { return [p[0], p[1] + 15]; }));
    for (j = 0; j < pts.length - 1; j++) { var a = pts[j], b = pts[j + 1], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7)), k; for (k = 0; k < n; k += 2) { var x0 = a[0] + (b[0] - a[0]) * k / n, y0 = a[1] + (b[1] - a[1]) * k / n, x1 = a[0] + (b[0] - a[0]) * (k + 1) / n, y1 = a[1] + (b[1] - a[1]) * (k + 1) / n; s.poly([[x0, y0], [x0, y0 - 4], [x1, y1 - 4], [x1, y1]]); } }
  }
  wall([[2, 78], [22, 66], [44, 60], [60, 52]]); wall([[100, 52], [118, 62], [138, 58], [164, 44]]);
  s.poly([[58, 82], [60, 34], [100, 34], [102, 82]]); s.rect(57, 28, 46, 6);
  for (i = 0; i < 5; i++) s.rect(58.6 + i * 9.4, 23, 5.2, 5);
  s.arch(66, 58, 7, 12); s.arch(76.5, 58, 7, 12); s.arch(87, 58, 7, 12); s.arch(74, 82, 12, 16);
  s.M(2, 96).Q(40, 84, 58, 84); s.M(102, 84).Q(130, 82, 164, 64);
  return { s: s, sw: 1.5 };
};

// the Pantheon: a portico of eight columns before a domed hall
D.pantheon = function () {
  var s = new Pen(), g = 98, i;
  s.line(2, g, 158, g);
  s.rect(22, 44, 116, g - 44); s.line(22, 58, 138, 58);
  s.M(26, 44).C(36, 12, 124, 12, 134, 44); s.M(34, 44).L(34, 40).L(126, 40).L(126, 44); s.M(42, 40).L(42, 36).L(118, 36).L(118, 40); s.M(50, 36).L(50, 33); s.M(110, 36).L(110, 33);
  s.rect(40, 62, 80, 4); s.poly([[38, 62], [80, 42], [122, 62]], true);
  for (i = 0; i < 8; i++) { var x = 42 + i * 10.3; s.rect(x, 68, 4.6, g - 68); s.rect(x - 0.8, 66, 6.2, 2); }
  return { s: s, sw: 1.5 };
};

// the Taj Mahal: the tomb on its plinth between four minarets
D.taj = function () {
  var s = new Pen(), g = 100, i;
  s.line(2, g, 166, g); s.rect(14, g - 7, 140, 7);
  function minaret(x, h) { s.poly([[x - 3.4, g - 7], [x - 2.4, g - 7 - h], [x + 2.4, g - 7 - h], [x + 3.4, g - 7]]); s.line(x - 3.9, g - 7 - h * 0.36, x + 3.9, g - 7 - h * 0.36).line(x - 3.5, g - 7 - h * 0.68, x + 3.5, g - 7 - h * 0.68); s.rect(x - 3.6, g - 9 - h, 7.2, 2); s.M(x - 3, g - 9 - h).C(x - 4, g - 15 - h, x - 1, g - 16 - h, x, g - 19 - h).C(x + 1, g - 16 - h, x + 4, g - 15 - h, x + 3, g - 9 - h); }
  minaret(20, 60); minaret(148, 60);
  s.poly([[42, g - 7], [42, g - 46], [126, g - 46], [126, g - 7]]);
  function iwan(x, y, w, h) { s.M(x, y).L(x, y - h * 0.62).Q(x + w * 0.04, y - h * 0.9, x + w / 2, y - h).Q(x + w * 0.96, y - h * 0.9, x + w, y - h * 0.62).L(x + w, y); }
  s.rect(70, g - 50, 28, 43); iwan(74.5, g - 7, 19, 34);
  iwan(47, g - 7, 9, 15); iwan(60, g - 7, 9, 15); iwan(47, g - 27, 9, 15); iwan(60, g - 27, 9, 15);
  iwan(99.5 + 0.5, g - 7, 9, 15); iwan(112, g - 7, 9, 15); iwan(100, g - 27, 9, 15); iwan(112, g - 27, 9, 15);
  s.rect(71, g - 58, 26, 8);
  s.M(71, g - 58).C(60, g - 72, 70, g - 86, 84, g - 92).C(98, g - 86, 108, g - 72, 97, g - 58); s.line(84, g - 92, 84, g - 99);
  function chhatri(x) { s.rect(x - 5, g - 52, 10, 6); s.M(x - 6, g - 52).C(x - 7, g - 58, x - 2, g - 60, x, g - 63).C(x + 2, g - 60, x + 7, g - 58, x + 6, g - 52); }
  chhatri(54); chhatri(114);
  return { s: s, sw: 1.4 };
};

// the Ishtar Gate: an arch between two towers with stepped battlements
D.ishtar = function () {
  var s = new Pen(), g = 100, i;
  s.line(2, g, 138, g);
  function merlons(x0, x1, y, n) { var w = (x1 - x0) / n, j; for (j = 0; j < n; j++) { var x = x0 + j * w; s.poly([[x + w * 0.12, y], [x + w * 0.12, y - 3], [x + w * 0.32, y - 3], [x + w * 0.32, y - 6], [x + w * 0.68, y - 6], [x + w * 0.68, y - 3], [x + w * 0.88, y - 3], [x + w * 0.88, y]]); } }
  s.rect(12, 24, 34, g - 24); s.rect(94, 24, 34, g - 24); merlons(12, 46, 24, 4); merlons(94, 128, 24, 4);
  s.rect(46, 40, 48, g - 40); merlons(46, 94, 40, 6);
  s.arch(56, g, 28, 46); s.arch(59, g, 22, 43);
  for (i = 0; i < 3; i++) { s.line(12, 40 + i * 20, 46, 40 + i * 20).line(94, 40 + i * 20, 128, 40 + i * 20); }
  s.line(46, 50, 94, 50);
  return { s: s, sw: 1.5 };
};

// the conical tower of Great Zimbabwe beside its wall
D.zimbabwe = function () {
  var s = new Pen(), g = 112, i;
  s.line(2, g, 150, g);
  s.M(14, g).C(18, 70, 24, 36, 30, 12).L(50, 12).C(56, 36, 62, 70, 66, g);
  for (i = 1; i < 12; i++) { var y = g - i * 8.3, t = i / 12, x0 = 14 + 16 * Math.pow(t, 0.82), x1 = 66 - 16 * Math.pow(t, 0.82); s.M(x0, y).Q(40, y + 2.4, x1, y); }
  s.M(64, 58).Q(110, 50, 148, 60); s.M(66, 66).Q(110, 58, 148, 68);
  for (i = 0; i < 10; i++) { var cx = 70 + i * 8.2, cy = 58.6 - Math.sin((cx - 64) / 84 * Math.PI) * 4.2; s.poly([[cx, cy + 7.2], [cx + 4.1, cy + 1], [cx + 8.2, cy + 7.2]]); }
  s.line(148, 60, 148, g);
  for (i = 1; i < 6; i++) { var yy = 66 + i * 8; s.M(65 + (yy - 66) * 0.02, yy + 1).Q(110, yy - 5, 148, yy + 2); }
  return { s: s, sw: 1.4 };
};

// Borobudur: square terraces, three rings of small stupas, the great stupa
D.borobudur = function () {
  var s = new Pen(), g = 84, i, j;
  s.line(2, g, 166, g);
  var w = [158, 138, 120, 102, 86], y = g;
  for (i = 0; i < w.length; i++) { var y2 = y - 8.4; s.poly([[84 - w[i] / 2, y], [84 - w[i] / 2 + 2, y2], [84 + w[i] / 2 - 2, y2], [84 + w[i] / 2, y]]); if (i < w.length - 1) { for (j = 0; j < Math.floor(w[i] / 11); j++) { var nx = 84 - w[i] / 2 + 7 + j * (w[i] - 14) / (Math.floor(w[i] / 11) - 1); if (Math.abs(nx - 84) > 7) s.line(nx, y2, nx, y2 - 2.6); } } y = y2; }
  s.arch(79, g, 10, 14);
  function bell(x, b, r) { s.M(x - r, b).C(x - r, b - r * 1.5, x - r * 0.3, b - r * 1.7, x, b - r * 2.2).C(x + r * 0.3, b - r * 1.7, x + r, b - r * 1.5, x + r, b); s.line(x, b - r * 2.2, x, b - r * 3); }
  [[70, 6], [52, 5], [34, 4]].forEach(function (q, k) { var b = y - k * 5.2, n = q[1], ww = q[0]; s.line(84 - ww / 2 - 4, b, 84 + ww / 2 + 4, b); for (j = 0; j < n; j++) bell(84 - ww / 2 + j * ww / (n - 1), b, 3.4); });
  s.M(72, y - 15.6).L(96, y - 15.6); s.M(74, y - 15.6).C(74, y - 30, 80, y - 34, 84, y - 37).C(88, y - 34, 94, y - 30, 94, y - 15.6); s.rect(81.5, y - 41, 5, 4); s.line(84, y - 41, 84, y - 50);
  return { s: s, sw: 1.3 };
};

// the Colosseum: three storeys of arches under an attic
D.colosseum = function () {
  var s = new Pen(), i, j, n = 11;
  s.M(4, 98).Q(84, 106, 164, 98); s.M(4, 20).Q(84, 12, 164, 20); s.line(4, 98, 4, 20).line(164, 98, 164, 20);
  for (j = 0; j < 3; j++) {
    var base = 98 - j * 21, top = base - 21;
    s.M(4, top).Q(84, top + 8 - 0, 164, top);
    for (i = 0; i < n; i++) { var x = 10 + i * 13.6, sag = 8 * (1 - Math.pow((x + 5 - 84) / 80, 2)); s.arch(x, base + sag - 1.4, 10, 15.6); }
  }
  s.M(4, 35).Q(84, 43, 164, 35);
  for (i = 0; i < n; i++) { var xx = 13 + i * 13.6, sg = 8 * (1 - Math.pow((xx + 2 - 84) / 80, 2)); if (i % 2 === 0) s.rect(xx, 24 + sg * 0.55, 4, 5); }
  return { s: s, sw: 1.4 };
};

// a longship under sail
D.longship = function () {
  var s = new Pen(), f = new Pen(), i;
  s.M(6, 44).C(4, 40, 6, 34, 11, 34).C(15, 34, 16, 39, 12, 40);                                  // the curled stern
  s.M(6, 44).C(10, 66, 34, 80, 82, 80).C(128, 80, 150, 66, 156, 40).C(157, 34, 161, 30, 166, 31).C(163, 33, 163, 36, 166, 37).C(162, 38, 160, 41, 160, 44);  // keel, stem and head
  s.M(9, 54).C(22, 72, 48, 74, 82, 74).C(118, 74, 142, 72, 157, 52);
  s.M(13, 62).C(30, 76, 56, 77.4, 82, 77.4).C(110, 77.4, 138, 76, 152, 62);
  for (i = 0; i < 11; i++) { var x = 30 + i * 10.4, y = 70.2 + Math.pow((x - 82) / 52, 2) * -3.4 + 3.4 - 2; s.circle(x, y, 4.2); f.circle(x, y, 1.1); }
  s.line(82, 70, 82, 8); s.line(48, 14, 116, 14);
  s.M(50, 14).C(46, 30, 46, 44, 52, 58).L(112, 58).C(118, 44, 118, 30, 114, 14);
  for (i = 1; i < 6; i++) { var sx = 50 + i * 10.7; s.M(sx, 14).C(sx - 2.6 + i * 0.9, 30, sx - 2.6 + i * 0.9, 44, sx + 0.4, 58); }
  s.line(82, 8, 16, 46).line(82, 8, 152, 48);
  s.M(22, 60).L(14, 86).L(18, 87).L(25, 62);
  return { s: s, f: f, sw: 1.4 };
};

// a trireme: a ram at the bow, three banks of oars
D.trireme = function () {
  var s = new Pen(), f = new Pen(), i;
  s.M(20, 44).C(10, 40, 6, 28, 12, 14).C(13, 22, 18, 30, 26, 34);                                 // the stern curving up and over
  s.M(20, 44).L(140, 44).L(150, 40).L(168, 46).L(150, 50).C(120, 58, 50, 58, 24, 50).C(20, 48, 19, 46, 20, 44);
  s.line(26, 34, 146, 34).line(146, 34, 150, 40); s.line(24, 39, 148, 39);
  f.circle(143, 42.4, 1.8); s.M(138, 42.4).Q(143, 38.6, 148, 42.4).Q(143, 46.2, 138, 42.4);
  for (i = 0; i < 22; i++) { var x = 32 + i * 4.9; s.line(x, 46 + (i % 3) * 2.2, x - 9 - (i % 3) * 1.2, 70 + (i % 3) * 2); }
  s.line(84, 34, 84, 4); s.line(60, 10, 108, 10); s.M(62, 10).Q(84, 17, 106, 10);
  s.line(84, 4, 30, 34).line(84, 4, 140, 34);
  s.M(14, 30).L(6, 54).L(9.5, 55).L(18, 33);
  return { s: s, f: f, sw: 1.4 };
};

// Euclid, Elements 1.1: an equilateral triangle on a given line
D.euclid = function () {
  var s = new Pen(), f = new Pen(), ax = 50, bx = 98, y = 78, r = 48, cy = y - r * Math.sqrt(3) / 2;
  s.circle(ax, y, r); s.circle(bx, y, r); s.poly([[ax, y], [bx, y], [(ax + bx) / 2, cy]], true);
  f.circle(ax, y, 2.2); f.circle(bx, y, 2.2); f.circle((ax + bx) / 2, cy, 2.2);
  return { s: s, f: f, sw: 1.5 };
};

// the theorem of Pythagoras: the squares on the sides of a right triangle
D.pythagoras = function () {
  var s = new Pen(), u = 14, cx = 56, cy = 86;                 // the right angle at C; legs 3 (up) and 4 (right)
  var A = [cx, cy - 3 * u], B = [cx + 4 * u, cy], C = [cx, cy];
  s.poly([A, B, C], true);
  s.rect(cx - 3 * u, cy - 3 * u, 3 * u, 3 * u); s.rect(cx, cy, 4 * u, 4 * u);
  s.poly([A, B, [B[0] + 3 * u, B[1] - 4 * u], [A[0] + 3 * u, A[1] - 4 * u]], true);
  s.poly([[cx, cy - 6], [cx + 6, cy - 6], [cx + 6, cy]]);
  return { s: s, sw: 1.6 };
};

// a windmill on its post
D.windmill = function () {
  var s = new Pen(), g = 132, cx = 62, cy = 50, i;
  s.line(8, g, 116, g);
  s.poly([[44, 96], [46, 40], [62, 26], [78, 40], [80, 96]], true); s.rect(57, 74, 10, 22); s.rect(57, 52, 8, 8);
  s.poly([[58, 96], [58, g], [66, g], [66, 96]]); s.line(40, g, 58, 104).line(84, g, 66, 104); s.line(36, g, 88, g);
  s.poly([[80, 92], [100, g]]); s.poly([[80, 86], [106, g]]);
  for (i = 0; i < 4; i++) {
    var p = new Pen(); p.line(cx, cy, cx, cy - 48); p.rect(cx + 1.6, cy - 48, 9, 38);
    for (var k = 1; k < 6; k++) p.line(cx + 1.6, cy - 48 + k * 6.33, cx + 10.6, cy - 48 + k * 6.33);
    p.line(cx + 6.1, cy - 48, cx + 6.1, cy - 10);
    s.add(p.turn(cx, cy, 0.32 + i * Math.PI / 2));
  }
  s.circle(cx, cy, 3);
  return { s: s, sw: 1.4 };
};

module.exports = { Pen: Pen, draw: D };
