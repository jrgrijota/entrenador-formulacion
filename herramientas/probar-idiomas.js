// Ida y vuelta de los nombres en un idioma y busca {variables} sin rellenar.
// Uso: node herramientas/probar-idiomas.js [es|en|ca|va|eu|gl|pt] [archivo-de-textos]
const dir = require('path').join(__dirname, '../js'), lang = process.argv[2] || 'es';
globalThis.LANG_FORZADO = lang; globalThis.window = globalThis;
if (lang !== 'es') require(dir + '/i18n-' + lang + '.js');
if (lang !== 'es') { const dict = globalThis['I18N_' + lang.toUpperCase()]; globalThis.i18n = { lang, t: (k, v) => { let s = dict[k] !== undefined ? dict[k] : (globalThis.FALTAN = (globalThis.FALTAN || new Set()).add(k), k); return v ? s.replace(/\{(\w+)\}/g, (m, x) => x in v ? v[x] : m) : s; } }; }
for (const f of ['datos.js', 'datos-ternarios.js', 'lengua.js', 'motor.js', 'motor-ternarios.js']) require(dir + '/' + f);
const M = globalThis.MOTOR, T = globalThis.MOTOR_T, D = globalThis.DATOS;
let mal = 0, tot = 0; const textos = [];
function prueba(mot, c) {
  const i = mot.analizar(c);
  for (const nm of i.nombres) {
    for (const n of [nm.n].concat(nm.alt || [])) {
      tot++;
      const r = mot.corregirNombre(i, n);
      if (r.estado !== 'ok' || (r.notas && r.notas.length && !/\d\+\)/.test(n)) || !(nm.nom || []).every(x => (r.noms || []).indexOf(x) >= 0)) { mal++; console.log('MAL', c.f, '«' + n + '»', r.estado, r.tit || '', (r.linea || '') + ' ' + (r.notas || []).join(' | ')); }
    }
  }
  for (const s of ['formular', 'nombrar']) for (const tp of ['prefijos', 'stock', 'especial', 'hidrogeno', 'trad', 'carga', 'adicion']) for (const k of [1, 2]) textos.push(mot.pista(i, { sentido: s, tipo: tp, nPistas: k }));
  textos.push(JSON.stringify(mot.porQue(i)));
  for (const f of ['FeO', 'Fe2O3', 'NaCl2', 'Ca(OH)2', 'CaOH2', 'H2SO4', 'Fe2(SO4)3', 'HClO4', 'O7Cl2', 'Na2O1', 'fe2o3']) textos.push(JSON.stringify(mot.corregirFormula(i, f, 'stock')));
  return i;
}
for (const c of D.COMPUESTOS) prueba(M, c);
for (const c of D.TERNARIOS) prueba(T, c);
const sin = textos.filter(x => /\{\w+\}/.test(x));
console.log(lang, 'nombres', tot, 'mal', mal, 'textos con {}:', sin.length);
sin.slice(0, 5).forEach(x => console.log('  ', x.slice(0, 200)));
if (globalThis.FALTAN) console.log('Claves sin traducir:', [...globalThis.FALTAN].slice(0, 20));
if (process.argv[3]) require('fs').writeFileSync(process.argv[3], [...new Set(textos)].join('\n'));
if (mal || sin.length || globalThis.FALTAN) process.exitCode = 1;
