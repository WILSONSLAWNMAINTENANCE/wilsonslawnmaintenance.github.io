// "Get a quote" on the work page: turns four picks into one sentence to read out or paste.
// Nothing is sent and nothing is kept. Without this script the page still says what to have ready.
(function () {
  'use strict';
  var box = document.getElementById('ready'), out = document.getElementById('ready-words'), said = document.getElementById('ready-done');
  if (!box || !out) return;
  function picked(name) { return Array.prototype.map.call(box.querySelectorAll('[data-pick="' + name + '"] input:checked'), function (i) { return i.value; }); }
  var ES = (document.documentElement.lang || 'en').slice(0, 2) === 'es';
  var T = ES ? { and: ' y ', hello: 'Hola, busco ', some: 'ayuda con mi patio', yard: 'El patio mide ', end: 'La dirección es: ________. ¿Me puede dar una cotización?', pick: 'Seleccionado. Cópielo con el teclado o con una pulsación larga.', done: 'Copiado.' }
    : { and: ' and ', hello: 'Hello, I am looking for ', some: 'some help with my yard', yard: 'The yard is ', end: 'The address is: ________. Could you give me a quote?', pick: 'Selected. Copy it with your keyboard or a long press.', done: 'Copied.' };
  function join(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + T.and + a[a.length - 1]; }
  function write() {
    var what = picked('what'), size = picked('size')[0], often = picked('often')[0], when = picked('when')[0];
    var t = T.hello + (what.length ? join(what) : T.some) + (often ? ', ' + often : '') + (when ? ', ' + when : '') + '. ';
    if (size) t += T.yard + size + '. ';
    out.textContent = t + T.end;
    said.textContent = '';
  }
  box.addEventListener('change', write);
  document.getElementById('ready-copy').addEventListener('click', function () {
    function select() { var r = document.createRange(); r.selectNodeContents(out); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); said.textContent = T.pick; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.textContent).then(function () { said.textContent = T.done; }, select); else select();
  });
  write(); box.hidden = false;
})();
