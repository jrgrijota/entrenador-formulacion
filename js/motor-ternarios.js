// Motor de la fase 2: lee fórmulas con paréntesis y nombres de compuestos ternarios
// (hidróxidos, oxoácidos, oxisales y sales ácidas), genera los nombres válidos (IUPAC 2005)
// y corrige con un diagnóstico solo cuando es seguro.
(function (G) {
  'use strict';
  var D = G.DATOS, E = D.ELEMENTOS, AN = D.ANIONES, M = G.MOTOR;
  var PREF = M.PREF, ROM = M.ROM, sinTildes = M.sinTildes, cargaTxt = M.cargaTxt;
  var MULT = ['', '', 'bis', 'tris', 'tetrakis'];
  var NUM = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
  var SUB = '₀₁₂₃₄₅₆₇₈₉';
  var SIMBOLOS = {};
  D.TABLA.forEach(function (t) { SIMBOLOS[t[0]] = 1; });
  var ACIDO_F = {};
  D.ACIDOS.forEach(function (a) { ACIDO_F[a.f] = a; });

  function mcd(a, b) { return b ? mcd(b, a % b) : a; }
  function mcm(a, b) { return a / mcd(a, b) * b; }
  function menos(n) { return n < 0 ? '−' + (-n) : '+' + n; }
  function num(n) { return NUM[n] || String(n); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function aporta(n) { return n === 1 ? 'aporta' : 'aportan'; }

  // ---------- Fórmulas con paréntesis ----------
  // Devuelve una lista de piezas: { s: 'Fe', n: 2 } o { g: [piezas], n: 3 }.
  function leer(txt) {
    var s = String(txt || '').replace(/[₀-₉]/g, function (d) { return String(d.charCodeAt(0) - 0x2080); }).replace(/\s+/g, '');
    if (!s) return { ok: false, vacio: true };
    var i = 0, unoEscrito = false;
    function numero() {
      var m = /^\d+/.exec(s.slice(i));
      if (!m) return null;
      i += m[0].length;
      if (m[0] === '1') unoEscrito = true;
      return parseInt(m[0], 10);
    }
    function serie(prof) {
      var items = [];
      while (i < s.length) {
        var c = s.charAt(i);
        if (c === ')') { if (!prof) throw { error: 'parentesis' }; return items; }
        if (c === '(') {
          i++;
          var dentro = serie(prof + 1);
          if (s.charAt(i) !== ')') throw { error: 'parentesis' };
          i++;
          if (!dentro.length) throw { error: 'formato' };
          var n = numero();
          if (n === 0) throw { error: 'cero' };
          items.push({ g: dentro, n: n || 1 });
          continue;
        }
        var m = /^[A-Z][a-z]?/.exec(s.slice(i));
        if (!m) throw { error: 'formato', resto: s.slice(i) };
        var sim = m[0];
        if (!SIMBOLOS[sim] && sim.length === 2 && SIMBOLOS[sim.charAt(0)]) throw { error: 'simbolo', sim: sim };
        if (!SIMBOLOS[sim]) throw { error: 'simbolo', sim: sim };
        i += sim.length;
        var k = numero();
        if (k === 0) throw { error: 'cero' };
        items.push({ s: sim, n: k || 1 });
      }
      if (prof) throw { error: 'parentesis' };
      return items;
    }
    try {
      return { ok: true, items: serie(0), unoEscrito: unoEscrito };
    } catch (e) {
      if (!e || !e.error) throw e;
      e.ok = false;
      return e;
    }
  }
  function canon(items) {
    return items.map(function (x) {
      return x.g ? '(' + canon(x.g) + ')' + (x.n > 1 ? x.n : '') : x.s + (x.n > 1 ? x.n : '');
    }).join('');
  }
  function totales(items, k, acc) {
    acc = acc || {}; k = k || 1;
    items.forEach(function (x) {
      if (x.g) totales(x.g, k * x.n, acc);
      else acc[x.s] = (acc[x.s] || 0) + k * x.n;
    });
    return acc;
  }
  function mismosTotales(a, b) {
    var ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(function (s) { return a[s] === b[s]; });
  }
  function fHTML(f) { return String(f).replace(/(\d+)/g, '<sub>$1</sub>'); }
  function fTxt(f) { return String(f).replace(/\d/g, function (d) { return SUB[d]; }); }
  function elementosDe(f) { var o = []; (String(f).match(/[A-Z][a-z]?/g) || []).forEach(function (s) { if (o.indexOf(s) < 0) o.push(s); }); return o; }
  // 'H2PO4' → [['H','2'], ['PO','4']]: trozos de texto con su subíndice, para dibujar las piezas.
  function partes(f) {
    var out = [], acc = '';
    (String(f).match(/[A-Z][a-z]?\d*/g) || []).forEach(function (t) {
      var m = /^([A-Z][a-z]?)(\d*)$/.exec(t);
      acc += m[1];
      if (m[2]) { out.push([acc, m[2]]); acc = ''; }
    });
    if (acc) out.push([acc, '']);
    return out;
  }
  function ionAn(key) { return fHTML(key) + '<sup>' + cargaTxt(AN[key].q) + '</sup>'; }
  function ionCat(info) { return info.tipo === 'acido' ? 'H<sup>+</sup>' : info.cat + '<sup>' + cargaTxt(info.q) + '</sup>'; }
  function nombreCat(info) { return E[info.cat].n + (info.variasOx ? '(' + ROM[info.q] + ')' : ''); }
  function formulaSal(cat, a, key, b) {
    return cat + (a > 1 ? a : '') + (b > 1 ? '(' + key + ')' + b : key);
  }
  // Fórmula «repartida», sin paréntesis: Ca(HCO3)2 → CaH2C2O6
  function repartida(info) {
    var t = totales(leer(info.an).items, info.b);
    return info.cat + (info.a > 1 ? info.a : '') + elementosDe(info.an).map(function (s) { return s + (t[s] > 1 ? t[s] : ''); }).join('');
  }
  function acidoDe(key) {
    var base = AN[key].base || key, nH = -AN[base].q;
    return { f: 'H' + (nH > 1 ? nH : '') + base, base: base, nH: nH };
  }

  // ---------- Análisis de un compuesto del banco ----------
  var cache = {};
  function nombreHidrogeno(h, key) { return (h > 1 ? PREF[h] : '') + 'hidrogeno(' + AN[key].sis + ')'; }
  function multAn(b, key) {
    if (b === 1) return AN[key].n;
    return key === 'OH' ? PREF[b] + 'hidróxido' : MULT[b] + '(' + AN[key].n + ')';
  }
  function analizar(comp) {
    if (cache[comp.f]) return cache[comp.f];
    var it = leer(comp.f).items, info;
    if (comp.fam === 'oxoacidos') {
      var h = it[0].n, X = it[1].s, m = it[2].n, an = X + 'O' + (m > 1 ? m : '');
      info = {
        ter: true, tipo: 'acido', f: comp.f, fam: comp.fam, c: comp.c, X: X, h: h, m: m, ox: 2 * m - h,
        an: an, anQ: -h, cat: 'H', a: h, b: 1, q: 1, els: ['H', X, 'O'], cargas: true, ionico: false, variasOx: false
      };
      info.nombres = [
        { t: 'Tradicional (admitida)', n: ACIDO_F[comp.f].n, tipo: 'trad' },
        { t: 'De hidrógeno', n: nombreHidrogeno(h, an), tipo: 'hidrogeno' }
      ];
    } else {
      var cat = it[0].s, a = it[0].n, resto = it.slice(1), key, b;
      if (resto.length === 1 && resto[0].g) { key = canon(resto[0].g); b = resto[0].n; } else { key = canon(resto); b = 1; }
      var q = b * -AN[key].q / a;
      info = {
        ter: true, tipo: comp.fam === 'hidroxidos' ? 'hidroxido' : 'sal', f: comp.f, fam: comp.fam, c: comp.c,
        cat: cat, a: a, an: key, b: b, q: q, anQ: AN[key].q, els: [cat].concat(elementosDe(key)),
        cargas: true, ionico: true, variasOx: E[cat].ox.length > 1
      };
      var st = AN[key].n + ' de ' + E[cat].n + (info.variasOx ? '(' + ROM[q] + ')' : '');
      var pr = multAn(b, key) + ' de ' + (a > 1 ? PREF[a] : '') + E[cat].n;
      info.nombres = st === pr || (a === 1 && b === 1) ? [{ t: 'Nombre', n: st, tipo: 'stock' }] :
        [{ t: info.variasOx ? 'Con número de oxidación (Stock)' : 'Sin prefijos', n: st, tipo: 'stock' }, { t: 'Con prefijos', n: pr, tipo: 'prefijos' }];
    }
    info.fHTML = fHTML(comp.f); info.fTxt = fTxt(comp.f);
    cache[comp.f] = info;
    return info;
  }

  // ---------- Nombres ----------
  var ELEM_NOM = {}, ACENTO = {};
  Object.keys(E).forEach(function (s) {
    [E[s].n].concat(E[s].alt || []).forEach(function (n) { ELEM_NOM[sinTildes(n)] = s; ACENTO[sinTildes(n)] = n; });
  });
  var ANION_NOM = {};
  Object.keys(AN).forEach(function (k) {
    var a = AN[k];
    [a.n].concat(a.alt || []).forEach(function (n) { ANION_NOM[sinTildes(n)] = { key: k, e: 'ok', bien: n }; });
    if (a.sis) ANION_NOM[sinTildes(a.sis)] = { key: k, e: 'ok', bien: a.sis };
    (a.amb || []).forEach(function (n) { ANION_NOM[sinTildes(n)] = { key: k, e: 'amb', bien: n, msg: 'Es el nombre antiguo. Ahora se dice <b>' + a.n + '</b>.' }; });
  });
  var ACIDO_NOM = {};
  D.ACIDOS.forEach(function (a) {
    [a.n].concat(a.alt || []).forEach(function (n) { ACIDO_NOM[sinTildes(n)] = { f: a.f, e: 'ok', bien: n }; });
    (a.amb || []).forEach(function (x) { ACIDO_NOM[sinTildes(x.n)] = { f: a.f, e: 'amb', bien: x.n, msg: x.msg }; });
  });
  var CENTRAL = { carbonato: 'C', nitrato: 'N', sulfato: 'S', fosfato: 'P', clorato: 'Cl', bromato: 'Br', yodato: 'I', iodato: 'I' };
  var ROM_LEE = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8 };

  function conPrefijo(w, mapa) {
    if (mapa[w]) return { n: null, clave: w, pref: '' };
    for (var k = PREF.length - 1; k >= 1; k--) {
      var p = PREF[k];
      if (w.indexOf(p) === 0 && mapa[w.slice(p.length)]) return { n: k, clave: w.slice(p.length), pref: p };
    }
    return null;
  }
  function dicc(x, notas) {
    if (ANION_NOM[x]) return ANION_NOM[x];
    var y = x.replace(/^(di)?hidrogeno /, '$1hidrogeno');
    if (y !== x && ANION_NOM[y]) { notas.push('junto:' + ANION_NOM[y].bien); return ANION_NOM[y]; }
    return null;
  }
  // Lee la parte del anión: «sulfato», «tris(sulfato)», «dihidróxido», «tetraoxosulfato(vi)»…
  function leerAnion(pa, notas) {
    var d = dicc(pa, notas), m;
    if (d) return { key: d.key, n: null, e: d.e, msg: d.msg, bien: d.bien };
    m = pa.match(/^(bis|tris|tetrakis)\((.+)\)$/);
    if (m && (d = dicc(m[2], notas))) return { key: d.key, n: MULT.indexOf(m[1]), e: d.e, msg: d.msg, bien: m[1] + '(' + d.bien + ')' };
    m = pa.match(/^(bis|tris|tetrakis) ?(.+)$/);
    if (m && (d = dicc(m[2], notas))) { notas.push('parMult'); return { key: d.key, n: MULT.indexOf(m[1]), e: d.e, msg: d.msg }; }
    m = pa.match(/^(di|tri|tetra)(.+)$/);
    if (m && (d = dicc(m[2], notas))) {
      var n = PREF.indexOf(m[1]);
      if (d.key === 'OH') return { key: 'OH', n: n, e: 'ok', bien: m[1] + d.bien };
      return { key: d.key, n: n, e: 'amb', tit: 'Mejor con bis-, tris-', msg: 'Con grupos de varios átomos se cuentan con <b>bis-, tris-, tetrakis-</b> y paréntesis: <b>' + MULT[n] + '(' + AN[d.key].n + ')</b>. «' + m[1] + AN[d.key].n + '» podría ser otro ion.' };
    }
    // Sistemática antigua (anterior a 2005): «tetraoxosulfato(VI)»
    m = pa.match(/^(mono|di|tri|tetra)?oxo([a-z]+ato)(?:\(([ivx]+)\))?$/);
    if (m && CENTRAL[m[2]]) {
      var o = m[1] ? PREF.indexOf(m[1]) : 1, key = CENTRAL[m[2]] + 'O' + (o > 1 ? o : '');
      if (AN[key]) return { key: key, n: null, e: 'amb', antigua: true, msg: 'Es la nomenclatura sistemática antigua, anterior a 2005.' };
    }
    return null;
  }

  function leerNombre(txt) {
    var bruto = String(txt || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!bruto) return { ok: false, vacio: true };
    var notas = [];
    if (/\s\((i|ii|iii|iv|v|vi|vii|viii)\)/.test(bruto)) notas.push('espacio');
    else if (/hidr[oó]geno\s+\(/.test(bruto)) notas.push('pegado');
    var limpio = bruto.replace(/\s*\(\s*/g, '(').replace(/\s*\)/g, ')').replace(/\)(?=[a-záéíóú])/g, ') ').replace(/\) de\b/g, ') de');
    limpio = limpio.replace(/(bis|tris|tetrakis)\(/g, '$1(').replace(/\) +/g, ') ');
    var s = sinTildes(limpio);
    if (/\(\s*[+\-]?\d/.test(s)) return { ok: false, error: 'arabigo' };
    // Ácidos con nombre tradicional
    if (/^acido /.test(s)) {
      var a = ACIDO_NOM[s];
      if (a) {
        if (a.bien !== limpio && sinTildes(a.bien) === s) notas.push('tilde:' + a.bien);
        return { ok: true, f: a.f, e: a.e, msg: a.msg, notas: notas };
      }
      var b = M.leerNombre(txt);
      if (b.ok && b.especial) return { ok: true, bin: b };
      return { ok: false, error: 'acido' };
    }
    // Ácidos con la nomenclatura de hidrógeno: «dihidrogeno(tetraoxidosulfato)»
    var mh = s.match(/^(di|tri)?hidrogeno\((.+)\)$/);
    if (mh) {
      var h = mh[1] ? PREF.indexOf(mh[1]) : 1, an = leerAnion(mh[2], notas);
      if (!an || /H/.test(an.key) || an.key === 'OH') return { ok: false, error: 'palabra', palabra: limpio.replace(/^.*?\(|\)$/g, '') };
      if (/hidrógeno/.test(limpio)) notas.push('hidrogenoTilde');
      return { ok: true, f: 'H' + (h > 1 ? h : '') + an.key, e: an.e, msg: an.msg, notas: notas, hidrogeno: true };
    }
    // «anión de catión»
    var k = s.lastIndexOf(' de ');
    if (k < 0) {
      if (leerAnion(s, [])) return { ok: false, error: 'falta' };
      if (/ \S+(oso|ico)$/.test(s) && leerAnion(s.replace(/ \S+$/, ''), [])) return { ok: false, error: 'tradicional' };
      return { ok: false, error: 'estructura' };
    }
    var pa = s.slice(0, k), pc = s.slice(k + 4);
    var mc = pc.match(/^(\S+?)(?:\(([ivx]+)\))?$/);
    if (!mc) return { ok: false, error: 'estructura' };
    var p2 = conPrefijo(mc[1], ELEM_NOM);
    if (!p2) {
      if (/(oso|ico)$/.test(mc[1])) return { ok: false, error: 'tradicional' };
      return { ok: false, error: 'elemento', palabra: mc[1] };
    }
    var cat = ELEM_NOM[p2.clave], rom = null;
    if (mc[2]) { rom = ROM_LEE[mc[2]]; if (!rom) return { ok: false, error: 'romano' }; }
    var A = leerAnion(pa, notas);
    if (!A) {
      var bin = M.leerNombre(txt);
      if (bin.ok) return { ok: true, bin: bin };
      if (pa.split(' ').some(function (w) { return /(oso|ico)$/.test(w); })) return { ok: false, error: 'tradicional' };
      return { ok: false, error: 'palabra', palabra: limpio.slice(0, k) };
    }
    var r = { ok: true, e: A.e, msg: A.msg, tit: A.tit, notas: notas, key: A.key, cat: cat, nA: A.n, nC: p2.n, rom: rom };
    // «… de hidrógeno»: forma antigua de nombrar los ácidos («tetraoxosulfato(VI) de hidrógeno»)
    if (cat === 'H') {
      if (/H/.test(A.key) || A.key === 'OH') return { ok: false, error: 'estructura' };
      var hh = p2.n || -AN[A.key].q;
      r.f = 'H' + (hh > 1 ? hh : '') + A.key; r.e = 'amb'; r.acidoAntiguo = true;
      return r;
    }
    if (A.antigua) r.ahora = true;
    var hayPref = A.n != null || p2.n != null;
    if (hayPref && rom) return { ok: false, error: 'mixto' };
    var nA, nC;
    if (hayPref) { nA = A.n || 1; nC = p2.n || 1; }
    else {
      var est = E[cat].ox, ox = rom || (est.length === 1 ? est[0] : null);
      if (!ox) return { ok: false, error: est.length ? 'ambiguo' : 'sinEstados', cat: cat };
      var qa = -AN[A.key].q, L = mcm(ox, qa);
      nC = L / ox; nA = L / qa;
      if (rom && est.indexOf(rom) < 0) r.romRaro = true;
    }
    r.f = formulaSal(cat, nC, A.key, nA); r.a = nC; r.b = nA;
    if (p2.n === 1) notas.push('monoCat');
    if (A.bien && !A.antigua) {
      var bien = A.bien + ' de ' + p2.pref + ACENTO[p2.clave] + (mc[2] ? '(' + mc[2].toUpperCase() + ')' : '');
      if (sinTildes(bien) === s && bien.toLowerCase() !== limpio) notas.push('tilde:' + bien);
    }
    return r;
  }

  // ---------- Corrección de nombres ----------
  function notasNombre(r) {
    var out = [];
    (r.notas || []).forEach(function (n) {
      if (n.indexOf('tilde:') === 0) out.push('Ojo con las tildes: se escribe «' + n.slice(6) + '».');
      else if (n.indexOf('junto:') === 0) out.push('Se escribe en una sola palabra: «' + n.slice(6) + '».');
      else if (n === 'espacio') out.push('El número de oxidación va pegado al nombre, sin espacio: ' + E[r.cat].n + '(' + ROM[r.rom] + ').');
      else if (n === 'pegado') out.push('El paréntesis va pegado: «hidrogeno(…)».');
      else if (n === 'hidrogenoTilde') out.push('En estos nombres se escribe «hidrogeno», sin tilde y pegado a lo que sigue.');
      else if (n === 'parMult') out.push('Con bis-, tris- el grupo va entre paréntesis: «bis(…)».');
      else if (n === 'monoCat') out.push('«mono» delante del segundo elemento sobra.');
    });
    if (r.rom && E[r.cat] && E[r.cat].ox.length === 1) out.push('No hace falta el número de oxidación: el ' + E[r.cat].n + ' solo actúa con +' + E[r.cat].ox[0] + '.');
    return out;
  }
  var ERRORES = {
    arabigo: ['Número de oxidación en romanos', 'Se escribe en números romanos y pegado al nombre: hierro(III).'],
    tradicional: ['Esa nomenclatura ya no se usa', 'Para el metal ya no se usan -oso ni -ico: se escribe su número de oxidación en romanos, por ejemplo <b>hierro(II)</b> en lugar de «ferroso».'],
    estructura: ['No reconozco el nombre', 'Las sales se nombran «anión de metal»: «nitrato de plata», «sulfato de hierro(III)». Los ácidos, «ácido…» o con la nomenclatura de hidrógeno.'],
    falta: ['Falta el metal', 'Después del anión va «de» y el nombre del metal: «nitrato <b>de plata</b>».'],
    romano: ['Revisa el número romano', 'Los números de oxidación se escriben I, II, III, IV, V, VI, VII.'],
    mixto: ['Prefijos o número de oxidación, no los dos', 'Elige una forma: «tris(sulfato) de dihierro» o «sulfato de hierro(III)».'],
    acido: ['No reconozco ese ácido', 'Los oxoácidos de esta lista son el carbónico, nitroso, nítrico, sulfuroso, sulfúrico y fosfórico, y los del cloro, bromo y yodo (hipo…oso, …oso, …ico, per…ico).'],
    sinEstados: ['Este no forma esa sal', 'Revisa el elemento: debería ser un metal.']
  };
  function corregirNombre(info, txt, op) {
    op = op || {};
    var r = leerNombre(txt);
    if (r.vacio) return null;
    if (!r.ok && ERRORES[r.error]) return { estado: 'bad', tit: ERRORES[r.error][0], linea: ERRORES[r.error][1] };
    if (!r.ok && r.error === 'palabra') return { estado: 'bad', tit: 'No reconozco «' + r.palabra + '»', linea: 'La primera parte nombra el anión: hidróxido, nitrato, sulfato, hidrogenocarbonato…' };
    if (!r.ok && r.error === 'elemento') return { estado: 'bad', tit: 'No reconozco «' + r.palabra + '»', linea: 'Después de «de» va el nombre del metal.' };
    if (!r.ok && r.error === 'ambiguo') {
      var ox = E[r.cat].ox.map(menos).join(', ').replace(/, ([^,]*)$/, ' o $1');
      return { estado: 'bad', tit: 'Falta decir cuál', linea: 'El ' + E[r.cat].n + ' puede actuar con ' + ox + ': indícalo con el número de oxidación entre paréntesis o usa prefijos.' };
    }
    if (!r.ok) return { estado: 'bad', tit: 'No reconozco el nombre', linea: '' };
    if (r.bin) {
      var at = r.bin.atomos;
      return { estado: 'bad', tit: 'Ese nombre es de otro compuesto', linea: 'Tu nombre corresponde a <b>' + M.formulaHTML(at) + '</b>, un compuesto binario, y aquí tienes <b>' + fHTML(info.f) + '</b>.' };
    }
    var notas = notasNombre(r);
    if (r.f === info.f) {
      if (r.e === 'amb') {
        var msg = r.msg || '';
        if (r.acidoAntiguo) msg = 'Es la forma antigua de nombrar los ácidos. Con la IUPAC 2005: <b>' + info.nombres[0].n + '</b> o <b>' + info.nombres[1].n + '</b>.';
        else if (r.ahora) msg += ' Ahora: <b>' + info.nombres[0].n + '</b>.';
        if (op.antiguaVerde && !r.tit) return { estado: 'ok', notas: [msg].concat(notas) };
        return { estado: 'amb', tit: r.tit || 'Vale con la norma antigua', linea: msg };
      }
      return { estado: 'ok', notas: notas };
    }
    return otro(info, r);
  }
  function otro(info, r) {
    var linea = 'Tu nombre corresponde a <b>' + fHTML(r.f) + '</b>, y aquí tienes <b>' + fHTML(info.f) + '</b>.', usuario = null;
    if (r.key && r.key === info.an && r.cat === info.cat) {
      usuario = { cat: r.cat, a: r.a, an: r.key, b: r.b };
      if (r.rom && info.variasOx) linea += ' Cuenta las cargas: ¿cuánto aporta cada ' + info.cat + '?';
    } else if (r.key && r.key !== info.an && AN[r.key] && AN[info.an] && centralDe(r.key) && centralDe(r.key) === centralDe(info.an)) {
      linea += ' Fíjate en el anión: aquí es el <b>' + AN[info.an].n + '</b>, no el ' + AN[r.key].n + '.';
    }
    if (r.romRaro) linea += ' Además, el ' + E[r.cat].n + ' no actúa con ' + menos(r.rom) + ' en estos compuestos.';
    return { estado: 'bad', tit: 'Ese nombre es de otro compuesto', linea: linea, usuario: usuario, montaje: !!usuario };
  }
  function centralDe(key) { var e = elementosDe(key).filter(function (s) { return s !== 'H' && s !== 'O'; }); return e[0] || null; }

  // ---------- Corrección de fórmulas ----------
  function corregirFormula(info, txt, tipo, op) {
    var p = leer(txt);
    if (p.vacio) return null;
    if (!p.ok) {
      var plano = String(txt).replace(/\s+/g, '');
      if (plano.toLowerCase() === info.f.toLowerCase() || (p.error === 'simbolo' && /^[a-z]/.test(plano)))
        return { estado: 'bad', tit: 'Cuidado con las mayúsculas', linea: 'Cada símbolo empieza por mayúscula y, si tiene segunda letra, va en minúscula: <b>Co</b> es cobalto y <b>CO</b>, carbono y oxígeno.' };
      if (p.error === 'simbolo') return { estado: 'bad', tit: 'No conozco ese símbolo', linea: '«<b>' + p.sim + '</b>» no es el símbolo de ningún elemento.' };
      if (p.error === 'parentesis') return { estado: 'bad', tit: 'Revisa los paréntesis', linea: 'Cada paréntesis que se abre se cierra, y el número va fuera: <b>Ca(OH)<sub>2</sub></b>.' };
      return { estado: 'bad', tit: 'No entiendo la fórmula', linea: 'Escribe los símbolos seguidos de sus subíndices; los grupos que se repiten, entre paréntesis.' };
    }
    var notas = p.unoEscrito ? ['El subíndice 1 no se escribe.'] : [];
    var c = canon(p.items);
    if (c === info.f) return { estado: 'ok', notas: notas };
    if (c.replace(/\(([A-Za-z0-9]+)\)(?!\d)/g, '$1') === info.f)
      return { estado: 'amb', tit: 'Sobran los paréntesis', linea: 'Con un solo grupo no hacen falta: se escribe <b>' + fHTML(info.f) + '</b>.' };
    return info.tipo === 'acido' ? formulaAcido(info, p, c, tipo, notas) : formulaSalUsuario(info, p, c, tipo);
  }

  function formulaSalUsuario(info, p, c, tipo) {
    var it = p.items, primero = it[0], ultimo = it[it.length - 1];
    var ac = acidoDe(info.an);
    if (c === ac.f) return { estado: 'bad', tit: 'Esa es la fórmula del ácido', linea: 'En la sal, los H del ácido se cambian por el metal: el <b>' + E[info.cat].n + '</b> ocupa su lugar.' };
    if (primero.g || primero.s !== info.cat) {
      if (!ultimo.g && ultimo.s === info.cat) return { estado: 'bad', tit: 'El orden no es ese', linea: 'Se escribe primero el catión, el <b>' + E[info.cat].n + '</b>, y después el anión.' };
      return { estado: 'bad', tit: 'Revisa el metal', linea: 'El nombre habla del <b>' + E[info.cat].n + '</b> (' + info.cat + '), y se escribe al principio.' };
    }
    var x = primero.n, resto = it.slice(1), key, y;
    if (!resto.length) return { estado: 'bad', tit: 'Falta el anión', linea: 'Después del ' + E[info.cat].n + ' va el grupo ' + ionAn(info.an) + '.' };
    if (resto.length === 1 && resto[0].g) { key = canon(resto[0].g); y = resto[0].n; }
    else if (resto.some(function (r) { return r.g; })) {
      return { estado: 'bad', tit: 'Revisa los paréntesis', linea: 'Entre paréntesis va el anión entero, ' + ionAn(info.an) + ', y su número fuera.' };
    } else {
      key = canon(resto); y = 1;
      if (!AN[key] || (info.b > 1 && key === info.an + info.b)) {
        // ¿Un grupo seguido de su número sin paréntesis? «CaOH2», «Fe2SO43»
        for (var j = key.length - 1; j > 0 && /\d/.test(key.charAt(j)); j--) {
          var pre = key.slice(0, j), n2 = +key.slice(j);
          if (AN[pre] && n2 > 1 && (pre === info.an || !AN[key]))
            return { estado: 'bad', tit: 'Faltan los paréntesis', linea: 'Para repetir un grupo entero se pone entre paréntesis con el número fuera: <b>(' + fHTML(pre) + ')<sub>' + n2 + '</sub></b>. Sin ellos, el ' + n2 + ' solo afecta al último átomo.' };
        }
      }
    }
    if (key === 'HO') return { estado: 'bad', tit: 'El grupo hidróxido se escribe OH', linea: 'Primero el O y después el H: <b>OH<sup>−</sup></b>.' };
    if (!AN[key]) {
      if (mismosTotales(totales(it), totales(leer(info.f).items)))
        return { estado: 'bad', tit: 'El grupo va junto', linea: 'Los átomos son esos, pero el anión ' + ionAn(info.an) + ' se escribe como un bloque: entre paréntesis si se repite, nunca repartido.' };
      return { estado: 'bad', tit: 'No reconozco el grupo', linea: '«<b>' + fHTML(key) + '</b>» no es un anión de esta lista. El nombre pide ' + ionAn(info.an) + ' (' + AN[info.an].n + ').' };
    }
    if (key !== info.an) {
      var l = 'Tu fórmula lleva ' + ionAn(key) + ' (' + AN[key].n + '), y el nombre pide ' + ionAn(info.an) + ' (' + AN[info.an].n + ').';
      if (centralDe(key) === centralDe(info.an) && /H/.test(key + info.an)) l += ' Cuenta los H que le quedan al grupo.';
      else if (centralDe(key) === centralDe(info.an)) l += ' Fíjate en la terminación: cambia el número de oxígenos.';
      return { estado: 'bad', tit: 'Ese anión es otro', linea: l };
    }
    var qAn = -AN[key].q, suma = x * info.q - y * qAn, usuario = { cat: info.cat, a: x, an: key, b: y };
    if (x === info.a && y === info.b) return { estado: 'bad', tit: 'Revisa los paréntesis', linea: 'Se escribe <b>' + fHTML(info.f) + '</b>.' };
    if (suma === 0) return { estado: 'bad', tit: 'Casi: falta simplificar', linea: 'Las cargas suman cero, pero se escribe con los números más pequeños posibles.', usuario: usuario, montaje: true };
    var q2 = y * qAn / x;
    if (tipo === 'stock' && info.variasOx && Number.isInteger(q2) && q2 !== info.q && E[info.cat].ox.indexOf(q2) >= 0 && mcd(x, y) === 1)
      return { estado: 'bad', tit: 'Esa es de otro número de oxidación', linea: 'En <b>' + fHTML(c) + '</b> cada ' + info.cat + ' aporta ' + menos(q2) + ': sería el ' + E[info.cat].n + '(' + ROM[q2] + '). El nombre pide <b>' + nombreCat(info) + '</b>.', usuario: usuario, montaje: true };
    var sobra = suma < 0 ? 'sobran ' + num(-suma) + ' cargas negativas' : 'sobran ' + num(suma) + ' cargas positivas';
    if (Math.abs(suma) === 1) sobra = suma < 0 ? 'sobra una carga negativa' : 'sobra una carga positiva';
    var linea = (x === 1 ? 'Un' : cap(num(x))) + ' ' + ionCat(info) + ' ' + aporta(x) + ' <b>' + menos(x * info.q) + '</b> y ' +
      (y === 1 ? 'un' : num(y)) + ' ' + ionAn(key) + ' ' + aporta(y) + ' <b>' + menos(-y * qAn) + '</b>: ' + sobra + '.';
    return { estado: 'bad', tit: 'Las cargas no suman cero', linea: linea, usuario: usuario, montaje: true };
  }

  function formulaAcido(info, p, c, tipo, notas) {
    var X = info.X, ejemplo = info.f === 'HNO3' ? 'H<sub>2</sub>SO<sub>4</sub>' : 'HNO<sub>3</sub>';
    if (p.items.some(function (x) { return x.g; }))
      return { estado: 'bad', tit: 'En los oxoácidos no hay paréntesis', linea: 'Se escribe el H, el no metal y el O, cada uno con su subíndice, como en <b>' + ejemplo + '</b>.' };
    var t = totales(p.items), sims = p.items.map(function (x) { return x.s; });
    var ajenos = Object.keys(t).filter(function (s) { return s !== 'H' && s !== 'O' && s !== X; });
    if (ajenos.length) return { estado: 'bad', tit: 'Revisa los elementos', linea: 'El nombre habla de hidrógeno, <b>' + E[X].n + '</b> y oxígeno. En tu fórmula, <b>' + ajenos[0] + '</b> es ' + (E[ajenos[0]] ? 'el ' + E[ajenos[0]].n : 'otro elemento') + '.' };
    if (!t.H) return { estado: 'bad', tit: 'Falta el hidrógeno', linea: 'Los oxoácidos empiezan por H: el ácido es la sal con H en lugar del metal.' };
    if (!t.O) return { estado: 'bad', tit: 'Falta el oxígeno', linea: 'Los oxoácidos llevan oxígeno detrás del ' + E[X].n + '.' };
    if (!t[X]) return { estado: 'bad', tit: 'Falta el ' + E[X].n, linea: 'El nombre del ácido viene del ' + E[X].n + ' (' + X + ').' };
    if (sims.length === 3 && sims[0] === 'H' && sims[1] === 'O' && sims[2] === X && 'H' + (t.H > 1 ? t.H : '') + X + 'O' + (t.O > 1 ? t.O : '') === info.f)
      return { estado: 'ok', notas: notas.concat(['Así se ve cómo está unido; en clase se suele escribir <b>' + fHTML(info.f) + '</b>.']) };
    if (sims.length !== 3 || sims[0] !== 'H' || sims[1] !== X || sims[2] !== 'O')
      return { estado: 'bad', tit: 'El orden no es ese', linea: 'En los oxoácidos se escribe primero el H, después el ' + E[X].n + ' y al final el O.' };
    if (t[X] !== 1) return { estado: 'bad', tit: 'Un solo ' + X, linea: 'Los oxoácidos de esta lista llevan un solo átomo de ' + E[X].n + '.' };
    var ox = 2 * t.O - t.H, otroA = ACIDO_F[c];
    if (tipo === 'hidrogeno' && (t.H !== info.h || t.O !== info.m))
      return { estado: 'bad', tit: 'Los prefijos dicen cuántos hay', linea: '«' + (info.h > 1 ? PREF[info.h] : '') + 'hidrogeno» son <b>' + info.h + ' H</b> y «' + (info.m > 1 ? PREF[info.m] : '') + 'oxido», <b>' + info.m + ' O</b>.' };
    if (otroA) return { estado: 'bad', tit: 'Ese es otro ácido', linea: 'Con esa fórmula el ' + X + ' actúa con ' + menos(ox) + ': es el <b>' + otroA.n + '</b>. El nombre pide el ' + X + ' con <b>' + menos(info.ox) + '</b>.' };
    return { estado: 'bad', tit: 'Ese ácido no existe', linea: 'Con H +1 y O −2, el ' + E[X].n + ' tendría que actuar con ' + menos(ox) + '. En el ' + ACIDO_F[info.f].n + ' actúa con <b>' + menos(info.ox) + '</b>.' };
  }

  // ---------- Pistas ----------
  function sufijo(info) { var n = ACIDO_F[info.f].n.split(' ')[1]; return /oso$/.test(n) ? (/^hipo/.test(n) ? 'hipo…oso' : '…oso') : (/^per/.test(n) ? 'per…ico' : '…ico'); }
  function pista(info, ej) {
    var an = AN[info.an], vez = ej.nPistas || 1;
    if (ej.sentido === 'formular') {
      if (info.tipo === 'acido') {
        if (ej.tipo === 'hidrogeno') return 'Los prefijos cuentan: «' + (info.h > 1 ? PREF[info.h] : '') + 'hidrogeno» = <b>' + info.h + ' H</b>, «' + (info.m > 1 ? PREF[info.m] : '') + 'oxido» = <b>' + info.m + ' O</b>, y el «-ato» es el ' + E[info.X].n + '. Se escribe H, después ' + info.X + ' y al final O.';
        if (info.X === 'P') return 'Con el fósforo, el ácido fosfórico lleva <b>3 H</b> y el P actúa con +5. Añade los O que hacen falta para que todo sume cero.';
        return '«' + sufijo(info) + '» dice que el ' + E[info.X].n + ' actúa con <b>' + menos(info.ox) + '</b>. Pon un ' + info.X + ' y añade O (−2 cada uno) y H (+1 cada uno) hasta que todo sume cero, con los menos H posibles.';
      }
      if (info.tipo === 'hidroxido') return 'El hidróxido es <b>OH<sup>−</sup></b>: un O y un H que van siempre juntos, con carga −1. ' +
        (info.variasOx ? 'El ' + nombreCat(info) + ' es <b>' + ionCat(info) + '</b>.' : 'El ' + E[info.cat].n + ' solo actúa con <b>' + menos(info.q) + '</b>.') + ' Pon tantos OH como cargas tiene el metal; si hay más de uno, entre paréntesis.';
      if (info.fam === 'salesAcidas' && vez === 1) return '¿De qué ácido sale el ' + an.n + ' y cuántos H le quedan? Cada H que sale del ácido deja una carga negativa en el grupo.';
      if (ej.tipo === 'prefijos') return '«bis», «tris» cuentan grupos (' + ionAn(info.an) + ') y «di», «tri», átomos del metal. Cuando hay más de un grupo, va entre paréntesis.';
      var ac = acidoDe(info.an), acN = ACIDO_F[ac.f] ? ' (sale del ' + ACIDO_F[ac.f].n + ', ' + fHTML(ac.f) + ')' : '';
      return 'El ' + an.n + ' es <b>' + ionAn(info.an) + '</b>' + acN + '. ' +
        (info.variasOx ? 'El ' + nombreCat(info) + ' es <b>' + ionCat(info) + '</b>.' : 'El ' + E[info.cat].n + ' solo actúa con <b>' + menos(info.q) + '</b>.') + ' Busca cuántos de cada uno hacen falta para que las cargas sumen cero.';
    }
    if (info.tipo === 'acido') return 'Calcula el número de oxidación del ' + E[info.X].n + ': cada H aporta +1, cada O −2 y todo suma cero. Con él elige la terminación (' + terminaciones(info.X) + ') o usa la nomenclatura de hidrógeno.';
    if (info.tipo === 'hidroxido') return 'El grupo OH es el <b>hidróxido</b> (carga −1). ' + (info.variasOx ? 'Cuenta los OH: te dicen la carga del ' + E[info.cat].n + '. Escríbela en romanos, o usa prefijos.' : 'El ' + E[info.cat].n + ' solo actúa con ' + menos(info.q) + ': no hace falta indicarlo.');
    if (info.fam === 'salesAcidas' && vez === 1) return '¿Cuántos H le quedan al grupo ' + fHTML(info.an) + '? Se nombran delante: «hidrogeno…», «dihidrogeno…», todo junto.';
    return 'El grupo ' + fHTML(info.an) + ' es el <b>' + an.n + '</b> (carga ' + menos(an.q) + '). ' +
      (info.variasOx ? 'Con su carga, calcula la del ' + E[info.cat].n + ' y escríbela en romanos.' : 'El ' + E[info.cat].n + ' solo actúa con ' + menos(info.q) + ': no hace falta indicarlo.');
  }
  function terminaciones(X) {
    var l = D.ACIDOS.filter(function (a) { return !a.diag && leer(a.f).items[1].s === X; }).length;
    return l >= 3 ? 'hipo…oso, …oso, …ico, per…ico' : l === 2 ? '…oso o …ico' : '…ico';
  }

  // ---------- Ver por qué ----------
  function porQue(info) {
    var x = { tipo: info.tipo, escalera: [], regla: '', clave: '', lee: [], nota: '' };
    if (info.tipo === 'acido') {
      var X = info.X;
      x.titulo = '1 · EL NÚMERO DE OXIDACIÓN';
      x.escalera = D.ACIDOS.filter(function (a) { return !a.diag && leer(a.f).items[1].s === X; }).map(function (a) {
        var it = leer(a.f).items, ox = 2 * it[2].n - it[0].n;
        return { f: a.f, n: a.n, ox: ox, oxTxt: X + ' ' + menos(ox), on: a.f === info.f };
      }).sort(function (a, b) { return a.ox - b.ox; });
      x.regla = 'Cada H aporta <b>+1</b> y cada O <b>−2</b>: el ' + X + ' pone lo que falta para sumar 0.<br>' + terminaciones(X).replace(/, /g, ' · ');
      x.clave = 'En <b>' + fHTML(info.f) + '</b>: ' + info.h + '·(+1) + ' + X + ' + ' + info.m + '·(−2) = 0, así que el ' + X + ' actúa con <b>' + menos(info.ox) + '</b>. Es una molécula: las piezas solo sirven para contar cargas.';
      x.lee = [
        { txt: (info.h > 1 ? PREF[info.h] : '') + 'hidrogeno', sig: info.h + ' H' },
        { txt: (info.m > 1 ? PREF[info.m] : '') + 'oxido', sig: info.m + ' O' },
        { txt: AN[info.an].sis.replace(/^.*oxido/, ''), sig: '1 ' + X }
      ];
      return x;
    }
    if (info.tipo === 'hidroxido') {
      x.titulo = '1 · EL GRUPO HIDRÓXIDO';
      x.grupo = true;
      x.regla = 'Un O y un H unidos: el grupo <b>OH<sup>−</sup></b> tiene <b>una carga −</b> y viaja siempre junto.';
    } else {
      var ac = acidoDe(info.an), nombreAc = ACIDO_F[ac.f] ? ACIDO_F[ac.f].n : 'sulfuro de hidrógeno';
      x.titulo = '1 · DEL ÁCIDO AL ANIÓN';
      for (var k = ac.nH; k >= 0; k--) {
        var key = k === ac.nH ? ac.f : (k ? 'H' + (k > 1 ? k : '') : '') + ac.base;
        var q = k === ac.nH ? 0 : -(ac.nH - k);
        x.escalera.push({ f: key, q: q, h: k, n: k === ac.nH ? nombreAc : AN[key].n, on: key === info.an, queda: k && k < ac.nH ? (k === 1 ? 'le queda un H' : 'le quedan ' + num(k) + ' H') : '' });
      }
      x.regla = 'Cada H⁺ que sale deja <b>una carga −</b>' + (ac.base === 'S' ? '' : '<br><b>-ico → -ato</b> · <b>-oso → -ito</b>');
    }
    if (info.b > 1) x.nota = 'El grupo viaja junto: ' + num(info.b) + ' ' + fHTML(info.an) + ' van entre <b>paréntesis</b> con un <b>' + info.b + '</b> fuera, nunca ' + fHTML(repartida(info)) + '.';
    var L = info.a * info.q;
    x.clave = 'Las cargas se anulan: <b>' + info.a + ' ' + ionCat(info) + '</b> (+' + L + ') por cada <b>' + info.b + ' ' + ionAn(info.an) + '</b> (−' + L + '). Es una proporción, no una molécula.';
    return x;
  }

  // Configuración de las piezas de carga para un montaje con x cationes e y aniones.
  function piezas(info, x, y) {
    var acido = info.tipo === 'acido';
    return {
      cat: { ion: { partes: [[info.cat, '']], q: cargaTxt(acido ? 1 : info.q) }, n: acido ? 1 : info.q, k: x },
      an: { ion: { partes: partes(info.an), q: cargaTxt(info.anQ), poli: true }, n: -info.anQ, k: y },
      par: !acido && y > 1
    };
  }

  G.MOTOR_T = {
    leer: leer, canon: canon, totales: totales, fHTML: fHTML, fTxt: fTxt, partes: partes, analizar: analizar,
    leerNombre: leerNombre, corregirNombre: corregirNombre, corregirFormula: corregirFormula,
    pista: pista, porQue: porQue, piezas: piezas, ionAn: ionAn, ionCat: ionCat, acidoDe: acidoDe, elementosDe: elementosDe
  };
})(typeof window !== 'undefined' ? window : globalThis);
