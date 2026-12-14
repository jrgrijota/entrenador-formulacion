// Comprueba el motor de orgánica: cada nombre de la lista se lee, se convierte en molécula y se vuelve a nombrar.
// Uso: node herramientas/probar-organica.js [-v]
const Q = require('../js/org-quimica.js');
const v = process.argv.includes('-v');
// [nombre correcto]: debe leerse y volver a salir igual
const BIEN = `ciclopropano|ciclohexano|metilciclohexano|1,1-dimetilciclopentano|1,2-dimetilciclohexano|1-etil-2-metilciclohexano|1,3-diclorociclobutano|ciclohexeno|3-metilciclohex-1-eno|ciclohexanol|2-metilciclohexan-1-ol|ciclopentanona|3-metilciclohexan-1-ona|metano|etano|propano|butano|2-metilpropano|2-metilbutano|2,2-dimetilpropano|3-metilpentano|2,3-dimetilbutano|3-etilpentano|3-etil-2-metilpentano|2,2,4-trimetilpentano|4-etil-2-metilhexano|3-etil-2,4-dimetilpentano
eteno|prop-1-eno|but-1-eno|but-2-eno|2-metilprop-1-eno|2-metilbut-2-eno|buta-1,3-dieno|penta-1,4-dieno|3-metilbut-1-eno|hexa-1,3,5-trieno|2-metilbuta-1,3-dieno
etino|prop-1-ino|but-1-ino|but-2-ino|3-metilbut-1-ino|pent-1-en-4-ino|hexa-1,5-diino|pent-3-en-1-ino
metanol|etanol|propan-1-ol|propan-2-ol|butan-2-ol|2-metilpropan-2-ol|3-metilbutan-2-ol|3-metilpentan-2-ol|etano-1,2-diol|propano-1,2,3-triol|but-3-en-2-ol|prop-2-en-1-ol|but-2-eno-1,4-diol|4-metilpentan-2-ol
metanal|etanal|propanal|2-metilpropanal|butanal|but-2-enal|butanodial|3-metilbutanal|pentanodial
propan-2-ona|butan-2-ona|pentan-2-ona|pentan-3-ona|3-metilbutan-2-ona|but-3-en-2-ona|pentano-2,4-diona|4-metilpentan-2-ona
ácido metanoico|ácido etanoico|ácido propanoico|ácido 2-metilpropanoico|ácido but-2-enoico|ácido propanodioico|ácido butanodioico|ácido 3-metilbutanoico
clorometano|cloroetano|1,2-dicloroetano|1,1-dicloroetano|2-bromopropano|triclorometano|2-cloro-2-metilpropano|1-bromo-2-cloroetano|2-bromo-1-cloropropano|cloroeteno|3-cloroprop-1-eno|2-cloro-3-metilbutano|1-yodopropano|diclorometano|tetraclorometano
metoximetano|metoxietano|etoxietano|1-metoxipropano|2-metoxipropano|1-etoxipropano|2-metil-2-metoxipropano
metanoato de metilo|etanoato de metilo|etanoato de etilo|propanoato de metilo|metanoato de etilo|2-metilpropanoato de etilo|butanoato de propilo|but-2-enoato de metilo
metanamina|etanamina|propan-1-amina|propan-2-amina|N-metilmetanamina|N,N-dimetilmetanamina|N-metiletanamina|N-etil-N-metilpropan-1-amina|N,N-dietiletanamina|butan-2-amina
metanamida|etanamida|propanamida|N-metiletanamida|N,N-dimetilmetanamida|2-metilpropanamida|N-etilpropanamida
etanonitrilo|propanonitrilo|butanonitrilo|2-metilpropanonitrilo|butanodinitrilo
benceno|metilbenceno|etilbenceno|1,2-dimetilbenceno|1,3-dimetilbenceno|1,4-dimetilbenceno|clorobenceno|1,2-diclorobenceno|1-cloro-2-metilbenceno|1-etil-3-metilbenceno|1,3,5-trimetilbenceno|1,2,4-trimetilbenceno|fenol|2-metilfenol|4-clorofenol|anilina|benzaldehído|ácido benzoico|ácido 4-metilbenzoico|ácido 2-hidroxibenzoico|1-bromo-4-clorobenceno|propilbenceno
ácido 2-hidroxipropanoico|ácido 3-oxobutanoico|ácido 2-aminopropanoico|4-hidroxibutan-2-ona|3-oxobutanal|2-aminoetan-1-ol|3-hidroxipropanal|ácido 2-cloroetanoico|ácido 4-oxobutanoico|3-hidroxibutanal|ácido 2-amino-3-hidroxipropanoico|4-hidroxipentan-2-ona|3-aminopropan-1-ol|ácido 3-hidroxibutanoico|3-hidroxipropanonitrilo|1-cloropropan-2-ol|ácido aminoetanoico`.split(/[|\n]/);
// [nombre mal formado o antiguo, nombre correcto de esa molécula]
const OTROS = [['2-metilciclohexanol', '2-metilciclohexan-1-ol'], ['3-metilciclohexeno', '3-metilciclohex-1-eno'], ['1,6-dimetilciclohexano', '1,2-dimetilciclohexano'], ['3-metilciclohexanona', '3-metilciclohexan-1-ona'], ['2-etilbutan-3-ol', '3-metilpentan-2-ol'], ['3-metil-2-butanol', '3-metilbutan-2-ol'], ['butanona', 'butan-2-ona'], ['acetona', 'propan-2-ona'], ['1,3-butadieno', 'buta-1,3-dieno'],
  ['2-buteno', 'but-2-eno'], ['3-buten-2-ol', 'but-3-en-2-ol'], ['etil metil éter', 'metoxietano'], ['dietil éter', 'etoxietano'], ['trimetilamina', 'N,N-dimetilmetanamina'], ['etilmetilamina', 'N-metiletanamina'],
  ['o-diclorobenceno', '1,2-diclorobenceno'], ['p-xileno', '1,4-dimetilbenceno'], ['tolueno', 'metilbenceno'], ['ácido acético', 'ácido etanoico'], ['acetato de etilo', 'etanoato de etilo'], ['cianuro de etilo', 'propanonitrilo'],
  ['4-metilpentano', '2-metilpentano'], ['2-etilpropano', '2-metilbutano'], ['3-metil-2-etilpentano', '3,4-dimetilhexano'], ['pent-4-en-1-ino', 'pent-1-en-4-ino'], ['metilpropano', '2-metilpropano'], ['propeno', 'prop-1-eno'],
  ['1,2-etanodiol', 'etano-1,2-diol'], ['2,4-pentanodiona', 'pentano-2,4-diona'], ['propilamina', 'propan-1-amina'], ['glicerina', 'propano-1,2,3-triol'], ['1-metiletanol', 'propan-2-ol'], ['3-clorobutano', '2-clorobutano'],
  ['2-metil-3-butino', '3-metilbut-1-ino'], ['1-hidroxipropan-2-ona', '1-hidroxipropan-2-ona'], ['ácido 2-oxopropanoico', 'ácido 2-oxopropanoico'], ['3-metilobutan-2-ol', '3-metilbutan-2-ol']];
