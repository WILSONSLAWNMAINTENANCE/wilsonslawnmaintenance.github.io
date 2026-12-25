// The yard on the front page: one small property, seen from the street, that the visitor works.
// In the growing season the mower follows the pointer and leaves stripes. In winter it is under snow, and the
// truck clears the drive while the snow blower clears the walk. The season is the real one in York County.
// Vanilla JS: no library, no network. The page reads the same without it.
//
// It has two looks. `real` is a drawn 3D scene (yard/scene3d.js, WebGL 2) and is the one a visitor meets; `blocks` is
// the first look, kept, and also what a browser without WebGL 2 shows. The visitor switches; the choice is kept on the
// device as `wilsonslawn-look`, through the cookie's list (cookie/remembers.js). Both looks share everything else here.
//
// How the blocks look is drawn: the ground is a flat picture seen from above (GX x GZ metres). It has three sheets: `base` (what is
// under: stripes, or the cleared drive), `cover` (long grass, or snow) and `shade` (the cover's shadow). Working the
// yard rubs a hole in the cover. Each frame lays the ground down row by row in perspective, then stands the house, the
// trees and the machines on it.
(function () {
  'use strict';
  var root = document.getElementById('yard');
  var canvas = document.getElementById('yard-canvas');
  if (!root || !canvas || !canvas.getContext) return;
  var g = canvas.getContext('2d'), realCanvas = document.getElementById('yard-real');
  if (!g) return;
  var $ = function (id) { return document.getElementById(id); };
  var doc = document.documentElement;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var darkQ = window.matchMedia('(prefers-color-scheme: dark)');

  /* ---- the season ---- */
  function localMonth() { // 1 to 12, in the business's own time zone, wherever the visitor is
    try { return +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'numeric' }).format(new Date()); }
    catch (e) { return new Date().getMonth() + 1; }
  }
  var MONTH = localMonth();
  var NOW = MONTH === 12 || MONTH < 3 ? 'winter' : MONTH < 6 ? 'spring' : MONTH < 9 ? 'summer' : 'fall';
  var season = NOW;

  var LOOK = {
    winter: { sky: ['#d3e0ec', '#eef3f7'], hills: ['#b9c7d3', '#cfdae3', '#e2eaf0'], field: '#e9eff4', roof: '#f4f8fb', crown: null, wood: '#5a4a3f' },
    spring: { sky: ['#cbe7f6', '#eef8f2'], hills: ['#a9c9b0', '#94bd7c', '#86b45e'], field: '#7fae4e', roof: '#565b61', crown: ['#d673a8', '#ef9cc6', '#f9c4de'], wood: '#5d4636',
      tall: ['#4c8428', '#3d701f', '#69a238', '#82b64a'], a: '#97cc4f', b: '#66a62f' },
    summer: { sky: ['#bfe2f8', '#e8f5fa'], hills: ['#93b8a4', '#7ba768', '#6a9a49'], field: '#6d9a3f', roof: '#565b61', crown: ['#2f5f1d', '#437a27', '#5f9a36'], wood: '#5d4636',
      tall: ['#416f21', '#335b19', '#5a8b2e', '#7d9d3f'], a: '#7fba3d', b: '#4b8a22' },
    fall: { sky: ['#dbe6ea', '#fbeedb'], hills: ['#c0a684', '#c08a4e', '#a98f4a'], field: '#a3a052', roof: '#565b61', crown: ['#b4460f', '#de7416', '#f6a72c'], wood: '#5d4636',
      tall: ['#667f2b', '#546c22', '#839a3c', '#a3a24a'], a: '#94b64a', b: '#66902d' }
  };
  var NIGHT = { winter: ['#16233f', '#3a4a6d'], spring: ['#15213b', '#38476a'], summer: ['#13203a', '#32466b'], fall: ['#1c1f38', '#4d4358'] };
  function isDark() { var t = doc.getAttribute('data-theme'); return t ? t === 'dark' : darkQ.matches; }

  /* ---- the camera: a tall look from the street; x to the right, z away from us, y up, in metres ---- */
  var CAM = 13, W = 0, H = 0, dpr = 1, F = 1, Y0 = 0;
  function px(x, z) { return W / 2 + x * F / z; }
  function py(y, z) { return Y0 + (CAM - y) * F / z; }

  /* ---- the ground, seen from above ---- */
  var PX = 40, X0 = -20, X1 = 20, Z0 = 11, Z1 = 30, TW = (X1 - X0) * PX, TH = (Z1 - Z0) * PX;
  function u(x) { return (x - X0) * PX; }
  function v(z) { return (Z1 - z) * PX; }
  var DRIVE = { x0: 1.5, x1: 7.5, z0: 10, z1: 30 };
  var WALK = [{ x0: -4.7, x1: -3.3, z0: 19, z1: 30 }, { x0: -4.7, x1: 1.5, z0: 19, z1: 20.4 }];
  var RINGS = [{ x: -11.5, z: 20.5, r: 1.9 }, { x: 13.5, z: 22, r: 1.4 }];
  var LAWN_FAR = 27.6;

  function sheet() { var c = document.createElement('canvas'); c.width = TW; c.height = TH; return c.getContext('2d'); }
  var base = sheet(), cover = sheet(), shade = sheet(), ground = sheet();
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function between(a, b) { return a + rnd() * (b - a); }

  function rects(c, list, grow) {
    list.forEach(function (r) { c.rect(u(r.x0 - grow), v(r.z1 + grow), (r.x1 - r.x0 + 2 * grow) * PX, (r.z1 - r.z0 + 2 * grow) * PX); });
  }
  function pavedPath(c, grow) { c.beginPath(); rects(c, [DRIVE].concat(WALK), grow); }
  // Only the lawn: everything, less the drive, the walk and the beds. Each piece is taken out by its own clip.
  function clipLawn(c) {
    [DRIVE].concat(WALK).forEach(function (r) { c.beginPath(); c.rect(0, 0, TW, TH); rects(c, [r], 0); c.clip('evenodd'); });
    RINGS.forEach(function (r) { c.beginPath(); c.rect(0, 0, TW, TH); c.moveTo(u(r.x) + r.r * PX, v(r.z)); c.arc(u(r.x), v(r.z), r.r * PX, 0, 7); c.clip('evenodd'); });
    c.beginPath(); c.rect(0, v(LAWN_FAR), TW, TH); c.clip();
  }

  function tile(size, paint) { var c = document.createElement('canvas'); c.width = c.height = size; var t = c.getContext('2d'); paint(t, size); return c; }
  function blades(colours, n, len, width) {
    return tile(256, function (t, s) {
      t.fillStyle = colours[0]; t.fillRect(0, 0, s, s); t.lineWidth = width;
      for (var i = 0; i < n; i++) {
        var x = rnd() * s, y = rnd() * s, dx = between(-.5, .5) * len, dy = -between(.5, 1) * len;
        t.strokeStyle = colours[1 + Math.floor(rnd() * (colours.length - 1))];
        for (var ox = -s; ox <= s; ox += s) for (var oy = -s; oy <= s; oy += s) {
          if (x + ox < -20 || x + ox > s + 20 || y + oy < -20 || y + oy > s + 20) continue;
          t.beginPath(); t.moveTo(x + ox, y + oy); t.lineTo(x + ox + dx, y + oy + dy); t.stroke();
        }
      }
    });
  }
  function speckle(colour, dots, n, r) {
    return tile(256, function (t, s) {
      t.fillStyle = colour; t.fillRect(0, 0, s, s);
      for (var i = 0; i < n; i++) { t.fillStyle = dots[i % dots.length]; t.beginPath(); t.arc(between(r, s - r), between(r, s - r), between(.3, 1) * r, 0, 7); t.fill(); }
    });
  }
  function tint(hex, k) { // k below 1 is darker, above 1 is lighter
    var n = parseInt(hex.slice(1), 16), f = function (c) { return Math.max(0, Math.min(255, Math.round(k <= 1 ? c * k : c + (255 - c) * (k - 1)))); };
    return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')';
  }

  var MOWN_A, MOWN_B;
  function buildGround() {
    seed = 7;
    var L = LOOK[season], snow = season === 'winter';
    [base, cover, shade].forEach(function (c) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, TW, TH); });
    // what is under
    if (snow) { base.fillStyle = '#e9eff4'; base.fillRect(0, 0, TW, TH); }
    else {
      MOWN_A = base.createPattern(blades([L.a, tint(L.a, .93), tint(L.a, 1.12)], 2600, 6, 1), 'repeat');
      MOWN_B = base.createPattern(blades([L.b, tint(L.b, .92), tint(L.b, 1.1)], 2600, 6, 1), 'repeat');
      for (var x = X0, i = 0; x < X1; x += 2, i++) { base.fillStyle = i % 2 ? MOWN_A : MOWN_B; base.fillRect(u(x), 0, 2 * PX, TH); }
    }
    // mulch along the house and round the trees
    var mulch = base.createPattern(speckle('#4d2f20', ['#3b2217', '#65402c', '#5a3726'], 900, 4), 'repeat');
    if (!snow) {
      base.fillStyle = '#8f8a7e'; base.fillRect(u(-10.4), v(LAWN_FAR), 11.9 * PX, 6);
      base.fillStyle = mulch; base.fillRect(u(-10.4), v(Z1), 11.9 * PX, (Z1 - LAWN_FAR) * PX);
      RINGS.forEach(function (r) { base.beginPath(); base.arc(u(r.x), v(r.z), r.r * PX, 0, 7); base.fill(); });
    }
    // the walk and the drive
    base.fillStyle = base.createPattern(speckle('#c3bdb0', ['#b5aea0', '#cfcabf'], 500, 3), 'repeat');
    base.beginPath(); rects(base, WALK, 0); base.fill();
    base.strokeStyle = 'rgba(70,62,50,.35)'; base.lineWidth = 2; base.beginPath();
    for (var z = 20.4; z < 30; z += 1.4) { base.moveTo(u(-4.7), v(z)); base.lineTo(u(-3.3), v(z)); }
    for (x = -3.3; x < 1.5; x += 1.4) { base.moveTo(u(x), v(19)); base.lineTo(u(x), v(20.4)); }
    base.stroke();
    base.fillStyle = base.createPattern(speckle(snow ? '#474d55' : '#5d6167', snow ? ['#3d434b', '#525963'] : ['#53575d', '#686c72'], 700, 3), 'repeat');
    base.beginPath(); rects(base, [DRIVE], 0); base.fill();
    if (snow) { // a cleared drive is never quite bare
      base.fillStyle = 'rgba(240,246,250,.5)';
      for (i = 0; i < 260; i++) { base.beginPath(); base.ellipse(u(between(1.6, 7.4)), v(between(11, 30)), between(1, 5), between(2, 12), 0, 0, 7); base.fill(); }
    }
    // what is on top
    if (snow) {
      cover.fillStyle = '#f6f9fc'; cover.fillRect(0, 0, TW, TH);
      for (i = 0; i < 240; i++) {
        var gx = rnd() * TW, gy = rnd() * TH, gr = between(30, 130), gg = cover.createRadialGradient(gx, gy, 0, gx, gy, gr), blue = rnd() < .55;
        gg.addColorStop(0, blue ? 'rgba(176,198,220,.20)' : 'rgba(255,255,255,.55)'); gg.addColorStop(1, blue ? 'rgba(176,198,220,0)' : 'rgba(255,255,255,0)');
        cover.fillStyle = gg; cover.fillRect(gx - gr, gy - gr, 2 * gr, 2 * gr);
      }
      // the lie of the drive and the walk shows faintly, so there is somewhere to aim
      cover.save(); cover.strokeStyle = 'rgba(120,150,182,.42)'; cover.lineWidth = 5; cover.setLineDash([2, 9]); cover.lineCap = 'round';
      cover.beginPath();
      [[1.5, 30, 1.5, 20.4], [1.5, 19, 1.5, 10], [7.5, 30, 7.5, 10], [-4.7, 30, -4.7, 19], [-4.7, 19, 1.5, 19], [-3.3, 30, -3.3, 20.4], [-3.3, 20.4, 1.5, 20.4]].forEach(function (l) {
        cover.moveTo(u(l[0]), v(l[1])); cover.lineTo(u(l[2]), v(l[3])); });
      cover.stroke(); cover.restore();
    } else {
      cover.save(); clipLawn(cover);
      cover.fillStyle = cover.createPattern(blades(L.tall, 3600, 15, 2), 'repeat'); cover.fillRect(0, 0, TW, TH);
      for (i = 0; i < 90; i++) { // long grass never grows evenly
        gx = rnd() * TW; gy = rnd() * TH; gr = between(30, 100); gg = cover.createRadialGradient(gx, gy, 0, gx, gy, gr);
        gg.addColorStop(0, 'rgba(20,45,8,.22)'); gg.addColorStop(1, 'rgba(20,45,8,0)'); cover.fillStyle = gg; cover.fillRect(gx - gr, gy - gr, 2 * gr, 2 * gr);
      }
      if (season === 'spring') for (i = 0; i < 420; i++) { cover.fillStyle = rnd() < .75 ? '#ffd83a' : '#f7f4e6'; cover.beginPath(); cover.arc(rnd() * TW, rnd() * TH, between(2.4, 4.2), 0, 7); cover.fill(); }
      if (season === 'summer') for (i = 0; i < 380; i++) { cover.fillStyle = 'rgba(243,244,232,.85)'; cover.beginPath(); cover.arc(rnd() * TW, rnd() * TH, between(1.5, 3), 0, 7); cover.fill(); }
      if (season === 'fall') for (i = 0; i < 3000; i++) {
        var lx = rnd() < .5 ? u(-11.5 + (rnd() + rnd() - 1) * 9) : rnd() * TW, lz = rnd() * TH;
        cover.fillStyle = ['#d9601a', '#f0a02a', '#b03a12', '#e8c04a', '#8f4a1c'][i % 5]; cover.beginPath(); cover.ellipse(lx, lz, between(3.5, 6.5), between(2, 3.4), rnd() * 3, 0, 7); cover.fill();
      }
      cover.restore();
    }
    shade.drawImage(cover.canvas, 0, 0); shade.globalCompositeOperation = 'source-in';
    shade.fillStyle = snow ? '#33507a' : '#16300a'; shade.fillRect(0, 0, TW, TH);
    shade.globalCompositeOperation = 'source-over';
    lay(0, 0, TW, TH);
  }
  // Put the three sheets together again, only where something changed.
  function lay(x, y, w, h) {
    x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y)); w = Math.min(TW - x, Math.ceil(w)); h = Math.min(TH - y, Math.ceil(h));
    if (w <= 0 || h <= 0) return;
    ground.save(); ground.beginPath(); ground.rect(x, y, w, h); ground.clip();
    ground.drawImage(base.canvas, x, y, w, h, x, y, w, h);
    ground.globalAlpha = season === 'winter' ? .5 : .45; ground.drawImage(shade.canvas, 4, 7); ground.globalAlpha = 1;
    ground.drawImage(cover.canvas, x, y, w, h, x, y, w, h);
    ground.restore();
  }

  /* ---- how much is done ---- */
  var CELL = .5, CW = Math.round((X1 - X0) / CELL), CH = Math.round((Z1 - Z0) / CELL), cells, left, total, done;
  function inside(r, x, z) { return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1; }
  function paved(x, z) { return inside(DRIVE, x, z) || inside(WALK[0], x, z) || inside(WALK[1], x, z); }
  function countCells() {
    cells = new Uint8Array(CW * CH); left = 0;
    for (var j = 0; j < CH; j++) for (var i = 0; i < CW; i++) {
      var x = X0 + (i + .5) * CELL, z = Z0 + (j + .5) * CELL, sx = px(x, z), ok;
      if (season === 'winter') ok = paved(x, z) && z < 29.6;
      else ok = !paved(x, z) && z > 11.6 && z < 27 && Math.abs(x) < 18 && !RINGS.some(function (r) { return Math.hypot(x - r.x, z - r.z) < r.r + .3; });
      if (ok && sx > 6 && sx < W - 6) { cells[j * CW + i] = 1; left++; }
    }
    total = Math.max(1, left); done = false;
  }

  /* ---- working the ground ---- */
  function rub(x0, z0, x1, z1, width, back) {
    var dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz);
    if (d < .01) return;
    var ux = dx / d, uz = dz / d, ax = x0 - ux * back, az = z0 - uz * back, bx = x1 + ux * back, bz = z1 + uz * back, snow = season === 'winter';
    if (!snow) {
      base.save(); clipLawn(base); base.lineWidth = width * PX; base.beginPath(); base.moveTo(u(ax), v(az)); base.lineTo(u(bx), v(bz));
      base.strokeStyle = MOWN_B; base.stroke(); base.globalAlpha = Math.max(0, Math.min(1, .5 + uz * .75)); base.strokeStyle = MOWN_A; base.stroke(); base.restore();
    }
    [cover, shade].forEach(function (c) {
      c.save(); if (snow) { pavedPath(c, .12); c.clip(); }
      c.globalCompositeOperation = 'destination-out'; c.lineWidth = width * PX; c.beginPath(); c.moveTo(u(ax), v(az)); c.lineTo(u(bx), v(bz)); c.stroke(); c.restore();
    });
    var pad = width / 2 + 1.4, x = Math.min(ax, bx) - pad, X = Math.max(ax, bx) + pad, z = Math.min(az, bz) - pad, Z = Math.max(az, bz) + pad;
    if (snow) bank(ax, az, bx, bz, width);
    if (scene) scene.work(ax, az, bx, bz, width);
    lay(u(x), v(Z), (X - x) * PX, (Z - z) * PX);
    for (var j = Math.max(0, Math.floor((z - Z0) / CELL)); j < Math.min(CH, (Z - Z0) / CELL); j++) for (var i = Math.max(0, Math.floor((x - X0) / CELL)); i < Math.min(CW, (X - X0) / CELL); i++) {
      if (!cells[j * CW + i]) continue;
      var cx = X0 + (i + .5) * CELL - ax, cz = Z0 + (j + .5) * CELL - az, t = Math.max(0, Math.min(d + 2 * back, cx * ux + cz * uz));
      if (Math.hypot(cx - ux * t, cz - uz * t) <= width / 2 + .05) { cells[j * CW + i] = 0; left--; }
    }
  }
  // Snow pushed aside stands up along the edge.
  function bank(ax, az, bx, bz, width) {
    var d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .35), blobs = [];
    for (var k = 0; k <= n; k++) {
      var x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n;
      [-1, 1].forEach(function (s) {
        var ex, ez = z;
        if (inside(DRIVE, x, z)) { ex = s < 0 ? DRIVE.x0 : DRIVE.x1; if (Math.abs(x - ex) > width / 2 + .3) return; ex += s * between(.2, .75); if (s < 0 && z > 18.8 && z < 20.6) return; }
        else if (z > 20.4 && x < -3) ex = (s < 0 ? -4.7 : -3.3) + s * between(.1, .4);
        else { ex = x; ez = (s < 0 ? 19 : 20.4) + s * between(.1, .4); if (s > 0 && x < -3.2) return; }
        blobs.push([u(ex), v(ez), between(.12, .34) * PX]);
      });
    }
    blobs.forEach(function (b) { cover.fillStyle = 'rgba(126,155,188,.30)'; cover.beginPath(); cover.arc(b[0] + 2, b[1] + 5, b[2], 0, 7); cover.fill(); });
    blobs.forEach(function (b) { cover.fillStyle = 'rgba(255,255,255,.8)'; cover.beginPath(); cover.arc(b[0], b[1], b[2], 0, 7); cover.fill(); });
  }
  function clearAll() {
    [cover, shade].forEach(function (c) {
      c.save(); if (season === 'winter') { pavedPath(c, .12); c.clip(); } c.globalCompositeOperation = 'destination-out'; c.fillRect(0, 0, TW, TH); c.restore();
    });
    if (season === 'winter') { bank(3.15, 11, 3.15, 30, 3.4); bank(5.85, 11, 5.85, 30, 3.4); bank(-4, 20.4, -4, 29.6, 1.7); bank(-4, 19.7, 1.4, 19.7, 1.7); }
    left = 0; lay(0, 0, TW, TH); if (scene) scene.clear();
  }

  /* ---- the machines ---- */
  var mower, truck, blower, me, target, auto, bits;
  function park() {
    mower = { kind: 'mower', x: -9, z: 12.6, a: 0, w: 2.1, max: 12, go: 0 };
    truck = { kind: 'truck', x: 3.15, z: 26.9, a: Math.PI, w: 3.4, max: 10, go: 0 };
    blower = { kind: 'blower', x: -4, z: 28.6, a: Math.PI, w: 1.7, max: 5, go: 0 };
    me = season === 'winter' ? truck : mower; target = null; auto = null; bits = [];
  }
  function clampTo(m, p) {
    if (m.kind === 'mower') { p.x = Math.max(-18.6, Math.min(18.6, p.x)); p.z = Math.max(11.9, Math.min(26.5, p.z)); }
    if (m.kind === 'truck') { p.x = Math.max(3.15, Math.min(5.85, p.x)); p.z = Math.max(14.1, Math.min(27.2, p.z)); }
    if (m.kind === 'blower') { // along the walk: down from the door, then across to the drive
      var ax = -4, az = Math.max(19.7, Math.min(28.6, p.z)), bx = Math.max(-4, Math.min(2, p.x)), bz = 19.7;
      if (Math.hypot(p.x - ax, p.z - az) < Math.hypot(p.x - bx, p.z - bz)) { p.x = ax; p.z = az; } else { p.x = bx; p.z = bz; }
    }
    return p;
  }
  function turn(from, to, most) { var d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.max(-most, Math.min(most, d)); }

  function step(m, dt) {
    m.go = 0;
    if (!target) return;
    var quick = auto && auto.quick ? 2.1 : 1, tx = target.x, tz = target.z, dx = tx - m.x, dz = tz - m.z, dist = Math.hypot(dx, dz), ox = m.x, oz = m.z;
    if (dist < .15) return;
    if (m.kind === 'truck') { // it keeps its nose to the street: forward to push, back to come again
      var vx = Math.max(-6, Math.min(6, dx * 5)) * quick, vz = Math.max(-m.max, Math.min(m.max, dz * 4)) * quick;
      m.x += vx * dt; m.z += vz * dt;
      var lean = Math.max(-.45, Math.min(.45, vx / (Math.abs(vz) + 6)));
      m.a = turn(m.a, Math.PI - (vz > 0 ? -lean : lean), 4 * dt); clampTo(m, m);
      m.go = Math.hypot(m.x - ox, m.z - oz) / dt;
      if (m.go > .05) { rub(m.x, m.z + 2.6, m.x, m.z - 3.2, m.w, 0); throwBits(m, dt); }
      return;
    }
    var want = Math.atan2(dx, dz); m.a = turn(m.a, want, 8 * quick * dt);
    var facing = Math.cos(want - m.a), sp = Math.min(m.max * quick, dist * 5) * Math.max(.06, facing > 0 ? facing * facing : 0);
    m.x += Math.sin(m.a) * sp * dt; m.z += Math.cos(m.a) * sp * dt; clampTo(m, m);
    if (m.kind === 'mower') RINGS.concat([{ x: -2.3, z: 21.3, r: .2 }]).forEach(function (r) { // round the trees and the lamp, not through them
      var ex = m.x - r.x, ez = m.z - r.z, e = Math.hypot(ex, ez) || 1, keep = r.r + .95;
      if (e < keep) { m.x = r.x + ex / e * keep; m.z = r.z + ez / e * keep; m.x += ez / e * .04; }
    });
    m.go = Math.hypot(m.x - ox, m.z - oz) / dt;
    if (m.go > .05) { rub(ox, oz, m.x, m.z, m.w, .28); throwBits(m, dt); }
  }

  function throwBits(m, dt) {
    var n = Math.min(6, m.go * dt * 9), fx = Math.sin(m.a), fz = Math.cos(m.a), snow = season === 'winter', L = LOOK[season];
    while (rnd() < n--) {
      if (bits.length > 260) return;
      var side = m.kind === 'truck' ? (rnd() < .5 ? -1 : 1) : 1, reach = m.kind === 'truck' ? 3 : m.kind === 'blower' ? 1 : .2, out = m.kind === 'truck' ? 1.5 : m.kind === 'blower' ? .1 : 1;
      var power = m.kind === 'blower' ? between(3, 6) : between(1.5, 4);
      bits.push({ x: m.x + fx * reach + fz * side * out, y: m.kind === 'blower' ? 1.3 : .3, z: m.z + fz * reach - fx * side * out,
        vx: fz * side * power + between(-1, 1), vy: m.kind === 'blower' ? between(3, 6) : between(1, 3), vz: -fx * side * power + between(-1, 1), t: between(.35, .9),
        c: snow ? (rnd() < .7 ? '#ffffff' : '#cfdeec') : season === 'fall' && rnd() < .6 ? ['#d9601a', '#f0a02a', '#b03a12'][Math.floor(rnd() * 3)] : (rnd() < .5 ? L.a : L.tall[0]), s: snow ? between(.05, .17) : between(.04, .1) });
    }
  }

  // Solid shapes made of boxes: [x0,x1, y0,y1, z0,z1, colour], front is +z. Far faces are painted first.
  var LIME = '#8bc53f';
  var MACHINES = {
    mower: [[-1.02, 1.02, .18, .42, -.35, .85, '#c8261c'], [-.5, .5, .42, .72, -1.15, .75, '#2b2e33'], [-.42, .42, .72, 1.02, -1.25, -.55, '#17191c'], [-.36, .36, .72, .92, -.4, .2, '#3a3d43'],
      [-.36, .36, .92, 1.45, -.48, -.32, '#3a3d43'], [-.78, -.5, 0, .82, -1.15, -.3, '#141517'], [.5, .78, 0, .82, -1.15, -.3, '#141517'], [-.72, -.52, 0, .4, .85, 1.25, '#141517'], [.52, .72, 0, .4, .85, 1.25, '#141517'],
      [-.27, .27, .95, 1.6, -.3, .05, LIME], [-.27, .27, .9, 1.08, .05, .55, '#3d4d63'], [-.17, .17, 1.62, 1.95, -.28, .04, '#d9a47c'], [-.19, .19, 1.92, 2.06, -.3, .2, '#23401a'],
      [-.42, -.34, .72, 1.3, .35, .45, '#101214'], [.34, .42, .72, 1.3, .35, .45, '#101214']],
    truck: [[-1.05, 1.05, .55, 1.2, -2.7, 2.2, '#22252a'], [-1, 1, 1.2, 1.32, .7, 2.2, '#2c3036'], [-.96, .96, 1.2, 1.95, -.9, .75, '#8fb0c4'], [-.98, .98, 1.95, 2.08, -.95, .7, '#22252a'],
      [-1.05, -.92, 1.2, 1.5, -2.7, -.9, '#22252a'], [.92, 1.05, 1.2, 1.5, -2.7, -.9, '#22252a'], [-1.05, 1.05, 1.2, 1.5, -2.8, -2.66, '#22252a'],
      [-1.12, -.8, 0, .85, 1.1, 1.95, '#121315'], [.8, 1.12, 0, .85, 1.1, 1.95, '#121315'], [-1.12, -.8, 0, .85, -2.1, -1.25, '#121315'], [.8, 1.12, 0, .85, -2.1, -1.25, '#121315'],
      [-.95, -.6, .8, 1.05, 2.2, 2.26, '#fff3c4'], [.6, .95, .8, 1.05, 2.2, 2.26, '#fff3c4'], [-.4, .4, .3, .55, 2.2, 3, '#3a3d43'], [-1.7, 1.7, .08, .98, 3, 3.18, '#f2b90f'], [-1.7, 1.7, .98, 1.06, 2.95, 3.22, '#c8930a'], [-.18, .18, 2.08, 2.26, -.3, .05, '#ff9d1e']],
    blower: [[-.62, .62, .06, .75, .55, 1.05, '#d3271c'], [-.34, .34, .35, .95, -.05, .55, '#24272c'], [-.12, .12, .75, 1.35, .6, .82, '#d3271c'], [-.5, -.34, 0, .5, -.1, .4, '#141517'], [.34, .5, 0, .5, -.1, .4, '#141517'],
      [-.38, -.32, .8, 1.05, -.7, 0, '#33363b'], [.32, .38, .8, 1.05, -.7, 0, '#33363b'], [-.24, -.04, 0, .8, -1.05, -.8, '#2f3b52'], [.04, .24, 0, .8, -1.05, -.8, '#2f3b52'],
      [-.32, .32, .8, 1.5, -1.12, -.72, LIME], [-.17, .17, 1.5, 1.82, -1.08, -.76, '#d9a47c'], [-.2, .2, 1.74, 1.98, -1.1, -.74, '#23401a']]
  };
  var FACES = [[[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0], 1.13], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0], .86], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], .92], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0], .74], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1], .98]];
  function drawMachine(m) {
    var c = Math.cos(m.a), s = Math.sin(m.a), list = [], big = m.kind === 'truck' ? 1 : 1.22;
    g.fillStyle = season === 'winter' ? 'rgba(30,50,84,.26)' : 'rgba(10,28,4,.32)'; g.beginPath();
    g.ellipse(px(m.x + .25, m.z), py(0, m.z), (m.kind === 'truck' ? 1.7 : 1.25) * F / m.z, (m.kind === 'truck' ? 2.9 - Math.abs(s) : 1.3) * F * CAM / m.z / m.z, 0, 0, 7); g.fill();
    MACHINES[m.kind].forEach(function (b) {
      FACES.forEach(function (f) {
        var pts = [], far = 0;
        for (var i = 0; i < 4; i++) {
          var lx = b[f[i][0]] * big, ly = b[2 + f[i][1]] * big, lz = b[4 + f[i][2]] * big, x = m.x + lx * c + lz * s, z = m.z - lx * s + lz * c;
          pts.push(px(x, z), py(ly, z)); far += x * x + z * z + (CAM - ly) * (CAM - ly);
        }
        var area = 0; for (i = 0; i < 4; i++) { var j = (i + 1) % 4; area += pts[2 * i] * pts[2 * j + 1] - pts[2 * j] * pts[2 * i + 1]; }
        if (area > 0) list.push([far, pts, tint(b[6], f[4])]);
      });
    });
    list.sort(function (a, b) { return b[0] - a[0]; });
    list.forEach(function (q) { var p = q[1]; g.fillStyle = q[2]; g.strokeStyle = q[2]; g.lineWidth = .6; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.lineTo(p[6], p[7]); g.closePath(); g.fill(); g.stroke(); });
  }

  /* ---- what stands still ---- */
  function poly(c, list, fill) { c.fillStyle = fill; c.beginPath(); list.forEach(function (p, i) { var x = px(p[0], p[2]), y = py(p[1], p[2]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); c.fill(); }
  function wall(c, x0, x1, y0, y1, fill, z) { z = z || 30; poly(c, [[x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z]], fill); }
  var back = document.createElement('canvas'), LIGHTS = [];
  function pane(c, x, y, w, h) {
    wall(c, x - .14, x + w + .14, y - .14, y + h + .14, '#ffffff'); wall(c, x, x + w, y, y + h, '#5f7f94');
    wall(c, x + w / 2 - .04, x + w / 2 + .04, y, y + h, '#ffffff'); wall(c, x, x + w, y + h / 2 - .04, y + h / 2 + .04, '#ffffff'); LIGHTS.push([x, y, w, h]);
  }
  function shutters(c, x, y, w, h) { wall(c, x - .62, x - .2, y - .08, y + h + .08, '#2f4a35'); wall(c, x + w + .2, x + w + .62, y - .08, y + h + .08, '#2f4a35'); }
  function buildBack() {
    back.width = canvas.width; back.height = canvas.height; LIGHTS = []; seed = 21;
    var c = back.getContext('2d'), L = LOOK[season], snow = season === 'winter', i, x, y; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var hz = py(0, 60), sky = c.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, L.sky[0]); sky.addColorStop(1, L.sky[1]); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    // the hills of southern York County, three deep
    [[.62, .16, 260], [.80, .10, 190], [.98, .06, 330]].forEach(function (h, n) {
      c.fillStyle = L.hills[n]; c.beginPath(); c.moveTo(0, H);
      for (x = 0; x <= W + 8; x += 8) { var q = (x - W / 2) / h[2]; y = hz * h[0] - (Math.sin(q + n * 2.1) + .5 * Math.sin(q * 2.3 + n)) * hz * h[1]; c.lineTo(x, y); }
      c.lineTo(W, H); c.closePath(); c.fill();
      if (n < 2) for (i = 0; i < W / 26; i++) { // a line of far trees
        x = rnd() * W; q = (x - W / 2) / h[2]; y = hz * h[0] - (Math.sin(q + n * 2.1) + .5 * Math.sin(q * 2.3 + n)) * hz * h[1];
        c.fillStyle = tint(L.hills[n], snow ? .86 : .88); c.beginPath(); c.ellipse(x, y, between(4, 11), between(3, 7), 0, 0, 7); c.fill();
      }
    });
    c.fillStyle = L.field; c.fillRect(0, hz, W, H - hz);
    for (i = 0; i < 26; i++) { // trees behind the house
      var tz = between(36, 54), tx = between(-46, 46), r = between(1.8, 3.4), k = F / tz, col = snow ? '#8d99a3' : L.crown[0]; if (season === 'spring') col = '#6d9c48';
      if (i % 3 === 0) { c.fillStyle = snow ? '#61776c' : '#35573a'; c.beginPath(); c.moveTo(px(tx, tz), py(r * 3.1, tz)); c.lineTo(px(tx - r * .8, tz), py(0, tz)); c.lineTo(px(tx + r * .8, tz), py(0, tz)); c.fill(); continue; }
      if (snow) { // bare, with the sky showing through
        c.lineCap = 'round'; c.strokeStyle = '#87929c';
        TWIGS.forEach(function (t) { var hgt = r * 3.1 * k; c.lineWidth = Math.max(.6, t[4] * hgt * .8); c.beginPath(); c.moveTo(px(tx, tz) + t[0] * hgt, py(0, tz) - t[1] * hgt); c.lineTo(px(tx, tz) + t[2] * hgt, py(0, tz) - t[3] * hgt); c.stroke(); });
        continue;
      }
      for (var b = 0; b < 6; b++) { c.fillStyle = tint(col, b < 3 ? .86 : 1.08); c.beginPath(); c.arc(px(tx, tz) + between(-.7, .7) * r * k, py(r * 1.6, tz) + between(-.6, .4) * r * k, r * k * between(.5, .75), 0, 7); c.fill(); }
    }
    // the house: a farmhouse front, a porch and a garage; nobody's house in particular
    var side = '#efe9da';
    wall(c, -9.4, -8, 6, 10.6, '#8c4a38', 32); wall(c, -9.55, -7.85, 10.5, 10.8, '#6f3828', 32); if (snow) wall(c, -9.55, -7.85, 10.8, 11.05, '#ffffff', 32);
    poly(c, [[1, 3.5, 29.6], [1, 6.2, 33], [8.4, 6.2, 33], [8.7, 3.5, 29.6]], L.roof);
    wall(c, 1.2, 8.4, 0, 3.6, tint(side, .95));
    poly(c, [[-10.7, 5.7, 29.6], [-10.1, 9.2, 34], [1.1, 9.2, 34], [1.7, 5.7, 29.6]], snow ? L.roof : tint(L.roof, .92));
    wall(c, -10.3, 1.3, 0, 5.8, side);
    c.strokeStyle = 'rgba(110,98,72,.20)'; c.lineWidth = 1; c.beginPath();
    for (y = .7; y < 5.8; y += .34) { c.moveTo(px(-10.3, 30), py(y, 30)); c.lineTo(px(1.3, 30), py(y, 30)); if (y < 3.5) { c.moveTo(px(1.3, 30), py(y, 30)); c.lineTo(px(8.4, 30), py(y, 30)); } } c.stroke();
    poly(c, [[-6.6, 5.6, 29.8], [-4, 8.2, 29.8], [-1.4, 5.6, 29.8]], tint(side, .97)); poly(c, [[-7, 5.3, 29.7], [-4, 8.5, 29.7], [-1, 5.3, 29.7], [-1.5, 5.3, 29.7], [-4, 8, 29.7], [-6.5, 5.3, 29.7]], snow ? '#ffffff' : '#474b50');
    wall(c, -10.3, 1.3, 0, .6, '#9c958a'); wall(c, 1.3, 8.4, 0, .3, '#9c958a');
    [[-9.2, 3.5], [-1.1, 3.5], [-9.2, 1.1], [-1.1, 1.1]].forEach(function (p) { shutters(c, p[0], p[1], 1.4, 1.6); pane(c, p[0], p[1], 1.4, 1.6); });
    pane(c, -4.7, 3.7, 1.4, 1.3); pane(c, -4.35, 6.1, .7, .9);
    wall(c, -4.75, -3.25, .3, 2.75, '#ffffff'); wall(c, -4.55, -3.45, .3, 2.6, '#24492e'); wall(c, -4.4, -3.6, 1.75, 2.4, '#8fb0b8'); LIGHTS.push([-4.4, 1.75, .8, .65]);
    poly(c, [[-6.6, 3, 28.6], [-6.4, 3.5, 30], [-1.6, 3.5, 30], [-1.4, 3, 28.6]], snow ? '#ffffff' : '#565b61'); poly(c, [[-6.6, 2.8, 28.6], [-6.6, 3, 28.6], [-1.4, 3, 28.6], [-1.4, 2.8, 28.6]], '#ffffff');
    [-6.4, -5.1, -3.1, -1.8].forEach(function (p) { wall(c, p, p + .2, 0, 2.8, '#ffffff', 28.7); });
    wall(c, 2, 7.6, 0, 2.7, '#ffffff'); wall(c, 2.15, 7.45, 0, 2.55, '#dcd6c6'); c.strokeStyle = 'rgba(90,80,60,.35)'; c.beginPath();
    for (y = .64; y < 2.5; y += .64) { c.moveTo(px(2.15, 30), py(y, 30)); c.lineTo(px(7.45, 30), py(y, 30)); } c.stroke();
    for (i = 0; i < 4; i++) { wall(c, 2.4 + i * 1.28, 3.35 + i * 1.28, 2.02, 2.42, '#5f7f94'); LIGHTS.push([2.4 + i * 1.28, 2.02, .95, .4]); }
  }

  function ball(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  var TWIGS = (function () { // one bare tree, grown once: [x0,y0,x1,y1,width] in units of its height
    var out = []; seed = 5;
    (function grow(x, y, a, len, wd, n) {
      var X = x + Math.sin(a) * len, Y = y + Math.cos(a) * len; out.push([x, y, X, Y, wd]);
      if (n) for (var i = 0, k = n > 4 ? 3 : 2; i < k; i++) grow(X, Y, a + between(.22, .62) * (i % 2 ? 1 : -1) * (i === 2 ? .3 : 1), len * between(.66, .82), wd * .62, n - 1);
    })(0, 0, 0, .27, .055, 6);
    return out;
  })();
  function tree(x, z, tall, spread, colours) {
    var k = F / z, bx = px(x, z), by = py(0, z), L = LOOK[season], i;
    g.fillStyle = season === 'winter' ? 'rgba(70,98,136,.16)' : 'rgba(14,40,6,.22)'; g.beginPath(); g.ellipse(bx + .8 * k, by + .1 * k, spread * k, spread * .42 * k, 0, 0, 7); g.fill();
    if (!colours) {
      g.lineCap = 'round';
      TWIGS.forEach(function (t) { g.strokeStyle = L.wood; g.lineWidth = Math.max(.7, t[4] * tall * k); g.beginPath(); g.moveTo(bx + t[0] * tall * k, by - t[1] * tall * k); g.lineTo(bx + t[2] * tall * k, by - t[3] * tall * k); g.stroke(); });
      TWIGS.forEach(function (t) { if (t[4] < .008) return; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = Math.max(.7, t[4] * tall * k * .5); g.beginPath(); g.moveTo(bx + t[0] * tall * k - 1, by - t[1] * tall * k - t[4] * tall * k * .3); g.lineTo(bx + t[2] * tall * k - 1, by - t[3] * tall * k - t[4] * tall * k * .3); g.stroke(); });
      return;
    }
    g.strokeStyle = L.wood; g.lineCap = 'round'; g.lineWidth = .3 * k; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - tall * .5 * k); g.moveTo(bx, by - tall * .32 * k); g.lineTo(bx - spread * .4 * k, by - tall * .6 * k); g.moveTo(bx, by - tall * .36 * k); g.lineTo(bx + spread * .4 * k, by - tall * .62 * k); g.stroke();
    var s0 = seed; seed = Math.round(Math.abs(x) * 97 + 11);
    for (i = 0; i < 62; i++) {
      var a = rnd() * 6.283, d = Math.sqrt(rnd()) * spread, ox = Math.cos(a) * d, oy = Math.sin(a) * d * .68, lit = i < 24 ? 0 : (oy - ox * .4) > between(-.6, .8) * spread * .7 ? 2 : 1;
      ball(bx + ox * k, by - (tall * .68 + oy) * k, between(.26, .42) * spread * k * (i < 24 ? 1.1 : .62), colours[lit]);
    }
    seed = s0;
  }
  function evergreen(x, z, tall) {
    var k = F / z, bx = px(x, z), by = py(0, z), snow = season === 'winter';
    for (var i = 0; i < 5; i++) {
      var y = by - (tall * (.04 + i * .18)) * k, w = tall * (.34 - i * .055) * k, h = tall * .34 * k;
      g.fillStyle = i % 2 ? '#2c5638' : '#264b31'; g.beginPath(); g.moveTo(bx, y - h); g.lineTo(bx - w, y); g.quadraticCurveTo(bx, y + h * .16, bx + w, y); g.fill();
      if (snow) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(bx, y - h); g.lineTo(bx - w * .72, y - h * .27); g.quadraticCurveTo(bx - w * .3, y - h * .42, bx - w * .06, y - h * .26); g.quadraticCurveTo(bx + w * .2, y - h * .46, bx + w * .4, y - h * .56); g.fill(); }
    }
  }
  function shrub(x, z, r, n) {
    var k = F / z, bx = px(x, z), by = py(0, z), snow = season === 'winter', L = LOOK[season];
    ball(bx, by - r * .7 * k, r * k, '#35602c'); ball(bx - r * .3 * k, by - r * .95 * k, r * .62 * k, '#4a7c37');
    if (snow) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(bx, by - r * .78 * k, r * .98 * k, Math.PI * 1.04, Math.PI * 1.96); g.quadraticCurveTo(bx, by - r * 1.2 * k, bx - r * .97 * k, by - r * .9 * k); g.fill(); return; }
    if (season === 'fall') return;
    var cols = season === 'spring' ? ['#fff', '#f59ac6', '#ffd83a'] : ['#e2467f', '#ffcf3a', '#fff'];
    for (var i = 0; i < 9; i++) ball(bx + Math.cos(i * 2.4 + n) * r * .7 * k, by - (r * .85 + Math.sin(i * 2.4 + n) * r * .55) * k, Math.max(1, .09 * k), cols[n % 3]);
  }
  function lamp() {
    var x = px(-2.3, 21.3), y = py(0, 21.3), k = F / 21.3; g.fillStyle = '#1f2326'; g.fillRect(x - .07 * k, y - 2.3 * k, .14 * k, 2.3 * k); g.fillRect(x - .26 * k, y - 2.4 * k, .52 * k, .12 * k);
    g.fillStyle = isDark() ? '#ffe9a8' : '#e9e3cc'; g.fillRect(x - .2 * k, y - 2.85 * k, .4 * k, .46 * k); g.fillStyle = season === 'winter' ? '#ffffff' : '#1f2326'; g.beginPath(); g.moveTo(x - .32 * k, y - 2.83 * k); g.lineTo(x, y - 3.15 * k); g.lineTo(x + .32 * k, y - 2.83 * k); g.fill();
  }
  function mailbox() {
    var x = px(8.5, 13.4), y = py(0, 13.4), k = F / 13.4; g.fillStyle = '#7a5b40'; g.fillRect(x - .08 * k, y - 1.2 * k, .16 * k, 1.2 * k);
    g.fillStyle = '#2f4a35'; g.beginPath(); g.moveTo(x - .3 * k, y - 1.15 * k); g.lineTo(x - .3 * k, y - 1.5 * k); g.arc(x, y - 1.5 * k, .3 * k, Math.PI, 0); g.lineTo(x + .3 * k, y - 1.15 * k); g.fill(); g.fillStyle = '#c8261c'; g.fillRect(x + .3 * k, y - 1.75 * k, .07 * k, .42 * k);
    if (season === 'winter') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y - 1.8 * k, .34 * k, .13 * k, 0, 0, 7); g.fill(); }
  }
  function firewood() {
    var k = F / 28.8, y = py(0, 28.8), s0 = seed; seed = 3;
    for (var r = 0; r < 5; r++) for (var i = 0; i < 9 - (r > 3 ? 1 : 0); i++) { var x = px(10.6 + i * .42 + (r % 2) * .2, 28.8); ball(x, y - (.2 + r * .36) * k, .215 * k, '#6b4327'); ball(x, y - (.2 + r * .36) * k, .165 * k, ['#d7a86e', '#c9955a', '#e0b680'][Math.floor(rnd() * 3)]); }
    if (season === 'winter') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(px(12.4, 28.8), y - 1.95 * k, 2 * k, .2 * k, 0, 0, 7); g.fill(); }
    seed = s0;
  }
  function fence(z0, z1) {
    [-20.2, 20.2].forEach(function (x) {
      g.strokeStyle = season === 'winter' ? '#7b6b5d' : '#c9b48c'; g.lineCap = 'butt';
      for (var z = z1; z >= z0; z -= 2.4) { g.lineWidth = .16 * F / z; g.beginPath(); g.moveTo(px(x, z), py(0, z)); g.lineTo(px(x, z), py(1.2, z)); g.stroke(); if (z - 2.4 < z0) break; [.5, 1].forEach(function (y) { g.lineWidth = .1 * F / z; g.beginPath(); g.moveTo(px(x, z), py(y, z)); g.lineTo(px(x, z - 2.4), py(y, z - 2.4)); g.stroke(); }); }
    });
  }

  /* ---- the weather, and evening for a device set to dark ---- */
  var flakes = [], smoke = [];
  function makeFlakes() { flakes = []; seed = 77; var n = Math.min(190, Math.round(W / 7)); for (var i = 0; i < n; i++) flakes.push({ x: rnd() * W, y: rnd() * H, s: between(.8, 2.9), p: rnd() * 6 }); }
  function drawAir(dt, moving) {
    g.fillStyle = '#ffffff';
    flakes.forEach(function (f) {
      if (moving) { f.p += dt; f.y += (14 + f.s * 17) * dt; f.x += Math.sin(f.p) * 9 * dt - 6 * dt; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } if (f.x < -4) f.x = W + 3; }
      g.globalAlpha = .55 + f.s * .14; g.beginPath(); g.arc(f.x, f.y, f.s, 0, 7); g.fill();
    });
    g.globalAlpha = 1;
  }
  function drawSmoke(dt, moving) {
    if (moving && Math.random() < dt * 5) smoke.push({ x: -8.7, y: 11, t: 0 });
    if (!moving && !smoke.length) for (var i = 0; i < 9; i++) smoke.push({ x: -8.7 + i * .16, y: 11 + i * .5, t: i * .42 });
    smoke = smoke.filter(function (s) { if (moving) { s.t += dt; s.y += dt * 1.2; s.x += dt * (.25 + s.t * .12); } g.globalAlpha = Math.max(0, .42 - s.t * .1); ball(px(s.x, 32), py(s.y, 32), (.25 + s.t * .24) * F / 32, isDark() ? '#aab4c8' : '#ffffff'); return s.t < 4.2; });
    g.globalAlpha = 1;
  }
  function glow(x, y, r, rgb, a) { var q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); q.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function evening() {
    var n = NIGHT[season], hz = py(0, 60), q = g.createLinearGradient(0, 0, 0, H);
    g.globalCompositeOperation = 'multiply'; var lit = season === 'winter' ? ['#3a4c78', '#5b6a96', '#6474a2'] : ['#4a5c88', '#7583ac', '#8a96bb']; q.addColorStop(0, lit[0]); q.addColorStop(.4, lit[1]); q.addColorStop(1, lit[2]); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    q = g.createLinearGradient(0, 0, 0, hz * .7); q.addColorStop(0, n[0]); q.addColorStop(1, n[0] + '00'); g.fillStyle = q; g.fillRect(0, 0, W, hz * .7);
    LIGHTS.forEach(function (l) { wallG(l, '#ffd98a'); });
    g.globalCompositeOperation = 'screen';
    glow(px(-4, 28), py(.6, 28), 5 * F / 28, '255,196,104', .5); glow(px(-2.3, 21.3), py(2.6, 21.3), 3.4 * F / 21.3, '255,214,130', .75); glow(px(4.8, 28), py(1.6, 28), 4 * F / 28, '255,196,104', .26);
    [truck].forEach(function (m) { if (season !== 'winter') return; var x = m.x + Math.sin(m.a) * 4.4, z = Math.max(10.5, m.z + Math.cos(m.a) * 4.4); glow(px(x, z), py(.2, z), 3 * F / z, '255,240,200', .62); });
    g.globalCompositeOperation = 'source-over';
  }
  function wallG(l, col) { var x = px(l[0], 30), y = py(l[1] + l[3], 30), k = F / 30; g.fillStyle = col; g.fillRect(x, y, l[2] * k, l[3] * k); g.fillStyle = 'rgba(120,84,30,.75)'; g.fillRect(x + l[2] * k / 2 - .5, y, 1, l[3] * k); g.fillRect(x, y + l[3] * k / 2 - .5, l[2] * k, 1); }
  function strand() { // small lights along the eaves while the year turns
    if (season !== 'winter' || (MONTH !== 12 && MONTH !== 1)) return;
    var cols = ['255,205,110', '255,120,100', '130,214,120', '130,180,255'];
    for (var i = 0; i <= 26; i++) { var x = px(-10.6 + i * .47, 29.6), y = py(5.5 - (i % 2) * .1, 29.6), c = cols[i % 4]; if (isDark()) glow(x, y, 7, c, .8); ball(x, y, Math.max(1.5, .09 * F / 30), 'rgb(' + c + ')'); }
  }

  /* ---- one frame ---- */
  var smokeOn = false;
  function draw(dt, moving) {
    if (real) { drawReal(dt, moving); return; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(back, 0, 0, W, H);
    var top = Math.floor(py(0, Z1) * dpr), row = 1 / dpr;
    for (var j = top; j < H * dpr; j++) {
      var y = j / dpr - Y0, z = F * CAM / (y + row / 2), dv = z * z / (F * CAM) * row * PX, vv = v(z) - dv / 2; if (z < Z0) break;
      g.drawImage(ground.canvas, 0, Math.max(0, Math.min(TH - 1, vv)), TW, Math.max(1, Math.min(dv, TH - vv)), px(X0, z), j / dpr, (X1 - X0) * F / z, row * 1.6);
    }
    if (season === 'winter') drawSmoke(dt, moving);
    var things = [[29.2, function () { evergreen(-11.6, 29.2, 5.4); evergreen(9.7, 29.2, 4.6); }], [28.7, function () { for (var i = 0; i < 4; i++) shrub(-9.6 + i * 1.15, 28.5, .55 + (i % 2) * .12, i); for (i = 0; i < 3; i++) shrub(-2 + i * 1.2, 28.5, .55 + (i % 2) * .12, i + 1); }],
      [21.3, lamp], [13.4, mailbox], [20.5, function () { tree(-11.5, 20.5, 6.6, 2.9, LOOK[season].crown); }], [22, function () { tree(13.5, 22, 5.4, 2.1, season === 'spring' ? ['#5f9438', '#7cb24b', '#9ccb66'] : LOOK[season].crown); }], [10.6, function () { fence(11, 30.2); }]];
    if (season === 'winter' || season === 'fall') things.push([28.8, firewood]);
    (season === 'winter' ? [truck, blower] : [mower]).forEach(function (m) { things.push([m.z, function () { drawMachine(m); }]); });
    things.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (t) { t[1](); });
    bits = bits.filter(function (b) {
      if (moving) { b.t -= dt; b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
      if (b.t < 0 || b.y < 0 || b.z < 9) return false; ball(px(b.x, b.z), py(b.y, b.z), Math.max(.8, b.s * F / b.z), b.c); return true;
    });
    if (isDark()) evening();
    strand();
    if (season === 'winter') drawAir(dt, moving);
  }

  /* ---- the other look: a drawn 3D scene. The state above (season, machines, what is done) is the same. ---- */
  var real = null, scene = null, tried = false, clock = 0, slow = 0, coarse = 1;
  var BEDS = [[-9.6, 28.5], [-8.4, 28.6], [-7.3, 28.5], [-.9, 28.5], [.3, 28.6]];
  function layout(c, U, V, k) { // the drive, the walk and the beds, for scene3d.js
    function rect(r, col) { c.fillStyle = col; c.fillRect(U(r.x0), V(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k); }
    c.fillStyle = '#00f'; c.fillRect(U(-10.6), V(LAWN_FAR), 12 * k, 4 * k); RINGS.forEach(function (q) { c.beginPath(); c.arc(U(q.x), V(q.z), q.r * k, 0, 7); c.fill(); });
    WALK.forEach(function (w) { rect(w, '#0f0'); }); c.fillStyle = '#005000';
    for (var z = 21.8; z < 28.4; z += 1.4) c.fillRect(U(-4.7), V(z), 1.4 * k, 1.5); for (var x = -3.3; x < 1.5; x += 1.4) c.fillRect(U(x), V(19), 1.5, 1.4 * k);
    rect(DRIVE, '#f00');
  }
  function stand(kit) { // everything that stands still
    var i, a, z, x, snow = kit.snow; kit.house(); kit.lamp(-2.3, 21.3); kit.mailbox(8.6, 13.6); kit.fence(-20.1, 12, 30.2); kit.fence(20.1, 12, 30.2);
    kit.tree(-11.5, 20.5, 6.8, 2.9); kit.tree(13.5, 22, 5.6, 2.2, false, season === 'spring' ? ['#4c7f2c', '#76ad47', '#9ccb66'] : null);
    kit.evergreen(-12.1, 30.6, 6); kit.evergreen(9.9, 29.6, 4.8); BEDS.forEach(function (b, n) { kit.shrub(b[0], b[1], .5 + (n % 2) * .1, season === 'fall' ? null : ['#ffffff', '#f08abb', '#ffd23f'][n % 3]); });
    if (snow || season === 'fall') kit.firewood(10.9, 28.4, 9, 5);
    for (i = 0; i < 34; i++) { z = kit.btw(38, 74); x = (i % 2 ? 1 : -1) * kit.btw(z < 44 ? 13 : 2, 52); if (i % 3 === 0) kit.evergreen(x, z, kit.btw(6, 10), true); else kit.tree(x, z, kit.btw(6, 10), kit.btw(2.4, 4), true, season === 'spring' ? ['#4c7f2c', '#6d9c48', '#8fbf5c'] : null); }
    if (season === 'fall') for (i = 0; i < 5200; i++) { a = kit.rnd(); x = a < .45 ? -11.5 + (kit.rnd() + kit.rnd() - 1) * 7 : a < .7 ? 13.5 + (kit.rnd() + kit.rnd() - 1) * 6 : kit.btw(-19.5, 19.5); z = a < .7 ? 21 + (kit.rnd() + kit.rnd() - 1) * 7 : kit.btw(12, 27.4); if (!paved(x, z) && z < 27.5) kit.leaves.add(x, .1, z, .09, [kit.btw(-.4, .4), 1, kit.btw(-.4, .4)], kit.vary(['#d9601a', '#f0a02a', '#b03a12', '#e8c04a', '#8f4a1c'][i % 5], .12), 2); }
    if (season === 'spring' || season === 'summer') for (i = 0; i < 650; i++) { x = kit.btw(-19.5, 19.5); z = kit.btw(12, 27.3); if (!paved(x, z)) kit.leaves.add(x, .24, z, season === 'spring' ? .06 : .045, [kit.btw(-.3, .3), 1, -.5], season === 'spring' ? (i % 4 ? '#ffd21f' : '#f7f4e6') : '#f3f4e8', 2); }
    if (snow && (MONTH === 12 || MONTH === 1)) for (i = 0; i <= 30; i++) kit.glow(-10.7 + i * .413, 5.42 - (i % 2) * .06, 29.48, .3, ['#ffcd6e', '#ff7864', '#82d678', '#82b4ff'][i % 4]);
  }
  function openScene() {
    if (tried) return scene; tried = true;
    if (window.Scene3D && realCanvas) scene = window.Scene3D.make(realCanvas, { x0: X0, x1: X1, z0: Z0, z1: Z1, zones: layout, stand: stand, tufts: 90000, hills: .55 });
    if (scene) realCanvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); scene = null; setLook('blocks', false); lookButtons(); });
    return scene;
  }
  function dress() { if (scene) { scene.season(season, LOOK[season], isDark(), MONTH); scene.fill(); } }
  var air = [], dots = new Float32Array(2200 * 8);
  function drawReal(dt, moving) {
    clock += moving ? dt : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    var k = Math.min(dpr, 1.6) * coarse, dark = isDark(), n = 0, i; scene.size(Math.round(W * k), Math.round(H * k));
    function dot(x, y, z, s, r, gr, b, a) { if (n < 2200) { dots.set([x, y, z, s, r, gr, b, a], n * 8); n++; } }
    if (season === 'winter') {
      if (!air.length) for (seed = 77, i = 0; i < 620; i++) air.push([between(-26, 26), between(0, 17), between(7, 34), between(.035, .1), rnd() * 6]);
      air.forEach(function (f) { if (moving) { f[4] += dt; f[1] -= (.9 + f[3] * 9) * dt; f[0] += (Math.sin(f[4]) * .35 - .25) * dt; if (f[1] < 0) { f[1] = 17; f[0] = Math.random() * 52 - 26; } } dot(f[0], f[1], f[2], f[3], 1, 1, 1, dark ? .7 : .85); });
      if (moving && Math.random() < dt * 5) smoke.push({ x: -8.7, y: 10.8, t: 0 }); if (!moving && !smoke.length) for (i = 0; i < 9; i++) smoke.push({ x: -8.7 + i * .16, y: 10.8 + i * .5, t: i * .42 });
      smoke = smoke.filter(function (s) { if (moving) { s.t += dt; s.y += dt * 1.2; s.x += dt * (.25 + s.t * .12); } var c = dark ? .5 : .95; dot(s.x, s.y, 33.5, .8 + s.t * .6, c, c, c + .03, Math.max(.01, .34 - s.t * .08)); return s.t < 4.2; });
    }
    bits = bits.filter(function (b) {
      if (moving) { b.t -= dt; b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } if (b.t < 0 || b.y < 0) return false;
      if (!b.rgb) { var m = /rgb\((\d+),(\d+),(\d+)\)/.exec(tint(b.c, 1)); b.rgb = [m[1] / 255, m[2] / 255, m[3] / 255]; } var q = dark ? .45 : 1; dot(b.x, b.y, b.z, b.s * 1.7, b.rgb[0] * q, b.rgb[1] * q, b.rgb[2] * q, .92); return true;
    });
    var warm = [1.5, .95, .42], lamps = [[-4, 2.5, 28.2, 9, warm], [-2.3, 2.6, 21.3, 8, [1.3, .95, .55]], [4.8, 3, 27.6, 7, [.8, .5, .22]]], m = season === 'winter' ? truck : mower, fx = Math.sin(m.a), fz = Math.cos(m.a);
    if (season === 'winter') lamps.push([m.x + fx * 6, 1.2, m.z + fz * 6, 6, [1.7, 1.5, 1.1]]);
    var glows = dark ? [[-2.3, 2.62, 21.1, 2.6, [.5, .36, .16]], [-5.05, 2.15, 29.8, 1.8, [.5, .34, .13]]] : [];
    if (season === 'winter') { glows.push([truck.x + Math.sin(truck.a) * -.2, 2.1, truck.z - Math.cos(truck.a) * .2, dark ? 1.7 : 1.4, [.9, .45, .05]]); if (dark) [-.5, .5].forEach(function (s) { glows.push([truck.x + fx * 2.4 + fz * s, 1.55, truck.z + fz * 2.4 - fx * s, 1.3, [.8, .72, .5]]); }); }
    var L = LOOK[season], t0 = performance.now();
    scene.render({ vp: window.Scene3D.lens(W, H, F, Y0, [0, CAM, 0], 0, 0, 4, 900), eye: [0, CAM, 0], hz: 1 - 2 * py(0, 60) / H, centre: [0, 21], reach: 24, px: F * k, dots: dots, n: n, glows: glows, lamps: lamps, time: clock, sky: dark ? NIGHT[season] : L.sky, sparse: coarse,
      machines: (season === 'winter' ? [truck, blower] : [mower]).map(function (q) { return { kind: q.kind, x: q.x, z: q.z, a: q.a, s: q.kind === 'truck' ? 1 : 1.3 }; }) });
    if (moving && dt > .001) { slow += ((last && lastGap > 45 ? 1 : 0) - slow) * .06; if (slow > .75 && coarse > .5) { coarse *= .7; slow = 0; } } // a slower device gets a coarser picture, not a jerky one
  }
  var look = 'real';
  function setLook(k, keep) {
    look = k; real = k === 'real' && openScene() ? scene : null; root.classList.toggle('is-real', !!real); if (k === 'real' && !real) look = 'blocks';
    if (keep && window.Remember) window.Remember.set('wilsonslawn-look', look);
  }
  function lookButtons() { Array.prototype.forEach.call(root.querySelectorAll('[data-look-pick]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-look-pick') === look ? 'true' : 'false'); }); $('yard-looks').hidden = tried && !scene; }

  /* ---- the words round it ---- */
  var ES = (doc.getAttribute('lang') || 'en').slice(0, 2) === 'es';
  var SAY = ES ? { // Spanish: translated by an AI helper, not yet reviewed by a person
    winter: { did: 'despejado', thing: 'Nieve', rest: 'Quitar el resto', again: 'Que nieve otra vez', end: 'La entrada y el camino están despejados.' },
    spring: { did: 'cortado', thing: 'Césped', rest: 'Cortar el resto', again: 'Que vuelva a crecer', end: 'Primer corte del año, listo.' },
    summer: { did: 'cortado', thing: 'Césped', rest: 'Cortar el resto', again: 'Que vuelva a crecer', end: 'Todo en franjas.' },
    fall: { did: 'cortado', thing: 'Césped', rest: 'Cortar el resto', again: 'Que caigan las hojas otra vez', end: 'Hojas trituradas y el césped en franjas.' }
  } : {
    winter: { did: 'cleared', thing: 'Snow', rest: 'Plow the rest', again: 'Let it snow again', end: 'The drive and the walk are clear.' },
    spring: { did: 'mown', thing: 'Lawn', rest: 'Mow the rest', again: 'Let it grow back', end: 'First cut of the year, done.' },
    summer: { did: 'mown', thing: 'Lawn', rest: 'Mow the rest', again: 'Let it grow back', end: 'All striped.' },
    fall: { did: 'mown', thing: 'Lawn', rest: 'Mow the rest', again: 'Let the leaves fall again', end: 'Leaves mown in, and the lawn is striped.' }
  };
  var T = ES ? {
    snowOff: 'Parar la nevada', snowOn: 'Que siga nevando', truck: 'Ahora conduce la camioneta, en la entrada.', blower: 'Ahora lleva la sopladora de nieve, en el camino.', still: 'Se muestra terminado y quieto, porque este dispositivo pide menos movimiento.',
    label: { winter: 'El patio bajo la nieve. Las flechas o W A S D conducen la camioneta; la barra espaciadora cambia entre la camioneta y la sopladora de nieve.', spring: 'El patio en primavera. Las flechas o W A S D conducen la podadora.', summer: 'El patio en verano. Las flechas o W A S D conducen la podadora.', fall: 'El patio en otoño. Las flechas o W A S D conducen la podadora.' }
  } : {
    snowOff: 'Stop the snowfall', snowOn: 'Start the snowfall', truck: 'Driving the truck, on the drive.', blower: 'Walking the snow blower, on the walk.', still: 'Shown finished and still, because this device asks for less motion.',
    label: { winter: 'The yard under snow. Arrow keys or W A S D drive the plow truck; the space bar changes between the truck and the snow blower.', spring: 'The yard in spring. Arrow keys or W A S D drive the mower.', summer: 'The yard in summer. Arrow keys or W A S D drive the mower.', fall: 'The yard in fall. Arrow keys or W A S D drive the mower.' }
  };
  var shown = -1, spoke = 0;
  function words(force) {
    var p = done ? 100 : Math.min(99, Math.floor(100 * (1 - left / total))), s = SAY[season];
    if (p === shown && !force) return; shown = p;
    $('yard-count').textContent = done ? s.end : s.thing + ': ' + p + '% ' + s.did;
    $('yard-fill').style.transform = 'scaleX(' + p / 100 + ')';
    if (p < spoke) spoke = 0;
    if (done || p >= spoke + 25) { spoke = p; $('yard-live').textContent = $('yard-count').textContent + (done && $('yard-ride') ? ' ' + $('yard-ride').textContent + '.' : ''); }
    $('yard-rest').hidden = done; var ride = $('yard-ride'); root.classList.toggle('is-done', !!done); if (ride) { ride.hidden = !done; ride.href = ride.getAttribute('data-to') + (season === 'winter' ? '#snow' : ''); } $('yard-again').textContent = s.again;
  }
  function finish() { clearAll(); done = true; auto = null; target = null; words(true); }

  /* ---- time ---- */
  var last = 0, lastGap = 0, frame = 0, seen = true, paused = false;
  function calm() { return still.matches; }
  function awake() { return !calm() && seen && !document.hidden && (!paused || target || keys.n || bits.length); }
  function wake() { if (!frame && awake()) { last = 0; frame = requestAnimationFrame(tick); } }
  function tick(t) {
    frame = 0; lastGap = last ? t - last : 0; var dt = Math.min(.04, last ? (t - last) / 1000 : .016); last = t;
    if (keys.n) { // a tap moves a little; held, it gathers speed; Shift keeps it slow and exact
      auto = null; keys.t += dt; var far = keys.fine ? .24 : .3 + Math.min(1, keys.t / .9) * 2.1, q = keys.x && keys.z ? .7071 : 1;
      target = clampTo(me, { x: me.x + keys.x * far * q, z: me.z + keys.z * far * q });
    }
    if (auto) {
      var w = auto.list[0];
      if (!w) { var q = auto.quick; auto = null; target = null; if (q) finish(); }
      else { if (w[0] !== me) { me = w[0]; auto.t = 0; } target = { x: w[1], z: w[2] }; auto.t += dt; if (Math.hypot(me.x - w[1], me.z - w[2]) < .4 || auto.t > 2.6) { auto.list.shift(); auto.t = 0; } }
    }
    step(me, dt);
    if (me.kind !== 'truck') truck.go = 0;
    if (!done && left / total < .07 && !(auto && auto.quick)) finish(); else words();
    draw(dt, !paused || me.go > 0 || bits.length > 0);
    var busy = me.go > 0 || auto || keys.n || bits.length;
    if (awake() && (busy || (season === 'winter' && !paused))) frame = requestAnimationFrame(tick);
  }

  function start(show) {
    root.setAttribute('data-season', season); doc.setAttribute('data-season', season); keys.held = {}; readKeys();
    park(); buildGround(); dress(); buildBack(); countCells(); smoke = []; makeFlakes(); spoke = 0; shown = -1;
    $('yard-rest').textContent = SAY[season].rest;
    Array.prototype.forEach.call(root.querySelectorAll('[data-season-pick]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-season-pick') === season ? 'true' : 'false'); });
    root.classList.toggle('is-winter', season === 'winter');
    canvas.setAttribute('aria-label', T.label[season]);
    if (calm()) { clearAll(); done = true; words(true); draw(0, false); return; }
    if (season === 'winter') rub(truck.x, truck.z + 3, truck.x, truck.z - 3.2, truck.w, 0);
    words(true); draw(0, false);
    if (show) auto = { t: 0, list: season === 'winter' ? [[truck, 3.15, 14.3], [truck, 4.4, 17]] : [[mower, -9, 26], [mower, -7.1, 25.4], [mower, -7.1, 12.4], [mower, -5, 12.4], [mower, -5, 17]] };
    wake();
  }
  function rest() {
    var list = [];
    if (season === 'winter') list = [[truck, 3.15, 27.2], [truck, 3.15, 14.1], [truck, 5.85, 14.3], [truck, 5.85, 27.2], [truck, 5.85, 20], [blower, -4, 28.6], [blower, -4, 19.7], [blower, 2, 19.7]];
    else {
      var edge = Math.min(18.4, W / 2 * 13 / F + 1.5), up = true;
      for (var x = -edge; x <= edge; x += 1.95) { if (x > 2.4 && x < 6.6) continue; list.push([mower, x, up ? 11.9 : 26.5], [mower, x, up ? 26.5 : 11.9]); up = !up; }
    }
    auto = { t: 0, quick: true, list: list }; wake();
  }

  /* ---- hands ---- */
  function aim(e) {
    if (calm() || done) return;
    var r = canvas.getBoundingClientRect(), y = Math.max(py(0, 29.8), e.clientY - r.top), z = F * CAM / (y - Y0), x = (e.clientX - r.left - W / 2) * z / F;
    if (season === 'winter') { // whichever machine belongs where the pointer is
      var w = Math.min(Math.abs(x + 4) + Math.max(0, 19 - z), Math.abs(z - 19.7) + Math.max(0, -4 - x) + Math.max(0, x - 1.6)), d = Math.max(0, DRIVE.x0 - x, x - DRIVE.x1);
      if (w < d) me = blower; else if (d < w || d === 0) me = truck;
    }
    auto = null; target = clampTo(me, { x: x, z: z }); wake();
  }
  canvas.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.buttons || e.pressure > 0) aim(e); });
  canvas.addEventListener('pointerdown', aim);
  canvas.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !auto) target = null; });

  // Arrow keys or W A S D steer, Shift slows down, Space changes machine in winter, Escape lets go. Tab always moves on,
  // and once the yard is done (or shown still) the arrow keys scroll the page again.
  var keys = { x: 0, z: 0, n: 0, t: 0, fine: false, held: {} }, STEER = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd' };
  function readKeys() {
    var h = keys.held, on = function (d) { for (var c in h) if (STEER[c] === d) return 1; return 0; }, was = keys.n;
    keys.x = on('r') - on('l'); keys.z = on('u') - on('d'); keys.n = keys.x || keys.z ? 1 : 0; if (!was) keys.t = 0; if (!keys.n && !auto) target = null;
  }
  canvas.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return; keys.fine = e.shiftKey;
    if (e.key === 'Escape') { canvas.blur(); return; }
    if (calm() || done) return;
    if (STEER[e.code]) { e.preventDefault(); keys.held[e.code] = 1; readKeys(); wake(); }
    else if (e.key === ' ' && season === 'winter') { e.preventDefault(); if (e.repeat) return; auto = null; me = me === truck ? blower : truck; target = null; $('yard-live').textContent = me === truck ? T.truck : T.blower; wake(); }
  });
  canvas.addEventListener('keyup', function (e) { keys.fine = e.shiftKey; if (STEER[e.code]) { delete keys.held[e.code]; readKeys(); } });
  canvas.addEventListener('blur', function () { keys.held = {}; readKeys(); });

  Array.prototype.forEach.call(root.querySelectorAll('[data-season-pick]'), function (b) { b.addEventListener('click', function () { season = b.getAttribute('data-season-pick'); start(true); }); });
  $('yard-rest').addEventListener('click', rest);
  $('yard-again').addEventListener('click', function () { start(false); });
  $('yard-pause').addEventListener('click', function () { paused = !paused; this.setAttribute('aria-pressed', paused ? 'true' : 'false'); this.textContent = paused ? T.snowOn : T.snowOff; wake(); });
  Array.prototype.forEach.call(root.querySelectorAll('[data-look-pick]'), function (b) { b.addEventListener('click', function () { setLook(b.getAttribute('data-look-pick'), true); lookButtons(); draw(0, false); wake(); }); });

  /* ---- size, scheme, sight ---- */
  function size() {
    var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false;
    if (w === W && h === H) return false;
    W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, W > 1600 ? 1.5 : 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); F = .868 * H; Y0 = .06 * H; return true;
  }
  var wait = 0;
  window.addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(function () {
    var oldW = W; if (!size()) return; buildBack(); makeFlakes();
    if (Math.abs(oldW - W) > 40 && !done) { start(false); return; } draw(0, false); wake();
  }, 160); });
  function recolour() { buildBack(); if (scene) scene.light(isDark()); draw(0, false); wake(); }
  if (darkQ.addEventListener) { darkQ.addEventListener('change', recolour); still.addEventListener('change', function () { start(false); controls(); }); }
  document.addEventListener('visibilitychange', wake);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; wake(); }).observe(canvas);
  function controls() { root.classList.toggle('is-still', calm()); $('yard-help').textContent = calm() ? T.still : $('yard-help').getAttribute('data-words'); }

  root.classList.add('is-ready'); size(); controls();
  setLook(window.Remember && window.Remember.get('wilsonslawn-look') === 'blocks' ? 'blocks' : 'real', false); lookButtons(); start(true);
})();
