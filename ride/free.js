// Driving it yourself: the whole lawn on the zero-turn, and a parking lot in the plow truck. ride/drive.js says how each
// machine moves, yard/scene3d.js draws, and ride/ride.js hands over the keys and the words. What is cut stays cut, and
// snow goes where it is pushed: the blade fills, rolls some off its end when it is full, and leaves a pile when it backs up.
(function () {
  'use strict';
  var S3 = window.Scene3D, R = window.RideDrive; if (!S3 || !R) return;
  var Y = R.YARD, L = R.LOT, HOUSE = 9;
  function ss(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  /* ---- the lawn: nobody's house ---- */
  function yardZones(c, U, V, k) {
    c.fillStyle = '#00f'; Y.beds.forEach(function (b) { c.beginPath(); c.ellipse(U(b[0]), V(b[1]), b[2] * k, b[3] * k, 0, 0, 7); c.fill(); }); c.fillRect(U(-18), V(37.4), 36 * k, 3 * k);
    c.fillStyle = '#0f0'; c.fillRect(U(-4.7), V(33.5), 1.4 * k, 7 * k); c.fillRect(U(-4.7), V(33.5), 6.4 * k, 1.4 * k); c.fillStyle = '#f00'; c.fillRect(U(1.5), V(0), 6 * k, 40 * k);
  }
  function yardStand(k) {
    var i, a, x, z, bloom = ['#ffffff', '#e2467f', '#ffcf3a']; k.house(0, HOUSE); k.fence(-18, .6, 38); k.fence(18, .6, 38); k.lamp(-5.5, 33); k.mailbox(.5, -.9);
    Y.beds.forEach(function (b, n) { for (i = 0; i < 5; i++) { a = i * 1.26 + n; k.shrub(b[0] + Math.cos(a) * b[2] * .55, b[1] + Math.sin(a) * b[3] * .55, .36 + (i % 3) * .1, bloom[(i + n) % 3]); } k.stone(b[0] + .3, b[1] - b[3] * .1, .45); });
    for (i = 0; i < 5; i++) k.shrub(-16.4 + i * 2.1, 38.6, .55, bloom[i % 3]); k.shrub(-2.2, 38.6, .5, bloom[1]); k.shrub(-.4, 38.6, .5, bloom[2]); k.firewood(10.4, 38, 9, 4);
    [[-24, 6], [-25, 21], [-23.5, 34], [24, 12], [25.5, 27], [24, 41], [-21, 47], [-12, -15], [9, -16], [-27, -9], [25, -10]].forEach(function (t, n) { k.tree(t[0], t[1], 6.5 + (n % 3), 2.7 + (n % 2) * .5); });
    around(k); for (i = 0; i < 700; i++) { x = k.btw(-17.6, 17.6); z = k.btw(.4, 37); k.leaves.add(x, k.btw(.24, .4), z, k.btw(.025, .045), [k.btw(-.5, .5), .8, k.btw(-.5, .5)], ['#ffd21f', '#f3f4e8', '#c9a0d8'][i % 3], 2); }
  }
  function yardFresh(f) { return function (x, z, q) { f[q] = 255; f[q + 1] = Math.floor(x / 2) & 1 ? 200 : 60; f[q + 2] = f[q + 3] = 0; }; }

  /* ---- the lot: nobody's shop, and no name on it ---- */
  function lotZones(c, U, V, k) {
    var z, s; c.fillStyle = '#f00'; c.fillRect(U(-17), V(6), 34 * k, 32 * k); c.fillRect(U(-4), V(0), 8 * k, 7 * k); c.fillStyle = '#0f0';
    for (z = 10; z <= 35.2; z += 2.8) for (s = -1; s <= 1; s += 2) c.fillRect(U(s < 0 ? -17 : 12), V(z), 5 * k, .17 * k); for (z = 15.6; z <= 29.6; z += 2.8) c.fillRect(U(-5), V(z), 10 * k, .17 * k); c.fillRect(U(-.09), V(15.6), .17 * k, 14 * k);
  }
  function lotStand(k) {
    var m = k.mesh, M = k.M, i, x, wall = '#d9cfbb', trim = '#f4f0e6'; // a long low shop front with an awning and no sign
    m.box(-15, 15, 0, 1, 45.4, 57, '#9c5b45', M.brick, .02); m.box(-15, 15, 1, 5, 45.5, 57, wall, M.siding, 0); m.box(-15.3, 15.3, 5, 5.5, 45.2, 57.3, trim, 0, .04); m.box(-15.6, 15.6, 0, .18, 43.4, 45.5, '#b9b2a4', 0, .03);
    for (i = 0; i < 6; i++) { x = -13.8 + i * 4.8; if (i === 3) { m.box(x + .4, x + 3.2, .18, 2.9, 45.34, 45.5, trim, 0, .02); m.box(x + .55, x + 1.72, .25, 2.75, 45.3, 45.4, '#27414f', M.glass, 0); m.box(x + 1.88, x + 3.05, .25, 2.75, 45.3, 45.4, '#27414f', M.glass, 0); } else { m.box(x - .12, x + 3.7, .95, 2.95, 45.34, 45.5, trim, 0, .02); m.box(x, x + 1.72, 1.07, 2.83, 45.3, 45.4, '#27414f', M.glass, 0); m.box(x + 1.86, x + 3.58, 1.07, 2.83, 45.3, 45.4, '#27414f', M.glass, 0); } }
    for (i = 0; i < 20; i++) m.quad([-15 + i * 1.5, 3.1, 43.9], [-13.5 + i * 1.5, 3.1, 43.9], [-13.5 + i * 1.5, 3.9, 45.5], [-15 + i * 1.5, 3.9, 45.5], i % 2 ? '#f4f0e6' : '#2c4733', M.matte);
    [[-22.7, 13], [22.7, 13], [-22.7, 32], [22.7, 32]].forEach(function (p) { var s = p[0] < 0 ? 1 : -1; m.box(p[0] - .3, p[0] + .3, 0, .9, p[1] - .3, p[1] + .3, '#a8a499', 0, .05); m.rod([p[0], .8, p[1]], [p[0], 6.4, p[1]], .09, '#2b2f33', M.metal, .07); m.rod([p[0], 6.4, p[1]], [p[0] + s * 1.3, 6.55, p[1]], .05, '#2b2f33', M.metal); m.box(p[0] + s * 1.5 - .35, p[0] + s * 1.5 + .35, 6.48, 6.62, p[1] - .16, p[1] + .16, '#fff2cc', M.glow, .03); k.glow(p[0] + s * 1.5, 6.5, p[1], .7, '#ffe2a8'); });
    [[-27, 4], [-28, 16], [-26.5, 27], [-28, 38], [27, 8], [28, 20], [26.5, 30], [28, 41], [-14, -10], [15, -11]].forEach(function (t, n) { if (n % 2) k.tree(t[0], t[1], 7 + (n % 3), 2.8); else k.evergreen(t[0], t[1], 6 + (n % 4)); }); around(k);
  }
  function lotFresh(f, s) { return function (x, z, q, paved) { var e = Math.min(x - L.x0, L.x1 - x, z - L.z0, L.z1 - z); f[q] = paved && z < L.lot.z0 ? 0 : 255 * (.6 + .4 * ss(0, 1.6, e)); f[q + 2] = f[q + 3] = 0; }; }
  function around(k) { for (var i = 0; i < 64; i++) { var a = i / 64 * 6.283, r = k.btw(44, 74), x = Math.sin(a) * r, z = 20 + Math.cos(a) * r; if (i % 3 === 0) k.evergreen(x, z, k.btw(6, 10), true); else k.tree(x, z, k.btw(6, 10), k.btw(2.4, 4), true); } }

  var PLACES = {
    lawn: { o: { x0: Y.x0, x1: Y.x1, z0: Y.z0, z1: Y.z1, res: 12, near: 6, round: true, step: .5, tufts: 120000, zones: yardZones, stand: yardStand, machines: ['mower', 'mowerSeat'] }, start: Y.start, eye: { x0: -20.5, x1: 20.5, z0: -9, z1: 35.8 }, behind: [5.6, 3.5, 4.5], enough: .965 },
    snow: { o: { x0: L.x0, x1: L.x1, z0: L.z0, z1: L.z1, res: 12, near: 6, round: true, step: .17, tufts: 10, tall: 1.45, zones: lotZones, stand: lotStand, machines: ['truckBare', 'blade', 'truckSeat'] }, start: L.start, eye: { x0: -26, x1: 26, z0: -10, z1: 42.6 }, behind: [10.5, 5.9, 5], enough: .95 }
  };

  // canvas: where to draw; half: 'lawn' or 'snow'; look: the colours of the season (ride.js); dark: is the device dark
  window.RideFree = function (canvas, half, look, dark, map) {
    var P = PLACES[half], lawn = half === 'lawn', s = S3.make(canvas, P.o); if (!s) return null;
    s.season(look.season, look, dark, 12);
    var m, load, lift, bits, flakes = [], cam, clock = 0, wheel = 0, api, CAP = s.heap * .92, dots = new Float32Array(1400 * 8), seat = false, stuck = 0;
    // which cells count: the lawn that is not drive, walk or mulch; the lot inside its edges
    var count = [], STEP = 3, MW = Math.floor(s.wide / STEP), MH = Math.floor(s.deep / STEP); (function () { for (var j = 0; j < MH; j++) for (var i = 0; i < MW; i++) { var n = (j * STEP + 1) * s.wide + i * STEP + 1, z = P.o.z0 + (j * STEP + 1.5) / s.res; count.push(lawn ? (s.bare[n] ? 0 : 1) : s.paved[n] && z >= L.lot.z0 && z <= L.lot.z1 ? 1 : 0); } })();
    function fresh() { m = { x: P.start.x, z: P.start.z, a: P.start.a, v: 0, w: 0, s: 0 }; load = lift = wheel = stuck = 0; bits = []; cam = { a: m.a, t: 1 }; s.each(lawn ? yardFresh(s.field) : lotFresh(s.field)); if (lawn) { var d = R.deck(m); s.work(d[0], d[1], d[0], d[1], Y.deck); } api.done = false; api.share = share(); }
    function toDo(n) { var q = n * 4, f = s.field; return lawn ? f[q] > 90 : f[q] > 60 || f[q + 2] > 48; }
    function share() { // how much is done, 0 to 1; and the little map, seen from above
      var all = 0, left = 0, x = map.getContext('2d'), im, d, i, j, n, c, k; if (map.width !== MW || map.height !== MH) { map.width = MW; map.height = MH; } im = x.createImageData(MW, MH); d = im.data;
      for (j = 0; j < MH; j++) for (i = 0; i < MW; i++) { k = j * MW + i; n = (j * STEP + 1) * s.wide + i * STEP + 1; var t = toDo(n), b = s.field[n * 4 + 2]; if (count[k]) { all++; if (t) left++; }
        c = lawn ? (count[k] ? t ? [38, 78, 22] : [150, 205, 84] : s.paved[n] ? [150, 152, 156] : [112, 74, 48]) : b > 48 ? [120, 158, 205] : count[k] ? t ? [244, 248, 252] : [62, 68, 76] : s.paved[n] ? [62, 68, 76] : [206, 218, 230];
        var q = ((MH - 1 - j) * MW + i) * 4; d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = 255; }
      x.putImageData(im, 0, 0); var u = (m.x - P.o.x0) * s.res / STEP, w = MH - (m.z - P.o.z0) * s.res / STEP, r = lawn ? 8 : 12; x.save(); x.translate(u, w); x.rotate(m.a); x.beginPath(); x.moveTo(0, -r); x.lineTo(r * .7, r * .8); x.lineTo(0, r * .4); x.lineTo(-r * .7, r * .8); x.closePath(); x.fillStyle = '#f59e0b'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#1a1206'; x.stroke(); x.restore();
      return 1 - left / Math.max(1, all);
    }
    function finish() { if (lawn) s.clear(); else s.each(function (x, z, q, paved) { if (paved) s.field[q] = s.field[q + 2] = 0; }); load = 0; api.done = true; share(); api.share = 1; }

    /* ---- one moment of driving ---- */
    var since = 0;
    function drive(i, dt) {
      var was = { x: m.x, z: m.z, a: m.a }, out, a, b;
      if (lawn) {
        a = R.deck(m); R.mower(m, i, dt); out = R.keepMower(m); if (out > Math.abs(m.v) * dt * .5) m.v *= .8; b = R.deck(m); if (m.x !== was.x || m.z !== was.z || m.a !== was.a) { s.work(a[0], a[1], b[0], b[1], Y.deck); if (!api.done && s.field) clippings(dt); }
      } else {
        a = R.blade(m); R.truck(m, i, dt, load / CAP); stuck = Math.max(0, stuck - dt);
        if (m.v < 0) { var t = R.tail(m), o = R.tail(was); if (s.deepAt(t[0], t[1]) > .4 && s.deepAt(t[0], t[1]) >= s.deepAt(o[0], o[1])) { m.x = was.x; m.z = was.z; m.a = was.a; m.v = 0; stuck = 1.5; } }
        out = R.keepTruck(m); if (out > Math.abs(m.v) * dt * .5) m.v *= .8; b = R.blade(m);
        if (m.v > .05) { load += s.scoop(b[0], b[1], m.a, Math.hypot(b[0] - a[0], b[1] - a[1]) + .3, L.blade); if (load > CAP) { var e = end(b); s.spill(b[0], b[1], m.a, e, load - CAP); load = CAP; } if (load > .05) powder(dt, b); }
        else if (m.v < -.05 && load > 0) { s.leave(a[0], a[1], was.a, load); load = 0; }
        var up = m.v < -.05 || (i.go < 0) ? .38 : 0; lift += Math.max(-dt * 1.4, Math.min(dt * 1.4, up - lift));
      }
      since += dt; if (since > .18) { since = 0; if (!api.done) { api.share = share(); if (api.share >= P.enough) finish(); } else share(); }
    }
    function end(b) { // a full blade rolls some off one end: the end where more snow is still lying
      function deep(k) { return s.deepAt(b[0] + Math.cos(m.a) * 2.5 * k + Math.sin(m.a) * .5, b[1] - Math.sin(m.a) * 2.5 * k + Math.cos(m.a) * .5); }
      var r = deep(1), l = deep(-1); if (r > .95) r = -1; if (l > .95) l = -1; return Math.abs(r - l) < .002 ? (b[0] * Math.cos(m.a) - (b[1] - 22) * Math.sin(m.a) >= 0 ? 1 : -1) : r > l ? 1 : -1;
    }
    function clippings(dt) { var n = (Math.abs(m.v) + Math.abs(m.w)) * dt * 12, r = Math.random, c = Math.cos(m.a), q = Math.sin(m.a), d = R.deck(m), x = d[0] + c * 1.7, z = d[1] - q * 1.7; if (s.deepAt(x, z) < .01) n *= .35; while (r() < n--) { if (bits.length > 320) return; var o = 1.5 + r() * 2.2, f = (r() - .5) * 1.4; bits.push([d[0] + c * 1.4, .25, d[1] - q * 1.4, c * o + q * f, 1 + r() * 1.4, -q * o + c * f, .7, .03 + r() * .04, r() < .5 ? [.5, .73, .24] : [.29, .5, .14]]); } }
    function powder(dt, b) { var n = m.v * dt * 16 * Math.min(1, .4 + load / CAP), r = Math.random, c = Math.cos(m.a), q = Math.sin(m.a); while (r() < n--) { if (bits.length > 320) return; var k = r() < .5 ? 1 : -1, o = k * (.8 + r() * 1.8), f = m.v * .8 + r(); bits.push([b[0] + c * k * 1.5, .3 + r() * .7, b[1] - q * k * 1.5, c * o + q * f, 1 + r() * 1.8, -q * o + c * f, .6 + r() * .3, .05 + r() * .13, [1, 1, 1]]); } }

    /* ---- the picture ---- */
    function draw(dt, W, H, k, night, snowing) {
      s.size(Math.round(W * k), Math.round(H * k)); clock += dt; var n = 0, dim = night ? .5 : 1, sn = Math.sin(m.a), c = Math.cos(m.a), F = .5 * Math.max(W, H * 1.15), Y0 = H * .42, eye, yaw, pitch;
      function dot(x, y, z, r, q, a) { if (n < 1400) { dots.set([x, y, z, r, q[0] * dim, q[1] * dim, q[2] * dim, a], n * 8); n++; } }
      if (seat) { var ex = lawn ? 0 : -.39, ez = lawn ? -.95 : -.1; eye = [m.x + ex * c + ez * sn, lawn ? 1.86 : 1.8, m.z - ex * sn + ez * c]; yaw = m.a; pitch = lawn ? .24 : .17; }
      else { // behind and above; where a fence or a wall is close behind, nearer and higher
        var B = P.behind, G = P.eye, t = 1; cam.a += (m.a - cam.a) * (dt ? Math.min(1, dt * 4.5) : 1); sn = Math.sin(cam.a); c = Math.cos(cam.a);
        for (; t > .2; t -= .05) { var x = m.x - sn * B[0] * t, z = m.z - c * B[0] * t; if (x > G.x0 && x < G.x1 && z > G.z0 && z < G.z1) break; } cam.t += (t - cam.t) * (dt ? Math.min(1, dt * 5) : 1); t = cam.t;
        eye = [m.x - sn * B[0] * t, B[1] + (1 - t) * (lawn ? 2.4 : 3.4), Math.min(G.z1 + .2, m.z - c * B[0] * t)]; yaw = cam.a; pitch = Math.atan2(eye[1] - .5, B[0] * t + B[2]) * .82; F *= .92;
      }
      if (!lawn) { if (!flakes.length) for (var i = 0; i < 600; i++) flakes.push([Math.random() * 40, Math.random() * 11, Math.random() * 40, .02 + Math.random() * .035, Math.random() * 6]); var mx = eye[0] + Math.sin(yaw) * 16 - 20, mz = eye[2] + Math.cos(yaw) * 16 - 20;
        flakes.forEach(function (f) { if (snowing) { f[4] += dt; f[1] -= (1 + f[3] * 12) * dt; f[0] += Math.sin(f[4]) * .3 * dt; if (f[1] < 0) f[1] = 11; } dot(mx + ((f[0] - mx) % 40 + 40) % 40, f[1], mz + ((f[2] - mz) % 40 + 40) % 40, f[3], [1, 1, 1], .85); }); }
      bits = bits.filter(function (b) { b[6] -= dt; b[4] -= 9 * dt; b[0] += b[3] * dt; b[1] += b[4] * dt; b[2] += b[5] * dt; if (b[6] < 0 || b[1] < 0) return false; dot(b[0], b[1], b[2], b[7], b[8], .9); return true; });
      var warm = [1.5, .95, .42], hs = Math.sin(m.a), hc = Math.cos(m.a), lamps = [[m.x + hs * 7, 1.6, m.z + hc * 7, lawn ? 9 : 12, lawn ? [.9, .82, .62] : [1.9, 1.7, 1.25]]], b = R.blade(m);
      if (lawn) lamps.push([-4, 2.5, 28.2 + HOUSE, 10, warm], [-5.5, 2.6, 33, 9, warm], [4.8, 3, 27.6 + HOUSE, 9, [.9, .55, .25]]); else { var near = [[-21.2, 13], [21.2, 13], [-21.2, 32], [21.2, 32]].sort(function (p, q) { return Math.hypot(p[0] - m.x, p[1] - m.z) - Math.hypot(q[0] - m.x, q[1] - m.z); }); lamps.push([near[0][0], 5.6, near[0][1], 17, [1.3, 1.1, .75]], [near[1][0], 5.6, near[1][1], 17, [1.3, 1.1, .75]], [0, 2.6, 43, 13, warm]); }
      s.render({ vp: S3.lens(W, H, F, Y0, eye, yaw, pitch, .07, 700), eye: eye, hz: 1 - 2 * Y0 / H + 2 * F / H * Math.tan(pitch), turn: yaw * 2 * F / H, centre: [m.x + Math.sin(yaw) * 8, m.z + Math.cos(yaw) * 8], reach: 25, px: F * k, dots: dots, n: n, lamps: lamps, glows: [], time: clock, sky: night ? look.night : look.sky, sparse: api.sparse, fog: lawn ? .004 : .0058,
        push: load > .02 ? [b[0], b[1], m.a, load] : null,
        machines: lawn ? [{ kind: seat ? 'mowerSeat' : 'mower', x: m.x, z: m.z, a: m.a, s: 1.15 }] : seat ? [{ kind: 'truckSeat', x: m.x, z: m.z, a: m.a }] : [{ kind: 'truckBare', x: m.x, z: m.z, a: m.a }, { kind: 'blade', x: m.x, y: lift, z: m.z, a: m.a }] });
    }

    api = {
      half: half, sparse: 1, share: 0, done: false, scene: s,
      fresh: fresh, finish: finish, draw: draw, drive: drive,
      // less motion: one press is one short move, shown as a still. The truck keeps its wheels where they were put.
      nudge: function (d) {
        var i = { go: d === 'u' ? 1 : d === 'd' ? -1 : 0, turn: 0 }, n, T = lawn && !i.go ? 16 : 46; if (!i.go) i.turn = d === 'r' ? 1 : -1;
        if (!lawn) { if (!i.go) { wheel = Math.max(-1, Math.min(1, wheel + i.turn * .5)); m.s = wheel * R.LOCK; return; } i.turn = wheel; m.s = wheel * R.LOCK; if (i.go > 0) lift = 0; }
        for (n = 0; n < T; n++) drive(i, 1 / 60); m.v = m.w = 0; bits = []; since = 1; drive({ go: 0, turn: 0 }, 0);
      },
      halt: function () { m.v = m.w = 0; },
      moving: function () { return !!(m.v || m.w || m.s || bits.length || (lift > .001 && m.v >= 0) || Math.abs(cam.a - m.a) > .002 || stuck); },
      view: function () { seat = !seat; return seat; },
      state: function () { return { half: half, x: m.x, z: m.z, a: m.a, v: m.v, wheels: m.s, load: load / CAP, blade: lift > .1 ? 'up' : 'down', behind: stuck > 0, share: api.share, done: api.done, seat: seat }; }
    };
    fresh(); return api;
  };
})();