const MAL = ['cicloheptano', '1,7-dimetilciclohexano', 'butan-5-ol', 'pent-2-en-2-ona', '2,3-metilbutano', 'ácido butanol', 'butan-1-ona', 'propanoato', 'xyz', '2-dimetilpropano', 'pentanoico'];
let fallos = 0;
for (const n of BIEN) {
  const r = Q.interpretar(n);
  if (r.error || !r.unico) { console.log('✗ no leo:', n, r.error || '(ambiguo)'); fallos++; continue; }
  const nm = Q.nombrar(r.cands[0].mol);
  if (!nm.verdes || nm.verdes.indexOf(n) < 0) { console.log('✗', n, '→', nm.nombre || nm.error, nm.verdes || ''); fallos++; }
  else if (v) console.log('✓', n, nm.antiguas.length ? '(antiguo: ' + nm.antiguas + ')' : '', nm.difiere ? '⚠ difiere 2013/antigua' : '');
}
for (const [a, b] of OTROS) {
  const r = Q.interpretar(a);
  if (r.error) { console.log('✗ no leo:', a, r.error); fallos++; continue; }
  const nm = Q.nombrar(r.cands[0].mol);
  if (nm.nombre !== b) { console.log('✗', a, '→', nm.nombre || nm.error, '(esperaba ' + b + ')'); fallos++; }
  else if (v) { const c = Q.corregirNombre({ mol: r.cands[0].mol, nm }, a); console.log('✓', a, '→', b, '·', c.estado, c.tit || '', (c.linea || (c.notas || []).join(' ')).replace(/<[^>]+>/g, '')); }
}
for (const n of MAL) { const r = Q.interpretar(n); if (!r.error) { console.log('✗ debería fallar:', n); fallos++; } else if (v) console.log('✓ rechaza', n, '·', r.error); }
console.log(fallos ? fallos + ' fallos' : 'Motor de orgánica: todo bien (' + (BIEN.length + OTROS.length + MAL.length) + ' nombres)');
process.exit(fallos ? 1 : 0);
