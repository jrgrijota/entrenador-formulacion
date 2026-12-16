// Comprueba el motor: cada nombre generado debe volver a su fórmula y cada fórmula debe darse por buena.
// Uso: node herramientas/probar-motor.js [-v]
global.window = undefined;
require('../js/datos.js'); require('../js/datos-ternarios.js'); require('../js/lengua.js'); require('../js/motor.js');
const M = globalThis.MOTOR, D = globalThis.DATOS;
let fallos = 0; const v = process.argv.includes('-v');
function mal(m) { fallos++; console.log('FALLO', m); }
for (const c of D.COMPUESTOS) {
  const i = M.analizar(c);
  if (!D.ELEMENTOS[i.cat].metal && i.cargas && D.ELEMENTOS[i.cat].ox.indexOf(i.q) < 0 && i.cat !== 'H') mal(c.f + ' número de oxidación raro ' + i.q);
  if (i.cargas && D.ELEMENTOS[i.cat].ox.indexOf(i.q) < 0) mal(c.f + ' q=' + i.q + ' no está en la lista');
  const r = M.corregirFormula(i, c.f, 'stock'); if (r.estado !== 'ok') mal(c.f + ' fórmula no aceptada');
  for (const n of i.nombres) {
    const k = M.corregirNombre(i, n.n);
    if (!k || k.estado !== 'ok' || (k.notas && k.notas.length && n.tipo !== 'carga') || !n.nom.every(x => (k.noms || []).indexOf(x) >= 0)) mal(c.f + ' nombre «' + n.n + '» → ' + JSON.stringify(k));
  }
  if (v) console.log(c.f.padEnd(7), i.nombres.map(n => n.t + ': ' + n.n).join(' | '));
}
const casos = [
  ['Fe2O3', 'n', 'óxido de hierro (III)', 'ok'], ['Fe2O3', 'n', 'oxido de hierro(III)', 'ok'], ['Fe2O3', 'n', 'óxido de hierro', 'bad'],
  ['Fe2O3', 'n', 'óxido férrico', 'bad'], ['Fe2O3', 'n', 'óxido de hierro(II)', 'bad'], ['Fe2O3', 'n', 'óxido de hierro(3)', 'bad'],
  ['Fe2O3', 'n', 'trióxido de dihierro(III)', 'bad'], ['Na2O', 'n', 'óxido de sodio(I)', 'ok'], ['Na2O', 'n', 'monóxido de disodio', 'ok'],
  ['O7Cl2', 'n', 'heptaóxido de dicloro', 'amb'], ['O7Cl2', 'n', 'heptóxido de dicloro', 'amb'], ['O7Cl2', 'n', 'óxido de cloro(VII)', 'amb'], ['O7Cl2', 'n', 'dicloruro de heptoxígeno', 'ok'],
  ['N2O5', 'n', 'pentóxido de dinitrógeno', 'ok'], ['N2O4', 'n', 'óxido de nitrógeno(IV)', 'bad'], ['CO', 'n', 'óxido de carbono', 'bad'], ['CO', 'n', 'óxido de carbono(II)', 'ok'],
  ['HCl', 'n', 'ácido clorhídrico', 'amb'], ['PH3', 'n', 'fosfina', 'amb'], ['NH3', 'n', 'amoníaco', 'ok'], ['NH3', 'n', 'hidruro de nitrógeno', 'bad'],
  ['Hg2Cl2', 'n', 'cloruro de mercurio(I)', 'ok'], ['Hg2Cl2', 'n', 'dicloruro de dimercurio', 'ok'], ['HgCl2', 'n', 'cloruro de mercurio(I)', 'bad'],
  ['Na2O2', 'n', 'óxido de sodio', 'bad'], ['BaO2', 'n', 'peróxido de bario', 'ok'], ['ZnS', 'n', 'sulfuro de zinc', 'ok'], ['SnCl4', 'n', 'tetracloruro de estaño', 'ok'],
  // número de carga (IUPAC 2005)
  ['Fe2O3', 'n', 'óxido de hierro(3+)', 'ok'], ['Fe2O3', 'n', 'óxido de hierro (3+)', 'ok'], ['Fe2O3', 'n', 'óxido de hierro(3 +)', 'ok'],
  ['Fe2O3', 'n', 'óxido de hierro(2+)', 'bad'], ['Fe2O3', 'n', 'óxido de hierro(+3)', 'bad'], ['Fe2O3', 'n', 'óxido de hierro(3−)', 'bad'],
  ['Fe2O3', 'n', 'trióxido de dihierro(3+)', 'bad'], ['FeCl2', 'n', 'cloruro de hierro(2+)', 'ok'], ['CuO', 'n', 'óxido de cobre(2+)', 'ok'],
  ['NaCl', 'n', 'cloruro de sodio(1+)', 'ok'], ['CO', 'n', 'óxido de carbono(2+)', 'amb'], ['Hg2Cl2', 'n', 'cloruro de dimercurio(2+)', 'ok'],
  ['Hg2Cl2', 'n', 'cloruro de mercurio(1+)', 'bad'], ['HgCl2', 'n', 'cloruro de mercurio(2+)', 'ok'],
  ['SO2', 'n', 'óxido de azufre(4)', 'bad'], ['SO2', 'n', 'óxido de azufre(+4)', 'bad'],
  ['Fe2O3', 'f', 'FeO3', 'bad'], ['Fe2O3', 'f', 'FeO', 'bad'], ['Fe2O3', 'f', 'O3Fe2', 'bad'], ['Fe2O3', 'f', 'Fe4O6', 'bad'], ['Fe2O3', 'f', 'fe2o3', 'bad'],
  ['O7Cl2', 'f', 'Cl2O7', 'amb'], ['Na2O2', 'f', 'NaO', 'bad'], ['Hg2Cl2', 'f', 'HgCl', 'bad'], ['Na2O', 'f', 'SO', 'bad'], ['Na2O', 'f', 'Na2O1', 'ok'], ['Na2O', 'f', 'Na₂O', 'ok'],
];
for (const [f, t, x, esp] of casos) {
  const i = M.analizar(D.COMPUESTOS.find(c => c.f === f));
  const r = t === 'n' ? M.corregirNombre(i, x) : M.corregirFormula(i, x, 'stock');
  if (r.estado !== esp) mal(f + ' «' + x + '» esperaba ' + esp + ' y da ' + r.estado);
  if (v || r.estado !== esp) console.log(' ', f, '«' + x + '»', r.estado, '|', r.tit || '', '|', (r.linea || '').replace(/<[^>]+>/g, ''), (r.notas || []).join(' '));
}
console.log(fallos ? fallos + ' fallos' : 'Todo bien: ' + D.COMPUESTOS.length + ' compuestos y ' + casos.length + ' casos');
process.exit(fallos ? 1 : 0);
