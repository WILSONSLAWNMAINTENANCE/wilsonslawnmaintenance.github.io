// "Get a quote" on the work page: turns four picks into one sentence to read out or paste.
// Nothing is sent and nothing is kept. Without this script the page still says what to have ready.
(function () {
  'use strict';
  var box = document.getElementById('ready'), out = document.getElementById('ready-words'), said = document.getElementById('ready-done');
  if (!box || !out) return;
  function picked(name) { return Array.prototype.map.call(box.querySelectorAll('[data-pick="' + name + '"] input:checked'), function (i) { return i.value; }); }
  function join(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function write() {
    var what = picked('what'), size = picked('size')[0], often = picked('often')[0], when = picked('when')[0];
    var t = 'Hello, I am looking for ' + (what.length ? join(what) : 'some help with my yard') + (often ? ', ' + often : '') + (when ? ', ' + when : '') + '. ';
    if (size) t += 'The yard is ' + size + '. ';
    out.textContent = t + 'The address is: ________. Could you give me a quote?';
    said.textContent = '';
  }
  box.addEventListener('change', write);
  document.getElementById('ready-copy').addEventListener('click', function () {
    function select() { var r = document.createRange(); r.selectNodeContents(out); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); said.textContent = 'Selected. Copy it with your keyboard or a long press.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.textContent).then(function () { said.textContent = 'Copied.'; }, select); else select();
  });
  write(); box.hidden = false;
})();
