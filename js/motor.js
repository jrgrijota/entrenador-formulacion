// Motor del Entrenador de formulación: lee fórmulas y nombres de compuestos binarios,
// genera los nombres válidos (IUPAC 2005) y corrige con un diagnóstico solo cuando es seguro.
(function (G) {
  'use strict';
  var D = G.DATOS, E = D.ELEMENTOS;
  var PREF = ['', 'mono', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'deca'];
  var ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  var NUM = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce'];
  var HALOGENOS_O = { Cl: 1, Br: 1, I: 1 };
  var SIMBOLOS = {};
  D.TABLA.forEach(function (t) { SIMBOLOS[t[0]] = 1; });

  function sinTildes(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function mcd(a, b) { return b ? mcd(b, a % b) : a; }
  function mcm(a, b) { return a / mcd(a, b) * b; }
  function menos(n) { return n < 0 ? '−' + (-n) : '+' + n; }
  function cargaTxt(q) { var a = Math.abs(q); return (a === 1 ? '' : a) + (q < 0 ? '−' : '+'); }
  function num(n) { return NUM[n] || String(n); }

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

  function unir(pref, palabra) {
    if (!pref) return palabra;
    if (pref === 'mono' && /^[oó]/.test(palabra)) return 'mon' + palabra;
    return pref + palabra;
  }
  function nombrePrefijos(info) {
    var anW = E[info.an].an; // en los peróxidos se cuentan átomos de O: «dióxido de disodio»
    var mono = info.b === 1 && info.a === 1 && info.variasOx;
    var p1 = info.b === 1 ? (mono ? 'mono' : '') : PREF[info.b];
    return unir(p1, anW) + ' de ' + unir(info.a === 1 ? '' : PREF[info.a], E[info.cat].n);
  }
  function nombreStock(info) {
    if (!info.cargas) return null;
    var anW = info.per ? 'peróxido' : E[info.an].an;
    var n = anW + ' de ' + E[info.cat].n + (info.variasOx ? '(' + ROM[info.q] + ')' : '');
    var r = construir({ anEl: info.per ? 'O2' : info.an, catEl: info.cat, rom: info.variasOx ? info.q : null });
    return r.atomos && iguales(r.atomos, info.atomos) ? n : null;
  }
  function nombresDe(info) {
    var lista = [], pre = nombrePrefijos(info), st = nombreStock(info);
    var mostrarStock = st && (info.ionico || info.fam === 'oxidos' || (info.cat === 'H' && info.an !== 'O'));
    if (mostrarStock && st === pre) lista.push({ t: 'Nombre', n: pre, tipo: 'stock' });
    else {
      lista.push({ t: 'Con prefijos', n: pre, tipo: 'prefijos' });
      if (mostrarStock) lista.push({ t: info.variasOx ? 'Con número de oxidación (Stock)' : 'Sin prefijos', n: st, tipo: 'stock' });
    }
    D.NOMBRES_ESPECIALES.forEach(function (e) {
      if (e.f === info.f && e.e === 'ok') lista.push({ t: e.tipo === 'común' ? 'Nombre común' : 'Nombre de hidruro progenitor', n: e.nom, tipo: 'especial' });
    });
    return lista;
  }

  // ---------- Nombres ----------
  var ANIONES = { 'peroxido': 'O2' }, ACENTO = { 'peroxido': 'peróxido' };
  var ELEM_NOM = {};
  Object.keys(E).forEach(function (s) {
    var e = E[s];
    if (e.an) { ANIONES[sinTildes(e.an)] = s; ACENTO[sinTildes(e.an)] = e.an; }
    [e.n].concat(e.alt || []).forEach(function (n) { ELEM_NOM[sinTildes(n)] = s; ACENTO[sinTildes(n)] = n; });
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
      var corto = p.slice(0, -1); // elisión de la vocal ante «o»
      if (w.indexOf(corto) === 0 && w.charAt(corto.length) === 'o' && mapa[w.slice(corto.length)]) return { n: k, clave: w.slice(corto.length), pref: corto };
    }
    return null;
  }

  function leerNombre(txt) {
    var bruto = String(txt || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!bruto) return { ok: false, vacio: true };
    var notas = [];
    if (/\s\(/.test(bruto)) notas.push('espacio');
    var limpio = bruto.replace(/\s*\(\s*/g, '(').replace(/\s*\)/g, ')');
    var s = sinTildes(limpio);
    if (ESPECIALES[s]) {
      var es = ESPECIALES[s];
      if (es.bien.indexOf(limpio) < 0) notas.push('tilde:' + es.bien[0]);
      return { ok: true, especial: es.e, atomos: leerFormula(es.e.f).atomos, notas: notas };
    }
    if (/\(\s*[+\-]?\d/.test(s)) return { ok: false, error: 'arabigo' };
    var palabras = s.replace(/\(.*\)/, '').split(' ');
    if (palabras[0] === 'anhidrido') return { ok: false, error: 'tradicional' };
    for (var i = 0; i < palabras.length; i++) {
      var w = palabras[i];
      if (/(oso|ico)$/.test(w) && !ELEM_NOM[w] && !conPrefijo(w, ELEM_NOM)) return { ok: false, error: 'tradicional' };
    }
    var m = s.match(/^(\S+) de (\S+?)(?:\(([ivx]+)\))?$/);
    if (!m) return { ok: false, error: 'estructura' };
    var p1 = conPrefijo(m[1], ANIONES);
    if (!p1) return { ok: false, error: 'palabra', palabra: m[1] };
    var p2 = conPrefijo(m[2], ELEM_NOM);
    if (!p2) return { ok: false, error: 'elemento', palabra: m[2] };
    var rom = null;
    if (m[3]) { rom = ROM_LEE[m[3]]; if (!rom) return { ok: false, error: 'romano' }; }
    if (p2.n === 1) notas.push('monoCat');
    var r = {
      ok: true, anEl: ANIONES[p1.clave], nA: p1.n, catEl: ELEM_NOM[p2.clave], nC: p2.n, rom: rom, notas: notas
    };
    // ¿Están bien las tildes? Se reconstruye lo que escribió con su ortografía correcta.
    var bien = p1.pref + ACENTO[p1.clave] + ' de ' + p2.pref + ACENTO[p2.clave] + (m[3] ? '(' + m[3] + ')' : '');
    if (bien !== limpio) notas.push('tilde:' + bien.replace(/\(([ivx]+)\)$/, function (x, g) { return '(' + g.toUpperCase() + ')'; }));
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
  function aporta(n) { return n === 1 ? 'aporta' : 'aportan'; }

  // ---------- Corrección de fórmulas ----------
  function corregirFormula(info, txt, tipoPregunta, op) {
    op = op || {};
    var p = leerFormula(txt);
    if (p.vacio) return null;
    if (!p.ok) {
      if (sinTildes(String(txt).replace(/\s+/g, '').toLowerCase()) === info.f.toLowerCase() || p.error === 'simbolo' && /^[a-z]/.test(String(txt).trim()))
        return { estado: 'bad', tit: 'Cuidado con las mayúsculas', linea: 'Cada símbolo empieza por mayúscula y, si tiene segunda letra, va en minúscula: <b>Co</b> es cobalto y <b>CO</b>, carbono y oxígeno.' };
      if (p.error === 'simbolo') return { estado: 'bad', tit: 'No conozco ese símbolo', linea: '«<b>' + p.sim + '</b>» no es el símbolo de ningún elemento.' };
      return { estado: 'bad', tit: 'No entiendo la fórmula', linea: 'Escribe los símbolos seguidos de sus subíndices, por ejemplo <b>Na<sub>2</sub>S</b>.' };
    }
    var u = p.atomos, notas = [];
    if (p.unoEscrito) notas.push('El subíndice 1 no se escribe.');
    if (iguales(u, info.atomos)) return { estado: 'ok', notas: notas, usuario: u };

    // ¿Mismos elementos y números, pero al revés?
    if (u.length === 2 && u[0][0] === info.an && u[1][0] === info.cat) {
      if (u[0][1] === info.b && u[1][1] === info.a) {
        if (info.halogenoO) return antigua(op, { tit: 'Vale con la norma antigua', linea: 'Con la IUPAC 2005 se escribe <b>' + formulaHTML(info.atomos) + '</b>: con los halógenos, el oxígeno va delante.' }, u);
        return { estado: 'bad', tit: 'El orden no es ese', linea: 'Se escribe primero el elemento que se nombra al final: el <b>' + E[info.cat].n + '</b>.', usuario: u };
      }
      return { estado: 'bad', tit: 'Revisa el orden y los subíndices', linea: 'Se escribe primero el elemento que se nombra al final: el <b>' + E[info.cat].n + '</b>.', usuario: u };
    }
    if (u.length !== 2 || u[0][0] !== info.cat || u[1][0] !== info.an) {
      var ajenos = u.filter(function (x) { return x[0] !== info.cat && x[0] !== info.an; }).map(function (x) { return x[0]; });
      var linea = 'El nombre habla de <b>' + E[info.cat].n + '</b> y <b>' + (info.per ? 'oxígeno' : E[info.an].n) + '</b>.';
      if (ajenos.length) {
        var s = ajenos[0];
        linea += ' En tu fórmula, <b>' + s + '</b> es ' + (E[s] ? 'el ' + E[s].n : 'otro elemento') + '.';
      }
      return { estado: 'bad', tit: 'Revisa los elementos', linea: linea, usuario: u };
    }
    // Mismos elementos y orden; cambian los subíndices
    var ua = u[0][1], ub = u[1][1];
    if (tipoPregunta === 'prefijos') return { estado: 'bad', tit: 'Los prefijos dicen cuántos hay', linea: 'Cada prefijo indica cuántos átomos hay de ese elemento: di = 2, tri = 3, tetra = 4… Sin prefijo, hay uno.', usuario: u, lee: true };
    if (tipoPregunta === 'especial' || !info.cargas) return { estado: 'bad', tit: 'No es esa', linea: 'Este nombre hay que sabérselo: es uno de los compuestos con nombre propio.', usuario: u };
    var qAt = info.per ? -1 : info.anQ;           // carga por átomo del anión
    var qCatAt = info.hg2 ? 1 : info.q;
    var suma = ua * qCatAt + ub * qAt;
    if (suma === 0) {
      if (info.per) return { estado: 'bad', tit: 'Los peróxidos no se simplifican', linea: 'El ion peróxido es <b>O<sub>2</sub><sup>2−</sup></b>: sus dos oxígenos van siempre juntos.', usuario: u };
      if (info.hg2) return { estado: 'bad', tit: 'El mercurio(I) va en pareja', linea: 'El ion mercurio(I) es <b>Hg<sub>2</sub><sup>2+</sup></b>: sus dos átomos van siempre juntos.', usuario: u };
      return { estado: 'bad', tit: 'Casi: falta simplificar', linea: 'Las cargas suman cero, pero se escribe con los números más pequeños posibles.', usuario: u, montaje: true };
    }
    if (info.per && ub % 2 === 1) return { estado: 'bad', tit: 'En los peróxidos el oxígeno va de dos en dos', linea: 'El ion peróxido es <b>O<sub>2</sub><sup>2−</sup></b>: lleva dos oxígenos y carga −2.', usuario: u };
    // ¿Es la fórmula de otro número de oxidación del mismo elemento?
    var q2 = ub * -qAt / ua;
    if (tipoPregunta === 'stock' && info.variasOx && Number.isInteger(q2) && q2 !== info.q && E[info.cat].ox.indexOf(q2) >= 0 && mcd(ua, ub) === 1) {
      return { estado: 'bad', tit: 'Esa es de otro número de oxidación', linea: 'En <b>' + formulaHTML(u) + '</b> cada ' + info.cat + ' aporta ' + menos(q2) + ': sería el ' + E[info.cat].n + '(' + ROM[q2] + '). El nombre pide <b>' + nombreCat(info) + '</b>.', usuario: u, montaje: true };
    }
    var catU = info.hg2 ? ua / 2 : ua, anU = info.per ? ub / 2 : ub;
    var pos = ua * qCatAt, neg = ub * qAt;
    var sobra = suma < 0 ? 'sobran ' + num(-suma) + ' cargas negativas' : 'sobran ' + num(suma) + ' cargas positivas';
    if (Math.abs(suma) === 1) sobra = suma < 0 ? 'sobra una carga negativa' : 'sobra una carga positiva';
    var l2 = (catU === 1 ? 'Un' : cap(num(catU))) + ' ' + ionCat(info) + ' ' + aporta(catU) + ' <b>' + menos(pos) + '</b> y ' +
      (anU === 1 ? 'un' : num(anU)) + ' ' + ionAn(info) + ' ' + aporta(anU) + ' <b>' + menos(neg) + '</b>: ' + sobra + '.';
    return { estado: 'bad', tit: 'Las cargas no suman cero', linea: l2, usuario: u, montaje: true };
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function antigua(op, r, u) {
    r.usuario = u;
    if (op.antiguaVerde) { r.estado = 'ok'; r.notas = [r.linea.replace(/^Con la IUPAC/, 'Ojo: con la IUPAC')]; delete r.tit; delete r.linea; return r; }
    r.estado = 'amb';
    return r;
  }

  // ---------- Corrección de nombres ----------
  var NOTA = {
    monoCat: '«mono» delante del segundo elemento sobra.'
  };
  function notasNombre(r, info) {
    var out = [];
    (r.notas || []).forEach(function (n) {
      if (n.indexOf('tilde:') === 0) out.push('Ojo con las tildes: se escribe «' + n.slice(6) + '».');
      else if (n === 'espacio') out.push('El número de oxidación va pegado al nombre, sin espacio: ' + (E[r.catEl] ? E[r.catEl].n : 'hierro') + '(' + (ROM[r.rom] || 'III') + ').');
      else if (NOTA[n]) out.push(NOTA[n]);
    });
    if (r.rom && E[r.catEl] && E[r.catEl].ox.length === 1) out.push('No hace falta el número de oxidación: el ' + E[r.catEl].n + ' solo actúa con +' + E[r.catEl].ox[0] + '.');
    return out;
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
    if (!r.ok && errores[r.error]) return { estado: 'bad', tit: errores[r.error][0], linea: errores[r.error][1] };
    if (!r.ok && r.error === 'palabra') return { estado: 'bad', tit: 'No reconozco «' + r.palabra + '»', linea: 'La primera palabra nombra lo que va al final de la fórmula: óxido, peróxido, hidruro, cloruro, sulfuro…' };
    if (!r.ok && r.error === 'elemento') return { estado: 'bad', tit: 'No reconozco «' + r.palabra + '»', linea: 'Después de «de» va el nombre del elemento que se escribe primero en la fórmula.' };
    if (!r.ok && r.error === 'ambiguo' && r.anEl === 'H' && !E[r.catEl].metal)
      return { estado: 'bad', tit: 'Falta decir cuántos', linea: 'Con el ' + E[r.catEl].n + ', el hidrógeno se nombra con prefijos (cuántos hidruros hay) o con su nombre propio.' };
    if (!r.ok && r.error === 'ambiguo') {
      var ox = E[r.catEl].ox.map(menos).join(', ').replace(/, ([^,]*)$/, ' o $1');
      return { estado: 'bad', tit: 'Falta decir cuál', linea: 'El ' + E[r.catEl].n + ' puede actuar con ' + ox + ': indícalo con el número de oxidación entre paréntesis o usa prefijos.' };
    }
    if (!r.ok && r.error === 'sinEstados') return { estado: 'bad', tit: 'Este se nombra con prefijos', linea: 'Cuenta los átomos de cada elemento y usa di-, tri-, tetra-…' };
    if (!r.ok) return { estado: 'bad', tit: 'No reconozco el nombre', linea: '' };

    var notas = notasNombre(r, info);
    if (r.especial && r.especial.e === 'amb') {
      if (r.especial.f !== info.f) return otro(info, r.atomos);
      if (op.antiguaVerde) return { estado: 'ok', notas: [r.especial.msg] };
      return { estado: 'amb', tit: /antiguo/.test(r.especial.msg) ? 'Vale con la norma antigua' : 'Vale solo para la disolución', linea: r.especial.msg };
    }
    if (iguales(r.atomos, info.atomos)) return { estado: 'ok', notas: notas };
    var inv = r.atomos[0][0] === info.an && r.atomos[1][0] === info.cat && r.atomos[0][1] === info.b && r.atomos[1][1] === info.a;
    if (inv && info.halogenoO) {
      return antigua(op, { tit: 'Vale con la norma antigua', linea: 'Con la IUPAC 2005 el halógeno se nombra terminado en -uro: <b>' + info.nombres[0].n + '</b>.' }, r.atomos);
    }
    return otro(info, r.atomos, r);
  }
  function otro(info, at, r) {
    var linea = 'Tu nombre corresponde a <b>' + formulaHTML(at) + '</b>, y aquí tienes <b>' + formulaHTML(info.atomos) + '</b>.';
    if (r && r.rom && E[r.catEl].ox.indexOf(r.rom) < 0) linea += ' Además, el ' + E[r.catEl].n + ' no actúa con ' + menos(r.rom) + ' en estos compuestos.';
    var sameEl = at[0][0] === info.cat && at[1][0] === info.an;
    if (sameEl && info.cargas && info.variasOx && r && !r.nA && !r.nC) linea += ' Cuenta las cargas: ¿cuánto aporta cada ' + info.cat + '?';
    return { estado: 'bad', tit: 'Ese nombre es de otro compuesto', linea: linea, usuario: at, montaje: sameEl && info.cargas };
  }

  // ---------- Pistas y explicaciones ----------
  function pista(info, ej) {
    if (ej.sentido === 'formular') {
      if (ej.tipo === 'prefijos') return 'Cada prefijo dice cuántos átomos hay: mono 1, di 2, tri 3, tetra 4, penta 5, hexa 6, hepta 7. El elemento que se nombra al final se escribe primero.';
      if (ej.tipo === 'especial') return 'Es un nombre propio que hay que saberse. Piensa en qué elemento lleva y cuántos hidrógenos le hacen falta.';
      var t = 'El ' + nombreCat(info) + ' es <b>' + ionCat(info) + '</b> y el ' + (info.per ? 'peróxido' : E[info.an].an) + ' es <b>' + ionAn(info) + '</b>. ';
      if (!info.variasOx) t = 'El ' + E[info.cat].n + ' solo actúa con <b>' + menos(info.q) + '</b> y el ' + (info.per ? 'peróxido' : E[info.an].an) + ' es <b>' + ionAn(info) + '</b>. ';
      return t + 'Busca cuántos de cada uno hacen falta para que las cargas sumen cero.';
    }
    if (info.halogenoO) return 'Con la IUPAC 2005 se nombra primero el halógeno, terminado en -uro, y después el oxígeno. Usa prefijos para contar los átomos.';
    if (info.progenitor) return 'Puedes usar prefijos (cuántos hidruros hay) o su nombre propio.';
    if (!info.cargas) return 'Usa prefijos: cuenta los átomos de cada elemento.';
    var p = 'Cada ' + (info.per ? 'O<sub>2</sub>' : info.an) + ' aporta <b>' + menos(info.anQ) + '</b>. ';
    if (!info.variasOx) return p + 'El ' + E[info.cat].n + ' solo actúa con un número de oxidación, así que no hace falta indicarlo.';
    return p + 'Calcula cuánto aporta cada ' + info.cat + ' para que todo sume cero y escríbelo en romanos, o usa prefijos.';
  }

  // Devuelve los datos para «Ver por qué»: lectura de prefijos, montaje de piezas y frase clave.
  function porQue(info) {
    var x = { lee: [], clave: '' };
    var pre = info.nombres.filter(function (n) { return n.tipo === 'prefijos'; })[0];
    if (pre) {
      var anW = E[info.an].an;
      x.lee.push({ txt: info.b === 1 ? (/^mon/.test(pre.n) ? 'mon' + anW : anW) : unir(PREF[info.b], anW), sig: info.b + ' ' + info.an });
      x.lee.push({ txt: 'de ' + unir(info.a === 1 ? '' : PREF[info.a], E[info.cat].n), sig: info.a + ' ' + info.cat });
    }
    if (info.halogenoO) {
      x.clave = 'Con la IUPAC 2005 los halógenos (Cl, Br, I) se tratan como más electronegativos que el oxígeno: el <b>O se escribe delante</b> y el halógeno se nombra terminado en <b>-uro</b>.';
      return x;
    }
    if (info.progenitor) {
      x.clave = 'Con N, P, As, C y Si el hidrógeno <b>se escribe detrás</b>. Se nombran con prefijos o con su nombre propio' +
        (function (l) { return l.length ? ' (<b>' + l.join('</b> o <b>') + '</b>)' : ''; })(info.nombres.filter(function (n) { return n.tipo === 'especial'; }).map(function (n) { return n.n; })) + '.';
      return x;
    }
    if (info.ionico) {
      if (info.catQ === -info.anQ) x.clave = 'Las cargas se anulan una a una: <b>' + info.catU + ' ' + ionCat(info) + '</b> por cada <b>' + info.anU + ' ' + ionAn(info) + '</b>. Es una proporción, no una molécula.';
      else {
        var L = mcm(info.catQ, -info.anQ);
        x.clave = info.catQ + ' y ' + (-info.anQ) + ' se encuentran en <b>' + L + '</b>: <b>' + info.catU + ' ' + ionCat(info) + '</b> (+' + L + ') por cada <b>' + info.anU + ' ' + ionAn(info) + '</b> (−' + L + '). Es una proporción, no una molécula.';
      }
      if (info.per) x.clave += ' El peróxido O<sub>2</sub><sup>2−</sup> no se simplifica.';
      if (info.hg2) x.clave += ' El mercurio(I) va siempre en pareja.';
    } else if (E[info.cat].metal) {
      var t2 = info.catU * info.catQ;
      x.clave = 'Las cargas suman cero: ' + menos(t2) + ' − ' + t2 + ' = 0. Ojo: en este compuesto los enlaces no son entre iones; las piezas solo sirven para contar las cargas.';
      if (info.hg2) x.clave += ' El mercurio(I) va siempre en pareja.';
    } else {
      var tot = info.catU * info.catQ;
      x.clave = 'Los números de oxidación también suman cero: ' + menos(tot) + ' − ' + tot + ' = 0. Aquí sí hay moléculas: los prefijos cuentan sus átomos.';
    }
    return x;
  }

  G.MOTOR = {
    leerFormula: leerFormula, formulaHTML: formulaHTML, formulaTxt: formulaTxt, iguales: iguales,
    analizar: analizar, leerNombre: leerNombre, construir: construir,
    corregirFormula: corregirFormula, corregirNombre: corregirNombre,
    pista: pista, porQue: porQue, ionCat: ionCat, ionAn: ionAn, cargaTxt: cargaTxt, sinTildes: sinTildes, PREF: PREF, ROM: ROM
  };
})(typeof window !== 'undefined' ? window : globalThis);
