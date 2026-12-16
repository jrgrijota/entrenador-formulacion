// Hoja imprimible: modelos A y B emparejados (misma familia y, si se puede, mismo anión),
// soluciones aparte y un código de 4 letras que reproduce siempre la misma hoja.
(function () {
  'use strict';
  var A = window.__inorg, G = A.G, D = window.DATOS, LG = window.LG, tr = LG.t;
  var $ = function (id) { return document.getElementById(id); };
  var CLAVE = 'entrenador-formulacion-hoja';
  var LETRAS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin 0, 1, I ni O: no se confunden al copiarlas a mano
  var H = { n: 20, ab: true, sol: true, otras: true, codigo: '', ver: 'A' };
  try { var h0 = JSON.parse(localStorage.getItem(CLAVE)); if (h0) for (var k in h0) if (k in H) H[k] = h0[k]; } catch (e) { /* sin almacenamiento */ }
  var q = A.q;
  if (q.get('n')) H.n = Math.max(10, Math.min(30, 2 * Math.round(+q.get('n') / 2) || 20));
  if (q.get('ab')) H.ab = q.get('ab') !== '0';
  if (q.get('sol')) H.sol = q.get('sol') !== '0';
  if (q.get('otras')) H.otras = q.get('otras') !== '0';
  function limpio(c) { return String(c || '').toUpperCase().split('').filter(function (x) { return LETRAS.indexOf(x) >= 0; }).join('').slice(0, 4); }
  function nuevoCodigo() { var c = ''; for (var i = 0; i < 4; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)]; return c; }
  if (limpio(q.get('codigo')).length === 4) H.codigo = limpio(q.get('codigo'));
  if (limpio(H.codigo).length !== 4) H.codigo = nuevoCodigo();
  H.ver = 'A';
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(H)); } catch (e) { /* nada */ } }

  // ---------- Azar con semilla ----------
  function semilla(txt) { var h = 2166136261; for (var i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function azarDe(s) { return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function barajar(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- Qué sale ----------
  // Cada hueco tiene una familia; A y B reciben compuestos distintos de esa familia y, si puede ser, con el mismo anión.
  function generar() {
    var fams = D.FAMILIAS.filter(function (f) { return G.familias.indexOf(f.id) >= 0; }).map(function (f) { return f.id; });
    // Las nomenclaturas entran en la semilla solo si no son las de siempre, para que las hojas ya repartidas no cambien
    var nomS = G.nom.join(',') === 'trad,ox,pref,hid' ? '' : G.nom.join(',');
    var r = azarDe(semilla([H.codigo, fams.join(','), (G.el || []).join(','), H.n].join('|') + (nomS ? '|' + nomS : '')));
    var lista = A.pool(), porFam = {}, usados = {}, repetidos = false;
    fams.forEach(function (f) { porFam[f] = barajar(lista.filter(function (i) { return i.fam === f; }), r); });
    fams = fams.filter(function (f) { return porFam[f].length; });
    var todos = barajar(lista, r);
    function saca(f, an) {
      var l = porFam[f], i;
      if (an) for (i = 0; i < l.length; i++) if (!usados[l[i].f] && l[i].an === an) { usados[l[i].f] = 1; return l[i]; }
      for (i = 0; i < l.length; i++) if (!usados[l[i].f]) { usados[l[i].f] = 1; return l[i]; }
      for (i = 0; i < todos.length; i++) if (!usados[todos[i].f]) { usados[todos[i].f] = 1; return todos[i]; }
      repetidos = true; return l[Math.floor(r() * l.length)];
    }
    var orden = barajar(fams, r), huecos = [], mitad = H.n / 2;
    for (var i = 0; i < H.n; i++) {
      var fam = orden[i % orden.length], nombrar = i >= mitad;
      var a = saca(fam), b = saca(fam, a.an);
      var tipo = tipoNombre(a, r);
      huecos.push({ fam: fam, nombrar: nombrar, A: { I: a, nom: nombreDe(a, tipo) }, B: { I: b, nom: nombreDe(b, tipo) } });
    }
    return { huecos: huecos, fams: fams, repetidos: repetidos };
  }
  // Qué nombre se da para formular: uno de las nomenclaturas marcadas; algo más el de siempre en los ternarios.
  function tipoNombre(I, r) {
    var x = r(), cand = [];
    if (G.nom.join(',') === 'trad,ox,pref,hid') { // las de siempre: como antes, para que una hoja ya repartida salga igual
      if (I.tipo === 'acido') return x < 0.4 ? 'hidrogeno' : 'trad';
      if (I.fam === 'salesAcidas') return 'stock';
      if (I.ter) return x < 0.25 ? 'prefijos' : 'stock';
      var tipos = I.nombres.filter(function (n) { return n.tipo !== 'carga'; }).map(function (n) { return n.tipo; });
      return tipos[Math.floor(x * tipos.length)];
    }
    A.nombresVis(I).forEach(function (n) {
      if (n.tipo === 'especial' && I.ter) return;
      cand.push(n.tipo);
      if (I.ter && (n.tipo === 'stock' || n.tipo === 'trad')) cand.push(n.tipo);
    });
    return cand[Math.floor(x * cand.length)];
  }
  function nombreDe(I, tipo) {
    var n = I.nombres.filter(function (x) { return x.tipo === tipo; })[0];
    return (n || A.nombresVis(I)[0]).n;
  }
  // Forma antigua que el profe puede aceptar, para el solucionario
  function antigua(I) {
    if (I.fam === 'salesAcidas') {
      var am = (D.ANIONES[I.an].amb || []).filter(function (x) { return / /.test(x); })[0] || (D.ANIONES[I.an].amb || [])[0];
      if (am) return LG.sal(am, D.ELEMENTOS[I.cat].n + (I.variasOx ? '(' + window.MOTOR.ROM[I.q] + ')' : ''));
    }
    if (I.tipo === 'acido') {
      var ac = D.ACIDOS.filter(function (x) { return x.f === I.f; })[0];
      if (ac && ac.amb) return ac.amb[0].n;
    }
    if (!I.ter) {
      var es = D.NOMBRES_ESPECIALES.filter(function (x) { return x.f === I.f && x.e === 'amb' && x.viejo; })[0];
      if (es) return es.nom;
    }
    return '';
  }

  // ---------- Páginas ----------
  function cursoTxt(S) {
    var g = {}; S.fams.forEach(function (f) { g[A.GRUPO[f]] = 1; });
    return g.ternarios && g.binarios ? tr('3.º y 4.º ESO') : g.ternarios ? A.CURSO.ternarios : A.CURSO.binarios;
  }
  function subtitulo(S) {
    var n = S.fams.map(function (f) { return A.FAM[f].toLowerCase(); }), t = n.join(', ').replace(/, ([^,]*)$/, ' ' + tr('y') + ' $1');
    if (t.length > 80) t = tr('{n} familias', { n: n.length });
    return t.charAt(0).toUpperCase() + t.slice(1) + ' · IUPAC 2005';
  }
  function cab(t, letra, sub) { return '<div class="cabh"><div><h4>' + t + '</h4><small>' + sub + '</small></div>' + (letra ? '<span class="modelo-l">' + letra + '</span>' : '') + '</div>'; }
  function pie(letra) { return '<div class="pieh"><span>' + tr('Entrenador de formulación') + ' · simulaciencia.es</span><span>' + tr('Código') + ' <b>' + H.codigo + (letra ? '-' + letra : '') + '</b></span></div>'; }
  function paginaAlumno(S, letra, rot) {
    var f = '', nmb = '';
    S.huecos.forEach(function (h, i) {
      var x = h[letra || 'A'];
      if (!h.nombrar) f += '<li><span class="k">' + (i + 1) + '.</span><span class="n">' + A.esc(x.nom) + '</span><span class="l"></span></li>';
      else nmb += '<li><span class="k">' + (i + 1) + '.</span><span class="n f">' + x.I.fHTML + '</span><span class="l"></span></li>';
    });
    return '<div class="a4' + (H.n > 24 ? ' denso' : '') + '"><span class="rot">' + rot + '</span>' + cab(tr('Formulación inorgánica') + ' · ' + cursoTxt(S), letra, subtitulo(S)) +
      '<div class="datos"><span>' + tr('Nombre') + '</span><span>' + tr('Curso') + '</span><span>' + tr('Fecha') + '</span></div>' +
      '<h5>' + tr('Escribe la fórmula') + '</h5><ol class="lista-f">' + f + '</ol><h5>' + tr('Escribe el nombre') + '</h5><ol class="lista-f nombrar">' + nmb + '</ol>' + pie(letra) + '</div>';
  }
  function paginaSol(S, letra, rot) {
    var f = '', nmb = '';
    S.huecos.forEach(function (h, i) {
      var x = h[letra || 'A'], I = x.I;
      if (!h.nombrar) f += '<span><span class="k">' + (i + 1) + '.</span> <b>' + I.fHTML + '</b></span>';
      else {
        var vis = A.nombresVis(I), otras = H.otras ? vis.slice(1).map(function (n) { return n.n; }) : [], an = H.otras ? antigua(I) : '';
        nmb += '<li><span class="k">' + (i + 1) + '.</span><span class="n f">' + I.fHTML + '</span><span class="s">' + A.esc(vis[0].n) +
          (otras.length ? ' <small>· ' + otras.map(A.esc).join(' · ') + '</small>' : '') + (an ? ' <span class="marca-ambar">' + tr('antigua: {x}', { x: A.esc(an) }) + '</span>' : '') + '</span></li>';
      }
    });
    return '<div class="a4 sol' + (H.n > 24 ? ' denso' : '') + '"><span class="rot">' + rot + '</span>' + cab(tr('Soluciones') + ' · ' + cursoTxt(S), letra, subtitulo(S)) +
      '<div class="datos uno"><span>' + tr(H.otras ? 'Otras formas válidas en gris. <span class="marca-ambar">antigua</span> = norma antigua que puedes aceptar.' : 'Nombres según las recomendaciones de la IUPAC de 2005.') + '</span></div>' +
      '<h5>' + tr('Fórmulas') + '</h5><div class="sol-rej">' + f + '</div><h5>' + tr('Nombres') + '</h5><ol class="lista-s">' + nmb + '</ol>' + pie(letra) + '</div>';
  }

  var S = null;
  function pintar() {
    if (!H.ab || (!H.sol && H.ver === 'S')) H.ver = 'A';
    S = generar();
    $('h-n').textContent = H.n; $('h-reparto').textContent = H.n / 2 + ' + ' + H.n / 2;
    $('h-menos').disabled = H.n <= 10; $('h-mas').disabled = H.n >= 30;
    [['h-ab', H.ab], ['h-sol', H.sol], ['h-otras', H.otras]].forEach(function (p) { $(p[0]).setAttribute('aria-checked', p[1]); $(p[0]).querySelector('.interr').classList.toggle('off', !p[1]); });
    $('h-otras').disabled = !H.sol;
    if (document.activeElement !== $('h-codigo')) $('h-codigo').value = H.codigo;
    var nEl = G.el ? tr('{n} elementos', { n: G.el.length }) : tr('todos los elementos');
    $('h-curso').innerHTML = cursoTxt(S) + ' <span>' + tr(S.fams.length === 1 ? '{n} familia' : '{n} familias', { n: S.fams.length }) + ' · ' + nEl + '</span>';
    var seg = [['A', tr(H.ab ? 'Hoja A' : 'Hoja')]]; if (H.ab) seg.push(['B', tr('Hoja B')]); if (H.sol && H.ab) seg.push(['S', tr('Soluciones')]);
    $('h-seg').innerHTML = seg.length > 1 ? seg.map(function (s) { return '<button type="button" role="radio" data-v="' + s[0] + '" class="' + (H.ver === s[0] ? 'on' : '') + '" aria-checked="' + (H.ver === s[0]) + '">' + s[1] + '</button>'; }).join('') : '';
    $('h-seg').hidden = seg.length < 2;
    var caras = 1 + (H.ab ? 1 : 0) + (H.sol ? (H.ab ? 2 : 1) : 0);
    $('h-info').textContent = tr('Blanco y negro') + ' · ' + tr(caras === 1 ? '{n} página A4' : '{n} páginas A4', { n: caras });
    var av = $('h-aviso'); av.hidden = !S.repetidos;
    if (S.repetidos) av.textContent = tr('Con las familias y los elementos marcados no hay compuestos distintos para tantos ejercicios: alguno se repite. Marca más o baja el número.');
    var lA = H.ab ? 'A' : '', pags = [];
    pags.push(['A', paginaAlumno(S, lA, tr(H.ab ? 'Hoja A · para el alumnado' : 'Hoja · para el alumnado'))]);
    if (H.sol) pags.push(['A S', paginaSol(S, lA, tr(H.ab ? 'Soluciones A · para el profe' : 'Soluciones · para el profe'))]);
    if (H.ab) { pags.push(['B', paginaAlumno(S, 'B', tr('Hoja B · para el alumnado'))]); if (H.sol) pags.push(['B S', paginaSol(S, 'B', tr('Soluciones B · para el profe'))]); }
    // En pantalla se ven dos caras a la vez; al imprimir salen todas, primero las del alumnado.
    var orden = { 'A': 0, 'B': 1, 'A S': 2, 'B S': 3 };
    pags.sort(function (a, b) { return orden[a[0]] - orden[b[0]]; });
    $('h-paginas').innerHTML = pags.map(function (p) {
      var ve = H.ver === 'S' ? /S/.test(p[0]) : p[0].charAt(0) === H.ver;
      return p[1].replace('<div class="a4', '<div data-p="' + p[0] + '" class="' + (ve ? '' : 'fuera ') + 'a4');
    }).join('');
    $('h-paginas').scrollTop = 0;
    guardar();
  }
  function enlace() {
    var u = (/\.github\.io$/.test(location.hostname) ? 'https://simulaciencia.es' : location.origin) + location.pathname + '?modo=hoja&codigo=' + H.codigo + '&familias=' + G.familias.join(',') + '&nom=' + G.nom.join(',') + (G.el ? '&el=' + G.el.join(',') : '') +
      '&n=' + H.n + (H.ab ? '' : '&ab=0') + (H.sol ? '' : '&sol=0') + (H.otras ? '' : '&otras=0') + (LG.lang !== 'es' ? '&lang=' + LG.lang : '');
    return location.protocol === 'file:' ? 'https://…/?' + u.split('?')[1] : u;
  }

  $('h-menos').onclick = function () { H.n = Math.max(10, H.n - 2); pintar(); };
  $('h-mas').onclick = function () { H.n = Math.min(30, H.n + 2); pintar(); };
  $('h-ab').onclick = function () { H.ab = !H.ab; pintar(); };
  $('h-sol').onclick = function () { H.sol = !H.sol; pintar(); };
  $('h-otras').onclick = function () { H.otras = !H.otras; pintar(); };
  $('h-dado').onclick = function () { H.codigo = nuevoCodigo(); $('h-codigo').value = H.codigo; pintar(); };
  $('h-codigo').oninput = function () { var c = limpio(this.value); if (c !== this.value) this.value = c; if (c.length === 4) { H.codigo = c; pintar(); } };
  $('h-codigo').onblur = function () { this.value = H.codigo; };
  $('h-seg').onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; H.ver = b.dataset.v; pintar(); };
  $('h-imprimir').onclick = function () {
    var b = this;
    try { window.print(); } catch (e) { b.textContent = tr('Usa Ctrl + P'); setTimeout(function () { b.textContent = tr('Imprimir o guardar PDF'); }, 2500); }
  };
  $('h-enlace').onclick = function () {
    var b = this, v = enlace(), hecho = function () { b.textContent = tr('¡Copiado!'); setTimeout(function () { b.textContent = tr('Copiar enlace'); }, 1600); };
    var plan = function () { var t = document.createElement('textarea'); t.value = v; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); hecho(); } catch (e) { /* nada */ } t.remove(); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(hecho, plan); else plan();
  };

  window.HOJA = { pintar: pintar, estado: H, enlace: enlace, generar: generar };
  if (q.get('modo') === 'hoja') A.arrancar();
})();
