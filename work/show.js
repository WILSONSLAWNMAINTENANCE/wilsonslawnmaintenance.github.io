// The wall of pictures on the work page: pick a kind, and open one large. Without this script each picture is a plain
// link to itself. The viewer is the browser's own dialog: Escape closes it, the arrow keys, Home and End step through,
// a finger swipes, and closing puts the keyboard back on the picture last shown.
(function () {
  'use strict';
  var d = document, wall = d.getElementById('show-wall'), picks = d.getElementById('show-picks'); if (!wall || !window.HTMLDialogElement) return;
  var ES = (d.documentElement.lang || 'en').slice(0, 2) === 'es', T = ES ? { close: 'Cerrar', prev: 'Foto anterior', next: 'Foto siguiente', of: '{a} de {b}', view: 'Fotos en grande' } : { close: 'Close', prev: 'Previous picture', next: 'Next picture', of: '{a} of {b}', view: 'Pictures, large' };
  var all = Array.prototype.slice.call(wall.children), box = d.createElement('dialog'), at = 0, x0 = null;
  function shown() { return all.filter(function (li) { return !li.hidden; }); }
  function pick(k) { all.forEach(function (li) { li.hidden = !!k && li.getAttribute('data-kind') !== k; }); Array.prototype.forEach.call(picks.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-kind-pick') === k ? 'true' : 'false'); }); }
  picks.hidden = false; picks.addEventListener('click', function (e) { var b = e.target.closest('[data-kind-pick]'); if (b) pick(b.getAttribute('data-kind-pick')); });
  box.className = 'large'; box.setAttribute('aria-label', T.view);
  box.innerHTML = '<img alt=""><div class="large-foot"><button type="button" data-go="-1">←</button><p aria-live="polite"><b></b><span></span></p><button type="button" data-go="1">→</button><button type="button" data-shut></button></div>';
  var img = box.querySelector('img'), b = box.querySelector('b'), s = box.querySelector('p span'), go = box.querySelectorAll('[data-go]'); go[0].setAttribute('aria-label', T.prev); go[1].setAttribute('aria-label', T.next); box.querySelector('[data-shut]').textContent = T.close; d.body.appendChild(box);
  function show(i) { var list = shown(), li = list[at = (i + list.length) % list.length], pic = li.querySelector('img'); img.src = li.querySelector('a').href; img.alt = pic.alt; b.textContent = li.querySelector('span').textContent; s.textContent = T.of.replace('{a}', at + 1).replace('{b}', list.length); go[0].hidden = go[1].hidden = list.length < 2; }
  wall.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(shown().indexOf(a.parentNode)); box.showModal(); go[1].focus(); });
  box.addEventListener('click', function (e) { var g = e.target.closest('[data-go]'); if (g) show(at + +g.getAttribute('data-go')); else if (e.target.closest('[data-shut]')) box.close(); });
  box.addEventListener('keydown', function (e) { var k = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: shown().length - 1 }[e.key]; if (k === undefined) return; e.preventDefault(); show(k); });
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true }); box.addEventListener('touchend', function (e) { if (x0 === null) return; var m = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(m) > 48) show(at + (m < 0 ? 1 : -1)); });
  box.addEventListener('close', function () { var li = shown()[at]; if (li) li.querySelector('a').focus(); });
})();
