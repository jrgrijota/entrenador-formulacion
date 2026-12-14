// Interfaz del Entrenador de formulación · Orgánica: Practicar, Reto y Clase.
(function () {
  'use strict';
  var Q = window.QO, OD = window.OD, DATOS = window.ORG_DATOS;
  var $ = function (id) { return document.getElementById(id); };
  var tactil = window.matchMedia('(pointer: coarse)').matches;
  var movil = function () { return window.innerWidth <= 760; };
  var CLAVE = 'entrenador-formulacion-organica-v1';
  var FAMILIAS = [
    { id: 'alcanos', n: 'Alcanos', c: 1 }, { id: 'alquenos', n: 'Alquenos', c: 1 }, { id: 'alquinos', n: 'Alquinos', c: 1 }, { id: 'alcoholes', n: 'Alcoholes', c: 1 },
    { id: 'aldehidos', n: 'Aldehídos', c: 1 }, { id: 'cetonas', n: 'Cetonas', c: 1 }, { id: 'acidos', n: 'Ácidos carboxílicos', c: 1 },
    { id: 'halogenuros', n: 'Halogenuros', c: 2 }, { id: 'eteres', n: 'Éteres', c: 2 }, { id: 'esteres', n: 'Ésteres', c: 2 }, { id: 'aminas', n: 'Aminas', c: 2 },
    { id: 'amidas', n: 'Amidas', c: 2 }, { id: 'nitrilos', n: 'Nitrilos', c: 2 }, { id: 'ciclos', n: 'Ciclos', c: 2 }, { id: 'bencenos', n: 'Bencenos', c: 2 }, { id: 'dos', n: 'Dos grupos funcionales', corto: 'Dos grupos', c: 3 }
  ];
  var FAM = {}; FAMILIAS.forEach(function (f) { FAM[f.id] = f; });
  var CURSOS = { '4eso': 1, '1bach': 2, '2bach': 3 }, CURSO_TXT = ['', '4.º ESO', '1.º Bach', '2.º Bach'], CURSO_ID = ['', '4eso', '1bach', '2bach'];
  var COLORES_EQ = ['#ff9f8a', '#ffd36b', '#7fe3bd', '#c3b5ff', '#8fd3ff', '#ffb3de'];
  var ALQ = ['', 'metil', 'etil', 'propil', 'butil', 'pentil', 'hexil'];
  var deCurso = function (c) { return FAMILIAS.filter(function (f) { return f.c <= c; }).map(function (f) { return f.id; }); };

  // ---------- Estado guardado ----------
  var G = { racha: 0, mejor: 0, dom: {}, repaso: [], n: 1, sentido: 'formular', familias: deCurso(1), ramas: true, esq: false, antigua: false, verH: true, mejorReto: null };
  try { var g0 = JSON.parse(localStorage.getItem(CLAVE)); if (g0) for (var k0 in g0) G[k0] = g0[k0]; } catch (e) { /* sin almacenamiento */ }
  var q = new URLSearchParams(location.search);
  delete G.curso;
  // «curso» es un parámetro antiguo: marca las familias de ese curso
  if (CURSOS[q.get('curso')]) { G.familias = deCurso(CURSOS[q.get('curso')]); G.esq = CURSOS[q.get('curso')] >= 2; }
  if (q.get('familias') === 'todas') G.familias = deCurso(3);
  if (q.get('esq')) G.esq = q.get('esq') === '1';
  if (q.get('familias') && q.get('familias') !== 'todas') { var fq = q.get('familias').split(',').filter(function (f) { return FAM[f]; }); if (fq.length) G.familias = fq; }
  if (/^(formular|nombrar|ambos)$/.test(q.get('sentido') || '')) G.sentido = q.get('sentido');
  if (q.get('antigua')) G.antigua = q.get('antigua') === '1';
  if (q.get('h')) G.verH = q.get('h') !== '0';
  if (q.get('ramas')) G.ramas = q.get('ramas') !== '0';
  G.familias = G.familias.filter(function (f) { return FAM[f]; });
  if (!G.familias.length) G.familias = deCurso(1);
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch (e) { /* nada */ } }

  var modo = 'practicar', ej = null, recientes = [], R = null, C = null, PQ = null;

  // ---------- Utilidades ----------
  function esc(s) { return OD.esc(s); }
  function azar(a) { return a[Math.floor(Math.random() * a.length)]; }
  function plural(n, s, p) { return n + ' ' + (n === 1 ? s : p); }
  function mmss(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  var cache = {};
  function info(d) {
    if (cache[d[0]]) return cache[d[0]];
    var r = Q.interpretar(d[0]), mol = r.cands[0].mol, nm = Q.nombrar(mol);
    return (cache[d[0]] = { n: d[0], fam: d[1], nivel: d[2], ramas: d[3], geo: d[4], mol: mol, nm: nm });
  }

  // ---------- Elegir ejercicio ----------
  function pool() {
    var base = DATOS.filter(function (d) { return G.familias.indexOf(d[1]) >= 0; });
    var l = base.filter(function (d) { return G.ramas || !d[3]; });
    return l.length ? l : base;
  }
  var forzado = q.get('ej');
  function elegir(conRepaso) {
    var lista = pool(), d = null;
    if (forzado) { d = DATOS.filter(function (x) { return x[0] === forzado; })[0] || null; }
    if (!d && conRepaso) {
      for (var i = 0; i < G.repaso.length; i++) {
        var r = G.repaso[i], hit = lista.filter(function (x) { return x[0] === r.f; })[0];
        if (r.en <= G.n && hit) { d = hit; G.repaso.splice(i, 1); break; }
      }
    }
    if (!d) {
      // Reparto parejo entre las familias marcadas
      var fams = G.familias.filter(function (f) { return lista.some(function (x) { return x[1] === f; }); });
      var f = azar(fams), deFam = lista.filter(function (x) { return x[1] === f; });
      var libres = deFam.filter(function (x) { return recientes.indexOf(x[0]) < 0; });
      d = azar(libres.length ? libres : deFam);
    }
    recientes.push(d[0]); if (recientes.length > 40) recientes.shift();
    var I = info(d);
    var sentido = G.sentido === 'ambos' ? azar(['formular', 'nombrar']) : G.sentido;
    var x = { info: I, sentido: sentido, fallos: 0, seguidos: 0, resuelto: false, pista: 0, verSol: false, usuario: null };
    // Cómo se dibuja la pregunta de Nombrar: si está marcado, alterna con la esquemática; a veces la cadena principal va «escondida» en una rama
    x.vista = G.esq && Math.random() < .45 ? 'esq' : 'semi';
    var trampa = Math.random() < .45;
    if (forzado) { if (q.get('vista')) x.vista = q.get('vista') === 'esq' ? 'esq' : 'semi'; trampa = q.get('trampa') === '1'; }
    x.fila = OD.filaDe(I.mol, I.nm, trampa);
    if (x.fila && (forzado ? q.get('giro') === '1' : Math.random() < .5)) x.fila = x.fila.slice().reverse();
    forzado = null;
    if (sentido === 'formular') { x.cons = new OD.Constructor(false); x.enl = 1; }
    return x;
  }

  // ---------- Barra lateral ----------
  function pintarLado() {
    var box = $('familias'); box.innerHTML = '';
    FAMILIAS.forEach(function (f) {
      var on = G.familias.indexOf(f.id) >= 0, dom = G.dom[f.id] || [];
      var ult = dom.slice(-5), aciertos = ult.filter(Boolean).length;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'familia' + (on ? '' : ' off') + (ult.length === 5 && aciertos === 5 ? ' domina' : '');
      b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', on);
      b.setAttribute('aria-label', f.n + ': ' + aciertos + ' de los últimos 5 a la primera');
      var cuadros = ''; for (var i = 0; i < 5; i++) cuadros += '<i' + (i < aciertos ? ' class="si"' : '') + '></i>';
      b.innerHTML = '<span class="check" aria-hidden="true">✓</span><span class="nombre">' + (f.corto || f.n) + '</span><span class="dominio" aria-hidden="true">' + cuadros + '</span>';
      b.onclick = function () {
        var i = G.familias.indexOf(f.id);
        if (i >= 0) { if (G.familias.length === 1) return; G.familias.splice(i, 1); } else G.familias.push(f.id);
        guardar(); pintarLado(); reiniciarModo();
      };
      box.appendChild(b);
    });
    document.querySelectorAll('#carril button').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.s === G.sentido); });
    document.body.classList.toggle('bach', paletaAmplia());
    var r = $('op-ramas'); r.classList.toggle('off', !G.ramas); r.setAttribute('aria-checked', G.ramas);
    var oe = $('op-esq'); oe.classList.toggle('off', !G.esq); oe.setAttribute('aria-checked', G.esq);
    $('racha').textContent = G.racha; $('racha-chip-n').textContent = G.racha; $('mejor').textContent = G.mejor;
  }
  document.querySelectorAll('#carril button').forEach(function (b) { b.onclick = function () { G.sentido = b.dataset.s; guardar(); pintarLado(); reiniciarModo(); }; });
  $('op-esq').onclick = function () { G.esq = !G.esq; guardar(); pintarLado(); reiniciarModo(); };
  $('f-basicas').onclick = function () { G.familias = deCurso(1); guardar(); pintarLado(); reiniciarModo(); };
  $('f-todas').onclick = function () { G.familias = deCurso(3); guardar(); pintarLado(); reiniciarModo(); };
  // Qué piezas hacen falta: las de las familias marcadas y las del ejercicio que hay en pantalla
  function piezas() {
    var fs = G.familias.slice(); if (ej && ej.info) fs.push(ej.info.fam);
    var hay = function () { for (var i = 0; i < arguments.length; i++) if (fs.indexOf(arguments[i]) >= 0) return true; return false; };
    return { O: hay('eteres', 'esteres', 'dos'), N: hay('aminas', 'amidas', 'dos'), N3: hay('nitrilos', 'dos'), X: hay('halogenuros', 'dos', 'ciclos', 'bencenos'), benc: hay('bencenos'), cic: hay('ciclos') };
  }
  function paletaAmplia() { var p = piezas(); return p.O || p.N || p.N3 || p.X || p.benc || p.cic; }
  $('op-ramas').onclick = function () { G.ramas = !G.ramas; guardar(); pintarLado(); reiniciarModo(); };
  function marcarRacha(acierto) {
    if (acierto) { G.racha++; if (G.racha > G.mejor) G.mejor = G.racha; } else G.racha = 0;
    $('racha-mas').textContent = acierto ? '+1' : '';
    pintarLado();
  }
  function marcarDominio(fam, bien) { (G.dom[fam] = G.dom[fam] || []).push(bien ? 1 : 0); if (G.dom[fam].length > 10) G.dom[fam].shift(); }
  function aRepaso(f) { G.repaso = G.repaso.filter(function (r) { return r.f !== f; }); G.repaso.push({ f: f, en: G.n + 3 + Math.floor(Math.random() * 3) }); }

  // ---------- Tarjeta ----------
  var entrada = $('entrada'), resp = $('respuesta');
  function estadoRespuesta(cl, sello) {
    resp.className = 'respuesta texto' + (cl ? ' ' + cl : '');
    var s = resp.querySelector('.sello-estado'); if (s) s.remove();
    if (sello) resp.insertAdjacentHTML('beforeend', '<span class="sello-estado" aria-hidden="true">' + sello + '</span>');
    $('cons').className = 'constructor' + (cl ? ' ' + cl : '');
  }
  function banda(cl, ic, tit, lineas) {
    var b = $('banda');
    b.className = 'banda ' + cl; b.dataset.vivo = '';
    b.innerHTML = '<span class="ic" aria-hidden="true">' + ic + '</span><div class="txt"><span class="tit">' + tit + '</span>' + (lineas || []).filter(Boolean).join('') + '</div>';
  }
  function sinBanda() { var b = $('banda'); b.className = 'banda'; b.innerHTML = ''; b.dataset.vivo = ''; }
  function linea(t, cl) { return '<span class="' + (cl || 'linea') + '">' + t + '</span>'; }
  function acciones(lista) {
    var a = $('acciones'); a.innerHTML = '';
    lista.forEach(function (x) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ' + x[1] + (x[3] ? ' der' : ''); b.innerHTML = x[0]; b.onclick = x[2];
      if (x[4]) b.id = x[4];
      a.appendChild(b);
    });
  }
  var btnComprobar = ['Comprobar<span class="tecla-k">Intro</span>', 'pri', comprobar, true, 'b-principal'];
  var btnSiguiente = ['Siguiente →<span class="tecla-k">Intro</span>', 'pri', siguiente, true, 'b-principal'];
  function accionesJuego(conSol) { acciones(modo === 'reto' ? [btnComprobar] : conSol ? [['Pista', 'sec', pista], ['Ver la solución', 'sec', verSolucion], btnComprobar] : [['Pista', 'sec', pista], btnComprobar]); }

  function dibujoPregunta(x, o) {
    o = o || {};
    return OD.estructura(x.info.mol, { vista: x.vista, fila: x.fila, fs: o.fs || (movil() ? 21 : 26), u: o.u || (movil() ? 38 : 46), margen: o.margen == null ? 10 : o.margen, zoom: o.zoom, aria: 'Estructura ' + (x.vista === 'esq' ? 'esquemática' : 'semidesarrollada') + ' del compuesto que hay que nombrar' });
  }
  function pintarEjercicio() {
    var x = ej, f = x.sentido === 'formular', enun = $('enunciado');
    $('p-sentido').textContent = f ? 'FORMULA' : 'NOMBRA';
    $('p-sentido').className = 'pildora' + (modo === 'reto' ? ' reto' : '');
    $('p-fam').hidden = false; $('p-fam').textContent = FAM[x.info.fam].n;
    contador();
    $('zona-formular').hidden = !f; $('zona-nombrar').hidden = f;
    enun.hidden = !f; enun.className = 'enunciado'; enun.textContent = f ? x.info.n : '';
    estadoRespuesta('', '');
    sinBanda(); $('banda').style.display = '';
    cerrarPorque();
    if (f) { pintarPaleta(); pintarCons(); $('ayuda-cons').hidden = false; }
    else {
      $('estructura').innerHTML = '<span class="rotulo">¿Cómo se llama?</span>' + (x.vista === 'esq' ? '<span class="vista-q">Fórmula esquemática: cada vértice es un C</span>' : '') + dibujoPregunta(x);
      entrada.value = ''; entrada.readOnly = false;
      $('teclas-nom').hidden = !(tactil || q.get('teclas'));
      if (!tactil) entrada.focus({ preventScroll: true });
    }
    accionesJuego(false);
  }
  function contador() {
    if (modo === 'reto' && R) $('contador').textContent = 'Pregunta ' + R.i + ' de ' + R.total + ' · ' + mmss(Date.now() - R.t0);
    else $('contador').textContent = 'Ejercicio ' + G.n;
  }

  // ---------- Constructor ----------
  function pintarPaleta() {
    var b = function (p, cl, html, tit) { return '<button type="button" class="pieza ' + cl + '" data-p="' + p + '"' + (tit ? ' title="' + tit + '" aria-label="' + tit + '"' : '') + '>' + html + '</button>'; };
    var pz = piezas();
    document.body.classList.toggle('bach', paletaAmplia());
    var h = '<div class="grupo-p"><span>Cadena</span><div>' + b('C', 'c', '+C', 'Añadir un carbono al átomo elegido') + '</div></div>' +
      '<div class="grupo-p"><span>Enlace del próximo C</span><div id="p-enl">' + [1, 2, 3].map(function (o) { return '<button type="button" class="pieza c" data-e="' + o + '" aria-pressed="' + (ej.enl === o) + '" aria-label="' + ['', 'Enlace sencillo', 'Enlace doble', 'Enlace triple'][o] + '">' + ['', '–', '=', '≡'][o] + '</button>'; }).join('') + '</div></div>' +
      '<div class="grupo-p"><span>Ramas</span><div>' + b('r1', 'c', '–CH<sub>3</sub> <small>metil</small>', 'Rama de un carbono: metil') + b('r2', 'c', '–C<sub>2</sub>H<sub>5</sub> <small>etil</small>', 'Rama de dos carbonos: etil') + '</div></div>' +
      '<div class="grupo-p"><span>Grupos</span><div>' + b('O1', 'o', '–OH', 'Oxígeno con enlace sencillo') + b('O2', 'o', '=O', 'Oxígeno con doble enlace') +
      (pz.O ? b('Op', 'o', '–O–', 'Puente de oxígeno con el carbono que sigue: éteres y ésteres') : '') + (pz.N ? b('N1', 'n', '–NH<sub>2</sub>', 'Nitrógeno con enlace sencillo') + b('Np', 'n', '–NH–', 'Puente de nitrógeno con el carbono que sigue: aminas y amidas') : '') + (pz.N3 ? b('N3', 'n', '≡N', 'Nitrógeno con triple enlace') : '') + '</div></div>';
    if (pz.X) h += '<div class="grupo-p"><span>Halógenos</span><div>' + ['F', 'Cl', 'Br', 'I'].map(function (e) { return b(e, 'x', '–' + e, { F: 'Flúor', Cl: 'Cloro', Br: 'Bromo', I: 'Yodo' }[e]); }).join('') + '</div></div>';
    var POL = { 3: 'M12 4l9.5 16.5h-19z', 4: 'M4 5h16v16H4z', 5: 'M12 3l9.5 7-3.6 11.2H6.1L2.500 10z', 6: 'M12 2l9 5.5v11L12 24l-9-5.500v-11z' };
    var ico = function (n, benc) { return '<svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true"><path d="' + POL[n] + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>' + (benc ? '<circle cx="12" cy="13" r="4.6" fill="none" stroke="currentColor" stroke-width="1.8"/>' : '') + '</svg>'; };
    if (pz.cic || pz.benc) h += '<div class="grupo-p"><span>' + (pz.cic ? 'Empezar por un ciclo' : 'Anillo') + '</span><div>' +
      (pz.cic ? [3, 4, 5, 6].map(function (n) { return b('c' + n, 'c', ico(n), 'Empezar por un ciclo de ' + n + ' carbonos: ciclo' + Q.RAIZ[n] + 'ano'); }).join('') : '') +
      (pz.benc ? b('anillo', 'c', ico(6, true), 'Empezar por un anillo de benceno') : '') + '</div></div>';
    h += '<div class="utiles">' + b('quitar', 'util', 'Quitar', 'Quitar el átomo elegido y lo que cuelga de él') + b('vaciar', 'util', 'Vaciar', 'Empezar de nuevo') + b('deshacer', 'deshacer', '↶', 'Deshacer') + '</div>';
    $('paleta').innerHTML = h;
  }
  $('paleta').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !ej || ej.resuelto || ej.sentido !== 'formular') return;
    var B = ej.cons, p = b.dataset.p, ok = true;
    if (b.dataset.e) { ej.enl = +b.dataset.e; document.querySelectorAll('#p-enl button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); return; }
    if (B.sel < 0) B.sel = 0;
    if (p === 'C') { ok = B.masC(ej.enl); if (ok && ej.enl !== 1) { ej.enl = 1; pintarPaleta(); } }
    else if (p === 'r1' || p === 'r2') ok = B.rama(p === 'r1' ? 1 : 2);
    else if (p === 'O1') ok = B.grupo('O', 1);
    else if (p === 'O2') ok = B.grupo('O', 2);
    else if (p === 'N1') ok = B.grupo('N', 1);
    else if (p === 'Op') ok = B.puente('O');
    else if (p === 'Np') ok = B.puente('N');
    else if (p === 'N3') ok = B.grupo('N', 3);
    else if (p === 'quitar') { ok = B.quitar(); if (!ok) { aviso(B.anillo ? 'Los carbonos del anillo no se quitan: usa «Vaciar» para empezar de nuevo.' : 'Ese es el primer carbono: elige otro átomo o usa «Vaciar».'); return; } }
    else if (p === 'vaciar') B.vaciar(false);
    else if (p === 'deshacer') B.deshacer();
    else if (p === 'anillo' || /^c[3-6]$/.test(p)) {
      var tipo = p === 'anillo' ? true : +p.charAt(1), mismo = B.anillo && (B.ciclo || true) === tipo && B.m.a.length === (B.ciclo || 6), habia = B.m.a.length > 1;
      if (mismo) B.vaciar(false); else B.vaciar(tipo);
      if (habia && !mismo) { aviso('Se ha cambiado lo que había por ' + (tipo === true ? 'un anillo de benceno' : 'un ciclo de ' + tipo + ' carbonos') + '. Con ↶ vuelves atrás.', true); pintarCons(true); return; }
    }
    else ok = B.grupo(p, 1);
    if (!ok) { aviso('En ese átomo no cabe nada más: elige otro.'); return; }
    alTocarCons();
  });
  function aviso(t, suave) { banda('pista', suave ? 'i' : '!', suave ? 'Hecho' : 'Ahí no', [linea(t)]); $('banda').dataset.vivo = '1'; }
  $('lienzo').addEventListener('click', function (e) {
    if (!ej || ej.resuelto || ej.sentido !== 'formular') return;
    var B = ej.cons, a = e.target.closest('[data-a]'), b = e.target.closest('[data-b]'), mas = e.target.closest('[data-mas]');
    if (mas) { if (B.masC(ej.enl) && ej.enl !== 1) { ej.enl = 1; pintarPaleta(); } }
    else if (a) { B.sel = +a.dataset.a; B.nuevo = []; }
    else if (b) B.ciclar(+b.dataset.b);
    else return;
    alTocarCons();
  });
  $('lienzo').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target.closest('[data-a],[data-mas]'); if (!t) return;
    e.preventDefault(); e.stopPropagation(); t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    var s = $('lienzo').querySelector(t.dataset.mas ? '[data-mas]' : '[data-a="' + ej.cons.sel + '"]'); if (s) s.focus();
  });
  function alTocarCons() {
    if (/bad/.test($('cons').className)) { estadoRespuesta('', ''); accionesJuego(true); }
    pintarCons(true);
  }
  function descEnlaces(m, i) {
    var p = [], tot = 0;
    m.nb[i].forEach(function (x) {
      var e = m.a[x.j].e; tot += x.o;
      p.push(e === 'C' ? ['', 'un enlace con otro C (1)', 'un doble enlace (2)', 'un triple enlace (3)'][x.o] : e === 'O' ? (x.o === 2 ? 'el =O (2)' : 'el oxígeno (1)') : e === 'N' ? (x.o === 3 ? 'el ≡N (3)' : 'el nitrógeno (1)') : 'el ' + e + ' (1)');
    });
    return p.join(' + ') + ' = ' + tot;
  }
  function pintarCons(vivo) {
    var B = ej.cons, m = Q.prep(B.m), fijo = ej.resuelto;
    $('lienzo').innerHTML = B.svg({ H: G.verH, fijo: fijo, minW: movil() ? 350 : 760, minH: movil() ? 150 : 196, aria: 'Constructor: ' + plural(m.a.filter(function (a) { return a.e === 'C'; }).length, 'carbono', 'carbonos') });
    $('cons').classList.toggle('con-anillo', !!B.anillo);
    var sv = $('lienzo').firstChild;
    if (movil()) { var vb = sv.viewBox.baseVal; sv.style.width = vb.width > 620 ? Math.round(vb.width * .6) + 'px' : '100%'; sv.style.maxWidth = vb.width > 620 ? 'none' : '100%'; }
    var ex = Q.excesos(m), txt = OD.semiHTML(B), plano = txt.replace(/<[^>]+>/g, '');
    $('semi-f').innerHTML = txt; $('semi-f').classList.toggle('larga', plano.length > 30);
    $('semi-que').innerHTML = ex.length ? '<span class="mal">así no puede escribirse →</span>' : 'Se escribe sola:';
    $('ley-h').textContent = G.verH ? 'los H se ponen solos: cada C hace 4 enlaces' : 'H ocultos (se cambian en Ajustes)';
    var rc = fijo || ex.length ? '' : OD.reconoce(m);
    $('reconoce').hidden = !rc; $('reconoce').innerHTML = rc;
    if (fijo) return;
    var bd = $('banda');
    if (ex.length) {
      var i = ex[0], e = m.a[i].e, tot = 0; m.nb[i].forEach(function (x) { tot += x.o; });
      banda('bad', '!', (e === 'C' ? 'Ese carbono' : e === 'O' ? 'Ese oxígeno' : e === 'N' ? 'Ese nitrógeno' : 'Ese átomo') + ' tendría ' + tot + ' enlaces', [linea('Cuenta: ' + descEnlaces(m, i) + '. ' + (e === 'C' ? 'El carbono solo hace 4.' : e === 'O' ? 'El oxígeno solo hace 2.' : e === 'N' ? 'El nitrógeno solo hace 3.' : 'Un halógeno solo hace 1.') + ' Deshaz el último paso o cambia un enlace.', 'linea enlaces-c'), linea('Avisar no quita racha: solo cuenta lo que compruebas.', 'nota')]);
      bd.dataset.vivo = '1';
    } else if (vivo && bd.dataset.vivo) sinBanda();
  }

  // ---------- Nombrar: teclas rápidas ----------
  $('teclas-nom').innerHTML = ['-', ',', '1', '2', '3', '4', '5', '6'].map(function (t) { return '<button type="button" data-t="' + t + '">' + t + '</button>'; }).join('') + ['an', 'en', 'in', 'ol', 'al', 'ona', 'il'].map(function (t) { return '<button type="button" class="t" data-t="' + t + '">' + t + '</button>'; }).join('');
  $('teclas-nom').addEventListener('click', function (e) {
    var b = e.target.closest('[data-t]'); if (!b || ej.resuelto) return;
    var a = entrada.selectionStart == null ? entrada.value.length : entrada.selectionStart, z = entrada.selectionEnd == null ? a : entrada.selectionEnd;
    entrada.value = entrada.value.slice(0, a) + b.dataset.t + entrada.value.slice(z);
    var p = a + b.dataset.t.length; entrada.focus(); try { entrada.setSelectionRange(p, p); } catch (er) { /* nada */ }
    tocar();
  });
  entrada.addEventListener('input', tocar);
  entrada.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = $('b-principal'); if (b) b.click(); } });
  resp.addEventListener('click', function () { if (!entrada.readOnly) entrada.focus(); });
  document.addEventListener('keydown', function (e) {
    if (modo === 'clase' || modo === 'hoja' || $('ajustes').open || document.activeElement === entrada) return;
    if (ej && ej.sentido === 'formular' && !ej.resuelto && (e.key === 'Backspace' || ((e.ctrlKey || e.metaKey) && e.key === 'z'))) { e.preventDefault(); if (ej.cons.deshacer()) alTocarCons(); return; }
    if (e.key !== 'Enter') return;
    if (document.activeElement && /BUTTON|INPUT|A/.test(document.activeElement.tagName)) return;
    var b = $('b-principal'); if (b) { e.preventDefault(); b.click(); }
  });
  function tocar() {
    if (ej && !ej.resuelto && /bad/.test(resp.className)) { estadoRespuesta('', ''); accionesJuego(true); }
  }

  // ---------- Comprobar ----------
  function comprobar() {
    if (!ej || ej.resuelto) return;
    var f = ej.sentido === 'formular', I = ej.info, r, v = '';
    if (f) {
      if (ej.cons.m.a.length === 1 && I.mol.a.length > 1 && !ej.cons.anillo) { aviso('Todavía hay un solo carbono. Añade piezas hasta tener la molécula del nombre.'); return; }
      r = Q.corregirMolecula(I, ej.cons.m);
      if (r.valencia) return;
      ej.usuario = r.estado === 'bad' ? { tipo: 'mol', mol: Q.copia(ej.cons.m), nombre: r.nombreU } : null;
    } else {
      v = entrada.value.trim();
      if (!v) { if (resp.animate) resp.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 220 }); entrada.focus(); return; }
      r = Q.corregirNombre(I, v, { antiguaVerde: G.antigua });
      ej.usuario = r.usuario ? { tipo: 'nombre', cand: r.usuario, txt: Q.normalizar(v), otra: !!r.otra } : null;
    }
    var primera = ej.fallos === 0 && !ej.verSol;
    var notas = (r.notas || []).map(function (n) { return linea(n, 'nota'); }).join('');
    if (r.estado === 'ok' || r.estado === 'amb') {
      ej.resuelto = true;
      var suma = primera && !ej.pista && r.estado === 'ok';
      if (primera) marcarDominio(I.fam, r.estado === 'ok');
      if (suma) marcarRacha(true); else $('racha-mas').textContent = '';
      if (modo === 'reto') { R.hechas++; if (r.estado === 'ok') R.aciertos++; else R.fallos.push(ej); }
      if (r.estado === 'ok') {
        estadoRespuesta('ok', '✓');
        var extra = '';
        if (f) {
          var fila = ej.cons.fila();
          if (fila && !I.nm.anillo && fila.filter(function (a) { return ej.cons.m.a[a].e === 'C'; }).length < I.nm.ev.L) extra = linea('Es la misma molécula aunque la hayas dibujado doblada: la cadena principal (' + I.nm.ev.L + ' C) no es tu fila. Mírala en «Ver por qué».', 'nota');
        }
        var otros = I.nm.verdes.filter(function (n) { return n !== I.n && Q.sinTildes(n) !== Q.sinTildes(Q.normalizar(v)); });
        banda('ok', '✓', '¡Correcto!', [f ? linea('Has construido <b>' + I.n + '</b>.') : '', otros.length ? linea('También vale: <b>' + otros.join('</b> · <b>') + '</b>.') : '', I.nm.antiguas.length ? linea('En libros antiguos lo verás como «' + I.nm.antiguas[0] + '».', 'nota') : '', notas, extra,
          primera && ej.pista ? linea('Con pista no suma a la racha.', 'nota') : '']);
      } else {
        estadoRespuesta('amb', '≈');
        banda('amb', '≈', r.tit, [linea(r.linea), primera ? linea('Tu racha sigue en ' + G.racha + ', pero esta no suma.', 'curio') : '']);
      }
      if (f) pintarCons();
      despuesDeResolver();
    } else {
      ej.fallos++; ej.seguidos++;
      if (primera) { marcarRacha(false); marcarDominio(I.fam, false); aRepaso(I.n); }
      estadoRespuesta('bad', '✗');
      if (modo === 'reto') {
        ej.resuelto = true; R.hechas++; R.fallos.push(ej);
        banda('bad', '!', r.tit, [linea(r.linea), f ? '' : linea('La respuesta era <b>' + I.n + '</b>.')]);
        if (f) { pintarCons(); abrirPorque(); }
        acciones([btnSiguiente]);
      } else {
        banda('bad', '!', r.tit, [linea(r.linea)]);
        acciones([['Pista', 'sec', pista], ['Ver la solución', 'sec', verSolucion], f ? ['Seguir construyendo', 'pri', function () { estadoRespuesta('', ''); accionesJuego(true); }, true, 'b-principal'] : ['Intentar otra vez', 'pri', otraVez, true, 'b-principal']]);
        if (ej.seguidos >= 2 || (r.diag && !f)) abrirPorque();
      }
    }
    guardar();
  }
  function despuesDeResolver() {
    $('ayuda-cons').hidden = true; $('teclas-nom').hidden = true; entrada.readOnly = true;
    if (modo === 'reto') { acciones([btnSiguiente]); $('b-principal').focus({ preventScroll: true }); return; }
    acciones([['Ver por qué <span class="k">la cadena</span>', 'ver', function () { if ($('porque').hidden) abrirPorque(); else cerrarPorque(); }], btnSiguiente]);
    $('b-principal').focus({ preventScroll: true });
  }
  function otraVez() { estadoRespuesta('', ''); accionesJuego(true); entrada.focus(); entrada.select(); }
  function textoPistas(x) {
    var nm = x.info.nm, ev = nm.ev, P = [];
    if (x.sentido === 'formular') {
      if (nm.ciclo) {
        P.push('«ciclo' + Q.RAIZ[nm.ciclo] + '» es un anillo de <b>' + nm.ciclo + ' carbonos</b>. Empieza por la pieza del ciclo de ' + nm.ciclo + '.');
        if (nm.tipoCiclo === 'eno') P.push('«en»: toca un enlace del anillo para hacerlo doble. Sus dos carbonos son el 1 y el 2.');
        else if (nm.tipoCiclo !== 'ano') P.push((nm.tipoCiclo === 'ol' ? '«ol»: un –OH' : '«ona»: un =O') + ' en un carbono del anillo, que pasa a ser el 1.');
        if (ev.pref.length) P.push('Los números dicen en qué carbonos del anillo va cada rama' + (ev.pref.length > 1 ? ', contando seguido desde el 1.' : '.'));
        return P;
      }
      if (nm.anillo) { P.push('Empieza por el <b>anillo de benceno</b> (pieza «Anillo»)' + (nm.padreAnillo ? ' y cuelga de un carbono el grupo que da el nombre.' : '.')); if (ev.pref.length) P.push('Los números dicen en qué carbonos del anillo va cada grupo, contando desde el 1 hacia el lado más corto.'); return P; }
      P.push('«' + Q.RAIZ[ev.L] + '» dice que la cadena principal tiene <b>' + plural(ev.L, 'carbono', 'carbonos') + '</b>. Empieza por ahí.');
      var det = [];
      if (ev.dob.length) det.push('«en»: doble enlace que empieza en el C' + ev.dob.join(' y C'));
      if (ev.tri.length) det.push('«in»: triple enlace que empieza en el C' + ev.tri.join(' y C'));
      if (nm.princ && ev.nPrinc) det.push({ alcohol: '«ol»: un –OH', cetona: '«ona»: un =O', aldehido: '«al»: un =O en el C1', acido: '«oico»: =O y –OH en el C1', amina: '«amina»: un –NH₂', amida: '«amida»: =O y –NH₂ en el C1', nitrilo: '«nitrilo»: un ≡N en el C1', ester: '«oato de …ilo»: =O y –O– en el C1, y tras el O la cadena del final' }[nm.princ] + (ev.locP.length && !/C1/.test({ aldehido: 'C1', acido: 'C1', amida: 'C1', nitrilo: 'C1', ester: 'C1' }[nm.princ] || '') ? ' en el C' + ev.locP.join(' y C') : ''));
      if (det.length) P.push(det.join('. ') + '.');
      if (ev.pref.length) P.push('Delante van las ramas y grupos con su número: ' + ev.pref.map(function (p) { return '<b>' + p.n + '</b> en el ' + (p.loc === 'N' ? 'N' : 'C' + p.loc); }).join(', ') + '.');
    } else {
      Q.pasos(nm).forEach(function (t, i) { P.push(i < 2 ? t.split(' → ')[0] + '.' : 'Nombra lo que sobra con su número y ponlo delante' + (ev.pref.length > 1 ? ', por orden alfabético.' : '.')); });
      if (!ev.pref.length) P.pop();
    }
    return P;
  }
  function pista() {
    if (!ej || ej.resuelto) return;
    var P = textoPistas(ej);
    ej.pista = Math.min(P.length, ej.pista + 1);
    banda('pista', '?', 'Pista' + (P.length > 1 ? ' ' + ej.pista + ' de ' + P.length : ''), P.slice(0, ej.pista).map(function (t) { return linea(t); }));
    if (ej.sentido === 'nombrar') entrada.focus();
  }
  function verSolucion() {
    var I = ej.info;
    if (ej.fallos === 0) { marcarRacha(false); marcarDominio(I.fam, false); aRepaso(I.n); }
    ej.verSol = true; ej.resuelto = true;
    if (ej.sentido === 'formular') {
      if (!ej.usuario && ej.cons.m.a.length > 1 && !Q.iguales(ej.cons.m, I.mol)) { var nu = Q.nombrar(ej.cons.m); ej.usuario = { tipo: 'mol', mol: Q.copia(ej.cons.m), nombre: nu.nombre || null }; }
      ej.cons.cargar(I.mol, I.nm.cadena);
      estadoRespuesta('sol', ''); pintarCons();
      banda('sol', 'i', 'La solución', [linea('Así es <b>' + I.n + '</b>: ' + (I.nm.anillo ? 'el anillo es la cadena principal y lo demás cuelga de él.' : 'la cadena principal va en fila y lo demás cuelga de ella.')), linea('Volverá a salir dentro de unos ejercicios.', 'nota')]);
    } else {
      entrada.value = I.n; estadoRespuesta('sol', '');
      banda('sol', 'i', 'La solución', [linea('Se llama <b>' + I.n + '</b>.'), linea('Volverá a salir dentro de unos ejercicios.', 'nota')]);
    }
    $('ayuda-cons').hidden = true; $('teclas-nom').hidden = true; entrada.readOnly = true;
    acciones([btnSiguiente]);
    abrirPorque();
    guardar();
  }
  function siguiente() {
    G.n++;
    if (modo === 'reto') { if (R.i >= R.total) { guardar(); finReto(); return; } R.i++; }
    ej = elegir(modo !== 'reto');
    guardar();
    pintarEjercicio();
  }

  // ---------- Ver por qué ----------
  function ramasDe(mol, cadena, pref) {
    return (pref || []).filter(function (p) { return /il$/.test(p.n); }).map(function (p) { return { at: p.at, txt: p.n }; });
  }
  function reglaTxt(nm) {
    if (nm.ciclo) return nm.tipoCiclo === 'eno' ? 'En un ciclo, el anillo es la cadena principal y el doble enlace va entre el 1 y el 2.' : nm.padreAnillo ? 'El anillo es la cadena principal y el carbono del grupo es el 1.' : 'En un ciclo, el anillo es la cadena principal.';
    if (nm.anillo) return nm.padreAnillo ? 'El grupo unido al anillo da el nombre y su carbono es el 1.' : 'En el benceno, el anillo es la cadena principal.';
    var ev = nm.ev;
    if (nm.princ && ev.nPrinc) return 'La cadena principal es la más larga que lleva ' + Q.GRUPO_TXT[nm.princ] + '.';
    if (ev.dob.length || ev.tri.length) return 'La cadena principal es la más larga que lleva el ' + (ev.dob.length ? 'doble' : 'triple') + ' enlace.';
    return 'La cadena principal es la más larga, aunque esté doblada.';
  }
  function montaje(o) {
    // o: {titulo, nombre, clase, mol, cadena, fila, color, colorNum, ramas, geo, numeros}
    var vista = PQ.vista, cuerpo;
    if (vista === '3d' && o.geo) cuerpo = '<div class="dib"><canvas tabindex="0" role="img" aria-label="Modelo 3D de ' + esc(o.nombre || 'la molécula') + '. Arrastra o usa las flechas para girarlo."></canvas></div><div class="pie3d">Arrastra para girarlo</div>';
    else cuerpo = '<div class="dib">' + OD.estructura(o.mol, { vista: vista === 'esq' ? 'esq' : 'semi', oscuro: 1, fila: o.fila, cadena: o.cadena, color: o.color, colorNum: o.colorNum, ramas: o.ramas, fs: movil() ? 19 : 23, u: movil() ? 36 : 42, margen: 18, aria: o.titulo }) + '</div>' + (vista === '3d' ? '<div class="pie3d">El modelo 3D es el de la molécula de la pregunta</div>' : '');
    var d = document.createElement('div'); d.className = 'montaje';
    d.innerHTML = '<div class="cab"><span>' + o.titulo + '</span>' + (o.nombre ? '<b class="nom ' + o.clase + '">' + esc(o.nombre) + '</b>' : '') + '</div>' + cuerpo;
    if (vista === '3d' && o.geo) setTimeout(function () { OD.visor3D(d.querySelector('canvas'), o.mol, o.geo, { cadena: o.cadena, color: o.color, colorNum: o.colorNum, anillo: o.anillo }); }, 0);
    return d;
  }
  function contenidoPorQue(x) {
    var I = x.info, nm = I.nm, frag = document.createDocumentFragment(), U = x.usuario;
    var h = document.createElement('h2');
    h.innerHTML = 'Ver por qué <span>' + reglaTxt(nm) + '</span><span class="vistas" role="radiogroup" aria-label="Vista">' + [['semi', 'Semidesarrollada'], ['esq', 'Esquemática'], ['3d', '3D']].map(function (v) { return '<button type="button" role="radio" data-v="' + v[0] + '" aria-checked="' + (PQ.vista === v[0]) + '" class="' + (PQ.vista === v[0] ? 'on' : '') + '">' + v[1] + '</button>'; }).join('') + '</span>';
    frag.appendChild(h);
    var box = document.createElement('div'); box.className = 'montajes';
    var ROJO = { color: '#ff6b6b', colorNum: '#fff' }, ORO = { color: '#ffd84a', colorNum: '#3d2a00' };
    var fila = nm.anillo ? null : (x.sentido === 'nombrar' ? x.fila : OD.filaDe(I.mol, nm, false));
    if (U && U.tipo === 'nombre') {
      if (!U.otra) {
        var map = Q.iso(U.cand.mol, I.mol), cu = U.cand.cadena.map(function (a) { return map[a]; });
        var distinta = cu.join() !== nm.cadena.join();
        if (distinta) {
          var enCad = {}; cu.forEach(function (a) { enCad[a] = 1; });
          var ramasU = []; cu.forEach(function (a) { I.mol.nb[a].forEach(function (y) { if (enCad[y.j] || I.mol.a[y.j].e !== 'C') return; var k = 0, st = [y.j], vis = {}; vis[a] = 1; while (st.length) { var z = st.pop(); if (vis[z]) continue; vis[z] = 1; k++; I.mol.nb[z].forEach(function (w) { if (!vis[w.j] && !enCad[w.j]) st.push(w.j); }); } ramasU.push({ at: y.j, txt: ALQ[k] || 'rama' }); }); });
          box.appendChild(montaje({ titulo: nm.anillo ? 'Tu numeración' : 'Tu cadena · ' + cu.length + ' C', nombre: U.txt, clase: 'mal', mol: I.mol, cadena: cu, fila: fila, color: ROJO.color, colorNum: ROJO.colorNum, ramas: nm.anillo ? [] : ramasU, geo: I.geo, anillo: nm.anillo }));
        }
      } else {
        var nu = Q.nombrar(U.cand.mol);
        box.appendChild(montaje({ titulo: 'Lo que dice tu nombre', nombre: U.txt, clase: 'mal', mol: U.cand.mol, cadena: U.cand.cadena, fila: nu.anillo ? null : OD.filaDe(U.cand.mol, { cadena: U.cand.cadena }, false), color: ROJO.color, colorNum: ROJO.colorNum }));
      }
    } else if (U && U.tipo === 'mol') {
      var nu2 = Q.nombrar(U.mol);
      box.appendChild(montaje({ titulo: 'Lo que has construido', nombre: U.nombre || '', clase: 'mal', mol: U.mol, cadena: nu2.cadena || null, fila: nu2.cadena && !nu2.anillo ? OD.filaDe(U.mol, nu2, false) : null, color: ROJO.color, colorNum: ROJO.colorNum }));
    }
    box.appendChild(montaje({ titulo: nm.anillo ? 'Anillo numerado' : 'Cadena principal · ' + nm.ev.L + ' C', nombre: I.n, clase: 'bien', mol: I.mol, cadena: nm.cadena, fila: fila, color: ORO.color, colorNum: ORO.colorNum, ramas: ramasDe(I.mol, nm.cadena, nm.ev.pref), geo: I.geo, anillo: nm.anillo }));
    if (box.children.length === 1) box.className = 'montajes uno';
    frag.appendChild(box);
    var ps = Q.pasos(nm), pd = document.createElement('div'); pd.className = 'pasos' + (ps.length === 2 ? ' dos' : '');
    pd.innerHTML = ps.map(function (t, i) { return '<div class="paso"><i>' + (i + 1) + '</i><span>' + t + '</span></div>'; }).join('');
    frag.appendChild(pd);
    return frag;
  }
  function abrirPorque() {
    var p = $('porque');
    if (!PQ || PQ.ej !== ej) PQ = { ej: ej, vista: ej.sentido === 'nombrar' && ej.vista === 'esq' ? 'esq' : 'semi' };
    p.innerHTML = ''; p.appendChild(contenidoPorQue(ej));
    p.hidden = false;
    document.body.classList.add('con-porque');
    if (movil()) setTimeout(function () { p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 50);
  }
  $('porque').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (!b || !PQ) return; PQ.vista = b.dataset.v; abrirPorque(); var n = $('porque').querySelector('[data-v="' + PQ.vista + '"]'); if (n) n.focus(); });
  function cerrarPorque() { $('porque').hidden = true; document.body.classList.remove('con-porque'); }

  // ---------- Reto ----------
  var relojReto = null;
  function empezarReto() {
    R = { i: 1, total: 10, aciertos: 0, hechas: 0, fallos: [], t0: Date.now() };
    clearInterval(relojReto);
    relojReto = setInterval(function () { if (modo === 'reto' && R && !R.fin) contador(); }, 1000);
    ej = elegir(false);
    pintarEjercicio();
  }
  function finReto() {
    R.fin = true; clearInterval(relojReto);
    var t = Date.now() - R.t0, ms = G.mejorReto;
    var record = R.aciertos > 0 && (!ms || R.aciertos > ms.a || (R.aciertos === ms.a && t < ms.t));
    if (record) { G.mejorReto = { a: R.aciertos, t: t }; guardar(); }
    $('p-sentido').textContent = 'RETO'; $('p-fam').hidden = true; $('contador').textContent = '';
    $('enunciado').hidden = false; $('enunciado').className = 'enunciado'; $('enunciado').textContent = R.aciertos === 10 ? '¡Reto perfecto!' : 'Fin del reto';
    $('zona-formular').hidden = true; $('zona-nombrar').hidden = true; cerrarPorque();
    var lis = R.fallos.map(function (x) { return '<li><span>' + (x.sentido === 'formular' ? 'Formular' : 'Nombrar') + '</span><span>' + esc(x.info.n) + '</span></li>'; }).join('');
    $('banda').className = 'banda final-wrap'; $('banda').style.display = 'block';
    $('banda').innerHTML = '<div class="final"><div class="grande">' + R.aciertos + '<small> / ' + R.total + '</small></div>' +
      '<p>en ' + mmss(t) + (record ? ' · <b>¡tu mejor reto!</b>' : ms ? ' · tu mejor: ' + ms.a + '/10 en ' + mmss(ms.t) : '') + '</p>' +
      (lis ? '<p>Para repasar (saldrán en Practicar):</p><ul>' + lis + '</ul>' : '<p>Sin fallos. Prueba con otras familias.</p>') + '</div>';
    R.fallos.forEach(function (x) { aRepaso(x.info.n); }); guardar();
    acciones([['Volver a practicar', 'sec', function () { cambiarModo('practicar'); }], ['Otro reto →', 'pri', function () { $('banda').style.display = ''; empezarReto(); }, true, 'b-principal']]);
  }

  // ---------- Clase ----------
  var relojClase = null;
  function empezarClase(nuevo) {
    var nEq = C ? C.nEq : 4, eq = C && !nuevo ? C.eq : [];
    C = { n: 1, total: 10, nEq: nEq, eq: eq, destapado: false };
    for (var i = 0; i < 6; i++) if (C.eq[i] == null) C.eq[i] = 0;
    preguntaClase();
  }
  function preguntaClase() { C.ej = elegir(false); C.destapado = false; C.fin = false; pararReloj(); pintarClase(); }
  function pintarClase() {
    var x = C.ej, I = x.info, nm = I.nm, pg = $('c-pregunta'), f = x.sentido === 'formular';
    $('c-sentido').textContent = f ? 'FORMULA' : 'NOMBRA';
    $('c-fam').hidden = false; $('c-fam').textContent = FAM[I.fam].n;
    $('c-contador').textContent = 'Pregunta ' + C.n + ' de ' + C.total;
    if (f) { pg.className = 'formula-gigante nombre'; pg.textContent = I.n; }
    else { pg.className = 'estructura-clase'; pg.innerHTML = dibujoPregunta(x, { fs: 34, u: 58, zoom: 1.5, margen: 12 }); }
    var fila = nm.anillo ? null : (f ? OD.filaDe(I.mol, nm, false) : x.fila);
    var sol = f ? ['Semidesarrollada', OD.estructura(I.mol, { vista: 'semi', fila: fila, fs: 30, margen: 8, zoom: 1.2 })] : ['Nombre', esc(I.n)];
    $('c-nombres').innerHTML = '<div class="nombre-sol' + (C.destapado ? '' : ' tapado') + '"><small>' + sol[0] + '</small>' + (C.destapado ? (f ? sol[1] : '<span>' + sol[1] + '</span>') : '<span>? ? ?</span>') + '</div>' +
      (!f && C.destapado && nm.antiguas.length ? '<div class="nombre-sol" style="background:#fff1cc;color:#6e4200"><small>En libros antiguos</small><span>' + esc(nm.antiguas[0]) + '</span></div>' : '');
    var pq = $('porque-clase'); pq.innerHTML = '';
    if (!C.destapado) pq.innerHTML = '<h2>Por qué</h2><p class="espera">Se verá al destapar la respuesta.</p>';
    else {
      pq.innerHTML = '<h2>Por qué: la cadena principal</h2><div class="cuerpo-pq">' + OD.estructura(I.mol, { vista: x.vista === 'esq' && !f ? 'esq' : 'semi', oscuro: 1, fila: fila, cadena: nm.cadena, color: '#ffd84a', colorNum: '#3d2a00', ramas: ramasDe(I.mol, nm.cadena, nm.ev.pref), fs: 22, u: 40, margen: 16 }) +
        '<div class="pasos">' + Q.pasos(nm).map(function (t, i) { return '<div class="paso"><i>' + (i + 1) + '</i><span>' + t + '</span></div>'; }).join('') + '</div></div>';
    }
    $('c-destapar').textContent = C.destapado ? 'Ocultar' : 'Destapar';
    $('c-siguiente').textContent = 'Siguiente →';
    pintarEquipos();
  }
  function pintarEquipos() {
    $('eq-n').textContent = C.nEq;
    var h = '';
    for (var i = 0; i < C.nEq; i++) {
      h += '<div class="equipo" style="background:' + COLORES_EQ[i] + '"><span class="n">Equipo ' + (i + 1) + '</span><span class="p" aria-live="polite">' + C.eq[i] + '</span>' +
        '<button type="button" class="menos" data-eq="' + i + '" data-d="-1" aria-label="Quitar un punto al equipo ' + (i + 1) + '">−</button>' +
        '<button type="button" data-eq="' + i + '" data-d="1" aria-label="Un punto para el equipo ' + (i + 1) + '">+</button></div>';
    }
    $('equipos').innerHTML = h;
  }
  $('equipos').addEventListener('click', function (e) { var b = e.target.closest('[data-eq]'); if (!b) return; var i = +b.dataset.eq; C.eq[i] = Math.max(0, C.eq[i] + +b.dataset.d); pintarEquipos(); });
  $('eq-menos').onclick = function () { C.nEq = Math.max(2, C.nEq - 1); pintarEquipos(); };
  $('eq-mas').onclick = function () { C.nEq = Math.min(6, C.nEq + 1); pintarEquipos(); };
  $('c-destapar').onclick = function () { if (C.fin) return; C.destapado = !C.destapado; pintarClase(); };
  $('c-siguiente').onclick = function () {
    if (C.fin) { empezarClase(true); return; }
    if (C.n >= C.total) { finClase(); return; }
    C.n++; preguntaClase();
  };
  function finClase() {
    C.fin = true; pararReloj();
    var orden = C.eq.slice(0, C.nEq).map(function (p, i) { return [i + 1, p]; }).sort(function (a, b) { return b[1] - a[1]; });
    var max = orden[0][1], ganadores = orden.filter(function (o) { return o[1] === max; }).map(function (o) { return 'Equipo ' + o[0]; });
    $('c-sentido').textContent = 'FIN'; $('c-fam').hidden = true; $('c-contador').textContent = '';
    var pg = $('c-pregunta'); pg.className = 'formula-gigante nombre';
    pg.textContent = max === 0 ? 'Fin de la ronda' : (ganadores.length > 1 ? 'Empate: ' + ganadores.join(' y ') : '¡Gana el ' + ganadores[0] + '!');
    $('c-nombres').innerHTML = orden.map(function (o) { return '<div class="nombre-sol" style="background:' + COLORES_EQ[o[0] - 1] + ';color:#1d1838"><small>Equipo ' + o[0] + '</small><span>' + plural(o[1], 'punto', 'puntos') + '</span></div>'; }).join('');
    $('porque-clase').innerHTML = '<h2>Ronda terminada</h2><p class="espera">Pulsa «Otra ronda» para empezar de cero.</p>';
    $('c-siguiente').textContent = 'Otra ronda →';
  }
  function pararReloj() {
    clearInterval(relojClase); relojClase = null;
    $('c-reloj').classList.remove('fin');
    $('c-arco').setAttribute('stroke-dashoffset', 0); $('c-seg').textContent = '0:30';
    $('c-reloj-tit').textContent = 'Cuenta atrás'; $('c-reloj-sub').textContent = 'Pulsa para empezar 30 s';
  }
  $('c-reloj').onclick = function () {
    if (relojClase) { pararReloj(); return; }
    var t0 = Date.now(), dur = 30000;
    $('c-reloj-tit').textContent = 'Pensad…'; $('c-reloj-sub').textContent = 'Pulsa para parar';
    relojClase = setInterval(function () {
      var r = Math.max(0, dur - (Date.now() - t0));
      $('c-arco').setAttribute('stroke-dashoffset', 238.8 * (1 - r / dur));
      $('c-seg').textContent = '0:' + String(Math.ceil(r / 1000)).padStart(2, '0');
      if (r <= 0) { clearInterval(relojClase); relojClase = null; $('c-reloj').classList.add('fin'); $('c-reloj-tit').textContent = '¡Tiempo!'; $('c-reloj-sub').textContent = 'Pulsa para reiniciar'; }
    }, 200);
  };
  document.addEventListener('keydown', function (e) {
    if (modo !== 'clase' || $('ajustes').open) return;
    if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('c-destapar').click(); }
    else if (e.key === 'ArrowRight') $('c-siguiente').click();
    else if (/^[1-6]$/.test(e.key) && +e.key <= C.nEq) { C.eq[+e.key - 1]++; pintarEquipos(); }
  });

  // ---------- Modos ----------
  function cambiarModo(m) {
    modo = m;
    document.querySelectorAll('.pestanas button').forEach(function (b) { var on = b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('vista-practica').hidden = m === 'clase';
    document.body.classList.toggle('en-hoja', m === 'hoja');
    $('hoja-vista').hidden = m !== 'hoja';
    $('vista-clase').hidden = m !== 'clase';
    document.body.classList.toggle('en-clase', m === 'clase');
    $('banda').style.display = '';
    if (m !== 'reto') { clearInterval(relojReto); R = null; }
    if (m !== 'clase' && relojClase) pararReloj();
    reiniciarModo();
  }
  function reiniciarModo() {
    if (modo === 'practicar') { ej = elegir(true); pintarEjercicio(); }
    else if (modo === 'reto') { $('banda').style.display = ''; empezarReto(); }
    else if (modo === 'hoja') { if (window.ORG_HOJA) window.ORG_HOJA.pintar(); }
    else empezarClase(false);
  }
  document.querySelectorAll('.pestanas button').forEach(function (b) { b.onclick = function () { cambiarModo(b.dataset.m); }; });

  function famParam() { return G.familias.length === FAMILIAS.length ? 'todas' : FAMILIAS.filter(function (f) { return G.familias.indexOf(f.id) >= 0; }).map(function (f) { return f.id; }).join(','); }
  // ---------- Ajustes ----------
  var dlg = $('ajustes');
  function enlaceClase() {
    var u = location.origin + location.pathname + '?familias=' + famParam() + '&sentido=' + G.sentido + (G.ramas ? '' : '&ramas=0') + (G.esq ? '&esq=1' : '') + (G.antigua ? '&antigua=1' : '') + (G.verH ? '' : '&h=0');
    return location.protocol === 'file:' ? 'https://…/organica.html?' + u.split('?')[1] : u;
  }
  $('btn-ajustes').onclick = function () {
    $('aj-antigua').checked = G.antigua; $('aj-h').checked = G.verH;
    $('aj-enlace').value = enlaceClase();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  };
  $('aj-antigua').onchange = function () { G.antigua = this.checked; guardar(); $('aj-enlace').value = enlaceClase(); };
  $('aj-h').onchange = function () { G.verH = this.checked; guardar(); $('aj-enlace').value = enlaceClase(); if (ej && ej.sentido === 'formular' && modo !== 'clase') pintarCons(); };
  $('aj-copiar').onclick = function () {
    var b = this, v = $('aj-enlace').value;
    var hecho = function () { b.textContent = '¡Copiado!'; setTimeout(function () { b.textContent = 'Copiar'; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(hecho, function () { $('aj-enlace').select(); });
    else { $('aj-enlace').select(); document.execCommand('copy'); hecho(); }
  };
  $('aj-borrar').onclick = function () {
    var b = this;
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = 'Pulsa otra vez para borrarlo'; return; }
    G.racha = 0; G.mejor = 0; G.dom = {}; G.repaso = []; G.n = 1; G.mejorReto = null;
    guardar(); pintarLado(); contador(); b.dataset.seguro = ''; b.textContent = 'Borrado';
    setTimeout(function () { b.textContent = 'Borrar mi progreso'; }, 1600);
  };
  var anchoPrevio = window.innerWidth;
  window.addEventListener('resize', function () {
    if ((anchoPrevio <= 760) === (window.innerWidth <= 760)) return;
    anchoPrevio = window.innerWidth;
    if (modo !== 'clase' && ej && !R) { if (ej.sentido === 'formular') pintarCons(); else $('estructura').innerHTML = '<span class="rotulo">¿Cómo se llama?</span>' + dibujoPregunta(ej); }
  });

  // ---------- Arranque ----------
  pintarLado();
  window.__org = { get ej() { return ej; }, get modo() { return modo; }, G: G, q: q, info: info, pool: pool, FAM: FAM, FAMILIAS: FAMILIAS, famParam: famParam, deCurso: deCurso, guardar: guardar, esc: esc };
  var m0 = /^(reto|clase|hoja)$/.test(q.get('modo') || '') ? q.get('modo') : 'practicar';
  window.__org.arrancar = function () { cambiarModo((m0 === 'clase' || m0 === 'hoja') && movil() ? 'practicar' : m0); };
  if (m0 !== 'hoja') window.__org.arrancar();
})();
