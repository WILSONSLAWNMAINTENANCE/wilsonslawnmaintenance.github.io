// How far down the page you are, and the way up and down. The bar at the foot of the window is plain HTML in every
// page; this adds three things to it and to the header:
//   the mown line   the strip under the menu is cut from left to right as the page is read, with a small mower at its tip
//   up and down     two round buttons at the right end of the bar; a ring round the first fills as the page is read
//   the cue         "More below", at the bottom centre while a page taller than the window is still at its top
// Nothing is kept and nothing is sent. With reduced motion the page jumps instead of gliding.
(function () {
  'use strict';
  var d = document, root = d.documentElement, bar = d.querySelector('.foot-bar'), mown = d.querySelector('.mown'); if (!bar) return;
  var ES = (root.getAttribute('lang') || 'en').slice(0, 2) === 'es', T = ES ? { up: 'Volver arriba', down: 'Ir al final de la página', cue: 'Hay más abajo' } : { up: 'Back to the top', down: 'To the foot of the page', cue: 'More below' };
  function svg(p) { return '<svg class="i" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }
  var UP = svg('<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>'), DOWN = svg('<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>');
  function make(cls, label, html) { var b = d.createElement('button'); b.type = 'button'; b.className = cls; if (label) { b.setAttribute('aria-label', label); b.title = label; } b.innerHTML = html; return b; }
  function calm() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function end() { return Math.max(0, root.scrollHeight - window.innerHeight); }
  function to(y) { window.scrollTo({ top: y, behavior: calm() ? 'auto' : 'smooth' }); }
  var jump = d.createElement('div'); jump.className = 'foot-jump';
  var up = make('jump jump-up', T.up, '<svg class="jump-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle class="jump-fill" cx="20" cy="20" r="17" pathLength="100"/></svg>' + UP), down = make('jump', T.down, DOWN);
  jump.appendChild(up); jump.appendChild(down); bar.appendChild(jump); var ring = up.querySelector('.jump-fill');
  var cue = null; if (!d.querySelector('#yard, #ride')) { cue = make('cue', '', '<span>' + T.cue + '</span>' + DOWN); d.body.appendChild(cue); cue.addEventListener('click', function () { to(window.scrollY + window.innerHeight * .8); }); }
  if (mown) { mown.classList.add('is-line'); mown.innerHTML = '<span class="mown-cut"></span><svg class="mown-tip" viewBox="0 0 30 16"><path d="M3 10h20l3-3h2" fill="none" stroke="#1d1f22" stroke-width="2"/><rect x="9" y="8" width="14" height="4" rx="1.5" fill="#c4241b"/><path d="M8 8V3m0 4h6l1-3" fill="none" stroke="#1d1f22" stroke-width="2.4" stroke-linecap="round"/><circle cx="7" cy="11.5" r="4" fill="#1d1f22"/><circle cx="7" cy="11.5" r="1.4" fill="#d9dcdf"/><circle cx="24" cy="13" r="2.4" fill="#1d1f22"/></svg>'; }
  function off(b, yes) { b.setAttribute('aria-disabled', yes ? 'true' : 'false'); } // not `disabled`: the keyboard keeps its place
  up.addEventListener('click', function () { to(0); }); down.addEventListener('click', function () { to(end()); });
  var asked = 0;
  function read() {
    asked = 0; var e = end(), y = window.scrollY, p = e > 40 ? Math.max(0, Math.min(1, y / e)) : 0; root.style.setProperty('--read', p.toFixed(4)); ring.style.strokeDashoffset = 100 - p * 100;
    jump.hidden = e <= 40; off(up, y < 4); off(down, y > e - 4); if (cue) cue.hidden = !(y < 40 && e > 160);
  }
  function ask() { if (!asked) asked = requestAnimationFrame(read); }
  window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask); window.addEventListener('load', ask); if ('ResizeObserver' in window) new ResizeObserver(ask).observe(d.body); read();
})();
