// Prueba única de la parte de orgánica en escritorio y móvil, con capturas.
// Uso: python3 -m http.server 8765 &  y luego  node herramientas/capturas-organica.mjs <carpeta-salida> [filtro]
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const raiz = 'http://localhost:8765/organica.html';
const out = process.argv[2] || '/tmp/cap', filtro = process.argv[3] || '';
const b = await chromium.launch();
const errores = [];
const ALTO = { viewport: { width: 1366, height: 1500 }, deviceScaleFactor: 1 };
const ESC = { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 };
const MOV = { ...devices['iPhone 13'] };
async function caso(nombre, q, opts, fn) {
  if (filtro && !nombre.includes(filtro)) return;
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') errores.push(nombre + ': ' + m.text()); });
  p.on('pageerror', e => errores.push(nombre + ': ' + e.stack));
  await p.goto(q.startsWith('http') ? q : raiz + q); await p.waitForTimeout(400);
  const foto = async (s, full) => { await p.waitForTimeout(350); await p.screenshot({ path: out + '/' + nombre + (s ? '-' + s : '') + '.png', fullPage: !!full }); };
  try { await fn(p, foto); } catch (e) { errores.push(nombre + ': ' + e.message.split('\n')[0]); await foto('ERROR'); }
  await ctx.close();
}
const pz = (p, x) => p.click('#paleta [data-p="' + x + '"]');
const at = (p, i) => p.click('#lienzo [data-a="' + i + '"]');
const comprobar = p => p.click('#b-principal');
const banda = async p => (await p.textContent('#banda')).replace(/\s+/g, ' ').trim();

