// Funcionamiento sin conexión del entrenador (instalable como aplicación).
// Estrategia: primero la red (así siempre se ve la versión al día) y, si no hay
// conexión o tarda más de 4 s, la copia guardada. Las estadísticas (GoatCounter)
// no se guardan: sin conexión simplemente no se cuentan.
// Al cambiar la lista de archivos, sube la versión de CACHE.
var CACHE = 'entrenador-formulacion-v4';
var ARCHIVOS = [
  './',
  'app/icono-192.png',
  'app/icono-512.png',
  'app/icono-apple-180.png',
  'app/icono-mascara-512.png',
  'css/entrenador.css',
  'css/simulaciencia.css',
  'favicon.svg',
  'fonts/fredoka.woff2',
  'js/app.js',
  'js/datos-ternarios.js',
  'js/datos.js',
  'js/hoja.js',
  'js/i18n-ca.js',
  'js/i18n-en.js',
  'js/i18n-eu.js',
  'js/i18n-gl.js',
  'js/i18n-pt.js',
  'js/i18n-va.js',
  '/simulacion-comun/v1/i18n.js',
  'js/lengua.js',
  'js/motor-ternarios.js',
  'js/motor.js',
  'js/piezas.js',
  'js/simulaciencia.js',
  '/simulacion-comun/v1/sello.js',
  '/simulacion-comun/v1/estadisticas.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ARCHIVOS.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () { /* se guardará al usarlo */ });
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('entrenador-formulacion-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function guardada(req) {
  // La página se guarda sin parámetros (?lang=, ?familias=…): vale para todos.
  var nav = req.mode === 'navigate';
  return caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: nav }).then(function (r) { return r || (nav ? c.match('./', { ignoreSearch: true }) : undefined); });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // GoatCounter y demás: sin tocar
  e.respondWith(new Promise(function (resolver) {
    var hecho = false;
    function dar(r) { if (!hecho && r) { hecho = true; resolver(r); } }
    var reloj = setTimeout(function () { guardada(req).then(dar); }, 4000);
    fetch(req).then(function (r) {
      clearTimeout(reloj);
      if (r && r.ok && r.type === 'basic') {
        var copia = r.clone();
        var clave = req.mode === 'navigate' ? new Request(url.origin + url.pathname) : req;
        caches.open(CACHE).then(function (c) { c.put(clave, copia); });
      }
      dar(r);
    }).catch(function () {
      clearTimeout(reloj);
      guardada(req).then(function (r) { dar(r || Response.error()); });
    });
  }));
});
