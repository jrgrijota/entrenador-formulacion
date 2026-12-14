// Entrenador de formulación · Orgánica: química del motor.
// Moléculas como grafos (átomos pesados y enlaces; los H se deducen de la valencia),
// comparación de moléculas (isomorfismo), nombre IUPAC 2013 en español y lectura de nombres.
// Sirve en el navegador (window.QO) y en Node (herramientas).
(function (raiz) {
  'use strict';
  var VAL = { C: 4, O: 2, N: 3, F: 1, Cl: 1, Br: 1, I: 1 };
  var HAL = { F: 'fluoro', Cl: 'cloro', Br: 'bromo', I: 'yodo' };
  var RAIZ = ['', 'met', 'et', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec'];
  var MULT = ['', '', 'di', 'tri', 'tetra', 'penta', 'hexa'];
  var SENIOR = ['acido', 'ester', 'amida', 'nitrilo', 'aldehido', 'cetona', 'alcohol', 'amina'];
  var TERMINAL = { acido: 1, ester: 1, amida: 1, aldehido: 1, nitrilo: 1 };
  var SUF = { acido: 'oico', ester: 'oato', amida: 'amida', nitrilo: 'nitrilo', aldehido: 'al', cetona: 'ona', alcohol: 'ol', amina: 'amina' };
  var GRUPO_TXT = { acido: 'el grupo –COOH', ester: 'el grupo –COO–', amida: 'el grupo –CONH₂', nitrilo: 'el grupo –C≡N', aldehido: 'el grupo –CHO', cetona: 'el C=O', alcohol: 'el C del –OH', amina: 'el C del –NH₂' };
  var GRUPO_CORTO = { acido: '–COOH', ester: '–COO–', amida: '–CONH₂', nitrilo: '–C≡N', aldehido: '–CHO', cetona: 'C=O', alcohol: '–OH', amina: '–NH₂' };
  var ALQ = ['', 'metil', 'etil', 'propil', 'butil', 'pentil', 'hexil'];
  var ALCOXI = ['', 'metoxi', 'etoxi', 'propoxi', 'butoxi'];

  function al(t) { return ('a ' + t).replace(/^a el C del /, 'al ').replace(/^a el /, 'al '); }
  function sinTildes(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  /* ================= Moléculas ================= */
  function nueva() { return { a: [], b: [] }; }
  function atomo(m, e, ar) { m.a.push({ e: e, ar: ar ? 1 : 0 }); m._p = 0; return m.a.length - 1; }
  function enlace(m, i, j, o) { m.b.push([i, j, o]); m._p = 0; }
  function copia(m) { return { a: m.a.map(function (x) { return { e: x.e, ar: x.ar }; }), b: m.b.map(function (x) { return x.slice(); }) }; }
  function prep(m) {
    if (m._p) return m;
    var nb = m.a.map(function () { return []; });
    m.b.forEach(function (x) { nb[x[0]].push({ j: x[1], o: x[2] }); nb[x[1]].push({ j: x[0], o: x[2] }); });
    m.nb = nb;
    m.h = m.a.map(function (a, i) { var s = 0; nb[i].forEach(function (x) { s += x.o; }); return Math.round(VAL[a.e] - s); });
    m._p = 1;
    return m;
  }
  function orden(m, i, j) { prep(m); for (var k = 0; k < m.nb[i].length; k++) if (m.nb[i][k].j === j) return m.nb[i][k].o; return 0; }
  function formula(m) {
    prep(m); var c = {};
    m.a.forEach(function (a, i) { c[a.e] = (c[a.e] || 0) + 1; c.H = (c.H || 0) + Math.max(0, m.h[i]); });
    return c;
  }
  // Átomos con más enlaces de los que admite su valencia
  function excesos(m) { prep(m); var r = []; m.h.forEach(function (h, i) { if (h < 0) r.push(i); }); return r; }

  /* ================= ¿Es la misma molécula? ================= */
  function hashS(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function invariantes(m) {
    prep(m);
    var inv = m.a.map(function (a, i) {
      return a.e + (a.ar ? 'a' : '') + m.nb[i].length + 'h' + m.h[i] + 'b' + m.nb[i].map(function (x) { return x.o; }).sort().join('');
    });
    for (var r = 0; r < 3; r++) {
      inv = inv.map(function (v, i) { return hashS(v + '|' + m.nb[i].map(function (x) { return inv[x.j] + '~' + x.o; }).sort().join(',')); });
    }
    return inv;
  }
  // Devuelve una correspondencia átomo a átomo (m1 → m2) o null
  function iso(m1, m2) {
    var n = m1.a.length;
    if (n !== m2.a.length || m1.b.length !== m2.b.length) return null;
    var i1 = invariantes(m1), i2 = invariantes(m2);
    if (i1.slice().sort().join() !== i2.slice().sort().join()) return null;
    var ord = [], vis = {};
    for (var s = 0; s < n; s++) {
      if (vis[s]) continue;
      var cola = [s]; vis[s] = 1;
      while (cola.length) { var x = cola.shift(); ord.push(x); m1.nb[x].forEach(function (y) { if (!vis[y.j]) { vis[y.j] = 1; cola.push(y.j); } }); }
    }
    var map = new Array(n).fill(-1), usado = new Array(n).fill(false);
    function rec(k) {
      if (k === n) return true;
      var i = ord[k];
      for (var j = 0; j < n; j++) {
        if (usado[j] || i2[j] !== i1[i]) continue;
        var ok = true;
        for (var t = 0; t < k; t++) { var p = ord[t]; if (orden(m1, i, p) !== orden(m2, j, map[p])) { ok = false; break; } }
        if (!ok) continue;
        map[i] = j; usado[j] = true;
        if (rec(k + 1)) return true;
        map[i] = -1; usado[j] = false;
      }
      return false;
    }
    return rec(0) ? map : null;
  }
  function iguales(a, b) { return !!iso(a, b); }

  /* ================= Grupos funcionales ================= */
  function grupos(m) {
    prep(m);
    var n = m.a.length, G = [], rol = new Array(n).fill(null), fuera = null;
    var esC = function (i) { return m.a[i].e === 'C'; };
    for (var i = 0; i < n && !fuera; i++) {
      var e = m.a[i].e;
      if (e === 'O' || e === 'N') {
        m.nb[i].forEach(function (x) { if (!esC(x.j)) fuera = 'heteroatomos unidos'; });
        if (e === 'O' && m.nb[i].length === 0) fuera = 'átomo suelto';
      }
      if (HAL[e]) { if (m.nb[i].length !== 1 || !esC(m.nb[i][0].j)) fuera = 'halógeno suelto'; }
    }
    if (fuera) return { fuera: fuera };
    for (i = 0; i < n; i++) {
      if (!esC(i)) continue;
      var oD = [], oH = [], oR = [], nT = [], nS = [], X = [], cN = 0;
      m.nb[i].forEach(function (x) {
        var e = m.a[x.j].e;
        if (e === 'C') cN++;
        else if (e === 'O') { if (x.o === 2) oD.push(x.j); else if (m.nb[x.j].length === 1) oH.push(x.j); else oR.push(x.j); }
        else if (e === 'N') { if (x.o === 3) nT.push(x.j); else if (x.o === 1) nS.push(x.j); else fuera = 'C=N'; }
        else X.push(x.j);
      });
      if (oD.length > 1 || nT.length > 1 || (oD.length && nT.length)) { fuera = 'carbono raro'; break; }
      if (m.a[i].ar && (oD.length || nT.length)) { fuera = 'anillo raro'; break; }
      if (oD.length && oH.length) { G.push({ t: 'acido', c: i, at: [oD[0], oH[0]] }); rol[oD[0]] = rol[oH[0]] = 'acido'; oH.shift(); }
      else if (oD.length && oR.length) { G.push({ t: 'ester', c: i, at: [oD[0], oR[0]], o: oR[0] }); rol[oD[0]] = rol[oR[0]] = 'ester'; oR.shift(); }
      else if (oD.length && nS.length) { G.push({ t: 'amida', c: i, at: [oD[0], nS[0]], n: nS[0] }); rol[oD[0]] = rol[nS[0]] = 'amida'; nS.shift(); }
      else if (nT.length) { if (cN > 1 || m.nb[i].length > 2) { fuera = 'nitrilo raro'; break; } G.push({ t: 'nitrilo', c: i, at: [nT[0]] }); rol[nT[0]] = 'nitrilo'; }
      else if (oD.length) { var t = cN <= 1 ? 'aldehido' : 'cetona'; G.push({ t: t, c: i, at: [oD[0]] }); rol[oD[0]] = t; }
      oH.forEach(function (o) { G.push({ t: 'alcohol', c: i, at: [o] }); rol[o] = 'alcohol'; });
    }
    if (fuera) return { fuera: fuera };
    for (i = 0; i < n; i++) {
      if (rol[i]) continue;
      var el = m.a[i].e;
      if (el === 'O') {
        if (m.nb[i].length === 2) {
          var acil = m.nb[i].some(function (x) { return G.some(function (g) { return g.c === x.j && (g.t === 'ester' || g.t === 'acido' || g.t === 'amida' || g.t === 'aldehido' || g.t === 'cetona'); }); });
          if (acil) return { fuera: 'anhídrido' };
          rol[i] = 'eter'; G.push({ t: 'eter', at: [i], cs: m.nb[i].map(function (x) { return x.j; }) });
        }
      } else if (el === 'N') {
        if (m.nb[i].some(function (x) { return G.some(function (g) { return g.c === x.j && g.t !== 'alcohol'; }); })) return { fuera: 'N raro' };
        rol[i] = 'amina'; G.push({ t: 'amina', n: i, at: [i], cs: m.nb[i].map(function (x) { return x.j; }) });
      }
    }
    return { G: G, rol: rol };
  }
  function anillos(m) {
    prep(m);
    var n = m.a.length, comp = 0, vis = {};
    for (var s = 0; s < n; s++) { if (vis[s]) continue; comp++; var st = [s]; vis[s] = 1; while (st.length) { var x = st.pop(); m.nb[x].forEach(function (y) { if (!vis[y.j]) { vis[y.j] = 1; st.push(y.j); } }); } }
    return { ciclos: m.b.length - n + comp, comp: comp };
  }
  function anilloBenceno(m) {
    var ar = []; m.a.forEach(function (a, i) { if (a.ar) ar.push(i); });
    if (ar.length !== 6) return null;
    var ord = [ar[0]], prev = -1;
    for (var k = 0; k < 5; k++) {
      var cur = ord[ord.length - 1];
      var sig = m.nb[cur].filter(function (x) { return m.a[x.j].ar && x.j !== prev && x.o === 1.5; })[0];
      if (!sig) return null;
      prev = cur; ord.push(sig.j);
    }
    if (orden(m, ord[5], ord[0]) !== 1.5) return null;
    return ord;
  }

  /* ================= Comparación de puntuaciones ================= */
  function cmp(a, b) {
    if (Array.isArray(a)) {
      for (var i = 0; i < Math.min(a.length, b.length); i++) { var c = cmp(a[i], b[i]); if (c) return c; }
      return a.length - b.length;
    }
    if (typeof a === 'string') return a < b ? -1 : a > b ? 1 : 0;
    return a - b;
  }
  function alfa(a, b) { return a.localeCompare(b, 'es'); }

  // Cadena lineal de alquilo que empieza en x (viniendo de «desde»): longitud o 0 si no es un alquilo lineal saturado
  function alquiloLineal(m, x, desde, permitido) {
    var k = 0, prev = desde, cur = x;
    while (true) {
      if (m.a[cur].e !== 'C' || m.a[cur].ar || (permitido && !permitido(cur))) return 0;
      k++;
      var otros = m.nb[cur].filter(function (y) { return y.j !== prev; });
      if (m.nb[cur].some(function (y) { return y.o !== 1; })) return 0;
      if (otros.length === 0) return k <= 6 ? k : 0;
      if (otros.length > 1) return 0;
      prev = cur; cur = otros[0].j;
    }
  }

  /* ================= Nombre IUPAC (2013) ================= */
  function nombrar(m) {
    prep(m);
    if (!m.a.length) return { error: 'vacía' };
    if (excesos(m).length) return { error: 'valencia' };
    if (!m.a.some(function (a) { return a.e === 'C'; })) return { error: 'sin carbono' };
    var an = anillos(m);
    if (an.comp > 1) return { error: 'trozos sueltos' };
    var gr = grupos(m);
    if (gr.fuera) return { error: gr.fuera };
    if (an.ciclos) {
      if (an.ciclos !== 1) return { error: 'anillo' };
      if (m.a.some(function (a) { return a.ar; })) { var ord = anilloBenceno(m); if (!ord) return { error: 'anillo' }; return nombrarBenceno(m, gr, ord); }
      var cic = anilloSimple(m);
      if (!cic) return { error: 'anillo' };
      return nombrarCiclo(m, gr, cic);
    }
    if (m.a.some(function (a) { return a.ar; })) return { error: 'aromático suelto' };
    return nombrarCadena(m, gr);
  }

  function prefijoTxt(lista, conLoc) {
    // lista: [{n, loc}] → grupos alfabéticos «2,3-dimetil»
    var por = {};
    lista.forEach(function (p) { (por[p.n] = por[p.n] || []).push(p.loc); });
    var noms = Object.keys(por).sort(alfa);
    return noms.map(function (nm) {
      var locs = por[nm].slice().sort(function (a, b) { return a === 'N' ? -1 : b === 'N' ? 1 : a - b; });
      var siempre = locs.some(function (l) { return l === 'N'; });
      return ((conLoc || siempre) ? locs.join(',') + '-' : '') + MULT[locs.length] + nm;
    });
  }
  function unirPrefijos(partes) {
    var s = '';
    partes.forEach(function (p, i) { s += (i && /^[\dN]/.test(p) ? '-' : '') + p; });
    return s;
  }

  function nombrarCadena(m, gr) {
    var G = gr.G, n = m.a.length;
    var princ = null;
    SENIOR.forEach(function (t) { if (!princ && G.some(function (g) { return g.t === t; })) princ = t; });
    var gp = G.filter(function (g) { return g.t === princ; });
    if (princ === 'ester' && gp.length > 1) return { error: 'varios ésteres' };
    var nitriloC = {};
    G.forEach(function (g) { if (g.t === 'nitrilo' && princ !== 'nitrilo') nitriloC[g.c] = 1; });
    var elegible = function (i) { return m.a[i].e === 'C' && !nitriloC[i]; };
    var grupoDe = {}; G.forEach(function (g) { if (g.c != null) (grupoDe[g.c] = grupoDe[g.c] || []).push(g); });
    // Caminos simples entre carbonos elegibles
    var caminos = [];
    for (var s = 0; s < n; s++) {
      if (!elegible(s)) continue;
      (function dfs(p) {
        caminos.push(p.slice());
        var u = p[p.length - 1];
        m.nb[u].forEach(function (x) { if (elegible(x.j) && p.indexOf(x.j) < 0) { p.push(x.j); dfs(p); p.pop(); } });
      })([s]);
    }
    var mejor = null, mejorV = null;
    caminos.forEach(function (P) {
      var ev = evaluar(m, G, princ, P, elegible, nitriloC);
      if (!ev) return;
      if (!mejor || cmp(ev.p13, mejor.p13) < 0) mejor = ev;
      if (!mejorV || cmp(ev.pV, mejorV.pV) < 0) mejorV = ev;
    });
    if (!mejor) return { error: 'sin cadena' };
    var r = montarNombre(mejor, princ);
    r.cadena = mejor.P; r.princ = princ; r.ev = mejor;
    var setA = mejor.P.slice().sort().join(), setB = mejorV.P.slice().sort().join();
    r.difiere = setA !== setB;
    r.grupos = G;
    return r;
  }

  function evaluar(m, G, princ, P, elegible, nitriloC) {
    var L = P.length, pos = {};
    P.forEach(function (a, i) { pos[a] = i + 1; });
    var locP = [], usado = {}, pref = [], nPrinc = 0, esterAlq = 0, invalido = false;
    G.forEach(function (g) {
      if (g.t !== princ) return;
      if (g.t === 'amina') {
        var enCad = g.cs.filter(function (c) { return pos[c]; });
        if (!enCad.length) return;
        nPrinc++; locP.push(pos[enCad[0]]); usado[g.n] = 1;
        g.cs.forEach(function (c) {
          if (c === enCad[0]) return;
          var k = alquiloLineal(m, c, g.n);
          if (!k) invalido = true; else pref.push({ n: ALQ[k], loc: 'N', at: c });
        });
        return;
      }
      if (pos[g.c] == null) return;
      if (TERMINAL[g.t] && pos[g.c] !== 1 && pos[g.c] !== L) { invalido = true; return; }
      if (g.t === 'cetona' && (pos[g.c] === 1 || pos[g.c] === L)) {
        if (m.nb[g.c].some(function (x) { return m.a[x.j].e === 'C' && !pos[x.j]; })) { invalido = true; return; }
      }
      nPrinc++; locP.push(pos[g.c]);
      g.at.forEach(function (a) { usado[a] = 1; });
      if (g.t === 'ester') {
        var oc = m.nb[g.o].filter(function (x) { return x.j !== g.c; })[0].j;
        var k = alquiloLineal(m, oc, g.o); if (!k) invalido = true; else esterAlq = k;
      }
      if (g.t === 'amida') {
        m.nb[g.n].forEach(function (x) { if (x.j === g.c) return; var k = alquiloLineal(m, x.j, g.n); if (!k) invalido = true; else pref.push({ n: ALQ[k], loc: 'N', at: x.j }); });
      }
    });
    if (invalido) return null;
    if (princ === 'ester' && !nPrinc) return null;
    // Sustituyentes de la cadena
    P.forEach(function (a) {
      m.nb[a].forEach(function (x) {
        var j = x.j;
        if (pos[j] || usado[j]) return;
        var e = m.a[j].e, loc = pos[a];
        if (HAL[e]) pref.push({ n: HAL[e], loc: loc, at: j });
        else if (e === 'C') {
          if (nitriloC[j]) { pref.push({ n: 'ciano', loc: loc, at: j }); return; }
          var k = alquiloLineal(m, j, a);
          if (!k) invalido = true; else pref.push({ n: ALQ[k], loc: loc, at: j });
        } else if (e === 'O') {
          if (x.o === 2) pref.push({ n: 'oxo', loc: loc, at: j });
          else if (m.nb[j].length === 1) pref.push({ n: 'hidroxi', loc: loc, at: j });
          else {
            var oc = m.nb[j].filter(function (y) { return y.j !== a; })[0].j;
            var k2 = alquiloLineal(m, oc, j);
            if (!k2 || k2 > 4) invalido = true; else pref.push({ n: ALCOXI[k2], loc: loc, at: j });
          }
        } else if (e === 'N') {
          if (m.nb[j].length === 1 && x.o === 1) pref.push({ n: 'amino', loc: loc, at: j }); else invalido = true;
        }
      });
    });
    if (invalido) return null;
    var dob = [], tri = [];
    for (var i = 0; i < L - 1; i++) { var o = orden(m, P[i], P[i + 1]); if (o === 2) dob.push(i + 1); else if (o === 3) tri.push(i + 1); }
    var mult = dob.concat(tri).sort(function (a, b) { return a - b; });
    locP.sort(function (a, b) { return a - b; });
    var locPref = pref.filter(function (p) { return p.loc !== 'N'; }).map(function (p) { return p.loc; }).sort(function (a, b) { return a - b; });
    var alf = pref.filter(function (p) { return p.loc !== 'N'; }).slice().sort(function (a, b) { return alfa(a.n, b.n) || a.loc - b.loc; }).map(function (p) { return p.loc; });
    var nPref = pref.length;
    var p13 = [-nPrinc, -L, -mult.length, -dob.length, locP, mult, dob, -nPref, locPref, alf];
    var pV = [-nPrinc, -mult.length, -L, -dob.length, locP, mult, dob, -nPref, locPref, alf];
    return { P: P, L: L, pos: pos, locP: locP, dob: dob, tri: tri, pref: pref, esterAlq: esterAlq, nPrinc: nPrinc, p13: p13, pV: pV };
  }

  function montarNombre(ev, princ) {
    var L = ev.L, raiz = RAIZ[L];
    if (!raiz) return { error: 'cadena larga' };
    var suf = princ && ev.nPrinc ? princ : null;
    var term = suf && TERMINAL[suf];
    var nPref = ev.pref.filter(function (p) { return p.loc !== 'N'; }).length, nSuf = suf && !term ? ev.locP.length : 0;
    // Con 1 C no hay localizadores; con 2 C el enlace múltiple no lo necesita y un solo grupo tampoco
    var sinLoc = L === 1 || (L === 2 && nPref + nSuf <= 1 && !(term && nPref));
    var sinLocI = L <= 2;
    function armar(locPre, locSuf, viejo) {
      var pre = unirPrefijos(prefijoTxt(ev.pref, locPre));
      var insat = '', lead = '', st = raiz;
      var partes = [];
      if (ev.dob.length) partes.push({ locs: ev.dob, k: ev.dob.length, t: 'en' });
      if (ev.tri.length) partes.push({ locs: ev.tri, k: ev.tri.length, t: 'in' });
      if (!partes.length) insat = 'an';
      else {
        if (partes[0].k > 1) st += 'a';
        partes.forEach(function (pt, i) {
          if (viejo && i === 0 && !sinLocI) { lead = pt.locs.join(','); insat += MULT[pt.k] + pt.t; }
          else insat += (!sinLocI ? '-' + pt.locs.join(',') + '-' : '') + MULT[pt.k] + pt.t;
        });
      }
      var fin;
      if (!suf) fin = 'o';
      else {
        var k = ev.locP.length, sx = MULT[k] + SUF[suf];
        var conO = /^[^aeiou]/.test(sx);
        var locs = term || !locSuf ? '' : ev.locP.join(',');
        if (viejo && !lead && locs) { lead = locs; locs = ''; }
        fin = (conO ? 'o' : '') + (locs ? '-' + locs + '-' : '') + sx;
      }
      var cuerpo = st + insat + fin;
      if (lead) cuerpo = lead + '-' + cuerpo;
      var nombre = pre ? (lead ? pre + '-' + cuerpo : pre + cuerpo) : cuerpo;
      if (suf === 'acido') nombre = 'ácido ' + nombre;
      if (suf === 'ester') nombre = nombre + ' de ' + ALQ[ev.esterAlq] + 'o';
      return nombre;
    }
    var nombre = armar(!sinLoc, !sinLoc, false);
    var verdes = [nombre];
    var mas = function (x) { if (verdes.indexOf(x) < 0) verdes.push(x); };
    if (L === 2) { mas(armar(true, true, false)); if (nPref + nSuf <= 1 || (nSuf === 1 && nPref === 1)) mas(armar(nPref > 0 && nSuf > 0, false, false)); if (nPref + nSuf <= 1) mas(armar(false, false, false)); }
    var antiguas = [];
    if (L > 2 && (ev.dob.length || ev.tri.length || (suf && !term))) { var v = armar(true, true, true); if (verdes.indexOf(v) < 0) antiguas.push(v); }
    // Partes para «Ver por qué»
    var nucleo = (function () {
      var ev2 = { L: ev.L, dob: ev.dob, tri: ev.tri, pref: [], locP: [], nPrinc: 0, esterAlq: 0 };
      return montarNombre1(ev2, sinLocI, null, sinLoc);
    })();
    var padre = (function () {
      var ev2 = { L: ev.L, dob: ev.dob, tri: ev.tri, pref: [], locP: ev.locP, nPrinc: ev.nPrinc, esterAlq: ev.esterAlq };
      return montarNombre1(ev2, sinLocI, suf, sinLoc);
    })();
    return { nombre: nombre, verdes: verdes, antiguas: antiguas, nucleo: nucleo, padre: padre, raiz: raiz, L: L, sinLoc: sinLoc };
  }
  // Versión reducida (sin prefijos) para los pasos de la explicación
  function montarNombre1(ev, sinLoc, suf, sinLocS) {
    var raiz = RAIZ[ev.L], st = raiz, insat = '';
    var partes = [];
    if (ev.dob.length) partes.push({ locs: ev.dob, t: 'en' });
    if (ev.tri.length) partes.push({ locs: ev.tri, t: 'in' });
    if (!partes.length) insat = 'an';
    else { if (partes[0].locs.length > 1) st += 'a'; partes.forEach(function (pt) { insat += (sinLoc ? '' : '-' + pt.locs.join(',') + '-') + MULT[pt.locs.length] + pt.t; }); }
    if (!suf) return st + insat + 'o';
    var term = TERMINAL[suf], sx = MULT[ev.locP.length] + SUF[suf], conO = /^[^aeiou]/.test(sx);
    var n = st + insat + (conO ? 'o' : '') + (term || sinLocS ? '' : '-' + ev.locP.join(',') + '-') + sx;
    if (suf === 'acido') n = 'ácido ' + n;
    if (suf === 'ester') n += ' de ' + ALQ[ev.esterAlq] + 'o';
    return n;
  }

  // El único ciclo de la molécula, en orden: se quitan las hojas hasta que solo queda el anillo
  function anilloSimple(m) {
    prep(m);
    var n = m.a.length, gr = m.nb.map(function (l) { return l.length; }), fuera = {}, cambia = true;
    while (cambia) { cambia = false; for (var i = 0; i < n; i++) if (!fuera[i] && gr[i] <= 1) { fuera[i] = 1; cambia = true; m.nb[i].forEach(function (x) { if (!fuera[x.j]) gr[x.j]--; }); } }
    var en = []; for (i = 0; i < n; i++) if (!fuera[i]) en.push(i);
    if (en.length < 3 || en.length > 6 || en.some(function (a) { return m.a[a].e !== 'C'; })) return null;
    var ord = [en[0]], prev = -1;
    while (ord.length < en.length) {
      var cur = ord[ord.length - 1], sig = m.nb[cur].filter(function (x) { return !fuera[x.j] && x.j !== prev && ord.indexOf(x.j) < 0; })[0];
      if (!sig) return null; prev = cur; ord.push(sig.j);
    }
    return ord;
  }
  // Cicloalcanos, cicloalquenos, cicloalcanoles y cicloalcanonas con ramas sencillas
  function nombrarCiclo(m, gr, ring) {
    var n = ring.length, enA = {}; ring.forEach(function (a, i) { enA[a] = i + 1; });
    var subs = [], malo = false, dobles = [], ohs = [], oxos = [];
    ring.forEach(function (a, idx) {
      var sig = ring[(idx + 1) % n], o = orden(m, a, sig);
      if (o === 2) dobles.push(idx); else if (o !== 1) malo = true;
      m.nb[a].forEach(function (x) {
        if (enA[x.j]) return;
        var j = x.j, e = m.a[j].e;
        if (HAL[e]) subs.push({ n: HAL[e], at: a, idx: idx, sub: j });
        else if (e === 'O' && x.o === 2) oxos.push({ idx: idx, at: a, o: j });
        else if (e === 'O' && m.nb[j].length === 1) ohs.push({ idx: idx, at: a, o: j });
        else if (e === 'C' && x.o === 1 && !gr.G.some(function (g) { return g.c === j; })) { var k = alquiloLineal(m, j, a); if (k && k <= 4) subs.push({ n: ALQ[k], at: a, idx: idx, sub: j, k: k }); else malo = true; }
        else malo = true;
      });
    });
    if (malo) return { error: 'sustituyente del anillo' };
    if (dobles.length + ohs.length + oxos.length > 1) return { error: 'dos grupos en el anillo' };
    var tipo = oxos.length ? 'ona' : ohs.length ? 'ol' : dobles.length ? 'eno' : 'ano', mejor = null;
    for (var st = 0; st < n; st++) for (var dir = -1; dir <= 1; dir += 2) {
      if (tipo === 'ona' && st !== oxos[0].idx) continue;
      if (tipo === 'ol' && st !== ohs[0].idx) continue;
      // El doble enlace va siempre entre el 1 y el 2
      if (tipo === 'eno' && !((st === dobles[0] && dir === 1) || (st === (dobles[0] + 1) % n && dir === -1))) continue;
      var num = {}; for (var k = 0; k < n; k++) num[ring[((st + dir * k) % n + n) % n]] = k + 1;
      var pref = subs.map(function (s) { return { n: s.n, loc: num[s.at], at: s.sub }; });
      var locs = pref.map(function (p) { return p.loc; }).sort(function (a, b) { return a - b; });
      var alf2 = pref.slice().sort(function (a, b) { return alfa(a.n, b.n) || a.loc - b.loc; }).map(function (p) { return p.loc; });
      var sc = [locs, alf2];
      if (!mejor || cmp(sc, mejor.sc) < 0) mejor = { sc: sc, num: num, pref: pref, P: ring.slice().sort(function (a, b) { return num[a] - num[b]; }) };
    }
    var raiz = 'ciclo' + RAIZ[n], hayPref = mejor.pref.length > 0;
    var conLoc = hayPref && (tipo !== 'ano' || mejor.pref.length > 1);
    var pre = unirPrefijos(prefijoTxt(mejor.pref, conLoc));
    var corto = { ano: raiz + 'ano', eno: raiz + 'eno', ol: raiz + 'anol', ona: raiz + 'anona' }[tipo];
    var largo = { ano: raiz + 'ano', eno: raiz + '-1-eno', ol: raiz + 'an-1-ol', ona: raiz + 'an-1-ona' }[tipo];
    // IUPAC 2013: si hace falta algún localizador, se escriben todos (2-metilciclohexan-1-ol)
    var nombre = pre + (hayPref ? largo : corto), verdes = [nombre];
    if (hayPref && largo !== corto) verdes.push(pre + corto);
    var grande = subs.some(function (s) { return s.k > n; });
    return { nombre: nombre, verdes: verdes, antiguas: [], cadena: mejor.P, anillo: true, ciclo: n, tipoCiclo: tipo, difiere: grande, padreAnillo: tipo === 'ol' || tipo === 'ona' ? tipo : null,
      princ: tipo === 'ol' ? 'alcohol' : tipo === 'ona' ? 'cetona' : null,
      ev: { pref: mejor.pref, pos: mejor.num, L: n, dob: tipo === 'eno' ? [1] : [], tri: [], locP: tipo === 'ol' || tipo === 'ona' ? [1] : [] }, grupos: gr.G, nucleo: corto, padre: corto };
  }
  function nombrarBenceno(m, gr, ring) {
    var enAnillo = {}; ring.forEach(function (a) { enAnillo[a] = 1; });
    var G = gr.G, subs = [], invalido = false;
    ring.forEach(function (a, idx) {
      m.nb[a].forEach(function (x) {
        if (enAnillo[x.j]) return;
        var j = x.j, e = m.a[j].e, s = null;
        if (HAL[e]) s = { n: HAL[e] };
        else if (e === 'O') {
          if (m.nb[j].length === 1) s = { n: 'hidroxi', p: 'fenol' };
          else { var oc = m.nb[j].filter(function (y) { return y.j !== a; })[0].j, k = alquiloLineal(m, oc, j); if (k && k <= 4) s = { n: ALCOXI[k] }; }
        } else if (e === 'N') { if (m.nb[j].length === 1) s = { n: 'amino', p: 'anilina' }; }
        else if (e === 'C') {
          var g = G.filter(function (g) { return g.c === j; })[0];
          if (g && g.t === 'acido') s = { n: null, p: 'benzoico' };
          else if (g && g.t === 'aldehido') s = { n: null, p: 'benzaldehido' };
          else if (!g) { var k2 = alquiloLineal(m, j, a); if (k2) s = { n: ALQ[k2] }; }
        }
        if (!s) invalido = true; else { s.at = a; s.idx = idx; s.sub = j; subs.push(s); }
      });
    });
    if (invalido) return { error: 'sustituyente del anillo' };
    var orden4 = ['benzoico', 'benzaldehido', 'fenol', 'anilina'], padre = null;
    orden4.forEach(function (p) { if (!padre && subs.some(function (s) { return s.p === p; })) padre = p; });
    if (padre && subs.filter(function (s) { return s.p === padre; }).length > 1) return { error: 'dos grupos iguales en el anillo' };
    if (subs.some(function (s) { return s.n === null && s.p !== padre; })) return { error: 'dos grupos en el anillo' };
    var principal = padre ? subs.filter(function (s) { return s.p === padre; })[0] : null;
    var mejor = null;
    for (var st = 0; st < 6; st++) for (var dir = -1; dir <= 1; dir += 2) {
      if (principal && st !== principal.idx) continue;
      var num = {}; for (var k = 0; k < 6; k++) num[ring[(st + dir * k + 12) % 6]] = k + 1;
      var pref = subs.filter(function (s) { return s !== principal; }).map(function (s) { return { n: s.n, loc: num[s.at], at: s.sub }; });
      var locs = pref.map(function (p) { return p.loc; }).sort(function (a, b) { return a - b; });
      var alf2 = pref.slice().sort(function (a, b) { return alfa(a.n, b.n) || a.loc - b.loc; }).map(function (p) { return p.loc; });
      var sc = [locs, alf2];
      if (!mejor || cmp(sc, mejor.sc) < 0) mejor = { sc: sc, num: num, pref: pref, P: ring.slice().sort(function (a, b) { return num[a] - num[b]; }) };
    }
    var nSubs = subs.length;
    var conLoc = nSubs > 1;
    var pre = unirPrefijos(prefijoTxt(mejor.pref, conLoc));
    var base = { benzoico: 'benzoico', benzaldehido: 'benzaldehído', fenol: 'fenol', anilina: 'anilina' }[padre] || 'benceno';
    var nombre = padre === 'benzoico' ? 'ácido ' + pre + base : pre + base;
    var antiguas = [];
    if (!padre && mejor.pref.length === 2) {
      var d = mejor.pref.map(function (p) { return p.loc; }).sort().join(','), pr = { '1,2': 'o', '1,3': 'm', '1,4': 'p' }[d];
      if (pr) antiguas.push(pr + '-' + unirPrefijos(prefijoTxt(mejor.pref, false)) + 'benceno');
    }
    var verdes = [nombre];
    if (nombre === 'metilbenceno') verdes.push('tolueno');
    return { nombre: nombre, verdes: verdes, antiguas: antiguas, cadena: mejor.P, anillo: true, padreAnillo: padre, princ: padre ? { benzoico: 'acido', benzaldehido: 'aldehido', fenol: 'alcohol', anilina: 'amina' }[padre] : null,
      ev: { pref: mejor.pref, pos: mejor.num, L: 6, dob: [], tri: [], locP: principal ? [1] : [] }, grupos: G, nucleo: padre === 'benzoico' ? 'ácido benzoico' : base, padre: padre === 'benzoico' ? 'ácido benzoico' : base };
  }

  /* ================= Lectura de nombres ================= */
  var SUST = {
    metil: { t: 'alq', k: 1 }, etil: { t: 'alq', k: 2 }, propil: { t: 'alq', k: 3 }, butil: { t: 'alq', k: 4 }, pentil: { t: 'alq', k: 5 }, hexil: { t: 'alq', k: 6 },
    fluoro: { t: 'hal', e: 'F' }, cloro: { t: 'hal', e: 'Cl' }, bromo: { t: 'hal', e: 'Br' }, yodo: { t: 'hal', e: 'I' }, iodo: { t: 'hal', e: 'I' },
    hidroxi: { t: 'oh' }, oxo: { t: 'oxo' }, amino: { t: 'nh2' }, ciano: { t: 'cn' },
    metoxi: { t: 'alcoxi', k: 1 }, etoxi: { t: 'alcoxi', k: 2 }, propoxi: { t: 'alcoxi', k: 3 }, butoxi: { t: 'alcoxi', k: 4 }
  };
  var RE_SUST = /^(di|tri|tetra)?(metoxi|etoxi|propoxi|butoxi|metil|etil|propil|butil|pentil|hexil|fluoro|cloro|bromo|yodo|iodo|hidroxi|oxo|amino|ciano)/;
  var RE_RAIZ = /^(met|et|prop|but|pent|hex|hept|oct|non|dec)/;
  var RE_LOC = /^(\d+|n)((?:,(?:\d+|n))*)-/;
  var KMULT = { '': 1, di: 2, tri: 3, tetra: 4 };
  var DICC = {
    'acetona': ['propan-2-ona', 'ret'], 'acido acetico': ['acido etanoico', 'ret'], 'acido formico': ['acido metanoico', 'ret'],
    'formaldehido': ['metanal', 'ret'], 'acetaldehido': ['etanal', 'ret'], 'acetileno': ['etino', 'ret'], 'tolueno': ['metilbenceno', 'ret'],
    'acetonitrilo': ['etanonitrilo', 'ret'], 'acetamida': ['etanamida', 'ret'], 'formamida': ['metanamida', 'ret'], 'glicerol': ['propano-1,2,3-triol', 'ret'],
    'bencenamina': ['anilina', 'ret'], 'etileno': ['eteno', 'ant'], 'propileno': ['propeno', 'ant'], 'cloroformo': ['triclorometano', 'ant'],
    'glicerina': ['propano-1,2,3-triol', 'ant'], 'etilenglicol': ['etano-1,2-diol', 'ant'], 'alcohol etilico': ['etanol', 'ant'], 'alcohol metilico': ['metanol', 'ant'],
    'acido propionico': ['acido propanoico', 'ant'], 'acido butirico': ['acido butanoico', 'ant'], 'acido oxalico': ['acido etanodioico', 'ant'], 'acido lactico': ['acido 2-hidroxipropanoico', 'ant'],
    'isobutano': ['2-metilpropano', 'ant'], 'neopentano': ['2,2-dimetilpropano', 'ant'], 'isopentano': ['2-metilbutano', 'ant'],
    'bencenol': ['fenol', 'ant'], 'fenilamina': ['anilina', 'ant'], 'o-xileno': ['1,2-dimetilbenceno', 'ant'], 'm-xileno': ['1,3-dimetilbenceno', 'ant'], 'p-xileno': ['1,4-dimetilbenceno', 'ant'],
    'acido bencenocarboxilico': ['acido benzoico', 'ant'], 'bencenocarbaldehido': ['benzaldehido', 'ant']
  };
  function normalizar(t) {
    return String(t).toLowerCase().replace(/[‐‑‒–—−]/g, '-').replace(/\s*-\s*/g, '-').replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ').trim();
  }
  function alqDe(w) { var i = ['met', 'et', 'prop', 'but', 'pent', 'hex'].indexOf(w); return i + 1; }

  // Convierte un nombre en una «receta» (spec) o un error legible
  function leer(txt) {
    var s = sinTildes(normalizar(txt)), fl = { ant: [], ret: null, nota: [] };
    if (!s) return { error: 'vacío' };
    if (DICC[s]) { var d = DICC[s]; if (d[1] === 'ret') fl.ret = s; else fl.ant.push('nombre antiguo'); s = d[0]; }
    var m;
    if ((m = /^acetato de (\w+)ilo$/.exec(s))) { fl.ret = 'acetato'; s = 'etanoato de ' + m[1] + 'ilo'; }
    if ((m = /^formiato de (\w+)ilo$/.exec(s))) { fl.ant.push('formiato'); s = 'metanoato de ' + m[1] + 'ilo'; }
    if ((m = /^(o|m|p|orto|meta|para)-(.+)$/.exec(s))) {
      var l = { o: '1,2', orto: '1,2', m: '1,3', meta: '1,3', p: '1,4', para: '1,4' }[m[1]];
      var r2 = /^(di)?(metil|etil|cloro|bromo|fluoro|yodo)(metil|etil|cloro|bromo|fluoro|yodo)?(benceno|fenol)$/.exec(m[2]);
      if (!r2) return { error: 'No reconozco ese nombre.' };
      fl.ant.push('o-m-p'); s = l + '-' + m[2];
    }
    if ((m = /^cianuro de (met|et|prop|but|pent)ilo$/.exec(s))) { fl.ant.push('cianuro'); s = RAIZ[alqDe(m[1]) + 1] + 'anonitrilo'; }
    if ((m = /^((?:di)?(?:met|et|prop|but)il)(?: ((?:met|et|prop|but)il))? eter$/.exec(s))) {
      var a1 = /^(di)?(met|et|prop|but)il$/.exec(m[1]), ks = [alqDe(a1[2])];
      if (a1[1]) ks.push(ks[0]); if (m[2]) ks.push(alqDe(m[2].replace(/il$/, '')));
      if (ks.length !== 2) return { error: 'Un éter tiene dos grupos unidos al oxígeno.' };
      ks.sort(function (a, b) { return a - b; });
      fl.ant.push('éter'); s = (ks[1] > 2 ? '1-' : '') + ALCOXI[ks[0]] + RAIZ[ks[1]] + 'ano';
    }
    if ((m = /^((?:(?:di|tri)?(?:met|et|prop|but)il)+)amina$/.exec(s))) {
      var ks2 = [], re = /(di|tri)?(met|et|prop|but)il/g, x;
      while ((x = re.exec(m[1]))) { for (var q = 0; q < KMULT[x[1] || '']; q++) ks2.push(alqDe(x[2])); }
      if (ks2.length > 3) return { error: 'Un nitrógeno solo puede llevar tres grupos.' };
      ks2.sort(function (a, b) { return b - a; });
      var par = ks2.shift(), np = ks2.map(function (k) { return ALQ[k]; });
      var pre = '';
      if (np.length === 2 && np[0] === np[1]) pre = 'n,n-di' + np[0];
      else pre = np.sort(alfa).map(function (p) { return 'n-' + p; }).join('-');
      fl.ant.push('amina'); s = pre + RAIZ[par] + (par > 2 ? 'an-1-amina' : 'anamina');
    }
    var esp = 'ninguno', ester = 0;
    if ((m = /^acido (.+)$/.exec(s))) { s = m[1]; esp = 'acido'; if (!/oico$/.test(s)) return { error: 'Un ácido acaba en -oico.' }; }
    if ((m = /^(.+)oato de (met|et|prop|but|pent|hex)il(o?)$/.exec(s))) { s = m[1] + 'oato'; esp = 'ester'; ester = alqDe(m[2]); if (!m[3]) fl.nota.push('esterilo'); }
    else if (/ de /.test(s)) return { error: 'No reconozco ese nombre.' };
    if (/ /.test(s)) { s = s.replace(/ /g, ''); fl.nota.push('espacios'); }
    var r = leerSust(s, esp);
    if (r.error) return r;
    r.ester = ester; r.fl = fl;
    if (esp === 'acido' && !(r.suf && r.suf.t === 'acido') && r.padre !== 'benzoico') return { error: 'Un ácido acaba en -oico.' };
    if (r.suf && r.suf.t === 'acido' && esp !== 'acido') return { error: 'Falta la palabra «ácido» delante.', falta: 'acido' };
    return r;
  }

  function leerSust(s, esp) {
    var i = 0, pref = [], oldLocs = null, nota = [];
    var resto = function () { return s.slice(i); };
    // Prefijos
    while (i < s.length) {
      var locs = null, mm = RE_LOC.exec(resto()), j = i;
      if (mm) { locs = (mm[1] + mm[2]).split(','); j = i + mm[0].length; }
      var ms = RE_SUST.exec(s.slice(j));
      if (ms) {
        // «metano», «etano»… no son prefijos: «met» seguido de «an»
        var nom = ms[2], k = KMULT[ms[1] || ''];
        var tras = s.slice(j + ms[0].length);
        if (SUST[nom].t === 'alq' && tras[0] === 'o' && (RE_RAIZ.test(tras.slice(1)) || /^o-\d/.test(tras)) && !/^o(xo|xi)/.test(tras)) { nota.push('metilo'); tras = tras.slice(1); }
        pref.push({ n: nom, s: SUST[nom], k: k, locs: locs });
        i = s.length - tras.length;
        if (s[i] === '-') i++;
        continue;
      }
      if (locs && RE_RAIZ.test(s.slice(j))) { oldLocs = locs; i = j; break; }
      if (locs && /^(benceno|fenol|anilina|benzaldehido|benzoico)/.test(s.slice(j))) return { error: 'Sobran localizadores delante de «' + s.slice(j).replace(/o$/, 'o') + '».' };
      break;
    }
    var r0 = resto();
    var cic = /^ciclo(prop|but|pent|hex)(ano|anol|an-1-ol|anona|an-1-ona|eno|-1-eno)$/.exec(r0);
    if (cic) {
      if (esp === 'acido') return { error: 'Un ácido acaba en -oico.' };
      return { anillo: true, ciclo: RAIZ.indexOf(cic[1]), sufCiclo: /ol$/.test(cic[2]) ? 'ol' : /ona$/.test(cic[2]) ? 'ona' : /eno$/.test(cic[2]) ? 'eno' : 'ano', padre: 'ciclo', pref: pref, nota: nota };
    }
    if (/^ciclo/.test(r0)) return { error: 'No reconozco ese ciclo: «' + r0 + '». Los ciclos van del ciclopropano al ciclohexano.' };
    var anillo = /^(benceno|fenol|anilina|benzaldehido|benzoico)$/.exec(r0);
    if (anillo) {
      if (esp === 'acido' && anillo[1] !== 'benzoico') return { error: 'Un ácido acaba en -oico.' };
      if (anillo[1] === 'benzoico' && esp !== 'acido') return { error: 'Falta la palabra «ácido» delante.', falta: 'acido' };
      return { anillo: true, padre: anillo[1], pref: pref, nota: nota };
    }
    var mr = RE_RAIZ.exec(r0);
    if (!mr) return { error: r0 ? 'No reconozco «' + r0 + '».' : 'Falta la cadena principal.' };
    var n = RAIZ.indexOf(mr[1]);
    i += mr[0].length;
    var insat = [], suf = null, conA = false;
    if (s[i] === 'a' && (s[i + 1] === '-' || /^a(di|tri)(en|in)/.test(resto()))) { conA = true; i++; }
    if (s.slice(i, i + 2) === 'an') { i += 2; }
    else {
      for (var t = 0; t < 2; t++) {
        var ml = /^-(\d+(?:,\d+)*)-/.exec(resto()), loc2 = null, i2 = i;
        if (ml) { loc2 = ml[1].split(',').map(Number); i2 += ml[0].length; }
        var mu = /^(di|tri)?(en|in)/.exec(s.slice(i2));
        if (!mu) break;
        insat.push({ o: mu[2] === 'en' ? 2 : 3, k: KMULT[mu[1] || ''], locs: loc2 });
        i = i2 + mu[0].length;
      }
      if (!insat.length) return { error: 'Tras «' + mr[1] + '» falta «an», «en» o «in».' };
    }
    var r1 = resto();
    if (r1 === 'o') { i++; }
    else {
      var oo = false;
      if (r1[0] === 'o' && /^o(-|di|tri|nitrilo)/.test(r1)) { oo = true; i++; }
      var ml2 = /^-(\d+(?:,\d+)*)-/.exec(resto()), loc3 = null;
      if (ml2) { loc3 = ml2[1].split(',').map(Number); i += ml2[0].length; }
      var msf = /^(di|tri)?(oico|oato|ol|al|ona|amina|amida|nitrilo)$/.exec(resto());
      if (!msf) return { error: r1 ? 'No reconozco el final «' + r1 + '».' : 'Falta el final del nombre (-o, -ol, -ona…).' };
      var tipo = { oico: 'acido', oato: 'ester', ol: 'alcohol', al: 'aldehido', ona: 'cetona', amina: 'amina', amida: 'amida', nitrilo: 'nitrilo' }[msf[2]];
      if (tipo === 'ester' && esp !== 'ester') return { error: 'Un éster se nombra «…oato de …ilo».' };
      suf = { t: tipo, k: KMULT[msf[1] || ''], locs: loc3 };
      i = s.length;
      void oo;
    }
    if (i !== s.length) return { error: 'No reconozco el final del nombre.' };
    if (esp === 'ester' && !(suf && suf.t === 'ester')) return { error: 'Un éster se nombra «…oato de …ilo».' };
    void conA;
    return { n: n, pref: pref, insat: insat, suf: suf, oldLocs: oldLocs, nota: nota };
  }

  // Construye la molécula de una receta con localizadores ya fijados. Devuelve {mol, cadena} o {error}
  function construir(sp) {
    var m = nueva(), cad = [], err = null;
    if (sp.ciclo) {
      var nc = sp.ciclo, e2 = null;
      for (var q = 0; q < nc; q++) cad.push(atomo(m, 'C'));
      for (q = 0; q < nc; q++) enlace(m, cad[q], cad[(q + 1) % nc], sp.sufCiclo === 'eno' && q === 0 ? 2 : 1);
      if (sp.sufCiclo === 'ol') grupoEn(m, cad[0], 'oh');
      if (sp.sufCiclo === 'ona') { var ox = atomo(m, 'O'); enlace(m, cad[0], ox, 2); }
      sp.pref.forEach(function (p) { p.L.forEach(function (l) {
        if (e2) return;
        if (l === 'n' || l < 1 || l > nc) { e2 = 'En el ' + 'ciclo' + RAIZ[nc] + 'ano los localizadores van del 1 al ' + nc + '.'; return; }
        sustEn(m, cad[l - 1], p.s);
      }); });
      if (!e2 && excesos(m).length) e2 = 'Demasiados grupos en un mismo carbono del anillo.';
      if (e2) return { error: e2 };
      return { mol: m, cadena: cad };
    }
    if (sp.anillo) {
      for (var a = 0; a < 6; a++) cad.push(atomo(m, 'C', 1));
      for (a = 0; a < 6; a++) enlace(m, cad[a], cad[(a + 1) % 6], 1.5);
      var ocupado = {};
      var poner = function (loc, fn) {
        if (loc < 1 || loc > 6) { err = 'En el benceno los localizadores van del 1 al 6.'; return; }
        if (ocupado[loc]) { err = 'Dos grupos en el carbono ' + loc + ' del anillo.'; return; }
        ocupado[loc] = 1; fn(cad[loc - 1]);
      };
      if (sp.padre !== 'benceno') poner(1, function (c) { grupoEn(m, c, { benzoico: 'acido', benzaldehido: 'aldehido', fenol: 'oh', anilina: 'nh2' }[sp.padre]); });
      sp.pref.forEach(function (p) { p.L.forEach(function (l) { if (!err) poner(l, function (c) { sustEn(m, c, p.s); }); }); });
      if (err) return { error: err };
      return { mol: m, cadena: cad };
    }
    var n = sp.n;
    for (var k = 0; k < n; k++) { cad.push(atomo(m, 'C')); if (k) enlace(m, cad[k - 1], cad[k], 1); }
    var bo = {};
    sp.insat.forEach(function (u) {
      u.L.forEach(function (l) {
        if (l < 1 || l >= n) { err = 'El localizador ' + l + ' no cabe: la cadena tiene ' + n + ' C.'; return; }
        if (bo[l]) { err = 'Dos enlaces múltiples en el mismo sitio (' + l + ').'; return; }
        bo[l] = u.o; m.b[l - 1][2] = u.o;
      });
    });
    if (err) return { error: err };
    m._p = 0;
    var nN = null;
    if (sp.suf) {
      var t = sp.suf.t;
      sp.suf.L.forEach(function (l) {
        if (err) return;
        if (l < 1 || l > n) { err = 'El localizador ' + l + ' no cabe: la cadena tiene ' + n + ' C.'; return; }
        if (TERMINAL[t] && l !== 1 && l !== n) { err = 'Ese grupo solo puede ir en un extremo de la cadena.'; return; }
        if (t === 'cetona' && (l === 1 || l === n)) { err = 'Un C=O en el extremo de la cadena es un aldehído (-al), no una cetona.'; return; }
        var c = cad[l - 1];
        if (t === 'ester') { grupoEn(m, c, 'cetonaO'); var o = atomo(m, 'O'); enlace(m, c, o, 1); var prev = o; for (var q = 0; q < sp.ester; q++) { var cc = atomo(m, 'C'); enlace(m, prev, cc, 1); prev = cc; } }
        else if (t === 'amida') { grupoEn(m, c, 'cetonaO'); nN = atomo(m, 'N'); enlace(m, c, nN, 1); }
        else if (t === 'amina') { nN = atomo(m, 'N'); enlace(m, c, nN, 1); }
        else grupoEn(m, c, t);
      });
    }
    if (err) return { error: err };
    sp.pref.forEach(function (p) {
      p.L.forEach(function (l) {
        if (err) return;
        if (l === 'n') {
          if (nN == null) { err = 'El localizador N solo vale para aminas y amidas.'; return; }
          if (p.s.t !== 'alq') { err = 'En el N solo pueden ir ramas.'; return; }
          sustEn(m, nN, p.s); return;
        }
        l = +l;
        if (l < 1 || l > n) { err = 'El localizador ' + l + ' no cabe: la cadena tiene ' + n + ' C.'; return; }
        sustEn(m, cad[l - 1], p.s);
      });
    });
    if (err) return { error: err };
    var ex = excesos(m);
    if (ex.length) {
      var c0 = ex.filter(function (x) { return cad.indexOf(x) >= 0; })[0];
      return { error: c0 != null ? 'Con ese nombre, el carbono ' + (cad.indexOf(c0) + 1) + ' tendría más de 4 enlaces.' : 'Con ese nombre, algún átomo tendría demasiados enlaces.', valencia: true };
    }
    return { mol: m, cadena: cad, nN: nN };
  }
  function grupoEn(m, c, t) {
    if (t === 'alcohol' || t === 'oh') { var o = atomo(m, 'O'); enlace(m, c, o, 1); }
    else if (t === 'cetona' || t === 'aldehido' || t === 'cetonaO' || t === 'oxo') { var o2 = atomo(m, 'O'); enlace(m, c, o2, 2); }
    else if (t === 'acido') { var o3 = atomo(m, 'O'); enlace(m, c, o3, 2); var o4 = atomo(m, 'O'); enlace(m, c, o4, 1); }
    else if (t === 'nitrilo') { var nn = atomo(m, 'N'); enlace(m, c, nn, 3); }
    else if (t === 'nh2') { var n2 = atomo(m, 'N'); enlace(m, c, n2, 1); }
    else if (t === 'aldehidoAr') { var cc = atomo(m, 'C'); enlace(m, c, cc, 1); grupoEn(m, cc, 'aldehido'); }
  }
  function sustEn(m, c, s) {
    if (s.t === 'alq') { var prev = c; for (var q = 0; q < s.k; q++) { var cc = atomo(m, 'C'); enlace(m, prev, cc, 1); prev = cc; } }
    else if (s.t === 'hal') { var x = atomo(m, s.e); enlace(m, c, x, 1); }
    else if (s.t === 'oh') grupoEn(m, c, 'oh');
    else if (s.t === 'oxo') grupoEn(m, c, 'oxo');
    else if (s.t === 'nh2') grupoEn(m, c, 'nh2');
    else if (s.t === 'cn') { var c2 = atomo(m, 'C'); enlace(m, c, c2, 1); grupoEn(m, c2, 'nitrilo'); }
    else if (s.t === 'alcoxi') { var o = atomo(m, 'O'); enlace(m, c, o, 1); var p = o; for (var q2 = 0; q2 < s.k; q2++) { var c3 = atomo(m, 'C'); enlace(m, p, c3, 1); p = c3; } }
    else if (s.t === 'acidoAr') { var c4 = atomo(m, 'C'); enlace(m, c, c4, 1); grupoEn(m, c4, 'acido'); }
  }
  // benzoico / benzaldehído: el C del grupo cuelga del anillo
  (function () {
    var g0 = grupoEn;
    grupoEn = function (m, c, t) {
      if (m.a[c].ar && (t === 'acido' || t === 'aldehido')) { var cc = atomo(m, 'C'); enlace(m, c, cc, 1); return g0(m, cc, t); }
      return g0(m, c, t);
    };
  })();

  // Todas las moléculas posibles de un nombre (si faltan localizadores, prueba las opciones)
  function interpretar(txt) {
    var sp = leer(txt);
    if (sp.error) return sp;
    var faltan = [], err = null;
    var n = sp.ciclo || (sp.anillo ? 6 : sp.n);
    function opcionesPara(tipo, k, desde, hasta, rep) {
      var r = [];
      (function rec(ini, acc) {
        if (acc.length === k) { r.push(acc.slice()); return; }
        for (var v = ini; v <= hasta; v++) { acc.push(v); rec(rep ? v : v + 1, acc); acc.pop(); }
      })(desde, []);
      return r;
    }
    if (!sp.anillo) {
      if (sp.oldLocs) {
        var ol = sp.oldLocs.map(Number), dest = sp.insat.filter(function (u) { return !u.locs; })[0] || (sp.suf && !sp.suf.locs && !TERMINAL[sp.suf.t] ? sp.suf : null);
        if (!dest) return { error: 'Sobran localizadores delante de «' + RAIZ[sp.n] + '».' };
        dest.locs = ol; sp.fl.ant.push('localizadores delante');
      }
      sp.insat.forEach(function (u) {
        if (u.locs) { if (u.locs.length !== u.k) err = mensajeMult(u.locs.length, u.k, u.o === 2 ? 'en' : 'in'); u.L = u.locs; }
        else faltan.push({ it: u, op: opcionesPara('insat', u.k, 1, n - 1, false) });
      });
      if (sp.suf) {
        var t = sp.suf.t;
        if (TERMINAL[t]) {
          if (sp.suf.locs) sp.fl.nota.push('loc-terminal');
          if (sp.suf.k > 2) err = 'Ese grupo solo puede ir en los extremos: como mucho dos.';
          sp.suf.L = sp.suf.k === 2 ? [1, n] : [1];
        } else if (sp.suf.locs) { if (sp.suf.locs.length !== sp.suf.k) err = mensajeMult(sp.suf.locs.length, sp.suf.k, SUF[t]); sp.suf.L = sp.suf.locs; }
        else faltan.push({ it: sp.suf, op: opcionesPara('suf', sp.suf.k, t === 'cetona' ? 2 : 1, t === 'cetona' ? n - 1 : n, false) });
      }
    }
    sp.pref.forEach(function (p) {
      if (p.locs) { if (p.locs.length !== p.k) err = mensajeMult(p.locs.length, p.k, p.n); p.L = p.locs.map(function (l) { return l === 'n' ? 'n' : +l; }); }
      else faltan.push({ it: p, op: opcionesPara('pref', p.k, 1, n, true) });
    });
    if (err) return { error: err };
    var combos = [[]];
    faltan.forEach(function (f) {
      var nuevo = []; combos.forEach(function (c) { f.op.forEach(function (o) { if (nuevo.length < 400) nuevo.push(c.concat([o])); }); }); combos = nuevo;
    });
    var cands = [], largas = [], ultimoErr = null;
    combos.forEach(function (c) {
      faltan.forEach(function (f, i) { f.it.L = c[i]; });
      var r = construir(sp);
      if (r.error) { ultimoErr = r.error; return; }
      r.Ls = c;
      var dest = cands;
      // Sin localizador, una rama no puede ir donde alargaría la cadena («metilpropano» solo puede ser 2-metil)
      if (faltan.length && !sp.anillo) { var nmc = nombrar(r.mol); if (nmc.ev && nmc.ev.L > sp.n) dest = largas; }
      if (!dest.some(function (x) { return iguales(x.mol, r.mol); })) dest.push(r);
    });
    if (!cands.length) cands = largas;
    if (cands.length) faltan.forEach(function (f, i) { f.it.L = cands[0].Ls[i]; });
    if (!cands.length) return { error: ultimoErr || 'Ese nombre no corresponde a ninguna molécula.' };
    return { sp: sp, cands: cands, faltaLoc: faltan.length > 0, unico: cands.length === 1 };
  }
  function mensajeMult(nl, k, nom) {
    var pal = ['', '', 'di', 'tri', 'tetra'][nl] || '';
    if (nl > k) return 'Hay ' + nl + ' localizadores: hace falta «' + pal + nom + '».';
    return 'Para «' + MULT[k] + nom + '» hacen falta ' + k + ' localizadores.';
  }

  /* ================= Corrección ================= */
  function limpio(s) { return sinTildes(normalizar(s)); }
  function sinPuntuacion(s) { return limpio(s).replace(/[-,\s]/g, ''); }

  // Nombrar: compara la molécula del nombre del alumno con la de la pregunta
  function corregirNombre(obj, txt, op) {
    op = op || {};
    var nm = obj.nm, v = normalizar(txt), notas = [];
    var exacto = nm.verdes.filter(function (g) { return limpio(g) === sinTildes(v); })[0];
    if (exacto) {
      if (exacto !== v && sinTildes(exacto) === sinTildes(v)) notas.push('Ojo con las tildes: se escribe «' + exacto + '».');
      return { estado: 'ok', notas: notas, retenido: exacto !== nm.nombre ? exacto : null };
    }
    var r = interpretar(txt);
    if (r.error) return { estado: 'bad', tit: 'No reconozco ese nombre', linea: r.error, falta: r.falta };
    var igual = r.cands.filter(function (c) { return iguales(c.mol, obj.mol); })[0];
    if (!igual) {
      if (r.faltaLoc && !r.unico) {
        var alt = r.cands.slice(0, 2).map(function (c) { var x = nombrar(c.mol); return x.nombre; }).filter(Boolean);
        return { estado: 'bad', tit: 'Falta un localizador', linea: 'Tal como está, «' + v + '» puede ser ' + alt.map(function (a) { return '<b>' + a + '</b>'; }).join(' o ') + ', entre otras. Indica en qué carbono va cada grupo.', usuario: r.cands[0] };
      }
      var su = r.cands[0], nu = nombrar(su.mol);
      var ft = formula(obj.mol), fu = formula(su.mol), mismo = JSON.stringify(ordenar(ft)) === JSON.stringify(ordenar(fu));
      var lin = (nu.nombre ? 'Tu nombre describe otra molécula' + (nu.nombre !== v ? ' (<b>' + nu.nombre + '</b>)' : '') + '. ' : 'Tu nombre describe otra molécula. ') +
        (mismo ? 'Tiene los mismos átomos, colocados de otra forma: es un isómero.' : diferenciaFormula(fu, ft, 'Tu nombre', 'la de la pregunta'));
      return { estado: 'bad', tit: 'Ese nombre es de otra molécula', linea: lin, usuario: su, otra: true };
    }
    // La misma molécula con otro nombre: ¿qué ha fallado?
    var sp = r.sp, d = diagnosticoMismo(obj, sp, igual, r.faltaLoc);
    if (d) return { estado: 'bad', tit: d.tit, linea: d.linea, usuario: igual, diag: d.t };
    if (r.sp.nota.indexOf('metilo') >= 0) return { estado: 'bad', tit: 'Casi', linea: 'Las ramas se escriben sin -o dentro del nombre: «metil», «etil»… Se escribe <b>' + nm.nombre + '</b>.' };
    var ant = sp.fl.ant.length || (r.faltaLoc && r.unico && !(sp.n <= 2));
    if (sp.fl.ret && !ant) return { estado: 'ok', notas: ['Es un nombre tradicional que la IUPAC admite. El sistemático es <b>' + nm.nombre + '</b>.'] };
    if (ant || (r.faltaLoc && r.unico)) {
      if (op.antiguaVerde) return { estado: 'ok', notas: ['Con la norma actual se escribe <b>' + nm.nombre + '</b>.'] };
      if (r.faltaLoc && !sp.fl.ant.length) return { estado: 'amb', tit: 'Vale, aunque falta el localizador', linea: 'Solo hay un sitio posible, pero la IUPAC de 2013 pide escribirlo: <b>' + nm.nombre + '</b>.' };
      return { estado: 'amb', tit: 'Vale, pero con la norma antigua', linea: 'Con las recomendaciones de la IUPAC de 2013 se escribe <b>' + nm.nombre + '</b>.' };
    }
    if (sinPuntuacion(v) === sinPuntuacion(nm.nombre)) return { estado: 'ok', notas: ['Ojo con los guiones y las comas: se escribe «' + nm.nombre + '».'] };
    return { estado: 'bad', tit: 'Casi', linea: 'Es la misma molécula, pero se escribe <b>' + nm.nombre + '</b>.', usuario: igual };
  }
  function ordenar(f) { var o = {}; Object.keys(f).sort().forEach(function (k) { o[k] = f[k]; }); return o; }
  var NOM_EL = { C: ['carbono', 'carbonos'], H: ['hidrógeno', 'hidrógenos'], O: ['oxígeno', 'oxígenos'], N: ['nitrógeno', 'nitrógenos'], Cl: ['cloro', 'cloros'], Br: ['bromo', 'bromos'], I: ['yodo', 'yodos'], F: ['flúor', 'flúor'] };
  function diferenciaFormula(fu, ft, quien, otra) {
    var difs = [];
    ['C', 'O', 'N', 'Cl', 'Br', 'I', 'F', 'H'].forEach(function (e) {
      var a = fu[e] || 0, b = ft[e] || 0;
      if (a !== b && difs.length < 2) difs.push(quien + ' tiene ' + a + ' ' + NOM_EL[e][a === 1 ? 0 : 1] + ' y ' + otra + ', ' + b + '.');
    });
    return difs.join(' ');
  }
  function diagnosticoMismo(obj, sp, u, faltaLoc) {
    var nm = obj.nm;
    if (sp.anillo || nm.anillo) {
      if (!sp.anillo || !nm.anillo || (sp.ciclo || 0) !== (nm.ciclo || 0)) return null;
      if (nm.ciclo && sp.sufCiclo !== nm.tipoCiclo) return null;
      var lu = [], lc = nm.ev.pref.map(function (p) { return p.loc; }).sort(function (a, b) { return a - b; });
      sp.pref.forEach(function (p) { p.L.forEach(function (l) { lu.push(+l); }); });
      if (sp.ciclo ? (sp.sufCiclo === 'ol' || sp.sufCiclo === 'ona') : sp.padre !== 'benceno') lu.push(1);
      if (nm.padreAnillo) lc.push(1);
      lu.sort(function (a, b) { return a - b; }); lc.sort(function (a, b) { return a - b; });
      if (!faltaLoc && lu.join() !== lc.join()) return { t: 'numeracion', tit: 'Revisa la numeración del anillo', linea: (nm.padreAnillo ? 'El carbono que lleva el grupo que da nombre (' + ({ fenol: '–OH', anilina: '–NH₂', benzaldehido: '–CHO', benzoico: '–COOH', ol: '–OH', ona: '=O' }[nm.padreAnillo]) + ') es el 1. ' : nm.tipoCiclo === 'eno' ? 'El doble enlace va entre el 1 y el 2. ' : '') + 'Se numera para que los localizadores sean lo más bajos posible: <b>' + lc.join(',') + '</b>' + (lu.length ? ', no ' + lu.join(',') : '') + '.' };
      return ordenYAgrupar(sp, nm);
    }
    var ev = nm.ev, Lc = ev.L;
    if (sp.n < Lc) return { t: 'cadena', tit: 'Esa no es la cadena principal', linea: 'Has tomado <b>' + sp.n + ' carbonos</b>, pero si sigues por una rama hay una cadena de <b>' + Lc + '</b>' + (nm.princ ? ' que también lleva ' + GRUPO_TXT[nm.princ] : '') + '.' };
    // Cuenta de grupos y enlaces múltiples en la cadena del alumno
    var kSuf = sp.suf ? sp.suf.L.length : 0, kMult = 0;
    sp.insat.forEach(function (x) { kMult += x.L.length; });
    if (nm.princ && kSuf < ev.nPrinc) return { t: 'cadena', tit: 'La cadena principal debe llevar el grupo', linea: 'La cadena principal es la que lleva ' + (ev.nPrinc > 1 ? 'todos los grupos ' + GRUPO_CORTO[nm.princ] : GRUPO_TXT[nm.princ]) + ', aunque haya otra igual de larga.' };
    if (kMult < ev.dob.length + ev.tri.length) return { t: 'cadena', tit: 'Esa no es la cadena principal', linea: 'Hay dos cadenas igual de largas: la principal es la que lleva el ' + (ev.tri.length && !ev.dob.length ? 'triple' : 'doble') + ' enlace.' };
    if (faltaLoc) return ordenYAgrupar(sp, nm);
    var locsSuf = sp.suf && !TERMINAL[sp.suf.t] ? sp.suf.L.slice().sort(function (a, b) { return a - b; }) : [];
    var cSuf = nm.princ && !TERMINAL[nm.princ] ? ev.locP : [];
    if (locsSuf.join() !== cSuf.join()) return { t: 'numeracion', tit: 'Revisa la numeración', linea: 'Se numera desde el extremo más cercano ' + al(GRUPO_TXT[nm.princ]) + ': le toca el <b>' + cSuf.join(',') + '</b>, no el ' + locsSuf.join(',') + '.' };
    var lm = []; sp.insat.forEach(function (x) { lm = lm.concat(x.L); }); lm.sort(function (a, b) { return a - b; });
    var cm = ev.dob.concat(ev.tri).sort(function (a, b) { return a - b; });
    if (lm.join() !== cm.join()) return { t: 'numeracion', tit: 'Revisa la numeración', linea: (nm.princ ? 'Con el grupo principal empatado, se' : 'Se') + ' numera desde el extremo más cercano al enlace múltiple: le toca el <b>' + cm.join(',') + '</b>, no el ' + lm.join(',') + '.' };
    var ld = [], cd = ev.dob; sp.insat.forEach(function (x) { if (x.o === 2) ld = ld.concat(x.L); }); ld.sort(function (a, b) { return a - b; });
    if (ld.join() !== cd.join()) return { t: 'numeracion', tit: 'Revisa la numeración', linea: 'Si el doble y el triple enlace empatan, el doble lleva el número más bajo: <b>' + nm.nombre + '</b>.' };
    var lp = []; sp.pref.forEach(function (p) { p.L.forEach(function (l) { if (l !== 'n') lp.push(+l); }); }); lp.sort(function (a, b) { return a - b; });
    var cp = ev.pref.filter(function (p) { return p.loc !== 'N'; }).map(function (p) { return p.loc; }).sort(function (a, b) { return a - b; });
    if (lp.join() !== cp.join()) {
      var empate = cmp(lp, cp) === 0;
      return { t: 'numeracion', tit: 'Revisa la numeración', linea: empate ? 'Si los números empatan, el más bajo es para la rama que va antes por orden alfabético.' : (nm.princ || cm.length ? 'Con lo demás empatado, las' : 'Las') + ' ramas deben llevar los localizadores más bajos: <b>' + cp.join(',') + '</b> mejor que ' + lp.join(',') + '.' };
    }
    // Mismos números: ¿empate alfabético?
    var alfU = sp.pref.slice().sort(function (a, b) { return alfa(a.n, b.n); }).map(function (p) { return p.L.join(','); }).join('|');
    var porNom = {}; ev.pref.forEach(function (p) { (porNom[p.n] = porNom[p.n] || []).push(p.loc); });
    var alfC = Object.keys(porNom).sort(alfa).map(function (k) { return porNom[k].sort(function (a, b) { return a === 'N' ? -1 : a - b; }).join(','); }).join('|');
    var nomsU = sp.pref.map(function (p) { return p.n; }).sort(alfa).join(), nomsC = Object.keys(porNom).sort(alfa).join();
    if (nomsU === nomsC && alfU.replace(/n/g, 'N') !== alfC) return { t: 'numeracion', tit: 'Revisa la numeración', linea: 'Los números empatan desde los dos extremos: entonces el más bajo es para la rama que va antes por orden alfabético.' };
    return ordenYAgrupar(sp, nm);
  }
  function ordenYAgrupar(sp, nm) {
    var noms = sp.pref.map(function (p) { return p.n; });
    var rep = noms.filter(function (x, i) { return noms.indexOf(x) !== i; })[0];
    if (rep) return { t: 'agrupar', tit: 'Las ramas iguales van juntas', linea: 'Se juntan con di-, tri-…: <b>' + nm.nombre + '</b>.' };
    var ord = noms.slice().sort(alfa);
    if (ord.join() !== noms.join()) return { t: 'orden', tit: 'Orden alfabético', linea: 'Los prefijos van por orden alfabético, sin contar di-, tri-…: <b>' + nm.nombre + '</b>.' };
    return null;
  }

  // Formular: compara lo construido con la molécula del nombre
  function corregirMolecula(obj, mol) {
    var ex = excesos(mol);
    if (ex.length) return { estado: 'bad', tit: 'Hay un carbono con más de 4 enlaces', linea: 'Arregla el átomo marcado en rojo antes de comprobar.', valencia: true };
    if (iguales(mol, obj.mol)) return { estado: 'ok' };
    var nu = nombrar(mol), ft = formula(obj.mol), fu = formula(mol);
    var mismo = JSON.stringify(ordenar(ft)) === JSON.stringify(ordenar(fu));
    var lin = nu.nombre ? 'Lo que has construido se llama <b>' + nu.nombre + '</b>. ' : '';
    lin += mismo ? 'Tiene los mismos átomos que ' + obj.nm.nombre + ', colocados de otra forma.' : diferenciaFormula(fu, ft, 'Tu molécula', 'la del nombre');
    return { estado: 'bad', tit: 'Esa no es la molécula del nombre', linea: lin, nombreU: nu.nombre || null };
  }

  /* ================= Pasos de «Ver por qué» ================= */
  function pasos(nm) {
    var P = [];
    if (nm.ciclo) {
      var tc = nm.tipoCiclo, np = nm.ev.pref.length;
      P.push('La cadena principal es el anillo de <b>' + nm.ciclo + ' C</b> → <b>ciclo' + RAIZ[nm.ciclo] + '</b>' + (tc === 'ol' ? ', con –OH: <b>' + nm.padre + '</b>' : tc === 'ona' ? ', con =O: <b>' + nm.padre + '</b>' : tc === 'eno' ? ', con un doble enlace: <b>' + nm.padre + '</b>' : ''));
      if (tc !== 'ano') P.push((tc === 'eno' ? 'El doble enlace va entre el 1 y el 2' : 'El carbono del ' + (tc === 'ol' ? '–OH' : '=O') + ' es el 1') + (np ? '; se sigue por donde las ramas quedan con el número más bajo → <b>' + nm.ev.pref.map(function (p) { return p.loc; }).sort().join(',') + '</b>' : ''));
      else if (np > 1) P.push('Se numera el anillo para que las ramas tengan los números más bajos → <b>' + nm.ev.pref.map(function (p) { return p.loc; }).sort().join(',') + '</b>');
      else P.push(np ? 'Con una sola rama no hacen falta números' : 'No hay ramas ni grupos: no hacen falta números');
      P.push(np ? 'Las ramas van delante, por orden alfabético → <b>' + nm.nombre + '</b>' : 'El nombre es <b>' + nm.nombre + '</b>');
      return P;
    }
    if (nm.anillo) {
      var pa = nm.padreAnillo;
      P.push(pa ? 'El grupo ' + ({ fenol: '–OH', anilina: '–NH₂', benzaldehido: '–CHO', benzoico: '–COOH' }[pa]) + ' unido al anillo da el nombre → <b>' + nm.padre + '</b>' : 'La cadena principal es el anillo de benceno → <b>benceno</b>');
      if (nm.ev.pref.length > 1 || (pa && nm.ev.pref.length)) P.push((pa ? 'Su carbono es el 1; ' : '') + 'se numera el anillo para que los grupos tengan los números más bajos → <b>' + nm.ev.pref.map(function (p) { return p.loc; }).sort().join(',') + '</b>');
      else P.push('Con un solo grupo no hacen falta números');
      P.push(nm.ev.pref.length ? 'Los grupos van delante, por orden alfabético → <b>' + nm.nombre + '</b>' : 'El nombre es <b>' + nm.nombre + '</b>');
      return P;
    }
    var ev = nm.ev, pr = nm.princ && ev.nPrinc ? nm.princ : null, L = ev.L;
    var lleva = pr ? (ev.nPrinc > 1 ? 'que lleva los grupos ' + GRUPO_CORTO[pr] : 'que lleva ' + GRUPO_TXT[pr]) : (ev.dob.length || ev.tri.length ? 'que lleva el ' + (ev.dob.length ? 'doble' : 'triple') + ' enlace' : '');
    P.push('La cadena más larga ' + lleva + (lleva ? ' ' : '') + 'tiene <b>' + L + ' C</b> → <b>' + RAIZ[L] + '</b>' + (ev.dob.length || ev.tri.length ? ', con ' + (ev.dob.length ? (ev.dob.length > 1 ? 'dobles enlaces' : 'doble enlace') + (ev.tri.length ? ' y triple' : '') : 'triple enlace') : ''));
    if (L <= 2 && nm.sinLoc) P.push('Con ' + L + ' C no hace falta numerar → <b>' + nm.padre + '</b>');
    else if (pr && !TERMINAL[pr]) P.push('Se numera desde el extremo más cercano ' + al(GRUPO_TXT[pr]) + ': queda en el <b>' + ev.locP.join(',') + '</b> → <b>' + nm.padre + '</b>');
    else if (pr) P.push('El C de ' + GRUPO_TXT[pr].replace('el grupo ', '') + ' es siempre el 1' + (ev.dob.length || ev.tri.length || ev.pref.length ? '; se numera desde ahí' : '') + ' → <b>' + nm.padre + '</b>');
    else if (ev.dob.length || ev.tri.length) P.push('Se numera desde el extremo más cercano al enlace múltiple → <b>' + nm.padre + '</b>');
    else if (ev.pref.length) P.push('Se numera desde el extremo que da a las ramas los números más bajos → <b>' + ev.pref.map(function (p) { return p.loc; }).sort(function (a, b) { return a - b; }).join(',') + '</b>');
    else P.push('Sin grupos ni ramas no hace falta numerar → <b>' + nm.padre + '</b>');
    if (ev.pref.length) {
      var desc = describirPref(ev.pref);
      P.push('Lo que sobra ' + (ev.pref.length > 1 ? 'son ' : 'es ') + desc + (ev.pref.length > 1 && new Set(ev.pref.map(function (p) { return p.n; })).size > 1 ? ', por orden alfabético' : '') + ' → <b>' + nm.nombre + '</b>');
    } else P.push('No hay ramas: el nombre es <b>' + nm.nombre + '</b>');
    return P;
  }
  var PAL = { metil: ['un metilo', 'metilos'], etil: ['un etilo', 'etilos'], propil: ['un propilo', 'propilos'], butil: ['un butilo', 'butilos'], cloro: ['un cloro', 'cloros'], bromo: ['un bromo', 'bromos'], fluoro: ['un flúor', 'flúor'], yodo: ['un yodo', 'yodos'], hidroxi: ['un –OH', '–OH'], oxo: ['un =O', '=O'], amino: ['un –NH₂', '–NH₂'], metoxi: ['un metoxi', 'metoxi'], etoxi: ['un etoxi', 'etoxi'], propoxi: ['un propoxi', 'propoxi'], ciano: ['un –CN', '–CN'] };
  function describirPref(pref) {
    var por = {}; pref.forEach(function (p) { (por[p.n] = por[p.n] || []).push(p.loc); });
    var ks = Object.keys(por).sort(alfa);
    return ks.map(function (k) {
      var l = por[k], pal = PAL[k] || [k, k], enN = l[0] === 'N';
      if (l.length === 1) return '<b>' + pal[0] + (enN ? ' en el N' : ' en el ' + l[0]) + '</b>';
      return '<b>' + ['', '', 'dos', 'tres', 'cuatro'][l.length] + ' ' + pal[1] + (enN ? ' en el N' : ' en ' + l.join(',')) + '</b>';
    }).join(' y ');
  }

  var API = {
    VAL: VAL, HAL: HAL, RAIZ: RAIZ, nueva: nueva, atomo: atomo, enlace: enlace, copia: copia, prep: prep, orden: orden, formula: formula, excesos: excesos,
    iso: iso, iguales: iguales, grupos: grupos, nombrar: nombrar, anilloSimple: anilloSimple, leer: leer, interpretar: interpretar, construir: construir,
    corregirNombre: corregirNombre, corregirMolecula: corregirMolecula, pasos: pasos, sinTildes: sinTildes, normalizar: normalizar, GRUPO_CORTO: GRUPO_CORTO, GRUPO_TXT: GRUPO_TXT
  };
  raiz.QO = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
