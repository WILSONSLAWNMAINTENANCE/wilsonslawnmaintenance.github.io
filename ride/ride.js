// The ride: from the driver's seat, down an overgrown lawn until it is trimmed, then up a snowed-in drive until it is
// clear. The words are not here: they are the two lists in ride/index.html (each step is one <li>), so the page reads
// the same without this script. It never starts by itself. The pictures are drawn by yard/scene3d.js.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, box = $('ride'), D = window.Scene3D;
  if (!box || !D) return;
  var doc = document.documentElement, calmQ = window.matchMedia('(prefers-reduced-motion: reduce)'), darkQ = window.matchMedia('(prefers-color-scheme: dark)');
  var ES = (doc.getAttribute('lang') || 'en').slice(0, 2) === 'es';
  var T = ES ? { snowOff: 'Parar la nevada', snowOn: 'Que siga nevando', on: 'Seguir', start: 'Arrancar', going: 'En marcha…', snow: 'Ahora la nieve', lawn: 'Ahora el césped', quote: 'Prepare su cotización', step: 'Paso {a} de {b}', still: 'Este dispositivo pide menos movimiento, así que el paseo se muestra parada por parada, sin moverse.' }
    : { snowOff: 'Stop the snowfall', snowOn: 'Start the snowfall', on: 'Drive on', start: 'Start driving', going: 'Driving…', snow: 'Now the snow', lawn: 'Now the lawn', quote: 'Get ready for a quote', step: 'Step {a} of {b}', still: 'This device asks for less motion, so the ride is shown stop by stop, standing still.' };
  function dark() { var t = doc.getAttribute('data-theme'); return t ? t === 'dark' : darkQ.matches; }
  function calm() { return calmQ.matches; }
  var STOPS = [7, 33, 59, 85, 110], END = 112, HOUSE = 104; // metres down the lawn, or up the drive
  var LOOKS = {
    lawn: { season: 'summer', sky: ['#bfe2f8', '#e8f5fa'], night: ['#13203a', '#32466b'], crown: ['#2f5f1d', '#437a27', '#5f9a36'], wood: '#5d4636', tall: ['#416f21', '#335b19', '#5a8b2e', '#7d9d3f'], a: '#7fba3d', b: '#4b8a22' },
    snow: { season: 'winter', sky: ['#cfdde9', '#eef3f7'], night: ['#16233f', '#3a4a6d'], crown: null, wood: '#5a4a3f' }
  };
  var BEDS = [[-6.5, 88, 2.6, 3.6], [7, 92, 2.8, 3.4], [-7.5, 101, 2.4, 3], [8, 104, 2.4, 3.2]], TREES = [[-13, 22], [14, 40], [-14.5, 52], [13, 66], [-13, 76], [15, 82], [-15, 95], [15.5, 113], [-15, 116]];
  function ease(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  /* ---- the lawn: five stretches, each tidier than the one before ---- */
  function lawnZones(c, U, V, k) {
    c.fillStyle = '#00f'; BEDS.forEach(function (b) { c.beginPath(); c.ellipse(U(b[0]), V(b[1]), b[2] * k, b[3] * k, 0, 0, 7); c.fill(); }); TREES.forEach(function (t) { if (t[1] > 70) { c.beginPath(); c.arc(U(t[0]), V(t[1]), 1.6 * k, 0, 7); c.fill(); } });
    c.fillRect(U(-10.6), V(131.6), 12 * k, 3 * k); c.fillStyle = '#0f0'; c.fillRect(U(-4.7), V(118), 1.4 * k, 16 * k); c.fillRect(U(-19.9), V(118), 16.6 * k, 1.4 * k); c.fillStyle = '#005000'; for (var z = 119.4; z < 133; z += 1.4) c.fillRect(U(-4.7), V(z), 1.4 * k, 1.5);
    c.fillStyle = '#f00'; c.fillRect(U(1.5), V(127), 6 * k, 23 * k); c.fillRect(U(7.4), V(127), 14 * k, 4 * k);
  }
  function lawnField(f) { return function (x, z, q) {
    var mown = 0, lane = Math.abs(x) < 1.2; if (z > 30) mown = x < 0 ? 1 : 0; if (z > 45) mown = x < 5.3 ? 1 : 0;
    if (z > 56) mown = Math.abs(x) < 15.5 + Math.sin(z * .9) * .6 ? 1 : 0; if (z > 70) mown = 1; if (z < 31 && z > 29 && x < 0) mown = ease(29.4, 30, z);
    if (lane && z < 110.5) mown = 0; f[q] = 255 * (1 - mown); f[q + 1] = Math.floor((x + 1.05) / 2.1) & 1 ? 235 : 26;
  }; }
  function lawnStand(k) {
    var i, x, z, a; k.house(0, HOUSE); k.fence(-19.9, 2, 128); k.fence(19.9, 2, 124); k.lamp(-2.4, 121);
    TREES.forEach(function (t, n) { k.tree(t[0], t[1], 6 + (n % 3) * .9, 2.5 + (n % 2) * .5); });
    BEDS.forEach(function (b, n) { for (i = 0; i < 5; i++) { a = i * 1.26 + n; k.shrub(b[0] + Math.cos(a) * b[2] * .55, b[1] + Math.sin(a) * b[3] * .55, .34 + (i % 3) * .1, ['#ffffff', '#e2467f', '#ffcf3a'][(i + n) % 3]); } if (n % 2 === 0) k.stone(b[0] + .5, b[1] - b[3] * .55, .42); });
    for (i = 0; i < 5; i++) k.shrub(-9.6 + i * 2.1 - (i > 2 ? 0 : .4), 132.8, .55, ['#fff', '#e2467f', '#ffcf3a'][i % 3]); k.evergreen(-12.2, 134, 6); k.evergreen(10.2, 133.6, 5);
    for (i = 0; i < 7; i++) k.shrub(k.btw(3, 8) * (i % 2 ? 1 : -1), 9 + i * 3, k.btw(.35, .6), null); // self-sown, in the way
    for (i = 0; i < 2600; i++) { x = k.btw(-19, 19); z = k.btw(2, 78); if (z > 52 && Math.abs(x) < 15) x = (x < 0 ? -1 : 1) * k.btw(15.6, 19.4); k.leaves.add(x, .12, z, .07, [k.btw(-.4, .4), 1, k.btw(-.4, .4)], k.vary(['#a9632c', '#c78a34', '#8f4a1c', '#7a5a2c'][i % 4], .15), 2); }
    for (i = 0; i < 2200; i++) k.leaves.add(k.btw(-19, 19), k.btw(.28, .46), k.btw(1, 30), k.btw(.022, .042), [k.btw(-.5, .5), .6, -1], ['#ffd21f', '#f3f4e8', '#c9a0d8'][i % 3], 2);
    k.firewood(12.6, 133, 9, 5); far(k);
  }
  /* ---- the drive: buried at the road, clear at the house ---- */
  function snowZones(c, U, V, k) { c.fillStyle = '#0f0'; c.fillRect(U(-9.5), V(121), 1.4 * k, 13 * k); c.fillRect(U(-9.5), V(121), 8 * k, 1.5 * k); c.fillStyle = '#f00'; c.fillRect(U(-3), V(0), 6 * k, 134 * k); c.fillRect(U(2.8), V(13), 4.6 * k, 9 * k); }
  function snowField(f, bank) { return function (x, z, q, paved) {
    var n = q / 4; f[q] = 255; if (z > 27) f[q + 2] = Math.max(0, (x < 0 || z > 112 ? 1 : .15) * bank(n) * 255 * ease(27, 34, z)); if (!paved) return;
    if (x < -.15 && z > 28 + Math.sin(x * 3) * .7) f[q] = 0; if (z > 116 || x < -3.05) f[q] = z > 100 ? 0 : 255;
  }; }
  function snowStand(k) {
    var i; k.house(-4.8, HOUSE); k.car(5.4, 17); k.fence(-19.9, 4, 128); k.fence(19.9, 4, 128); k.mailbox(4.2, 6); k.lamp(-7.1, 123);
    TREES.forEach(function (t, n) { if (n % 2) k.evergreen(t[0], t[1], 6 + (n % 4)); else k.tree(t[0], t[1], 6.5 + (n % 3), 2.6); });
    for (i = 0; i < 9; i++) k.mound(-5.2 - (i % 3) * .9, 54 + i * 1.7, k.btw(1.3, 2.1), k.btw(.8, 1.7), k.btw(1.2, 2)); // the pile, on the right for someone facing the road
    for (i = 0; i < 5; i++) k.shrub(-14 + i * 1.5, 132.8, .5, null); k.evergreen(-17, 134, 6); k.evergreen(5.4, 133.6, 5); k.firewood(8, 133, 9, 5); far(k);
    var m = new Date().getMonth(); if (m === 11 || m === 0) for (i = 0; i <= 30; i++) k.glow(-15.5 + i * .413, 5.42 - (i % 2) * .06, 29.48 + HOUSE, .3, ['#ffcd6e', '#ff7864', '#82d678', '#82b4ff'][i % 4]);
  }
  function far(k) { for (var i = 0; i < 70; i++) { var s = i % 2 ? 1 : -1, x = s * k.btw(25, 60), z = k.btw(4, 190); if (i > 52) { x = k.btw(-40, 40); z = k.btw(150, 185); } if (i % 3 === 0) k.evergreen(x, z, k.btw(6, 10), true); else k.tree(x, z, k.btw(6, 10), k.btw(2.4, 4), true); } }

  /* ---- the two halves, each made when it is first needed ---- */
  var half = 'lawn', made = {}, me = { x: 0, z: STOPS[0], a: 0, v: 0 }, at = 0, goal = null, bits = [], flakes = [], clock = 0, W = 0, H = 0, coarse = 1, slow = 0;
  function scene() {
    if (made[half] !== undefined) return made[half];
    var lawn = half === 'lawn', L = LOOKS[half], s = D.make($('ride-' + half), { x0: -20, x1: 20, z0: 0, z1: 150, res: 12, wrap: 36, near: 5, tufts: 150000, zones: lawn ? lawnZones : snowZones, stand: lawn ? lawnStand : snowStand, machines: [lawn ? 'mowerSeat' : 'truckSeat'] });
    if (s) { s.season(L.season, L, dark(), 12); fresh(s); $('ride-' + half).addEventListener('webglcontextlost', function () { made[half] = null; plain(); }); }
    return made[half] = s;
  }
  function fresh(s) { s.fill(); s.each(half === 'lawn' ? lawnField(s.field) : snowField(s.field, s.bankAt)); }
  function plain() { box.classList.remove('is-on'); } // no drawing here: the written steps are the ride

  /* ---- the words, from the page's own lists ---- */
  function steps(h) { return Array.prototype.slice.call($('steps-' + (h || half)).children); }
  function show(i, quiet) {
    at = i; var li = steps()[i], p = $('ride-words'); p.textContent = ''; var c = document.createElement('p'); c.className = 'ride-step'; c.textContent = T.step.replace('{a}', i + 1).replace('{b}', STOPS.length); p.appendChild(c);
    Array.prototype.forEach.call(li.childNodes, function (n) { p.appendChild(n.cloneNode(true)); });
    Array.prototype.forEach.call(box.querySelectorAll('[data-stop]'), function (b, n) { if (n === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); buttons();
  }
  function buttons() {
    var last = at === STOPS.length - 1 && goal === null, on = $('ride-on'); $('ride-back').disabled = at === 0 && me.z < STOPS[0] + 1; $('ride-quote').hidden = !last;
    on.textContent = last ? (half === 'lawn' ? T.snow : T.lawn) : goal !== null ? T.going : at === 0 && me.z < STOPS[0] + 1 ? T.start : T.on;
    $('ride-fill').style.transform = 'scaleX(' + Math.max(0, Math.min(1, (me.z - STOPS[0]) / (STOPS[4] - STOPS[0]))) + ')';
  }
  function pick(h, z) { // which half, and from where
    half = h; me = { x: h === 'lawn' ? 0 : 1.42, z: z || STOPS[0], a: 0, v: 0 }; goal = null; bits = []; box.setAttribute('data-half', h);
    Array.prototype.forEach.call(box.querySelectorAll('[data-half-pick]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-half-pick') === h ? 'true' : 'false'); });
    var s = scene(); if (!s) { plain(); return; } fresh(s); size(); if (me.z > STOPS[0]) work(me.x, STOPS[0], me.x, me.z); show(near()); draw(0); wake();
  }
  function near() { var n = 0; STOPS.forEach(function (z, i) { if (me.z > z - 3.5) n = i; }); return n; }
  function go(i) {
    i = Math.max(0, Math.min(STOPS.length - 1, i)); if (calm()) { var o = me.z; me.z = STOPS[i]; if (me.z > o) work(me.x, o, me.x, me.z); show(i); draw(0); return; }
    goal = STOPS[i]; if (goal < me.z - 30) { me.z = goal; me.v = 0; goal = null; show(i); draw(0); return; } buttons(); wake();
  }
  function work(ax, az, bx, bz) { var s = scene(); if (half === 'lawn') s.work(ax, az, bx, bz + .6, 2.35); else s.work(ax, az + 2.9, bx, bz + 3.1, 3.4); }

  /* ---- driving ---- */
  var held = {}, KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, fine = false, frame = 0, last = 0, seen = true;
  function on(d) { for (var c in held) if (KEY[c] === d) return 1; return 0; }
  function tick(t) {
    frame = 0; var gap = last ? t - last : 16, dt = Math.min(.045, gap / 1000), fwd = on('u') - on('d'), side = on('r') - on('l'), top = (half === 'lawn' ? 5.6 : 6.6) * (fine ? .3 : 1), want = 0; last = t;
    if (fwd) { goal = null; want = fwd * top * (fwd < 0 ? .6 : 1); } else if (goal !== null) { var d = goal - me.z; if (Math.abs(d) < .12) { goal = null; me.v = 0; } else want = Math.max(-top, Math.min(top, d * 1.1)); }
    me.v += Math.max(-9 * dt, Math.min(5 * dt, want - me.v)); if (!want && Math.abs(me.v) < .04) me.v = 0;
    var ox = me.x, oz = me.z, mid = half === 'lawn' ? 0 : 1.2, wide = half === 'lawn' ? 1.1 : .5; me.z = Math.max(4, Math.min(END, me.z + me.v * dt));
    var to = side ? mid + side * wide : goal !== null || !fwd ? (half === 'lawn' ? 0 : 1.42) : me.x, sx = Math.max(-1, Math.min(1, (to - me.x) * 2)) * Math.min(1, Math.abs(me.v) * .4); me.x += sx * dt * 1.4; me.a += (Math.atan2(sx * 1.4, Math.max(2, Math.abs(me.v))) * (me.v < 0 ? -.6 : .6) - me.a) * Math.min(1, dt * 5);
    if (me.z > oz) { work(ox, oz, me.x, me.z); spray(dt); } var n = near(); if (n !== at) show(n); else buttons();
    clock += dt; draw(dt); slow += ((gap > 48 ? 1 : 0) - slow) * .05; if (slow > .75 && coarse > .5) { coarse *= .7; slow = 0; }
    if (moving()) frame = requestAnimationFrame(tick); else last = 0;
  }
  function moving() { return !calm() && seen && !document.hidden && made[half] && (me.v || goal !== null || on('u') || on('d') || bits.length || (half === 'snow' && !quiet)); }
  var quiet = false;
  function wake() { if (!frame && moving()) { last = 0; frame = requestAnimationFrame(tick); } }
  function spray(dt) {
    var n = me.v * dt * (half === 'lawn' ? 14 : 34); while (Math.random() < n--) { if (bits.length > 500) return; var r = Math.random;
      if (half === 'lawn') bits.push([me.x + 1.3, .25, me.z + .2 + r() * .6, 2 + r() * 2.6, 1 + r() * 1.6, me.v * .5 + r(), .8, .03 + r() * .04, r() < .5 ? [.5, .73, .24] : [.29, .5, .14]]);
      else { var s = r() < .72 ? 1 : -1; bits.push([me.x + s * (1.5 + r() * .3), .25 + r() * .7, me.z + 3.3, s * (1.4 + r() * 2.8), 1.2 + r() * 2.4, me.v * .7 + r() * 1.5, .8 + r() * .4, .05 + r() * .16, [1, 1, 1]]); } }
  }
  var dots = new Float32Array(1500 * 8);
  function draw(dt) {
    var s = made[half]; if (!s) return; var night = dark(), L = LOOKS[half], n = 0, k = Math.min(window.devicePixelRatio || 1, 1.6) * coarse, q = night ? .5 : 1, lawn = half === 'lawn'; s.size(Math.round(W * k), Math.round(H * k));
    function dot(x, y, z, r, c, a) { if (n < 1500) { dots.set([x, y, z, r, c[0] * q, c[1] * q, c[2] * q, a], n * 8); n++; } }
    var up = lawn ? 1.86 : 1.8, bump = me.v ? Math.sin(clock * 9) * .006 * Math.min(1, me.v / 4) : 0, c = Math.cos(me.a), sn = Math.sin(me.a), ex = lawn ? 0 : -.39, ez = lawn ? -.95 : -.1, eye = [me.x + ex * c + ez * sn, up + bump, me.z - ex * sn + ez * c];
    if (!lawn) { if (!flakes.length) for (var i = 0; i < 700; i++) flakes.push([Math.random() * 30 - 15, Math.random() * 9, Math.random() * 34, .018 + Math.random() * .035, Math.random() * 6]); flakes.forEach(function (f) { f[4] += dt; f[1] -= (1 + f[3] * 12) * dt; f[0] += Math.sin(f[4]) * .3 * dt; if (f[1] < 0) f[1] = 9; var z = me.z + 3.4 + ((f[2] - me.z) % 34 + 34) % 34; dot(f[0], f[1], z, f[3], [1, 1, 1], .85); }); }
    bits = bits.filter(function (b) { b[6] -= dt; b[4] -= 9 * dt; b[0] += b[3] * dt; b[1] += b[4] * dt; b[2] += b[5] * dt; if (b[6] < 0 || b[1] < 0) return false; dot(b[0], b[1], b[2], b[7], b[8], .9); return true; });
    var F = .5 * Math.max(W, H * 1.15), Y0 = H * .42, pitch = lawn ? .22 : .15, warm = [1.5, .95, .42], lamps = [[me.x, 1.3, me.z + 8, 9, lawn ? [.7, .65, .5] : [1.9, 1.7, 1.25]]], hx = lawn ? 0 : -4.8;
    lamps.push([-4 + hx, 2.5, 28.2 + HOUSE, 10, warm], lawn ? [-2.4, 2.6, 121, 9, warm] : [-7.1, 2.6, 123, 9, warm], [4.8 + hx, 3, 27.6 + HOUSE, 9, [.9, .55, .25]]);
    s.render({ vp: D.lens(W, H, F, Y0, eye, me.a * .6, pitch, .07, 700), eye: eye, hz: 1 - 2 * Y0 / H + 2 * F / H * Math.tan(pitch), centre: [me.x, me.z + 15], reach: 23, px: F * k, dots: dots, n: n, lamps: lamps, glows: night ? [[lawn ? -2.4 : -7.1, 2.62, lawn ? 120.8 : 122.8, 2.6, [.5, .36, .16]]] : [], time: clock, sky: night ? L.night : L.sky, sparse: coarse, fog: lawn ? .0042 : .0062,
      machines: [{ kind: lawn ? 'mowerSeat' : 'truckSeat', x: me.x, z: me.z, a: me.a, s: lawn ? 1.15 : 1 }] });
  }
  function size() { var c = $('ride-' + half), w = c.clientWidth, h = c.clientHeight; if (w && h) { W = w; H = h; } }

  /* ---- hands ---- */
  var stage = $('ride-stage');
  stage.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return; fine = e.shiftKey; if (e.target !== stage) return;
    if (e.key === 'Escape') { location.href = $('ride-leave').href; return; }
    var d = KEY[e.code]; if (!d) return; if ((d === 'd' && me.z <= 4.01) || (d === 'u' && me.z >= END - .01)) return; // at either end the page scrolls again
    e.preventDefault(); if (calm()) { if (!e.repeat && (d === 'u' || d === 'd')) go(at + (d === 'u' ? 1 : -1)); return; } held[e.code] = 1; wake();
  });
  stage.addEventListener('keyup', function (e) { fine = e.shiftKey; delete held[e.code]; }); stage.addEventListener('blur', function () { held = {}; });
  $('ride-on').addEventListener('click', function () { if (goal !== null) return; if (at === STOPS.length - 1) { pick(half === 'lawn' ? 'snow' : 'lawn'); try { history.replaceState(null, '', half === 'snow' ? '#snow' : location.pathname); } catch (e) { /* a sandboxed preview */ } } else go(me.z < STOPS[0] + 1 ? 1 : at + 1); });
  $('ride-back').addEventListener('click', function () { go(at - 1); });
  Array.prototype.forEach.call(box.querySelectorAll('[data-half-pick]'), function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-half-pick')); }); });
  Array.prototype.forEach.call(box.querySelectorAll('[data-stop]'), function (b, i) { b.addEventListener('click', function () { go(i); }); });
  $('ride-pause').addEventListener('click', function () { quiet = !quiet; this.setAttribute('aria-pressed', quiet ? 'true' : 'false'); this.textContent = quiet ? T.snowOn : T.snowOff; wake(); });
  var wait = 0; window.addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(function () { size(); draw(0); }, 120); });
  function light() { ['lawn', 'snow'].forEach(function (h) { if (made[h]) made[h].light(dark()); }); draw(0); }
  function manner() { box.classList.toggle('is-still', calm()); $('ride-still').textContent = calm() ? T.still : ''; }
  if (darkQ.addEventListener) { darkQ.addEventListener('change', light); calmQ.addEventListener('change', function () { manner(); goal = null; me.v = 0; draw(0); wake(); }); }
  document.addEventListener('visibilitychange', wake); if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; wake(); }).observe(stage);
  window.addEventListener('hashchange', function () { if (location.hash === '#snow' && half !== 'snow') pick('snow'); });

  box.classList.add('is-on'); manner(); pick(location.hash === '#snow' ? 'snow' : 'lawn');
})();
