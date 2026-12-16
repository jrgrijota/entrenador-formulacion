// Interfaz del Entrenador de formulación: Practicar, Reto, Clase y Hoja.
(function () {
  'use strict';
  var D = window.DATOS, M = window.MOTOR, T = window.MOTOR_T, P = window.PIEZAS, E = D.ELEMENTOS, LG = window.LG, tr = LG.t;
  // Nombres de familias, grupos y cursos en el idioma activo
  D.FAMILIAS.forEach(function (f) { f.n = tr(f.n); });
  D.GRUPOS.forEach(function (g) { g.n = tr(g.n); g.curso = tr(g.curso); });
  function rotulo(n) { return tr(n.t); }
  Array.prototype.forEach.call(document.querySelectorAll('[data-nuevo]'), function (b) { b.setAttribute('data-nuevo', tr('nuevo')); });
  var $ = function (id) { return document.getElementById(id); };
  var tactil = window.matchMedia('(pointer: coarse)').matches;
  var CLAVE = 'entrenador-formulacion-v1';
  // Binarios (fase 1) y ternarios (fase 2) en una sola lista; cada uno sabe qué motor lo corrige.
  var INFO = D.COMPUESTOS.map(function (c) {
    var i = M.analizar(c);
    if (!i.els) { i.els = i.an === i.cat ? [i.cat] : [i.cat, i.an]; i.fHTML = M.formulaHTML(i.atomos); i.fTxt = M.formulaTxt(i.atomos); }
    return i;
  }).concat(D.TERNARIOS.map(T.analizar));
  function MOT(info) { return info.ter ? T : M; }
  var FAM = {}, GRUPO = {}; D.FAMILIAS.forEach(function (f) { FAM[f.id] = f.n; GRUPO[f.id] = f.grupo; });
  var CURSO = {}; D.GRUPOS.forEach(function (g) { CURSO[g.id] = g.curso; });
  // Elementos que salen en algún compuesto; H y O van siempre.
  var BANCO = {}; INFO.forEach(function (i) { i.els.forEach(function (s) { BANCO[s] = 1; }); });
  var FIJOS = { H: 1, O: 1 };
  var NO_METAL = { H: 1, He: 1, B: 1, C: 1, N: 1, O: 1, F: 1, Ne: 1, Si: 1, P: 1, S: 1, Cl: 1, Ar: 1, As: 1, Se: 1, Br: 1, Kr: 1, Te: 1, I: 1, Xe: 1, At: 1, Rn: 1, Ge: 1, Sb: 1 };
  var COLORES_EQ = ['#ff9f8a', '#ffd36b', '#7fe3bd', '#c3b5ff', '#8fd3ff', '#ffb3de'];

  // ---------- Estado guardado ----------
  // Nomenclaturas que se pueden elegir; cada nombre del motor dice a cuáles pertenece (n.nom)
  var NOMS = [['trad', 'Tradicional'], ['ox', 'Nº de oxidación'], ['carga', 'Carga'], ['pref', 'Prefijos'], ['hid', 'Hidrógeno'], ['adic', 'Adición']];
  var NOM_IDS = NOMS.map(function (n) { return n[0]; });
  var NOM_TXT = {}; NOMS.forEach(function (n) { NOM_TXT[n[0]] = tr(n[1]); });
  // «Con la de adición», «te pedían la de adición», «saldrán con la de adición»
  var NOM_CON = { trad: tr('la tradicional'), ox: tr('el nº de oxidación'), carga: tr('el número de carga'), pref: tr('prefijos'), hid: tr('la de hidrógeno'), adic: tr('la de adición') };
  var NOM_ADJ = { trad: tr('tradicional'), ox: tr('con nº de oxidación'), carga: tr('con número de carga'), pref: tr('con prefijos'), hid: tr('de hidrógeno'), adic: tr('de adición'), esp: tr('nombre propio') };
  var NOM_DEF = ['trad', 'ox', 'pref', 'hid'];
  var G = { racha: 0, mejor: 0, dom: {}, repaso: [], n: 1, sentido: 'formular', familias: ['hidroxidos', 'oxoacidos', 'oxisales', 'salesAcidas'], antigua: false, mejorReto: null, el: null, binAbierto: false, nom: NOM_DEF.slice(), concreta: false };
  try { var g = JSON.parse(localStorage.getItem(CLAVE)); if (g) for (var k in g) G[k] = g[k]; } catch (e) { /* sin almacenamiento */ }
  var q = new URLSearchParams(location.search);
  if (q.get('familias')) {
    var fs = q.get('familias').split(',').filter(function (f) { return FAM[f]; });
    if (fs.length) G.familias = fs;
  }
  if (/^(formular|nombrar|ambos)$/.test(q.get('sentido') || '')) G.sentido = q.get('sentido');
  if (q.get('antigua')) G.antigua = q.get('antigua') === '1';
  if (q.get('nom')) {
    var ns = q.get('nom').split(',').filter(function (x) { return NOM_IDS.indexOf(x) >= 0; });
    if (ns.length) G.nom = ns;
  }
  if (q.get('concreta')) G.concreta = q.get('concreta') === '1';
  G.nom = (G.nom || []).filter(function (x) { return NOM_IDS.indexOf(x) >= 0; });
  if (!G.nom.length) G.nom = NOM_DEF.slice();
  var elProfe = false;
  if (q.get('el')) {
    var els = q.get('el').split(',').filter(function (x) { return BANCO[x] && !FIJOS[x]; });
    G.el = els; elProfe = true;
  }
  if (G.el) G.el = G.el.filter(function (x) { return BANCO[x]; });
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(G)); } catch (e) { /* nada */ } }

  var modo = 'practicar', ej = null, recientes = [], R = null, C = null;

  // ---------- Utilidades ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function azar(a) { return a[Math.floor(Math.random() * a.length)]; }
  function plural(n, s, p) { return n + ' ' + (n === 1 ? tr(s) : tr(p)); }
  function mmss(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function norm(s) { return M.sinTildes(String(s).toLowerCase().replace(/\s+/g, ' ').trim()); }
  function etiquetaNombre(n) {
    if (n.tipo === 'trad') return tr('tradicional, admitida');
    if (n.tipo === 'hidrogeno') return tr('nomenclatura de hidrógeno');
    return n.tipo === 'prefijos' ? tr('con prefijos') : n.tipo === 'especial' ? tr(n.t).toLowerCase() : n.t === 'Nombre' ? '' : tr(n.t).replace(' (Stock)', '').toLowerCase();
  }

  // ---------- Nomenclaturas elegidas ----------
  function nomMarcada(x) { return G.nom.indexOf(x) >= 0; }
  function nomOn(n) { return (n.nom || []).some(function (x) { return x === 'esp' || nomMarcada(x); }); }
  function tieneMarcada(info) { return info.nombres.some(function (n) { return (n.nom || []).some(nomMarcada); }); }
  // Los nombres que se piden y se enseñan: los de las nomenclaturas marcadas (y los nombres propios, como «agua»).
  // Si ninguna sirve para ese compuesto, el de siempre.
  function nombresVis(info) {
    var l = info.nombres.filter(nomOn);
    return tieneMarcada(info) ? l : [info.nombres[0]].concat(l.filter(function (n) { return n !== info.nombres[0]; }));
  }
  function nomDe(n) { var m = (n.nom || []).filter(nomMarcada); return m[0] || (n.nom || [])[0]; }
  // Nombre de adición de lo que se pregunta, para el desglose en colores
  function usaAdicion(x, noms) { return x.tipo === 'adicion' || x.pedida === 'adic' || (noms && noms[0] === 'adic'); }

  // ---------- Elegir ejercicio ----------
  function permitido(i, sel) {
    sel = sel === undefined ? G.el : sel;
    if (!sel) return true;
    return i.els.every(function (x) { return FIJOS[x] || sel.indexOf(x) >= 0; });
  }
  function pool() {
    var l = INFO.filter(function (i) { return G.familias.indexOf(i.fam) >= 0 && permitido(i); });
    return l.length ? l : INFO.filter(function (i) { return G.familias.indexOf(i.fam) >= 0; });
  }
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
    var vis = nombresVis(info);
    if (sentido === 'formular') {
      var cand = [];
      vis.forEach(function (n) {
        cand.push(n);
        if (n.tipo !== 'especial') cand.push(n);
        if (info.ter && (n.tipo === 'stock' || n.tipo === 'trad')) cand.push(n); // en ternarios, algo más el nombre de siempre
      });
      var n = azar(cand), tq = q.get('tipo');
      if (tq && recientes.length === 1) n = info.nombres.filter(function (c) { return c.tipo === tq; })[0] || n;
      x.tipo = n.tipo; x.enunciado = n.n;
      x.nomEtiq = n.tipo === 'especial' ? null : nomDe(n);
    } else {
      x.tipo = 'formula';
      // «Pedir una concreta»: se elige una de las marcadas que sirva para este compuesto; las demás valen en ámbar
      if (G.concreta) {
        var ops = [];
        vis.forEach(function (n) { (n.nom || []).forEach(function (k) { if (nomMarcada(k) && ops.indexOf(k) < 0) ops.push(k); }); });
        if (ops.length) {
          x.pedida = azar(ops);
          x.pedidaN = vis.filter(function (n) { return n.nom.indexOf(x.pedida) >= 0; })[0];
        }
      }
    }
    return x;
  }

  // ---------- Barra lateral ----------
  function cuadrosDe(ids) {
    var ult = [];
    ids.forEach(function (id) { ult = ult.concat(G.dom[id] || []); });
    ult = ult.slice(-5);
    return { n: ult.filter(Boolean).length, todos: ult.length === 5 && ult.every(Boolean) };
  }
  function filaFamilia(nombre, on, dom, alPulsar, extra) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'familia' + (on ? '' : ' off') + (dom.todos ? ' domina' : '') + (extra && extra.cls ? ' ' + extra.cls : '');
    b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', on === true ? 'true' : on === 'mixed' ? 'mixed' : 'false');
    b.setAttribute('aria-label', tr('{x}: {n} de los últimos 5 a la primera', { x: nombre, n: dom.n }));
    var cuadros = ''; for (var i = 0; i < 5; i++) cuadros += '<i' + (i < dom.n ? ' class="si"' : '') + '></i>';
    b.innerHTML = '<span class="check" aria-hidden="true">' + (on === 'mixed' ? '−' : '✓') + '</span><span class="nombre">' + nombre + (extra && extra.mas ? ' <small>' + extra.mas + '</small>' : '') + '</span><span class="dominio" aria-hidden="true">' + cuadros + '</span>';
    b.onclick = alPulsar;
    return b;
  }
  function cambioFamilias() { guardar(); pintarLado(); pintarTeclado(); reiniciarModo(); }
  function pintarLado() {
    var box = $('familias'); box.innerHTML = '';
    D.GRUPOS.forEach(function (gr) {
      var fams = D.FAMILIAS.filter(function (f) { return f.grupo === gr.id; });
      var ids = fams.map(function (f) { return f.id; });
      var marcadas = ids.filter(function (id) { return G.familias.indexOf(id) >= 0; });
      var cab = document.createElement('div'); cab.className = 'grupo-fam';
      cab.innerHTML = gr.n + ' <span>' + gr.curso + '</span>';
      box.appendChild(cab);
      var plegado = gr.id === 'binarios' && !G.binAbierto;
      if (plegado) {
        // Los seis binarios en una sola fila que se marca entera o se abre
        var on = marcadas.length === ids.length ? true : marcadas.length ? 'mixed' : false;
        var fila = filaFamilia(marcadas.length && marcadas.length < ids.length ? tr('{a} de las {b} familias', { a: marcadas.length, b: ids.length }) : tr('Las {n} familias', { n: ids.length }), on, cuadrosDe(ids), function () {
          if (on === true) { var resto = G.familias.filter(function (id) { return ids.indexOf(id) < 0; }); if (!resto.length) return; G.familias = resto; }
          else ids.forEach(function (id) { if (G.familias.indexOf(id) < 0) G.familias.push(id); });
          cambioFamilias();
        }, { cls: 'plegada' });
        box.appendChild(fila);
        var abrir = document.createElement('button'); abrir.type = 'button'; abrir.className = 'abrir-grupo'; abrir.textContent = tr('Elegir una a una');
        abrir.onclick = function () { G.binAbierto = true; guardar(); pintarLado(); };
        box.appendChild(abrir);
        return;
      }
      fams.forEach(function (f) {
        var on = G.familias.indexOf(f.id) >= 0;
        box.appendChild(filaFamilia(f.n, on, cuadrosDe([f.id]), function () {
          var i = G.familias.indexOf(f.id);
          if (i >= 0) { if (G.familias.length === 1) return; G.familias.splice(i, 1); } else G.familias.push(f.id);
          cambioFamilias();
        }));
      });
      if (gr.id === 'binarios') {
        var cerrar = document.createElement('button'); cerrar.type = 'button'; cerrar.className = 'abrir-grupo'; cerrar.textContent = tr('Plegar los binarios');
        cerrar.onclick = function () { G.binAbierto = false; guardar(); pintarLado(); };
        box.appendChild(cerrar);
      }
    });
    var grupos = D.GRUPOS.filter(function (gr) { return G.familias.some(function (id) { return GRUPO[id] === gr.id; }); });
    var cursoTxt = grupos.length === 2 ? tr('3.º y 4.º ESO') : grupos[0].curso;
    var queTxt = tr(grupos.length === 2 ? 'binarios y ternarios' : grupos[0].id === 'ternarios' ? 'compuestos ternarios' : 'compuestos binarios');
    $('curso').innerHTML = cursoTxt + ' <span>' + queTxt + '</span>';
    document.querySelectorAll('#carril button').forEach(function (b) {
      b.setAttribute('aria-checked', b.dataset.s === G.sentido);
    });
    $('racha').textContent = G.racha; $('racha-chip-n').textContent = G.racha; $('mejor').textContent = G.mejor;
    pintarMiniTabla();
    pintarNom();
  }

  // ---------- Nomenclaturas (tarjeta del lateral y tabla «¿Qué es cada una?») ----------
  function chipsNom(cls) {
    return NOMS.map(function (n) {
      var on = nomMarcada(n[0]);
      return '<button type="button" class="nom-chip' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-nom="' + n[0] + '" aria-pressed="' + on + '">' + NOM_TXT[n[0]] + '</button>';
    }).join('');
  }
  function alternarNom(id) {
    var i = G.nom.indexOf(id);
    if (i >= 0) { if (G.nom.length === 1) return false; G.nom.splice(i, 1); } else G.nom.push(id);
    G.nom.sort(function (a, b) { return NOM_IDS.indexOf(a) - NOM_IDS.indexOf(b); });
    guardar(); pintarNom(); reiniciarModo();
    return true;
  }
  // Familias marcadas a las que no les sirve ninguna nomenclatura marcada: saldrán con la de siempre
  function avisoNom() {
    var lista = pool(), grupos = {}, orden = [];
    D.FAMILIAS.forEach(function (f) {
      if (G.familias.indexOf(f.id) < 0) return;
      var l = lista.filter(function (i) { return i.fam === f.id; });
      if (!l.length || l.some(tieneMarcada)) return;
      var con = (l[0].nombres[0].nom || ['ox'])[0];
      if (!grupos[con]) { grupos[con] = []; orden.push(con); }
      grupos[con].push(f.n);
    });
    return orden.map(function (con) {
      var fs = grupos[con], ft = fs.length > 1 ? fs.slice(0, -1).join(', ') + ' ' + tr('y') + ' ' + fs[fs.length - 1] : fs[0];
      return tr('{f}: ninguna de las tuyas le sirve; saldrán con {x}.', { f: ft, x: NOM_CON[con] });
    }).join('<br>');
  }
  function pintarNom() {
    $('nom-chips').innerHTML = chipsNom();
    $('nom-concreta').checked = !!G.concreta;
    var av = avisoNom();
    $('nom-aviso').hidden = !av; $('nom-aviso').innerHTML = av;
    if ($('nom-tabla').open) pintarTablaNom();
  }
  $('nom-chips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-nom]'); if (!b) return;
    if (alternarNom(b.dataset.nom)) { var f = $('nom-chips').querySelector('[data-nom="' + b.dataset.nom + '"]'); if (f) f.focus(); }
  });
  $('nom-concreta').onchange = function () { G.concreta = this.checked; guardar(); reiniciarModo(); };
  // Un ejemplo por familia; en cada columna, el nombre que es propio de esa nomenclatura
  var EJEMPLOS_NOM = [['binarios', 'Fe2O3', 'Binarios'], ['hidroxidos', 'Fe(OH)3'], ['oxoacidos', 'H2SO4'], ['oxisales', 'Fe2(SO4)3'], ['salesAcidas', 'NaHCO3']];
  function pintarTablaNom() {
    var cab = '<tr><th scope="col"><span class="sr">' + tr('Familia') + '</span></th>' + NOMS.map(function (n) {
      var on = nomMarcada(n[0]);
      return '<th scope="col"><button type="button" class="nom-chip' + (on ? ' on' : '') + '" data-nom="' + n[0] + '" aria-pressed="' + on + '">' + NOM_TXT[n[0]] + '</button></th>';
    }).join('') + '</tr>';
    var filas = EJEMPLOS_NOM.map(function (e) {
      var info = INFO.filter(function (i) { return i.f === e[1]; })[0];
      if (!info) return '';
      var nombreFam = e[2] ? tr(e[2]) : FAM[e[0]];
      return '<tr><th scope="row">' + nombreFam + '<small>' + info.fHTML + '</small></th>' + NOMS.map(function (n) {
        var x = info.nombres.filter(function (y) { return y.nom && y.nom[0] === n[0]; })[0];
        if (!x) return '<td class="no" aria-label="' + tr('No se usa') + '">—</td>';
        return '<td class="' + (nomMarcada(n[0]) ? '' : 'off') + '">' + esc(x.n) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    $('nom-t').innerHTML = '<thead>' + cab + '</thead><tbody>' + filas + '</tbody>';
  }
  $('nom-t').addEventListener('click', function (e) {
    var b = e.target.closest('[data-nom]'); if (!b) return;
    if (alternarNom(b.dataset.nom)) { var f = $('nom-t').querySelector('[data-nom="' + b.dataset.nom + '"]'); if (f) f.focus(); }
  });
  $('nom-que').onclick = function () {
    pintarTablaNom();
    var d = $('nom-tabla');
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  };
  $('nom-cerrar').onclick = function () { $('nom-tabla').close(); };
  $('nom-tabla').addEventListener('click', function (e) { if (e.target === this) this.close(); });

  // ---------- Desglose del nombre de adición, con el dibujo de la molécula o del ion ----------
  function desglose(info) {
    if (!info.ter) return '';
    var d = T.adicion(info);
    if (!d) return '';
    var cls = ['t1', 't2', 't3'];
    var trozos = d.trozos.map(function (x, i) { return x ? '<span class="' + cls[i] + '">' + esc(x) + '</span>' : ''; }).join('');
    var lig = [], NUMS = { es: ['un', 'dos', 'tres', 'cuatro'], en: ['one', 'two', 'three', 'four'], ca: ['un', 'dos', 'tres', 'quatre'], va: ['un', 'dos', 'tres', 'quatre'], gl: ['un', 'dous', 'tres', 'catro'], pt: ['um', 'dois', 'três', 'quatro'] }[LG.lang];
    function cuantos(n) { return NUMS && NUMS[n - 1] ? NUMS[n - 1] : String(n); }
    if (d.h) lig.push(cuantos(d.h) + ' <b>OH</b>');
    if (d.o) lig.push(cuantos(d.o) + ' <b>O</b>');
    var cond = (d.h ? (d.h === 1 ? 'HO–' : '(HO)<sub>' + d.h + '</sub>') : '') + d.X + (d.o ? 'O' + (d.o > 1 ? '<sub>' + d.o + '</sub>' : '') : '') + (d.q ? '<sup>' + M.cargaTxt(d.q) + '</sup>' : '');
    var ley = tr(d.h + d.o === 1 ? '{lig} unido al <b>{x}</b> central: {f}' : '{lig} unidos al <b>{x}</b> central: {f}', { lig: lig.join(' + '), x: d.X, f: '<span class="nowrap">' + cond + '</span>' });
    var aria = tr('Nombre de adición: {n}', { n: d.nombre }) + '. ' + ley.replace(/<[^>]+>/g, '');
    return '<div class="desglose"><div class="trozos" role="img" aria-label="' + esc(aria) + '">' + trozos + '</div><span class="leyenda-d">' + ley + '</span>' + dibujoAdicion(d) + '</div>';
  }
  // Dibujo: el átomo central, los OH a la izquierda y los O a la derecha. Cargas formales donde hacen falta:
  // C y N no tienen más de 4 enlaces (HNO₃: N⁺ con un O⁻); en los iones, cada carga negativa en un O.
  function dibujoAdicion(d) {
    var cx = 86, cy = 52, R = 44, cosas = [], i;
    var angOH = [[], [180], [145, 215], [130, 180, 230]][d.h] || [];
    var angO = d.h ? ([[], [0], [325, 35], [315, 0, 45]][d.o] || []) : ([[], [0], [0, 180], [270, 30, 150], [315, 45, 135, 225]][d.o] || []);
    var simples = Math.min(d.o, -d.q), mas = 0;
    var enlaces = d.h + simples + 2 * (d.o - simples);
    while ((d.X === 'C' || d.X === 'N') && enlaces > 4 && simples < d.o) { simples++; mas++; enlaces--; }
    var COL = '#6e4200', h = '<svg class="dibujo-adicion" width="172" height="104" viewBox="0 0 172 104" aria-hidden="true"><g font-family="Fredoka, sans-serif" font-weight="600" text-anchor="middle" dominant-baseline="central">';
    function pto(a, r) { var rad = a * Math.PI / 180; return [cx + r * Math.cos(rad), cy - r * Math.sin(rad)]; }
    function linea(a, r0, r1, off) {
      var p0 = pto(a, r0), p1 = pto(a, r1), rad = a * Math.PI / 180, ox = off * Math.sin(rad), oy = off * Math.cos(rad);
      return '<line x1="' + (p0[0] + ox).toFixed(1) + '" y1="' + (p0[1] + oy).toFixed(1) + '" x2="' + (p1[0] + ox).toFixed(1) + '" y2="' + (p1[1] + oy).toFixed(1) + '" stroke="' + COL + '" stroke-width="2.4" stroke-linecap="round"/>';
    }
    angOH.forEach(function (a) {
      var p = pto(a, R), izq = Math.cos(a * Math.PI / 180) < 0;
      cosas.push(linea(a, 14, R - 17, 0));
      cosas.push('<rect x="' + (p[0] - 18).toFixed(1) + '" y="' + (p[1] - 12).toFixed(1) + '" width="36" height="24" rx="8" fill="#ffe1a8"/><text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" font-size="17" fill="#6e4200">' + (izq ? 'HO' : 'OH') + '</text>');
    });
    angO.forEach(function (a, k) {
      var p = pto(a, R), simple = k < simples;
      if (simple) cosas.push(linea(a, 14, R - 12, 0));
      else { cosas.push(linea(a, 14, R - 12, 2.6)); cosas.push(linea(a, 14, R - 12, -2.6)); }
      cosas.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="12" fill="#ffd0d0"/><text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" font-size="17" fill="#7a1f1f">O</text>');
      if (simple) cosas.push('<text x="' + (p[0] + 14).toFixed(1) + '" y="' + (p[1] - 11).toFixed(1) + '" font-size="17" fill="#7a1f1f">−</text>');
    });
    for (i = 0; i < cosas.length; i++) h += cosas[i];
    h += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (d.X.length > 1 ? 15 : 13) + '" fill="#d4e8ff"/><text x="' + cx + '" y="' + cy + '" font-size="' + (d.X.length > 1 ? 16 : 18) + '" fill="#13304a">' + d.X + '</text>';
    if (mas) h += '<text x="' + cx + '" y="' + (cy - 22) + '" font-size="16" fill="#13304a">+</text>';
    return h + '</g></svg>';
  }
  function cursoDe(fam) { return CURSO[GRUPO[fam]]; }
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
    $('formula').innerHTML = v ? h + '<span class="caret"></span>' : '<span class="caret"></span><span class="vacia">' + tr(tactil ? 'Usa el teclado de abajo' : 'Escribe la fórmula') + '</span>';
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
  var btnComprobar = [tr('Comprobar') + '<span class="tecla-k">⏎</span>', 'pri', comprobar, true, 'b-principal'];
  var SIG = function () { return [tr('Siguiente →') + '<span class="tecla-k">⏎</span>', 'pri', siguiente, true, 'b-principal']; };

  function pintarEjercicio() {
    var x = ej, enun = $('enunciado');
    $('tarjeta').classList.remove('acabado');
    $('p-sentido').textContent = tr(x.sentido === 'formular' ? 'FORMULA' : 'NOMBRA');
    $('p-sentido').className = 'pildora' + (modo === 'reto' ? ' reto' : '');
    $('p-fam').hidden = false;
    $('p-fam').textContent = FAM[x.info.fam];
    var etq = x.sentido === 'formular' ? (x.nomEtiq && NOM_TXT[x.nomEtiq]) : x.pedida ? tr('Con {x}', { x: NOM_CON[x.pedida] }) : '';
    $('p-nom').hidden = !etq; $('p-nom').textContent = etq || '';
    contador();
    if (x.sentido === 'formular') { enun.className = 'enunciado'; enun.textContent = x.enunciado; }
    else { enun.className = 'enunciado es-formula'; enun.innerHTML = x.info.fHTML; enun.setAttribute('aria-label', tr('Nombra {f}', { f: x.info.fTxt })); }
    if (x.sentido === 'formular') enun.removeAttribute('aria-label');
    resp.hidden = false;
    entrada.value = '';
    var f = x.sentido === 'formular';
    entrada.readOnly = f && tactil;
    entrada.setAttribute('inputmode', f && tactil ? 'none' : 'text');
    entrada.placeholder = f ? '' : tr('Escribe el nombre');
    $('entrada-lbl').textContent = f ? tr('Fórmula de {x}', { x: x.enunciado }) : tr('Nombre del compuesto');
    $('ayuda').innerHTML = f ? tr('Escribe {f}:<br>los números bajan solos', { f: x.info.ter ? 'Ca(OH)2' : 'Fe2O3' }) : '';
    estadoRespuesta('', '');
    pintarEntrada();
    $('banda').className = 'banda'; $('banda').innerHTML = '';
    $('teclado').hidden = !(f && tactil);
    cerrarPorque();
    acciones(modo === 'reto' ? [btnComprobar] : [[tr('Pista'), 'sec', pista], btnComprobar]);
    if (!tactil || !f) entrada.focus({ preventScroll: true });
  }
  function contador() {
    if (modo === 'reto' && R) $('contador').textContent = tr('Pregunta {a} de {b}', { a: R.i, b: R.total }) + ' · ' + mmss(Date.now() - R.t0);
    else $('contador').textContent = tr('Ejercicio {n}', { n: G.n });
  }

  entrada.addEventListener('input', function () {
    if (ej && ej.sentido === 'formular') {
      var limpio = entrada.value.replace(/[^A-Za-z0-9₀-₉()]/g, '');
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
    if (e.key !== 'Enter' || modo === 'clase' || modo === 'hoja' || document.activeElement === entrada || $('panel-el').open || $('ajustes').open) return;
    if (document.activeElement && /BUTTON|INPUT|A/.test(document.activeElement.tagName)) return;
    var b = $('b-principal'); if (b) { e.preventDefault(); b.click(); }
  });
  // Al volver a escribir tras un fallo, la caja vuelve a su estado normal.
  function tocar() {
    pintarEntrada();
    if (ej && !ej.resuelto && /bad/.test(resp.className)) {
      estadoRespuesta('', '');
      acciones(modo === 'reto' ? [btnComprobar] : [[tr('Pista'), 'sec', pista], [tr('Ver la solución'), 'sec', verSolucion], btnComprobar]);
    }
  }

  // Corrige con el motor que toca. En los binarios no hay grupos: unos paréntesis no tienen sentido.
  function corregir(info, v, op) {
    if (ej.sentido !== 'formular') return MOT(info).corregirNombre(info, v, op);
    if (!info.ter && /[()]/.test(v)) return { estado: 'bad', tit: tr('Aquí no hacen falta paréntesis'), linea: tr('Los paréntesis encierran un grupo de átomos que se repite, como (OH) o (SO<sub>4</sub>). En los binarios no hay grupos.') };
    return MOT(info).corregirFormula(info, v, ej.tipo, op);
  }
  function otrosNombres(usado) {
    var u = norm(usado || '');
    return nombresVis(ej.info).filter(function (n) { return norm(n.n) !== u; }).slice(0, 2)
      .map(function (n) { var e = etiquetaNombre(n); return '<b>' + n.n + '</b>' + (e ? ' (' + e + ')' : ''); }).join(' · ');
  }

  function comprobar() {
    if (!ej || ej.resuelto) return;
    var v = entrada.value.trim();
    if (!v) { resp.animate && resp.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 220 }); if (!entrada.readOnly) entrada.focus(); return; }
    var op = { antiguaVerde: G.antigua };
    var r = corregir(ej.info, v, op);
    // «Pedir una concreta»: bien nombrado con otra nomenclatura → ámbar, con el nombre que se pedía
    if (r && r.estado === 'ok' && ej.sentido === 'nombrar' && ej.pedida && r.noms && r.noms.indexOf(ej.pedida) < 0 && r.noms[0] !== 'esp') {
      r = { estado: 'amb', tit: tr('Bien nombrado, pero te pedían {x}', { x: NOM_CON[ej.pedida] }),
        linea: tr(r.noms.length === 1 ? '«{v}» es correcto ({n}). Con {x}: <b>{s}</b>.' : '«{v}» es correcto. Con {x}: <b>{s}</b>.', { v: esc(v.charAt(0).toUpperCase() + v.slice(1)), n: NOM_ADJ[r.noms[0]] || '', x: NOM_CON[ej.pedida], s: ej.pedidaN.n }), noms: r.noms };
    }
    var primera = ej.fallos === 0 && !ej.verSol;
    var desg = (r && (r.estado === 'ok' || r.estado === 'amb') && usaAdicion(ej, r.noms)) ? desglose(ej.info) : '';
    var curio = ej.info.c ? linea('◆ ' + tr(ej.info.c), 'curio') : '';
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
        banda('ok', '✓', tr('¡Correcto!'), [otros ? linea(tr(ej.sentido === 'formular' ? 'Se llama también: {x}' : 'También vale: {x}', { x: otros })) : '', notas, desg,
          primera && ej.pista ? linea(tr('Con pista no suma a la racha.'), 'nota') : '', curio]);
      } else {
        estadoRespuesta('amb', '≈');
        banda('amb', '≈', r.tit, [linea(r.linea), desg, primera ? linea(tr('Tu racha sigue en {n}, pero esta no suma.', { n: G.racha }), 'curio') : '']);
      }
      despuesDeResolver(r.estado === 'ok');
    } else {
      ej.fallos++; ej.seguidos++;
      if (primera) { marcarRacha(false); marcarDominio(ej.info.fam, false); aRepaso(ej.info.f); }
      estadoRespuesta('bad', '✗');
      if (modo === 'reto') {
        ej.resuelto = true; R.hechas++; R.fallos.push(ej);
        banda('bad', '!', r.tit, [linea(r.linea), linea(tr('La respuesta era <b>{x}</b>.', { x: solucionTxt() }))]);
        acciones([SIG()]);
      } else {
        banda('bad', '!', r.tit, [linea(r.linea)]);
        acciones([[tr('Pista'), 'sec', pista], [tr('Ver la solución'), 'sec', verSolucion], [tr('Intentar otra vez'), 'pri', otraVez, true, 'b-principal']]);
        if (ej.seguidos >= 2) abrirPorque(r.usuario);
      }
    }
    guardar();
  }
  function solucionTxt() {
    if (ej.sentido === 'formular') return ej.info.fHTML;
    if (ej.pedidaN) return ej.pedidaN.n;
    return nombresVis(ej.info).map(function (n) { return n.n; }).join('</b> ' + tr('o') + ' <b>');
  }
  function despuesDeResolver() {
    $('teclado').hidden = true;
    if (modo === 'reto') { acciones([SIG()]); return; }
    var k = ej.info.tipo === 'acido' ? '<span class="k">' + tr('el número de oxidación') + '</span>' : ej.info.cargas ? '<span class="k">' + tr('las cargas') + '</span>' : '';
    acciones([[tr('Ver por qué') + ' ' + k, 'ver', function () { if ($('porque').hidden) abrirPorque(null); else cerrarPorque(); }], SIG()]);
    $('b-principal').focus({ preventScroll: true });
  }
  function otraVez() {
    estadoRespuesta('', ''); ej.seguidos = ej.seguidos; // se mantiene la cuenta de fallos seguidos
    acciones([[tr('Pista'), 'sec', pista], [tr('Ver la solución'), 'sec', verSolucion], btnComprobar]);
    if (!entrada.readOnly) { entrada.focus(); if (ej.sentido === 'nombrar') entrada.select(); }
  }
  function pista() {
    if (!ej || ej.resuelto) return;
    ej.pista = true; ej.nPistas = (ej.nPistas || 0) + 1;
    banda('pista', '?', tr(ej.nPistas > 1 ? 'Otra pista' : 'Pista'), [linea(MOT(ej.info).pista(ej.info, ej))]);
    if (!entrada.readOnly) entrada.focus();
  }
  function verSolucion() {
    if (ej.fallos === 0) { marcarRacha(false); marcarDominio(ej.info.fam, false); aRepaso(ej.info.f); }
    ej.verSol = true; ej.resuelto = true;
    var usuario = null;
    if (ej.sentido === 'formular' && entrada.value.trim()) {
      if (ej.info.ter) { var ru = corregir(ej.info, entrada.value, {}); usuario = ru && ru.usuario; }
      else usuario = M.leerFormula(entrada.value).atomos;
    }
    if (ej.sentido === 'formular') { entrada.value = ej.info.f; pintarEntrada(); }
    else entrada.value = (ej.pedidaN || nombresVis(ej.info)[0]).n;
    estadoRespuesta('sol', '');
    $('teclado').hidden = true;
    var l = ej.sentido === 'formular' ? tr('Se escribe <b>{f}</b>.', { f: ej.info.fHTML }) : ej.pedidaN ? tr('Con {x}: <b>{s}</b>.', { x: NOM_CON[ej.pedida], s: ej.pedidaN.n }) : tr('Vale cualquiera de estos: <b>{x}</b>.', { x: solucionTxt() });
    banda('sol', 'i', tr('La solución'), [linea(l), usaAdicion(ej) ? desglose(ej.info) : '', linea(tr('Volverá a salir dentro de unos ejercicios.'), 'nota')]);
    acciones([SIG()]);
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
    var aria = tr(tot === 0 ? '{a} de {x} sobre {b} de {y}: encajan' : '{a} de {x} sobre {b} de {y}: no encajan', { a: plural(catU, 'pieza', 'piezas'), x: E[info.cat].n, b: plural(anU, 'pieza', 'piezas'), y: info.per ? (LG.peroxido || 'peróxido') : E[info.an].an });
    div.appendChild(P.montaje({
      W: 380, uMax: 62, hMax: 62, aria: aria,
      cat: { ion: { s: info.hg2 ? 'Hg' : info.cat, sub: info.hg2 ? '2' : '', q: M.cargaTxt(info.catQ) }, n: info.catQ, k: catU },
      an: { ion: { s: info.per ? 'O' : info.an, sub: info.per ? '2' : '', q: M.cargaTxt(info.anQ) }, n: -info.anQ, k: anU }
    }));
    var txt = '+' + pos + ' − ' + neg + ' = ' + (tot === 0 ? '0 · ' + tr('encaja') : (tot > 0 ? '+' + tot : '−' + (-tot)) + ' · ' +
      (tot < 0 ? (tot === -1 ? tr('queda 1 hueco') : tr('quedan {n} huecos', { n: -tot })) : (tot === 1 ? tr('sobra 1 saliente') : tr('sobran {n} salientes', { n: tot }))));
    div.insertAdjacentHTML('beforeend', '<div class="suma ' + (tot === 0 ? 'bien' : 'mal') + '">' + txt + '</div>');
    return div;
  }
  // ---------- Ver por qué de los ternarios: escalera del ácido (o número de oxidación) y piezas ----------
  var FLECHA = '<svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true"><path d="M8 1v15M2 11l6 6 6-6" fill="none" stroke="#ff9b54" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function conH(f) { // H2CO3 → <span class="h">H2</span>CO3, para que se vea qué H salen
    var m = /^(H\d*)([A-Z].*)$/.exec(f);
    return m ? '<span class="h">' + T.fHTML(m[1]) + '</span>' + T.fHTML(m[2]) : T.fHTML(f);
  }
  function montajeT(info, x, y, titulo, fH, nota) {
    var cfg = T.piezas(info, x, y);
    var totC = cfg.cat.n * cfg.cat.k, totA = cfg.an.n * cfg.an.k;
    if (x % 1 || y % 1 || totC > 12 || totA > 12 || x < 1 || y < 1) return null;
    var div = document.createElement('div');
    div.className = 'montaje';
    div.innerHTML = '<div class="cab"><span>' + titulo + '</span><b>' + fH + '</b></div>';
    var tot = totC - totA;
    cfg.W = 300; cfg.uMax = 100; cfg.hMax = 58;
    cfg.aria = tr(tot === 0 ? '{a} de {x} sobre {b} de {y}: encajan' : '{a} de {x} sobre {b} de {y}: no encajan', { a: plural(x, 'pieza', 'piezas'), x: info.tipo === 'acido' ? 'H+' : E[info.cat].n, b: plural(y, 'pieza', 'piezas'), y: D.ANIONES[info.an].n });
    div.appendChild(P.montaje(cfg));
    var txt = '+' + totC + ' − ' + totA + ' = ' + (tot === 0 ? '0 · ' + tr('encaja') : (tot > 0 ? '+' + tot : '−' + (-tot)) + ' · ' +
      (tot < 0 ? (tot === -1 ? tr('queda un hueco') : tr('quedan {n} huecos', { n: -tot })) : (tot === 1 ? tr('sobra un saliente') : tr('sobran {n} salientes', { n: tot }))));
    div.insertAdjacentHTML('beforeend', '<div class="suma ' + (tot === 0 ? 'bien' : 'mal') + '">' + txt + '</div>' + (nota ? '<div class="grupo-nota">' + nota + '</div>' : ''));
    return div;
  }
  function pasoUno(info, x) {
    var h = '<p class="paso-t">' + x.titulo + '</p>';
    if (x.grupo) {
      // El grupo hidróxido dibujado: un O y un H unidos, con su carga
      h += '<div class="escalera grupo-oh"><svg viewBox="0 0 220 92" width="220" height="92" role="img" aria-label="' + tr('Grupo hidróxido: un oxígeno y un hidrógeno unidos, carga menos uno') + '">' +
        '<rect x="20" y="8" width="150" height="76" rx="38" fill="rgba(88,185,255,.12)" stroke="#58b9ff" stroke-width="2" stroke-dasharray="5 4"/>' +
        '<line x1="78" y1="46" x2="122" y2="46" stroke="#eef7ff" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="70" cy="46" r="26" fill="#ff6b6b" stroke="#071a2b" stroke-width="2.5"/><circle cx="62" cy="37" r="7" fill="rgba(255,255,255,.45)"/>' +
        '<text x="70" y="55" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="26" font-weight="600" fill="#3a0d0d">O</text>' +
        '<circle cx="130" cy="46" r="17" fill="#eef7ff" stroke="#071a2b" stroke-width="2.5"/><circle cx="125" cy="40" r="4.5" fill="#fff"/>' +
        '<text x="130" y="53" text-anchor="middle" font-family="Fredoka, sans-serif" font-size="19" font-weight="600" fill="#13304a">H</text>' +
        '<text x="186" y="36" font-family="Fredoka, sans-serif" font-size="26" font-weight="600" fill="#58b9ff">−</text></svg>' +
        '<div class="oh-txt"><b>OH<sup>−</sup></b> ' + D.ANIONES.OH.n + '</div></div>';
    } else {
      h += '<div class="escalera">';
      x.escalera.forEach(function (p, i) {
        if (i && info.tipo !== 'acido') h += '<div class="flecha-h">' + FLECHA + tr(i === 1 ? 'sale un H⁺' : 'sale otro H⁺') + '</div>';
        var f = info.tipo === 'acido' ? conH(p.f) : conH(p.f) + (p.q ? '<sup>' + M.cargaTxt(p.q) + '</sup>' : '');
        var nom = p.n;
        var reH = new RegExp('^((di-?)?' + LG.hid + ')');
        if (p.on && reH.test(p.n)) nom = p.n.replace(reH, '<b>$1</b>');
        else if (p.on) nom = '<b>' + p.n + '</b>';
        h += '<div class="esc' + (p.on ? ' on' : '') + (p.oxTxt ? ' con-ox' : '') + '"><span class="f">' + f + '</span><span class="n">' + nom + (p.on && p.queda ? '<br><small>' + p.queda + '</small>' : '') + '</span>' + (p.oxTxt ? '<span class="ox">' + p.oxTxt + '</span>' : '') + '</div>';
      });
      h += '</div>';
    }
    return '<div class="paso1">' + h + '<div class="regla">' + x.regla + '</div></div>';
  }
  function contenidoPorQueT(info, usuario, compacto) {
    var x = T.porQue(info), frag = document.createElement('div');
    var sub = info.tipo === 'acido' ? tr('El H y el O fijan el número de oxidación del {s}; de ahí sale el nombre.', { s: info.X }) :
      tr(info.tipo === 'hidroxido' ? 'El grupo OH<sup>−</sup> viaja junto; después, las cargas tienen que encajar.' : 'Primero el anión sale del ácido; después, las cargas tienen que encajar.');
    if (!compacto) frag.insertAdjacentHTML('beforeend', '<h2>' + tr('Ver por qué') + ' <span>' + sub + '</span><em class="modelo">' + tr('Modelo para contar cargas') + '</em></h2>');
    var rej = document.createElement('div'); rej.className = 'porque-rej';
    rej.innerHTML = pasoUno(info, x);
    var mu = null;
    if (usuario && usuario.an === info.an && usuario.cat === info.cat && !(usuario.a === info.a && usuario.b === info.b))
      mu = montajeT(info, usuario.a, usuario.b, tr('Tu fórmula'), T.fHTML(T.canon(T.leer(usuario.cat + (usuario.a > 1 ? usuario.a : '') + (usuario.b > 1 ? '(' + usuario.an + ')' + usuario.b : usuario.an)).items)));
    if (mu) rej.appendChild(mu);
    var mb = montajeT(info, info.a, info.b, tr(mu ? 'Carga cero' : 'Así encaja'), info.fHTML, x.nota);
    if (mb) rej.appendChild(mb);
    if (!mu) {
      var lado = document.createElement('div'); lado.className = 'montaje texto-pq';
      lado.innerHTML = (x.lee.length ? '<div class="cab"><span>' + tr('Nomenclatura de hidrógeno') + '</span></div><div class="lee">' + x.lee.map(function (l) { return '<span>' + l.txt + ' → <b>' + l.sig + '</b></span>'; }).join('') + '</div>' : '') +
        '<div class="clave">' + x.clave + '</div>';
      rej.appendChild(lado);
    }
    frag.appendChild(rej);
    return frag;
  }
  function contenidoPorQue(info, usuario, compacto) {
    if (info.ter) return contenidoPorQueT(info, usuario, compacto);
    var x = M.porQue(info), frag = document.createElement('div');
    var sub = '';
    if (info.cargas) {
      var ns = info.catQ, nh = -info.anQ;
      sub = tr('Cada carga es una muesca: {a} tiene {b} y {c}, {d}.', { a: M.ionCat(info), b: plural(ns, 'saliente', 'salientes'), c: M.ionAn(info), d: plural(nh, 'hueco', 'huecos') });
    }
    if (!compacto) frag.insertAdjacentHTML('beforeend', '<h2>' + tr('Ver por qué') + (sub ? ' <span>' + sub + '</span>' : '') + (info.cargas ? '<em class="modelo">' + tr('Modelo para contar cargas') + '</em>' : '') + '</h2>');
    var verLee = x.lee.length && (!info.cargas || (ej && (ej.tipo === 'prefijos' || ej.sentido === 'nombrar')) || compacto);
    if (verLee) frag.insertAdjacentHTML('beforeend', '<div class="lee">' + x.lee.map(function (l) {
      var p = l.sig.split(' ');
      return '<span>' + l.txt + ' → <b>' + p[0] + ' ' + p[1] + '</b></span>';
    }).join('') + '</div>');
    if (info.cargas) {
      var box = document.createElement('div'); box.className = 'montajes';
      if (usuario && usuario.length === 2 && usuario[0][0] === info.cat && usuario[1][0] === info.an && !M.iguales(usuario, info.atomos)) {
        var mu = montajeDe(info, usuario[0][1], usuario[1][1], tr('Tu fórmula'), M.formulaHTML(usuario));
        if (mu) box.appendChild(mu);
      }
      var mb = montajeDe(info, info.a, info.b, tr(box.children.length ? 'Carga cero' : 'Así encaja'), M.formulaHTML(info.atomos));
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
    p.classList.toggle('f2', !!ej.info.ter);
    $('tarjeta').classList.toggle('f2', !!ej.info.ter);
    p.hidden = false;
    document.body.classList.add('con-porque');
    if (window.innerWidth <= 760) setTimeout(function () { p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 50);
  }
  function cerrarPorque() { $('porque').hidden = true; document.body.classList.remove('con-porque'); }

  // ---------- Teclado propio ----------
  var RELLENO = ['H', 'Na', 'K', 'Ca', 'Mg', 'Al', 'Fe', 'Cu', 'Zn', 'Pb', 'Ag', 'O', 'S', 'N', 'C', 'Cl', 'Br', 'I'];
  function pintarTeclado() {
    var cuenta = {};
    pool().forEach(function (i) { i.els.forEach(function (s) { cuenta[s] = (cuenta[s] || 0) + 1; }); });
    var lista = Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a]; }).slice(0, 17);
    RELLENO.forEach(function (s) { if (lista.length < 17 && lista.indexOf(s) < 0 && permitido({ els: [s] })) lista.push(s); });
    var esCat = function (s) { return E[s].metal || s === 'H'; };
    var orden = Object.keys(E);
    lista.sort(function (a, b) { return (esCat(b) - esCat(a)) || orden.indexOf(a) - orden.indexOf(b); });
    var h = lista.map(function (s) { return '<button type="button" class="tecla ' + (esCat(s) ? 'cat' : 'ani') + '" data-t="' + s + '">' + s + '</button>'; }).join('');
    $('teclas-el').innerHTML = h + '<button type="button" class="tecla mas" data-t="tabla">' + tr('Tabla') + '</button>';
    // «(», «)» y «OH» siempre a mano, también en los binarios (la mesa lo pidió así)
    var n = '<button type="button" class="tecla grupo" data-t="OH">OH</button><button type="button" class="tecla par" data-t="(">(</button><button type="button" class="tecla par" data-t=")">)</button>';
    for (var i = 2; i <= 7; i++) n += '<button type="button" class="tecla num" data-t="' + i + '">' + i + '</button>';
    $('teclas-num').innerHTML = n + '<button type="button" class="tecla mas" data-t="borrar" aria-label="' + tr('Borrar') + '">⌫</button>';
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
    $('p-sentido').textContent = tr('RETO'); $('p-fam').hidden = true; $('p-nom').hidden = true; $('contador').textContent = '';
    $('enunciado').className = 'enunciado'; $('enunciado').textContent = tr(R.aciertos === 10 ? '¡Reto perfecto!' : 'Fin del reto');
    resp.hidden = true; $('teclado').hidden = true; cerrarPorque();
    var lis = R.fallos.map(function (x) {
      var preg = x.sentido === 'formular' ? esc(x.enunciado) : x.info.fHTML;
      var sol = x.sentido === 'formular' ? x.info.fHTML : (x.pedidaN || nombresVis(x.info)[0]).n;
      return '<li><span>' + preg + '</span><span>' + sol + '</span></li>';
    }).join('');
    $('banda').className = 'banda final-wrap'; $('banda').style.display = 'block';
    $('banda').innerHTML = '<div class="final"><div class="grande">' + R.aciertos + '<small> / ' + R.total + '</small></div>' +
      '<p>' + tr('en {t}', { t: mmss(t) }) + (record ? ' · <b>' + tr('¡tu mejor reto!') + '</b>' : ms ? ' · ' + tr('tu mejor: {a}/10 en {t}', { a: ms.a, t: mmss(ms.t) }) : '') + '</p>' +
      (lis ? '<p>' + tr('Para repasar (saldrán en Practicar):') + '</p><ul>' + lis + '</ul>' : '<p>' + tr('Sin fallos. Prueba con otras familias.') + '</p>') + '</div>';
    acciones([[tr('Volver a practicar'), 'sec', function () { cambiarModo('practicar'); }], [tr('Otro reto →'), 'pri', function () { $('banda').style.display = ''; empezarReto(); }, true, 'b-principal']]);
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
    if (x.sentido === 'nombrar') return (x.pedidaN ? [x.pedidaN] : nombresVis(x.info).slice(0, 2)).map(function (n) { return [rotulo(n), n.n]; });
    var otro = nombresVis(x.info).filter(function (n) { return n.n !== x.enunciado; })[0];
    var l = [[tr('Fórmula'), x.info.fHTML]];
    if (otro) l.push([tr('También se llama'), otro.n]);
    return l;
  }
  function pintarClase() {
    var x = C.ej, pg = $('c-pregunta');
    $('c-sentido').textContent = tr(x.sentido === 'formular' ? 'FORMULA' : 'NOMBRA');
    $('c-fam').hidden = false;
    $('c-fam').textContent = FAM[x.info.fam] + ' · ' + cursoDe(x.info.fam);
    var etq = x.sentido === 'formular' ? (x.nomEtiq && NOM_TXT[x.nomEtiq]) : x.pedida ? tr('Con {x}', { x: NOM_CON[x.pedida] }) : '';
    $('c-nom').hidden = !etq; $('c-nom').textContent = etq || '';
    $('c-contador').textContent = tr('Pregunta {a} de {b}', { a: C.n, b: C.total });
    if (x.sentido === 'formular') { pg.className = 'formula-gigante nombre'; pg.textContent = x.enunciado; }
    else { pg.className = 'formula-gigante'; pg.innerHTML = x.info.fHTML; }
    $('c-nombres').innerHTML = nombresClase(x).map(function (n) {
      return '<div class="nombre-sol' + (C.destapado ? '' : ' tapado') + '"><small>' + n[0] + '</small><span>' + (C.destapado ? n[1] : '? ? ?') + '</span></div>';
    }).join('');
    var pq = $('porque-clase');
    pq.innerHTML = '';
    if (!C.destapado) pq.innerHTML = '<h2>' + tr('Por qué') + '</h2><p class="espera">' + tr('Se verá al destapar la respuesta.') + '</p>';
    else {
      pq.insertAdjacentHTML('beforeend', '<h2>' + tr(x.info.cargas ? 'Por qué: las cargas se anulan' : 'Por qué') + '</h2>');
      var cuerpo = document.createElement('div'); cuerpo.className = 'cuerpo-pq';
      var px = x.info.ter ? null : M.porQue(x.info);
      if (x.info.ter) {
        var cfg = T.piezas(x.info, x.info.a, x.info.b), tt = cfg.cat.n * cfg.cat.k;
        cfg.W = 330; cfg.uMax = 110; cfg.hMax = 80; cfg.aria = tr('Las piezas encajan: carga cero');
        cuerpo.appendChild(P.montaje(cfg));
        cuerpo.insertAdjacentHTML('beforeend', '<div class="suma bien" style="font-size:28px">+' + tt + ' − ' + tt + ' = 0</div>');
        var tx = T.porQue(x.info);
        if (tx.nota) cuerpo.insertAdjacentHTML('beforeend', '<div class="grupo-nota">' + tx.nota + '</div>');
        else if (x.info.tipo === 'acido') cuerpo.insertAdjacentHTML('beforeend', '<div class="grupo-nota">' + tx.clave.replace(' ' + tr('Es una molécula: las piezas solo sirven para contar cargas.').split(':')[0], '\u0000').replace(/\u0000.*$/, '') + '</div>');
      } else if (x.info.cargas) {
        var info = x.info;
        cuerpo.appendChild(P.montaje({
          W: 330, uMax: 64, hMax: 88, aria: tr('Las piezas encajan: carga cero'),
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
    $('c-destapar').textContent = tr(C.destapado ? 'Ocultar' : 'Destapar');
    $('c-siguiente').textContent = tr('Siguiente →');
    pintarEquipos();
  }
  function pintarEquipos() {
    $('eq-n').textContent = C.nEq;
    var h = '';
    for (var i = 0; i < C.nEq; i++) {
      h += '<div class="equipo" style="background:' + COLORES_EQ[i] + '"><span class="n">' + tr('Equipo {n}', { n: i + 1 }) + '</span><span class="p" aria-live="polite">' + C.eq[i] + '</span>' +
        '<button type="button" class="menos" data-eq="' + i + '" data-d="-1" aria-label="' + tr('Quitar un punto al equipo {n}', { n: i + 1 }) + '">−</button>' +
        '<button type="button" data-eq="' + i + '" data-d="1" aria-label="' + tr('Un punto para el equipo {n}', { n: i + 1 }) + '">+</button></div>';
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
    var max = orden[0][1], ganadores = orden.filter(function (o) { return o[1] === max; }).map(function (o) { return tr('Equipo {n}', { n: o[0] }); });
    $('c-sentido').textContent = tr('FIN'); $('c-fam').hidden = true; $('c-nom').hidden = true; $('c-contador').textContent = '';
    var pg = $('c-pregunta'); pg.className = 'formula-gigante nombre';
    pg.textContent = max === 0 ? tr('Fin de la ronda') : (ganadores.length > 1 ? tr('Empate: {x}', { x: ganadores.slice(0, -1).join(', ') + ' ' + tr('y') + ' ' + ganadores[ganadores.length - 1] }) : tr('¡Gana el {x}!', { x: ganadores[0] }));
    $('c-nombres').innerHTML = orden.map(function (o) { return '<div class="nombre-sol" style="background:' + COLORES_EQ[o[0] - 1] + ';color:#0b2236"><small>' + tr('Equipo {n}', { n: o[0] }) + '</small><span>' + plural(o[1], 'punto', 'puntos') + '</span></div>'; }).join('');
    $('porque-clase').innerHTML = '<h2>' + tr('Ronda terminada') + '</h2><p class="espera">' + tr('Pulsa «Otra ronda» para empezar de cero.') + '</p>';
    $('c-siguiente').textContent = tr('Otra ronda →');
  }
  function pararReloj() {
    clearInterval(relojClase); relojClase = null;
    $('c-reloj').classList.remove('fin');
    $('c-arco').setAttribute('stroke-dashoffset', 0); $('c-seg').textContent = '0:30';
    $('c-reloj-tit').textContent = tr('Cuenta atrás'); $('c-reloj-sub').textContent = tr('Pulsa para empezar 30 s');
  }
  $('c-reloj').onclick = function () {
    if (relojClase) { pararReloj(); return; }
    var t0 = Date.now(), dur = 30000;
    $('c-reloj-tit').textContent = tr('Pensad…'); $('c-reloj-sub').textContent = tr('Pulsa para parar');
    relojClase = setInterval(function () {
      var r = Math.max(0, dur - (Date.now() - t0));
      $('c-arco').setAttribute('stroke-dashoffset', 238.8 * (1 - r / dur));
      $('c-seg').textContent = '0:' + String(Math.ceil(r / 1000)).padStart(2, '0');
      if (r <= 0) {
        clearInterval(relojClase); relojClase = null;
        $('c-reloj').classList.add('fin'); $('c-reloj-tit').textContent = tr('¡Tiempo!'); $('c-reloj-sub').textContent = tr('Pulsa para reiniciar');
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
    document.body.classList.toggle('en-hoja', m === 'hoja');
    $('hoja-vista').hidden = m !== 'hoja';
    $('banda').style.display = '';
    if (m !== 'reto') { clearInterval(relojReto); R = null; }
    if (m !== 'clase') pararRelojSiHay();
    reiniciarModo();
  }
  function pararRelojSiHay() { if (relojClase) pararReloj(); }
  function reiniciarModo() {
    if (modo === 'practicar') { ej = elegir(true); pintarEjercicio(); }
    else if (modo === 'reto') { $('banda').style.display = ''; empezarReto(); }
    else if (modo === 'hoja') { cerrarPorque(); if (window.HOJA) window.HOJA.pintar(); }
    else empezarClase(false);
  }
  document.querySelectorAll('.pestanas button').forEach(function (b) { b.onclick = function () { cambiarModo(b.dataset.m); }; });


  // ---------- Elementos que pueden salir (tabla periódica de Ajustes) ----------
  var FILAS = [
    'H . . . . . . . . . . . . . . . . He', 'Li Be . . . . . . . . . . B C N O F Ne', 'Na Mg . . . . . . . . . . Al Si P S Cl Ar',
    'K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr', 'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe',
    'Cs Ba La Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn', 'Fr Ra Ac Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'
  ].map(function (r) { return r.split(' '); });
  var Z = {};
  (function () {
    var z = 1;
    'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La'.split(' ').forEach(function (s) { Z[s] = z++; });
    z = 72; 'Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn'.split(' ').forEach(function (s) { Z[s] = z++; });
    Z.Fr = 87; Z.Ra = 88; Z.Ac = 89;
    z = 104; 'Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ').forEach(function (s) { Z[s] = z++; });
  })();
  var ELEGIBLES = Object.keys(BANCO).filter(function (x) { return !FIJOS[x]; });
  function claseCelda(x, sel) {
    if (FIJOS[x]) return 'fijo';
    if (!BANCO[x]) return 'nunca';
    var on = !sel || sel.indexOf(x) >= 0;
    return NO_METAL[x] ? (on ? 'n' : 'offn') : (on ? 'm' : 'offm');
  }
  function pintarMiniTabla() {
    var h = '';
    FILAS.forEach(function (r) {
      r.forEach(function (x) {
        if (x === '.') { h += '<i></i>'; return; }
        var c = claseCelda(x, G.el);
        h += '<i class="' + (c === 'fijo' ? 'fijo' : c === 'm' ? 'm' : c === 'n' ? 'n' : 'd') + '"></i>';
      });
    });
    $('mini-tabla').innerHTML = h;
    var n = G.el ? G.el.length : ELEGIBLES.length;
    $('el-cuenta').innerHTML = G.el ? tr('<b>{a}</b> de {b} elegidos', { a: n, b: ELEGIBLES.length }) : tr('<b>Todos</b> ({n})', { n: ELEGIBLES.length });
    $('el-tit').textContent = tr(elProfe ? 'Elegidos por tu profe' : 'Elementos que pueden salir');
  }
  var SEL = null; // selección mientras el panel está abierto
  var PRESETS = [
    ['todos', function () { return ELEGIBLES.slice(); }],
    ['eso', function () { return D.ELEGIDOS_ESO.filter(function (x) { return BANCO[x]; }); }],
    ['ninguno', function () { return []; }]
  ];
  var SUMAS = {
    alcalinos: ['Li', 'Na', 'K', 'Rb', 'Cs'], terreos: ['Be', 'Mg', 'Ca', 'Sr', 'Ba'], halogenos: ['F', 'Cl', 'Br', 'I'],
    transicion: FILAS.slice(3).reduce(function (a, r) { return a.concat(r.slice(2, 12)); }, [])
  };
  function igual(a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) >= 0; }); }
  function abrirElementos() {
    SEL = (G.el || ELEGIBLES).slice();
    pintarElementos();
    var d = $('panel-el');
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  function pintarElementos(foco) {
    var tp = '';
    FILAS.forEach(function (r) {
      r.forEach(function (x) {
        if (x === '.') { tp += '<span class="c vacio"></span>'; return; }
        var c = claseCelda(x, SEL), dis = c === 'fijo' || c === 'nunca';
        var est = c === 'fijo' ? tr(', siempre') : c === 'nunca' ? tr(', no sale en ningún compuesto') : '';
        tp += '<button type="button" class="c ' + c + '" data-el="' + x + '"' + (dis ? ' disabled' : ' aria-pressed="' + (c === 'm' || c === 'n') + '"') +
          ' aria-label="' + (E[x] ? E[x].n : x) + est + '"><small>' + Z[x] + '</small>' + x + '</button>';
      });
    });
    $('tp').innerHTML = tp;
    if (foco) { var f = $('tp').querySelector('[data-el="' + foco + '"]'); if (f) f.focus(); }
    // Presets
    document.querySelectorAll('#presets [data-p]').forEach(function (b) {
      var p = PRESETS.filter(function (x) { return x[0] === b.dataset.p; })[0];
      b.classList.toggle('on', !!p && igual(p[1](), SEL));
    });
    $('preset-todos').textContent = tr('Todos ({n})', { n: ELEGIBLES.length });
    // Resumen por familia
    var res = '', aviso = '', total = 0, peor = null;
    D.GRUPOS.forEach(function (gr) {
      res += '<div class="grupo-fam">' + gr.n + ' · ' + gr.curso + '</div>';
      D.FAMILIAS.filter(function (f) { return f.grupo === gr.id; }).forEach(function (f) {
        var on = G.familias.indexOf(f.id) >= 0;
        var l = INFO.filter(function (i) { return i.fam === f.id && permitido(i, SEL); });
        if (on) total += l.length;
        var cls = !on ? 'off' : l.length < 6 ? 'cero' : '';
        res += '<div class="rfila ' + cls + '"><span>' + f.n + '</span><b>' + l.length + '</b></div>';
        if (on && l.length < 6 && (peor === null || l.length < peor)) {
          peor = l.length;
          // ¿Qué elementos sin marcar darían más compuestos de esa familia?
          var cuenta = {};
          INFO.forEach(function (i) {
            if (i.fam !== f.id || permitido(i, SEL)) return;
            var faltan = i.els.filter(function (x) { return !FIJOS[x] && SEL.indexOf(x) < 0; });
            if (faltan.length === 1) cuenta[faltan[0]] = (cuenta[faltan[0]] || 0) + 1;
          });
          var mejores = Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a]; }).slice(0, 2);
          aviso = '<div class="aviso-cero"><b>' + f.n + ': ' + (l.length ? tr('solo {n}', { n: l.length }) : tr('ninguno')) + '.</b> ' +
            (l.length ? tr('Se repetirán mucho en un reto de 10.') + ' ' : '') + (mejores.length ? tr('Marca {x}, o desmarca la familia.', { x: mejores.join(' ' + tr('o') + ' ') }) : tr('Desmarca la familia.')) + '</div>';
        }
      });
    });
    $('resumen-filas').innerHTML = res + aviso;
    $('resumen-total').innerHTML = '<b>' + total + '</b>' + tr(total === 1 ? 'compuesto distinto' : 'compuestos distintos') + ' <span>' + tr('en tus familias') + '</span>';
    $('el-aplicar').disabled = total === 0;
    // Aniones que salen
    var vistos = {}, an = [];
    INFO.forEach(function (i) {
      if (!i.ter || G.familias.indexOf(i.fam) < 0 || !permitido(i, SEL) || i.tipo === 'acido') return;
      if (!vistos[i.an]) { vistos[i.an] = 1; an.push(i.an); }
    });
    var orden = Object.keys(D.ANIONES);
    an.sort(function (a, b) { return orden.indexOf(a) - orden.indexOf(b); });
    $('aniones').hidden = !an.length;
    $('aniones-l').innerHTML = an.map(function (k) { return '<span>' + T.ionAn(k) + ' <small>' + D.ANIONES[k].n + '</small></span>'; }).join('');
  }
  $('tp').addEventListener('click', function (e) {
    var b = e.target.closest('[data-el]'); if (!b || b.disabled) return;
    var x = b.dataset.el, i = SEL.indexOf(x);
    if (i >= 0) SEL.splice(i, 1); else SEL.push(x);
    pintarElementos(x);
  });
  $('presets').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) SEL = PRESETS.filter(function (x) { return x[0] === b.dataset.p; })[0][1]();
    else if (b.dataset.suma) SUMAS[b.dataset.suma].forEach(function (x) { if (BANCO[x] && SEL.indexOf(x) < 0) SEL.push(x); });
    pintarElementos();
  });
  $('el-cancelar').onclick = function () { $('panel-el').close(); };
  $('el-cerrar').onclick = function () { $('panel-el').close(); };
  $('el-aplicar').onclick = function () {
    G.el = igual(SEL, ELEGIBLES) ? null : SEL.slice();
    elProfe = false;
    $('panel-el').close();
    guardar(); pintarLado(); pintarTeclado(); reiniciarModo();
  };
  $('el-cambiar').onclick = abrirElementos;
  $('aj-elementos').onclick = function () { dlg.close(); abrirElementos(); };

  // ---------- Ajustes ----------
  var dlg = $('ajustes');
  function enlaceClase() {
    var u = (/\.github\.io$/.test(location.hostname) ? 'https://simulaciencia.es' : location.origin) + location.pathname + '?familias=' + G.familias.join(',') + '&sentido=' + G.sentido + '&nom=' + G.nom.join(',') + (G.concreta ? '&concreta=1' : '') + (G.antigua ? '&antigua=1' : '') + (G.el ? '&el=' + G.el.join(',') : '') + (LG.lang !== 'es' ? '&lang=' + LG.lang : '');
    return location.protocol === 'file:' ? 'https://…/?' + u.split('?')[1] : u;
  }
  window.ENLACE_CLASE = enlaceClase;
  $('btn-ajustes').onclick = function () {
    $('aj-antigua').checked = G.antigua;
    $('aj-enlace').value = enlaceClase();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  };
  $('aj-antigua').onchange = function () { G.antigua = this.checked; guardar(); $('aj-enlace').value = enlaceClase(); };
  $('aj-copiar').onclick = function () {
    var b = this, v = $('aj-enlace').value;
    var hecho = function () { b.textContent = tr('¡Copiado!'); setTimeout(function () { b.textContent = tr('Copiar'); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(hecho, function () { $('aj-enlace').select(); });
    else { $('aj-enlace').select(); document.execCommand('copy'); hecho(); }
  };
  $('aj-borrar').onclick = function () {
    var b = this;
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = tr('Pulsa otra vez para borrarlo'); return; }
    G.racha = 0; G.mejor = 0; G.dom = {}; G.repaso = []; G.n = 1; G.mejorReto = null;
    guardar(); pintarLado(); b.dataset.seguro = ''; b.textContent = tr('Borrado');
    setTimeout(function () { b.textContent = tr('Borrar mi progreso'); }, 1600);
  };
  dlg.addEventListener('close', function () { if (modo === 'practicar' && ej && !ej.resuelto && !entrada.readOnly) entrada.focus({ preventScroll: true }); });

  // ---------- Arranque ----------
  pintarLado();
  pintarTeclado();
  window.__inorg = { G: G, INFO: INFO, FAM: FAM, GRUPO: GRUPO, CURSO: CURSO, pool: pool, esc: esc, q: q, nombresVis: nombresVis, enlaceClase: function () { return enlaceClase(); } };
  var m0 = /^(reto|clase|hoja)$/.test(q.get('modo') || '') ? q.get('modo') : 'practicar';
  if ((m0 === 'clase' || m0 === 'hoja') && window.innerWidth <= 760) m0 = 'practicar';
  window.__inorg.arrancar = function () { cambiarModo(m0); };
  if (m0 !== 'hoja') window.__inorg.arrancar();
})();
