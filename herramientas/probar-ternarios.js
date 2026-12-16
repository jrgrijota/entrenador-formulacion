// Comprueba el motor de ternarios: cada nombre generado vuelve a su fórmula y cada fórmula se da por buena.
// Uso: node herramientas/probar-ternarios.js [-v]
global.window = undefined;
require('../js/datos.js'); require('../js/datos-ternarios.js'); require('../js/lengua.js'); require('../js/motor.js'); require('../js/motor-ternarios.js');
const T = globalThis.MOTOR_T, D = globalThis.DATOS;
let fallos = 0; const v = process.argv.includes('-v');
function mal(m) { fallos++; console.log('FALLO', m); }
const vistos = {};
for (const c of D.TERNARIOS) {
  if (vistos[c.f]) mal('repetido ' + c.f); vistos[c.f] = 1;
  const i = T.analizar(c);
  if (i.tipo !== 'acido' && D.ELEMENTOS[i.cat].ox.indexOf(i.q) < 0) mal(c.f + ' q=' + i.q + ' no está en la lista de ' + i.cat);
  if (i.tipo !== 'acido' && !D.ELEMENTOS[i.cat].metal) mal(c.f + ' el catión no es metal');
  if (T.canon(T.leer(c.f).items) !== c.f) mal(c.f + ' no es canónica');
  const r = T.corregirFormula(i, c.f, 'stock'); if (r.estado !== 'ok') mal(c.f + ' fórmula no aceptada');
  for (const n of i.nombres) {
    const k = T.corregirNombre(i, n.n);
    if (!k || k.estado !== 'ok' || (k.notas && k.notas.length && !/\d\+\)/.test(n.n)) || !n.nom.every(x => (k.noms || []).indexOf(x) >= 0)) mal(c.f + ' nombre «' + n.n + '» → ' + JSON.stringify(k));
  }
  if (v) console.log(c.f.padEnd(11), i.nombres.map(n => n.t + ': ' + n.n).join(' | '));
}
const casos = [
  // fórmulas
  ['Ca(HCO3)2', 'f', 'CaHCO3', 'bad', 'Las cargas no suman cero'],
  ['Ca(HCO3)2', 'f', 'CaH2C2O6', 'bad', 'El grupo va junto'],
  ['Ca(OH)2', 'f', 'CaOH2', 'bad', 'Faltan los paréntesis'],
  ['Ca(OH)2', 'f', 'Ca(HO)2', 'bad', 'El grupo hidróxido se escribe OH'],
  ['Ca(OH)2', 'f', 'Ca(OH)₂', 'ok'],
  ['KOH', 'f', 'K(OH)', 'amb', 'Sobran los paréntesis'],
  ['Fe2(SO4)3', 'f', 'Fe(SO4)', 'bad', 'Esa es de otro número de oxidación'],
  ['Fe2(SO4)3', 'f', 'Fe3(SO4)2', 'bad', 'Las cargas no suman cero'],
  ['Fe2(SO4)3', 'f', 'Fe2(SO3)3', 'bad', 'Ese anión es otro'],
  ['Fe2(SO4)3', 'f', 'Fe2SO43', 'bad', 'Faltan los paréntesis'],
  ['Fe2(SO4)3', 'f', '(SO4)3Fe2', 'bad', 'El orden no es ese'],
  ['Fe2(SO4)3', 'f', 'Fe2(SO4', 'bad', 'Revisa los paréntesis'],
  ['CaSO4', 'f', 'Ca2(SO4)2', 'bad', 'Casi: falta simplificar'],
  ['Na2SO4', 'f', 'H2SO4', 'bad', 'Esa es la fórmula del ácido'],
  ['NaHCO3', 'f', 'NaCO3', 'bad', 'Ese anión es otro'],
  ['H2SO4', 'f', 'H2SO3', 'bad', 'Ese es otro ácido'],
  ['H2SO4', 'f', 'HSO4', 'bad', 'Ese ácido no existe'],
  ['H2SO4', 'f', 'SO4H2', 'bad', 'El orden no es ese'],
  ['HClO', 'f', 'HOCl', 'ok'],
  ['HNO3', 'f', 'H(NO3)', 'amb'],
  ['H3PO4', 'f', 'H3PO4', 'ok'],
  ['Na2O', 'f', 'Na2O', 'skip'],
  // nombres
  ['Fe2(SO4)3', 'n', 'sulfato de hierro(III)', 'ok'],
  ['Fe2(SO4)3', 'n', 'sulfato de hierro (III)', 'ok'],
  ['Fe2(SO4)3', 'n', 'tris(sulfato) de dihierro', 'ok'],
  ['Fe2(SO4)3', 'n', 'tris(tetraoxidosulfato) de dihierro', 'ok'],
  ['Fe2(SO4)3', 'n', 'trisulfato de dihierro', 'amb'],
  ['Fe2(SO4)3', 'n', 'sulfato de hierro(II)', 'bad'],
  ['Fe2(SO4)3', 'n', 'sulfato férrico', 'bad'],
  ['Fe2(SO4)3', 'n', 'sulfato de hierro', 'bad'],
  ['Fe2(SO4)3', 'n', 'tetraoxosulfato(VI) de hierro(III)', 'amb'],
  ['Ca(OH)2', 'n', 'hidroxido de calcio', 'ok'],
  ['Ca(OH)2', 'n', 'dihidróxido de calcio', 'ok'],
  ['Fe(OH)3', 'n', 'hidróxido de hierro(III)', 'ok'],
  ['Fe(OH)3', 'n', 'hidróxido de hierro(3+)', 'ok'],
  ['Fe(OH)3', 'n', 'hidróxido de hierro(3)', 'bad', '¿Número de oxidación o carga?'],
  ['Fe2(SO4)3', 'n', 'sulfato de hierro(3+)', 'ok'],
  ['Fe2(SO4)3', 'n', 'sulfato de hierro(+3)', 'bad', 'El signo va detrás'],
  ['Fe2(SO4)3', 'n', 'sulfato de hierro(2+)', 'bad'],
  ['FeSO4', 'n', 'sulfato de hierro(2+)', 'ok'],
  ['Hg(NO3)2', 'n', 'nitrato de mercurio(2+)', 'ok'],
  ['NaNO3', 'n', 'nitrato de sodio(1+)', 'ok'],
  ['Fe(OH)3', 'n', 'trihidróxido de hierro', 'ok'],
  ['NaHCO3', 'n', 'hidrogenocarbonato de sodio', 'ok'],
  ['NaHCO3', 'n', 'hidrógeno carbonato de sodio', 'ok'],
  ['NaHCO3', 'n', 'bicarbonato de sodio', 'amb'],
  ['NaHCO3', 'n', 'carbonato ácido de sodio', 'amb'],
  ['NaHCO3', 'n', 'hidrogeno(trioxidocarbonato) de sodio', 'ok'],
  ['NaHCO3', 'n', 'carbonato de sodio', 'bad'],
  ['KH2PO4', 'n', 'dihidrogenofosfato de potasio', 'ok'],
  ['KH2PO4', 'n', 'hidrogenofosfato de potasio', 'bad'],
  ['NaHS', 'n', 'hidrogenosulfuro de sodio', 'ok'],
  ['NaHS', 'n', 'sulfuro de sodio', 'bad'],
  ['H2SO4', 'n', 'ácido sulfúrico', 'ok'],
  ['H2SO4', 'n', 'acido sulfurico', 'ok'],
  ['H2SO4', 'n', 'dihidrogeno(tetraoxidosulfato)', 'ok'],
  ['H2SO4', 'n', 'dihidrógeno (tetraoxidosulfato)', 'ok'],
  ['H2SO4', 'n', 'tetraoxosulfato(VI) de hidrógeno', 'amb'],
  ['H2SO4', 'n', 'ácido sulfuroso', 'bad'],
  ['H3PO4', 'n', 'ácido ortofosfórico', 'amb'],
  ['HIO4', 'n', 'ácido periódico', 'ok'],
  ['HClO', 'n', 'hidrogeno(oxidoclorato)', 'ok'],
  ['HClO', 'n', 'ácido clorhídrico', 'bad'],
  ['Ca3(PO4)2', 'n', 'bis(fosfato) de tricalcio', 'ok'],
  ['Ca3(PO4)2', 'n', 'fosfato de calcio', 'ok'],
  ['Cu(NO3)2', 'n', 'nitrato de cobre(II)', 'ok'],
  ['Cu(NO3)2', 'n', 'nitrito de cobre(II)', 'bad'],
  ['NaClO', 'n', 'hipoclorito de sodio', 'ok'],
  ['NaClO', 'n', 'clorito de sodio', 'bad'],
  // nomenclatura de adición y de hidrógeno (seleccionables)
  ['H2SO4', 'n', 'dihidroxidodioxidoazufre', 'ok'],
  ['H2SO4', 'n', 'dioxidodihidroxidoazufre', 'bad', 'Primero el hidroxido'],
  ['H2SO4', 'n', 'dihidroxidotrioxidoazufre', 'bad', 'Ese nombre es de otro compuesto'],
  ['HNO3', 'n', 'hidroxidodioxidonitrógeno', 'ok'],
  ['HNO3', 'n', 'hidroxidodioxidonitrogeno', 'ok', null, 'Ojo con las tildes'],
  ['HNO2', 'n', 'hidroxidooxidonitrógeno', 'ok'],
  ['HNO3', 'n', 'hidroxidooxidonitrógeno', 'bad'],
  ['H3PO4', 'n', 'trihidroxidooxidofósforo', 'ok'],
  ['H2CO3', 'n', 'dihidroxidooxidocarbono', 'ok'],
  ['HClO', 'n', 'hidroxidocloro', 'ok'],
  ['HClO4', 'n', 'hidroxidotrioxidocloro', 'ok'],
  ['HIO3', 'n', 'hidroxidodioxidoyodo', 'ok'],
  ['Fe2(SO4)3', 'n', 'tetraoxidosulfato(2−) de hierro(3+)', 'ok'],
  ['Fe2(SO4)3', 'n', 'tetraoxidosulfato(2-) de hierro(3+)', 'ok'],
  ['Fe2(SO4)3', 'n', 'tetraoxidosulfato(3−) de hierro(3+)', 'bad', 'Revisa la carga del anión'],
  ['Fe2(SO4)3', 'n', 'tetraoxidosulfato de hierro(3+)', 'ok'],
  ['Fe2(SO4)3', 'n', 'sulfato(2−) de hierro(3+)', 'ok'],
  ['Fe2(SO4)3', 'n', 'sulfato de hierro(3−)', 'bad', 'El metal es el catión'],
  ['FeSO4', 'n', 'tetraoxidosulfato de hierro(2+)', 'ok'],
  ['NaNO3', 'n', 'trioxidonitrato de sodio', 'ok'],
  ['Na2SO4', 'n', 'tetraoxidosulfato de disodio', 'ok'],
  ['Na2SO4', 'n', 'tetraoxidosulfato de sodio', 'ok'],
  ['NaHCO3', 'n', 'hidroxidodioxidocarbonato de sodio', 'ok'],
  ['NaHCO3', 'n', 'hidroxidodioxidocarbonato(1−) de sodio', 'ok'],
  ['Ca(HCO3)2', 'n', 'bis[hidrogeno(trioxidocarbonato)] de calcio', 'ok'],
  ['Ca(HCO3)2', 'n', 'bis(hidrogeno(trioxidocarbonato)) de calcio', 'ok'],
  ['Ca(HCO3)2', 'n', 'bis(hidroxidodioxidocarbonato) de calcio', 'ok'],
  ['NaH2PO4', 'n', 'dihidroxidodioxidofosfato de sodio', 'ok'],
  ['Na2HPO4', 'n', 'hidrogeno(tetraoxidofosfato) de disodio', 'ok'],
  ['Na2HPO4', 'n', 'hidroxidotrioxidofosfato de disodio', 'ok'],
  ['H2SO4', 'f:adicion', 'H2SO3', 'bad', 'Los prefijos dicen cuántos hay'],
  ['HNO3', 'f:adicion', 'HNO3', 'ok'],
  ['Fe2(SO4)3', 'f:carga', 'FeSO4', 'bad', 'Esa es de otro número de oxidación'],
];
for (const [f, t, x, esp, tit, nota] of casos) {
  if (esp === 'skip') continue;
  const i = T.analizar(D.TERNARIOS.find(c => c.f === f));
  const r = t === 'n' ? T.corregirNombre(i, x) : T.corregirFormula(i, x, t.split(':')[1] || 'stock');
  if (nota && !(r.notas || []).some(n => n.indexOf(nota) === 0)) mal(f + ' «' + x + '» esperaba la nota «' + nota + '» y da ' + JSON.stringify(r.notas));
  if (r.estado !== esp || (tit && r.tit !== tit)) mal(f + ' «' + x + '» esperaba ' + esp + (tit ? ' / ' + tit : '') + ' y da ' + r.estado + ' / ' + r.tit);
  if (v || r.estado !== esp) console.log(' ', f, '«' + x + '»', r.estado, '|', r.tit || '', '|', (r.linea || '').replace(/<[^>]+>/g, ''), (r.notas || []).join(' '));
}
const fam = {}; D.TERNARIOS.forEach(c => fam[c.fam] = (fam[c.fam] || 0) + 1);
console.log(fallos ? fallos + ' fallos' : 'Todo bien: ' + D.TERNARIOS.length + ' ternarios ' + JSON.stringify(fam) + ' y ' + casos.length + ' casos');
process.exit(fallos ? 1 : 0);