// 1. Formular: construir bien 3-metilbutan-2-ol
await caso('1-formular', '?ej=3-metilbutan-2-ol&sentido=formular', ESC, async (p, foto) => {
  await foto('inicio');
  await pz(p, 'C'); await pz(p, 'C'); await pz(p, 'C');
  await at(p, 1); await pz(p, 'O1'); await at(p, 2); await pz(p, 'r1');
  await foto('construida');
  await comprobar(p); await foto('acierto');
  console.log('1 ·', await banda(p));
});
// 2. Carbono con cinco enlaces, al momento
await caso('2-cinco', '?ej=propan-2-ona&sentido=formular', ESC, async (p, foto) => {
  await pz(p, 'C'); await pz(p, 'C'); await at(p, 1); await pz(p, 'O2'); await pz(p, 'r1');
  await foto('');
  console.log('2 ·', await banda(p));
  await pz(p, 'deshacer'); await comprobar(p); console.log('2b ·', await banda(p));
});
// 3. Formular mal dos veces: Ver por qué con las tres vistas
await caso('3-porque', '?ej=3-metilbutan-2-ol&sentido=formular', ALTO, async (p, foto) => {
  await pz(p, 'C'); await pz(p, 'C'); await pz(p, 'C'); await pz(p, 'C');
  await at(p, 1); await pz(p, 'O1'); await at(p, 2); await pz(p, 'r1');
  await comprobar(p); await foto('fallo1'); console.log('3 ·', await banda(p));
  await comprobar(p); await comprobar(p); await foto('semi', true); console.log('3b ·', await banda(p));
  await p.click('#porque [data-v="esq"]'); await foto('esq', true);
  await p.click('#porque [data-v="3d"]'); await foto('3d', true);
});
// 4. Nombrar con la cadena escondida en una rama: error de cadena
await caso('4-nombrar', '?ej=3-metilpentan-2-ol&sentido=nombrar&trampa=1', ALTO, async (p, foto) => {
  await foto('inicio');
  await p.keyboard.type('3-etilbutan-2-ol'); await comprobar(p); await foto('fallo1'); console.log('4 ·', await banda(p));
  await p.click('#b-principal'); await p.fill('#entrada', '2-etilbutan-3-ol'); await comprobar(p); await foto('porque', true); console.log('4b ·', await banda(p));
});
// 5. Norma antigua en ámbar y nombre vulgar admitido
await caso('5-ambar', '?ej=butan-2-ona&sentido=nombrar', ESC, async (p, foto) => {
  await p.keyboard.type('butanona'); await comprobar(p); await foto(''); console.log('5 ·', await banda(p));
});
await caso('5b-vulgar', '?ej=propan-2-ona&sentido=nombrar', ESC, async (p, foto) => {
  await p.keyboard.type('acetona'); await comprobar(p); await foto(''); console.log('5b ·', await banda(p));
});
// 6. Bachillerato: benceno, esquemática y 3D
await caso('6-benceno', '?ej=metilbenceno&sentido=formular&curso=1bach', ESC, async (p, foto) => {
  await pz(p, 'anillo'); await foto('anillo'); await at(p, 0); await pz(p, 'r1'); await foto('construida');
  await comprobar(p); console.log('6 ·', await banda(p)); await foto('acierto');
});
await caso('6b-esq', '?ej=' + encodeURIComponent('ácido 2-hidroxipropanoico') + '&sentido=nombrar&curso=2bach&vista=esq', ESC, async (p, foto) => {
  await p.keyboard.type('acido 2-hidroxipropanoico'); await comprobar(p); await foto('tilde'); console.log('6b ·', await banda(p));
});
await caso('6c-ester', '?ej=' + encodeURIComponent('etanoato de etilo') + '&sentido=formular&curso=1bach', ESC, async (p, foto) => {
  await pz(p, 'C'); await pz(p, 'O2'); await pz(p, 'Op'); await pz(p, 'C');
  await foto('construida'); await comprobar(p); console.log('6c ·', await banda(p));
});
// 6d. Ciclos: construir, nombrar con error de numeración, vistas y solución
await caso('6d-ciclo', '?ej=1,2-dimetilciclohexano&sentido=formular&familias=ciclos', ESC, async (p, foto) => {
  await pz(p, 'c6'); await at(p, 0); await pz(p, 'r1'); await at(p, 2); await pz(p, 'r1'); await foto('mal');
  await comprobar(p); console.log('6d ·', await banda(p));
  await p.click('#acciones button:has-text("Ver la solución")'); await foto('solucion');
});
await caso('6e-ciclo-gem', '?ej=1,1-dimetilciclopentano&sentido=formular&familias=ciclos', ESC, async (p, foto) => {
  await pz(p, 'c5'); await at(p, 0); await pz(p, 'r1'); await at(p, 0); await pz(p, 'r1'); await foto('');
  await comprobar(p); console.log('6e ·', await banda(p));
});
await caso('6f-ciclo-ona', '?ej=3-metilciclohexan-1-ona&sentido=formular&familias=ciclos', ESC, async (p, foto) => {
  await pz(p, 'c6'); await at(p, 0); await pz(p, 'O2'); await at(p, 2); await pz(p, 'r1'); await foto('');
  await comprobar(p); console.log('6f ·', await banda(p));
});
await caso('6g-ciclo-nombrar', '?ej=2-metilciclohexan-1-ol&sentido=nombrar&familias=ciclos', ALTO, async (p, foto) => {
  await p.keyboard.type('6-metilciclohexanol'); await comprobar(p); console.log('6g ·', await banda(p)); await foto('semi');
  await p.click('#porque [data-v="esq"]'); await foto('esq'); await p.click('#porque [data-v="3d"]'); await foto('3d');
});
await caso('6h-ciclo-eno', '?ej=3-metilciclohex-1-eno&sentido=nombrar&familias=ciclos&vista=esq', ESC, async (p, foto) => {
  await p.keyboard.type('3-metilciclohexeno'); await comprobar(p); console.log('6h ·', await banda(p)); await foto('');
});
await caso('6i-ciclopropano', '?ej=1,1-dimetilciclopropano&sentido=nombrar&familias=todas', ESC, async (p, foto) => { await foto(''); });
// 7. Ver la solución y pista
await caso('7-solucion', '?ej=pent-1-en-3-ino&sentido=formular', ESC, async (p, foto) => {
  await p.click('#acciones button:has-text("Pista")'); console.log('7 ·', await banda(p)); await foto('pista');
  await pz(p, 'C'); await comprobar(p); await p.click('#acciones button:has-text("Ver la solución")'); await foto('solucion', true); console.log('7b ·', await banda(p));
});
// 8. Reto, clase y ajustes
await caso('8-reto', '?modo=reto', ESC, async (p, foto) => { await foto('inicio'); const b1 = await p.$('#acciones button'); if (b1) await b1.click(); await foto('jugando'); });
await caso('8a-reto-fin', '?modo=reto&sentido=nombrar', ESC, async (p, foto) => {
  for (let i = 0; i < 10; i++) { await p.fill('#entrada', 'metano'); await comprobar(p); await p.click('#b-principal'); }
  await foto('');
});
await caso('8b-clase', '?modo=clase&curso=1bach', ESC, async (p, foto) => { await foto('tapado'); await p.click('#c-destapar'); await foto('destapado'); await p.click('#c-siguiente'); await foto('siguiente'); });
await caso('8c-ajustes', '', ESC, async (p, foto) => { await p.click('#btn-ajustes'); await foto(''); await p.click('#aj-h'); await p.keyboard.press('Escape'); await foto('sin-h'); await p.click('#btn-rama'); await foto('selector'); });
// 9. Móvil
await caso('9-movil-formular', '?ej=3-metilbutan-2-ol&sentido=formular', MOV, async (p, foto) => {
  await foto('inicio', true);
  await pz(p, 'C'); await pz(p, 'C'); await pz(p, 'C'); await pz(p, 'C'); await at(p, 1); await pz(p, 'O1'); await at(p, 2); await pz(p, 'r1');
  await comprobar(p); await comprobar(p); await comprobar(p); await foto('porque', true);
  await p.click('#porque [data-v="3d"]'); await foto('3d', true);
});
await caso('9b-movil-nombrar', '?ej=3-metilpentan-2-ol&sentido=nombrar&trampa=1&curso=1bach', MOV, async (p, foto) => {
  await foto('inicio', true); await p.fill('#entrada', '3-metilpentan-2-ol'); await comprobar(p); await foto('acierto', true); console.log('9b ·', await banda(p));
});
await caso('9c-movil-larga', '?ej=' + encodeURIComponent('2,2,4-trimetilpentano') + '&sentido=formular', MOV, async (p, foto) => {
  await p.click('#acciones button:has-text("Pista")'); await pz(p, 'C'); await comprobar(p); await p.click('#acciones button:has-text("Ver la solución")'); await foto('', true);
});
await caso('9d-movil-clase', '?modo=clase', MOV, async (p, foto) => { await foto('', true); });
// 9e. Hoja imprimible: misma hoja con el mismo código, y PDF de 4 páginas A4
await caso('11-hoja', '?modo=hoja&codigo=K7M2&familias=todas&esq=1&n=30', ESC, async (p, foto) => {
  await foto('');
  const lista = () => p.evaluate(() => JSON.stringify(window.ORG_HOJA.generar().huecos.map(h => h.A.I.n + '/' + h.B.I.n)));
  const a = await lista(); await p.reload(); await p.waitForTimeout(300);
  if (a !== await lista()) errores.push('11-hoja: el código no reproduce la hoja');
  if (new Set(JSON.parse(a).join('/').split('/')).size !== 60) errores.push('11-hoja: hay moléculas repetidas');
  const pdf = await p.pdf({ preferCSSPageSize: true });
  const n = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  if (n !== 4) errores.push('11-hoja: el PDF tiene ' + n + ' páginas y deberían ser 4');
  await p.click('#h-seg [data-v="S"]'); await foto('soluciones');
  await p.click('#h-ab'); await p.click('#h-dado'); await foto('sin-ab');
  await p.click('.pestanas [data-m="practicar"]'); await foto('vuelta');
});
// 10. La parte de inorgánica sigue igual y lleva el selector
await caso('10-inorganica', 'http://localhost:8765/index.html', ESC, async (p, foto) => { await p.click('#btn-rama'); await foto(''); });
console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores');
await b.close();
