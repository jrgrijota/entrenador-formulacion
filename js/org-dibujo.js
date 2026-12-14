// Entrenador de formulación · Orgánica: dibujos.
// Constructor por piezas (desarrollada con H automáticos), estructuras semidesarrollada y esquemática
// con la cadena principal iluminada y numerada, y visor 3D de bolas y varillas (lienzo 2D, sin WebGL).
(function () {
  'use strict';
  var Q = window.QO;
  var COL = { C: ['#6e6a8a', '#2b2940', '#1d1b2c'], O: ['#ff8d74', '#c63a25', '#8f2414'], N: ['#8fb0ff', '#2f55c4', '#1b2f7a'], Cl: ['#8fe0a8', '#2a9a57', '#14612a'],
    Br: ['#e6a896', '#a8482c', '#4a1a0c'], I: ['#cfa8f5', '#7a3fb8', '#3d1a66'], F: ['#a8f0e8', '#1f9d93', '#0c5a55'], H: ['#ffffff', '#e9edf1', '#8f9ba6'] };
  var TINTA = { O: '#e5533d', N: '#3d6fe0', Cl: '#1f8a4d', Br: '#a8482c', I: '#7a3fb8', F: '#168f86' };
  var TINTA_OSC = { O: '#ff8f7a', N: '#9db8ff', Cl: '#7fe3a6', Br: '#f0a58c', I: '#d3b0ff', F: '#7fe8de' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sub(t) { return String(t).replace(/(\d+)/g, '<sub>$1</sub>'); }
  function etq(m, i) {
    var e = m.a[i].e, h = Math.max(0, m.h[i]);
    if (e === 'C') return 'C' + (h ? 'H' + (h > 1 ? h : '') : '');
    if (e === 'O') return h ? 'OH' : 'O';
    if (e === 'N') return 'N' + (h ? 'H' + (h > 1 ? h : '') : '');
    return e;
  }
  var SIMB = { 1: '–', 2: '=', 3: '≡', 1.5: '–' };

  /* ======================= Constructor por piezas ======================= */
  function Constructor(anillo) { this.hist = []; this.vaciar(anillo, true); }
  var CP = Constructor.prototype;
  CP.vaciar = function (anillo, sinHist) {
    if (!sinHist) this.guardar();
    // anillo: true = benceno; un número de 3 a 6 = ciclo saturado de ese tamaño
    this.m = Q.nueva(); this.pos = []; this.dir = []; this.par = []; this.anillo = !!anillo; this.ciclo = typeof anillo === 'number' ? anillo : 0; this.nuevo = [];
    if (anillo) {
      var nA = this.ciclo || 6, RA = 78 / (2 * Math.sin(Math.PI / nA)), a0 = nA === 4 ? -135 : -90;
      for (var k = 0; k < nA; k++) { var a = (a0 + 360 / nA * k) * Math.PI / 180; Q.atomo(this.m, 'C', this.ciclo ? 0 : 1); this.pos.push([RA * Math.cos(a), RA * Math.sin(a)]); this.dir.push([Math.cos(a), Math.sin(a)]); this.par.push(-1); }
      for (k = 0; k < nA; k++) Q.enlace(this.m, k, (k + 1) % nA, this.ciclo ? 1 : 1.5);
    } else { Q.atomo(this.m, 'C'); this.pos.push([0, 0]); this.dir.push([1, 0]); this.par.push(-1); }
    this.sel = 0;
  };
  CP.guardar = function () {
    this.hist.push(JSON.stringify({ a: this.m.a, b: this.m.b, pos: this.pos, dir: this.dir, par: this.par, sel: this.sel, anillo: this.anillo, ciclo: this.ciclo }));
    if (this.hist.length > 60) this.hist.shift();
  };
  CP.deshacer = function () {
    if (!this.hist.length) return false;
    var s = JSON.parse(this.hist.pop());
    this.m = { a: s.a, b: s.b }; this.pos = s.pos; this.dir = s.dir; this.par = s.par; this.sel = s.sel; this.anillo = s.anillo; this.ciclo = s.ciclo || 0; this.nuevo = [];
    return true;
  };
  function paso(d) { return Math.abs(d[0]) > .9 ? 150 : Math.abs(d[1]) > .9 ? 104 : 112; }
  CP.sitios = function (i) {
    var u = this.dir[i];
    if (this.m.a[i].ar) return { cont: u, lista: [u] };
    if (this.ciclo && i < this.ciclo) { // carbono de un ciclo: caben dos cosas, la primera recta y la segunda abierta
      var g = function (gr) { var c = Math.cos(gr * Math.PI / 180), s2 = Math.sin(gr * Math.PI / 180); return [u[0] * c - u[1] * s2, u[0] * s2 + u[1] * c]; };
      return { cont: u, lista: [g(31), g(-31)] };
    }
    var arriba = [u[1], -u[0]], abajo = [-u[1], u[0]];
    if (arriba[1] > .5 || (Math.abs(arriba[1]) < .5 && arriba[0] < 0)) { var t = arriba; arriba = abajo; abajo = t; }
    return { cont: u, arriba: arriba, abajo: abajo, atras: [-u[0], -u[1]] };
  };
  CP.libre = function (i, d, sinChoque) {
    var m = Q.prep(this.m), P = this.pos, p = P[i];
    for (var k = 0; k < m.nb[i].length; k++) {
      var q = P[m.nb[i][k].j], vx = q[0] - p[0], vy = q[1] - p[1], L = Math.hypot(vx, vy);
      if ((vx * d[0] + vy * d[1]) / L > .7) return false;
    }
    if (sinChoque) return true;
    var s = paso(d), x = p[0] + d[0] * s, y = p[1] + d[1] * s;
    for (k = 0; k < P.length; k++) if (Math.hypot(P[k][0] - x, P[k][1] - y) < 62) return false;
    return true;
  };
  // Dónde caería una pieza nueva unida al átomo i
  CP.hueco = function (i, tipo, e, o) {
    var S = this.sitios(i), m = Q.prep(this.m), ord;
    if (S.lista) ord = o === 2 && !m.a[i].ar ? [S.cont] : S.lista; // un =O en un ciclo sale recto: ya no cabe nada más
    else if (tipo === 'cadena') ord = [S.cont, S.atras, S.arriba, S.abajo];
    else if (o === 1 && (e === 'O' || e === 'N') && m.nb[i].some(function (x) { return x.o === 2 && m.a[x.j].e === 'O'; })) ord = [S.cont, S.atras, S.abajo, S.arriba];
    else if (m.nb[i].length <= 1 && !(e === 'O' && o === 2)) ord = [S.cont, S.arriba, S.abajo, S.atras];
    else ord = [S.arriba, S.abajo, S.cont, S.atras];
    for (var k = 0; k < ord.length; k++) if (this.libre(i, ord[k])) return ord[k];
    return null;
  };
  CP.agregar = function (i, e, o, tipo, forzar) {
    var d = forzar || this.hueco(i, tipo, e, o);
    if (!d) return -1;
    var s = this.anillo && i < (this.ciclo || 6) ? 98 : paso(d), j = Q.atomo(this.m, e);
    this.pos.push([this.pos[i][0] + d[0] * s, this.pos[i][1] + d[1] * s]); this.dir.push(d); this.par.push(i);
    Q.enlace(this.m, i, j, o);
    return j;
  };
  CP.masC = function (o) { this.guardar(); var j = this.agregar(this.sel, 'C', o || 1, 'cadena'); if (j < 0) { this.hist.pop(); return false; } this.nuevo = [j]; this.sel = j; return true; };
  CP.rama = function (k) {
    this.guardar(); var p = this.sel, nu = [];
    for (var q = 0; q < k; q++) { var j = this.agregar(p, 'C', 1, q ? 'cadena' : 'grupo'); if (j < 0) { this.deshacer(); return false; } nu.push(j); p = j; }
    this.nuevo = nu; return true;
  };
  // Puente –O– o –NH–: el heteroátomo y el carbono que sigue, de una vez
  CP.puente = function (e) {
    this.guardar(); var j = this.agregar(this.sel, e, 1, 'grupo'); if (j < 0) { this.hist.pop(); return false; }
    var k = this.agregar(j, 'C', 1, 'cadena'); if (k < 0) { this.deshacer(); return false; }
    this.nuevo = [j, k]; this.sel = k; return true;
  };
  CP.grupo = function (e, o) { this.guardar(); var j = this.agregar(this.sel, e, o, 'grupo'); if (j < 0) { this.hist.pop(); return false; } this.nuevo = [j]; return true; };
  CP.ciclar = function (bi) {
    var b = this.m.b[bi]; if (!b || b[2] === 1.5) return false;
    this.guardar();
    var hetero = this.m.a[b[0]].e !== 'C' || this.m.a[b[1]].e !== 'C';
    var max = hetero ? (this.m.a[b[0]].e === 'N' || this.m.a[b[1]].e === 'N' ? 3 : this.m.a[b[0]].e === 'O' || this.m.a[b[1]].e === 'O' ? 2 : 1) : 3;
    b[2] = b[2] >= max ? 1 : b[2] + 1; this.m._p = 0; this.nuevo = [];
    return true;
  };
  CP.quitar = function () {
    var i = this.sel, self = this;
    if (this.par[i] < 0) return false;
    this.guardar();
    var fuera = {}; fuera[i] = 1;
    var cambio = true;
    while (cambio) { cambio = false; this.par.forEach(function (p, k) { if (!fuera[k] && fuera[p]) { fuera[k] = 1; cambio = true; } }); }
    var mapa = [], n = 0; this.m.a.forEach(function (_, k) { mapa[k] = fuera[k] ? -1 : n++; });
    var padre = this.par[i];
    this.m = { a: this.m.a.filter(function (_, k) { return !fuera[k]; }), b: this.m.b.filter(function (b) { return !fuera[b[0]] && !fuera[b[1]]; }).map(function (b) { return [mapa[b[0]], mapa[b[1]], b[2]]; }) };
    this.pos = this.pos.filter(function (_, k) { return !fuera[k]; }); this.dir = this.dir.filter(function (_, k) { return !fuera[k]; });
    this.par = this.par.filter(function (_, k) { return !fuera[k]; }).map(function (p) { return p < 0 ? -1 : mapa[p]; });
    this.sel = mapa[padre]; this.nuevo = []; void self;
    return true;
  };
  // Carga una molécula ya hecha (para «Ver la solución»): la cadena en fila y lo demás colgando
  CP.cargar = function (mol, fila) {
    Q.prep(mol);
    var arom = mol.a.some(function (a) { return a.ar; }), cs = arom ? null : Q.anilloSimple(mol), ring = arom || !!cs;
    if (cs && (!fila || fila.length !== cs.length || fila.some(function (a) { return cs.indexOf(a) < 0; }))) fila = cs;
    this.vaciar(arom ? true : cs ? cs.length : false);
    if (cs) for (var q = 0; q < cs.length; q++) this.m.b[q][2] = Q.orden(mol, fila[q], fila[(q + 1) % cs.length]);
    var mapa = {}, self = this, cola = [];
    if (ring) { fila.forEach(function (a, k) { mapa[a] = k; cola.push(a); }); }
    else {
      mapa[fila[0]] = 0; this.m.a[0].e = mol.a[fila[0]].e; cola.push(fila[0]);
      for (var k = 1; k < fila.length; k++) { mapa[fila[k]] = this.agregar(mapa[fila[k - 1]], mol.a[fila[k]].e, Q.orden(mol, fila[k - 1], fila[k]), 'cadena', [1, 0]); cola.push(fila[k]); }
    }
    while (cola.length) {
      var a = cola.shift();
      mol.nb[a].slice().sort(function (x, y) { return (mol.a[y.j].e === 'O' && y.o === 2) - (mol.a[x.j].e === 'O' && x.o === 2) || (mol.a[x.j].e === 'C') - (mol.a[y.j].e === 'C'); }).forEach(function (x) {
        if (mapa[x.j] != null) return;
        var j = self.agregar(mapa[a], mol.a[x.j].e, x.o, mol.a[a].e === 'C' && fila.indexOf(a) >= 0 ? 'grupo' : 'cadena');
        if (j < 0) j = self.agregar(mapa[a], mol.a[x.j].e, x.o, 'grupo', [0, -1]);
        mapa[x.j] = j; cola.push(x.j);
      });
    }
    this.hist = []; this.sel = -1; this.nuevo = [];
    return mapa;
  };
  CP.fila = function () {
    if (this.anillo) return null;
    var m = Q.prep(this.m), P = this.pos, set = [0], cola = [0];
    while (cola.length) { var a = cola.pop(); m.nb[a].forEach(function (x) { if (set.indexOf(x.j) < 0 && Math.abs(P[x.j][1] - P[0][1]) < 1) { set.push(x.j); cola.push(x.j); } }); }
    return set.sort(function (a, b) { return P[a][0] - P[b][0]; });
  };

  var RAD = { C: 27, O: 23, N: 25, Cl: 23, Br: 24, I: 23, F: 22 };
  CP.svg = function (o) {
    o = o || {};
    var m = Q.prep(this.m), P = this.pos, self = this, lin = '', ato = '', toque = '', hs = '';
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    var caja = function (x, y, r) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    var trazo = function (ax, ay, bx, by, ord, col, w) {
      var dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      var offs = ord === 2 ? [-5.5, 5.5] : ord === 3 ? [-9, 0, 9] : [0];
      return offs.map(function (f) { return '<line x1="' + (ax + nx * f).toFixed(1) + '" y1="' + (ay + ny * f).toFixed(1) + '" x2="' + (bx + nx * f).toFixed(1) + '" y2="' + (by + ny * f).toFixed(1) + '" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }).join('');
    };
    var radio = function (i) { var e = m.a[i].e; return e === 'O' && m.h[i] > 0 ? 25 : e === 'N' && m.h[i] > 0 ? 27 : RAD[e]; };
    m.b.forEach(function (b, bi) {
      var p = P[b[0]], q = P[b[1]], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, ra = radio(b[0]) - 4, rb = radio(b[1]) - 4;
      lin += trazo(p[0] + ux * ra, p[1] + uy * ra, q[0] - ux * rb, q[1] - uy * rb, b[2], '#3b3850', 5);
      if (b[2] !== 1.5 && !o.fijo) toque += '<line class="t-enl" data-b="' + bi + '" x1="' + (p[0] + ux * (ra + 8)) + '" y1="' + (p[1] + uy * (ra + 8)) + '" x2="' + (q[0] - ux * (rb + 8)) + '" y2="' + (q[1] - uy * (rb + 8)) + '" stroke="transparent" stroke-width="26" stroke-linecap="round"><title>Cambiar el enlace: sencillo, doble o triple</title></line>';
    });
    if (this.anillo && !this.ciclo) lin += '<circle cx="0" cy="0" r="44" fill="none" stroke="#3b3850" stroke-width="3.5" stroke-dasharray="1 0"/>';
    var exc = Q.excesos(m);
    // En un anillo el hueco «+C» ocupa el sitio de un H: ese H no se dibuja para que no se monten
    var enAnillo = function (i) { return m.a[i].ar || (self.ciclo && i < self.ciclo); };
    var dHueco = !o.fijo && this.sel >= 0 && this.sel < m.a.length && enAnillo(this.sel) ? this.hueco(this.sel, 'cadena', 'C', 1) : null;
    m.a.forEach(function (a, i) {
      var p = P[i], r = radio(i), e = a.e, c = COL[e];
      caja(p[0], p[1], r + 12);
      // H automáticos de los carbonos
      if (e === 'C' && o.H !== false && m.h[i] > 0) {
        var S = self.sitios(i), ord = S.lista || [S.arriba, S.abajo, S.atras, S.cont], n = m.h[i];
        ord.forEach(function (d) {
          if (n <= 0 || !self.libre(i, d, true)) return;
          if (i === self.sel && dHueco && Math.abs(d[0] - dHueco[0]) + Math.abs(d[1] - dHueco[1]) < .01) { n--; return; }
          var dh = a.ar ? 50 : Math.abs(d[0]) > .9 ? 56 : 52, hx = p[0] + d[0] * dh, hy = p[1] + d[1] * dh;
          for (var k = 0; k < P.length; k++) if (k !== i && Math.hypot(P[k][0] - hx, P[k][1] - hy) < 34) return;
          n--;
          hs += '<line x1="' + (p[0] + d[0] * (r - 2)) + '" y1="' + (p[1] + d[1] * (r - 2)) + '" x2="' + (hx - d[0] * 13) + '" y2="' + (hy - d[1] * 13) + '" stroke="#d9ccb3" stroke-width="3" stroke-linecap="round"/>' +
            '<circle cx="' + hx + '" cy="' + hy + '" r="13.5" fill="#fff" stroke="#d9ccb3" stroke-width="1.8"/><text x="' + hx + '" y="' + (hy + 5) + '" text-anchor="middle" font-size="14" font-weight="600" fill="#b3a993">H</text>';
          caja(hx, hy, 15);
        });
      }
      var mal = exc.indexOf(i) >= 0;
      if (mal) {
        var ne = 0; m.nb[i].forEach(function (x) { ne += x.o; });
        ato += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r + 9) + '" fill="rgba(255,107,107,.2)" stroke="#ff6b6b" stroke-width="4"/>' +
          '<g transform="translate(' + (p[0] + r + 2) + ',' + (p[1] + r + 6) + ')"><rect x="0" y="-14" width="96" height="28" rx="14" fill="#ff6b6b"/><text x="48" y="6" text-anchor="middle" font-size="15" font-weight="600" fill="#fff">' + Math.round(ne) + ' enlaces</text></g>';
        caja(p[0] + r + 50, p[1] + r + 6, 52);
      } else if (i === self.sel && !o.fijo) ato += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r + 8) + '" fill="rgba(255,216,74,.18)" stroke="#ffb800" stroke-width="3.5"/>';
      if (self.nuevo.indexOf(i) >= 0 && !o.fijo) ato += '<circle class="aro-nuevo" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r + (i === self.sel ? 14 : 7)) + '" fill="none" stroke="#ffb800" stroke-width="3" stroke-dasharray="6 5" opacity=".9"/>';
      var g = 'g' + e;
      var t = e === 'C' ? 'C' : etq(m, i), fsz = t.length > 2 ? 15 : t.length > 1 ? 17 : e === 'C' ? 23 : 20;
      ato += '<g class="t-ato" data-a="' + i + '"' + (o.fijo ? '' : ' tabindex="0" role="button" aria-label="' + nombreAtomo(m, i) + (i === self.sel ? ', elegido' : '') + '"') + '><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="url(#' + g + ')" stroke="' + c[2] + '" stroke-width="2.5"/>' +
        '<ellipse cx="' + (p[0] - r * .32) + '" cy="' + (p[1] - r * .42) + '" rx="' + r * .34 + '" ry="' + r * .2 + '" fill="#fff" opacity=".18" transform="rotate(-28 ' + (p[0] - r * .32) + ' ' + (p[1] - r * .42) + ')"/>' +
        '<text x="' + p[0] + '" y="' + (p[1] + fsz * .36) + '" text-anchor="middle" font-size="' + fsz + '" font-weight="600" fill="#fff">' + svgSub(t, fsz) + '</text></g>';
    });
    // Hueco «+C» junto al átomo elegido
    if (!o.fijo && this.sel >= 0 && o.mas !== false) {
      var d = this.hueco(this.sel, 'cadena', 'C', 1);
      if (d && Q.VAL[m.a[this.sel].e] > 1) {
        var s = paso(d) * .64, gx = P[this.sel][0] + d[0] * s, gy = P[this.sel][1] + d[1] * s, libreG = true;
        for (var k = 0; k < P.length; k++) if (Math.hypot(P[k][0] - gx, P[k][1] - gy) < 46) libreG = false;
        if (libreG) { ato += '<g class="t-mas" data-mas="1" tabindex="0" role="button" aria-label="Añadir un carbono"><circle cx="' + gx + '" cy="' + gy + '" r="22" fill="#fffaf0" stroke="#c9bda4" stroke-width="2.5" stroke-dasharray="6 5"/><text x="' + gx + '" y="' + (gy + 7) + '" text-anchor="middle" font-size="18" font-weight="600" fill="#a89c82">+C</text></g>'; caja(gx, gy, 26); }
      }
    }
    var mw = o.minW || 760, mh = o.minH || 200, w = x1 - x0 + 24, h = y1 - y0 + 16, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    var W = Math.max(mw, w), H = Math.max(mh, h);
    var defs = '<defs>' + Object.keys(COL).map(function (e) { return '<radialGradient id="g' + e + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="' + COL[e][0] + '"/><stop offset="1" stop-color="' + COL[e][1] + '"/></radialGradient>'; }).join('') + '</defs>';
    return '<svg class="lienzo" viewBox="' + (cx - W / 2).toFixed(0) + ' ' + (cy - H / 2).toFixed(0) + ' ' + W.toFixed(0) + ' ' + H.toFixed(0) + '" width="' + W.toFixed(0) + '" height="' + H.toFixed(0) + '" role="group" aria-label="' + esc(o.aria || 'Constructor de la molécula') + '">' + defs + lin + hs + toque + ato + '</svg>';
  };
  function svgSub(t, fs) { return String(t).replace(/(\d+)/g, function (d) { return '<tspan font-size="' + Math.round(fs * .68) + '" dy="' + Math.round(fs * .22) + '">' + d + '</tspan><tspan dy="-' + Math.round(fs * .22) + '">​</tspan>'; }); }
  var NOMEL = { C: 'carbono', O: 'oxígeno', N: 'nitrógeno', Cl: 'cloro', Br: 'bromo', I: 'yodo', F: 'flúor' };
  function nombreAtomo(m, i) { var h = Math.max(0, m.h[i]); return NOMEL[m.a[i].e] + (h ? ' con ' + h + ' H' : ''); }

  /* ======================= Semidesarrollada escrita ======================= */
  // Texto HTML de la fórmula semidesarrollada siguiendo la fila dibujada
  function semiHTML(B) {
    var m = Q.prep(B.m);
    function cl(e) { return e === 'O' ? 'o' : e === 'N' ? 'n' : e === 'C' ? '' : 'x'; }
    function sp(e, t) { var c = cl(e); return c ? '<span class="' + c + '">' + t + '</span>' : t; }
    function simple(j, de) { return m.a[j].e !== 'C' && m.nb[j].length === 1 && Q.orden(m, j, de) === 1; }
    function nucleo(i, excl, alReves) {
      var e = m.a[i].e, s = alReves && e !== 'C' && m.h[i] > 0 ? (e === 'O' ? 'HO' : 'H' + (m.h[i] > 1 ? '<sub>' + m.h[i] + '</sub>' : '') + 'N') : sub(etq(m, i));
      s = sp(e, s);
      var acilo = false, simples = {}, orden = [];
      m.nb[i].forEach(function (x) { if (excl.indexOf(x.j) >= 0) return; var ej = m.a[x.j].e; if (ej === 'O' && x.o === 2) { s += sp('O', 'O'); acilo = true; } else if (ej === 'N' && x.o === 3 && m.nb[x.j].length === 1) s += sp('N', '≡N'); });
      m.nb[i].forEach(function (x) {
        if (excl.indexOf(x.j) >= 0 || !simple(x.j, i)) return;
        var t = etq(m, x.j); if (!simples[t]) { simples[t] = { n: 0, e: m.a[x.j].e }; orden.push(t); } simples[t].n++;
      });
      orden.forEach(function (t) {
        var q = simples[t], en = acilo || q.e !== 'O' && q.e !== 'N' ? sp(q.e, sub(t)) : sp(q.e, '(' + sub(t) + ')');
        s += en + (q.n > 1 ? '<sub>' + q.n + '</sub>' : '');
      });
      return { s: s, acilo: acilo };
    }
    function resto(i, excl) { return m.nb[i].filter(function (x) { return excl.indexOf(x.j) < 0 && !simple(x.j, i) && !(m.a[x.j].e === 'O' && x.o === 2) && !(m.a[x.j].e === 'N' && x.o === 3 && m.nb[x.j].length === 1); }); }
    function cadena(i, de, visto) {
      visto = visto || {}; if (visto[i]) return '…'; visto[i] = 1;
      var nu = nucleo(i, [de]), r = resto(i, [de]);
      if (!r.length) return nu.s;
      var ult = r[r.length - 1], s = nu.s;
      r.slice(0, -1).forEach(function (x) { s += '(' + (x.o > 1 ? SIMB[x.o] : '') + cadena(x.j, i, visto) + ')'; });
      return s + (nu.acilo && m.a[ult.j].e !== 'C' ? '' : SIMB[ult.o]) + cadena(ult.j, i, visto);
    }
    if (B.anillo) {
      var nh = 0, subs = [];
      var nR = B.ciclo || 6;
      m.a.forEach(function (a, i) { if (i >= nR) return; nh += Math.max(0, m.h[i]); m.nb[i].forEach(function (x) { if (x.j >= nR) subs.push((x.o === 2 ? '=' : '') + cadena(x.j, i)); }); });
      var cuenta = {}, ord = []; subs.forEach(function (t) { if (!cuenta[t]) { cuenta[t] = 0; ord.push(t); } cuenta[t]++; });
      return 'C<sub>' + nR + '</sub>H' + (nh > 1 ? '<sub>' + nh + '</sub>' : '') + ord.map(function (t) { var simple1 = !/[–=≡(]/.test(t.replace(/<[^>]+>/g, '')); return (ord.length === 1 && cuenta[t] === 1 && t.charAt(0) !== '=' ? '–' + t : (simple1 && cuenta[t] === 1 ? t : '(' + t + ')')) + (cuenta[t] > 1 ? '<sub>' + cuenta[t] + '</sub>' : ''); }).join('');
    }
    var F = B.fila(), out = '';
    // Un halógeno suelto al final de la fila se escribe pegado a su carbono: CH3–CHCl2
    while (F.length > 2 && /^(F|Cl|Br|I)$/.test(m.a[F[F.length - 1]].e) && m.nb[F[F.length - 1]].length === 1) F = F.slice(0, -1);
    F.forEach(function (i, k) {
      var excl = [F[k - 1], F[k + 1]].filter(function (x) { return x != null; });
      var nu = nucleo(i, excl, k === 0 && F.length > 1), s = nu.s;
      var grupos = {}, ord = [];
      resto(i, excl).forEach(function (x) {
        var t = (x.o > 1 ? SIMB[x.o] : '') + cadena(x.j, i);
        if (nu.acilo && m.a[x.j].e !== 'C') { s += t; return; }
        var claseR = m.a[x.j].e === 'C' ? 'r' : cl(m.a[x.j].e);
        var c = '<span class="' + claseR + '">(' + t + ')</span>';
        if (!grupos[c]) { grupos[c] = 0; ord.push(c); } grupos[c]++;
      });
      ord.forEach(function (c) { s += c + (grupos[c] > 1 ? '<sub>' + grupos[c] + '</sub>' : ''); });
      // –COOH, –COO– y –CONH2 se escriben seguidos aunque el O o el N estén en la fila; el metanoato empieza por HCOO
      var sigHet = k < F.length - 1 && nu.acilo && m.a[i].e === 'C' && /^(O|N)$/.test(m.a[F[k + 1]].e);
      if (sigHet && k === 0 && m.h[i] === 1) s = s.replace(/^CH/, 'HC');
      out += s + (k < F.length - 1 ? (sigHet ? '' : SIMB[Q.orden(m, i, F[k + 1])]) : '');
    });
    return out;
  }
  // ¿Qué grupo funcional se reconoce en lo construido?
  function reconoce(mol) {
    var g = Q.grupos(mol); if (g.fuera) return '';
    var T = {
      acido: '<b>=O</b> y <b>–OH</b> en el mismo C del extremo: grupo <b>–COOH</b>, ácido',
      ester: '<b>=O</b> y <b>–O–C</b> en el mismo C: grupo <b>–COO–</b>, éster',
      amida: '<b>=O</b> y <b>–N</b> en el mismo C: grupo <b>–CO–N</b>, amida',
      nitrilo: '<b>C≡N</b> en el extremo: nitrilo',
      aldehido: '<b>=O</b> en un C del extremo: grupo <b>–CHO</b>, aldehído',
      cetona: '<b>=O</b> en un C entre otros dos C: cetona',
      alcohol: '<b>–OH</b> unido a un C: alcohol',
      amina: '<b>N</b> unido a un C: amina',
      eter: '<b>O</b> entre dos C: éter'
    };
    for (var k in T) if (g.G.some(function (x) { return x.t === k; })) return T[k];
    return '';
  }

  /* ======================= Estructuras (semidesarrollada y esquemática) ======================= */
  function ancho(t, fs) {
    var w = 0; String(t).split('').forEach(function (c) { w += /\d/.test(c) ? .4 : /[A-Z]/.test(c) ? .68 : /[–=≡]/.test(c) ? .62 : .5; });
    return w * fs;
  }
  // Fila con la que se dibuja la molécula. Con «trampa», una que esconde la cadena principal en una rama.
  function filaDe(mol, nm, trampa) {
    Q.prep(mol);
    if (nm && nm.anillo) return null;
    var g = Q.grupos(mol), dec = {};
    if (!g.fuera) g.G.forEach(function (x) {
      if (x.t === 'acido' || x.t === 'aldehido' || x.t === 'cetona' || x.t === 'nitrilo') x.at.forEach(function (a) { dec[a] = 1; });
      if (x.t === 'ester') dec[x.at[0]] = 1;
      if (x.t === 'amida') { dec[x.at[0]] = 1; if (mol.nb[x.n].length === 1) dec[x.n] = 1; }
    });
    var n = mol.a.length, hojas = [], caminos = [];
    var grado = function (i) { return mol.nb[i].filter(function (x) { return !dec[x.j]; }).length; };
    for (var i = 0; i < n; i++) if (!dec[i] && grado(i) <= 1) hojas.push(i);
    hojas.forEach(function (h) {
      (function dfs(p) {
        var u = p[p.length - 1], sig = mol.nb[u].filter(function (x) { return !dec[x.j] && p.indexOf(x.j) < 0; });
        if (!sig.length) { if (p[0] <= u) caminos.push(p.slice()); return; }
        sig.forEach(function (x) { p.push(x.j); dfs(p); p.pop(); });
      })([h]);
    });
    if (!caminos.length) return [0];
    var cad = nm && nm.cadena ? nm.cadena : [];
    var cuenta = function (p) { return p.filter(function (a) { return cad.indexOf(a) >= 0; }).length; };
    caminos.sort(function (a, b) { return cuenta(b) - cuenta(a) || b.length - a.length; });
    var normal = caminos[0];
    if (trampa) {
      var otras = caminos.filter(function (p) { return cuenta(p) < cad.length && p.length >= Math.max(3, normal.length - 2); }).sort(function (a, b) { return b.length - a.length || cuenta(a) - cuenta(b); });
      if (otras.length) return otras[0];
    }
    return normal;
  }

  function estructura(mol, o) {
    Q.prep(mol);
    o = o || {};
    var vista = o.vista === 'esq' ? 'esq' : 'semi', fs = o.fs || 26, osc = !!o.oscuro;
    var tinta = osc ? '#fff' : '#24203f', apagado = osc ? '#8f93c6' : '#24203f';
    var arom = mol.a.some(function (a) { return a.ar; }), cicl = arom ? null : Q.anilloSimple(mol);
    var ring = arom || cicl ? Q.nombrar(mol) : null;
    var anillo = ring && ring.anillo ? ring.cadena : (arom ? anilloOrden(mol) : cicl);
    var enAn = {}; (anillo || []).forEach(function (a) { enAn[a] = 1; });
    var N = [], rep = [], E = [];   // nodos {x,y,t,w,e,ats}, representante de cada átomo, aristas
    var n = mol.a.length, i;
    var g = Q.grupos(mol), G = g.fuera ? [] : g.G;
    for (i = 0; i < n; i++) rep[i] = -1;
    function nodo(t, e, ats) { N.push({ t: t, e: e, ats: ats, x: 0, y: 0, w: vista === 'esq' && e === 'C' ? 0 : ancho(t, fs), puesto: false }); ats.forEach(function (a) { rep[a] = N.length - 1; }); return N.length - 1; }
    if (vista === 'semi' && !anillo) {
      G.forEach(function (x) {
        if (x.c == null || rep[x.c] >= 0) return;
        var h = Math.max(0, mol.h[x.c]), H0 = h ? 'H' : '';
        if (x.t === 'acido') nodo(H0 + 'COOH', 'C', [x.c].concat(x.at));
        else if (x.t === 'aldehido') nodo(h > 1 ? 'HCHO' : 'CHO', 'C', [x.c].concat(x.at));
        else if (x.t === 'cetona') nodo('CO', 'C', [x.c].concat(x.at));
        else if (x.t === 'ester') nodo(H0 + 'COO', 'C', [x.c].concat(x.at));
        else if (x.t === 'nitrilo') nodo('C≡N', 'C', [x.c].concat(x.at));
        else if (x.t === 'amida') { if (mol.nb[x.n].length === 1) nodo(H0 + 'CONH2', 'C', [x.c].concat(x.at)); else nodo(H0 + 'CO', 'C', [x.c, x.at[0]]); }
      });
    }
    for (i = 0; i < n; i++) if (rep[i] < 0) nodo(vista === 'esq' && mol.a[i].e === 'C' ? '' : etq(mol, i), mol.a[i].e, [i]);
    mol.b.forEach(function (b) { var a = rep[b[0]], c = rep[b[1]]; if (a !== c) E.push({ a: a, b: c, o: b[2] }); });
    var ady = N.map(function () { return []; });
    E.forEach(function (e) { ady[e.a].push({ j: e.b, o: e.o }); ady[e.b].push({ j: e.a, o: e.o }); });
    var etiquetasAnillo = [];
    var u = vista === 'esq' ? (o.u || 44) : fs;

    if (anillo) {
      var nAn = anillo.length, lado = (vista === 'esq' ? u : fs * 1.75) * (nAn === 3 ? 1.45 : nAn === 4 ? 1.2 : 1), R = lado / (2 * Math.sin(Math.PI / nAn)), ang0 = nAn === 4 ? -135 : -90;
      anillo.forEach(function (a, k) { var ang = (ang0 + 360 / nAn * k) * Math.PI / 180, nd = N[rep[a]]; nd.x = R * Math.cos(ang); nd.y = R * Math.sin(ang); nd.puesto = true; nd.ang = ang; nd.anillo = true; nd.t = ''; nd.w = 0; });
      anillo.forEach(function (a) {
        var nd = N[rep[a]];
        var fueraAn = mol.nb[a].filter(function (x) { return !enAn[x.j]; });
        fueraAn.forEach(function (x, qi) {
          // Dos cosas en el mismo carbono del ciclo se abren a los lados
          var angS = nd.ang + (fueraAn.length > 1 ? (qi ? -1 : 1) * 32 * Math.PI / 180 : 0);
          if (vista === 'esq') colgar(rep[x.j], rep[a], angS, 0);
          else {
            var der = Math.cos(angS) < -.3, txt = textoRama(mol, x.j, a, der);
            var hijos = []; (function rec(j, de) { hijos.push(j); mol.nb[j].forEach(function (y) { if (y.j !== de) rec(y.j, j); }); })(x.j, a);
            hijos.forEach(function (j) { N[rep[j]].oculto = true; });
            var d = fs * .85, tx = nd.x + d * Math.cos(angS), ty = nd.y + d * Math.sin(angS), w = ancho(txt, fs);
            var anc = Math.cos(angS) > .3 ? 'start' : Math.cos(angS) < -.3 ? 'end' : 'middle';
            if (anc === 'middle') ty += Math.sin(angS) * fs * .35;
            etiquetasAnillo.push({ x: tx, y: ty, t: txt, anc: anc, w: w, de: rep[a], e: mol.a[x.j].e, ats: hijos, ang: angS, doble: x.o === 2 });
          }
        });
      });
    } else if (vista === 'semi') {
      var fila = (o.fila || filaDe(mol, null)).map(function (a) { return rep[a]; }).filter(function (x, k, arr) { return k === 0 || arr[k - 1] !== x; });
      var gap = fs * 1.12, x = 0, vy = fs * 1.75;
      fila.forEach(function (k, idx) { var nd = N[k]; if (idx) x += N[fila[idx - 1]].w / 2 + gap + nd.w / 2; nd.x = x; nd.y = 0; nd.puesto = true; });
      var choca = function (cx, cy, w, yo) { return N.some(function (q, qi) { return q.puesto && qi !== yo && Math.abs(q.x - cx) < (q.w + w) / 2 + fs * .5 && Math.abs(q.y - cy) < fs * 1.1; }); };
      var poner = function (k, de, lado) {
        var nd = N[k], p = N[de], ops;
        var vert = [[p.x, p.y + lado * vy], [p.x, p.y - lado * vy]], hor = [[p.x + p.w / 2 + gap + nd.w / 2, p.y], [p.x - p.w / 2 - gap - nd.w / 2, p.y]];
        ops = p.y === 0 ? vert : hor.concat(vert);
        var el = ops.filter(function (c) { return !choca(c[0], c[1], nd.w, k); })[0] || [p.x + (p.w + nd.w) / 2 + gap, p.y + lado * vy];
        nd.x = el[0]; nd.y = el[1]; nd.puesto = true;
        ady[k].forEach(function (y) { if (!N[y.j].puesto) poner(y.j, k, nd.y < 0 ? -1 : nd.y > 0 ? 1 : lado); });
      };
      fila.forEach(function (k) {
        var pend = ady[k].filter(function (y) { return !N[y.j].puesto && fila.indexOf(y.j) < 0; });
        pend.sort(function (a, b) { return (N[a.j].e === 'C') - (N[b.j].e === 'C'); });
        pend.forEach(function (y, q) { var het = N[y.j].e !== 'C'; poner(y.j, k, pend.length === 1 ? (het ? -1 : 1) : (q === 0 ? -1 : 1)); });
      });
    } else {
      var filaE = (o.fila || filaDe(mol, null)), ang = 0, sg = -1, px = 0, py = 0, dirs = [];
      filaE.forEach(function (a, idx) {
        var nd = N[rep[a]];
        if (idx) {
          var prev = filaE[idx - 1], lineal = idx > 1 && (mol.nb[prev].some(function (y) { return y.o === 3; }) || mol.nb[prev].filter(function (y) { return y.o === 2; }).length > 1);
          if (!lineal) { sg = -sg; }
          ang = sg * 30 * Math.PI / 180; if (lineal) ang = dirs[dirs.length - 1];
          px += u * Math.cos(ang); py += u * Math.sin(ang); dirs.push(ang);
        }
        nd.x = px; nd.y = py; nd.puesto = true;
      });
      filaE.forEach(function (a, idx) {
        var k = rep[a], pend = ady[k].filter(function (y) { return !N[y.j].puesto; });
        if (!pend.length) return;
        var base;
        if (filaE.length === 1) base = 0;
        else if (idx === 0) base = dirs[0] + Math.PI;
        else if (idx === filaE.length - 1) base = dirs[idx - 1];
        else { var vx = -Math.cos(dirs[idx - 1]) + Math.cos(dirs[idx]), vyy = -Math.sin(dirs[idx - 1]) + Math.sin(dirs[idx]); base = Math.atan2(-vyy, -vx); if (Math.hypot(vx, vyy) < .2) base = dirs[idx] - Math.PI / 2; }
        var extremo = idx === 0 || idx === filaE.length - 1;
        var abanico = extremo && filaE.length > 1 ? (pend.length === 1 ? [(idx === 0 ? 1 : -1) * (Math.sin(dirs[Math.max(0, idx - 1)]) > 0 ? 1 : -1) * 60] : pend.length === 2 ? [60, -60] : [60, -60, 0]) : (pend.length === 1 ? [0] : pend.length === 2 ? [-35, 35] : [-60, 0, 60]);
        pend.forEach(function (y, q) { colgar(y.j, k, base + abanico[q] * Math.PI / 180, 0); });
      });
    }
    function colgar(k, de, a, prof) {
      var nd = N[k], p = N[de];
      nd.x = p.x + u * Math.cos(a); nd.y = p.y + u * Math.sin(a); nd.puesto = true;
      var pend = ady[k].filter(function (y) { return !N[y.j].puesto; });
      var lineal = ady[k].some(function (y) { return y.o === 3; });
      var giro = (Math.sin(a) < -.2 || (Math.abs(Math.sin(a)) <= .2 && prof % 2 === 0) ? 1 : -1) * (Math.cos(a) < -.2 ? -1 : 1);
      var ab = lineal ? [0] : pend.length === 1 ? [60 * giro] : pend.length === 2 ? [60, -60] : [60, -60, 0];
      pend.forEach(function (y, q) { colgar(y.j, k, a + (ab[q] || 0) * Math.PI / 180, prof + 1); });
    }

    // ---- Pintar ----
    var enCad = {}, cad = o.cadena || null, s = '', colorCad = o.color || '#ffd84a', colorNum = o.colorNum || '#3d2a00';
    if (cad) cad.forEach(function (a) { enCad[rep[a]] = 1; });
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    var caja = function (ax, ay, bx, by) { x0 = Math.min(x0, ax); x1 = Math.max(x1, bx); y0 = Math.min(y0, ay); y1 = Math.max(y1, by); };
    N.forEach(function (nd) { if (!nd.oculto) caja(nd.x - nd.w / 2 - 4, nd.y - fs * .7, nd.x + nd.w / 2 + 4, nd.y + fs * .7); });
    etiquetasAnillo.forEach(function (t) { var a = t.anc === 'start' ? t.x : t.anc === 'end' ? t.x - t.w : t.x - t.w / 2; caja(a - 4, t.y - fs * .7, a + t.w + 4, t.y + fs * .7); });
    if (cad) {
      var pts = []; cad.forEach(function (a) { var nd = N[rep[a]]; if (!pts.length || pts[pts.length - 1] !== nd) pts.push(nd); });
      var d = pts.map(function (nd, k) { return (k ? 'L' : 'M') + nd.x.toFixed(1) + ' ' + nd.y.toFixed(1); }).join(' ') + (anillo ? 'Z' : '');
      if (pts.length === 1) d += 'l.01 0';
      s += '<path d="' + d + '" fill="none" stroke="' + colorCad + '" stroke-opacity="' + (osc ? .3 : .45) + '" stroke-width="' + (vista === 'semi' && !anillo ? fs * 1.55 : 22) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    var recorte = function (nd, ux, uy) {
      if (!nd.w) return 0;
      if (Math.abs(uy) > .9) return fs * .62;
      if (Math.abs(ux) > .9) return nd.w / 2 + 5;
      return Math.min(nd.w / 2 + 5, fs * .8);
    };
    var gros = vista === 'semi' && !anillo ? 2.6 : 3.2;
    E.forEach(function (e) {
      var a = N[e.a], b = N[e.b]; if (a.oculto || b.oculto) return;
      var L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, ra = recorte(a, ux, uy), rb = recorte(b, ux, uy);
      var col = cad && !(enCad[e.a] && enCad[e.b]) ? apagado : tinta;
      var nx = -uy, ny = ux, offs = e.o === 2 ? [-3.2, 3.2] : e.o === 3 ? [-5.5, 0, 5.5] : [0];
      offs.forEach(function (f) { s += '<line x1="' + (a.x + ux * ra + nx * f).toFixed(1) + '" y1="' + (a.y + uy * ra + ny * f).toFixed(1) + '" x2="' + (b.x - ux * rb + nx * f).toFixed(1) + '" y2="' + (b.y - uy * rb + ny * f).toFixed(1) + '" stroke="' + col + '" stroke-width="' + gros + '" stroke-linecap="round"/>'; });
    });
    if (anillo && arom) s += '<circle cx="0" cy="0" r="' + ((vista === 'esq' ? u : fs * 1.75) * .58).toFixed(1) + '" fill="none" stroke="' + tinta + '" stroke-width="' + (gros - .6) + '"/>';
    var ti = osc ? TINTA_OSC : TINTA;
    N.forEach(function (nd, k) {
      if (nd.oculto || !nd.t) return;
      var het = nd.e !== 'C', col = het ? ti[nd.e] : (cad && !enCad[k] ? apagado : tinta);
      var t = nd.t;
      if (!het && /O|N/.test(t)) t = t.replace(/^(H?C)(.*)$/, function (_, c, r) { return c + '\u0001' + r; });
      var partes = t.split('\u0001');
      // Un grupo terminal que queda a la izquierda de todo se escribe al revés: HOOC–, OHC–, N≡C–
      var AL_REVES = { COOH: 'HOO', CHO: 'OH', 'C≡N': 'N≡', CONH2: 'H2NO' };
      if (!anillo && AL_REVES[nd.t] && ady[k].length && ady[k].every(function (y) { return N[y.j].x > nd.x + 4; })) {
        var hc = /N/.test(nd.t) && !/O/.test(nd.t) ? ti.N : ti.O;
        s += '<text x="' + nd.x.toFixed(1) + '" y="' + (nd.y + fs * .34).toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" font-weight="600" fill="' + col + '"><tspan fill="' + hc + '">' + svgSub(AL_REVES[nd.t], fs) + '</tspan>C</text>';
        return;
      }
      s += '<text x="' + nd.x.toFixed(1) + '" y="' + (nd.y + fs * .34).toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" font-weight="600" fill="' + col + '">' + svgSub(partes[0], fs) + (partes[1] ? '<tspan fill="' + (/N/.test(partes[1]) && !/O/.test(partes[1]) ? ti.N : ti.O) + '">' + svgSub(partes[1], fs) + '</tspan>' : '') + '</text>';
    });
    etiquetasAnillo.forEach(function (t) {
      var nd = N[t.de], bx = nd.x + fs * .55 * Math.cos(t.ang), by = nd.y + fs * .55 * Math.sin(t.ang), px = -Math.sin(t.ang), py = Math.cos(t.ang);
      (t.doble ? [-3.2, 3.2] : [0]).forEach(function (f) {
        s += '<line x1="' + (nd.x + px * f + (t.doble ? Math.cos(t.ang) * 5 : 0)).toFixed(1) + '" y1="' + (nd.y + py * f + (t.doble ? Math.sin(t.ang) * 5 : 0)).toFixed(1) + '" x2="' + (bx + px * f).toFixed(1) + '" y2="' + (by + py * f).toFixed(1) + '" stroke="' + tinta + '" stroke-width="' + gros + '" stroke-linecap="round"/>';
      });
      var yy = t.y + fs * .34 + (t.anc === 'middle' ? Math.sin(t.ang) * fs * .3 : 0);
      s += '<text x="' + t.x.toFixed(1) + '" y="' + yy.toFixed(1) + '" text-anchor="' + t.anc + '" font-size="' + fs + '" font-weight="600" fill="' + (t.e !== 'C' ? ti[t.e] : tinta) + '">' + svgSub(t.t, fs) + '</text>';
    });
    // Números de la cadena
    var puestos = [];
    if (cad && o.nums !== false) {
      cad.forEach(function (a, idx) {
        var nd = N[rep[a]], num = o.numeros ? o.numeros[idx] : idx + 1, bx, by;
        if (anillo) { var fa = anillo.length < 5 ? .48 : vista === 'semi' ? .7 : .66; bx = nd.x * fa; by = nd.y * fa; }
        else {
          var cands = vista === 'esq' ? [[0, -20], [0, 20], [-18, -12], [18, -12], [-18, 12], [18, 12]] : [[0, -fs * 1.3], [0, fs * 1.25], [-nd.w / 2 - 8, -fs * 1.05], [nd.w / 2 + 8, -fs * 1.05], [-nd.w / 2 - 8, fs * 1.02], [nd.w / 2 + 8, fs * 1.02]];
          var mejor = cands[0], bd = -1;
          cands.forEach(function (c, ci) {
            var md = 1e9;
            N.forEach(function (q, qi) { if (qi === rep[a] || q.oculto) return; md = Math.min(md, Math.hypot(q.x - nd.x - c[0], (q.y - nd.y - c[1]) * 1.3) - q.w * .3); });
            ady[rep[a]].forEach(function (y) { var q = N[y.j]; md = Math.min(md, Math.hypot((q.x + nd.x) / 2 - nd.x - c[0], (q.y + nd.y) / 2 - nd.y - c[1]) * 1.15); });
            puestos.forEach(function (q) { md = Math.min(md, Math.hypot(q[0] - nd.x - c[0], q[1] - nd.y - c[1]) * 1.2); });
            if (ci > 1) md *= .72;
            if (md > bd + 3) { bd = md; mejor = c; }
          });
          bx = nd.x + mejor[0]; by = nd.y + mejor[1];
        }
        puestos.push([bx, by]);
        s += '<circle cx="' + bx.toFixed(1) + '" cy="' + by.toFixed(1) + '" r="11.5" fill="' + colorCad + '"/><text x="' + bx.toFixed(1) + '" y="' + (by + 5).toFixed(1) + '" text-anchor="middle" font-size="14" font-weight="700" fill="' + colorNum + '">' + num + '</text>';
        caja(bx - 13, by - 13, bx + 13, by + 13);
      });
    }
    // Rótulos de las ramas («metil», «etil»…)
    (o.ramas || []).forEach(function (r) {
      var k = rep[r.at]; if (k == null || k < 0) return;
      var nd = N[k], lab = null;
      etiquetasAnillo.forEach(function (t) { if (t.ats.indexOf(r.at) >= 0) lab = t; });
      var bx, by;
      if (lab) { bx = lab.anc === 'start' ? lab.x + lab.w / 2 : lab.anc === 'end' ? lab.x - lab.w / 2 : lab.x; by = lab.y + (Math.sin(lab.ang) < -.3 ? -fs * .95 : fs * 1.15); }
      else {
        var hijos = ady[k].filter(function (y) { return !enCad[y.j]; }).map(function (y) { return N[y.j]; }), padre = ady[k].filter(function (y) { return enCad[y.j]; }).map(function (y) { return N[y.j]; })[0] || nd;
        var lejos = hijos.length ? hijos[hijos.length - 1] : nd, dy = nd.y - padre.y, dx = nd.x - padre.x;
        var arriba = dy < -2 || (Math.abs(dy) <= 2 && dx !== 0 && lejos.y <= nd.y);
        var wt = ancho(r.txt, 14), lado = nd.w / 2 + wt / 2 + 12;
        var choca = function (cx, cy) { return (puestos || []).some(function (q) { return Math.abs(q[0] - cx) < wt / 2 + 16 && Math.abs(q[1] - cy) < 22; }) || N.some(function (q, qi) { return qi !== k && !q.oculto && Math.abs(q.x - cx) < q.w / 2 + wt / 2 + 6 && Math.abs(q.y - cy) < fs * .9; }); };
        bx = (nd.x + lejos.x) / 2; by = arriba ? Math.min(nd.y, lejos.y) - fs * .95 : Math.max(nd.y, lejos.y) + fs * 1.2;
        if (Math.abs(dy) > 2 && !hijos.length) {
          if (!choca(nd.x + lado, nd.y)) { bx = nd.x + lado; by = nd.y + 5; }
          else if (!choca(nd.x - lado, nd.y)) { bx = nd.x - lado; by = nd.y + 5; }
        }
        if (vista === 'esq') { bx = lejos.x + (lejos.x >= padre.x ? 1 : -1) * (ancho(r.txt, 14) / 2 + 10); by = lejos.y + (lejos.y >= padre.y ? 16 : -8); }
      }
      s += '<text x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" text-anchor="middle" font-size="14.5" font-style="italic" fill="' + (osc ? '#b9bde8' : '#645d82') + '">' + esc(r.txt) + '</text>';
      caja(bx - ancho(r.txt, 14) / 2 - 4, by - 14, bx + ancho(r.txt, 14) / 2 + 4, by + 6);
    });
    var mg = o.margen == null ? 16 : o.margen, W = x1 - x0 + 2 * mg, H = y1 - y0 + 2 * mg, z = o.zoom || 1;
    return '<svg class="montaje-svg" viewBox="' + (x0 - mg).toFixed(1) + ' ' + (y0 - mg).toFixed(1) + ' ' + W.toFixed(1) + ' ' + H.toFixed(1) + '" width="' + (W * z).toFixed(0) + '" height="' + (H * z).toFixed(0) + '" role="img" aria-label="' + esc(o.aria || 'Estructura') + '">' + s + '</svg>';
  }
  function anilloOrden(mol) {
    var ar = []; mol.a.forEach(function (a, i) { if (a.ar) ar.push(i); });
    var ord = [ar[0]], prev = -1;
    for (var k = 0; k < ar.length - 1; k++) { var cur = ord[ord.length - 1], sig = mol.nb[cur].filter(function (x) { return mol.a[x.j].ar && x.j !== prev && ord.indexOf(x.j) < 0; })[0]; if (!sig) break; prev = cur; ord.push(sig.j); }
    return ord;
  }
  // Texto de un sustituyente del anillo en semidesarrollada («CH2–CH3», «COOH»…); al revés si queda a la izquierda
  function textoRama(mol, j, de, alReves) {
    var toks = [];
    (function rec(i, desde) {
      var e = mol.a[i].e, h = Math.max(0, mol.h[i]), t = etq(mol, i), dO = false, oh = false, nT = false, sig = null;
      mol.nb[i].forEach(function (y) { if (y.j === desde) return; var ej = mol.a[y.j].e; if (ej === 'O' && y.o === 2) dO = true; else if (ej === 'O' && mol.nb[y.j].length === 1) oh = true; else if (ej === 'N' && y.o === 3) nT = true; else sig = y.j; });
      if (e === 'C' && dO && oh) t = 'COOH'; else if (e === 'C' && dO) t = h ? 'CHO' : 'CO'; else if (e === 'C' && nT) t = 'C≡N'; else if (e === 'C' && oh) t = 'CH' + (h > 1 ? h : '') + 'OH';
      toks.push(t);
      if (sig != null) rec(sig, i);
    })(j, de);
    if (!alReves) return toks.join('–');
    var REV = { CH3: 'H3C', CH2: 'H2C', OH: 'HO', NH2: 'H2N', COOH: 'HOOC', CHO: 'OHC', 'C≡N': 'N≡C', NH: 'HN' };
    return toks.reverse().map(function (t) { return REV[t] || t; }).join('–');
  }

  /* ======================= Visor 3D ======================= */
  var RB = { C: .40, H: .25, O: .38, N: .39, Cl: .50, Br: .56, I: .60, F: .36 };
  function rotX(a) { return [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]]; }
  function rotY(a) { return [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]]; }
  function mm(A, B) { return A.map(function (r) { return [0, 1, 2].map(function (j) { return r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]; }); }); }
  function mv(A, v) { return A.map(function (r) { return r[0] * v[0] + r[1] * v[1] + r[2] * v[2]; }); }
  function visor3D(cv, mol, geo, o) {
    o = o || {}; Q.prep(mol);
    var n = mol.a.length, el = mol.a.map(function (a) { return a.e; }), P = [], B = mol.b.map(function (b) { return b.slice(); });
    for (var i = 0; i < n; i++) P.push([geo[3 * i] / 100, geo[3 * i + 1] / 100, geo[3 * i + 2] / 100]);
    for (var k = 3 * n; k < geo.length; k += 4) { el.push('H'); P.push([geo[k + 1] / 100, geo[k + 2] / 100, geo[k + 3] / 100]); B.push([geo[k], el.length - 1, 1]); }
    var rmax = 0, rperp = 0; P.forEach(function (p) { rmax = Math.max(rmax, Math.hypot(p[0], p[1], p[2])); rperp = Math.max(rperp, Math.hypot(p[1], p[2])); });
    var R = mm(rotX(-.35), rotY(.5)), cad = o.cadena || [], enC = {}; cad.forEach(function (a, idx) { enC[a] = idx + 1; });
    function pinta() {
      var dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var s = Math.min(W * .46 / (rmax + .7), Math.min(H * .48 / (rperp + .6), H * .8 / (rmax + .7))), D = 16;
      var T = P.map(function (p) { return mv(R, p); });
      var pr = function (p) { var f = D / (D - p[2]); return [W / 2 + s * p[0] * f, H / 2 - s * p[1] * f, f]; };
      var it = [];
      T.forEach(function (p, i) { it.push({ z: p[2], t: 'a', i: i }); });
      B.forEach(function (b) { it.push({ z: (T[b[0]][2] + T[b[1]][2]) / 2 - .01, t: 'b', b: b }); });
      it.sort(function (a, b) { return a.z - b.z; });
      var zs = T.map(function (p) { return p[2]; }), z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs), marcas = [];
      it.forEach(function (x) {
        if (x.t === 'b') {
          var a = pr(T[x.b[0]]), b = pr(T[x.b[1]]), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, wd = s * .15 * (a[2] + b[2]) / 2;
          var enCadena = enC[x.b[0]] && enC[x.b[1]] && (Math.abs(enC[x.b[0]] - enC[x.b[1]]) === 1 || (o.anillo && Math.abs(enC[x.b[0]] - enC[x.b[1]]) === cad.length - 1));
          if (enCadena) { g.strokeStyle = o.color || '#ffd84a'; g.globalAlpha = .55; g.lineWidth = wd + s * .34; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.globalAlpha = 1; }
          var offs = x.b[2] === 2 ? [-s * .12, s * .12] : x.b[2] === 3 ? [-s * .2, 0, s * .2] : x.b[2] === 1.5 ? [-s * .07, s * .1] : [0];
          offs.forEach(function (f, q) {
            g.lineCap = 'butt';
            [['#0b0d2a', wd + 2.2], [x.b[2] === 1.5 && q === 1 ? '#8a93b8' : '#cfd8e0', wd * (x.b[2] === 1.5 && q === 1 ? .55 : 1)]].forEach(function (c) { g.strokeStyle = c[0]; g.lineWidth = c[1]; g.beginPath(); g.moveTo(a[0] + nx * f, a[1] + ny * f); g.lineTo(b[0] + nx * f, b[1] + ny * f); g.stroke(); });
          });
        } else {
          var p = pr(T[x.i]), e = el[x.i], r = s * RB[e] * p[2], c = COL[e], gr = g.createRadialGradient(p[0] - r * .35, p[1] - r * .4, r * .08, p[0], p[1], r);
          gr.addColorStop(0, e === 'C' ? '#c9d0d6' : c[0]); gr.addColorStop(.45, e === 'C' ? '#858f99' : c[1]); gr.addColorStop(1, e === 'C' ? '#363d45' : c[2]);
          g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); g.strokeStyle = '#0b0d2a'; g.lineWidth = 1.2; g.stroke();
          g.fillStyle = 'rgba(8,10,34,' + ((z1 - x.z) / ((z1 - z0) || 1) * .3).toFixed(2) + ')'; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill();
          if (enC[x.i]) { g.strokeStyle = o.color || '#ffd84a'; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1], r + 2.5, 0, 7); g.stroke(); marcas.push([p[0], p[1], r, enC[x.i]]); }
        }
      });
      marcas.forEach(function (q) {
        var bx = q[0] + q[2] * .8 + 7, by = q[1] - q[2] * .8 - 7;
        g.fillStyle = o.color || '#ffd84a'; g.beginPath(); g.arc(bx, by, 10.5, 0, 7); g.fill(); g.strokeStyle = '#0b0d2a'; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = o.colorNum || '#3d2a00'; g.font = '700 13px Fredoka, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.numeros ? o.numeros[q[3] - 1] : q[3], bx, by + .5);
      });
    }
    var arr = null;
    cv.onpointerdown = function (e) { arr = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); e.preventDefault(); };
    cv.onpointermove = function (e) { if (!arr) return; R = mm(mm(rotX((e.clientY - arr[1]) * .012), rotY((e.clientX - arr[0]) * .012)), R); arr = [e.clientX, e.clientY]; pinta(); };
    cv.onpointerup = cv.onpointercancel = function () { arr = null; };
    cv.onkeydown = function (e) { var d = { ArrowLeft: [0, -.2], ArrowRight: [0, .2], ArrowUp: [-.2, 0], ArrowDown: [.2, 0] }[e.key]; if (!d) return; e.preventDefault(); R = mm(mm(rotX(d[0]), rotY(d[1])), R); pinta(); };
    cv.style.touchAction = 'none';
    pinta();
    return { pinta: pinta, girar: function (ax, ay) { R = mm(mm(rotX(ax), rotY(ay)), R); pinta(); } };
  }

  window.OD = { Constructor: Constructor, semiHTML: semiHTML, reconoce: reconoce, estructura: estructura, filaDe: filaDe, visor3D: visor3D, sub: sub, esc: esc, etq: etq };
})();
