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

  function radio(u) { return Math.min(u * 0.2, 13); }
  function camino(x, y, n, u, h, tipo) {
    var r = radio(u), w = n * u, rc = Math.min(12, u * 0.3), d = '', i, cx;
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

  // ion: { s: 'Fe', sub: '' | '2', q: '3+' } o, para iones de varios átomos,
  // { partes: [['H','2'], ['PO','4']], q: '−', poli: true }
  function pieza(svg, x, y, n, u, h, tipo, ion) {
    var g = el('g', { 'class': 'pieza ' + tipo }, svg);
    var col = tipo === 'cat' ? ['#ff9b54', '#4a1d00'] : ['#58b9ff', '#06284d'];
    var w = n * u, partes = ion.partes || [[ion.s, ion.sub || '']];
    el('path', { d: camino(x, y + 3, n, u, h, tipo), fill: '#0d0f2e' }, g);
    el('path', { d: camino(x, y, n, u, h, tipo), fill: col[0], stroke: '#0d0f2e', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
    // Ancho aproximado del texto en «letras» para que quepa en la pieza
    var letras = 0, poli = ion.poli && w > 40;
    partes.forEach(function (p) { letras += p[0].length * 0.62 + p[1].length * 0.4; });
    letras += ion.q.length * 0.36 + 0.1;
    var arriba = tipo === 'ani' ? y + radio(u) * 0.5 : y + 2, abajo = y + h - 3;
    var fs = Math.min(32, poli ? (abajo - arriba - 6) / 1.6 : h * 0.48, (w - (poli ? 20 : 14)) / Math.max(letras, 1));
    var yt = (arriba + abajo) / 2 + fs * 0.33;
    if (poli) {
      // grupo de varios átomos que viaja junto: borde interior discontinuo alrededor del texto
      el('rect', { x: x + 6, y: yt - fs * 1.14, width: w - 12, height: fs * 1.6, rx: Math.min(9, fs * 0.4), fill: 'rgba(255,255,255,.2)', stroke: col[1], 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, g);
    } else {
      el('path', { d: 'M' + (x + 10) + ',' + (y + 7) + ' H' + (x + w - 10), stroke: 'rgba(255,255,255,.45)', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    }
    var t = el('text', { x: x + w / 2, y: yt, 'text-anchor': 'middle', 'font-family': 'Fredoka, system-ui, sans-serif', 'font-size': fs, 'font-weight': 600, fill: col[1] }, g);
    var bajado = false;
    partes.forEach(function (p, i) {
      var a = el('tspan', bajado ? { dy: -fs * 0.22 } : {}, t); a.textContent = p[0];
      bajado = false;
      if (p[1]) { var b = el('tspan', { 'font-size': fs * 0.62, dy: fs * 0.22 }, t); b.textContent = p[1]; bajado = true; }
    });
    var s = el('tspan', { 'font-size': fs * 0.58, dy: -fs * 0.42 - (bajado ? fs * 0.22 : 0) }, t); s.textContent = ion.q;
    return g;
  }

  function libre(svg, cx, y, u) {
    var r = radio(u);
    el('circle', { 'class': 'aro-libre', cx: cx, cy: y, r: r + 6, fill: 'rgba(255,107,107,.18)', stroke: '#ff6b6b', 'stroke-width': 2.5, 'stroke-dasharray': '5 4' }, svg);
  }

  // cfg: { W, H, uMax, hMax, cat: {ion, n, k}, an: {ion, n, k}, par, aria }
  // par: los aniones repetidos van entre paréntesis amarillos con su número fuera.
  function montaje(cfg) {
    var totC = cfg.cat.n * cfg.cat.k, totA = cfg.an.n * cfg.an.k, max = Math.max(totC, totA);
    var margen = cfg.par ? 72 : 16;
    var u = Math.min(cfg.uMax || 64, (cfg.W - margen) / max);
    var h = Math.min(cfg.hMax || 64, Math.max(40, u * 1.2));
    var H = 2 * h + 34;
    var svg = el('svg', { viewBox: '0 0 ' + cfg.W + ' ' + H, width: cfg.W, height: H, role: 'img', 'aria-label': cfg.aria, 'class': 'montaje-svg' });
    var x0 = (cfg.W - max * u) / 2, yJ = 10 + h;
    var i;
    for (i = 0; i < cfg.cat.k; i++) pieza(svg, x0 + i * cfg.cat.n * u, yJ - h, cfg.cat.n, u, h, 'cat', cfg.cat.ion);
    for (i = 0; i < cfg.an.k; i++) pieza(svg, x0 + i * cfg.an.n * u, yJ + 4, cfg.an.n, u, h, 'ani', cfg.an.ion);
    for (i = totC; i < totA; i++) libre(svg, x0 + (i + 0.5) * u, yJ + 4, u);
    for (i = totA; i < totC; i++) libre(svg, x0 + (i + 0.5) * u, yJ, u);
    if (cfg.par && cfg.an.k > 1) {
      var ya = yJ + 4, yb = yJ + 4 + h, xl = x0 - 8, xr = x0 + totA * u + 8, ym = (ya + yb) / 2;
      var trazo = { fill: 'none', stroke: '#ffd84a', 'stroke-width': 4, 'stroke-linecap': 'round' };
      el('path', Object.assign({ d: 'M' + xl + ',' + (ya - 2) + ' Q' + (xl - 16) + ',' + ym + ' ' + xl + ',' + (yb + 2) }, trazo), svg);
      el('path', Object.assign({ d: 'M' + xr + ',' + (ya - 2) + ' Q' + (xr + 16) + ',' + ym + ' ' + xr + ',' + (yb + 2) }, trazo), svg);
      var tn = el('text', { x: xr + 11, y: yb + 9, 'font-family': 'Fredoka, system-ui, sans-serif', 'font-size': 24, 'font-weight': 600, fill: '#ffd84a' }, svg);
      tn.textContent = cfg.an.k;
    }
    return svg;
  }

  G.PIEZAS = { montaje: montaje };
})(window);
