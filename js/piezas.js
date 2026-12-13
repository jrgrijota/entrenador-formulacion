// Piezas de carga: cada carga es una muesca. El catión lleva salientes abajo y el anión,
// huecos arriba. Encajan cuando hay tantos salientes como huecos: carga cero.
// Es un modelo para contar cargas, no un dibujo de enlaces.
(function (G) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, at, padre) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    if (padre) padre.appendChild(e);
    return e;
  }

  function camino(x, y, n, u, h, tipo) {
    var r = u * 0.2, w = n * u, rc = Math.min(12, u * 0.3), d = '', i, cx;
    if (tipo === 'cat') {
      d += 'M' + (x + rc) + ',' + y + ' H' + (x + w - rc) + ' Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + rc) + ' V' + (y + h);
      for (i = n - 1; i >= 0; i--) { cx = x + (i + 0.5) * u; d += ' H' + (cx + r) + ' A' + r + ',' + r + ' 0 0 1 ' + (cx - r) + ',' + (y + h); }
      d += ' H' + x + ' V' + (y + rc) + ' Q' + x + ',' + y + ' ' + (x + rc) + ',' + y + ' Z';
    } else {
      d += 'M' + x + ',' + y;
      for (i = 0; i < n; i++) { cx = x + (i + 0.5) * u; d += ' H' + (cx - r) + ' A' + r + ',' + r + ' 0 0 0 ' + (cx + r) + ',' + y; }
      d += ' H' + (x + w) + ' V' + (y + h - rc) + ' Q' + (x + w) + ',' + (y + h) + ' ' + (x + w - rc) + ',' + (y + h) + ' H' + (x + rc) + ' Q' + x + ',' + (y + h) + ' ' + x + ',' + (y + h - rc) + ' Z';
    }
    return d;
  }

  // ion: { s: 'Fe', sub: '' | '2', q: '3+' }
  function pieza(svg, x, y, n, u, h, tipo, ion) {
    var g = el('g', { 'class': 'pieza ' + tipo }, svg);
    var col = tipo === 'cat' ? ['#ff9b54', '#4a1d00'] : ['#58b9ff', '#06284d'];
    el('path', { d: camino(x, y + 3, n, u, h, tipo), fill: '#0d0f2e' }, g);
    el('path', { d: camino(x, y, n, u, h, tipo), fill: col[0], stroke: '#0d0f2e', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
    el('path', { d: 'M' + (x + 10) + ',' + (y + 7) + ' H' + (x + n * u - 10), stroke: 'rgba(255,255,255,.45)', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    var fs = Math.min(32, h * 0.48, n * u * 0.36 + 6);
    var t = el('text', { x: x + n * u / 2, y: y + h / 2 + fs * 0.36, 'text-anchor': 'middle', 'font-family': 'Fredoka, system-ui, sans-serif', 'font-size': fs, 'font-weight': 600, fill: col[1] }, g);
    t.appendChild(document.createTextNode(ion.s));
    var subir = -fs * 0.42;
    if (ion.sub) {
      var b = el('tspan', { 'font-size': fs * 0.6, dy: fs * 0.22 }, t); b.textContent = ion.sub;
      subir -= fs * 0.22;
    }
    var s = el('tspan', { 'font-size': fs * 0.58, dy: subir }, t); s.textContent = ion.q;
    return g;
  }

  function libre(svg, cx, y, u, arriba) {
    var r = u * 0.2;
    el('circle', { 'class': 'aro-libre', cx: cx, cy: y + (arriba ? 0 : 0), r: r + 6, fill: 'rgba(255,107,107,.18)', stroke: '#ff6b6b', 'stroke-width': 2.5, 'stroke-dasharray': '5 4' }, svg);
  }

  // cfg: { W, H, uMax, hMax, cat: {ion, n, k}, an: {ion, n, k}, aria }
  function montaje(cfg) {
    var totC = cfg.cat.n * cfg.cat.k, totA = cfg.an.n * cfg.an.k, max = Math.max(totC, totA);
    var u = Math.min(cfg.uMax || 64, (cfg.W - 16) / max);
    var h = Math.min(cfg.hMax || 64, Math.max(40, u * 1.2));
    var H = 2 * h + 34;
    var svg = el('svg', { viewBox: '0 0 ' + cfg.W + ' ' + H, width: cfg.W, height: H, role: 'img', 'aria-label': cfg.aria, 'class': 'montaje-svg' });
    var x0 = (cfg.W - max * u) / 2, yJ = 10 + h;
    var i;
    for (i = 0; i < cfg.cat.k; i++) pieza(svg, x0 + i * cfg.cat.n * u, yJ - h, cfg.cat.n, u, h, 'cat', cfg.cat.ion);
    for (i = 0; i < cfg.an.k; i++) pieza(svg, x0 + i * cfg.an.n * u, yJ + 4, cfg.an.n, u, h, 'ani', cfg.an.ion);
    for (i = totC; i < totA; i++) libre(svg, x0 + (i + 0.5) * u, yJ + 4, u, true);
    for (i = totA; i < totC; i++) libre(svg, x0 + (i + 0.5) * u, yJ, u, false);
    return svg;
  }

  G.PIEZAS = { montaje: montaje };
})(window);
