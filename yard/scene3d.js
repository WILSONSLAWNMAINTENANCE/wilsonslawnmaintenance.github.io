// The drawn look of the yard and of the ride: a small 3D scene in plain WebGL 2. No library, no network, no storage.
// yard/yard.js (the front page) and ride/ride.js (the ride) both use it. A browser without WebGL 2 gets null back,
// and the page keeps its other look (blocks in the yard, the written steps in the ride).
//
// Metres everywhere: x to the right, y up, z away from the viewer. The ground is a flat picture seen from above with
// two sheets: `zones` (drive, walk, mulch) and `field` (how much long grass or snow is left, which way the mower went,
// the snow banked at the edges, wear). Snow stands up from the field, and grass grows as tall as the field says.
(function () {
  'use strict';

  /* ---- numbers ---- */
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function btw(a, b) { return a + rnd() * (b - a); }
  function rgb(h) { if (typeof h !== 'string') return h; var n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function vary(c, k) { c = rgb(c); var d = btw(1 - k, 1 + k); return [c[0] * d, c[1] * d, c[2] * d]; }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function step01(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function place(x, y, z, a, s) { var c = Math.cos(a) * s, n = Math.sin(a) * s; return new Float32Array([c, 0, -n, 0, 0, s, 0, 0, n, 0, c, 0, x, y, z, 1]); }

  /* ---- shapes: each adds triangles to a list of [x y z, nx ny nz, r g b, material] ---- */
  var M = { matte: 0, siding: 1, shingle: 2, glass: 3, paint: 4, brick: 5, bark: 6, glow: 7, metal: 8, plain: 9, land: 10, amber: 11, wood: 12 };
  function Mesh() { this.v = []; }
  Mesh.prototype = {
    vert: function (p, n, c, m) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m); },
    tri: function (a, b, c, col, m, n) { col = rgb(col); n = n || norm(cross(sub(b, a), sub(c, a))); this.vert(a, n, col, m); this.vert(b, n, col, m); this.vert(c, n, col, m); },
    quad: function (a, b, c, d, col, m, n) { this.tri(a, b, c, col, m, n); this.tri(a, c, d, col, m, n); },
    // a box with its edges rounded over; `bend` may move each finished point (to lean a windshield, say)
    box: function (x0, x1, y0, y1, z0, z1, col, m, r, bend) {
      col = rgb(col); m = m || 0; var h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], self = this;
      r = Math.min(r === undefined ? .03 : r, h[0], h[1], h[2]);
      for (var ax = 0; ax < 3; ax++) for (var s = -1; s <= 1; s += 2) {
        var u = (ax + 1) % 3, w = (ax + 2) % 3, us = [-h[u], -h[u] + r, h[u] - r, h[u]], ws = [-h[w], -h[w] + r, h[w] - r, h[w]], g = [];
        for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
          var p = [0, 0, 0], n = [0, 0, 0], q = [0, 0, 0]; p[ax] = s * h[ax]; p[u] = us[i]; p[w] = ws[j];
          for (var k = 0; k < 3; k++) { q[k] = Math.max(-h[k] + r, Math.min(h[k] - r, p[k])); n[k] = p[k] - q[k]; }
          if (r < 1e-4) { n = [0, 0, 0]; n[ax] = s; } n = norm(n);
          var e = [c[0] + q[0] + n[0] * r, c[1] + q[1] + n[1] * r, c[2] + q[2] + n[2] * r]; g.push([bend ? bend(e) : e, n]);
        }
        for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]].forEach(function (t) { var f = g[t[0] * 4 + t[1]]; self.vert(f[0], f[1], col, m); });
      }
      return this;
    },
    // a tube from a to b, with round ends closed flat
    rod: function (a, b, r, col, m, r2, seg, cap) {
      col = rgb(col); m = m || 0; seg = seg || 10; r2 = r2 === undefined ? r : r2; var d = norm(sub(b, a)), s = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(d, s);
      for (var i = 0; i < seg; i++) {
        var A = i / seg * 6.28319, B = (i + 1) / seg * 6.28319, na = this.ring(s, t, A), nb = this.ring(s, t, B);
        var a0 = this.on(a, na, r), a1 = this.on(a, nb, r), b0 = this.on(b, na, r2), b1 = this.on(b, nb, r2);
        this.vert(a0, na, col, m); this.vert(b0, na, col, m); this.vert(b1, nb, col, m); this.vert(a0, na, col, m); this.vert(b1, nb, col, m); this.vert(a1, nb, col, m);
        var cc = cap ? rgb(cap) : col, mm = cap ? M.wood : m; this.tri(b, b0, b1, cc, mm, d); this.tri(a, a1, a0, cc, mm, [-d[0], -d[1], -d[2]]);
      }
      return this;
    },
    ring: function (s, t, a) { var c = Math.cos(a), n = Math.sin(a); return [s[0] * c + t[0] * n, s[1] * c + t[1] * n, s[2] * c + t[2] * n]; },
    on: function (p, n, r) { return [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r]; },
    ball: function (x, y, z, rx, ry, rz, col, m) {
      col = rgb(col); m = m || 0; var a = 12, b = 8, self = this;
      function at(i, j) { var t = i / a * 6.28319, f = j / b * 3.14159, n = [Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)]; return [[x + n[0] * rx, y + n[1] * ry, z + n[2] * rz], norm([n[0] / rx, n[1] / ry, n[2] / rz])]; }
      for (var i = 0; i < a; i++) for (var j = 0; j < b; j++) [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]].forEach(function (q) { var f = at(q[0], q[1]); self.vert(f[0], f[1], col, m); });
      return this;
    },
    wheel: function (x, y, z, r, w, hub) {
      var s = x < 0 ? -1 : 1, o = x + s * w / 2;
      this.rod([x - w / 2, y, z], [x + w / 2, y, z], r, '#17181a', 0, r, 22); this.rod([x - w * .36, y, z], [x + w * .36, y, z], r * 1.03, '#101113', 0, r * 1.03, 22);
      this.rod([o - s * .01, y, z], [o + s * .015, y, z], r * .58, hub || '#8b9096', M.metal, r * .55, 16); this.rod([o, y, z], [o + s * .035, y, z], r * .2, '#3a3d42', M.metal, r * .16, 10);
      for (var i = 0; i < 5; i++) { var a = i * 1.2566; this.rod([o, y + Math.cos(a) * r * .36, z + Math.sin(a) * r * .36], [o + s * .022, y + Math.cos(a) * r * .36, z + Math.sin(a) * r * .36], r * .09, '#25272a', 0, r * .09, 6); }
      return this;
    },
    person: function (y, z, sit, shirt, hands) { // someone at work: a shirt, a cap, gloves. Nobody in particular.
      var skin = '#c99674', pants = '#3b4a5e';
      this.ball(0, y + .3, z, .23, .34, .16, shirt); this.ball(0, y + .52, z, .25, .13, .14, shirt); this.rod([0, y + .55, z], [0, y + .72, z + .02], .06, skin);
      this.ball(0, y + .82, z + .02, .115, .145, .125, skin); this.ball(0, y + .885, z + .01, .125, .095, .137, '#23401a'); this.box(-.09, .09, y + .86, y + .885, z + .08, z + .25, '#23401a', 0, .01);
      for (var s = -1; s <= 1; s += 2) {
        var h = [s * hands[0], hands[1], hands[2]], e = [s * .33, y + .2, (z + h[2]) / 2 - .06];
        this.rod([s * .24, y + .5, z], e, .068, shirt, 0, .055); this.rod(e, h, .05, shirt, 0, .042); this.ball(h[0], h[1], h[2], .055, .055, .06, '#4a3a28');
        if (sit) { this.rod([s * .11, y + .04, z + .02], [s * .19, y + .1, z + .5], .1, pants, 0, .08); this.rod([s * .19, y + .1, z + .5], [s * .19, y - .34, z + .68], .078, pants, 0, .06); this.box(s * .19 - .06, s * .19 + .06, y - .42, y - .32, z + .6, z + .9, '#3a2a1c', 0, .03); }
        else { this.rod([s * .11, y + .06, z], [s * .12, y - .42, z + s * .1], .095, pants, 0, .075); this.rod([s * .12, y - .42, z + s * .1], [s * .12, .1, z + s * .14 - .06], .075, pants, 0, .06); this.box(s * .12 - .06, s * .12 + .06, 0, .12, z + s * .14 - .16, z + s * .14 + .14, '#2c2118', 0, .03); }
      }
      return this;
    }
  };

  /* ---- the machines; front is +z ---- */
  function mower(seat) { // a zero-turn: red deck, two steering levers, a roll bar, the engine behind the seat
    var m = new Mesh(), red = '#c4241b', blk = '#1d1f22', s;
    m.box(-1.02, .92, .2, .36, -.18, .78, red, M.paint, .07); m.box(-.9, .8, .34, .42, -.06, .66, red, M.paint, .04); m.box(-1.03, .93, .13, .2, -.16, .76, '#3a1512', 0, .02);
    m.box(.9, 1.3, .18, .3, .05, .55, '#26282b', 0, .04, function (p) { return [p[0], p[1] - (p[0] - .9) * .25, p[2]]; }); // the discharge chute
    [-.55, 0, .5].forEach(function (x) { m.rod([x, .4, .3], [x, .47, .3], .13, '#33363a', M.metal, .11, 14); }); // spindles
    for (s = -1; s <= 1; s += 2) {
      m.wheel(s * .66, .4, -.82, .4, .3, '#c9ccd0'); m.box(s * .34 - .04, s * .34 + .04, .42, .54, -1, 1.12, blk, M.paint, .02);
      m.rod([s * .34, .5, 1.1], [s * .72, .52, 1.14], .035, blk, M.paint); m.rod([s * .72, .54, 1.14], [s * .72, .36, 1.12], .03, blk, M.metal); m.wheel(s * .72, .17, 1.08, .17, .12, '#8b9096');
      m.box(s * .47 - .15, s * .47 + .15, .66, .92, -.72, .1, blk, M.paint, .09); // fenders and tanks
      m.rod([s * .4, .9, -.02], [s * .4, 1.12, .2], .02, '#2a2c30', M.metal); m.rod([s * .4, 1.12, .2], [s * .16, 1.18, .27], .026, '#111', 0);
      m.rod([s * .43, .6, -.72], [s * .43, 1.95, -.86], .032, blk, M.paint);
    }
    m.rod([-.43, 1.95, -.86], [.43, 1.95, -.86], .032, blk, M.paint);
    m.box(-.3, .3, .44, .5, .1, 1.0, '#2a2c30', M.metal, .02); // the foot plate
    m.box(-.36, .36, .5, .92, -1.3, -.76, '#2b2d31', 0, .06); m.rod([0, .92, -1.04], [0, 1.02, -1.04], .22, '#17181a', 0, .2, 16); m.rod([-.2, .62, -1.32], [.2, .62, -1.32], .06, '#a3a7ab', M.metal);
    if (!seat) {
      m.box(-.27, .27, .8, .94, -.56, -.02, '#16171a', 0, .06); m.box(-.26, .26, .9, 1.42, -.66, -.52, '#16171a', 0, .06, function (p) { return [p[0], p[1], p[2] - (p[1] - .9) * .2]; });
      m.person(.92, -.36, true, '#7fb23a', [.2, 1.16, .24]);
    }
    return m;
  }
  function blade(m, up) { // the yellow plow: two curved wings that meet in the middle, ribs behind, a worn steel edge
    var yel = '#e3a512', n = 9;
    function at(t, x, back) { var a = -.5 + t * 1.35, y = (up || 0) + .1 + t * .88, z = 3.28 - Math.abs(x) * .14 - .34 * Math.cos(a) * .9 + .3 - .28 * Math.sin(t * 3.14159); return [x, y, z - (back ? .05 : 0)]; }
    for (var s = -1; s <= 1; s += 2) for (var k = 0; k < 2; k++) for (var i = 0; i < n; i++) {
      var a = i / n, b = (i + 1) / n, c = i === 0 ? '#5a5d61' : vary(yel, .05);
      m.quad(at(a, s * .02, k), at(a, s * 1.72, k), at(b, s * 1.72, k), at(b, s * .02, k), k ? vary(yel, .1) : c, i === 0 ? M.metal : M.paint);
    }
    [-1.7, -1.15, -.6, -.06, .06, .6, 1.15, 1.7].forEach(function (x) { for (var i = 0; i < 6; i++) m.rod(at(i / 6, x, 1), at((i + 1) / 6, x, 1), .035, '#a87708', M.paint, .035, 5); });
    m.rod(at(1, -1.72, 1), at(1, -.02, 1), .04, '#c98f0c', M.paint); m.rod(at(1, .02, 1), at(1, 1.72, 1), .04, '#c98f0c', M.paint);
    for (s = -1; s <= 1; s += 2) { m.rod([s * 1.66, .95, 3.1], [s * 1.72, 1.75, 3.1], .012, '#ff7a1a', M.paint); m.rod([s * .7, .5, 2.84], [s * .34, .5, 2.25], .05, '#26282b', M.paint); }
    m.box(-.4, .4, .42, .55, 2.2, 2.95, '#26282b', M.paint, .03); m.rod([0, .55, 2.35], [0, .85, 2.84], .04, '#9aa0a6', M.metal);
  }
  function truck(seat, bare) { // a dark pickup with the plow on, the way the business's own picture shows it
    var m = new Mesh(), body = '#20242b', s, i;
    m.box(-1.02, 1.02, .52, 1.14, -2.75, 2.2, body, M.paint, .1); m.box(-.98, .98, 1.05, 1.27, .78, 2.16, body, M.paint, .1, function (p) { return [p[0], p[1] - Math.max(0, p[2] - .8) * .05, p[2]]; });
    m.box(-.42, .42, 1.2, 1.3, .95, 2.0, body, M.paint, .05, function (p) { return [p[0], p[1] - Math.max(0, p[2] - .8) * .05, p[2]]; });
    for (s = -1; s <= 1; s += 2) [1.5, -1.65].forEach(function (z) { // wheel arches, then wheels
      m.rod([s * .7, .5, z], [s * 1.045, .5, z], .56, '#0c0d0f', 0, .56, 24); for (i = 0; i <= 10; i++) { var a = i / 11 * 3.14159, b = (i + 1) / 11 * 3.14159; m.rod([s * 1.04, .5 + Math.sin(a) * .56, z + Math.cos(a) * .56], [s * 1.04, .5 + Math.sin(b) * .56, z + Math.cos(b) * .56], .035, body, M.paint, .035, 6); }
      m.wheel(s * .94, .41, z, .41, .26, '#aab0b6');
    });
    m.box(-1.02, 1.02, .5, .74, 2.14, 2.34, '#3b3f45', M.metal, .05); m.box(-.62, .62, .78, 1.08, 2.16, 2.23, '#0e0f11', 0, .02);
    for (i = 0; i < 4; i++) m.box(-.6, .6, .82 + i * .07, .84 + i * .07, 2.22, 2.25, '#7b8188', M.metal, .008);
    for (s = -1; s <= 1; s += 2) {
      m.box(s * .8 - .16, s * .8 + .16, .82, 1.05, 2.17, 2.25, '#fff2cc', M.glow, .03); m.box(s * 1 - .05, s * 1 + .05, .82, 1.05, 2.1, 2.22, '#ff9d3a', M.glow, .02);
      m.rod([s * .5, 1.0, 2.3], [s * .5, 1.5, 2.3], .025, '#26282b', M.paint); m.box(s * .5 - .16, s * .5 + .16, 1.42, 1.62, 2.24, 2.36, '#17181a', 0, .04); m.box(s * .5 - .13, s * .5 + .13, 1.45, 1.59, 2.35, 2.37, '#fff6da', M.glow, .01);
      m.box(s * 1.13 - .1, s * 1.13 + .1, 1.24, 1.44, .52, .62, '#17181a', 0, .04);
    }
    m.rod([-.5, 1.42, 2.3], [.5, 1.42, 2.3], .022, '#26282b', M.paint);
    // the bed
    m.box(-1.02, -.9, 1.08, 1.42, -2.75, -.92, body, M.paint, .04); m.box(.9, 1.02, 1.08, 1.42, -2.75, -.92, body, M.paint, .04); m.box(-1.02, 1.02, 1.08, 1.42, -2.78, -2.66, body, M.paint, .04); m.box(-.9, .9, 1.1, 1.2, -2.66, -.95, '#2f3136', 0, .02);
    m.ball(0, 1.18, -1.8, .75, .28, .72, '#b98d57', M.wood); // a load of sand for grip
    m.box(-.9, .9, .5, .68, -2.92, -2.76, '#5c6167', M.metal, .04); for (s = -1; s <= 1; s += 2) m.box(s * .94 - .06, s * .94 + .06, 1.1, 1.34, -2.8, -2.77, '#c22b20', M.glow, .01);
    function lean(p) { var t = (p[1] - 1.14) / .78; return [p[0] * (1 - t * .13), p[1], p[2] - (p[2] > 0 ? t * .52 : -t * .12)]; }
    if (seat) return cab(m);
    m.box(-.97, .97, 1.14, 1.92, -.92, .86, '#1b2a36', M.glass, .06, lean); m.box(-.88, .88, 1.88, 1.98, -.84, .4, body, M.paint, .05);
    for (s = -1; s <= 1; s += 2) [[.86, 1], [-.02, 0], [-.92, 1]].forEach(function (q) { m.rod(lean([s * .97, 1.12, q[0]]), lean([s * .975, 1.92, q[0]]), q[1] ? .05 : .04, body, M.paint, .045, 8); });
    m.rod([0, 1.96, -.2], [0, 2.02, -.2], .13, '#17181a', 0, .13, 14); m.rod([0, 2.02, -.2], [0, 2.17, -.2], .11, '#ff9d1e', M.amber, .09, 14);
    if (!bare) blade(m); return m;
  }
  function cab(m) { // the same truck from the driver's seat
    var d = '#24272c', s, i;
    m.box(-1, 1, .95, 1.34, .7, 1.1, d, 0, .1); m.box(-.72, -.06, 1.3, 1.44, .7, .96, d, 0, .07); m.box(-.62, -.16, 1.24, 1.41, .685, .71, '#0d0e10', 0, .02);
    [-.5, -.28].forEach(function (x) { m.rod([x, 1.33, .69], [x, 1.33, .68], .062, '#dfe6d6', M.plain, .062, 18); m.rod([x, 1.33, .675], [x + .03, 1.365, .675], .006, '#c22b20', 0, .003, 5); });
    m.box(.05, .42, 1.06, 1.28, .69, .72, '#121315', 0, .02); for (i = 0; i < 3; i++) m.rod([.12 + i * .11, 1.14, .69], [.12 + i * .11, 1.14, .66], .026, '#4b5057', 0, .024, 12);
    for (i = 0; i < 28; i++) { var a = i / 28 * 6.28319, b = (i + 1) / 28 * 6.28319, w = function (t) { return [-.39 + Math.cos(t) * .2, 1.36 + Math.sin(t) * .17, .5 + Math.sin(t) * .09]; }; m.rod(w(a), w(b), .016, '#101113', 0, .016, 6); }
    m.rod([-.39, 1.36, .5], [-.39, 1.26, .74], .035, '#17181a', 0); m.box(-.46, -.32, 1.33, 1.39, .48, .52, '#2a2d31', 0, .02); m.rod([-.58, 1.35, .5], [-.2, 1.35, .5], .013, '#17181a', 0);
    for (s = -1; s <= 1; s += 2) { m.rod([s * .98, 1.18, 1.0], [s * .84, 2.0, .42], .045, d, 0, .045, 8); m.box(s * 1.02 - .04, s * 1.02 + .04, .9, 1.2, -.9, .95, d, 0, .04); }
    m.box(-.95, .95, 1.98, 2.06, -.9, .46, '#5b5a56', 0, .03); m.rod([0, 1.98, .42], [0, 1.9, .46], .012, '#17181a', 0); m.box(-.14, .14, 1.83, 1.91, .44, .47, '#17181a', 0, .02);
    m.rod([-.7, 1.28, 1.02], [-.2, 1.34, .98], .012, '#0c0d0f', 0); m.rod([.15, 1.28, 1.02], [.65, 1.34, .98], .012, '#0c0d0f', 0);
    blade(m, .16); return m;
  }
  function blower() {
    var m = new Mesh(), red = '#c4241b', i;
    m.box(-.62, .62, .06, .72, .52, .62, red, M.paint, .03); m.box(-.64, -.58, .04, .74, .5, 1.02, red, M.paint, .02); m.box(.58, .64, .04, .74, .5, 1.02, red, M.paint, .02); m.box(-.62, .62, .66, .74, .52, .96, red, M.paint, .03);
    m.rod([-.6, .34, .82], [.6, .34, .82], .05, '#2a2c30', M.metal); for (i = 0; i < 26; i++) { var a = i * .7, x = -.56 + i * .0448; m.rod([x, .34, .82], [x + .02, .34 + Math.sin(a) * .24, .82 + Math.cos(a) * .2], .022, '#d8651a', M.paint, .03, 5); }
    m.box(-.3, .3, .34, .84, -.02, .5, '#26282b', 0, .08); m.rod([0, .84, .2], [0, .94, .2], .19, '#17181a', 0, .17, 16);
    m.rod([.1, .7, .66], [.1, 1.15, .7], .1, red, M.paint, .09, 14); m.rod([.1, 1.15, .7], [.24, 1.32, .84], .09, red, M.paint, .08, 14);
    m.wheel(-.4, .24, .12, .24, .16, '#c9ccd0'); m.wheel(.4, .24, .12, .24, .16, '#c9ccd0');
    for (i = -1; i <= 1; i += 2) { m.rod([i * .28, .6, 0], [i * .32, 1.0, -.62], .022, '#26282b', M.paint); m.rod([i * .32, 1.0, -.62], [i * .32, 1.02, -.8], .03, '#111', 0); }
    m.box(-.3, .3, .92, 1.02, -.56, -.46, '#26282b', 0, .03);
    m.person(.92, -1.02, false, '#7fb23a', [.32, 1.02, -.74]); return m;
  }

  /* ---- things that stand in the yard ---- */
  function Leaves() { this.v = []; } // [x y z, size, nx ny nz, r g b, kind]   kind: 0 leaf, 1 needles, 2 lies on the cover, 3 snow-topped only
  Leaves.prototype.add = function (x, y, z, s, n, c, k) { c = rgb(c); this.v.push(x, y, z, s, n[0], n[1], n[2], c[0], c[1], c[2], k); };
  function crown(L, x, y, z, rx, ry, colours, n, size) {
    for (var i = 0; i < n; i++) { // leaves on and just under the skin of a few overlapping rounds
      var b = Math.floor(i / n * 9), ba = b * 2.4, br = b === 0 ? 0 : .55, cx = Math.cos(ba) * br * rx, cz = Math.sin(ba) * br * rx, cy = b === 0 ? .25 * ry : (b % 3 - 1) * .34 * ry, a = rnd() * 6.283, h = btw(-.75, 1), q = Math.sqrt(1 - h * h), d = Math.pow(rnd(), .33) * .56;
      var ox = cx + Math.cos(a) * q * d * rx, oy = cy + h * d * ry, oz = cz + Math.sin(a) * q * d * rx, nn = norm([ox / rx + Math.cos(a) * q * .5, oy / ry + h * .6 + .15, oz / rx + Math.sin(a) * q * .5]);
      var deep = Math.hypot(ox / rx, oy / ry, oz / rx); L.add(x + ox, y + oy, z + oz, size * btw(.7, 1.3), nn, vary(colours[deep < .55 ? 0 : rnd() < .55 ? 1 : 2], .14), 0);
    }
  }
  function branches(m, x, z, tall, col, depth, tips) {
    (function grow(p, d, len, w, n) {
      var e = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len]; m.rod(p, e, w, vary(col, .08), M.bark, w * .7, n > 2 ? 9 : 5); if (tips && n < 2) tips.push(e);
      if (n) for (var i = 0, k = n > 2 ? 3 : 2 + (rnd() < .5 ? 1 : 0); i < k; i++) { var a = rnd() * 6.283 + i * 2.1, f = btw(.35, .75); grow(e, norm([d[0] + Math.cos(a) * f, d[1] * .9 + .12, d[2] + Math.sin(a) * f]), len * btw(.66, .82), w * .62, n - 1); }
    })([x, -.05, z], [0, 1, 0], tall * .25, tall * .03, depth);
  }
  function tree(m, L, look, x, z, tall, spread, far) {
    if (!look.crown) { branches(m, x, z, tall, look.wood, far ? 4 : 6); return; }
    m.rod([x, -.05, z], [x + .05, tall * .5, z], tall * .035, look.wood, M.bark, tall * .024, 9);
    if (!far) for (var i = 0; i < 5; i++) { var a = i * 1.26; m.rod([x + .04, tall * (.3 + i * .03), z], [x + Math.cos(a) * spread * .55, tall * .62, z + Math.sin(a) * spread * .55], tall * .014, look.wood, M.bark, tall * .006, 6); }
    crown(L, x, tall * .66, z, spread, tall * .37, look.crown, far ? 420 : 5200, far ? .42 : .145);
  }
  function evergreen(m, L, x, z, tall, far) {
    m.rod([x, 0, z], [x, tall * .9, z], tall * .025, '#4b3a2c', M.bark, .02, 6); var rows = far ? 8 : 20;
    for (var i = 0; i < rows; i++) { var t = i / rows, y = tall * (.05 + t * .92), r = tall * .27 * (1 - t) + .05, n = Math.round((far ? 9 : 30) * (1 - t) + 4);
      for (var j = 0; j < n; j++) { var a = j / n * 6.283 + i * .7 + btw(-.1, .1), e = r * btw(.5, 1.05); L.add(x + Math.cos(a) * e, y - e * .32 + btw(-.05, .05), z + Math.sin(a) * e, (far ? .85 : .3) * (1.2 - t * .5) * tall / 5, norm([Math.cos(a) * .7, .6, Math.sin(a) * .7]), vary(e > r * .8 ? '#3f6f49' : '#24472f', .16), 1); } }
  }
  function shrub(L, look, x, z, r, snow, flowers) {
    for (var i = 0; i < 420; i++) { var a = rnd() * 6.283, h = btw(-.2, 1), q = Math.sqrt(Math.max(0, 1 - h * h)), n = [Math.cos(a) * q, h, Math.sin(a) * q], d = r * btw(.82, 1.04); L.add(x + n[0] * d, r * .72 + n[1] * d * .85, z + n[2] * d, .085, n, vary(rnd() < .5 ? '#335f29' : '#4a7c37', .2), 0); }
    if (!snow && flowers) for (i = 0; i < 34; i++) { a = rnd() * 6.283; h = btw(.15, 1); q = Math.sqrt(1 - h * h); L.add(x + Math.cos(a) * q * r * 1.05, r * .74 + h * r * .92, z + Math.sin(a) * q * r * 1.05, .12, [Math.cos(a) * q, h, Math.sin(a) * q], vary(flowers, .1), 0); }
  }
  function house(m, look, snow) { // a farmhouse front, a porch and a garage; nobody's house in particular
    var side = '#ece5d4', trim = '#fbfaf5', roof = '#50555c', stone = '#9a9286', i;
    function gable(x0, x1, y0, y1, z0, z1, over) { // a roof whose ridge runs along x
      var zm = (z0 + z1) / 2, k = (y1 - y0) / (zm - z0), a = z0 - over, b = z1 + over, ya = y0 - over * k, t = .12;
      m.quad([x0 - over, ya, a], [x0 - over, y1, zm], [x1 + over, y1, zm], [x1 + over, ya, a], roof, M.shingle, norm([0, 1, -k])); m.quad([x0 - over, ya, b], [x1 + over, ya, b], [x1 + over, y1, zm], [x0 - over, y1, zm], roof, M.shingle, norm([0, 1, k]));
      m.box(x0 - over, x1 + over, ya - t, ya + .02, a - .03, a + .06, trim, 0, .01); [x0, x1].forEach(function (x) { m.tri([x, y0, z0], [x, y1, zm], [x, y0, z1], side, M.siding, [x === x0 ? -1 : 1, 0, 0]); });
      [x0 - over, x1 + over].forEach(function (x) { m.rod([x, ya - .05, a], [x, y1 - .05, zm], .06, trim, 0, .06, 4); });
    }
    function win(x, y, w, h, z) {
      z = z || 30; m.box(x - .13, x + w + .13, y - .13, y + h + .13, z - .07, z + .02, trim, 0, .015); m.box(x, x + w, y, y + h, z - .085, z - .06, '#27414f', M.glass, 0);
      m.box(x + w / 2 - .025, x + w / 2 + .025, y, y + h, z - .1, z - .08, trim, 0, 0); m.box(x, x + w, y + h / 2 - .03, y + h / 2 + .03, z - .105, z - .08, trim, 0, 0); m.box(x - .2, x + w + .2, y - .22, y - .12, z - .16, z, trim, 0, .015);
    }
    m.box(-10.3, 1.3, .5, 5.8, 30, 38, side, M.siding, 0); m.box(-10.36, 1.36, 0, .55, 29.95, 38, stone, M.brick, .02); m.box(1.3, 8.4, .25, 3.6, 30.02, 37, side, M.siding, 0); m.box(1.3, 8.46, 0, .28, 29.97, 37, stone, M.brick, .02);
    [-10.3, 1.18].forEach(function (x) { m.box(x - .02, x + .16, .55, 5.8, 29.95, 30.05, trim, 0, .01); }); m.box(8.26, 8.44, .28, 3.6, 29.96, 30.06, trim, 0, .01);
    gable(-10.3, 1.3, 5.8, 9.3, 30, 38, .4); gable(1.3, 8.4, 3.6, 6.4, 30, 37, .35);
    // the front gable over the door
    m.tri([-6.4, 5.7, 29.9], [-4, 8.1, 29.9], [-1.6, 5.7, 29.9], side, M.siding, [0, 0, -1]); [-1, 1].forEach(function (s) { var x = -4 + s * 2.8, n = norm([s * 1, 1, 0]); m.quad([-4, 8.42, 29.6], [x, 5.62, 29.6], [x, 5.62, 32], [-4, 8.42, 33.2], roof, M.shingle, n); m.rod([-4, 8.34, 29.6], [x, 5.54, 29.6], .07, trim, 0, .07, 4); });
    win(-4.35, 6.15, .7, .9, 29.9); win(-4.7, 3.75, 1.4, 1.3);
    [[-9.2, 3.55], [-1.1, 3.55], [-9.2, 1.15], [-1.1, 1.15]].forEach(function (p) { win(p[0], p[1], 1.4, 1.6); [p[0] - .66, p[0] + 1.6].forEach(function (x) { m.box(x, x + .46, p[1] - .1, p[1] + 1.7, 29.92, 30, '#2c4733', 0, .02); for (i = 0; i < 9; i++) m.box(x + .05, x + .41, p[1] + i * .19, p[1] + .1 + i * .19, 29.9, 29.93, '#365540', 0, 0); }); });
    // the porch, the door, the steps
    m.box(-6.5, -1.5, .1, .34, 28.7, 30, '#b9b2a4', 0, .03); m.box(-4.9, -3.1, 0, .18, 28.35, 28.75, '#b9b2a4', 0, .02); m.quad([-6.8, 2.95, 28.45], [-6.6, 3.55, 30], [-1.4, 3.55, 30], [-1.2, 2.95, 28.45], roof, M.shingle, norm([0, 1, -.4])); m.box(-6.75, -1.25, 2.72, 2.95, 28.5, 28.66, trim, 0, .02);
    [-6.4, -5.1, -2.9, -1.6].forEach(function (x) { m.box(x - .09, x + .09, .34, 2.75, 28.6, 28.78, trim, 0, .025); }); [[-6.3, -5.2], [-2.8, -1.7]].forEach(function (r) { m.box(r[0], r[1], 1.12, 1.18, 28.66, 28.72, trim, 0, .01); for (i = 0; i < 7; i++) m.box(r[0] + .1 + i * .15, r[0] + .14 + i * .15, .34, 1.12, 28.67, 28.71, trim, 0, 0); });
    m.box(-4.62, -3.38, .34, 2.62, 29.93, 30, trim, 0, .02); m.box(-4.48, -3.52, .36, 2.5, 29.88, 29.94, '#234a2e', M.paint, .02); m.box(-4.32, -3.68, 1.68, 2.3, 29.86, 29.89, '#27414f', M.glass, 0); m.ball(-3.64, 1.35, 29.86, .04, .04, .04, '#d4b25a', M.metal); m.rod([-5.05, 2.0, 29.95], [-5.05, 2.3, 29.95], .07, '#ffd98a', M.glow, .09, 8);
    // the garage door
    m.box(1.95, 7.65, .28, 2.75, 29.93, 30.02, trim, 0, .02); for (i = 0; i < 4; i++) { m.box(2.12, 7.48, .3 + i * .58, .86 + i * .58, 29.87, 29.94, '#d9d2c1', 0, .03); for (var j = 0; j < 4; j++) if (i === 3) m.box(2.34 + j * 1.3, 3.32 + j * 1.3, 2.14, 2.5, 29.85, 29.88, '#27414f', M.glass, 0); else m.box(2.3 + j * 1.3, 3.36 + j * 1.3, .4 + i * .58, .76 + i * .58, 29.855, 29.875, '#cfc7b4', 0, .01); }
    m.box(-9.3, -8.1, 6, 10.5, 33, 34.1, '#8a4a38', M.brick, .01); m.box(-9.42, -7.98, 10.4, 10.65, 32.9, 34.2, '#74402f', M.brick, .02);
  }
  function shift(m, dx, dz, f) { var i = m.v.length; f(); for (; i < m.v.length; i += 10) { m.v[i] += dx; m.v[i + 2] += dz; } }
  function car(m) { // somebody's car, under a night of snow
    var c = '#7d2f2a', i; m.box(-.88, .88, .32, .92, -2.1, 2.1, c, 0, .16); m.box(-.74, .74, .88, 1.42, -1.2, .9, '#2a333b', M.glass, .16, function (p) { var k = (p[1] - .88) / .54; return [p[0] * (1 - k * .14), p[1], p[2] * (1 - k * .22)]; });
    m.ball(0, .98, -.2, .82, .72, 1.35, '#eef3f9', M.plain); m.ball(0, .72, 1.4, .92, .5, .85, '#eef3f9', M.plain); m.ball(0, .72, -1.6, .92, .5, .7, '#eef3f9', M.plain);
    for (i = -1; i <= 1; i += 2) { m.wheel(i * .8, .32, 1.35, .32, .2); m.wheel(i * .8, .32, -1.35, .32, .2); }
  }
  function lamp(m, x, z) { m.rod([x, 0, z], [x, 2.35, z], .055, '#1f2326', M.metal, .045); m.box(x - .2, x + .2, 2.35, 2.42, z - .2, z + .2, '#1f2326', M.metal, .02); m.box(x - .14, x + .14, 2.42, 2.82, z - .14, z + .14, '#f3e6bd', M.glow, .02); m.rod([x, 2.82, z], [x, 3.08, z], .25, '#1f2326', 0, .02, 4); }
  function mailbox(m, x, z) { m.box(x - .06, x + .06, 0, 1.1, z - .06, z + .06, '#7a5b40', M.wood, .01); m.box(x - .15, x + .15, 1.1, 1.26, z - .26, z + .26, '#2c4733', M.paint, .02); m.rod([x, 1.26, z - .26], [x, 1.26, z + .26], .15, '#2c4733', M.paint, .15, 18); m.box(x + .15, x + .17, 1.25, 1.55, z + .05, z + .12, '#c4241b', M.paint, .005); }
  function firewood(m, x, z, n, rows) { for (var r = 0; r < rows; r++) for (var i = 0; i < n - (r > rows - 2 ? 1 : 0); i++) { var q = btw(.17, .215); m.rod([x + i * .42 + (r % 2) * .2, .2 + r * .35, z + btw(-.05, .05)], [x + i * .42 + (r % 2) * .2, .2 + r * .35, z + .9], q, vary('#6d4a30', .15), M.bark, q, 8, vary('#d3a56c', .12)); } }
  function fence(m, x, z0, z1) { for (var z = z0; z <= z1; z += 2.4) { m.box(x - .07, x + .07, 0, 1.25, z - .07, z + .07, vary('#9c8769', .1), M.wood, .02); if (z + 2.4 <= z1) [.45, .95].forEach(function (y) { m.box(x - .03, x + .03, y, y + .13, z, z + 2.4, vary('#a8937a', .1), M.wood, .01); }); } }
  function stone(m, x, z, r) { m.box(x - r, x + r, -.1, r * 1.1, z - r * .8, z + r * .8, '#8d8a84', M.brick === 5 ? 0 : 0, r * .45, function (p) { return [p[0] + Math.sin(p[1] * 7 + p[2] * 3) * r * .13, p[1] + Math.sin(p[0] * 5) * r * .12, p[2] + Math.sin(p[1] * 4 + p[0] * 6) * r * .12]; }); }

  /* ---- the shaders ---- */
  var HEAD = '#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n';
  var LIT = 'uniform vec3 uSun,uSunC,uSkyC,uGndC,uFog,uEye;uniform float uFogK,uSnow,uNight,uTime;uniform vec4 uPt[4];uniform vec3 uPtC[4];uniform mat4 uSh;uniform highp sampler2DShadow uShT;uniform sampler2D uNo;\n' +
    'vec4 fi(vec2 p){return texture(uNo,p/256.);} vec4 id4(vec2 p){return textureLod(uNo,(p+.5)/256.,0.);} vec4 no(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(uNo,(i+f*f*(3.-2.*f)+.5)/256.,0.);} float fbm(vec2 p){return no(p).r*.5+no(p*2.03+.3).g*.27+no(p*4.1+.7).b*.15+no(p*8.3).a*.08;}\n' +
    'float shade(vec3 p){vec4 q=uSh*vec4(p,1.);vec3 s=q.xyz*.5+.5;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;s.z-=.0012;float a=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)a+=texture(uShT,vec3(s.xy+vec2(i,j)*.0007,s.z));return a/9.;}\n' +
    'vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}\n' +
    'vec3 lamps(vec3 p,vec3 n){vec3 r=vec3(0.);for(int i=0;i<4;i++){vec3 d=uPt[i].xyz-p;float l=length(d),k=max(0.,1.-l/uPt[i].w);r+=uPtC[i]*k*k*(.35+.65*max(0.,dot(n,d/l)));}return r;}\n' +
    'vec3 lit(vec3 alb,vec3 n,vec3 p,float sh,float wrap){float d=max(0.,(dot(n,uSun)+wrap)/(1.+wrap));return alb*(uSunC*d*sh+mix(uGndC,uSkyC,n.y*.5+.5)+lamps(p,n));}\n' +
    'vec3 fin(vec3 c,vec3 p){c=pow(c/(1.+c*.12)*1.06,vec3(1./2.2));float f=distance(p,uEye)*uFogK;return mix(c,uFog,1.-exp(-f*sqrt(f)));}\n';
  var FIELD = 'uniform sampler2D uF,uZ;uniform vec4 uR;uniform float uDeep,uTall,uPushH;uniform vec4 uPush;\nvec2 fu(vec2 p){return (p-uR.xy)/uR.zw;}\n' +
    'float heap(vec2 p){if(uPushH<=0.)return 0.;vec2 d=p-uPush.xy;float u=abs(d.x*uPush.w-d.y*uPush.z),v=d.x*uPush.z+d.y*uPush.w;return uPushH*smoothstep(-.25,.1,v)*(1.-smoothstep(.25,1.8,v))*(1.-smoothstep(1.35,2.,u));}\n' + // the same shape as HEAP below
    'float rise(vec2 p){vec4 f=texture(uF,fu(p));float r=no(p*.45).r-.5,q=no(p*2.6).g-.5;return uSnow*(f.r*(uDeep+r*.13)+min(1.,f.b+heap(p))*(.78+q*.55)*uTall);}\n';
  function heapAt(u, v) { return step01(-.25, .1, v) * (1 - step01(.25, 1.8, v)) * (1 - step01(1.35, 2, Math.abs(u))); }
  var HEAP = (function () { var t = 0; for (var u = -2; u < 2; u += .05) for (var v = -.25; v < 1.8; v += .05) t += heapAt(u, v) * .0025; return t; })(); // how much one heap of full height holds
  var S = {
    mesh: [HEAD + 'layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in float aM;uniform mat4 uVP,uM;out vec3 vP,vN,vC,vL;flat out float vM;void main(){vec4 w=uM*vec4(aP,1.);vP=w.xyz;vL=aP;vN=mat3(uM)*aN;vC=aC;vM=aM;gl_Position=uVP*w;}',
      HEAD + LIT + 'uniform float uOwn;uniform vec3 uLand[3];in vec3 vP,vN,vC,vL;flat in float vM;out vec4 o;\n' +
      'void main(){vec3 n=normalize(vN),v=normalize(uEye-vP);if(dot(n,v)<0.)n=-n;vec3 c=vC;float sp=0.,gl=20.;int m=int(vM+.5);vec3 g=vec3(0.);float gr=fbm(vL.xz*1.7+vL.y*1.3);\n' +
      'if(m==1){float y=fract(vL.y/.19);c*=.82+.18*smoothstep(0.,.16,y);c*=.95+.1*no(vec2(vL.x*.5,floor(vL.y/.19)*3.3)).r;n=normalize(n+vec3(0.,-.18*(1.-y),0.));}\n' +
      'else if(m==2){float r=floor(vL.y/.13),y=fract(vL.y/.13),x=fract(vL.x/.34+r*.37);c*=.74+.5*id4(vec2(floor(vL.x/.34+r*.37)*3.,r*7.)).r;c*=.72+.28*smoothstep(0.,.22,y)*smoothstep(0.,.06,x);}\n' +
      'else if(m==5){float r=floor(vL.y/.11),x=(abs(n.x)>.5?vL.z:vL.x)/.3+mod(r,2.)*.5;float j=smoothstep(0.,.1,fract(vL.y/.11))*smoothstep(0.,.05,fract(x));c*=.75+.5*id4(vec2(floor(x)*3.,r*5.)).g;c=mix(vec3(.72,.7,.66),c,j);}\n' +
      'else if(m==6){c*=.6+.8*no(vec2(atan(n.x,n.z)*5.,vL.y*2.6+vL.x*3.)).r;}else if(m==12){c*=.72+.56*no(vec2(vL.x*22.+vL.z*2.,vL.y*22.)).g;}\n' +
      'else if(m==4){sp=.55;gl=46.;c*=.94+.1*gr;}else if(m==8){sp=.7;gl=28.;}\n' +
      'else if(m==10){vec2 q=mat2(.94,.34,-.34,.94)*vP.xz/vec2(58.,41.)+(no(vP.xz*.045).rg-.5)*.2+.37,id=floor(q),f=q-id;vec4 rr=id4(id*3.);float ed=min(min(f.x,1.-f.x)*58.,min(f.y,1.-f.y)*41.)+(no(vP.xz*.35).b-.5)*3.;c=mix(uLand[0],uLand[1],smoothstep(.3,.7,rr.r))*(.88+.24*rr.g);c*=.9+.2*fbm(vP.xz*.12);if(uSnow<.5&&rr.b>.6)c*=.94+.1*step(.5,fract(f.x*14.));float wd=smoothstep(2.6,1.3,ed)*step(.3,rr.a);c=mix(c,uLand[2]*(.75+.5*no(vP.xz*.8).r),wd*.9*smoothstep(26.,44.,distance(vP.xz,vec2(uEye.x,uEye.z))));}\n' +
      'if(uSnow>.5&&uOwn<.5&&m!=3&&m!=7&&m!=8&&m!=4&&m!=10){float w=smoothstep(.35,.62,n.y+(gr-.5)*.4);c=mix(c,vec3(.94,.965,1.),w);if(w>.5)sp=0.;}\n' +
      'float sh=shade(vP+n*.03);vec3 a=lin(c);vec3 r=lit(a,n,vP,sh,0.);\n' +
      'if(m==3){float fr=pow(1.-max(0.,dot(n,v)),3.);vec3 rd=reflect(-v,n);vec3 sk=mix(uGndC*1.2,uSkyC*1.7,smoothstep(-.1,.5,rd.y));r=r*.5+sk*(.22+.7*fr);if(uNight>.5&&uOwn<.5)r=lin(vec3(1.,.8,.46))*(.95+.2*no(vL.xy*.2).r);}\n' +
      'if(sp>0.){vec3 h=normalize(uSun+v);r+=uSunC*sh*sp*pow(max(0.,dot(n,h)),gl);float fr=pow(1.-max(0.,dot(n,v)),4.);r+=uSkyC*(.09+.5*fr)*sp;}\n' +
      'if(m==7)r=a*mix(.95,1.5,uNight);if(m==11)r=a*(.55+1.1*step(.5,fract(uTime*1.1)));\n' +
      'o=vec4(fin(r,vP),1.);}'],
    ground: [HEAD + LIT + FIELD + 'layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec2 uO;out vec3 vP;void main(){vec2 p=aP+uO;vec3 w=vec3(p.x,rise(p),p.y);vP=w;gl_Position=uVP*vec4(w,1.);}',
      HEAD + LIT + FIELD + 'uniform vec3 uCa,uCb,uCt,uCt2;in vec3 vP;out vec4 o;\n' +
      'void main(){vec2 p=vP.xz;if(p.x<uR.x||p.x>uR.x+uR.z||p.y<uR.y||p.y>uR.y+uR.w)discard;vec4 f=texture(uF,fu(p)),z=texture(uZ,fu(p));float d=distance(vP,uEye),fine=exp(-d*.05);\n' +
      'float n1=fbm(p*.3),n2=fbm(p*1.6),n3=fi(p*19.).a;vec3 n=vec3(0.,1.,0.);float e=.05;\n' +
      'vec3 lawn=mix(uCb,uCa,f.g);lawn*=.82+.36*n1;lawn*=.8+.4*mix(.5,fi(p*vec2(31.,17.)).r,.4+.6*fine);vec3 tall=mix(uCt,uCt2,smoothstep(.35,.65,n1))*(.55+.4*n2);lawn=mix(lawn,tall*.75,f.r*(1.-uSnow));lawn=mix(lawn,vec3(.42,.36,.25)*(.7+.6*n2),f.a);\n' +
      'vec3 tar=vec3(.27,.285,.31)*(.8+.4*n1)*(.78+.44*mix(.5,n3,fine));tar=mix(tar,vec3(.2,.21,.23),smoothstep(.56,.6,fbm(p*.4+.4))*.4);vec3 con=vec3(.74,.715,.665)*(.86+.2*n1)*(.9+.2*mix(.5,n3,fine));\n' +
      'vec3 mul=mix(vec3(.2,.115,.075),vec3(.36,.215,.14),fi(p*vec2(27.,11.)).g)*(.6+.8*n3);\n' +
      'vec3 c=mix(mix(mix(lawn,mul,smoothstep(.3,.6,z.b)),con,smoothstep(.35,.65,z.g)),tar,smoothstep(.35,.65,z.r));float sp=0.,wr=.12;\n' +
      'if(uSnow>.5){float h=rise(p);n=normalize(vec3(rise(p-vec2(e,0.))-rise(p+vec2(e,0.)),2.*e,rise(p-vec2(0.,e))-rise(p+vec2(0.,e))));vec2 k=p*vec2(1.1,1.5);float k0=fbm(k);vec2 q=vec2(k0-fbm(k+vec2(.3,0.)),k0-fbm(k+vec2(0.,.3)));n=normalize(n+vec3(q.x,0.,q.y)*1.2+vec3(fi(p*14.).r-.5,0.,fi(p*14.).g-.5)*.12*fine);\n' +
      'float w=smoothstep(.05,.14,h);float dust=smoothstep(.52,.72,fbm(p*vec2(3.2,1.3)+.2))*.75*step(.05,z.r+z.g);w=max(w,dust);vec3 sn=vec3(.93,.955,.985);sn*=.94+.1*n1;c=mix(c*.82,sn,w);wr=.3*w;sp=(1.-w)*.22+w*smoothstep(.93,.97,n3)*.5*fine;}\n' +
      'float sh=shade(vec3(vP.x,vP.y+.04,vP.z));vec3 r=lit(lin(c),n,vP,sh,wr);if(uSnow>.5)r+=lin(vec3(.35,.46,.62))*.12*(1.-sh)*uSkyC;if(sp>0.){vec3 hh=normalize(uSun+normalize(uEye-vP));r+=uSunC*sh*sp*pow(max(0.,dot(n,hh)),30.);}\n' +
      'o=vec4(fin(r,vP),1.);}'],
    grass: [HEAD + LIT + FIELD + 'layout(location=0)in vec3 aB;layout(location=1)in vec4 aI;uniform mat4 uVP;uniform vec2 uW;uniform vec3 uCa,uCb,uCt,uCt2;uniform float uThin;out vec3 vC,vP;\n' +
      'void main(){vec2 p=vec2(uR.x+aI.x*uR.z,uW.x+mod(aI.y*uW.y-uW.x,uW.y));vec4 f=texture(uF,fu(p)),z=texture(uZ,fu(p));float bare=max(max(z.r,z.g),z.b);float in1=step(bare,.3)*step(f.a,.55)*step(uR.y,p.y)*step(p.y,uR.y+uR.w);float d=distance(vec3(p.x,0.,p.y),uEye);\n' +
      'float n1=fbm(p*.3),h=mix(.06,.2+.3*n1,f.r)*(.65+.7*aI.z)*in1;float a=aI.w*6.283+aB.z*2.1,t=aB.y;float wide=(.009+.0011*d)*(1.+f.r*.6)*uThin;vec2 dir=vec2(cos(a),sin(a));\n' +
      'float bend=(.35+.8*fract(aB.z*.37+aI.z))*h*t*t;vec2 q=p+dir*(bend+fract(aB.z*.618+aI.w)*.07)+vec2(-dir.y,dir.x)*aB.x*wide*(1.-t*.8);q+=vec2(sin(uTime*1.7+p.x*.6+p.y*.4),0.)*.05*h*t*f.r;\n' +
      'vec3 w=vec3(q.x,h*t*(1.-.2*t),q.y);vP=w;vec3 mown=mix(uCb,uCa,f.g)*(.82+.36*n1),tall=mix(uCt,uCt2,clamp(smoothstep(.35,.65,n1)*.6+aI.z*.5,0.,1.));vec3 c=mix(mown,tall,f.r)*mix(mix(.82,.42,f.r),1.18,t)*(.86+.28*aI.w);\n' +
      'c=mix(c,vec3(.74,.68,.42),f.r*t*step(.9,aI.z)*.6);vec3 n=normalize(vec3(dir.x*.35,1.,dir.y*.35));float sh=shade(vec3(p.x,h*.6+.04,p.y));vC=lit(lin(c),n,w,sh,.35);gl_Position=in1<.5?vec4(2.,2.,2.,1.):uVP*vec4(w,1.);}',
      HEAD + LIT + 'in vec3 vC,vP;out vec4 o;void main(){o=vec4(fin(vC,vP),1.);}'],
    leaf: [HEAD + LIT + FIELD + 'layout(location=0)in vec2 aQ;layout(location=1)in vec4 aI;layout(location=2)in vec3 aN;layout(location=3)in vec3 aC;layout(location=4)in float aK;uniform mat4 uVP;out vec2 vQ;out vec3 vN,vC,vP;flat out float vK;\n' +
      'void main(){vec3 n=normalize(aN);float r=fract(sin(dot(aI.xyz,vec3(12.9,78.2,37.7)))*4375.5)*6.283;vec3 t=normalize(cross(n,vec3(sin(r),.3,cos(r)))),b=cross(n,t);float s=aI.w;vec3 c=aI.xyz;vec2 q=aQ;\n' +
      'if(aK>1.5){vec4 f=texture(uF,fu(c.xz));s*=smoothstep(.35,.6,f.r);c.y+=aK<2.5?.03+.1*f.r:0.;}else if(aK>.5){vec3 o1=normalize(vec3(n.x,-.25,n.z));t=normalize(cross(o1,vec3(0.,1.,0.)));b=o1;q=vec2(aQ.x*.55,aQ.y);}else{vec3 k=normalize(vec3(sin(r*3.),cos(r*5.)*.7,sin(r*7.)));t=normalize(mix(t,k,.45));}\n' +
      'vec3 w=c+(t*q.x+b*q.y)*s;vQ=aQ;vN=n;vC=aC;vP=w;vK=aK;gl_Position=uVP*vec4(w,1.);}',
      HEAD + LIT + 'uniform float uPass;in vec2 vQ;in vec3 vN,vC,vP;flat in float vK;out vec4 o;void main(){vec2 q=vQ;if(vK>.5&&vK<1.5){float j=.12*abs(fract(q.y*4.)-.5);if(abs(q.x)>(1.-q.y)*.5+j)discard;}else{q.x*=1.45+.4*q.y;if(dot(q,q)>1.)discard;}\n' +
      'if(uPass>.5){o=vec4(1.);return;}vec3 c=vC*(.86+.24*step(0.,vQ.x));vec3 n=normalize(vN);if(uSnow>.5&&vK<1.5){float w=vK>.5?smoothstep(.62,.8,n.y+(fi(vP.xz*4.).r-.5)*.6-vQ.y*.1):smoothstep(.45,.65,n.y+(fi(vP.xz*6.).r-.5)*.4);c=mix(c,vec3(.94,.965,1.),w);}\n' +
      'float sh=shade(vP+n*.12);vec3 r=lit(lin(c),n,vP,.25+.75*sh,.4);o=vec4(fin(r,vP),1.);}'],
    dot: [HEAD + 'layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;uniform mat4 uVP;uniform float uPx;out vec4 vC;void main(){vC=aC;gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=clamp(aP.w*uPx/gl_Position.w,1.,900.);}',
      HEAD + 'in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float a=abs(vC.a)*(vC.a<0.?pow(1.-d,2.2):smoothstep(1.,.35,d));o=vec4(vC.rgb*a,vC.a<0.?0.:a);}'],
    sky: [HEAD + 'const vec2 P[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.));out vec2 v;void main(){v=P[gl_VertexID];gl_Position=vec4(v,.99999,1.);}',
      HEAD + 'uniform vec3 uA,uB;uniform float uHz,uNight,uAsp,uTurn;uniform sampler2D uNo;in vec2 v;out vec4 o;float fb(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(uNo,(i+f*f*(3.-2.*f)+.5)/256.,0.).r;}void main(){float t=clamp((1.-v.y)/(1.-uHz),0.,1.);vec3 c=mix(uA,uB,pow(t,1.15));vec2 q=vec2((v.x*uAsp+uTurn)*.11/(1.35-t),t*.5);float n=fb(q*22.)*.55+fb(q*47.+3.)*.3+fb(q*98.+7.)*.15;float k=smoothstep(.5,.72,n)*smoothstep(.12,.45,t)*(1.-uNight*.75);c=mix(c,mix(vec3(1.),uB*1.35,uNight),k*.55);o=vec4(c,1.);}'],
    depth: [HEAD + 'layout(location=0)in vec3 aP;uniform mat4 uVP,uM;void main(){gl_Position=uVP*uM*vec4(aP,1.);}', HEAD + 'out vec4 o;void main(){o=vec4(1.);}']
  };

  var AIR = { // the light of each season, by day; and one evening for all of them
    winter: { sun: [-.62, .5, -.46], sunC: [.86, .8, .72], sky: [.42, .5, .62], gnd: [.3, .33, .38], land: ['#e6edf3', '#dbe4ec', '#8d9aa3'] },
    spring: { sun: [-.55, .68, -.48], sunC: [1.02, .95, .8], sky: [.36, .43, .5], gnd: [.19, .22, .13], land: ['#8cb558', '#7ba64c', '#4f7b3a'] },
    summer: { sun: [-.5, .74, -.45], sunC: [1.1, 1, .82], sky: [.34, .42, .5], gnd: [.17, .2, .1], land: ['#7ea34a', '#93a955', '#3d6a30'] },
    fall: { sun: [-.68, .5, -.5], sunC: [1.08, .88, .62], sky: [.36, .4, .45], gnd: [.22, .19, .11], land: ['#98a052', '#a99c58', '#8f6a34'] }
  };

  /* ---- a scene ---- */
  // o: { x0,x1,z0,z1 the ground; zones(ctx,u,v) paints it; stand(kit) puts things on it; tufts; wrap; flat;
  //      round: land on every side, for a machine that can face any way; step: the ground's own mesh; tall: how high a pile stands }
  function make(canvas, o) {
    var gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'default', failIfMajorPerformanceCaveat: !!o.careful });
    if (!gl) return null;
    var small = Math.min(window.innerWidth, window.innerHeight) < 600, P = {}, k;
    function build(vs, fs) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) || 'shader'); gl.attachShader(p, h); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); } return { p: p, u: u };
    }
    try { for (k in S) P[k] = build(S[k][0], S[k][1]); } catch (e) { if (window.console) console.error('The drawn look is off: ' + e.message); return null; }

    function vao(data, stride, parts, inst, more) {
      var a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); if (more) more(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); var off = 0;
      parts.forEach(function (p) { gl.enableVertexAttribArray(p[0]); gl.vertexAttribPointer(p[0], p[1], gl.FLOAT, false, stride * 4, off * 4); if (inst) gl.vertexAttribDivisor(p[0], 1); off += p[1]; });
      gl.bindVertexArray(null); return { a: a, b: b, n: data.length / stride };
    }
    function free(v) { if (v) { gl.deleteVertexArray(v.a); gl.deleteBuffer(v.b); } }
    function solid(m) { return vao(new Float32Array(m.v), 10, [[0, 3], [1, 3], [2, 3], [3, 1]]); }
    function corner(list, size, loc) { return function () { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); }; }
    function tex(unit, w, h, data, filter, wrap, mip) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t;
    }
    // units: 0 noise, 1 field, 2 zones, 3 shadow
    seed = 99; var N = 256, nd = new Uint8Array(N * N * 4); for (var i = 0; i < nd.length; i++) nd[i] = rnd() * 256; tex(0, N, N, nd, gl.LINEAR, gl.REPEAT, true);
    var RES = o.res || 20, FW = Math.round((o.x1 - o.x0) * RES), FH = Math.round((o.z1 - o.z0) * RES), field = new Uint8Array(FW * FH * 4), paved = new Uint8Array(FW * FH), bare = new Uint8Array(FW * FH), edge = new Float32Array(FW * FH);
    tex(1, FW, FH, field, gl.LINEAR, gl.CLAMP_TO_EDGE);
    (function () { // the zones: red is the drive, green the walk, blue the mulch
      var c = document.createElement('canvas'); c.width = FW; c.height = FH; var x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, FW, FH);
      o.zones(x, function (v) { return (v - o.x0) * RES; }, function (v) { return (v - o.z0) * RES; }, RES);
      var d = x.getImageData(0, 0, FW, FH).data; tex(2, FW, FH, new Uint8Array(d.buffer), gl.LINEAR, gl.CLAMP_TO_EDGE);
      for (var i = 0; i < paved.length; i++) { paved[i] = Math.max(d[i * 4], d[i * 4 + 1]) > 100 ? 1 : 0; bare[i] = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > 76 ? 1 : 0; }
      var R = Math.round(.8 * RES), t = new Float32Array(paved.length), a, b, s; // a blur, twice, is the distance from the edge
      for (b = 0; b < FH; b++) { s = 0; for (a = -R; a < FW; a++) { if (a + R < FW) s += paved[b * FW + a + R]; if (a - R - 1 >= 0) s -= paved[b * FW + a - R - 1]; if (a >= 0) t[b * FW + a] = s / (2 * R + 1); } }
      for (a = 0; a < FW; a++) { s = 0; for (b = -R; b < FH; b++) { if (b + R < FH) s += t[(b + R) * FW + a]; if (b - R - 1 >= 0) s -= t[(b - R - 1) * FW + a]; if (b >= 0) edge[b * FW + a] = s / (2 * R + 1); } }
    })();
    var SH = 2048, shT = gl.createTexture(), shF = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, shT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SH, SH, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // the ground's own mesh, fine enough for a bank of snow
    var GW = o.wrap ? 44 : o.x1 - o.x0, GD = o.wrap ? 62 : o.z1 - o.z0, st = o.step ? o.step * (small ? 1.5 : 1) : small ? .16 : o.wrap ? .13 : .11, gx = Math.round(GW / st), gz = Math.round(GD / st), gp = new Float32Array((gx + 1) * (gz + 1) * 2), gi = new Uint32Array(gx * gz * 6), q = 0, r, c;
    for (r = 0; r <= gz; r++) for (c = 0; c <= gx; c++) { gp[q++] = c * GW / gx; gp[q++] = r * GD / gz; } q = 0;
    for (r = 0; r < gz; r++) for (c = 0; c < gx; c++) { var v0 = r * (gx + 1) + c; gi[q++] = v0; gi[q++] = v0 + 1; gi[q++] = v0 + gx + 2; gi[q++] = v0; gi[q++] = v0 + gx + 2; gi[q++] = v0 + gx + 1; }
    var gv = vao(gp, 2, [[0, 2]]); gl.bindVertexArray(gv.a); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, gi, gl.STATIC_DRAW); gl.bindVertexArray(null);
    // the grass: many small tufts of five blades
    var TUFTS = Math.round((o.tufts || 60000) * (small ? .45 : 1)), bl = [], ti = new Float32Array(TUFTS * 4); for (i = 0; i < 5; i++) bl.push(-1, 0, i, 1, 0, i, -.6, .55, i, 1, 0, i, .6, .55, i, -.6, .55, i, -.6, .55, i, .6, .55, i, 0, 1, i);
    seed = 5; for (i = 0; i < ti.length; i++) ti[i] = rnd(); var tv = vao(ti, 4, [[1, 4]], true, corner(bl, 3, 0));

    var MACH = {}, still = null, leaves = null, land = null, L = null, air = null, season = '', dark = false, glowPts = [], dyn = gl.createBuffer(), dynA = gl.createVertexArray();
    gl.bindVertexArray(dynA); gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.bindVertexArray(null);
    (o.machines || ['mower', 'truck', 'blower']).forEach(function (n) { MACH[n] = solid(n === 'mower' ? mower() : n === 'truck' ? truck() : n === 'blower' ? blower() : n === 'truckBare' ? truck(false, true) : n === 'blade' ? (function (m) { blade(m); return m; })(new Mesh()) : n === 'mowerSeat' ? mower(true) : truck(true)); });

    function farLand() { // the hills of southern York County, all round; it dips out of sight under the ground's own mesh
      var m = new Mesh(), xs = [], zs = [], f = o.flat || { x0: o.x0, x1: o.x1, z0: o.z0, z1: o.z1 }, e = 0, d = 3, a, b;
      while (e < 420) { xs.push(f.x1 + e); xs.unshift(f.x0 - e); zs.push(f.z1 + e); if (o.wrap || o.round || e < 14) zs.unshift(f.z0 - e); e += d; d *= 1.17; } xs.push(f.x0 + .5, f.x1 - .5); zs.push(f.z0 + .5, f.z1 - .5); function up(a, b) { return a - b; } xs.sort(up); zs.sort(up);
      function h(x, z) { if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) return -1.6; var out = Math.max(f.x0 - x, x - f.x1, z - f.z1, f.z0 - z, 0), g = step01(o.near || 14, 170, out); return (season === 'winter' ? .2 : -.02) + (o.hills || 1) * g * (9 + 6 * Math.sin(x / 47 + 1.2) + 5 * Math.sin(x / 23 + z / 61) + 4 * Math.sin(z / 37 + 2) + out * .03); }
      function n(x, z) { var q = 2; if (x > f.x0 - 1 && x < f.x1 + 1 && z < f.z1 + 1) return [0, 1, 0]; return norm([h(x - q, z) - h(x + q, z), 2 * q, h(x, z - q) - h(x, z + q)]); }
      for (b = 0; b < zs.length - 1; b++) for (a = 0; a < xs.length - 1; a++) [[a, b], [a, b + 1], [a + 1, b + 1], [a, b], [a + 1, b + 1], [a + 1, b]].forEach(function (t) { var x = xs[t[0]], z = zs[t[1]]; m.vert([x, h(x, z), z], n(x, z), [1, 1, 1], M.land); });
      m.h = h; return m;
    }
    function lumps(x, z) { return .62 + .2 * Math.sin(x * 2.3 + z * 1.9) + .18 * Math.sin(z * 3.1 - x * 1.7 + 1); }
    var api = {
      gl: gl, field: field, small: small, wide: FW, deep: FH, res: RES, bare: bare, paved: paved,
      season: function (s, look, isDark, month) {
        season = s; L = look; free(still); free(leaves); free(land); glowPts = [];
        var hills = farLand(); land = solid(hills); var m = new Mesh(), lv = new Leaves(), snow = s === 'winter'; seed = 31;
        o.stand({ mesh: m, leaves: lv, look: look, snow: snow, season: s, month: month, hill: hills.h, rnd: rnd, btw: btw, vary: vary, M: M, glow: function (x, y, z, size, c) { glowPts.push([x, y, z, size, rgb(c)]); },
          tree: function (x, z, t, w, far, colours) { tree(m, lv, colours && !snow ? { crown: colours, wood: look.wood } : look, x, z, t, w, far); }, evergreen: function (x, z, t, far) { evergreen(m, lv, x, z, t, far); }, shrub: function (x, z, r, f) { shrub(lv, look, x, z, r, snow, f); },
          house: function (dx, dz) { shift(m, dx || 0, dz || 0, function () { house(m, look, snow); }); }, car: function (x, z) { shift(m, x, z, function () { car(m); }); }, mound: function (x, z, rx, h, rz) { m.ball(x, 0, z, rx, h, rz, '#eef3f9', M.plain); }, lamp: function (x, z) { lamp(m, x, z); }, mailbox: function (x, z) { mailbox(m, x, z); }, firewood: function (x, z, n, r) { firewood(m, x, z, n, r); }, fence: function (x, a, b) { fence(m, x, a, b); }, stone: function (x, z, r) { stone(m, x, z, r); } });
        still = solid(m); leaves = vao(new Float32Array(lv.v), 11, [[1, 4], [2, 3], [3, 3], [4, 1]], true, corner([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], 2, 0)); api.light(isDark);
      },
      light: function (isDark) {
        dark = isDark; var a = AIR[season]; air = { sun: norm(a.sun), land: a.land.map(rgb), snow: season === 'winter' };
        if (dark) { var w = air.snow; air.sunC = w ? [.13, .17, .3] : [.12, .15, .25]; air.sky = w ? [.085, .11, .21] : [.06, .08, .15]; air.gnd = w ? [.06, .075, .13] : [.03, .04, .06]; }
        else { air.sunC = a.sunC; air.sky = a.sky; air.gnd = a.gnd; }
      },
      // everything grown or snowed over again
      fill: function () { for (var i = 0; i < FW * FH; i++) { field[i * 4] = 255; field[i * 4 + 1] = (Math.floor((o.x0 + (i % FW) / RES) / 2) & 1) ? 225 : 40; field[i * 4 + 2] = 0; field[i * 4 + 3] = 0; } api.paint(0, 0, FW, FH); },
      paint: function (x, y, w, h) { // send a changed part of the field to the card
        x = Math.max(0, x); y = Math.max(0, y); w = Math.min(FW - x, w); h = Math.min(FH - y, h); if (w <= 0 || h <= 0) return;
        gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, FW); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, field); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      },
      each: function (f) { for (var j = 0; j < FH; j++) for (var i = 0; i < FW; i++) f(o.x0 + (i + .5) / RES, o.z0 + (j + .5) / RES, (j * FW + i) * 4, paved[j * FW + i], edge[j * FW + i]); api.paint(0, 0, FW, FH); },
      bankAt: function (i) { var e = edge[i]; return paved[i] ? 0 : step01(.03, .3, e) * (1 - step01(.42, .56, e)) * lumps(o.x0 + (i % FW) / RES, o.z0 + Math.floor(i / FW) / RES); },
      // one pass of a machine, from a to b
      work: function (ax, az, bx, bz, width) {
        var dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz) || 1e-6, ux = dx / d, uz = dz / d, snow = season === 'winter', half = width / 2, pad = half + (snow ? 1.1 : .2);
        var i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - o.x0) * RES)), i1 = Math.min(FW, Math.ceil((Math.max(ax, bx) + pad - o.x0) * RES)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - o.z0) * RES)), j1 = Math.min(FH, Math.ceil((Math.max(az, bz) + pad - o.z0) * RES)), dir = Math.round(132 + uz * 112);
        for (var j = j0; j < j1; j++) for (var i = i0; i < i1; i++) {
          var x = o.x0 + (i + .5) / RES - ax, z = o.z0 + (j + .5) / RES - az, t = Math.max(0, Math.min(d, x * ux + z * uz)), e = Math.hypot(x - ux * t, z - uz * t), n = j * FW + i, q = n * 4;
          if (snow) { if (e < half + 1.05) { var b = api.bankAt(n) * 255 * (1 - step01(half + .4, half + 1.05, e)); if (b > field[q + 2]) field[q + 2] = b; } if (!paved[n]) continue; }
          if (e < half + .1) { var keep = Math.max(0, Math.min(1, (e - half + .08) / .18)) * 255; if (keep < field[q]) field[q] = keep; if (!snow && e < half) field[q + 1] += (dir - field[q + 1]) * .9; }
        }
        api.paint(i0, j0, i1 - i0, j1 - j0);
      },
      clear: function () { for (var n = 0; n < FW * FH; n++) { if (season !== 'winter') field[n * 4] = 0; else if (paved[n]) field[n * 4] = 0; else field[n * 4 + 2] = Math.max(field[n * 4 + 2], api.bankAt(n) * 255); } api.paint(0, 0, FW, FH); },
      // the plow, for a lot: `scoop` takes the snow under the blade and says how much, `leave` sets a load down as one
      // heap ahead of the blade, `spill` lets some roll off one end. Snow is counted in square metres of a full pile.
      near: function (x, z, a, size, f) { // every cell near a point, with its place seen from the blade: u to the right, v ahead
        var s = Math.sin(a), c = Math.cos(a), i0 = Math.max(0, Math.floor((x - size - o.x0) * RES)), i1 = Math.min(FW, Math.ceil((x + size - o.x0) * RES)), j0 = Math.max(0, Math.floor((z - size - o.z0) * RES)), j1 = Math.min(FH, Math.ceil((z + size - o.z0) * RES));
        for (var j = j0; j < j1; j++) for (var i = i0; i < i1; i++) { var dx = o.x0 + (i + .5) / RES - x, dz = o.z0 + (j + .5) / RES - z; f((j * FW + i) * 4, dx * c - dz * s, dx * s + dz * c, j * FW + i); }
        api.paint(i0, j0, i1 - i0, j1 - j0);
      },
      scoop: function (x, z, a, back, width) {
        var got = 0; api.near(x, z, a, 2.2, function (q, u, v, n) { if (Math.abs(u) > width / 2 || v > .12 || v < -back) return; got += field[q + 2]; field[q + 2] = 0; if (paved[n]) { got += field[q] * .03; field[q] = 0; } });
        return got / 255 / RES / RES;
      },
      leave: function (x, z, a, load) { var h = Math.min(1, load / HEAP) * 255; api.near(x, z, a, 2.8, function (q, u, v) { field[q + 2] = Math.min(255, field[q + 2] + h * heapAt(u, v)); }); },
      spill: function (x, z, a, side, load) { var h = load / .34 * 255; api.near(x, z, a, 2.8, function (q, u, v) { var k = (1 - step01(.1, .5, Math.abs(u - side * 2.15))) * (1 - step01(.1, .45, Math.abs(v + .1))); if (k) field[q + 2] = Math.min(255, field[q + 2] + h * k); }); },
      deepAt: function (x, z) { var i = Math.floor((x - o.x0) * RES), j = Math.floor((z - o.z0) * RES), q = (j * FW + i) * 4; return i < 0 || j < 0 || i >= FW || j >= FH ? 0 : (field[q + 2] + field[q] * .03) / 255; },
      heap: HEAP,
      size: function (w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } },
      // f: { vp, eye, hz (the horizon, -1 to 1), centre [x,z], reach, machines [{kind,x,y,z,a,s}], lamps [[x,y,z,r,colour]], dots Float32Array, n, glows, time, sky }
      render: function (f) {
        var w = canvas.width, h = canvas.height, sky = f.sky.map(rgb), i, u;
        // the shadow, from the sun
        var s = air.sun, rt = norm(cross([0, 1, 0], s)), up = cross(s, rt), R = f.reach, C = [f.centre[0], 0, f.centre[1]], D = 60, tx = 2 * R / SH, cx = Math.round(dot(rt, C) / tx) * tx, cy = Math.round(dot(up, C) / tx) * tx, cz = dot(s, C);
        var sh = new Float32Array([rt[0] / R, up[0] / R, -s[0] / D, 0, rt[1] / R, up[1] / R, -s[1] / D, 0, rt[2] / R, up[2] / R, -s[2] / D, 0, -cx / R, -cy / R, cz / D, 1]), I = place(0, 0, 0, 0, 1);
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
        gl.useProgram(P.depth.p); gl.uniformMatrix4fv(P.depth.u.uVP, false, sh); gl.uniformMatrix4fv(P.depth.u.uM, false, I); gl.bindVertexArray(still.a); gl.drawArrays(gl.TRIANGLES, 0, still.n);
        var ms = f.machines.map(function (m) { return [MACH[m.kind], place(m.x, m.y || 0, m.z, m.a, m.s || 1)]; });
        ms.forEach(function (m) { gl.uniformMatrix4fv(P.depth.u.uM, false, m[1]); gl.bindVertexArray(m[0].a); gl.drawArrays(gl.TRIANGLES, 0, m[0].n); });
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); // it cannot be read while it is drawn
        gl.useProgram(P.leaf.p); shared(P.leaf.u, f, sh); gl.uniform1f(P.leaf.u.uPass, 1); gl.uniformMatrix4fv(P.leaf.u.uVP, false, sh); gl.bindVertexArray(leaves.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, leaves.n);
        gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, shT);
        // the picture
        gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(false); gl.useProgram(P.sky.p); u = P.sky.u; gl.uniform3fv(u.uA, sky[0]); gl.uniform3fv(u.uB, sky[1]); gl.uniform1f(u.uHz, f.hz); gl.uniform1f(u.uNight, dark ? 1 : 0); gl.uniform1f(u.uAsp, w / h); gl.uniform1f(u.uTurn, f.turn || 0); gl.uniform1i(u.uNo, 0); gl.bindVertexArray(dynA); gl.disableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.depthMask(true);
        function start(p) { gl.useProgram(p.p); shared(p.u, f, sh); gl.uniformMatrix4fv(p.u.uVP, false, f.vp); return p.u; }
        u = start(P.ground); hues(u); if (o.wrap) gl.uniform2f(u.uO, -GW / 2, Math.floor((f.eye[2] - 3) / (GD / gz)) * (GD / gz)); else gl.uniform2f(u.uO, o.x0, o.z0); gl.bindVertexArray(gv.a); gl.drawElements(gl.TRIANGLES, gi.length, gl.UNSIGNED_INT, 0);
        u = start(P.mesh); gl.uniform3fv(u.uLand, [].concat(air.land[0], air.land[1], air.land[2])); gl.uniform1f(u.uOwn, 0); gl.uniformMatrix4fv(u.uM, false, I); [land, still].forEach(function (m) { gl.bindVertexArray(m.a); gl.drawArrays(gl.TRIANGLES, 0, m.n); });
        gl.uniform1f(u.uOwn, 1); ms.forEach(function (m) { gl.uniformMatrix4fv(u.uM, false, m[1]); gl.bindVertexArray(m[0].a); gl.drawArrays(gl.TRIANGLES, 0, m[0].n); });
        u = start(P.leaf); gl.uniform1f(u.uPass, 0); gl.bindVertexArray(leaves.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, leaves.n);
        if (!air.snow) { u = start(P.grass); hues(u); gl.uniform1f(u.uThin, small ? 1.5 : 1); gl.uniform2f(u.uW, o.wrap ? f.eye[2] - 1 : o.z0, o.wrap || o.z1 - o.z0); gl.bindVertexArray(tv.a); gl.drawArraysInstanced(gl.TRIANGLES, 0, 45, Math.round(TUFTS * (f.sparse || 1))); }
        // the air: flakes, clippings, smoke, and the small lights
        var gn = glowPts.length, extra = f.glows || [], buf = new Float32Array((f.n + gn + extra.length) * 8); if (f.n) buf.set(f.dots.subarray(0, f.n * 8));
        glowPts.concat(extra).forEach(function (g, j) { buf.set([g[0], g[1], g[2], g[3] * (dark ? 1 : .45), g[4][0], g[4][1], g[4][2], dark ? -.9 : -.75], (f.n + j) * 8); });
        if (buf.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.useProgram(P.dot.p); gl.uniformMatrix4fv(P.dot.u.uVP, false, f.vp); gl.uniform1f(P.dot.u.uPx, f.px); gl.bindVertexArray(dynA); gl.bindBuffer(gl.ARRAY_BUFFER, dyn); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STREAM_DRAW); gl.drawArrays(gl.POINTS, 0, buf.length / 8); gl.depthMask(true); gl.disable(gl.BLEND); }
        gl.bindVertexArray(null);
      }
    };
    function hues(u) { var t = L.tall || ['#6f8a45', '#6f8a45', '#7f9a55']; gl.uniform3fv(u.uCa, rgb(L.a || '#8aa35c')); gl.uniform3fv(u.uCb, rgb(L.b || '#6f8a45')); gl.uniform3fv(u.uCt, rgb(t[0])); gl.uniform3fv(u.uCt2, rgb(t[2])); }
    function shared(u, f, sh) {
      gl.uniform3fv(u.uSun, air.sun); gl.uniform3fv(u.uSunC, air.sunC); gl.uniform3fv(u.uSkyC, air.sky); gl.uniform3fv(u.uGndC, air.gnd); gl.uniform3fv(u.uFog, rgb(f.sky[1])); gl.uniform3fv(u.uEye, f.eye); gl.uniform1f(u.uFogK, f.fog || .0042); gl.uniform1f(u.uSnow, air.snow ? 1 : 0); gl.uniform1f(u.uNight, dark ? 1 : 0); gl.uniform1f(u.uTime, f.time || 0);
      gl.uniformMatrix4fv(u.uSh, false, sh); gl.uniform1i(u.uShT, 3); gl.uniform1i(u.uNo, 0); gl.uniform1i(u.uF, 1); gl.uniform1i(u.uZ, 2); gl.uniform4f(u.uR, o.x0, o.z0, o.x1 - o.x0, o.z1 - o.z0); gl.uniform1f(u.uDeep, .34); gl.uniform1f(u.uTall, o.tall || 1); gl.uniform1f(u.uPushH, f.push ? Math.min(1, f.push[3] / HEAP) : 0); if (f.push) gl.uniform4f(u.uPush, f.push[0], f.push[1], Math.sin(f.push[2]), Math.cos(f.push[2]));
      var a = [], b = []; for (var i = 0; i < 4; i++) { var l = dark && f.lamps && f.lamps[i]; a.push.apply(a, l ? [l[0], l[1], l[2], l[3]] : [0, -99, 0, 1]); b.push.apply(b, l ? l[4] : [0, 0, 0]); } gl.uniform4fv(u.uPt, a); gl.uniform3fv(u.uPtC, b);
    }
    return api;
  }

  // The front page's tall look from the street: W, H in CSS pixels, F the focal length, Y0 the height of the vanishing line.
  function lens(W, H, F, Y0, eye, yaw, pitch, near, far) {
    var p = new Float32Array([2 * F / W, 0, 0, 0, 0, 2 * F / H, 0, 0, 0, 1 - 2 * Y0 / H, (far + near) / (far - near), 1, 0, 0, -2 * far * near / (far - near), 0]);
    var c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(pitch), b = Math.sin(pitch); // right (c,0,-s), up, forward (s cos, -sin, c cos): pitch down is positive
    var v = new Float32Array([c, s * b, s * a, 0, 0, a, -b, 0, -s, c * b, c * a, 0, 0, 0, 0, 1]), t = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -eye[0], -eye[1], -eye[2], 1]);
    return mul(p, mul(v, t));
  }
  window.Scene3D = { make: make, lens: lens };
})();
