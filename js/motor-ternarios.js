// Motor de la fase 2: lee fórmulas con paréntesis y nombres de compuestos ternarios
// (hidróxidos, oxoácidos, oxisales y sales ácidas), genera los nombres válidos (IUPAC 2005)
// y corrige con un diagnóstico solo cuando es seguro.
(function (G) {
  'use strict';
  var D = G.DATOS, E = D.ELEMENTOS, AN = D.ANIONES, M = G.MOTOR, LG = G.LG, t = LG.t, V = LG.v, unir = LG.unir;
  var PREF = M.PREF, ROM = M.ROM, sinTildes = M.sinTildes, cargaTxt = M.cargaTxt;
  var MULT = ['', '', 'bis', 'tris', 'tetrakis'];
  var SUB = '₀₁₂₃₄₅₆₇₈₉';
  var SIMBOLOS = {};
  D.TABLA.forEach(function (t) { SIMBOLOS[t[0]] = 1; });
  var ACIDO_F = {};
  D.ACIDOS.forEach(function (a) { ACIDO_F[a.f] = a; });

  function mcd(a, b) { return b ? mcd(b, a % b) : a; }
  function mcm(a, b) { return a / mcd(a, b) * b; }
  function menos(n) { return n < 0 ? '−' + (-n) : '+' + n; }
  var num = M.num;
  var HID = LG.hid, HIDOXIDO = AN.OH.n;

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

  // ---------- Nomenclatura de adición ----------
  // Ligandos en orden alfabético: hidroxido antes que oxido. «dihidroxido» + «dioxido» + «azufre».
  var HX = LG.hidroxido, OXL = LG.oxido, CENTRALES = { C: 1, N: 1, S: 1, P: 1, Cl: 1, Br: 1, I: 1 };
  function ligandos(h, o) { return (h ? unir(h > 1 ? PREF[h] : '', HX) : '') + (o ? (o > 1 ? PREF[o] : '') + OXL : ''); }
  function cuentaHO(key) {
    var h = /^H(\d?)/.exec(key), o = /O(\d?)$/.exec(key);
    return { h: h ? +(h[1] || 1) : 0, o: o ? +(o[1] || 1) : 0 };
  }
  // Nombre de adición de cada anión: el de los aniones sin H ya es su nombre sistemático;
  // los que conservan H llevan «hidroxido»: HCO₃⁻ → hidroxidodioxidocarbonato.
  Object.keys(AN).forEach(function (k) {
    var a = AN[k];
    if (!/^H/.test(k)) { if (a.sis) a.adi = a.sis; return; }
    var base = AN[a.base];
    if (!base || !base.sis) return;
    var c = cuentaHO(k);
    a.adi = ligandos(c.h, c.o - c.h) + base.sis.replace(/^.*oxido/, '');
  });
  function nombreAdicionAcido(h, X, m) { return ligandos(h, m - h) + E[X].n + LG.articulo; }
  // Piezas del nombre de adición, para pintarlas en colores con el dibujo: «hidroxido|dioxido|nitrógeno»
  function adicion(info) {
    var acido = info.tipo === 'acido', key = info.an, c = cuentaHO(key);
    var h = acido ? info.h : c.h, o = (acido ? info.m : c.o) - h, X = acido ? info.X : centralDe(key);
    if (!X || (!acido && !AN[key].adi)) return null;
    var fin = acido ? E[X].n + LG.articulo : AN[key].adi.slice(ligandos(h, o).length);
    return {
      h: h, o: o, X: X, q: acido ? 0 : AN[key].q, acido: acido,
      trozos: [h ? ligandos(h, 0) : '', o ? ligandos(0, o) : '', fin],
      nombre: acido ? nombreAdicionAcido(h, X, h + o) : AN[key].adi
    };
  }

  // ---------- Análisis de un compuesto del banco ----------
  var cache = {};
  function nombreHidrogeno(h, key) { return unir(h > 1 ? PREF[h] : '', HID) + '(' + AN[key].sis + ')'; }
  // Nombre de una sal con el anión que se pida, con prefijos («tris(tetraoxidosulfato) de dihierro»);
  // si no hay prefijos que lo distingan, con el número de carga («tetraoxidosulfato de hierro(2+)»).
  function salCon(an, info, corchete) {
    var cat = E[info.cat].n;
    if (info.variasOx && info.a === 1 && info.b === 1) return LG.sal(an, cat + '(' + info.q + '+)');
    var anP = info.b === 1 ? an : MULT[info.b] + (corchete ? '[' + an + ']' : '(' + an + ')');
    return LG.sal(anP, unir(info.a > 1 ? PREF[info.a] : '', cat));
  }
  function multAn(b, key) {
    if (b === 1) return AN[key].n;
    return key === 'OH' ? unir(PREF[b], HIDOXIDO) : MULT[b] + '(' + AN[key].n + ')';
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
        { t: 'Tradicional (admitida)', n: ACIDO_F[comp.f].n, tipo: 'trad', nom: ['trad'] },
        { t: 'De hidrógeno', n: nombreHidrogeno(h, an), tipo: 'hidrogeno', nom: ['hid'] },
        { t: 'De adición', n: nombreAdicionAcido(h, X, m), tipo: 'adicion', nom: ['adic'] }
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
      var st = LG.sal(AN[key].n, E[cat].n + (info.variasOx ? '(' + ROM[q] + ')' : ''));
      var pr = LG.sal(multAn(b, key), unir(a > 1 ? PREF[a] : '', E[cat].n));
      // nom: nomenclaturas a las que pertenece cada nombre (las que se eligen en la barra lateral)
      var sinNum = info.variasOx ? ['ox'] : ['ox', 'carga'];
      if (key === 'HS') sinNum = sinNum.concat(['hid']); // «hidrogenosulfuro» ya es el nombre de hidrógeno
      info.nombres = st === pr || (a === 1 && b === 1) ? [{ t: 'Nombre', n: st, tipo: 'stock', nom: info.variasOx ? sinNum : sinNum.concat(['pref']) }] :
        [{ t: info.variasOx ? 'Con número de oxidación (Stock)' : 'Sin prefijos', n: st, tipo: 'stock', nom: sinNum }, { t: 'Con prefijos', n: pr, tipo: 'prefijos', nom: ['pref'] }];
      if (info.variasOx) info.nombres.push({ t: 'Con número de carga', n: LG.sal(AN[key].n, E[cat].n + '(' + q + '+)'), tipo: 'carga', nom: ['carga'] });
      if (AN[key].base && AN[key].sis) info.nombres.push({ t: 'De hidrógeno', n: salCon(AN[key].sis, info, true), tipo: 'hidrogeno', nom: ['hid'] });
      if (AN[key].adi) info.nombres.push({ t: 'De adición', n: salCon(AN[key].adi, info), tipo: 'adicion', nom: ['adic'] });
    }
    info.fHTML = fHTML(comp.f); info.fTxt = fTxt(comp.f);
    cache[comp.f] = info;
    return info;
  }

  // ---------- Nombres ----------
  var ELEM_NOM = {}, ACENTO = {}, GRAFIAS = {};
  Object.keys(E).forEach(function (s) {
    [E[s].n].concat(E[s].alt || []).forEach(function (n) { var k = sinTildes(n); ELEM_NOM[k] = s; if (!ACENTO[k]) ACENTO[k] = n; (GRAFIAS[k] = GRAFIAS[k] || []).push(n); });
  });
  var ANION_NOM = {};
  Object.keys(AN).forEach(function (k) {
    var a = AN[k];
    [a.n].concat(a.alt || []).forEach(function (n) { ANION_NOM[sinTildes(n)] = { key: k, e: 'ok', bien: n, kind: 'n' }; });
    if (a.sis) [a.sis].concat(a.sisAlt || []).forEach(function (n) { ANION_NOM[sinTildes(n)] = { key: k, e: 'ok', bien: n, kind: /^H/.test(k) ? 'hid' : 'adic' }; });
    if (a.adi && /^H/.test(k)) ANION_NOM[sinTildes(a.adi)] = { key: k, e: 'ok', bien: a.adi, kind: 'adic' };
    (a.amb || []).forEach(function (n) { ANION_NOM[sinTildes(n)] = { key: k, e: 'amb', bien: n, msg: t('Es el nombre antiguo. Ahora se dice <b>{n}</b>.', { n: a.n }) }; });
  });
  var ACIDO_NOM = {};
  D.ACIDOS.forEach(function (a) {
    [a.n].concat(a.alt || []).forEach(function (n) {
      var k = sinTildes(n);
      if (ACIDO_NOM[k]) ACIDO_NOM[k].otras.push(n); else ACIDO_NOM[k] = { f: a.f, e: 'ok', bien: n, otras: [n] };
    });
    (a.amb || []).forEach(function (x) { ACIDO_NOM[sinTildes(x.n)] = { f: a.f, e: 'amb', bien: x.n, msg: LG.msg(x) }; });
  });
  // Sistemática antigua: «tetraoxosulfato(VI)»: el nombre del anión -ato de cada elemento central
  var CENTRAL = {};
  ['CO3', 'NO3', 'SO4', 'PO4', 'ClO3', 'BrO3', 'IO3'].forEach(function (k) {
    var X = k.replace(/O\d$/, '');
    [AN[k].n].concat(AN[k].alt || []).forEach(function (n) { CENTRAL[sinTildes(n)] = X; });
  });
  var ROM_LEE = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8 };

  function conPrefijo(w, mapa) {
    if (mapa[w]) return { n: null, clave: w, pref: '' };
    for (var k = PREF.length - 1; k >= 1; k--) {
      var p = PREF[k];
      if (w.indexOf(p) === 0 && mapa[w.slice(p.length)]) return { n: k, clave: w.slice(p.length), pref: p };
      if (w.indexOf(p + '-') === 0 && mapa[w.slice(p.length + 1)]) return { n: k, clave: w.slice(p.length + 1), pref: p + '-' };
    }
    return null;
  }
  var RE_JUNTO = new RegExp('^((?:di-?)?' + sinTildes(HID) + ') '), RE_HID = new RegExp('^(?:(di|tri)-?)?' + sinTildes(HID) + '\\((.+)\\)$');
  function dicc(x, notas) {
    if (ANION_NOM[x]) return ANION_NOM[x];
    var y = x.replace(RE_JUNTO, '$1');
    if (y !== x && ANION_NOM[y]) { notas.push('junto:' + ANION_NOM[y].bien); return ANION_NOM[y]; }
    return null;
  }
  // Lee la parte del anión: «sulfato», «tris(sulfato)», «dihidróxido», «tetraoxosulfato(vi)»…
  function leerAnion(pa, notas) {
    var d = dicc(pa, notas), m;
    if (d) return { key: d.key, n: null, e: d.e, msg: d.msg, bien: d.bien, kind: d.kind };
    m = pa.match(/^(bis|tris|tetrakis)\((.+)\)$/);
    if (m && (d = dicc(m[2], notas))) return { key: d.key, n: MULT.indexOf(m[1]), e: d.e, msg: d.msg, bien: m[1] + (/\(/.test(d.bien) ? '[' + d.bien + ']' : '(' + d.bien + ')'), kind: d.kind };
    m = pa.match(/^(bis|tris|tetrakis) ?(.+)$/);
    if (m && (d = dicc(m[2], notas))) { notas.push('parMult'); return { key: d.key, n: MULT.indexOf(m[1]), e: d.e, msg: d.msg, kind: d.kind }; }
    m = pa.match(/^(di|tri|tetra)-?(.+)$/);
    if (m && (d = dicc(m[2], notas))) {
      var n = PREF.indexOf(m[1]);
      if (d.key === 'OH') return { key: 'OH', n: n, e: 'ok', bien: unir(m[1], d.bien), kind: 'n' };
      return { key: d.key, n: n, e: 'amb', tit: t('Mejor con bis-, tris-'), msg: t('Con grupos de varios átomos se cuentan con <b>bis-, tris-, tetrakis-</b> y paréntesis: <b>{a}</b>. «{b}» podría ser otro ion.', { a: MULT[n] + '(' + AN[d.key].n + ')', b: m[1] + AN[d.key].n }) };
    }
    // Sistemática antigua (anterior a 2005): «tetraoxosulfato(VI)»
    m = pa.match(/^(mono|di|tri|tetra)?oxo([a-z]+)(?:\(([ivx]+)\))?$/);
    if (m && CENTRAL[m[2]]) {
      var o = m[1] ? PREF.indexOf(m[1]) : 1, key = CENTRAL[m[2]] + 'O' + (o > 1 ? o : '');
      if (AN[key]) return { key: key, n: null, e: 'amb', antigua: true, msg: t('Es la nomenclatura sistemática antigua, anterior a 2005.') };
    }
    return null;
  }

  // «dihidroxidodioxidoazufre» → H₂SO₄. Devuelve null si no tiene esa forma.
  var SHX = sinTildes(HX), PRE_N = '(di|tri|tetra)?';
  var RE_ADI = new RegExp('^(?:(di|tri)-?)?' + SHX + '(?:' + PRE_N + OXL + ')?(\\S+)$');
  var RE_ADI_INV = new RegExp('^' + PRE_N + OXL + '(?:(di|tri)-?)?' + SHX + '(\\S+)$');
  function centralAdicion(w) {
    var X = ELEM_NOM[w] || (LG.articulo && ELEM_NOM[w.replace(/a$/, '')]);
    return X && CENTRALES[X] ? X : null;
  }
  function leerAdicion(s, limpio, notas) {
    var inv = RE_ADI_INV.exec(s), m = RE_ADI.exec(s);
    if (inv && centralAdicion(inv[3])) {
      var Xi = centralAdicion(inv[3]), hi = inv[2] ? PREF.indexOf(inv[2]) : 1, oi = inv[1] ? PREF.indexOf(inv[1]) : 1;
      return { ok: false, error: 'ordenLigandos', vars: { x: nombreAdicionAcido(hi, Xi, hi + oi) } };
    }
    if (!m) return null;
    var X = centralAdicion(m[3]);
    if (!X) return null;
    var h = m[1] ? PREF.indexOf(m[1]) : 1, o = m[2] ? PREF.indexOf(m[2]) : (new RegExp(SHX + '\\S*' + OXL).test(s) && s.indexOf(OXL, s.indexOf(SHX) + SHX.length) >= 0 ? 1 : 0);
    var bien = (GRAFIAS[sinTildes(E[X].n)] || [E[X].n]).map(function (g) { return ligandos(h, o) + g + LG.articulo; });
    if (sinTildes(bien[0]) === s && bien.indexOf(limpio) < 0) notas.push('tilde:' + bien[0]);
    if (LG.articulo && !/a$/.test(s)) notas.push('articulo');
    return { ok: true, f: 'H' + (h > 1 ? h : '') + X + 'O' + (h + o > 1 ? h + o : ''), e: 'ok', notas: notas, adicion: true };
  }

  function leerNombre(txt) {
    var bruto = String(txt || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[’`´]/g, "'");
    if (!bruto) return { ok: false, vacio: true };
    var notas = [];
    bruto = M.normalizarCarga(bruto);
    if (/\s\((i|ii|iii|iv|v|vi|vii|viii|\d\+)\)/.test(bruto)) notas.push('espacio');
    else if (new RegExp(sinTildes(HID) + '\\s+\\(').test(sinTildes(bruto))) notas.push('pegado');
    bruto = bruto.replace(/\[/g, '(').replace(/\]/g, ')'); // «bis[hidrogeno(trioxidocarbonato)]»
    var limpio = bruto.replace(/\s*\(\s*/g, '(').replace(/\s*\)/g, ')').replace(/\)(?=[a-záéíóú])/g, ') ').replace(/\) de\b/g, ') de');
    limpio = limpio.replace(/(bis|tris|tetrakis)\(/g, '$1(').replace(/\) +/g, ') ');
    // Carga del anión: «tetraoxidosulfato(2−) de hierro(3+)». Se quita y se comprueba al final.
    var cargaAn = null;
    limpio = limpio.replace(/(^|\s)([^\s(]+)\((\d)-\)( ?a)?(?=\s|$)/, function (m0, sp, w, n, art) {
      var w0 = sinTildes(w + (art ? 'a' : ''));
      if (!leerAnion(w0, []) && !leerAnion(w0.replace(/oa$/, 'o'), [])) return m0;
      cargaAn = +n;
      return sp + w + (art ? 'a' : '');
    });
    var s = sinTildes(limpio);
    var ea = M.errorArabigo(s, limpio);
    if (ea) return ea;
    // Ácidos con la nomenclatura de adición: «dihidroxidodioxidoazufre»
    var ad = leerAdicion(s, limpio, notas);
    if (ad) return ad;
    // Ácidos con nombre tradicional
    if (LG.esAcido.test(s)) {
      var a = ACIDO_NOM[s];
      if (a) {
        if ((a.otras || [a.bien]).indexOf(limpio) < 0 && sinTildes(a.bien) === s) notas.push('tilde:' + a.bien);
        return { ok: true, f: a.f, e: a.e, msg: a.msg, notas: notas, trad: true };
      }
      var b = M.leerNombre(txt);
      if (b.ok && b.especial) return { ok: true, bin: b };
      return { ok: false, error: 'acido' };
    }
    // Ácidos con la nomenclatura de hidrógeno: «dihidrogeno(tetraoxidosulfato)»
    var mh = s.replace(/\)a$/, ')').match(RE_HID);
    if (mh) {
      var h = mh[1] ? PREF.indexOf(mh[1]) : 1, an = leerAnion(mh[2], notas);
      if (!an || /H/.test(an.key) || an.key === 'OH') return { ok: false, error: 'palabra', palabra: limpio.replace(/^.*?\(|\)$/g, '') };
      if (limpio.indexOf(HID) < 0 && s.indexOf(sinTildes(HID)) >= 0) notas.push('hidrogenoTilde');
      return { ok: true, f: 'H' + (h > 1 ? h : '') + an.key, e: an.e, msg: an.msg, notas: notas, hidrogeno: true };
    }
    // «anión de catión» (o «catión anión» en inglés y euskera)
    var pt = LG.partir(s);
    if (pt && !/^\S+$/.test(pt.pc)) pt = null;
    if (!pt) {
      if (leerAnion(s.replace(/oa$/, 'o'), [])) return { ok: false, error: 'falta' };
      var w2 = s.split(' ');
      if (w2.length === 2 && w2.some(function (w) { return LG.trad.test(w); }) && w2.some(function (w) { return leerAnion(w.replace(/oa$/, 'o'), []); })) return { ok: false, error: 'tradicional' };
      return { ok: false, error: 'estructura' };
    }
    if (pt.sinArticulo) notas.push('articulo');
    var pa = pt.pa, pc = pt.pc;
    var mc = pc.match(/^(\S+?)(?:\(([ivx]+|\d\+)\))?$/);
    if (!mc) return { ok: false, error: 'estructura' };
    var p2 = conPrefijo(mc[1], ELEM_NOM);
    if (!p2) {
      if (LG.trad.test(mc[1])) return { ok: false, error: 'tradicional' };
      return { ok: false, error: 'elemento', palabra: mc[1] };
    }
    var cat = ELEM_NOM[p2.clave], rom = null, carga = false;
    if (mc[2] && /\+$/.test(mc[2])) {
      // Número de carga (IUPAC 2005): «sulfato de hierro(3+)»
      carga = true; rom = parseInt(mc[2], 10);
      if (cat === 'Hg' && rom === 1) return { ok: false, error: 'hgCarga' };
      if (!rom || cat === 'H') return { ok: false, error: 'arabigo' };
    } else if (mc[2]) { rom = ROM_LEE[mc[2]]; if (!rom) return { ok: false, error: 'romano' }; }
    var A = leerAnion(pa, notas);
    if (!A) {
      var bin = M.leerNombre(txt);
      if (bin.ok) return { ok: true, bin: bin };
      if (pa.split(' ').some(function (w) { return LG.trad.test(w); })) return { ok: false, error: 'tradicional' };
      var ptL = LG.partir(limpio);
      return { ok: false, error: 'palabra', palabra: ptL ? ptL.pa : pa };
    }
    if (cargaAn != null && cargaAn !== -AN[A.key].q) return { ok: false, error: 'cargaAnion', vars: { an: AN[A.key].n, c: cargaTxt(AN[A.key].q), g: fHTML(A.key) } };
    var r = { ok: true, e: A.e, msg: A.msg, tit: A.tit, notas: notas, key: A.key, cat: cat, nA: A.n, nC: p2.n, rom: rom, carga: carga, anKind: A.kind };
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
      var biens = (GRAFIAS[p2.clave] || [ACENTO[p2.clave]]).map(function (g) {
        var b = LG.sal(A.bien, p2.pref + g + (mc[2] ? '(' + mc[2].toUpperCase() + ')' : ''));
        return pt.sinArticulo ? b.replace(/a(\)?)$/, '$1') : b;
      });
      var bien = biens[0];
      if (sinTildes(bien) === s && biens.every(function (b) { return b.toLowerCase() !== limpio; })) notas.push('tilde:' + bien);
    }
    return r;
  }

  // ---------- Corrección de nombres ----------
  function notasNombre(r) {
    var out = [];
    (r.notas || []).forEach(function (n) {
      if (n.indexOf('tilde:') === 0) out.push(t('Ojo con las tildes: se escribe «{x}».', { x: n.slice(6) }));
      else if (n.indexOf('junto:') === 0) out.push(t('Se escribe en una sola palabra: «{x}».', { x: n.slice(6) }));
      else if (n === 'espacio') out.push(r.carga ? t('La carga va pegada al nombre, sin espacio: {x}.', { x: E[r.cat].n + '(' + r.rom + '+)' }) : t('El número de oxidación va pegado al nombre, sin espacio: {x}.', { x: E[r.cat].n + '(' + ROM[r.rom] + ')' }));
      else if (n === 'pegado') out.push(t('El paréntesis va pegado: «hidrogeno(…)».', { h: HID }));
      else if (n === 'hidrogenoTilde') out.push(t('En estos nombres se escribe «hidrogeno», sin tilde y pegado a lo que sigue.', { h: HID }));
      else if (n === 'parMult') out.push(t('Con bis-, tris- el grupo va entre paréntesis: «bis(…)».'));
      else if (n === 'monoCat') out.push(t('«mono» delante del segundo elemento sobra.'));
      else if (n === 'articulo') out.push(t('Falta el artículo -a al final del nombre.'));
    });
    if (r.rom && E[r.cat] && E[r.cat].ox.length === 1) out.push(r.carga ? t('No hace falta la carga: el {el} solo forma el ion {ion}.', V(r.cat, { ion: r.cat + '<sup>' + M.cargaTxt(E[r.cat].ox[0]) + '</sup>' })) : t('No hace falta el número de oxidación: el {el} solo actúa con +{n}.', V(r.cat, { n: E[r.cat].ox[0] })));
    else if (r.carga) out.push(M.cargaComoRomano({ catEl: r.cat, rom: r.rom }));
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
    sinEstados: ['Este no forma esa sal', 'Revisa el elemento: debería ser un metal.'],
    ordenLigandos: ['Primero el hidroxido', 'En la nomenclatura de adición los ligandos van por orden alfabético: primero «hidroxido» y después «oxido». Se escribe <b>{x}</b>.'],
    cargaAnion: ['Revisa la carga del anión', 'El {an}, {g}, tiene carga <b>{c}</b>.']
  };
  Object.keys(M.ERR_CARGA).forEach(function (k) { ERRORES[k] = M.ERR_CARGA[k]; });
  function corregirNombre(info, txt, op) {
    op = op || {};
    var r = leerNombre(txt);
    if (r.vacio) return null;
    if (!r.ok && ERRORES[r.error]) return { estado: 'bad', tit: t(ERRORES[r.error][0]), linea: t(ERRORES[r.error][1], r.vars) };
    if (!r.ok && r.error === 'palabra') return { estado: 'bad', tit: t('No reconozco «{x}»', { x: r.palabra }), linea: t('La primera parte nombra el anión: hidróxido, nitrato, sulfato, hidrogenocarbonato…') };
    if (!r.ok && r.error === 'elemento') return { estado: 'bad', tit: t('No reconozco «{x}»', { x: r.palabra }), linea: t('Después de «de» va el nombre del metal.') };
    if (!r.ok && r.error === 'ambiguo') {
      var ox = E[r.cat].ox.map(menos), oxs = ox.length > 1 ? t('{a} o {b}', { a: ox.slice(0, -1).join(', '), b: ox[ox.length - 1] }) : ox[0];
      return { estado: 'bad', tit: t('Falta decir cuál'), linea: t('El {el} puede actuar con {ox}: indícalo con el número de oxidación entre paréntesis o usa prefijos.', V(r.cat, { ox: oxs })) };
    }
    if (!r.ok) return { estado: 'bad', tit: t('No reconozco el nombre'), linea: '' };
    if (r.bin) {
      var at = r.bin.atomos;
      return { estado: 'bad', tit: t('Ese nombre es de otro compuesto'), linea: t('Tu nombre corresponde a <b>{a}</b>, un compuesto binario, y aquí tienes <b>{b}</b>.', { a: M.formulaHTML(at), b: fHTML(info.f) }) };
    }
    var notas = notasNombre(r);
    if (r.f === info.f) {
      if (r.e === 'amb') {
        var msg = r.msg || '';
        if (r.acidoAntiguo) msg = t('Es la forma antigua de nombrar los ácidos. Con la IUPAC 2005: <b>{a}</b> o <b>{b}</b>.', { a: info.nombres[0].n, b: info.nombres[1].n });
        else if (r.ahora) msg += ' ' + t('Ahora: <b>{n}</b>.', { n: info.nombres[0].n });
        if (op.antiguaVerde && !r.tit) return { estado: 'ok', notas: [msg].concat(notas) };
        return { estado: 'amb', tit: r.tit || t('Vale con la norma antigua'), linea: msg };
      }
      return { estado: 'ok', notas: notas, noms: nomsDe(r, info) };
    }
    return otro(info, r);
  }
  // Nomenclatura que ha usado el alumno, para «Pedir una concreta»
  function nomsDe(r, info) {
    if (r.adicion || r.anKind === 'adic') return ['adic'];
    if (r.hidrogeno || r.anKind === 'hid') return ['hid'];
    if (r.trad) return ['trad'];
    var l;
    if (r.carga) l = ['carga'];
    else if (r.nA != null || r.nC != null) l = ['pref'];
    else if (r.rom) l = ['ox'];
    else { l = info.variasOx ? ['ox'] : ['ox', 'carga']; if (info.a === 1 && info.b === 1 && !info.variasOx) l.push('pref'); }
    if (r.key === 'HS') l.push('hid');
    return l;
  }
  function otro(info, r) {
    var linea = t('Tu nombre corresponde a <b>{a}</b>, y aquí tienes <b>{b}</b>.', { a: fHTML(r.f), b: fHTML(info.f) }), usuario = null;
    if (r.key && r.key === info.an && r.cat === info.cat) {
      usuario = { cat: r.cat, a: r.a, an: r.key, b: r.b };
      if (r.rom && info.variasOx) linea += ' ' + t('Cuenta las cargas: ¿cuánto aporta cada {s}?', { s: info.cat });
    } else if (r.key && r.key !== info.an && AN[r.key] && AN[info.an] && centralDe(r.key) && centralDe(r.key) === centralDe(info.an)) {
      linea += ' ' + t('Fíjate en el anión: aquí es el <b>{a}</b>, no el {b}.', { a: AN[info.an].n, b: AN[r.key].n });
    }
    if (r.romRaro) linea += ' ' + t('Además, el {el} no actúa con {q} en estos compuestos.', V(r.cat, { q: menos(r.rom) }));
    return { estado: 'bad', tit: t('Ese nombre es de otro compuesto'), linea: linea, usuario: usuario, montaje: !!usuario };
  }
  function centralDe(key) { var e = elementosDe(key).filter(function (s) { return s !== 'H' && s !== 'O'; }); return e[0] || null; }

  // ---------- Corrección de fórmulas ----------
  function corregirFormula(info, txt, tipo, op) {
    var p = leer(txt);
    if (p.vacio) return null;
    if (!p.ok) {
      var plano = String(txt).replace(/\s+/g, '');
      if (plano.toLowerCase() === info.f.toLowerCase() || (p.error === 'simbolo' && /^[a-z]/.test(plano)))
        return { estado: 'bad', tit: t('Cuidado con las mayúsculas'), linea: t('Cada símbolo empieza por mayúscula y, si tiene segunda letra, va en minúscula: <b>Co</b> es cobalto y <b>CO</b>, carbono y oxígeno.') };
      if (p.error === 'simbolo') return { estado: 'bad', tit: t('No conozco ese símbolo'), linea: t('«<b>{s}</b>» no es el símbolo de ningún elemento.', { s: p.sim }) };
      if (p.error === 'parentesis') return { estado: 'bad', tit: t('Revisa los paréntesis'), linea: t('Cada paréntesis que se abre se cierra, y el número va fuera: <b>Ca(OH)<sub>2</sub></b>.') };
      return { estado: 'bad', tit: t('No entiendo la fórmula'), linea: t('Escribe los símbolos seguidos de sus subíndices; los grupos que se repiten, entre paréntesis.') };
    }
    var notas = p.unoEscrito ? [t('El subíndice 1 no se escribe.')] : [];
    var c = canon(p.items);
    if (c === info.f) return { estado: 'ok', notas: notas };
    if (c.replace(/\(([A-Za-z0-9]+)\)(?!\d)/g, '$1') === info.f)
      return { estado: 'amb', tit: t('Sobran los paréntesis'), linea: t('Con un solo grupo no hacen falta: se escribe <b>{f}</b>.', { f: fHTML(info.f) }) };
    return info.tipo === 'acido' ? formulaAcido(info, p, c, tipo, notas) : formulaSalUsuario(info, p, c, tipo);
  }

  function formulaSalUsuario(info, p, c, tipo) {
    var it = p.items, primero = it[0], ultimo = it[it.length - 1];
    var ac = acidoDe(info.an), vc = V(info.cat);
    if (c === ac.f) return { estado: 'bad', tit: t('Esa es la fórmula del ácido'), linea: t('En la sal, los H del ácido se cambian por el metal: el <b>{el}</b> ocupa su lugar.', vc) };
    if (primero.g || primero.s !== info.cat) {
      if (!ultimo.g && ultimo.s === info.cat) return { estado: 'bad', tit: t('El orden no es ese'), linea: t('Se escribe primero el catión, el <b>{el}</b>, y después el anión.', vc) };
      return { estado: 'bad', tit: t('Revisa el metal'), linea: t('El nombre habla del <b>{el}</b> ({s}), y se escribe al principio.', vc) };
    }
    var x = primero.n, resto = it.slice(1), key, y;
    if (!resto.length) return { estado: 'bad', tit: t('Falta el anión'), linea: t('Después del {el} va el grupo {ion}.', V(info.cat, { ion: ionAn(info.an) })) };
    if (resto.length === 1 && resto[0].g) { key = canon(resto[0].g); y = resto[0].n; }
    else if (resto.some(function (r) { return r.g; })) {
      return { estado: 'bad', tit: t('Revisa los paréntesis'), linea: t('Entre paréntesis va el anión entero, {ion}, y su número fuera.', { ion: ionAn(info.an) }) };
    } else {
      key = canon(resto); y = 1;
      if (!AN[key] || (info.b > 1 && key === info.an + info.b)) {
        // ¿Un grupo seguido de su número sin paréntesis? «CaOH2», «Fe2SO43»
        for (var j = key.length - 1; j > 0 && /\d/.test(key.charAt(j)); j--) {
          var pre = key.slice(0, j), n2 = +key.slice(j);
          if (AN[pre] && n2 > 1 && (pre === info.an || !AN[key]))
            return { estado: 'bad', tit: t('Faltan los paréntesis'), linea: t('Para repetir un grupo entero se pone entre paréntesis con el número fuera: <b>({g})<sub>{n}</sub></b>. Sin ellos, el {n} solo afecta al último átomo.', { g: fHTML(pre), n: n2 }) };
        }
      }
    }
    if (key === 'HO') return { estado: 'bad', tit: t('El grupo hidróxido se escribe OH'), linea: t('Primero el O y después el H: <b>OH<sup>−</sup></b>.') };
    if (!AN[key]) {
      if (mismosTotales(totales(it), totales(leer(info.f).items)))
        return { estado: 'bad', tit: t('El grupo va junto'), linea: t('Los átomos son esos, pero el anión {ion} se escribe como un bloque: entre paréntesis si se repite, nunca repartido.', { ion: ionAn(info.an) }) };
      return { estado: 'bad', tit: t('No reconozco el grupo'), linea: t('«<b>{g}</b>» no es un anión de esta lista. El nombre pide {ion} ({n}).', { g: fHTML(key), ion: ionAn(info.an), n: AN[info.an].n }) };
    }
    if (key !== info.an) {
      var l = t('Tu fórmula lleva {a} ({an}), y el nombre pide {b} ({bn}).', { a: ionAn(key), an: AN[key].n, b: ionAn(info.an), bn: AN[info.an].n });
      if (centralDe(key) === centralDe(info.an) && /H/.test(key + info.an)) l += ' ' + t('Cuenta los H que le quedan al grupo.');
      else if (centralDe(key) === centralDe(info.an)) l += ' ' + t('Fíjate en la terminación: cambia el número de oxígenos.');
      return { estado: 'bad', tit: t('Ese anión es otro'), linea: l };
    }
    var qAn = -AN[key].q, suma = x * info.q - y * qAn, usuario = { cat: info.cat, a: x, an: key, b: y };
    if (x === info.a && y === info.b) return { estado: 'bad', tit: t('Revisa los paréntesis'), linea: t('Se escribe <b>{f}</b>.', { f: fHTML(info.f) }) };
    if (suma === 0) return { estado: 'bad', tit: t('Casi: falta simplificar'), linea: t('Las cargas suman cero, pero se escribe con los números más pequeños posibles.'), usuario: usuario, montaje: true };
    var q2 = y * qAn / x;
    if ((tipo === 'stock' || tipo === 'carga') && info.variasOx && Number.isInteger(q2) && q2 !== info.q && E[info.cat].ox.indexOf(q2) >= 0 && mcd(x, y) === 1)
      return { estado: 'bad', tit: t('Esa es de otro número de oxidación'), linea: t('En <b>{f}</b> cada {s} aporta {q}: sería el {el}({r}). El nombre pide <b>{pide}</b>.', V(info.cat, { f: fHTML(c), q: menos(q2), r: ROM[q2], pide: nombreCat(info) })), usuario: usuario, montaje: true };
    return { estado: 'bad', tit: t('Las cargas no suman cero'), linea: M.noSuman(x, ionCat(info), menos(x * info.q), y, ionAn(key), menos(-y * qAn), suma), usuario: usuario, montaje: true };
  }

  function formulaAcido(info, p, c, tipo, notas) {
    var X = info.X, ejemplo = info.f === 'HNO3' ? 'H<sub>2</sub>SO<sub>4</sub>' : 'HNO<sub>3</sub>', vx = V(X);
    if (p.items.some(function (x) { return x.g; }))
      return { estado: 'bad', tit: t('En los oxoácidos no hay paréntesis'), linea: t('Se escribe el H, el no metal y el O, cada uno con su subíndice, como en <b>{f}</b>.', { f: ejemplo }) };
    var tt = totales(p.items), sims = p.items.map(function (x) { return x.s; });
    var ajenos = Object.keys(tt).filter(function (s) { return s !== 'H' && s !== 'O' && s !== X; });
    if (ajenos.length) return { estado: 'bad', tit: t('Revisa los elementos'), linea: t('El nombre habla de hidrógeno, <b>{x}</b> y oxígeno.', { x: E[X].n, h: E.H.n, o: E.O.n }) + ' ' + (E[ajenos[0]] ? t('En tu fórmula, <b>{s}</b> es el {el}.', V(ajenos[0])) : t('En tu fórmula, <b>{s}</b> es otro elemento.', { s: ajenos[0] })) };
    if (!tt.H) return { estado: 'bad', tit: t('Falta el hidrógeno'), linea: t('Los oxoácidos empiezan por H: el ácido es la sal con H en lugar del metal.') };
    if (!tt.O) return { estado: 'bad', tit: t('Falta el oxígeno'), linea: t('Los oxoácidos llevan oxígeno detrás del {el}.', vx) };
    if (!tt[X]) return { estado: 'bad', tit: t('Falta el {el}', vx), linea: t('El nombre del ácido viene del {el} ({s}).', vx) };
    if (sims.length === 3 && sims[0] === 'H' && sims[1] === 'O' && sims[2] === X && 'H' + (tt.H > 1 ? tt.H : '') + X + 'O' + (tt.O > 1 ? tt.O : '') === info.f)
      return { estado: 'ok', notas: notas.concat([t('Así se ve cómo está unido; en clase se suele escribir <b>{f}</b>.', { f: fHTML(info.f) })]) };
    if (sims.length !== 3 || sims[0] !== 'H' || sims[1] !== X || sims[2] !== 'O')
      return { estado: 'bad', tit: t('El orden no es ese'), linea: t('En los oxoácidos se escribe primero el H, después el {el} y al final el O.', vx) };
    if (tt[X] !== 1) return { estado: 'bad', tit: t('Un solo {s}', vx), linea: t('Los oxoácidos de esta lista llevan un solo átomo de {el}.', vx) };
    var ox = 2 * tt.O - tt.H, otroA = ACIDO_F[c];
    if (tipo === 'hidrogeno' && (tt.H !== info.h || tt.O !== info.m))
      return { estado: 'bad', tit: t('Los prefijos dicen cuántos hay'), linea: t('«{a}» son <b>{h} H</b> y «{b}», <b>{m} O</b>.', { a: unir(info.h > 1 ? PREF[info.h] : '', HID), h: info.h, b: (info.m > 1 ? PREF[info.m] : '') + 'oxido', m: info.m }) };
    if (tipo === 'adicion' && (tt.H !== info.h || tt.O !== info.m)) {
      var oa = info.m - info.h, la = { a: ligandos(info.h, 0), h: info.h, b: ligandos(0, oa), o: oa, m: info.m, s: X };
      return { estado: 'bad', tit: t('Los prefijos dicen cuántos hay'), linea: oa ? t('«{a}» = <b>{h} OH</b> y «{b}» = <b>{o} O</b> más, todos unidos al {s}: en total, {h} H y {m} O.', la) : t('«{a}» = <b>1 OH</b> unido al {s}: un H y un O.', la) };
    }
    if (otroA) return { estado: 'bad', tit: t('Ese es otro ácido'), linea: t('Con esa fórmula el {s} actúa con {q}: es el <b>{n}</b>. El nombre pide el {s} con <b>{p}</b>.', { s: X, q: menos(ox), n: otroA.n, p: menos(info.ox) }) };
    return { estado: 'bad', tit: t('Ese ácido no existe'), linea: t('Con H +1 y O −2, el {el} tendría que actuar con {q}. En el {n} actúa con <b>{p}</b>.', V(X, { q: menos(ox), n: ACIDO_F[info.f].n, p: menos(info.ox) })) };
  }

  // ---------- Pistas ----------
  function sufijo(info) { return LG.suf[ACIDO_F[info.f].suf]; }
  function pista(info, ej) {
    var an = AN[info.an], vez = ej.nPistas || 1, vc = V(info.cat);
    var catTxt = info.variasOx ? t('El {cat} es <b>{ic}</b>.', V(info.cat, { cat: nombreCat(info), ic: ionCat(info) })) : t('El {el} solo actúa con <b>{q}</b>.', V(info.cat, { q: menos(info.q) }));
    if (ej.sentido === 'formular') {
      if (info.tipo === 'acido') {
        if (ej.tipo === 'adicion') return t('Cada «{hx}» es un grupo <b>OH</b> y cada «{ox}», un <b>O</b>; todos van unidos al {el}. Cuenta unos y otros con los prefijos y escribe H, después {s} y al final todos los O.', V(info.X, { hx: HX, ox: OXL }));
        if (ej.tipo === 'hidrogeno') return t('Los prefijos cuentan: «{a}» = <b>{h} H</b>, «{b}» = <b>{m} O</b>, y el «-ato» es el {el}. Se escribe H, después {s} y al final O.', V(info.X, { a: unir(info.h > 1 ? PREF[info.h] : '', HID), h: info.h, b: (info.m > 1 ? PREF[info.m] : '') + 'oxido', m: info.m }));
        if (info.X === 'P') return t('Con el fósforo, el ácido fosfórico lleva <b>3 H</b> y el P actúa con +5. Añade los O que hacen falta para que todo sume cero.', { n: ACIDO_F.H3PO4.n });
        return t('«{suf}» dice que el {el} actúa con <b>{q}</b>. Pon un {s} y añade O (−2 cada uno) y H (+1 cada uno) hasta que todo sume cero, con los menos H posibles.', V(info.X, { suf: sufijo(info), q: menos(info.ox) }));
      }
      if (info.tipo === 'hidroxido') return t('El hidróxido es <b>OH<sup>−</sup></b>: un O y un H que van siempre juntos, con carga −1.') + ' ' + catTxt + ' ' + t('Pon tantos OH como cargas tiene el metal; si hay más de uno, entre paréntesis.');
      if (info.fam === 'salesAcidas' && vez === 1) return t('¿De qué ácido sale el {an} y cuántos H le quedan? Cada H que sale del ácido deja una carga negativa en el grupo.', { an: an.n });
      if (ej.tipo === 'prefijos') return t('«bis», «tris» cuentan grupos ({ion}) y «di», «tri», átomos del metal. Cuando hay más de un grupo, va entre paréntesis.', { ion: ionAn(info.an) });
      if (ej.tipo === 'adicion' && an.adi) return t('«{n}» es el anión <b>{ion}</b>: los prefijos cuentan los O (y los OH) que rodean al {x}.', { n: an.adi, ion: ionAn(info.an), x: centralDe(info.an) }) + ' ' +
        (info.a > 1 || info.b > 1 ? t('«bis», «tris» cuentan grupos ({ion}) y «di», «tri», átomos del metal. Cuando hay más de un grupo, va entre paréntesis.', { ion: ionAn(info.an) }) : catTxt + ' ' + t('Busca cuántos de cada uno hacen falta para que las cargas sumen cero.'));
      var ac = acidoDe(info.an), acN = ACIDO_F[ac.f] ? ' ' + t('(sale del {n}, {f})', { n: ACIDO_F[ac.f].n, f: fHTML(ac.f) }) : '';
      return t('El {an} es <b>{ion}</b>', { an: an.n, ion: ionAn(info.an) }) + acN + '. ' + catTxt + ' ' + t('Busca cuántos de cada uno hacen falta para que las cargas sumen cero.');
    }
    if (info.tipo === 'acido' && ej.pedida === 'adic') return t('Cuenta lo que va unido al {el}: un «{hx}» por cada OH y un «{ox}» por cada O que queda, con prefijos y en orden alfabético; al final, el nombre del {el}.', V(info.X, { hx: HX, ox: OXL }));
    if (info.tipo === 'acido') return t('Calcula el número de oxidación del {el}: cada H aporta +1, cada O −2 y todo suma cero. Con él elige la terminación ({term}) o usa la nomenclatura de hidrógeno.', V(info.X, { term: terminaciones(info.X) }));
    if (info.tipo === 'hidroxido') return t('El grupo OH es el <b>hidróxido</b> (carga −1).', { n: HIDOXIDO }) + ' ' + (info.variasOx ? t('Cuenta los OH: te dicen la carga del {el}. Escríbela en romanos, o usa prefijos.', vc) : t('El {el} solo actúa con {q}: no hace falta indicarlo.', V(info.cat, { q: menos(info.q) })));
    if (ej.pedida === 'adic' && an.adi) return t('Con la de adición, el anión {g} se nombra por lo que rodea al {x}: un «{ox}» por cada O y un «{hx}» por cada OH, y termina en «-ato».', { g: fHTML(info.an), x: centralDe(info.an), ox: OXL, hx: HX }) + ' ' +
      (info.variasOx ? t('Para el {el}, cuenta los grupos con bis-, tris- o pon su carga, por ejemplo {c}.', V(info.cat, { c: E[info.cat].n + '(' + info.q + '+)' })) : '');
    if (ej.pedida === 'hid' && an.sis && an.base) return t('Con la de hidrógeno: «{h}» delante y, entre paréntesis, el anión sin H con su nombre sistemático, como en «{h}({e})».', { h: unir(info.an.indexOf('H2') === 0 ? 'di' : '', HID), e: AN[an.base].sis });
    if (ej.pedida === 'carga' && info.variasOx) return t('El grupo {g} es el <b>{n}</b> (carga {q}).', { g: fHTML(info.an), n: an.n, q: menos(an.q) }) + ' ' + t('Calcula la carga del {el} y escríbela en arábigos, con el signo detrás: {c}.', V(info.cat, { c: E[info.cat].n + '(…+)' }));
    if (info.fam === 'salesAcidas' && vez === 1) return t('¿Cuántos H le quedan al grupo {g}? Se nombran delante: «hidrogeno…», «dihidrogeno…», todo junto.', { g: fHTML(info.an), h: HID, dh: unir('di', HID) });
    return t('El grupo {g} es el <b>{n}</b> (carga {q}).', { g: fHTML(info.an), n: an.n, q: menos(an.q) }) + ' ' +
      (info.variasOx ? t('Con su carga, calcula la del {el} y escríbela en romanos.', vc) : t('El {el} solo actúa con {q}: no hace falta indicarlo.', V(info.cat, { q: menos(info.q) })));
  }
  function terminaciones(X) {
    var l = D.ACIDOS.filter(function (a) { return !a.diag && leer(a.f).items[1].s === X; }).length, S = LG.suf;
    return l >= 3 ? [S.hipo, S.oso, S.ico, S.per].join(', ') : l === 2 ? t('{a} o {b}', { a: S.oso, b: S.ico }) : S.ico;
  }

  // ---------- Ver por qué ----------
  function porQue(info) {
    var x = { tipo: info.tipo, escalera: [], regla: '', clave: '', lee: [], nota: '' };
    var prop = ' ' + t('Es una proporción, no una molécula.');
    if (info.tipo === 'acido') {
      var X = info.X;
      x.titulo = t('1 · EL NÚMERO DE OXIDACIÓN');
      x.escalera = D.ACIDOS.filter(function (a) { return !a.diag && leer(a.f).items[1].s === X; }).map(function (a) {
        var it = leer(a.f).items, ox = 2 * it[2].n - it[0].n;
        return { f: a.f, n: a.n, ox: ox, oxTxt: X + ' ' + menos(ox), on: a.f === info.f };
      }).sort(function (a, b) { return a.ox - b.ox; });
      x.regla = t('Cada H aporta <b>+1</b> y cada O <b>−2</b>: el {s} pone lo que falta para sumar 0.', { s: X }) + '<br>' + terminaciones(X).replace(/, /g, ' · ');
      x.clave = t('En <b>{f}</b>: {h}·(+1) + {s} + {m}·(−2) = 0, así que el {s} actúa con <b>{q}</b>. Es una molécula: las piezas solo sirven para contar cargas.', { f: fHTML(info.f), h: info.h, s: X, m: info.m, q: menos(info.ox) });
      x.lee = [
        { txt: unir(info.h > 1 ? PREF[info.h] : '', HID), sig: info.h + ' H' },
        { txt: (info.m > 1 ? PREF[info.m] : '') + 'oxido', sig: info.m + ' O' },
        { txt: AN[info.an].sis.replace(/^.*oxido/, ''), sig: '1 ' + X }
      ];
      return x;
    }
    if (info.tipo === 'hidroxido') {
      x.titulo = t('1 · EL GRUPO HIDRÓXIDO');
      x.grupo = true;
      x.regla = t('Un O y un H unidos: el grupo <b>OH<sup>−</sup></b> tiene <b>una carga −</b> y viaja siempre junto.');
    } else {
      var ac = acidoDe(info.an), nombreAc = ACIDO_F[ac.f] ? ACIDO_F[ac.f].n : LG.sal(E.S.an, E.H.n);
      x.titulo = t('1 · DEL ÁCIDO AL ANIÓN');
      for (var k = ac.nH; k >= 0; k--) {
        var key = k === ac.nH ? ac.f : (k ? 'H' + (k > 1 ? k : '') : '') + ac.base;
        var q = k === ac.nH ? 0 : -(ac.nH - k);
        x.escalera.push({ f: key, q: q, h: k, n: k === ac.nH ? nombreAc : LG.solo(AN[key].n), on: key === info.an, queda: k && k < ac.nH ? (k === 1 ? t('le queda un H') : t('le quedan {n} H', { n: num(k) })) : '' });
      }
      x.regla = t('Cada H⁺ que sale deja <b>una carga −</b>') + (ac.base === 'S' ? '' : '<br><b>' + LG.ato.replace(/ · /, '</b> · <b>') + '</b>');
    }
    if (info.b > 1) x.nota = t('El grupo viaja junto: {n} {g} van entre <b>paréntesis</b> con un <b>{b}</b> fuera, nunca {r}.', { n: num(info.b), g: fHTML(info.an), b: info.b, r: fHTML(repartida(info)) });
    var L = info.a * info.q;
    x.clave = t('Las cargas se anulan: <b>{a} {ic}</b> (+{L}) por cada <b>{b} {ia}</b> (−{L}).', { a: info.a, ic: ionCat(info), L: L, b: info.b, ia: ionAn(info.an) }) + prop;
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
    pista: pista, porQue: porQue, piezas: piezas, ionAn: ionAn, ionCat: ionCat, acidoDe: acidoDe, elementosDe: elementosDe,
    adicion: adicion, nomsDe: nomsDe, centralDe: centralDe
  };
})(typeof window !== 'undefined' ? window : globalThis);
