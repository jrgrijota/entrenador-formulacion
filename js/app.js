// Interfaz del Entrenador de formulación: Practicar, Reto y Clase.
(function () {
  'use strict';
  var D = window.DATOS, M = window.MOTOR, P = window.PIEZAS, E = D.ELEMENTOS;
  var $ = function (id) { return document.getElementById(id); };
  var tactil = window.matchMedia('(pointer: coarse)').matches;
  var CLAVE = 'entrenador-formulacion-v1';
  var INFO = D.COMPUESTOS.map(M.analizar);
  var FAM = {}; D.FAMILIAS.forEach(function (f) { FAM[f.id] = f.n; });
  var COLORES_EQ = ['#ff9f8a', '#ffd36b', '#7fe3bd', '#c3b5ff', '#8fd3ff', '#ffb3de'];

  // ---------- Estado guardado ----------
  var G = { racha: 0, mejor: 0, dom: {}, repaso: [], n: 1, sentido: 'formular', familias: ['oxidos', 'peroxidos', 'hidrurosM', 'hidrogenoNM', 'sales'], antigua: false, mejorReto: null };
  try { var g = JSON.parse(localStorage.getItem(CLAVE)); if (g) for (var k in g) G[k] = g[k]; } catch (e) { /* sin almacenamiento */ }
  var q = new URLSearchParams(location.search);
  if (q.get('familias')) {
    var fs = q.get('familias').split(',').filter(function (f) { return FAM[f]; });
    if (fs.length) G.familias = fs;
  }
  if (/^(formular|nombrar|ambos)$/.test(q.get('sentido') || '')) G.sentido = q.get('sentido');
  if (q.get('antigua')) G.antigua = q.get('antigua') === '1';
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch (e) { /* nada */ } }

  var modo = 'practicar', ej = null, recientes = [], R = null, C = null;

  // ---------- Utilidades ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function azar(a) { return a[Math.floor(Math.random() * a.length)]; }
  function plural(n, s, p) { return n + ' ' + (n === 1 ? s : p); }
  function mmss(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function norm(s) { return M.sinTildes(String(s).toLowerCase().replace(/\s+/g, ' ').trim()); }
  function etiquetaNombre(n) { return n.tipo === 'prefijos' ? 'con prefijos' : n.tipo === 'especial' ? n.t.toLowerCase() : n.t === 'Nombre' ? '' : n.t.replace(' (Stock)', '').toLowerCase(); }

  // ---------- Elegir ejercicio ----------
  function pool() { return INFO.filter(function (i) { return G.familias.indexOf(i.fam) >= 0; }); }
  var forzado = q.get('ej');
  function elegir(conRepaso) {
    var lista = pool(), info = null;
    if (forzado) { // enlace a un compuesto concreto: ?ej=Fe2O3 (y opcionalmente &tipo=prefijos|stock)
      info = INFO.filter(function (x) { return x.f === forzado; })[0] || null;
      forzado = null;
    }
    if (conRepaso) {
      for (var i = 0; i < G.repaso.length; i++) {
        var r = G.repaso[i];
        if (r.en <= G.n && lista.some(function (x) { return x.f === r.f; })) {
          info = lista.filter(function (x) { return x.f === r.f; })[0];
          G.repaso.splice(i, 1);
          break;
        }
      }
    }
    if (!info) {
      var lim = Math.min(12, lista.length - 1);
      var libres = lista.filter(function (x) { return recientes.slice(-lim).indexOf(x.f) < 0; });
      info = azar(libres.length ? libres : lista);
    }
    recientes.push(info.f); if (recientes.length > 30) recientes.shift();
    var sentido = G.sentido === 'ambos' ? azar(['formular', 'nombrar']) : G.sentido;
    var x = { info: info, sentido: sentido, fallos: 0, seguidos: 0, resuelto: false, pista: false, verSol: false };
    if (sentido === 'formular') {
      var cand = [];
      info.nombres.forEach(function (n) { cand.push(n); if (n.tipo !== 'especial') cand.push(n); });
      var n = azar(cand), tq = q.get('tipo');
      if (tq && recientes.length === 1) n = cand.filter(function (c) { return c.tipo === tq; })[0] || n;
      x.tipo = n.tipo; x.enunciado = n.n;
    } else x.tipo = 'formula';
    return x;
  }

  // ---------- Barra lateral ----------
  function pintarLado() {
    var box = $('familias'); box.innerHTML = '';
    D.FAMILIAS.forEach(function (f) {
      var on = G.familias.indexOf(f.id) >= 0, dom = G.dom[f.id] || [];
      var ult = dom.slice(-5), aciertos = ult.filter(Boolean).length;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'familia' + (on ? '' : ' off') + (ult.length === 5 && aciertos === 5 ? ' domina' : '');
      b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', on);
      b.setAttribute('aria-label', f.n + ': ' + aciertos + ' de los últimos 5 a la primera');
      var cuadros = ''; for (var i = 0; i < 5; i++) cuadros += '<i' + (i < aciertos ? ' class="si"' : '') + '></i>';
      b.innerHTML = '<span class="check" aria-hidden="true">✓</span><span class="nombre">' + f.n + '</span><span class="dominio" aria-hidden="true">' + cuadros + '</span>';
      b.onclick = function () {
        var i = G.familias.indexOf(f.id);
        if (i >= 0) { if (G.familias.length === 1) return; G.familias.splice(i, 1); } else G.familias.push(f.id);
        guardar(); pintarLado(); pintarTeclado(); reiniciarModo();
      };
      box.appendChild(b);
    });
    document.querySelectorAll('#carril button').forEach(function (b) {
      b.setAttribute('aria-checked', b.dataset.s === G.sentido);
    });
    $('racha').textContent = G.racha; $('racha-chip-n').textContent = G.racha; $('mejor').textContent = G.mejor;
  }
  document.querySelectorAll('#carril button').forEach(function (b) {
    b.onclick = function () { G.sentido = b.dataset.s; guardar(); pintarLado(); reiniciarModo(); };
  });
  function marcarRacha(acierto) {
    if (acierto) { G.racha++; if (G.racha > G.mejor) G.mejor = G.racha; }
    else G.racha = 0;
    $('racha-mas').textContent = acierto ? '+1' : '';
    pintarLado();
  }
  function marcarDominio(fam, bien) { (G.dom[fam] = G.dom[fam] || []).push(bien ? 1 : 0); if (G.dom[fam].length > 10) G.dom[fam].shift(); }
  function aRepaso(f) {
    G.repaso = G.repaso.filter(function (r) { return r.f !== f; });
    G.repaso.push({ f: f, en: G.n + 3 + Math.floor(Math.random() * 3) });
  }

  // ---------- Tarjeta ----------
  var entrada = $('entrada'), resp = $('respuesta');
  function pintarEntrada() {
    if (!ej || ej.sentido !== 'formular') return;
    var v = entrada.value, h = '';
    for (var i = 0; i < v.length; i++) { var c = v[i]; h += /\d/.test(c) ? '<sub>' + c + '</sub>' : esc(c); }
    $('ayuda').hidden = !!v || !/^respuesta( |$)/.test(resp.className) || /ok|bad|amb|sol/.test(resp.className);
    $('formula').innerHTML = v ? h + '<span class="caret"></span>' : '<span class="caret"></span><span class="vacia">' + (tactil ? 'Usa el teclado de abajo' : 'Escribe la fórmula') + '</span>';
  }
  function estadoRespuesta(cl, sello) {
    resp.className = 'respuesta' + (ej && ej.sentido === 'nombrar' ? ' texto' : '') + (cl ? ' ' + cl : '');
    var s = resp.querySelector('.sello-estado'); if (s) s.remove();
    if (sello) resp.insertAdjacentHTML('beforeend', '<span class="sello-estado" aria-hidden="true">' + sello + '</span>');
  }
  function banda(cl, ic, tit, lineas) {
    var b = $('banda');
    b.className = 'banda ' + cl;
    b.innerHTML = '<span class="ic" aria-hidden="true">' + ic + '</span><div class="txt"><span class="tit">' + tit + '</span>' + (lineas || []).filter(Boolean).join('') + '</div>';
  }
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
  var btnComprobar = ['Comprobar<span class="tecla-k">⏎</span>', 'pri', comprobar, true, 'b-principal'];

  function pintarEjercicio() {
    var x = ej, enun = $('enunciado');
    $('tarjeta').classList.remove('acabado');
    $('p-sentido').textContent = x.sentido === 'formular' ? 'FORMULA' : 'NOMBRA';
    $('p-sentido').className = 'pildora' + (modo === 'reto' ? ' reto' : '');
    $('p-fam').hidden = false;
    $('p-fam').textContent = FAM[x.info.fam];
    contador();
    if (x.sentido === 'formular') { enun.className = 'enunciado'; enun.textContent = x.enunciado; }
    else { enun.className = 'enunciado es-formula'; enun.innerHTML = M.formulaHTML(x.info.atomos); enun.setAttribute('aria-label', 'Nombra ' + M.formulaTxt(x.info.atomos)); }
    if (x.sentido === 'formular') enun.removeAttribute('aria-label');
    resp.hidden = false;
    entrada.value = '';
    var f = x.sentido === 'formular';
    entrada.readOnly = f && tactil;
    entrada.setAttribute('inputmode', f && tactil ? 'none' : 'text');
    entrada.placeholder = f ? '' : 'Escribe el nombre';
    $('entrada-lbl').textContent = f ? 'Fórmula de ' + x.enunciado : 'Nombre del compuesto';
    $('ayuda').innerHTML = f ? 'Escribe Fe2O3:<br>los números bajan solos' : '';
    estadoRespuesta('', '');
    pintarEntrada();
    $('banda').className = 'banda'; $('banda').innerHTML = '';
    $('teclado').hidden = !(f && tactil);
    cerrarPorque();
    acciones(modo === 'reto' ? [btnComprobar] : [['Pista', 'sec', pista], btnComprobar]);
    if (!tactil || !f) entrada.focus({ preventScroll: true });
  }
  function contador() {
    if (modo === 'reto' && R) $('contador').textContent = 'Pregunta ' + R.i + ' de ' + R.total + ' · ' + mmss(Date.now() - R.t0);
    else $('contador').textContent = 'Ejercicio ' + G.n;
  }

  entrada.addEventListener('input', function () {
    if (ej && ej.sentido === 'formular') {
      var limpio = entrada.value.replace(/[^A-Za-z0-9₀-₉]/g, '');
      if (limpio !== entrada.value) entrada.value = limpio;
    }
    tocar();
  });
  function alFinal() { if (ej && ej.sentido === 'formular') { var l = entrada.value.length; try { entrada.setSelectionRange(l, l); } catch (e) { /* nada */ } } }
  entrada.addEventListener('click', alFinal);
  entrada.addEventListener('keyup', alFinal);
  entrada.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); var b = $('b-principal'); if (b) b.click(); }
  });
  resp.addEventListener('click', function () { if (!entrada.readOnly) entrada.focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || modo === 'clase' || document.activeElement === entrada) return;
    if (document.activeElement && /BUTTON|INPUT|A/.test(document.activeElement.tagName)) return;
    var b = $('b-principal'); if (b) { e.preventDefault(); b.click(); }
  });
  // Al volver a escribir tras un fallo, la caja vuelve a su estado normal.
  function tocar() {
    pintarEntrada();
    if (ej && !ej.resuelto && /bad/.test(resp.className)) {
      estadoRespuesta('', '');
      acciones(modo === 'reto' ? [btnComprobar] : [['Pista', 'sec', pista], ['Ver la solución', 'sec', verSolucion], btnComprobar]);
    }
  }

  function otrosNombres(usado) {
    var u = norm(usado || '');
    return ej.info.nombres.filter(function (n) { return norm(n.n) !== u; }).slice(0, 2)
      .map(function (n) { var e = etiquetaNombre(n); return '<b>' + n.n + '</b>' + (e ? ' (' + e + ')' : ''); }).join(' · ');
  }

  function comprobar() {
    if (!ej || ej.resuelto) return;
    var v = entrada.value.trim();
    if (!v) { resp.animate && resp.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 220 }); if (!entrada.readOnly) entrada.focus(); return; }
    var op = { antiguaVerde: G.antigua };
    var r = ej.sentido === 'formular' ? M.corregirFormula(ej.info, v, ej.tipo, op) : M.corregirNombre(ej.info, v, op);
    var primera = ej.fallos === 0 && !ej.verSol;
    var curio = ej.info.c ? linea('◆ ' + ej.info.c, 'curio') : '';
    var notas = (r.notas || []).map(function (n) { return linea(n, 'nota'); }).join('');
    if (r.estado === 'ok' || r.estado === 'amb') {
      ej.resuelto = true;
      var suma = primera && !ej.pista && r.estado === 'ok';
      if (primera) marcarDominio(ej.info.fam, r.estado === 'ok');
      if (suma) marcarRacha(true); else $('racha-mas').textContent = '';
      if (modo === 'reto') { R.hechas++; if (r.estado === 'ok') R.aciertos++; else R.fallos.push(ej); }
      if (r.estado === 'ok') {
        estadoRespuesta('ok', '✓');
        var otros = otrosNombres(ej.sentido === 'formular' ? ej.enunciado : v);
        banda('ok', '✓', '¡Correcto!', [otros ? linea((ej.sentido === 'formular' ? 'Se llama también: ' : 'También vale: ') + otros) : '', notas,
          primera && ej.pista ? linea('Con pista no suma a la racha.', 'nota') : '', curio]);
      } else {
        estadoRespuesta('amb', '≈');
        banda('amb', '≈', r.tit, [linea(r.linea), primera ? linea('Tu racha sigue en ' + G.racha + ', pero esta no suma.', 'curio') : '']);
      }
      despuesDeResolver(r.estado === 'ok');
    } else {
      ej.fallos++; ej.seguidos++;
      if (primera) { marcarRacha(false); marcarDominio(ej.info.fam, false); aRepaso(ej.info.f); }
      estadoRespuesta('bad', '✗');
      if (modo === 'reto') {
        ej.resuelto = true; R.hechas++; R.fallos.push(ej);
        banda('bad', '!', r.tit, [linea(r.linea), linea('La respuesta era <b>' + solucionTxt() + '</b>.')]);
        acciones([['Siguiente →<span class="tecla-k">⏎</span>', 'pri', siguiente, true, 'b-principal']]);
      } else {
        banda('bad', '!', r.tit, [linea(r.linea)]);
        acciones([['Pista', 'sec', pista], ['Ver la solución', 'sec', verSolucion], ['Intentar otra vez', 'pri', otraVez, true, 'b-principal']]);
        if (ej.seguidos >= 2) abrirPorque(r.usuario);
      }
    }
    guardar();
  }
  function solucionTxt() {
    return ej.sentido === 'formular' ? M.formulaHTML(ej.info.atomos) : ej.info.nombres.map(function (n) { return n.n; }).join('</b> o <b>');
  }
  function despuesDeResolver() {
    $('teclado').hidden = true;
    if (modo === 'reto') { acciones([['Siguiente →<span class="tecla-k">⏎</span>', 'pri', siguiente, true, 'b-principal']]); return; }
    var k = ej.info.cargas ? '<span class="k">las cargas</span>' : '';
    acciones([['Ver por qué ' + k, 'ver', function () { if ($('porque').hidden) abrirPorque(null); else cerrarPorque(); }], ['Siguiente →<span class="tecla-k">⏎</span>', 'pri', siguiente, true, 'b-principal']]);
    $('b-principal').focus({ preventScroll: true });
  }
  function otraVez() {
    estadoRespuesta('', ''); ej.seguidos = ej.seguidos; // se mantiene la cuenta de fallos seguidos
    acciones([['Pista', 'sec', pista], ['Ver la solución', 'sec', verSolucion], btnComprobar]);
    if (!entrada.readOnly) { entrada.focus(); if (ej.sentido === 'nombrar') entrada.select(); }
  }
  function pista() {
    if (!ej || ej.resuelto) return;
    ej.pista = true;
    banda('pista', '?', 'Pista', [linea(M.pista(ej.info, ej))]);
    if (!entrada.readOnly) entrada.focus();
  }
  function verSolucion() {
    if (ej.fallos === 0) { marcarRacha(false); marcarDominio(ej.info.fam, false); aRepaso(ej.info.f); }
    ej.verSol = true; ej.resuelto = true;
    var usuario = ej.sentido === 'formular' ? M.leerFormula(entrada.value).atomos : null;
    if (ej.sentido === 'formular') { entrada.value = ej.info.f; pintarEntrada(); }
    else entrada.value = ej.info.nombres[0].n;
    estadoRespuesta('sol', '');
    $('teclado').hidden = true;
    var l = ej.sentido === 'formular' ? 'Se escribe <b>' + M.formulaHTML(ej.info.atomos) + '</b>.' : 'Vale cualquiera de estos: <b>' + solucionTxt() + '</b>.';
    banda('sol', 'i', 'La solución', [linea(l), linea('Volverá a salir dentro de unos ejercicios.', 'nota')]);
    acciones([['Siguiente →<span class="tecla-k">⏎</span>', 'pri', siguiente, true, 'b-principal']]);
    abrirPorque(usuario);
    guardar();
  }
  function siguiente() {
    G.n++;
    if (modo === 'reto') {
      if (R.i >= R.total) { guardar(); finReto(); return; }
      R.i++;
    }
    ej = elegir(modo !== 'reto');
    guardar();
    pintarEjercicio();
  }

  // ---------- Ver por qué ----------
  function montajeDe(info, ca, aa, titulo, fHTML) {
    var catU = info.hg2 ? ca / 2 : ca, anU = info.per ? aa / 2 : aa;
    if (catU % 1 || anU % 1 || catU * info.catQ > 16 || anU * -info.anQ > 16) return null;
    var div = document.createElement('div');
    div.className = 'montaje';
    div.innerHTML = '<div class="cab">' + titulo + ' <b>' + fHTML + '</b></div>';
    var pos = catU * info.catQ, neg = -anU * info.anQ, tot = pos - neg;
    var aria = plural(catU, 'pieza', 'piezas') + ' de ' + E[info.cat].n + ' sobre ' + plural(anU, 'pieza', 'piezas') + ' de ' + (info.per ? 'peróxido' : E[info.an].an) + (tot === 0 ? ': encajan' : ': no encajan');
    div.appendChild(P.montaje({
      W: 380, uMax: 62, hMax: 62, aria: aria,
      cat: { ion: { s: info.hg2 ? 'Hg' : info.cat, sub: info.hg2 ? '2' : '', q: M.cargaTxt(info.catQ) }, n: info.catQ, k: catU },
      an: { ion: { s: info.per ? 'O' : info.an, sub: info.per ? '2' : '', q: M.cargaTxt(info.anQ) }, n: -info.anQ, k: anU }
    }));
    var txt = '+' + pos + ' − ' + neg + ' = ' + (tot === 0 ? '0 · encaja' : (tot > 0 ? '+' + tot : '−' + (-tot)) + ' · ' +
      (tot < 0 ? (tot === -1 ? 'queda 1 hueco' : 'quedan ' + (-tot) + ' huecos') : (tot === 1 ? 'sobra 1 saliente' : 'sobran ' + tot + ' salientes')));
    div.insertAdjacentHTML('beforeend', '<div class="suma ' + (tot === 0 ? 'bien' : 'mal') + '">' + txt + '</div>');
    return div;
  }
  function contenidoPorQue(info, usuario, compacto) {
    var x = M.porQue(info), frag = document.createElement('div');
    var sub = '';
    if (info.cargas) {
      var ns = info.catQ, nh = -info.anQ;
      sub = 'Cada carga es una muesca: ' + M.ionCat(info) + ' tiene ' + plural(ns, 'saliente', 'salientes') + ' y ' + M.ionAn(info) + ', ' + plural(nh, 'hueco', 'huecos') + '.';
    }
    if (!compacto) frag.insertAdjacentHTML('beforeend', '<h2>Ver por qué' + (sub ? ' <span>' + sub + '</span>' : '') + (info.cargas ? '<em class="modelo">Modelo para contar cargas</em>' : '') + '</h2>');
    var verLee = x.lee.length && (!info.cargas || (ej && (ej.tipo === 'prefijos' || ej.sentido === 'nombrar')) || compacto);
    if (verLee) frag.insertAdjacentHTML('beforeend', '<div class="lee">' + x.lee.map(function (l) {
      var p = l.sig.split(' ');
      return '<span>' + l.txt + ' → <b>' + p[0] + ' ' + p[1] + '</b></span>';
    }).join('') + '</div>');
    if (info.cargas) {
      var box = document.createElement('div'); box.className = 'montajes';
      if (usuario && usuario.length === 2 && usuario[0][0] === info.cat && usuario[1][0] === info.an && !M.iguales(usuario, info.atomos)) {
        var mu = montajeDe(info, usuario[0][1], usuario[1][1], 'Tu fórmula', M.formulaHTML(usuario));
        if (mu) box.appendChild(mu);
      }
      var mb = montajeDe(info, info.a, info.b, box.children.length ? 'Carga cero' : 'Así encaja', M.formulaHTML(info.atomos));
      if (mb) box.appendChild(mb);
      if (box.children.length) frag.appendChild(box);
    }
    frag.insertAdjacentHTML('beforeend', '<div class="clave">' + x.clave + '</div>');
    return frag;
  }
  function abrirPorque(usuario) {
    var p = $('porque');
    p.innerHTML = '';
    p.appendChild(contenidoPorQue(ej.info, usuario));
    p.hidden = false;
    document.body.classList.add('con-porque');
    if (window.innerWidth <= 760) setTimeout(function () { p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 50);
  }
  function cerrarPorque() { $('porque').hidden = true; document.body.classList.remove('con-porque'); }

  // ---------- Teclado propio ----------
  var RELLENO = ['H', 'Na', 'K', 'Ca', 'Mg', 'Al', 'Fe', 'Cu', 'Zn', 'Pb', 'Ag', 'O', 'S', 'N', 'C', 'Cl', 'Br', 'I'];
  function pintarTeclado() {
    var cuenta = {};
    pool().forEach(function (i) { [i.cat, i.an].forEach(function (s) { cuenta[s] = (cuenta[s] || 0) + 1; }); });
    var lista = Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a]; }).slice(0, 17);
    RELLENO.forEach(function (s) { if (lista.length < 17 && lista.indexOf(s) < 0) lista.push(s); });
    var esCat = function (s) { return E[s].metal || s === 'H'; };
    var orden = Object.keys(E);
    lista.sort(function (a, b) { return (esCat(b) - esCat(a)) || orden.indexOf(a) - orden.indexOf(b); });
    var h = lista.map(function (s) { return '<button type="button" class="tecla ' + (esCat(s) ? 'cat' : 'ani') + '" data-t="' + s + '">' + s + '</button>'; }).join('');
    $('teclas-el').innerHTML = h + '<button type="button" class="tecla mas" data-t="tabla">Tabla</button>';
    var n = ''; for (var i = 2; i <= 7; i++) n += '<button type="button" class="tecla num" data-t="' + i + '">' + i + '</button>';
    $('teclas-num').innerHTML = n + '<button type="button" class="tecla mas" data-t="borrar" aria-label="Borrar">⌫</button>';
  }
  function teclear(t) {
    if (!ej || ej.resuelto) return;
    if (t === 'tabla') { abrirTabla(); return; }
    if (t === 'borrar') entrada.value = entrada.value.slice(0, -1);
    else entrada.value += t;
    tocar();
  }
  $('teclado').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) teclear(b.dataset.t); });
  function abrirTabla() {
    var r = $('rejilla-tabla');
    if (!r.children.length) {
      var NO_METAL = { H: 1, He: 1, B: 1, C: 1, N: 1, O: 1, F: 1, Ne: 1, Si: 1, P: 1, S: 1, Cl: 1, Ar: 1, As: 1, Se: 1, Br: 1, Kr: 1, Te: 1, I: 1, Xe: 1, At: 1, Rn: 1, Ge: 1, Sb: 1 };
      D.TABLA.forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = t[0]; b.dataset.t = t[0];
        b.className = NO_METAL[t[0]] ? '' : 'metal';
        b.style.gridRow = t[1]; b.style.gridColumn = t[2];
        r.appendChild(b);
      });
      r.addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) { cerrarTabla(); teclear(b.dataset.t); } });
    }
    $('capa-tabla').hidden = false;
    $('cerrar-tabla').focus();
  }
  function cerrarTabla() { $('capa-tabla').hidden = true; }
  $('cerrar-tabla').onclick = cerrarTabla;
  $('capa-tabla').addEventListener('click', function (e) { if (e.target === this) cerrarTabla(); });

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
    $('enunciado').className = 'enunciado'; $('enunciado').textContent = R.aciertos === 10 ? '¡Reto perfecto!' : 'Fin del reto';
    resp.hidden = true; $('teclado').hidden = true; cerrarPorque();
    var lis = R.fallos.map(function (x) {
      var preg = x.sentido === 'formular' ? esc(x.enunciado) : M.formulaHTML(x.info.atomos);
      var sol = x.sentido === 'formular' ? M.formulaHTML(x.info.atomos) : x.info.nombres[0].n;
      return '<li><span>' + preg + '</span><span>' + sol + '</span></li>';
    }).join('');
    $('banda').className = 'banda final-wrap'; $('banda').style.display = 'block';
    $('banda').innerHTML = '<div class="final"><div class="grande">' + R.aciertos + '<small> / ' + R.total + '</small></div>' +
      '<p>en ' + mmss(t) + (record ? ' · <b>¡tu mejor reto!</b>' : ms ? ' · tu mejor: ' + ms.a + '/10 en ' + mmss(ms.t) : '') + '</p>' +
      (lis ? '<p>Para repasar (saldrán en Practicar):</p><ul>' + lis + '</ul>' : '<p>Sin fallos. Prueba con otras familias.</p>') + '</div>';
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
  function preguntaClase() {
    C.ej = elegir(false); C.destapado = false; C.fin = false;
    pararReloj();
    pintarClase();
  }
  function nombresClase(x) {
    if (x.sentido === 'nombrar') return x.info.nombres.slice(0, 2).map(function (n) { return [n.t, n.n]; });
    var otro = x.info.nombres.filter(function (n) { return n.n !== x.enunciado; })[0];
    var l = [['Fórmula', M.formulaHTML(x.info.atomos)]];
    if (otro) l.push(['También se llama', otro.n]);
    return l;
  }
  function pintarClase() {
    var x = C.ej, pg = $('c-pregunta');
    $('c-sentido').textContent = x.sentido === 'formular' ? 'FORMULA' : 'NOMBRA';
    $('c-fam').hidden = false;
    $('c-fam').textContent = FAM[x.info.fam] + ' · 3.º ESO';
    $('c-contador').textContent = 'Pregunta ' + C.n + ' de ' + C.total;
    if (x.sentido === 'formular') { pg.className = 'formula-gigante nombre'; pg.textContent = x.enunciado; }
    else { pg.className = 'formula-gigante'; pg.innerHTML = M.formulaHTML(x.info.atomos); }
    $('c-nombres').innerHTML = nombresClase(x).map(function (n) {
      return '<div class="nombre-sol' + (C.destapado ? '' : ' tapado') + '"><small>' + n[0] + '</small><span>' + (C.destapado ? n[1] : '? ? ?') + '</span></div>';
    }).join('');
    var pq = $('porque-clase');
    pq.innerHTML = '';
    if (!C.destapado) pq.innerHTML = '<h2>Por qué</h2><p class="espera">Se verá al destapar la respuesta.</p>';
    else {
      pq.insertAdjacentHTML('beforeend', '<h2>' + (x.info.cargas ? 'Por qué: las cargas se anulan' : 'Por qué') + '</h2>');
      var cuerpo = document.createElement('div'); cuerpo.className = 'cuerpo-pq';
      var px = M.porQue(x.info);
      if (x.info.cargas) {
        var info = x.info;
        cuerpo.appendChild(P.montaje({
          W: 330, uMax: 64, hMax: 88, aria: 'Las piezas encajan: carga cero',
          cat: { ion: { s: info.hg2 ? 'Hg' : info.cat, sub: info.hg2 ? '2' : '', q: M.cargaTxt(info.catQ) }, n: info.catQ, k: info.catU },
          an: { ion: { s: info.per ? 'O' : info.an, sub: info.per ? '2' : '', q: M.cargaTxt(info.anQ) }, n: -info.anQ, k: info.anU }
        }));
        var tot = info.catU * info.catQ;
        cuerpo.insertAdjacentHTML('beforeend', '<div class="suma bien" style="font-size:28px">+' + tot + ' − ' + tot + ' = 0</div>');
      } else {
        if (px.lee.length) cuerpo.insertAdjacentHTML('beforeend', '<div class="lee">' + px.lee.map(function (l) { return '<span>' + l.txt + ' → <b>' + l.sig + '</b></span>'; }).join('') + '</div>');
        cuerpo.insertAdjacentHTML('beforeend', '<div class="clave">' + px.clave + '</div>');
      }
      pq.appendChild(cuerpo);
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
  $('equipos').addEventListener('click', function (e) {
    var b = e.target.closest('[data-eq]'); if (!b) return;
    var i = +b.dataset.eq; C.eq[i] = Math.max(0, C.eq[i] + +b.dataset.d); pintarEquipos();
  });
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
      if (r <= 0) {
        clearInterval(relojClase); relojClase = null;
        $('c-reloj').classList.add('fin'); $('c-reloj-tit').textContent = '¡Tiempo!'; $('c-reloj-sub').textContent = 'Pulsa para reiniciar';
      }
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
    document.querySelectorAll('.pestanas button').forEach(function (b) {
      var on = b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });
    $('vista-practica').hidden = m === 'clase';
    $('vista-clase').hidden = m !== 'clase';
    document.body.classList.toggle('en-clase', m === 'clase');
    $('banda').style.display = '';
    if (m !== 'reto') { clearInterval(relojReto); R = null; }
    if (m !== 'clase') pararRelojSiHay();
    reiniciarModo();
  }
  function pararRelojSiHay() { if (relojClase) pararReloj(); }
  function reiniciarModo() {
    if (modo === 'practicar') { ej = elegir(true); pintarEjercicio(); }
    else if (modo === 'reto') { $('banda').style.display = ''; empezarReto(); }
    else empezarClase(false);
  }
  document.querySelectorAll('.pestanas button').forEach(function (b) { b.onclick = function () { cambiarModo(b.dataset.m); }; });

  // ---------- Ajustes ----------
  var dlg = $('ajustes');
  function enlaceClase() {
    var u = location.origin + location.pathname + '?familias=' + G.familias.join(',') + '&sentido=' + G.sentido + (G.antigua ? '&antigua=1' : '');
    return location.protocol === 'file:' ? 'https://…/?' + u.split('?')[1] : u;
  }
  $('btn-ajustes').onclick = function () {
    $('aj-antigua').checked = G.antigua;
    $('aj-enlace').value = enlaceClase();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  };
  $('aj-antigua').onchange = function () { G.antigua = this.checked; guardar(); $('aj-enlace').value = enlaceClase(); };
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
    guardar(); pintarLado(); b.dataset.seguro = ''; b.textContent = 'Borrado';
    setTimeout(function () { b.textContent = 'Borrar mi progreso'; }, 1600);
  };
  dlg.addEventListener('close', function () { if (modo === 'practicar' && ej && !ej.resuelto && !entrada.readOnly) entrada.focus({ preventScroll: true }); });

  // ---------- Arranque ----------
  pintarLado();
  pintarTeclado();
  cambiarModo(/^(reto|clase)$/.test(q.get('modo') || '') ? q.get('modo') : 'practicar');
})();
