// Motor del Entrenador de formulación: lee fórmulas y nombres de compuestos binarios,
// genera los nombres válidos (IUPAC 2005) y corrige con un diagnóstico solo cuando es seguro.
(function (G) {
  'use strict';
  var D = G.DATOS, E = D.ELEMENTOS, LG = G.LG, t = LG.t, V = LG.v;
  var PREF = ['', 'mono', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'deca'];
  var ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  var NUM = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce'];
  var PEROX = LG.peroxido || 'peróxido';
  var HALOGENOS_O = { Cl: 1, Br: 1, I: 1 };
  var SIMBOLOS = {};
  D.TABLA.forEach(function (t) { SIMBOLOS[t[0]] = 1; });

  function sinTildes(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function mcd(a, b) { return b ? mcd(b, a % b) : a; }
  function mcm(a, b) { return a / mcd(a, b) * b; }
  function menos(n) { return n < 0 ? '−' + (-n) : '+' + n; }
  function cargaTxt(q) { var a = Math.abs(q); return (a === 1 ? '' : a) + (q < 0 ? '−' : '+'); }
  function num(n) { return LG.lang === 'es' ? NUM[n] || String(n) : t('num' + n) === 'num' + n ? String(n) : t('num' + n); }

  // ---------- Fórmulas ----------
  function leerFormula(txt) {
    var s = String(txt || '').replace(/[₀-₉]/g, function (d) { return String(d.charCodeAt(0) - 0x2080); }).replace(/\s+/g, '');
    if (!s) return { ok: false, vacio: true };
    var re = /([A-Z][a-z]?)(\d*)/y, atomos = [], i = 0, unoEscrito = false;
    while (i < s.length) {
      re.lastIndex = i;
      var m = re.exec(s);
      if (!m) return { ok: false, error: 'formato', resto: s.slice(i) };
      if (!SIMBOLOS[m[1]]) return { ok: false, error: 'simbolo', sim: m[1] };
      var n = m[2] === '' ? 1 : parseInt(m[2], 10);
      if (n === 0) return { ok: false, error: 'cero' };
      if (m[2] === '1') unoEscrito = true;
      atomos.push([m[1], n]);
      i = re.lastIndex;
    }
    return { ok: true, atomos: atomos, unoEscrito: unoEscrito };
  }
  function formulaHTML(atomos) {
    if (typeof atomos === 'string') atomos = leerFormula(atomos).atomos;
    return atomos.map(function (a) { return a[0] + (a[1] > 1 ? '<sub>' + a[1] + '</sub>' : ''); }).join('');
  }
  var SUB = '₀₁₂₃₄₅₆₇₈₉';
  function formulaTxt(atomos) {
    if (typeof atomos === 'string') atomos = leerFormula(atomos).atomos;
    return atomos.map(function (a) { return a[0] + (a[1] > 1 ? String(a[1]).split('').map(function (d) { return SUB[d]; }).join('') : ''); }).join('');
  }
  function iguales(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i][0] !== b[i][0] || a[i][1] !== b[i][1]) return false;
    return true;
  }

  // ---------- Análisis de un compuesto del banco ----------
  var cache = {};
  function analizar(comp) {
    if (cache[comp.f]) return cache[comp.f];
    var at = leerFormula(comp.f).atomos;
    var A = at[0][0], a = at[0][1], B = at[1][0], b = at[1][1];
    var per = comp.fam === 'peroxidos';
    var anQ = per ? -2 : E[B].qa;
    var anU = per ? b / 2 : b;
    var q = anU * -anQ / a;
    var hg2 = A === 'Hg' && q === 1;
    var info = {
      f: comp.f, fam: comp.fam, c: comp.c, atomos: at, cat: A, an: B, a: a, b: b, per: per, hg2: hg2,
      q: q, catQ: hg2 ? 2 : q, catU: hg2 ? a / 2 : a, anQ: anQ, anU: anU,
      cargas: A !== 'O' && !(B === 'H' && !E[A].metal),
      ionico: E[A].metal && !comp.cov,
      variasOx: E[A].ox.length > 1,
      halogenoO: A === 'O' && !!HALOGENOS_O[B],
      progenitor: B === 'H' && !E[A].metal
    };
    info.nombres = nombresDe(info);
    cache[comp.f] = info;
    return info;
  }

  var unir = LG.unir;
  function nombrePrefijos(info) {
    var anW = E[info.an].an; // en los peróxidos se cuentan átomos de O: «dióxido de disodio»
    var mono = info.b === 1 && info.a === 1 && info.variasOx;
    var p1 = info.b === 1 ? (mono ? 'mono' : '') : PREF[info.b];
    return LG.sal(unir(p1, anW), unir(info.a === 1 ? '' : PREF[info.a], E[info.cat].n));
  }
  function nombreStock(info) {
    if (!info.cargas) return null;
    var anW = info.per ? PEROX : E[info.an].an;
    var n = LG.sal(anW, E[info.cat].n + (info.variasOx ? '(' + ROM[info.q] + ')' : ''));
    var r = construir({ anEl: info.per ? 'O2' : info.an, catEl: info.cat, rom: info.variasOx ? info.q : null });
    return r.atomos && iguales(r.atomos, info.atomos) ? n : null;
  }
  function nombresDe(info) {
    var lista = [], pre = nombrePrefijos(info), st = nombreStock(info);
    var mostrarStock = st && (info.ionico || info.fam === 'oxidos' || (info.cat === 'H' && info.an !== 'O'));
    // nom: nomenclaturas a las que pertenece cada nombre (las que el profe puede elegir en la barra lateral)
    var sinNum = info.variasOx ? ['ox'] : info.ionico ? ['ox', 'carga'] : ['ox'];
    if (mostrarStock && st === pre) lista.push({ t: 'Nombre', n: pre, tipo: 'stock', nom: sinNum.concat(['pref']) });
    else {
      lista.push({ t: 'Con prefijos', n: pre, tipo: 'prefijos', nom: ['pref'] });
      if (mostrarStock) lista.push({ t: info.variasOx ? 'Con número de oxidación (Stock)' : 'Sin prefijos', n: st, tipo: 'stock', nom: sinNum });
    }
    // Número de carga (IUPAC 2005), solo con iones y si el metal tiene varios: «óxido de hierro(3+)», «cloruro de dimercurio(2+)»
    if (mostrarStock && info.ionico && info.variasOx) {
      var anC = info.per ? PEROX : E[info.an].an;
      var catC = info.hg2 ? unir(PREF[2], E.Hg.n) + '(2+)' : E[info.cat].n + '(' + info.q + '+)';
      lista.push({ t: 'Con número de carga', n: LG.sal(anC, catC), tipo: 'carga', nom: ['carga'] });
    }
    D.NOMBRES_ESPECIALES.forEach(function (e) {
      if (e.f === info.f && e.e === 'ok') lista.push({ t: e.tipo === 'común' ? 'Nombre común' : 'Nombre de hidruro progenitor', n: e.nom, tipo: 'especial', nom: ['esp'] });
    });
    return lista;
  }

  // ---------- Nombres ----------
  var ANIONES = {}, ACENTO = {}, GRAFIAS = {};
  ANIONES[sinTildes(PEROX)] = 'O2'; ACENTO[sinTildes(PEROX)] = PEROX;
  var ELEM_NOM = {};
  Object.keys(E).forEach(function (s) {
    var e = E[s];
    if (e.an) [e.an].concat(e.anAlt || []).forEach(function (n) { ANIONES[sinTildes(n)] = s; ACENTO[sinTildes(n)] = n; });
    [e.n].concat(e.alt || []).forEach(function (n) { var k = sinTildes(n); ELEM_NOM[k] = s; if (!ACENTO[k]) ACENTO[k] = n; (GRAFIAS[k] = GRAFIAS[k] || []).push(n); });
  });
  var ROM_LEE = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8 };
  var ESPECIALES = {};
  D.NOMBRES_ESPECIALES.forEach(function (e) {
    var bien = [e.nom].concat(e.alt || []);
    bien.forEach(function (n) { ESPECIALES[sinTildes(n)] = { e: e, bien: bien }; });
  });

  // Separa un posible prefijo numérico: «pentaóxido», «pentóxido», «monóxido», «heptaoxígeno»…
  function conPrefijo(w, mapa) {
    if (mapa[w]) return { n: null, clave: w, pref: '' };
    for (var k = PREF.length - 1; k >= 1; k--) {
      var p = PREF[k];
      if (w.indexOf(p) === 0 && mapa[w.slice(p.length)]) return { n: k, clave: w.slice(p.length), pref: p };
      if (w.indexOf(p + '-') === 0 && mapa[w.slice(p.length + 1)]) return { n: k, clave: w.slice(p.length + 1), pref: p + '-' };
      var corto = p.slice(0, -1); // elisión de la vocal ante «o»
      if (w.indexOf(corto) === 0 && w.charAt(corto.length) === 'o' && mapa[w.slice(corto.length)]) return { n: k, clave: w.slice(corto.length), pref: corto };
    }
    return null;
  }

  // «hierro(+3)», «hierro(3 +)», «hierro(3−)» → se normaliza el signo; la forma correcta es «hierro(3+)»
  function normalizarCarga(x) { return x.replace(/[−–]/g, '-').replace(/＋/g, '+').replace(/\((\d)\s+([+\-])\)/g, '($1$2)'); }
  // Arábigos mal puestos: sin signo, con el signo delante o con carga negativa en el catión
  // Devuelve { ok: false, error, vars } con el elemento que escribió el alumno para el ejemplo del aviso.
  function errorArabigo(s, limpio) {
    var x = s.replace(/\(\d\+\)/g, ''), err = null;
    if (/\([+\-]\s*\d\)/.test(x)) err = 'cargaSigno';
    else if (/\(\d-\)/.test(x)) err = 'cargaNegativa';
    else if (/\(\s*\d/.test(x)) err = 'arabigo';
    if (!err) return null;
    var m = /([^\s(')]+)\(\s*([+\-]?)\s*(\d)\s*([+\-]?)\)/.exec(limpio || s);
    var w = m ? m[1] : E.Fe.n, n = m ? parseInt(m[3], 10) : 3;
    var p = m && conPrefijo(sinTildes(w), ELEM_NOM), sim = p ? ELEM_NOM[p.clave] : 'Fe';
    if (!n || n > 8) n = 3;
    var vars = { r: w + '(' + ROM[n] + ')', c: w + '(' + n + '+)', m: m ? m[0] : '' };
    if (!E[sim].metal || sim === 'H') err = 'arabigoNM';
    return { ok: false, error: err, vars: vars };
  }
  function leerNombre(txt) {
    var bruto = String(txt || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[’`´]/g, "'");
    if (!bruto) return { ok: false, vacio: true };
    var notas = [];
    if (/\s\(/.test(bruto)) notas.push('espacio');
    var limpio = normalizarCarga(bruto.replace(/\s*\(\s*/g, '(').replace(/\s*\)/g, ')'));
    var s = sinTildes(limpio);
    if (ESPECIALES[s]) {
      var es = ESPECIALES[s];
      if (es.bien.indexOf(limpio) < 0) notas.push('tilde:' + es.bien[0]);
      return { ok: true, especial: es.e, atomos: leerFormula(es.e.f).atomos, notas: notas };
    }
    var ea = errorArabigo(s, limpio);
    if (ea) return ea;
    var palabras = s.replace(/\(.*\)/, '').split(' ');
    if (palabras.indexOf(sinTildes(LG.anh)) >= 0) return { ok: false, error: 'tradicional' };
    for (var i = 0; i < palabras.length; i++) {
      var w = palabras[i].replace(/^d'/, '');
      if (LG.trad.test(w) && !ELEM_NOM[w] && !conPrefijo(w, ELEM_NOM) && !ANIONES[w] && !conPrefijo(w, ANIONES)) return { ok: false, error: 'tradicional' };
    }
    var pt = LG.partir(s), pc = pt && /^(\S+?)(?:\(([ivx]+|\d\+)\))?$/.exec(pt.pc);
    if (!pt || /\s/.test(pt.pa) || !pc) return { ok: false, error: 'estructura' };
    if (pt.sinArticulo) notas.push('articulo');
    var m = [s, pt.pa, pc[1], pc[2]];
    var p1 = conPrefijo(m[1], ANIONES);
    if (!p1) return { ok: false, error: 'palabra', palabra: m[1] };
    var p2 = conPrefijo(m[2], ELEM_NOM);
    if (!p2) return { ok: false, error: 'elemento', palabra: m[2] };
    var rom = null, carga = false, catEl = ELEM_NOM[p2.clave], nC = p2.n;
    if (m[3] && /\+$/.test(m[3])) {
      // Número de carga (IUPAC 2005): «hierro(3+)». En los iones de un átomo coincide con el número de oxidación.
      carga = true; rom = parseInt(m[3], 10);
      if (catEl === 'Hg' && nC === 2 && rom === 2) { rom = 1; nC = null; } // «dimercurio(2+)» = Hg₂²⁺
      else if (catEl === 'Hg' && rom === 1) return { ok: false, error: 'hgCarga' };
      if (!rom) return { ok: false, error: 'arabigo' };
    } else if (m[3]) { rom = ROM_LEE[m[3]]; if (!rom) return { ok: false, error: 'romano' }; }
    if (p2.n === 1) notas.push('monoCat');
    var r = {
      ok: true, anEl: ANIONES[p1.clave], nA: p1.n, catEl: catEl, nC: nC, rom: rom, carga: carga, notas: notas
    };
    // ¿Están bien las tildes? Se reconstruye lo que escribió con su ortografía correcta.
    // (si el elemento tiene dos grafías con la misma letra base, «manganés/manganès», valen las dos)
    var biens = (GRAFIAS[p2.clave] || [ACENTO[p2.clave]]).map(function (g) {
      var b = LG.sal(p1.pref + ACENTO[p1.clave], p2.pref + g + (m[3] ? '(' + m[3] + ')' : ''));
      return pt.sinArticulo ? b.replace(/a(\)?)$/, '$1') : b;
    });
    var bien = biens[0];
    if (biens.indexOf(limpio) < 0) notas.push('tilde:' + bien.replace(/\(([ivx]+)\)$/, function (x, g) { return '(' + g.toUpperCase() + ')'; }));
    var c = construir(r);
    r.atomos = c.atomos; r.error = c.error;
    if (c.error) { r.ok = false; }
    return r;
  }

  // Pasa un nombre leído a fórmula. Con prefijos: se cuentan átomos. Sin ellos: se igualan cargas.
  function construir(r) {
    var catSim = r.catEl, anSim = r.anEl === 'O2' ? 'O' : r.anEl;
    var hayPref = r.nA != null || r.nC != null;
    if (hayPref && r.rom) return { error: 'mixto' };
    if (hayPref) {
      var nA = (r.nA || 1) * (r.anEl === 'O2' ? 2 : 1);
      return { atomos: [[catSim, r.nC || 1], [anSim, nA]], modo: 'prefijos' };
    }
    var est = E[catSim].ox;
    var q = r.rom || (est.length === 1 ? est[0] : null);
    if (!q) return { error: est.length ? 'ambiguo' : 'sinEstados', cat: catSim };
    if (catSim === anSim) return { error: 'sinEstados', cat: catSim };
    var anQ = r.anEl === 'O2' ? 2 : -E[anSim].qa;
    var anPorU = r.anEl === 'O2' ? 2 : 1;
    var catQ = q, catPorU = 1;
    if (catSim === 'Hg' && q === 1) { catQ = 2; catPorU = 2; }
    var L = mcm(catQ, anQ);
    var res = { atomos: [[catSim, L / catQ * catPorU], [anSim, L / anQ * anPorU]], modo: r.rom ? 'stock' : 'sin' };
    if (r.rom && est.indexOf(r.rom) < 0) res.romanoRaro = true;
    return res;
  }

  // ---------- Textos de iones ----------
  function ionCat(info) { return info.hg2 ? 'Hg<sub>2</sub><sup>2+</sup>' : info.cat + '<sup>' + cargaTxt(info.catQ) + '</sup>'; }
  function ionAn(info) { return info.per ? 'O<sub>2</sub><sup>2−</sup>' : info.an + '<sup>' + cargaTxt(info.anQ) + '</sup>'; }
  function nombreCat(info) { return E[info.cat].n + (info.variasOx ? '(' + ROM[info.q] + ')' : ''); }
  // «Un Fe³⁺ aporta +3», «tres O²⁻ aportan −6»
  function aportan(n, ion, q, mayus) {
    var s = n === 1 ? t(mayus ? 'Un {ion} aporta <b>{q}</b>' : 'un {ion} aporta <b>{q}</b>', { ion: ion, q: q }) : t('{n} {ion} aportan <b>{q}</b>', { n: num(n), ion: ion, q: q });
    return mayus ? cap(s) : s;
  }
  function sobran(suma) {
    if (Math.abs(suma) === 1) return suma < 0 ? t('sobra una carga negativa') : t('sobra una carga positiva');
    return suma < 0 ? t('sobran {n} cargas negativas', { n: num(-suma), d: -suma }) : t('sobran {n} cargas positivas', { n: num(suma), d: suma });
  }
  function noSuman(ca, ionC, qc, cb, ionA, qa, suma) {
    return t('{a} y {b}: {c}.', { a: aportan(ca, ionC, qc, true), b: aportan(cb, ionA, qa, false), c: sobran(suma) });
  }
  var MAYUS = function () { return { estado: 'bad', tit: t('Cuidado con las mayúsculas'), linea: t('Cada símbolo empieza por mayúscula y, si tiene segunda letra, va en minúscula: <b>Co</b> es cobalto y <b>CO</b>, carbono y oxígeno.') }; };

  // ---------- Corrección de fórmulas ----------
  function corregirFormula(info, txt, tipoPregunta, op) {
    op = op || {};
    var p = leerFormula(txt);
    if (p.vacio) return null;
    if (!p.ok) {
      if (sinTildes(String(txt).replace(/\s+/g, '').toLowerCase()) === info.f.toLowerCase() || p.error === 'simbolo' && /^[a-z]/.test(String(txt).trim()))
        return MAYUS();
      if (p.error === 'simbolo') return { estado: 'bad', tit: t('No conozco ese símbolo'), linea: t('«<b>{s}</b>» no es el símbolo de ningún elemento.', { s: p.sim }) };
      return { estado: 'bad', tit: t('No entiendo la fórmula'), linea: t('Escribe los símbolos seguidos de sus subíndices, por ejemplo <b>Na<sub>2</sub>S</b>.') };
    }
    var u = p.atomos, notas = [];
    if (p.unoEscrito) notas.push(t('El subíndice 1 no se escribe.'));
    if (iguales(u, info.atomos)) return { estado: 'ok', notas: notas, usuario: u };

    // ¿Mismos elementos y números, pero al revés?
    if (u.length === 2 && u[0][0] === info.an && u[1][0] === info.cat) {
      if (u[0][1] === info.b && u[1][1] === info.a) {
        if (info.halogenoO) return antigua(op, { tit: t('Vale con la norma antigua'), linea: t('Con la IUPAC 2005 se escribe <b>{f}</b>: con los halógenos, el oxígeno va delante.', { f: formulaHTML(info.atomos) }) }, u);
        return { estado: 'bad', tit: t('El orden no es ese'), linea: t('Se escribe primero el elemento que se nombra al final: el <b>{el}</b>.', V(info.cat)), usuario: u };
      }
      return { estado: 'bad', tit: t('Revisa el orden y los subíndices'), linea: t('Se escribe primero el elemento que se nombra al final: el <b>{el}</b>.', V(info.cat)), usuario: u };
    }
    if (u.length !== 2 || u[0][0] !== info.cat || u[1][0] !== info.an) {
      var ajenos = u.filter(function (x) { return x[0] !== info.cat && x[0] !== info.an; }).map(function (x) { return x[0]; });
      var linea = t('El nombre habla de <b>{a}</b> y <b>{b}</b>.', { a: E[info.cat].n, b: info.per ? E.O.n : E[info.an].n });
      if (ajenos.length) {
        var s = ajenos[0];
        linea += ' ' + (E[s] ? t('En tu fórmula, <b>{s}</b> es el {el}.', V(s)) : t('En tu fórmula, <b>{s}</b> es otro elemento.', { s: s }));
      }
      return { estado: 'bad', tit: t('Revisa los elementos'), linea: linea, usuario: u };
    }
    // Mismos elementos y orden; cambian los subíndices
    var ua = u[0][1], ub = u[1][1];
    if (tipoPregunta === 'prefijos') return { estado: 'bad', tit: t('Los prefijos dicen cuántos hay'), linea: t('Cada prefijo indica cuántos átomos hay de ese elemento: di = 2, tri = 3, tetra = 4… Sin prefijo, hay uno.'), usuario: u, lee: true };
    if (tipoPregunta === 'especial' || !info.cargas) return { estado: 'bad', tit: t('No es esa'), linea: t('Este nombre hay que sabérselo: es uno de los compuestos con nombre propio.'), usuario: u };
    var qAt = info.per ? -1 : info.anQ;           // carga por átomo del anión
    var qCatAt = info.hg2 ? 1 : info.q;
    var suma = ua * qCatAt + ub * qAt;
    if (suma === 0) {
      if (info.per) return { estado: 'bad', tit: t('Los peróxidos no se simplifican'), linea: t('El ion peróxido es <b>O<sub>2</sub><sup>2−</sup></b>: sus dos oxígenos van siempre juntos.'), usuario: u };
      if (info.hg2) return { estado: 'bad', tit: t('El mercurio(I) va en pareja'), linea: t('El ion mercurio(I) es <b>Hg<sub>2</sub><sup>2+</sup></b>: sus dos átomos van siempre juntos.'), usuario: u };
      return { estado: 'bad', tit: t('Casi: falta simplificar'), linea: t('Las cargas suman cero, pero se escribe con los números más pequeños posibles.'), usuario: u, montaje: true };
    }
    if (info.per && ub % 2 === 1) return { estado: 'bad', tit: t('En los peróxidos el oxígeno va de dos en dos'), linea: t('El ion peróxido es <b>O<sub>2</sub><sup>2−</sup></b>: lleva dos oxígenos y carga −2.'), usuario: u };
    // ¿Es la fórmula de otro número de oxidación del mismo elemento?
    var q2 = ub * -qAt / ua;
    if ((tipoPregunta === 'stock' || tipoPregunta === 'carga') && info.variasOx && Number.isInteger(q2) && q2 !== info.q && E[info.cat].ox.indexOf(q2) >= 0 && mcd(ua, ub) === 1) {
      return { estado: 'bad', tit: t('Esa es de otro número de oxidación'), linea: t('En <b>{f}</b> cada {s} aporta {q}: sería el {el}({r}). El nombre pide <b>{pide}</b>.', V(info.cat, { f: formulaHTML(u), q: menos(q2), r: ROM[q2], pide: nombreCat(info) })), usuario: u, montaje: true };
    }
    var catU = info.hg2 ? ua / 2 : ua, anU = info.per ? ub / 2 : ub;
    var pos = ua * qCatAt, neg = ub * qAt;
    return { estado: 'bad', tit: t('Las cargas no suman cero'), linea: noSuman(catU, ionCat(info), menos(pos), anU, ionAn(info), menos(neg), suma), usuario: u, montaje: true };
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function antigua(op, r, u) {
    r.usuario = u;
    if (op.antiguaVerde) { r.estado = 'ok'; r.notas = [t('Ojo: {x}', { x: r.linea })]; delete r.tit; delete r.linea; return r; }
    r.estado = 'amb';
    return r;
  }

  // ---------- Corrección de nombres ----------
  function notasNombre(r, info) {
    var out = [];
    (r.notas || []).forEach(function (n) {
      if (n.indexOf('tilde:') === 0) out.push(t('Ojo con las tildes: se escribe «{x}».', { x: n.slice(6) }));
      else if (n === 'espacio') out.push(r.carga ? t('La carga va pegada al nombre, sin espacio: {x}.', { x: E[r.catEl].n + '(' + r.rom + '+)' }) : t('El número de oxidación va pegado al nombre, sin espacio: {x}.', { x: (E[r.catEl] ? E[r.catEl].n : E.Fe.n) + '(' + (ROM[r.rom] || 'III') + ')' }));
      else if (n === 'monoCat') out.push(t('«mono» delante del segundo elemento sobra.'));
      else if (n === 'articulo') out.push(t('Falta el artículo -a al final del nombre.'));
    });
    if (r.rom && E[r.catEl] && E[r.catEl].ox.length === 1) out.push(r.carga ? t('No hace falta la carga: el {el} solo forma el ion {ion}.', V(r.catEl, { ion: r.catEl + '<sup>' + cargaTxt(E[r.catEl].ox[0]) + '</sup>' })) : t('No hace falta el número de oxidación: el {el} solo actúa con +{n}.', V(r.catEl, { n: E[r.catEl].ox[0] })));
    else if (r.carga && info && info.ionico) out.push(cargaComoRomano(r));
    return out;
  }

  var ERR_CARGA = {
    arabigo: ['¿Número de oxidación o carga?', 'Con el número de oxidación se usan romanos: <b>{r}</b>. Si quieres poner la carga del ion, va en arábigos y con su signo detrás: <b>{c}</b>.'],
    arabigoNM: ['Número de oxidación en romanos', 'El número de oxidación se escribe en números romanos: <b>{r}</b>.'],
    cargaSigno: ['El signo va detrás', 'La carga se escribe con el número y después el signo: <b>{c}</b>, no «{m}».'],
    cargaNegativa: ['El metal es el catión', 'El metal es el ion positivo: su carga lleva el signo +, por ejemplo <b>{c}</b>.'],
    hgCarga: ['El mercurio(I) va de dos en dos', 'El mercurio(I) forma el ion Hg<sub>2</sub><sup>2+</sup>: con la carga se escribe <b>dimercurio(2+)</b>, por ejemplo «cloruro de dimercurio(2+)».']
  };
  // Nota en verde: el nombre con carga equivale al de número de oxidación
  function cargaComoRomano(r) {
    var el = E[r.catEl].n, hg2 = r.catEl === 'Hg' && r.rom === 1;
    return t('Con el número de carga del ion: {a} es lo mismo que {b}.', { a: '<b>' + (hg2 ? PREF[2] + el + '(2+)' : el + '(' + r.rom + '+)') + '</b>', b: '<b>' + el + '(' + ROM[r.rom] + ')</b>' });
  }
  function corregirNombre(info, txt, op) {
    op = op || {};
    var r = leerNombre(txt);
    if (r.vacio) return null;
    var errores = {
      arabigo: ['Número de oxidación en romanos', 'Se escribe en números romanos y pegado al nombre: hierro(III).'],
      tradicional: ['Esa nomenclatura ya no se usa', 'Los nombres con -oso, -ico o «anhídrido» son de la nomenclatura tradicional. En los binarios se usan prefijos o el número de oxidación.'],
      estructura: ['No reconozco el nombre', 'Los binarios se nombran así: «óxido de…», «cloruro de…», «sulfuro de…», con prefijos o con el número de oxidación.'],
      romano: ['Revisa el número romano', 'Los números de oxidación se escriben I, II, III, IV, V, VI, VII.'],
      mixto: ['Prefijos o número de oxidación, no los dos', 'Elige una forma: «trióxido de dihierro» u «óxido de hierro(III)».']
    };
    Object.keys(ERR_CARGA).forEach(function (k) { errores[k] = ERR_CARGA[k]; });
    if (!r.ok && errores[r.error]) return { estado: 'bad', tit: t(errores[r.error][0]), linea: t(errores[r.error][1], r.vars) };
    if (!r.ok && r.error === 'palabra') return { estado: 'bad', tit: t('No reconozco «{x}»', { x: r.palabra }), linea: t('La primera palabra nombra lo que va al final de la fórmula: óxido, peróxido, hidruro, cloruro, sulfuro…') };
    if (!r.ok && r.error === 'elemento') return { estado: 'bad', tit: t('No reconozco «{x}»', { x: r.palabra }), linea: t('Después de «de» va el nombre del elemento que se escribe primero en la fórmula.') };
    if (!r.ok && r.error === 'ambiguo' && r.anEl === 'H' && !E[r.catEl].metal)
      return { estado: 'bad', tit: t('Falta decir cuántos'), linea: t('Con el {el}, el hidrógeno se nombra con prefijos (cuántos hidruros hay) o con su nombre propio.', V(r.catEl)) };
    if (!r.ok && r.error === 'ambiguo') {
      var ox = E[r.catEl].ox.map(menos), oxs = ox.length > 1 ? t('{a} o {b}', { a: ox.slice(0, -1).join(', '), b: ox[ox.length - 1] }) : ox[0];
      return { estado: 'bad', tit: t('Falta decir cuál'), linea: t('El {el} puede actuar con {ox}: indícalo con el número de oxidación entre paréntesis o usa prefijos.', V(r.catEl, { ox: oxs })) };
    }
    if (!r.ok && r.error === 'sinEstados') return { estado: 'bad', tit: t('Este se nombra con prefijos'), linea: t('Cuenta los átomos de cada elemento y usa di-, tri-, tetra-…') };
    if (!r.ok) return { estado: 'bad', tit: t('No reconozco el nombre'), linea: '' };

    var notas = notasNombre(r, info);
    if (r.especial && r.especial.e === 'amb') {
      if (r.especial.f !== info.f) return otro(info, r.atomos);
      var msg = LG.msg(r.especial);
      if (op.antiguaVerde) return { estado: 'ok', notas: [msg] };
      return { estado: 'amb', tit: r.especial.viejo ? t('Vale con la norma antigua') : t('Vale solo para la disolución'), linea: msg };
    }
    if (iguales(r.atomos, info.atomos)) {
      if (r.carga && !info.ionico && r.catEl !== 'Hg') return { estado: 'amb', tit: t('Aquí no hay iones'), linea: t('El número de carga solo se usa con iones, y este compuesto está formado por moléculas. Usa prefijos o el número de oxidación: <b>{n}</b>.', { n: info.nombres[0].n }) };
      return { estado: 'ok', notas: notas, noms: nomsDe(r, info) };
    }
    var inv = r.atomos[0][0] === info.an && r.atomos[1][0] === info.cat && r.atomos[0][1] === info.b && r.atomos[1][1] === info.a;
    if (inv && info.halogenoO) {
      return antigua(op, { tit: t('Vale con la norma antigua'), linea: t('Con la IUPAC 2005 el halógeno se nombra terminado en -uro: <b>{n}</b>.', { n: info.nombres[0].n, uro: LG.uro }) }, r.atomos);
    }
    return otro(info, r.atomos, r);
  }
  // Nomenclatura que ha usado el alumno, para «Pedir una concreta»
  function nomsDe(r, info) {
    if (r.especial) return ['esp'];
    if (r.carga) return ['carga'];
    if (r.nA != null || r.nC != null) return ['pref'];
    if (r.rom) return ['ox'];
    var l = info.ionico ? ['ox', 'carga'] : ['ox'];
    if (info.a === 1 && info.b === 1) l.push('pref');
    return l;
  }
  function otro(info, at, r) {
    var linea = t('Tu nombre corresponde a <b>{a}</b>, y aquí tienes <b>{b}</b>.', { a: formulaHTML(at), b: formulaHTML(info.atomos) });
    if (r && r.rom && E[r.catEl].ox.indexOf(r.rom) < 0) linea += ' ' + t('Además, el {el} no actúa con {q} en estos compuestos.', V(r.catEl, { q: menos(r.rom) }));
    var sameEl = at[0][0] === info.cat && at[1][0] === info.an;
    if (sameEl && info.cargas && info.variasOx && r && !r.nA && !r.nC) linea += ' ' + t('Cuenta las cargas: ¿cuánto aporta cada {s}?', { s: info.cat });
    return { estado: 'bad', tit: t('Ese nombre es de otro compuesto'), linea: linea, usuario: at, montaje: sameEl && info.cargas };
  }

  // ---------- Pistas y explicaciones ----------
  function pista(info, ej) {
    if (ej.sentido === 'formular') {
      if (ej.tipo === 'prefijos') return t('Cada prefijo dice cuántos átomos hay: mono 1, di 2, tri 3, tetra 4, penta 5, hexa 6, hepta 7. El elemento que se nombra al final se escribe primero.');
      if (ej.tipo === 'especial') return t('Es un nombre propio que hay que saberse. Piensa en qué elemento lleva y cuántos hidrógenos le hacen falta.');
      var anN = info.per ? PEROX : E[info.an].an;
      var tx = info.variasOx ? t('El {cat} es <b>{ic}</b> y el {an} es <b>{ia}</b>.', V(info.cat, { cat: nombreCat(info), ic: ionCat(info), an: anN, ia: ionAn(info) })) + ' '
        : t('El {el} solo actúa con <b>{q}</b> y el {an} es <b>{ia}</b>.', V(info.cat, { q: menos(info.q), an: anN, ia: ionAn(info) })) + ' ';
      return tx + t('Busca cuántos de cada uno hacen falta para que las cargas sumen cero.');
    }
    if (info.halogenoO) return t('Con la IUPAC 2005 se nombra primero el halógeno, terminado en -uro, y después el oxígeno. Usa prefijos para contar los átomos.', { uro: LG.uro });
    if (info.progenitor) return t('Puedes usar prefijos (cuántos hidruros hay) o su nombre propio.');
    if (!info.cargas) return t('Usa prefijos: cuenta los átomos de cada elemento.');
    var p = t('Cada {x} aporta <b>{q}</b>.', { x: info.per ? 'O<sub>2</sub>' : info.an, q: menos(info.anQ) }) + ' ';
    if (!info.variasOx) return p + t('El {el} solo actúa con un número de oxidación, así que no hace falta indicarlo.', V(info.cat));
    return p + t('Calcula cuánto aporta cada {s} para que todo sume cero y escríbelo en romanos, o usa prefijos.', { s: info.cat });
  }

  // Devuelve los datos para «Ver por qué»: lectura de prefijos, montaje de piezas y frase clave.
  function porQue(info) {
    var x = { lee: [], clave: '' };
    var pre = info.nombres.filter(function (n) { return n.tipo === 'prefijos'; })[0];
    if (pre) {
      var anW = E[info.an].an;
      var la = { txt: info.b === 1 ? (/(^|\s)mon/.test(pre.n) ? unir('mono', anW) : anW) : unir(PREF[info.b], anW), sig: info.b + ' ' + info.an };
      var lc = { t: unir(info.a === 1 ? '' : PREF[info.a], E[info.cat].n), sig: info.a + ' ' + info.cat };
      var o = LG.leeOrden(la, lc);
      x.lee = o.map(function (y) { return y.txt != null ? y : { txt: y.t, sig: y.sig }; });
    }
    if (info.halogenoO) {
      x.clave = t('Con la IUPAC 2005 los halógenos (Cl, Br, I) se tratan como más electronegativos que el oxígeno: el <b>O se escribe delante</b> y el halógeno se nombra terminado en <b>-uro</b>.', { uro: LG.uro });
      return x;
    }
    if (info.progenitor) {
      var props = info.nombres.filter(function (n) { return n.tipo === 'especial'; }).map(function (n) { return n.n; });
      x.clave = t('Con N, P, As, C y Si el hidrógeno <b>se escribe detrás</b>. Se nombran con prefijos o con su nombre propio') +
        (props.length ? ' (<b>' + props.join('</b> ' + t('o') + ' <b>') + '</b>)' : '') + '.';
      return x;
    }
    var prop = ' ' + t('Es una proporción, no una molécula.');
    if (info.ionico) {
      if (info.catQ === -info.anQ) x.clave = t('Las cargas se anulan una a una: <b>{a} {ic}</b> por cada <b>{b} {ia}</b>.', { a: info.catU, ic: ionCat(info), b: info.anU, ia: ionAn(info) }) + prop;
      else {
        var L = mcm(info.catQ, -info.anQ);
        x.clave = t('{p} y {q} se encuentran en <b>{L}</b>: <b>{a} {ic}</b> (+{L}) por cada <b>{b} {ia}</b> (−{L}).', { p: info.catQ, q: -info.anQ, L: L, a: info.catU, ic: ionCat(info), b: info.anU, ia: ionAn(info) }) + prop;
      }
      if (info.per) x.clave += ' ' + t('El peróxido O<sub>2</sub><sup>2−</sup> no se simplifica.');
      if (info.hg2) x.clave += ' ' + t('El mercurio(I) va siempre en pareja.');
    } else if (E[info.cat].metal) {
      var t2 = info.catU * info.catQ;
      x.clave = t('Las cargas suman cero: {a} − {b} = 0. Ojo: en este compuesto los enlaces no son entre iones; las piezas solo sirven para contar las cargas.', { a: menos(t2), b: t2 });
      if (info.hg2) x.clave += ' ' + t('El mercurio(I) va siempre en pareja.');
    } else {
      var tot = info.catU * info.catQ;
      x.clave = t('Los números de oxidación también suman cero: {a} − {b} = 0. Aquí sí hay moléculas: los prefijos cuentan sus átomos.', { a: menos(tot), b: tot });
    }
    return x;
  }

  G.MOTOR = {
    leerFormula: leerFormula, formulaHTML: formulaHTML, formulaTxt: formulaTxt, iguales: iguales,
    analizar: analizar, leerNombre: leerNombre, construir: construir, nomsDe: nomsDe,
    corregirFormula: corregirFormula, corregirNombre: corregirNombre,
    pista: pista, porQue: porQue, ionCat: ionCat, ionAn: ionAn, cargaTxt: cargaTxt, sinTildes: sinTildes, PREF: PREF, ROM: ROM, num: num, cap: cap, noSuman: noSuman, menos: menos, nombreCat: nombreCat,
    ERR_CARGA: ERR_CARGA, errorArabigo: errorArabigo, normalizarCarga: normalizarCarga, cargaComoRomano: cargaComoRomano
  };
})(typeof window !== 'undefined' ? window : globalThis);
