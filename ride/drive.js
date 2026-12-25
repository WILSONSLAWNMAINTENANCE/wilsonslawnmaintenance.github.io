// How the two machines move, and the two places they work. Only numbers: no page, no drawing, so it can be checked by
// itself (node ride/check-drive.js). ride/ride.js reads the keys and the round buttons, and draws what comes out.
//
// The mower is a zero-turn: left and right spin it on the spot, all the way round, whether it rolls or not.
// The plow is a truck: its wheels steer, and it turns only while it rolls. Backing up with the wheel to the right
// swings the nose to the left, as in any truck.
//
// Metres and seconds. x to the right, z away from the street; `a` is the heading, 0 facing away from the street, and
// it grows to the right. A machine is { x, z, a, v (speed), w (spin, the mower), s (the front wheels, the truck) }.
(function (root) {
  'use strict';
  var BASE = 3.15, REAR = 1.65, LOCK = .62, BLADE = 3.15, TAIL = 2.9; // the truck: axle to axle, middle to rear axle, how far the wheels turn, middle to blade, middle to tailgate
  function toward(v, to, by) { return v < to ? Math.min(to, v + by) : Math.max(to, v - by); }
  function hold(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // i: { go: 1 forward, -1 back, 0; turn: 1 right, -1 left, 0; slow: true for exact work }
  function mower(m, i, dt) {
    var want = i.go * (i.slow ? 1.6 : 6.4) * (i.go < 0 ? .6 : 1), rate = i.slow ? .8 : 2.3 - .9 * Math.min(1, Math.abs(m.v) / 6.4);
    m.v = toward(m.v, want, (want * m.v < 0 || !want ? 13 : 6) * dt); m.w = toward(m.w || 0, i.turn * rate, 11 * dt);
    m.a += m.w * dt; m.x += Math.sin(m.a) * m.v * dt; m.z += Math.cos(m.a) * m.v * dt;
  }
  // load: how full the blade is, 0 to 1. A full blade is slower to push.
  function truck(m, i, dt, load) {
    var want = i.go * (i.slow ? 1.6 : i.go < 0 ? 5 : 6.4 - 2.2 * (load || 0));
    m.v = toward(m.v, want, (want * m.v < 0 || !want ? 11 : 5) * dt); m.s = toward(m.s || 0, i.turn * LOCK, (i.turn ? 2.1 : 2.8) * dt);
    var x = m.x - Math.sin(m.a) * REAR, z = m.z - Math.cos(m.a) * REAR, d = m.v * dt, a = m.a; // the rear axle only ever follows
    m.a += d / BASE * Math.tan(m.s); a = (a + m.a) / 2; x += Math.sin(a) * d; z += Math.cos(a) * d;
    m.x = x + Math.sin(m.a) * REAR; m.z = z + Math.cos(m.a) * REAR;
  }

  /* ---- the two places ---- */
  var YARD = { x0: -18, x1: 18, z0: 0, z1: 39.5, // the ground; the lawn is what the zones leave free of drive, walk and mulch
    keep: { x0: -17.05, x1: 17.05, z0: .95, z1: 36.5 }, // where the middle of the mower may be; the deck reaches the edge from there
    beds: [[-9.5, 13.5, 2.3, 3], [12.4, 23, 2, 2.6], [-11.5, 27.5, 1.7, 1.7]], start: { x: -2.2, z: 3, a: 0 }, deck: 2.45, ahead: .35 };
  var LOT = { x0: -23, x1: 23, z0: 0, z1: 44, lot: { x0: -17, x1: 17, z0: 6, z1: 38 }, push: 1.6, room: 4.9, // how far over the edge the blade may go, so a pile can stand off the lot; and the tailgate, to line up
    start: { x: 0, z: 4.2, a: 0 }, blade: 3.5 };

  // Keep the mower on the lawn and out of the beds. It slides along an edge; it never sticks.
  function keepMower(m) {
    var k = YARD.keep, was = [m.x, m.z]; m.x = hold(m.x, k.x0, k.x1); m.z = hold(m.z, k.z0, k.z1);
    YARD.beds.forEach(function (b) { var rx = b[2] + .85, rz = b[3] + .85, u = (m.x - b[0]) / rx, w = (m.z - b[1]) / rz, d = Math.hypot(u, w); if (d < 1) { if (d < 1e-3) { u = 1; d = 1; } m.x = b[0] + u / d * rx; m.z = b[1] + w / d * rz; } });
    return Math.hypot(m.x - was[0], m.z - was[1]);
  }
  // Keep the blade and the tailgate near the lot, whichever way the truck stands.
  function keepTruck(m) {
    var L = LOT.lot, out = 0;
    [BLADE, -TAIL].forEach(function (d) {
      var p = d > 0 ? LOT.push : LOT.room;
      var x = m.x + Math.sin(m.a) * d, z = m.z + Math.cos(m.a) * d, dx = hold(x, L.x0 - p, L.x1 + p) - x, dz = hold(z, L.z0 - p, L.z1 + p) - z; m.x += dx; m.z += dz; out += Math.hypot(dx, dz);
    });
    return out;
  }
  function deck(m) { return [m.x + Math.sin(m.a) * YARD.ahead, m.z + Math.cos(m.a) * YARD.ahead]; }
  function blade(m) { return [m.x + Math.sin(m.a) * BLADE, m.z + Math.cos(m.a) * BLADE]; }
  function tail(m) { return [m.x - Math.sin(m.a) * TAIL, m.z - Math.cos(m.a) * TAIL]; }

  var api = { mower: mower, truck: truck, keepMower: keepMower, keepTruck: keepTruck, deck: deck, blade: blade, tail: tail, YARD: YARD, LOT: LOT, LOCK: LOCK };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RideDrive = api;
})(this);
