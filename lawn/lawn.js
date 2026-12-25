// Your lawn this month: a general calendar for cool-season lawns in south-central Pennsylvania.
// Vanilla JS, no network, no storage. The month picked lives only in the address (#month=apr), so a link carries it.
// The words are general on purpose: no products, no promises. Each point ends with the number of the public page it was
// read on (24 December 2026); those pages are listed at the foot of lawn/index.html. Edit them here; the page needs no build.
(function () {
  'use strict';

  var MONTHS = [
    { k: 'jan', name: 'January', when: 'Deep winter',
      grass: [['The lawn is resting. Keep off it when there is frost: the blades are brittle, and footprints can turn brown.', 8],
        ['Do not feed it. Fertilizer does not belong on frozen ground.', 4],
        ['Pile cleared snow in different places through the winter, not always on the same patch of grass.', 8]],
      yard: [['A good month to have the mower blade sharpened and the deck scraped clean.', 8],
        ['Store firewood off the ground, with only the top covered.', 9]],
      chips: ['Snow removal', 'Firewood'],
      look: { sky: '#dbe4ee', sun: .45, hill: '#a3ab93', crowns: 0, g1: '#a8a77e', g2: '#b8b68f', shrubs: '#5b6b3a', flowers: 0, leaves: 0, wood: 1, snow: 1, clouds: .95 } },
    { k: 'feb', name: 'February', when: 'Late winter',
      grass: [['Still resting. The same rule about frost holds.', 8],
        ['Late winter is a good time to spread lime, if a soil test asks for it.', 1],
        ['Thin patches can be overseeded from late winter on, as long as the seed touches soil.', 1]],
      yard: [['Sweep up spare salt along the drive and use it again.', 7]],
      chips: ['Snow removal', 'Firewood'],
      look: { sky: '#dde6ef', sun: .55, hill: '#a3ab93', crowns: 0, g1: '#a2a678', g2: '#b4b78b', shrubs: '#5b6b3a', flowers: 0, leaves: 0, wood: 1, snow: .85, clouds: .9 } },
    { k: 'mar', name: 'March', when: 'Early spring',
      grass: [['If you use a crabgrass preventer, Penn State’s dates are March 15 to April 15 in the southeast of the state, and April 1 to May 1 in most other parts. York County sits near the line between them.', 1],
        ['Core aeration can start in early spring, while it is cool. It may bring weed seeds up.', 1]],
      yard: [['Many gardeners mulch in spring. Rake out the old first if the layer is already deep.', 6]],
      chips: ['Mulch beds', 'Landscaping'],
      look: { sky: '#d3ebf6', sun: .8, hill: '#8fae6c', crowns: .45, crownFill: '#9ac25e', g1: '#86a856', g2: '#9cbc68', shrubs: '#4d6b22', flowers: 0, leaves: 0, wood: 0, snow: 0, clouds: .9 } },
    { k: 'apr', name: 'April', when: 'Spring',
      grass: [['Mowing starts when the grass grows. Never take off more than a third of the plant at once.', 2],
        ['Leave the clippings on the lawn. They feed it.', 2],
        ['If you feed in spring, mid to late spring is the time.', 1]],
      yard: [['Keep mulch to three or four inches in beds. Round a tree, two to four inches, and three or four inches clear of the trunk.', 6]],
      chips: ['Mowing', 'Mulch beds', 'Landscaping'],
      look: { sky: '#cdeefb', sun: 1, hill: '#7fac4f', crowns: 1, crownFill: '#6fa83a', g1: '#5f9e2d', g2: '#79b843', shrubs: '#3f6212', flowers: 1, leaves: 0, wood: 0, snow: 0, clouds: .9 } },
    { k: 'may', name: 'May', when: 'Late spring',
      grass: [['The fastest growth of the year. You may need to mow more than once a week.', 1],
        ['Keep the blade sharp. A dull one damages the grass.', 2]],
      yard: [['Planting a tree or a shrub? Ask 811 to mark buried lines at least three business days before you dig.', 10]],
      chips: ['Mowing', 'Mulch beds', 'Landscaping'],
      look: { sky: '#c4ecfb', sun: 1, hill: '#6fa045', crowns: 1, crownFill: '#4d7c0f', g1: '#4d8f1f', g2: '#68a92f', shrubs: '#3f6212', flowers: 1, leaves: 0, wood: 0, snow: 0, clouds: .8 } },
    { k: 'jun', name: 'June', when: 'Early summer',
      grass: [['As summer begins, raise the mower to three inches or more. Taller grass holds up better in heat and leaves less room for weeds.', 2],
        ['Let the clippings lie.', 2]],
      yard: [['Look at the mulch round the trees. A pile against the trunk is a threat to the tree.', 6]],
      chips: ['Mowing', 'Landscaping'],
      look: { sky: '#bfe6fb', sun: 1, hill: '#669a3e', crowns: 1, crownFill: '#3f6212', g1: '#3f7f17', g2: '#58992a', shrubs: '#365314', flowers: .7, leaves: 0, wood: 0, snow: 0, clouds: .6 } },
    { k: 'jul', name: 'July', when: 'High summer',
      grass: [['In a long hot, dry spell bluegrass and fine fescue go half asleep. They usually recover when it is cooler and wetter.', 3],
        ['In a drought, let the mower rest until the grass grows again after rain.', 1],
        ['Do not feed a lawn that has gone dormant.', 4]],
      yard: [['Wood for this winter should be split and drying by now: it needs at least six months.', 9]],
      chips: ['Mowing'],
      look: { sky: '#c9e4f2', sun: 1, hill: '#83954a', crowns: 1, crownFill: '#3f6212', g1: '#6f8f2e', g2: '#88a443', shrubs: '#365314', flowers: .4, leaves: 0, wood: 0, snow: 0, clouds: .35 } },
    { k: 'aug', name: 'August', when: 'Late summer',
      grass: [['Late summer to early fall is usually the best time to start a lawn from seed.', 1],
        ['It is also a time to feed and to aerate, once the heat breaks.', 1]],
      yard: [['A soil test now tells you whether fall lime is needed.', 1]],
      chips: ['Mowing', 'Landscaping'],
      look: { sky: '#c8e3f3', sun: 1, hill: '#869a4c', crowns: 1, crownFill: '#3f6212', g1: '#7a9235', g2: '#91a84a', shrubs: '#365314', flowers: .3, leaves: 0, wood: 0, snow: 0, clouds: .45 } },
    { k: 'sep', name: 'September', when: 'The lawn’s best month',
      grass: [['The lawn’s second spring. Seed, overseed and aerate while the soil is warm and the nights are cool.', 1],
        ['Keep mowing for as long as the grass grows.', 1]],
      yard: [['Fall is the preferred time to spread lime, if a soil test asks for it.', 1]],
      chips: ['Mowing', 'Landscaping'],
      look: { sky: '#c9e9f7', sun: .95, hill: '#71a046', crowns: 1, crownFill: '#4d7c0f', g1: '#4f8a22', g2: '#67a334', shrubs: '#3f6212', flowers: .5, leaves: 0, wood: 0, snow: 0, clouds: .7 } },
    { k: 'oct', name: 'October', when: 'Fall',
      grass: [['Do not seed much later than the middle of the month in most of Pennsylvania.', 1],
        ['Mow over fallen leaves while they are dry and thin on the ground. Shredded leaves up to half an inch deep do the lawn good.', 5]],
      yard: [['Spare shredded leaves make a mulch for beds, two to four inches deep.', 5],
        ['Wood burns best when it is under 20 percent moisture.', 9]],
      chips: ['Mowing', 'Firewood'],
      look: { sky: '#d8e9f1', sun: .85, hill: '#8f9c55', crowns: 1, crownFill: '#d97706', g1: '#5a8a2a', g2: '#72a03b', shrubs: '#4d5f1f', flowers: 0, leaves: 1, wood: 1, snow: 0, clouds: .8 } },
    { k: 'nov', name: 'November', when: 'Late fall',
      grass: [['A last feeding, if you give one, goes down around the time of the last mow.', 4],
        ['Clear off leaves that are too thick to shred before winter. They invite snow mold.', 8]],
      yard: [['Drain or treat old fuel and clean the mower before it is put away.', 8],
        ['Store firewood off the ground, with only the top covered.', 9]],
      chips: ['Firewood'],
      look: { sky: '#dfe6ea', sun: .6, hill: '#97a173', crowns: .55, crownFill: '#9a3412', g1: '#6f8a3c', g2: '#839c4c', shrubs: '#4d5f1f', flowers: 0, leaves: .8, wood: 1, snow: 0, clouds: .95 } },
    { k: 'dec', name: 'December', when: 'Winter',
      grass: [['Resting again. Keep off it when there is frost.', 8],
        ['Shovel before you salt, and use about a handful to a square yard.', 7]],
      yard: [['Keep rock salt 5 to 10 feet from plants that are sensitive to it.', 7],
        ['Snow on the way? <a href="/snow/">Ready for snow</a> has the rest.', 0]],
      chips: ['Snow removal', 'Firewood'],
      look: { sky: '#e2e8f0', sun: .45, hill: '#a3ab93', crowns: 0, g1: '#a8a77e', g2: '#b8b68f', shrubs: '#5b6b3a', flowers: 0, leaves: 0, wood: 1, snow: 1, clouds: .95 } }
  ];

  // The same twelve cards in Spanish, in the same order: [name, when, [grass], [yard]]. Translated by an AI helper from the
  // cards above and not yet reviewed by a person. Change an English line and change its twin here.
  var ES = [
    ['Enero', 'Pleno invierno', ['El césped descansa. No lo pise cuando haya escarcha: las hojas están quebradizas, y las huellas pueden ponerse marrones.', 'No lo alimente. El fertilizante no va sobre suelo congelado.', 'Amontone la nieve en lugares distintos durante el invierno, no siempre sobre el mismo pedazo de pasto.'], ['Buen mes para mandar a afilar la cuchilla de la podadora y raspar la plataforma hasta dejarla limpia.', 'Guarde la leña separada del suelo, con solo la parte de arriba cubierta.']],
    ['Febrero', 'Fines de invierno', ['Sigue descansando. Vale la misma regla sobre la escarcha.', 'El final del invierno es buen momento para poner cal, si un análisis de suelo la pide.', 'Las partes ralas se pueden resembrar desde el final del invierno, siempre que la semilla toque la tierra.'], ['Barra la sal que sobró en la entrada y vuelva a usarla.']],
    ['Marzo', 'Principios de primavera', ['Si usa un preventivo contra la hierba cangrejo (crabgrass), las fechas de Penn State son del 15 de marzo al 15 de abril en el sureste del estado, y del 1 de abril al 1 de mayo en casi todo lo demás. El condado de York queda cerca de la línea entre las dos.', 'La aireación puede empezar a principios de primavera, mientras hace fresco. Puede sacar semillas de maleza a la superficie.'], ['Muchos jardineros ponen mulch en primavera. Si la capa ya es gruesa, retire primero la vieja con el rastrillo.']],
    ['Abril', 'Primavera', ['El corte empieza cuando el pasto crece. Nunca corte más de un tercio de la planta de una vez.', 'Deje los recortes sobre el césped. Lo alimentan.', 'Si alimenta en primavera, el momento es de mediados a fines de la estación.'], ['Mantenga el mulch a tres o cuatro pulgadas en las camas. Alrededor de un árbol, de dos a cuatro pulgadas, y a tres o cuatro pulgadas del tronco.']],
    ['Mayo', 'Fines de primavera', ['El crecimiento más rápido del año. Tal vez tenga que cortar más de una vez por semana.', 'Mantenga la cuchilla afilada. Una sin filo daña el pasto.'], ['¿Va a plantar un árbol o un arbusto? Pida al 811 que marque las líneas enterradas al menos tres días hábiles antes de excavar.']],
    ['Junio', 'Principios de verano', ['Al empezar el verano, suba la podadora a tres pulgadas o más. El pasto más alto aguanta mejor el calor y deja menos lugar a la maleza.', 'Deje los recortes donde caen.'], ['Revise el mulch alrededor de los árboles. Un montón contra el tronco es una amenaza para el árbol.']],
    ['Julio', 'Pleno verano', ['En una racha larga de calor y sequía, el bluegrass y la festuca fina se duermen a medias. Suelen recuperarse cuando refresca y llueve más.', 'En una sequía, deje descansar la podadora hasta que el pasto crezca de nuevo tras la lluvia.', 'No alimente un césped que se ha dormido.'], ['La leña para este invierno ya debería estar partida y secándose: necesita al menos seis meses.']],
    ['Agosto', 'Fines de verano', ['De fines de verano a principios de otoño suele ser el mejor momento para empezar un césped de semilla.', 'También es momento de alimentar y airear, cuando baje el calor.'], ['Un análisis de suelo ahora le dice si hará falta cal en otoño.']],
    ['Septiembre', 'El mejor mes del césped', ['La segunda primavera del césped. Siembre, resiembre y airee mientras el suelo está tibio y las noches son frescas.', 'Siga cortando mientras el pasto crezca.'], ['El otoño es el momento preferido para poner cal, si un análisis de suelo la pide.']],
    ['Octubre', 'Otoño', ['En casi toda Pensilvania, no siembre mucho después de mediados de mes.', 'Pase la podadora sobre las hojas caídas cuando estén secas y sean pocas. Hasta media pulgada de hojas trituradas le hace bien al césped.'], ['Las hojas trituradas que sobren sirven de mulch para las camas, de dos a cuatro pulgadas.', 'La leña arde mejor con menos de 20 por ciento de humedad.']],
    ['Noviembre', 'Fines de otoño', ['La última alimentación, si la da, va más o menos con el último corte.', 'Quite, antes del invierno, las hojas que estén demasiado gruesas para triturar. Atraen el moho de nieve.'], ['Vacíe o trate la gasolina vieja y limpie la podadora antes de guardarla.', 'Guarde la leña separada del suelo, con solo la parte de arriba cubierta.']],
    ['Diciembre', 'Invierno', ['Otra vez descansa. No lo pise cuando haya escarcha.', 'Palee antes de poner sal, y use más o menos un puñado por yarda cuadrada.'], ['Mantenga la sal de roca a entre 5 y 10 pies de las plantas sensibles a ella.', '¿Viene nieve? <a href="/es/snow/">Listos para la nieve</a> tiene el resto.']]
  ];
  var CHIP = { 'Mowing': 'Corte de césped', 'Mulch beds': 'Camas de mulch', 'Landscaping': 'Jardinería', 'Firewood': 'Leña', 'Snow removal': 'Remoción de nieve' };
  var es = (document.documentElement.lang || 'en').slice(0, 2) === 'es', T = es ? { now: ' · este mes', nowLabel: ', este mes', source: 'Fuente ' } : { now: ' · this month', nowLabel: ', this month', source: 'Source ' };
  if (es) MONTHS.forEach(function (m, i) { var e = ES[i]; m.name = e[0]; m.when = e[1]; m.grass = m.grass.map(function (g, j) { return [e[2][j], g[1]]; }); m.yard = m.yard.map(function (g, j) { return [e[3][j], g[1]]; }); });

  var $ = function (id) { return document.getElementById(id); };
  var bar = $('months');
  if (!bar) return;
  var icons = {};
  var tpl = $('chip-icons');
  if (tpl && tpl.content) {
    Array.prototype.forEach.call(tpl.content.querySelectorAll('[data-s]'), function (n) { icons[n.getAttribute('data-s')] = n.innerHTML; });
  }
  var now = new Date().getMonth();

  function fill(id, attr, value) { var n = $(id); if (n) n.setAttribute(attr, value); }
  function list(id, items) {
    var ul = $(id);
    ul.textContent = '';
    items.forEach(function (t) { // [the words, the number of its source at the foot of the page, or 0]
      var li = document.createElement('li');
      li.innerHTML = t[0] + (t[1] ? ' <a class="src" href="#s' + t[1] + '" aria-label="' + T.source + t[1] + '">' + t[1] + '</a>' : '');
      ul.appendChild(li);
    });
  }

  function show(i, writeAddress) {
    var m = MONTHS[i], L = m.look;
    $('m-name').textContent = m.name;
    $('m-when').textContent = m.when + (i === now ? T.now : '');
    list('m-grass', m.grass);
    list('m-yard', m.yard);
    var chips = $('m-chips');
    chips.textContent = '';
    m.chips.forEach(function (c) {
      var li = document.createElement('li');
      li.innerHTML = icons[c] || '';
      li.appendChild(document.createTextNode(es ? CHIP[c] : c));
      chips.appendChild(li);
    });
    fill('sc-sky', 'fill', L.sky);
    fill('sc-sun', 'opacity', L.sun);
    fill('sc-hill', 'fill', L.hill);
    fill('sc-crowns', 'opacity', L.crowns);
    if (L.crownFill) fill('sc-crowns', 'fill', L.crownFill);
    fill('sc-g1', 'fill', L.g1);
    fill('sc-g2', 'fill', L.g2);
    fill('sc-shrubs', 'fill', L.shrubs);
    fill('sc-flowers', 'opacity', L.flowers);
    fill('sc-leaves', 'opacity', L.leaves);
    fill('sc-wood', 'opacity', L.wood);
    fill('sc-snow', 'opacity', L.snow);
    fill('sc-clouds', 'opacity', L.clouds);
    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    if (writeAddress && window.history && history.replaceState) {
      try { history.replaceState(null, '', '#month=' + m.k); } catch (e) { /* a sandboxed preview: the card still changes */ }
    }
  }

  MONTHS.forEach(function (m, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = m.name.slice(0, 3);
    b.setAttribute('aria-label', m.name + (i === now ? T.nowLabel : ''));
    if (i === now) b.className = 'now';
    b.addEventListener('click', function () { show(i, true); });
    bar.appendChild(b);
  });

  function fromAddress() {
    var h = /month=([a-z]{3})/.exec(location.hash);
    if (h) for (var i = 0; i < MONTHS.length; i++) if (MONTHS[i].k === h[1]) return i;
    return now;
  }
  bar.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var bs = bar.querySelectorAll('button'), at = Array.prototype.indexOf.call(bs, document.activeElement);
    if (at < 0) return;
    var to = (at + (e.key === 'ArrowRight' ? 1 : 11)) % 12;
    bs[to].focus();
    show(to, true);
    e.preventDefault();
  });
  show(fromAddress(), false);
  window.addEventListener('hashchange', function () { if (/month=/.test(location.hash)) show(fromAddress(), false); });
})();
