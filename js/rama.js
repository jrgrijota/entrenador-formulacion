// Selector Inorgánica / Orgánica de la cabecera
(function () {
  var b = document.getElementById('btn-rama'), m = document.getElementById('menu-rama');
  if (!b || !m) return;
  function cerrar() { m.hidden = true; b.setAttribute('aria-expanded', 'false'); }
  b.onclick = function (e) { e.stopPropagation(); m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); };
  document.addEventListener('click', function (e) { if (!m.hidden && !m.contains(e.target)) cerrar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.hidden) { cerrar(); b.focus(); } });
})();
