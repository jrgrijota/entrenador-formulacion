// Hoja imprimible de orgánica: modelos A y B emparejados, solucionario aparte y código que la reproduce.
(function () {
  'use strict';
  var A = window.__org, Q = window.QO, OD = window.OD, G = A.G;
  var $ = function (id) { return document.getElementById(id); };
  var LETRAS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin 0, 1, I ni O: no se confunden al copiarlas a mano
  var H = { n: 20, ab: true, sol: true, otras: true, codigo: '', ver: 'A' };
  try { var h0 = JSON.parse(localStorage.getItem('entrenador-formulacion-organica-hoja')); if (h0) for (var k in h0) if (k in H) H[k] = h0[k]; } catch (e) { /* sin almacenamiento */ }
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
  function guardar() { try { localStorage.setItem('entrenador-formulacion-organica-hoja', JSON.stringify(H)); } catch (e) { /* nada */ } }

  // ---------- Azar con semilla ----------
  function semilla(txt) { var h = 2166136261; for (var i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function azarDe(s) { return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function barajar(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---------- Qué sale en cada hoja ----------
  // Cada hueco tiene una familia; A y B reciben moléculas distintas de esa misma familia.
  function generar() {
    var fams = A.FAMILIAS.filter(function (f) { return G.familias.indexOf(f.id) >= 0; }).map(function (f) { return f.id; });
    var r = azarDe(semilla([H.codigo, G.curso, fams.join(','), H.n, G.ramas ? 1 : 0].join('|')));
    var lista = A.pool(), porFam = {}, usados = {}, repetidas = false;
    fams.forEach(function (f) { porFam[f] = barajar(lista.filter(function (d) { return d[1] === f; }), r); });
    fams = fams.filter(function (f) { return porFam[f].length; });
    var todas = barajar(lista, r);
    function saca(f) {
      var l = porFam[f], i;
      for (i = 0; i < l.length; i++) if (!usados[l[i][0]]) { usados[l[i][0]] = 1; return l[i]; }
      for (i = 0; i < todas.length; i++) if (!usados[todas[i][0]]) { usados[todas[i][0]] = 1; return todas[i]; }
      repetidas = true; return l[Math.floor(r() * l.length)];
    }
    var orden = barajar(fams, r), huecos = [], mitad = H.n / 2;
    for (var i = 0; i < H.n; i++) {
      var fam = orden[i % orden.length], nombrar = i >= mitad, esq = nombrar && G.curso >= 2 && (i - mitad) % 2 === 1, tr = r() < .3;
      var par = [saca(fam), saca(fam)].map(function (d) {
        var I = A.info(d);
        return { I: I, fila: I.nm.anillo ? null : OD.filaDe(I.mol, I.nm, nombrar && tr && !!d[3]) };
      });
      huecos.push({ fam: fam, nombrar: nombrar, vista: esq ? 'esq' : 'semi', A: par[0], B: par[1] });
    }
    return { huecos: huecos, fams: fams, repetidas: repetidas };
  }

  // ---------- Dibujo de las páginas ----------
  function semiTexto(I) {
    try {
      var c = (I.nm.cadena || []).slice(), m = Q.prep(I.mol), het = function (i) { return m.nb[i].some(function (x) { return m.a[x.j].e !== 'C'; }); };
      if (c.length > 1 && !I.nm.anillo && het(c[0]) && !het(c[c.length - 1])) c.reverse(); // el grupo principal, a la derecha: CH3–COOH
      var B = new OD.Constructor(false); B.cargar(I.mol, c); return OD.semiHTML(B);
    } catch (e) { return ''; }
  }
  function dibujo(x, vista, z) {
    return OD.estructura(x.I.mol, { vista: vista, fila: x.fila, fs: 22, u: 40, margen: 4, zoom: z || .62, aria: 'Estructura ' + (vista === 'esq' ? 'esquemática' : 'semidesarrollada') });
  }
  function cab(t, letra, sub) { return '<div class="cabh"><div><h4>' + t + '</h4><small>' + sub + '</small></div>' + (letra ? '<span class="modelo-l">' + letra + '</span>' : '') + '</div>'; }
  function pie(letra) { return '<div class="pieh"><span>Entrenador de formulación · simulaciencia.es</span><span>Código <b>' + H.codigo + (letra ? '-' + letra : '') + '</b></span></div>'; }
  function subtitulo(S) {
    var n = S.fams.map(function (f) { return A.FAM[f].n.toLowerCase(); }), t = n.join(', ');
    if (t.length > 88) t = n.length + ' familias';
    return t.charAt(0).toUpperCase() + t.slice(1) + ' · IUPAC 2013';
  }
  function paginaAlumno(S, letra, rot) {
    var mitad = H.n / 2, f = '', nmb = '';
    S.huecos.forEach(function (h, i) {
      var x = h[letra || 'A'];
      if (!h.nombrar) f += '<li><span class="k">' + (i + 1) + '.</span><span class="n">' + A.esc(x.I.n) + '</span><span class="l"></span></li>';
      else nmb += '<div class="ej-n"><span class="k">' + (i + 1) + '.</span><div class="dib">' + dibujo(x, h.vista) + '</div><span class="l"></span></div>';
    });
    var hayEsq = S.huecos.some(function (h) { return h.vista === 'esq'; });
    return '<div class="a4' + (H.n > 24 ? ' denso' : '') + '"><span class="rot">' + rot + '</span>' + cab('Formulación orgánica · ' + cursoLargo(), letra, subtitulo(S)) +
      '<div class="datos"><span>Nombre</span><span>Curso</span><span>Fecha</span></div>' +
      '<h5>Escribe la fórmula semidesarrollada</h5><ol class="lista-f">' + f + '</ol>' +
      '<h5>Escribe el nombre' + (hayEsq ? ' <small>· en las fórmulas esquemáticas cada vértice y cada extremo es un carbono</small>' : '') + '</h5><div class="rej-n">' + nmb + '</div>' + pie(letra) + '</div>';
  }
  function paginaSol(S, letra, rot) {
    var f = '', nmb = '';
    S.huecos.forEach(function (h, i) {
      var x = h[letra || 'A'], nm = x.I.nm;
      if (!h.nombrar) f += '<li><span class="k">' + (i + 1) + '.</span><span class="n">' + A.esc(x.I.n) + '</span><span class="s semi">' + (semiTexto(x.I) || dibujo(x, 'semi', .5)) + '</span></li>';
      else {
        var otras = H.otras ? nm.verdes.filter(function (n) { return n !== x.I.n; }) : [];
        nmb += '<li><span class="k">' + (i + 1) + '.</span><span class="s">' + A.esc(x.I.n) + (otras.length ? ' <small>· ' + otras.map(A.esc).join(' · ') + '</small>' : '') +
          (H.otras && nm.antiguas.length ? ' <span class="marca-ambar">antigua: ' + A.esc(nm.antiguas[0]) + '</span>' : '') + '</span></li>';
      }
    });
    return '<div class="a4 sol' + (H.n > 24 ? ' denso' : '') + '"><span class="rot">' + rot + '</span>' + cab('Soluciones · ' + cursoLargo(), letra, subtitulo(S)) +
      '<div class="datos uno"><span>' + (H.otras ? 'Otras formas válidas en gris. <span class="marca-ambar">antigua</span> = norma antigua que puedes aceptar.' : 'Nombres según las recomendaciones de la IUPAC de 2013.') + ' Una fórmula semidesarrollada vale escrita en cualquier orden si es la misma molécula.</span></div>' +
      '<h5>Fórmulas</h5><ol class="lista-f">' + f + '</ol><h5>Nombres</h5><ol class="lista-s">' + nmb + '</ol>' + pie(letra) + '</div>';
  }

  function cursoLargo() { return A.CURSO_TXT[G.curso] + (G.curso === 1 ? '' : 'illerato'); }
  var S = null;
  function pintar() {
    if (!H.ab || (!H.sol && H.ver === 'S')) H.ver = 'A';
    S = generar();
    $('h-n').textContent = H.n; $('h-reparto').textContent = H.n / 2 + ' + ' + H.n / 2;
    $('h-menos').disabled = H.n <= 10; $('h-mas').disabled = H.n >= 30;
    [['h-ab', H.ab], ['h-sol', H.sol], ['h-otras', H.otras]].forEach(function (p) { $(p[0]).setAttribute('aria-checked', p[1]); $(p[0]).querySelector('.interr').classList.toggle('off', !p[1]); });
    $('h-otras').disabled = !H.sol;
    if (document.activeElement !== $('h-codigo')) $('h-codigo').value = H.codigo;
    var seg = [['A', H.ab ? 'Hoja A' : 'Hoja']]; if (H.ab) seg.push(['B', 'Hoja B']); if (H.sol && H.ab) seg.push(['S', 'Soluciones']);
    $('h-seg').innerHTML = seg.length > 1 ? seg.map(function (s) { return '<button type="button" role="radio" data-v="' + s[0] + '" class="' + (H.ver === s[0] ? 'on' : '') + '" aria-checked="' + (H.ver === s[0]) + '">' + s[1] + '</button>'; }).join('') : '';
    $('h-seg').hidden = seg.length < 2;
    var caras = 1 + (H.ab ? 1 : 0) + (H.sol ? (H.ab ? 2 : 1) : 0);
    $('h-info').textContent = 'Blanco y negro · ' + caras + (caras === 1 ? ' página A4' : ' páginas A4');
    var av = $('h-aviso'); av.hidden = !S.repetidas;
    if (S.repetidas) av.textContent = 'Con las familias marcadas no hay moléculas distintas para tantos ejercicios: alguna se repite. Marca más familias o baja el número.';
    var lA = H.ab ? 'A' : '', pags = [];
    pags.push(['A', paginaAlumno(S, lA, H.ab ? 'Hoja A · para el alumnado' : 'Hoja · para el alumnado')]);
    if (H.sol) pags.push(['A S', paginaSol(S, lA, H.ab ? 'Soluciones A · para el profe' : 'Soluciones · para el profe')]);
    if (H.ab) { pags.push(['B', paginaAlumno(S, 'B', 'Hoja B · para el alumnado')]); if (H.sol) pags.push(['B S', paginaSol(S, 'B', 'Soluciones B · para el profe')]); }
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
    var todas = A.deCurso(G.curso).length === G.familias.length;
    var u = location.origin + location.pathname + '?modo=hoja&codigo=' + H.codigo + '&curso=' + A.CURSO_ID[G.curso] + (todas ? '' : '&familias=' + G.familias.join(',')) + (G.ramas ? '' : '&ramas=0') + '&n=' + H.n + (H.ab ? '' : '&ab=0') + (H.sol ? '' : '&sol=0') + (H.otras ? '' : '&otras=0');
    return location.protocol === 'file:' ? 'https://…/organica.html?' + u.split('?')[1] : u;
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
    try { window.print(); } catch (e) { b.textContent = 'Usa Ctrl + P'; setTimeout(function () { b.textContent = 'Imprimir o guardar PDF'; }, 2500); }
  };
  $('h-enlace').onclick = function () {
    var b = this, v = enlace(), hecho = function () { b.textContent = '¡Copiado!'; setTimeout(function () { b.textContent = 'Copiar enlace'; }, 1600); };
    var plan = function () { var t = document.createElement('textarea'); t.value = v; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); hecho(); } catch (e) { /* nada */ } t.remove(); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(hecho, plan); else plan();
  };

  window.ORG_HOJA = { pintar: pintar, estado: H, enlace: enlace, generar: generar };
  if (q.get('modo') === 'hoja') A.arrancar();
})();
