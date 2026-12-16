// SimulaCiencia en los entrenadores de formulación · v1 (15-12-2026)
// Temas (Oscuro, Claro, Alto contraste, SimulaCiencia) en Ajustes, pantalla
// completa, botón «Enlace para clase», panel de ayuda «?» y sello
// simulaciencia.es en vertical a la derecha en escritorio (como en las escenas)
// e instalación como aplicación (v2, 16-12-2026).
// IGUAL en los dos repositorios; si se cambia, se copia a los dos.
// Configuración: <script src="js/simulaciencia.js" data-clave="entrenador-formulacion"></script>
// El tema guardado se aplica antes de pintar con el script corto del principio de <body>.
(function () {
  'use strict';
  var cfg = (document.currentScript && document.currentScript.dataset) || {};
  var CLAVE = (cfg.clave || 'entrenador-formulacion') + '-tema';
  var $ = function (id) { return document.getElementById(id); };
  var MOVIL = 760;

  // ---------- Temas ----------
  var T = function (s) { return window.i18n ? window.i18n.t(s) : s; };
  var TEMAS = [['marca', 'SimulaCiencia'], ['dark', T('Oscuro')], ['light', T('Claro')], ['contrast', T('Alto contraste')]];
  var COLOR_BARRA = { dark: '#0b2236', light: '#dde9f3', marca: '#f1f5f9', contrast: '#000000' };
  function temaActual() {
    var c = document.body.classList;
    return c.contains('theme-marca') ? 'marca' : c.contains('theme-contrast') ? 'contrast' : c.contains('theme-light') ? 'light' : 'dark';
  }
  function ponerTema(t) {
    var c = document.body.classList;
    c.remove('theme-light', 'theme-marca', 'theme-contrast');
    if (t === 'marca') c.add('theme-light', 'theme-marca');
    else if (t === 'light' || t === 'contrast') c.add('theme-' + t);
    try { localStorage.setItem(CLAVE, t); } catch (e) { /* nada */ }
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', COLOR_BARRA[t] || COLOR_BARRA.dark);
    pintarTemas();
    document.dispatchEvent(new CustomEvent('tema-cambiado', { detail: t }));
  }
  function pintarTemas() {
    var t = temaActual();
    document.querySelectorAll('.tema-opt').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.tema === t)); });
  }

  // Bloque «Tema visual» y «Pantalla completa» al principio de Ajustes
  var form = document.querySelector('#ajustes form');
  if (form) {
    var bloque = document.createElement('div');
    bloque.className = 'opcion bloque';
    bloque.innerHTML = '<b>' + T('Tema visual') + '</b><small>' + T('Oscuro se ve mejor en el proyector y la pizarra digital; Claro, en pantallas con mucha luz.') + '</small>' +
      '<div class="temas-aj" role="radiogroup" aria-label="' + T('Tema visual') + '">' +
      TEMAS.map(function (x) { return '<button type="button" class="tema-opt" role="radio" data-tema="' + x[0] + '"><i class="t-' + x[0] + '" aria-hidden="true"></i>' + x[1] + '</button>'; }).join('') +
      '</div>';
    var cab = form.querySelector('.cab-tabla');
    form.insertBefore(bloque, cab ? cab.nextSibling : form.firstChild);
    if (document.fullscreenEnabled) {
      var pc = document.createElement('label');
      pc.className = 'opcion';
      pc.innerHTML = '<input type="checkbox" id="aj-pantalla"> <span><b>' + T('Pantalla completa') + '</b><small>' + T('Para proyectar en clase sin la barra del navegador.') + '</small></span>';
      form.insertBefore(pc, bloque.nextSibling);
      var ch = pc.querySelector('input');
      ch.onchange = function () {
        if (ch.checked) document.documentElement.requestFullscreen().catch(function () { ch.checked = false; });
        else if (document.fullscreenElement) document.exitFullscreen();
      };
      document.addEventListener('fullscreenchange', function () { ch.checked = !!document.fullscreenElement; });
    }
    bloque.querySelectorAll('.tema-opt').forEach(function (b) { b.onclick = function () { ponerTema(b.dataset.tema); }; });
    pintarTemas();
  }

  // ---------- Popover genérico (se cierra fuera, con Escape o con ✕) ----------
  function popover(boton, panel) {
    function abrir() { panel.hidden = false; boton.setAttribute('aria-expanded', 'true'); var x = panel.querySelector('.icono-btn'); if (x) x.focus(); }
    function cerrar(devolver) { if (panel.hidden) return; panel.hidden = true; boton.setAttribute('aria-expanded', 'false'); if (devolver) boton.focus(); }
    boton.addEventListener('click', function (e) { e.stopPropagation(); if (panel.hidden) abrir(); else cerrar(); });
    document.addEventListener('click', function (e) { if (!panel.contains(e.target) && e.target !== boton) cerrar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(true); });
    var x = panel.querySelector('.icono-btn'); if (x) x.onclick = function () { cerrar(true); };
  }
  if ($('btn-ayuda') && $('panel-ayuda')) popover($('btn-ayuda'), $('panel-ayuda'));

  // ---------- Enlace para clase (lo mismo que «Copiar» en Ajustes) ----------
  var be = $('btn-enlace');
  if (be) be.onclick = function () {
    var url = window.ENLACE_CLASE ? window.ENLACE_CLASE() : location.href;
    var t = temaActual();
    if (t !== 'dark' && url.indexOf('tema=') < 0) url += (url.indexOf('?') < 0 ? '?' : '&') + 'tema=' + ({ light: 'claro', marca: 'simulaciencia', contrast: 'contraste' })[t];
    var aviso = document.createElement('span');
    aviso.className = 'aviso-copiado'; aviso.setAttribute('role', 'status');
    function hecho(txt) { aviso.textContent = txt; be.parentNode.appendChild(aviso); setTimeout(function () { aviso.remove(); }, 2200); }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { hecho(T('Enlace copiado: abre el entrenador tal como está')); }, function () { hecho(url); });
    else hecho(url);
  };

  // ---------- Sello en vertical a la derecha (escritorio) ----------
  function colocarSello() {
    var a = document.querySelector('.sc-sello');
    if (!a) return;
    if (window.innerWidth > MOVIL) {
      a.classList.add('sc-vertical');
      var alto = a.offsetHeight || 26, largo = a.offsetWidth || 170;
      var cx = window.innerWidth - 8 - alto / 2, cy = window.innerHeight * 0.62;
      a.style.cssText += ';position:fixed;left:' + (cx - largo / 2) + 'px;top:' + (cy - alto / 2) + 'px;right:auto;bottom:auto;transform:rotate(-90deg)';
    } else {
      a.classList.remove('sc-vertical');
      ['position', 'left', 'top', 'right', 'bottom', 'transform'].forEach(function (k) { a.style[k] = ''; });
    }
  }
  function cuandoHaya() { if (document.querySelector('.sc-sello')) colocarSello(); else setTimeout(cuandoHaya, 60); }
  window.addEventListener('resize', colocarSello);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cuandoHaya); else cuandoHaya();
  // ---------- Instalable (aplicación con icono y sin conexión) ----------
  // sw.js guarda una copia para usarlo sin conexión. En Ajustes aparece
  // «Instalar en este dispositivo» solo donde el navegador lo permite:
  // botón en Chrome/Edge/Android, instrucciones en iPhone/iPad y, dentro de la
  // web (iframe), un enlace para abrirlo solo e instalarlo desde allí.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* sin conexión no pasa nada */ });
  }
  (function () {
    var instalada = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    var form = document.querySelector('#ajustes form'), pie = form && form.querySelector('.pie-aj');
    if (instalada || !form) return;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var puede = ios || 'BeforeInstallPromptEvent' in window;
    var caja = null, aviso = null;
    function poner(contenido) {
      if (!caja) {
        caja = document.createElement('div');
        caja.className = 'opcion bloque';
        caja.innerHTML = '<b>' + T('Instalar en este dispositivo') + '</b><small>' + T('Tenlo como una aplicación más: con su icono y también sin conexión.') + '</small><div class="instalar"></div>';
        form.insertBefore(caja, pie || null);
      }
      var d = caja.querySelector('.instalar'); d.textContent = '';
      contenido.forEach(function (n) { d.appendChild(n); });
    }
    function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; n.textContent = txt; return n; }
    if (window.top !== window.self) {
      if (!puede) return;
      var a = el('a', 'btn sec', T('Abrir solo'));
      a.href = location.href; a.target = '_blank'; a.rel = 'noopener';
      poner([el('small', '', T('Desde aquí no se puede instalar: ábrelo solo en una pestaña e instálalo desde allí.')), a]);
      return;
    }
    if (ios) { poner([el('small', '', T('En el iPhone o el iPad: toca Compartir y luego «Añadir a pantalla de inicio».'))]); return; }
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); aviso = e;
      var b = el('button', 'btn pri', T('Instalar'));
      b.type = 'button';
      b.onclick = function () { if (aviso) { aviso.prompt(); aviso = null; } };
      poner([b]);
    });
    window.addEventListener('appinstalled', function () { aviso = null; poner([el('small', '', T('¡Instalado! Ya lo tienes entre tus aplicaciones.'))]); });
  })();
})();
