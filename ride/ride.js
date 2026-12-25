// The ride, in two ways. Drive it yourself (ride/free.js): the whole lawn on the mower, a parking lot in the plow truck.
// Or the five steps: from the driver's seat, down an overgrown lawn until it is trimmed, then up a snowed-in drive until
// it is clear. The words of the steps are the two lists in ride/index.html (each step is one <li>), so the page reads the
// same without this script. It never starts by itself. The pictures are drawn by yard/scene3d.js.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, box = $('ride'), D = window.Scene3D;
  if (!box || !D) return;
  var doc = document.documentElement, calmQ = window.matchMedia('(prefers-reduced-motion: reduce)'), darkQ = window.matchMedia('(prefers-color-scheme: dark)');
  var ES = (doc.getAttribute('lang') || 'en').slice(0, 2) === 'es';
  var T = ES ? { snowOff: 'Parar la nevada', snowOn: 'Que siga nevando', on: 'Seguir', start: 'Arrancar', going: 'En marcha…', snow: 'Ahora la nieve', lawn: 'Ahora el césped', step: 'Paso {a} de {b}', still: 'Este dispositivo pide menos movimiento, así que se muestra parada por parada: cada tecla, un movimiento corto.',
      begin: 'Arrancar', more: 'Seguir manejando', seat: 'Desde el asiento', behind: 'Desde atrás', againLawn: 'Que vuelva a crecer', againSnow: 'Que nieve otra vez', nextLawn: 'Ahora el estacionamiento', nextSnow: 'Ahora el césped',
      nameLawn: 'El césped', nameSnow: 'El estacionamiento', mown: '{p}% cortado', cleared: '{p}% despejado', doneLawn: 'Todo el césped está cortado.', doneSnow: 'El estacionamiento está despejado.',
      hintLawn: 'Izquierda y derecha la giran en el mismo sitio.', hintDown: 'Pala abajo. Empuje la nieve hasta pasar el borde.', hintUp: 'Pala arriba. Gire mientras rueda hacia atrás y alinee la próxima pasada.', hintBehind: 'Hay un montón detrás de la camioneta. Avance.', hintDone: 'Siga manejando todo lo que quiera.' }
    : { snowOff: 'Stop the snowfall', snowOn: 'Start the snowfall', on: 'Drive on', start: 'Start driving', going: 'Driving…', snow: 'Now the snow', lawn: 'Now the lawn', step: 'Step {a} of {b}', still: 'This device asks for less motion, so it is shown stop by stop: each key is one short move.',
      begin: 'Start driving', more: 'Keep driving', seat: "Driver's seat", behind: 'From behind', againLawn: 'Let it grow back', againSnow: 'Let it snow again', nextLawn: 'Now the parking lot', nextSnow: 'Now the lawn',
      nameLawn: 'The lawn', nameSnow: 'The parking lot', mown: '{p}% mown', cleared: '{p}% cleared', doneLawn: 'The whole lawn is mown.', doneSnow: 'The lot is clear.',
      hintLawn: 'Left and right spin it on the spot.', hintDown: 'Blade down. Push the snow past the edge.', hintUp: 'Blade up. Turn while it rolls back, and line up the next pass.', hintBehind: 'There is a pile behind the truck. Pull forward.', hintDone: 'Keep driving as long as you like.' };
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
  var mode = 'free', begun = false, open = true, half = 'lawn', free = {}, made = {}, me = { x: 0, z: STOPS[0], a: 0, v: 0 }, at = 0, goal = null, bits = [], flakes = [], clock = 0, W = 0, H = 0, coarse = 1, slow = 0;
  function scene() {
    if (made[half] !== undefined) return made[half];
    spare('made'); var half2 = half, lawn = half === 'lawn', L = LOOKS[half], s = D.make($('ride-' + half), { x0: -20, x1: 20, z0: 0, z1: 150, res: 12, wrap: 36, near: 5, tufts: 150000, zones: lawn ? lawnZones : snowZones, stand: lawn ? lawnStand : snowStand, machines: [lawn ? 'mowerSeat' : 'truckSeat'] });
    if (s) { s.season(L.season, L, dark(), 12); fresh(s); $('ride-' + half).addEventListener('webglcontextlost', function () { if (made[half2] === s) { made[half2] = null; plain(); } }); }
    return made[half] = s;
  }
  function own() { // the drive-it-yourself scene of this half
    if (free[half] !== undefined) return free[half]; spare('free'); var h = half, F = window.RideFree && window.RideFree($('ride-free-' + h), h, LOOKS[h], dark(), $('ride-map'));
    if (F) $('ride-free-' + h).addEventListener('webglcontextlost', function () { if (free[h] === F) { free[h] = null; plain(); } });
    return free[h] = F || null;
  }
  function spare(kind) { // changing between driving and the steps: the drawings of the other way are let go, so a phone holds two at most
    var from = kind === 'free' ? made : free; ['lawn', 'snow'].forEach(function (h) {
      var x = from[h], c = $(kind === 'free' ? 'ride-' + h : 'ride-free-' + h), e; if (!x) return; delete from[h]; e = (x.scene || x).gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); c.parentNode.replaceChild(c.cloneNode(false), c);
    });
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
    if (mode === 'free') return;
    var last = at === STOPS.length - 1 && goal === null, on = $('ride-on'); $('ride-back').disabled = at === 0 && me.z < STOPS[0] + 1; quote(last);
    on.textContent = last ? (half === 'lawn' ? T.snow : T.lawn) : goal !== null ? T.going : at === 0 && me.z < STOPS[0] + 1 ? T.start : T.on;
    $('ride-fill').style.transform = 'scaleX(' + Math.max(0, Math.min(1, (me.z - STOPS[0]) / (STOPS[4] - STOPS[0]))) + ')';
  }
  function quote(on) { $('ride-quote').hidden = !on; }
  function pick(h, z) { // which half, and in the steps from where
    half = h; goal = null; bits = []; held = {}; box.setAttribute('data-half', h); box.setAttribute('data-mode', mode);
    press('[data-half-pick]', 'data-half-pick', h); press('[data-mode-pick]', 'data-mode-pick', mode); card(open);
    if (mode === 'free') { var o = own(); if (!o) { plain(); return; } size(); $('ride-again').textContent = h === 'lawn' ? T.againLawn : T.againSnow; $('ride-view').textContent = o.state().seat ? T.behind : T.seat; spoke = o.done ? 100 : 0; shown = ''; tell(); draw(0); wake(); return; }
    me = { x: h === 'lawn' ? 0 : 1.42, z: z || STOPS[0], a: 0, v: 0 };
    var s = scene(); if (!s) { plain(); return; } fresh(s); size(); if (me.z > STOPS[0]) work(me.x, STOPS[0], me.x, me.z); show(near()); draw(0); wake();
  }
  function press(q, name, v) { Array.prototype.forEach.call(box.querySelectorAll(q), function (b) { b.setAttribute('aria-pressed', b.getAttribute(name) === v ? 'true' : 'false'); }); }

  /* ---- how to drive: shown before the start, and again at any time ---- */
  function card(on) {
    open = on; box.classList.toggle('is-card', on); $('ride-card').hidden = !on; $('ride-start').textContent = begun ? T.more : T.begin; $('ride-how').setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) { held = {}; goal = null; me.v = 0; if (free[half]) free[half].halt(); } size();
  }
  function begin() { // the keyboard goes to the picture in the same moment, so the first key already drives
    begun = true; card(false); stage.focus({ preventScroll: true }); var r = $('ride-box').getBoundingClientRect(); if (r.top < 60 || r.bottom > window.innerHeight - 50) $('ride-box').scrollIntoView({ block: 'center', behavior: 'auto' }); draw(0); wake();
  }
  function way(m) { mode = m; pick(half); }

  /* ---- the words while driving it yourself ---- */
  var shown = '', spoke = 0;
  function tell() {
    var F = free[half]; if (!F) return; var q = F.state(), lawn = half === 'lawn', p = q.done ? 100 : Math.min(99, Math.floor(q.share * 100)), line = q.done ? (lawn ? T.doneLawn : T.doneSnow) : (lawn ? T.mown : T.cleared).replace('{p}', p), hint = q.done ? T.hintDone : lawn ? T.hintLawn : q.behind ? T.hintBehind : q.blade === 'up' ? T.hintUp : T.hintDown;
    if (line + hint === shown) return; shown = line + hint; $('ride-name').textContent = lawn ? T.nameLawn : T.nameSnow; $('ride-count').textContent = line; $('ride-hint').textContent = hint; $('ride-done').style.transform = 'scaleX(' + p / 100 + ')';
    $('ride-next').hidden = !q.done; $('ride-next').textContent = lawn ? T.nextLawn : T.nextSnow; $('ride-finish').hidden = q.done; quote(q.done);
    if (p < spoke) spoke = 0; if (p >= spoke + 25 || (q.done && spoke < 100)) { spoke = q.done ? 100 : p; $('ride-live').textContent = line; }
  }
  function near() { var n = 0; STOPS.forEach(function (z, i) { if (me.z > z - 3.5) n = i; }); return n; }
  function go(i) {
    i = Math.max(0, Math.min(STOPS.length - 1, i)); if (calm()) { var o = me.z; me.z = STOPS[i]; if (me.z > o) work(me.x, o, me.x, me.z); show(i); draw(0); return; }
    goal = STOPS[i]; if (goal < me.z - 30) { me.z = goal; me.v = 0; goal = null; show(i); draw(0); return; } buttons(); wake();
  }
  function work(ax, az, bx, bz) { var s = scene(); if (half === 'lawn') s.work(ax, az, bx, bz + .6, 2.35); else s.work(ax, az + 2.9, bx, bz + 3.1, 3.4); }

  /* ---- driving ---- */
  var held = {}, KEY = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, fine = false, frame = 0, last = 0, seen = true, ahead = true;
  function on(d) { for (var c in held) if (held[c] === d) return 1; return 0; } // held: each key or round button that is down, and its direction
  function tick(t) {
    frame = 0; var gap = last ? t - last : 16, dt = Math.min(.045, gap / 1000), fwd = on('u') - on('d'), side = on('r') - on('l'), top = (half === 'lawn' ? 5.6 : 6.6) * (fine ? .3 : 1), want = 0; last = t;
    slow += ((gap > 48 ? 1 : 0) - slow) * .05; if (slow > .75 && coarse > .5) { coarse *= .7; slow = 0; }
    if (mode === 'free') { if (!open) { free[half].drive({ go: fwd, turn: side, slow: fine }, dt); tell(); } draw(dt); if (moving()) frame = requestAnimationFrame(tick); else last = 0; return; }
    if (fwd) { goal = null; want = fwd * top * (fwd < 0 ? .6 : 1); } else if (goal !== null) { var d = goal - me.z; if (Math.abs(d) < .12) { goal = null; me.v = 0; } else want = Math.max(-top, Math.min(top, d * 1.1)); }
    me.v += Math.max(-9 * dt, Math.min(5 * dt, want - me.v)); if (!want && Math.abs(me.v) < .04) me.v = 0;
    var ox = me.x, oz = me.z, mid = half === 'lawn' ? 0 : 1.2, wide = half === 'lawn' ? 1.1 : .5; me.z = Math.max(4, Math.min(END, me.z + me.v * dt));
    var to = side ? mid + side * wide : goal !== null || !fwd ? (half === 'lawn' ? 0 : 1.42) : me.x, sx = Math.max(-1, Math.min(1, (to - me.x) * 2)) * Math.min(1, Math.abs(me.v) * .4); me.x += sx * dt * 1.4; me.a += (Math.atan2(sx * 1.4, Math.max(2, Math.abs(me.v))) * (me.v < 0 ? -.6 : .6) - me.a) * Math.min(1, dt * 5);
    if (me.z > oz) { work(ox, oz, me.x, me.z); spray(dt); } var n = near(); if (n !== at) show(n); else buttons();
    clock += dt; draw(dt);
    if (moving()) frame = requestAnimationFrame(tick); else last = 0;
  }
  function moving() {
    if (mode === 'free') return !calm() && seen && !document.hidden && !!free[half] && ((!open && (on('u') || on('d') || on('l') || on('r') || free[half].moving())) || (half === 'snow' && !quiet));
    return !calm() && seen && !document.hidden && made[half] && (me.v || goal !== null || on('u') || on('d') || bits.length || (half === 'snow' && !quiet));
  }
  var quiet = false;
  function wake() { if (!frame && moving()) { last = 0; frame = requestAnimationFrame(tick); } }
  function spray(dt) {
    var n = me.v * dt * (half === 'lawn' ? 14 : 34); while (Math.random() < n--) { if (bits.length > 500) return; var r = Math.random;
      if (half === 'lawn') bits.push([me.x + 1.3, .25, me.z + .2 + r() * .6, 2 + r() * 2.6, 1 + r() * 1.6, me.v * .5 + r(), .8, .03 + r() * .04, r() < .5 ? [.5, .73, .24] : [.29, .5, .14]]);
      else { var s = r() < .72 ? 1 : -1; bits.push([me.x + s * (1.5 + r() * .3), .25 + r() * .7, me.z + 3.3, s * (1.4 + r() * 2.8), 1.2 + r() * 2.4, me.v * .7 + r() * 1.5, .8 + r() * .4, .05 + r() * .16, [1, 1, 1]]); } }
  }
  var dots = new Float32Array(1500 * 8);
  function draw(dt) {
    if (mode === 'free') { var o = free[half]; if (o && W) { o.sparse = coarse; o.draw(dt, W, H, Math.min(window.devicePixelRatio || 1, 1.6) * coarse, dark(), !quiet); } return; }
    var s = made[half]; if (!s) return; var night = dark(), L = LOOKS[half], n = 0, k = Math.min(window.devicePixelRatio || 1, 1.6) * coarse, q = night ? .5 : 1, lawn = half === 'lawn'; s.size(Math.round(W * k), Math.round(H * k));
    function dot(x, y, z, r, c, a) { if (n < 1500) { dots.set([x, y, z, r, c[0] * q, c[1] * q, c[2] * q, a], n * 8); n++; } }
    var up = lawn ? 1.86 : 1.8, bump = me.v ? Math.sin(clock * 9) * .006 * Math.min(1, me.v / 4) : 0, c = Math.cos(me.a), sn = Math.sin(me.a), ex = lawn ? 0 : -.39, ez = lawn ? -.95 : -.1, eye = [me.x + ex * c + ez * sn, up + bump, me.z - ex * sn + ez * c];
    if (!lawn) { if (!flakes.length) for (var i = 0; i < 700; i++) flakes.push([Math.random() * 30 - 15, Math.random() * 9, Math.random() * 34, .018 + Math.random() * .035, Math.random() * 6]); flakes.forEach(function (f) { var ft = quiet ? 0 : dt; f[4] += ft; f[1] -= (1 + f[3] * 12) * ft; f[0] += Math.sin(f[4]) * .3 * ft; if (f[1] < 0) f[1] = 9; var z = me.z + 3.4 + ((f[2] - me.z) % 34 + 34) % 34; dot(f[0], f[1], z, f[3], [1, 1, 1], .85); }); }
    bits = bits.filter(function (b) { b[6] -= dt; b[4] -= 9 * dt; b[0] += b[3] * dt; b[1] += b[4] * dt; b[2] += b[5] * dt; if (b[6] < 0 || b[1] < 0) return false; dot(b[0], b[1], b[2], b[7], b[8], .9); return true; });
    var F = .5 * Math.max(W, H * 1.15), Y0 = H * .42, pitch = lawn ? .22 : .15, warm = [1.5, .95, .42], lamps = [[me.x, 1.3, me.z + 8, 9, lawn ? [.7, .65, .5] : [1.9, 1.7, 1.25]]], hx = lawn ? 0 : -4.8;
    lamps.push([-4 + hx, 2.5, 28.2 + HOUSE, 10, warm], lawn ? [-2.4, 2.6, 121, 9, warm] : [-7.1, 2.6, 123, 9, warm], [4.8 + hx, 3, 27.6 + HOUSE, 9, [.9, .55, .25]]);
    s.render({ vp: D.lens(W, H, F, Y0, eye, me.a * .6, pitch, .07, 700), eye: eye, hz: 1 - 2 * Y0 / H + 2 * F / H * Math.tan(pitch), centre: [me.x, me.z + 15], reach: 23, px: F * k, dots: dots, n: n, lamps: lamps, glows: night ? [[lawn ? -2.4 : -7.1, 2.62, lawn ? 120.8 : 122.8, 2.6, [.5, .36, .16]]] : [], time: clock, sky: night ? L.night : L.sky, sparse: coarse, fog: lawn ? .0042 : .0062,
      machines: [{ kind: lawn ? 'mowerSeat' : 'truckSeat', x: me.x, z: me.z, a: me.a, s: lawn ? 1.15 : 1 }] });
  }
  function size() { var c = $('ride-' + (mode === 'free' ? 'free-' : '') + half), w = c.clientWidth, h = c.clientHeight; if (w && h) { W = w; H = h; } }

  /* ---- hands ---- */
  // The keys work wherever the keyboard is in the ride (on the picture, on a button of the bar) or nowhere at all, once it
  // has begun and the picture is in view. Before this they worked only after a click on the picture: pressing "Start
  // driving" left the keyboard on that button. A key pressed in another part of the page is that part's own.
  var stage = $('ride-stage');
  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || !box.classList.contains('is-on')) return; var t = e.target, inside = box.contains(t); fine = e.shiftKey;
    if ((!inside && t !== document.body && t !== doc) || document.querySelector('dialog[open]') || !ahead) return;
    if (e.key === 'Escape') { if (open && begun) begin(); else if (inside) location.href = $('ride-leave').href; return; }
    if (e.code === 'KeyH' && inside) { if (open) begin(); else { card(true); $('ride-start').focus(); draw(0); } return; }
    var d = KEY[e.code]; if (!d) return; if (open) { if (d !== 'u' && !(inside && begun)) return; begin(); } if (!begun) return;
    if (mode === 'steps' && ((d === 'd' && me.z <= 4.01) || (d === 'u' && me.z >= END - .01))) return; // at either end of the steps the page scrolls again
    e.preventDefault(); if (calm()) { if (!e.repeat) step(d); return; } held[e.code] = d; wake();
  });
  function step(d) { if (mode === 'free') { free[half].nudge(d); tell(); draw(0); } else if (d === 'u' || d === 'd') go(at + (d === 'u' ? 1 : -1)); }
  function letGo() { held = {}; }
  document.addEventListener('keyup', function (e) { fine = e.shiftKey; delete held[e.code]; }); window.addEventListener('blur', letGo);
  document.addEventListener('focusin', function (e) { if (!box.contains(e.target)) letGo(); });
  // the round buttons, for thumbs: held like a key, two at once if wanted
  Array.prototype.forEach.call(box.querySelectorAll('[data-pad]'), function (b) {
    var d = b.getAttribute('data-pad'), k = 'pad-' + d, by = 0; function off() { delete held[k]; b.classList.remove('is-down'); }
    b.addEventListener('pointerdown', function (e) { by = Date.now(); if (calm()) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } begun = true; held[k] = d; b.classList.add('is-down'); wake(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, off); }); b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { if (calm()) { step(d); return; } if (Date.now() - by < 1500) return; held[k] = d; wake(); setTimeout(off, 350); }); // a click with no finger: a switch, a voice, a screen reader
  });
  $('ride-start').addEventListener('click', begin); $('ride-tour').addEventListener('click', function () { mode = 'steps'; open = false; begun = true; pick(half); begin(); });
  $('ride-how').addEventListener('click', function () { if (open) begin(); else { card(true); $('ride-start').focus(); draw(0); } });
  $('ride-view').addEventListener('click', function () { this.textContent = free[half].view() ? T.behind : T.seat; draw(0); wake(); });
  $('ride-again').addEventListener('click', function () { free[half].fresh(); spoke = 0; shown = ''; tell(); draw(0); wake(); });
  $('ride-finish').addEventListener('click', function () { free[half].finish(); tell(); draw(0); $('ride-next').focus(); });
  $('ride-next').addEventListener('click', function () { other(); stage.focus({ preventScroll: true }); });
  Array.prototype.forEach.call(box.querySelectorAll('[data-mode-pick]'), function (b) { b.addEventListener('click', function () { if (mode !== b.getAttribute('data-mode-pick')) way(b.getAttribute('data-mode-pick')); }); });
  function other() { pick(half === 'lawn' ? 'snow' : 'lawn'); try { history.replaceState(null, '', half === 'snow' ? '#snow' : location.pathname); } catch (e) { /* a sandboxed preview */ } }
  $('ride-on').addEventListener('click', function () { if (goal !== null) return; if (at === STOPS.length - 1) { other(); return; } if (open) { begun = true; card(false); } go(me.z < STOPS[0] + 1 ? 1 : at + 1); });
  $('ride-back').addEventListener('click', function () { if (open) { begun = true; card(false); } go(at - 1); });
  Array.prototype.forEach.call(box.querySelectorAll('[data-half-pick]'), function (b) { b.addEventListener('click', function () { pick(b.getAttribute('data-half-pick')); }); });
  Array.prototype.forEach.call(box.querySelectorAll('[data-stop]'), function (b, i) { b.addEventListener('click', function () { if (open) { begun = true; card(false); } go(i); }); });
  $('ride-pause').addEventListener('click', function () { quiet = !quiet; this.setAttribute('aria-pressed', quiet ? 'true' : 'false'); this.textContent = quiet ? T.snowOn : T.snowOff; wake(); });
  var wait = 0; window.addEventListener('resize', function () { clearTimeout(wait); wait = setTimeout(function () { size(); draw(0); }, 120); });
  if ('ResizeObserver' in window) new ResizeObserver(function () { var w = W, h = H; size(); if (w !== W || h !== H) draw(0); }).observe($('ride-box'));
  function light() { ['lawn', 'snow'].forEach(function (h) { if (made[h]) made[h].light(dark()); if (free[h]) free[h].scene.light(dark()); }); draw(0); }
  function manner() { box.classList.toggle('is-still', calm()); $('ride-still').textContent = calm() ? T.still : ''; }
  if (darkQ.addEventListener) { darkQ.addEventListener('change', light); calmQ.addEventListener('change', function () { manner(); goal = null; me.v = 0; draw(0); wake(); }); }
  document.addEventListener('visibilitychange', function () { letGo(); wake(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { var e = es[es.length - 1]; seen = e.isIntersecting; ahead = e.intersectionRatio > .35; if (!ahead) letGo(); wake(); }, { threshold: [0, .2, .36, .6] }).observe($('ride-box'));
  window.addEventListener('hashchange', function () { if (location.hash === '#snow' && half !== 'snow') pick('snow'); });

  window.RideNow = function () { var o = mode === 'free' && free[half] ? free[half].state() : { half: half, x: me.x, z: me.z, a: me.a, v: me.v }; o.mode = mode; o.open = open; return o; }; // for the checks: where the machine is
  box.classList.add('is-on'); manner(); pick(location.hash === '#snow' ? 'snow' : 'lawn');
})();
