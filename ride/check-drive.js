// The rules of the two machines, checked with no browser:  node ride/check-drive.js
'use strict';
const D = require('./drive.js'), dt = 1 / 60; let bad = 0;
const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t); };
const run = (f, m, i, s, load) => { for (let n = 0; n < s * 60; n++) f(m, i, dt, load); return m; };
const at = o => ({ x: 0, z: 0, a: 0, v: 0, w: 0, s: 0, ...o }), far = (m, x = 0, z = 0) => Math.hypot(m.x - x, m.z - z), deg = a => Math.round(a * 57.3);

let m = run(D.mower, at(), { go: 0, turn: 1 }, 3.2); ok(m.a > 6.283 && far(m) < 1e-9, `the mower turns all the way round on the spot (${deg(m.a)} degrees, moved ${far(m)} m)`);
m = run(D.mower, at(), { go: 0, turn: -1 }, 1); ok(m.a < -1 && far(m) < 1e-9, 'and the other way');
m = run(D.mower, at(), { go: 1, turn: 0 }, 2); ok(m.z > 8 && Math.abs(m.x) < 1e-9, 'it drives straight'); m = run(D.mower, m, { go: 0, turn: 0 }, 1); ok(m.v === 0 && m.w === 0, 'and stops when let go');
m = run(D.mower, at(), { go: 1, turn: 1 }, 2); ok(m.x > 1 && m.a > 1, 'right is right');

m = run(D.truck, at(), { go: 0, turn: 1 }, 3); ok(m.a === 0 && far(m) < 1e-9 && m.s === D.LOCK, 'the truck standing still turns its wheels and nothing else');
m = run(D.truck, at(), { go: 1, turn: 1 }, 2); ok(m.a > .5 && m.x > 0, `rolling forward, right is right (${deg(m.a)} degrees)`);
m = run(D.truck, at(), { go: -1, turn: 1 }, 2); ok(m.a < -.4 && m.z < 0, `backing up with the wheel to the right swings the nose left (${deg(m.a)} degrees)`);
{ const t = at({ v: 3, s: D.LOCK }); let lo = 1e9, hi = -1e9; for (let n = 0; n < 1200; n++) { D.truck(t, { go: 1, turn: 1 }, dt); lo = Math.min(lo, t.x); hi = Math.max(hi, t.x); } ok(hi - lo > 7, `it needs room to turn: a circle ${(hi - lo).toFixed(1)} m across`); }
ok(run(D.truck, at(), { go: 1, turn: 0 }, 4, 1).z < run(D.truck, at(), { go: 1, turn: 0 }, 4, 0).z, 'a full blade is slower');

// every piece of lawn can be reached by the deck: stand as near as the edges and beds allow, face it, and measure
{ const Y = D.YARD, r = Y.deck / 2 + .1; let all = 0, miss = 0;
  for (let x = Y.x0 + .1; x < Y.x1; x += .2) for (let z = Y.z0 + .1; z < 37.3; z += .2) {
    if (Y.beds.some(b => Math.hypot((x - b[0]) / b[2], (z - b[1]) / b[3]) < 1)) continue; all++;
    const p = { x, z, a: 0 }; D.keepMower(p); p.a = Math.atan2(x - p.x, z - p.z); const k = D.deck(p); if (Math.hypot(k[0] - x, k[1] - z) > r && Math.hypot(p.x - x, p.z - z) > r) miss++; }
  ok(miss === 0, `the deck reaches every part of the lawn (${all} places, ${miss} out of reach)`); }
// every piece of the lot can be reached by the blade, heading straight for one of its four sides
{ const L = D.LOT.lot; let all = 0, miss = 0;
  for (let x = L.x0 + .1; x < L.x1; x += .25) for (let z = L.z0 + .1; z < L.z1; z += .25) { all++;
    if (![0, 1, 2, 3].some(q => { const a = q * Math.PI / 2, m = { x: x - Math.sin(a) * 3.15, z: z - Math.cos(a) * 3.15, a }; D.keepTruck(m); const b = D.blade(m); return Math.hypot(b[0] - x, b[1] - z) < .1; })) miss++; }
  ok(miss === 0, `the blade reaches every part of the lot (${all} places, ${miss} out of reach)`); }
// neither can leave its place or stick, whatever is pressed
{ let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, pick = () => Math.floor(rnd() * 3) - 1; let out = 0, still = 0, worst = 0;
  for (const kind of ['mower', 'truck']) { const S = kind === 'mower' ? D.YARD : D.LOT, m = at(S.start); let i = { go: 1, turn: 0 }, px = 0, pz = 0;
    for (let n = 0; n < 60 * 600; n++) { if (n % 50 === 0) i = { go: pick() || 1, turn: pick() }; D[kind](m, i, dt); D[kind === 'mower' ? 'keepMower' : 'keepTruck'](m);
      if (!(m.x > S.x0 && m.x < S.x1 && m.z > S.z0 && m.z < S.z1)) out++; if (n % 300 === 0) { still = Math.hypot(m.x - px, m.z - pz) < .3 ? still + 1 : 0; worst = Math.max(worst, still); px = m.x; pz = m.z; } } }
  ok(out === 0 && worst < 3, `ten minutes of keys at random: never outside (${out}), never stuck (${worst})`); }
console.log('failed', bad); process.exit(bad ? 1 : 0);
