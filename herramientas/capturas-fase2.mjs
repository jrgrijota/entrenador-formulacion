// Prueba de la fase 2 en escritorio y móvil con capturas. Uso: node herramientas/capturas-fase2.mjs <carpeta-salida>
// Necesita un servidor local en el puerto 8765 (python3 -m http.server 8765).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const raiz = 'http://localhost:8765/index.html';
const out = process.argv[2] || '/tmp/cap';
const b = await chromium.launch();
const errores = [];
async function nueva(opts) {
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  p.on('pageerror', e => errores.push(String(e)));
  return p;
}
const esc = { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 };
const foto = (p, n) => p.screenshot({ path: out + '/' + n + '.png' });
let p = await nueva(esc);
// 1. Sal ácida: fallo dos veces → Ver por qué con escalera y piezas
await p.goto(raiz + '?ej=Ca(HCO3)2&sentido=formular');
await p.waitForTimeout(300);
await p.click('text=Pista'); await p.waitForTimeout(150); await foto(p, '01-pista-pregunta');
await p.keyboard.type('CaHCO3'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.waitForTimeout(1300);
await foto(p, '02-sal-acida-porque');
// 2. Oxoácido nombrado con la forma antigua y Ver por qué
await p.goto(raiz + '?ej=HClO3&sentido=nombrar');
await p.waitForTimeout(300);
await p.keyboard.type('trioxoclorato(V) de hidrógeno'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
await p.click('text=Ver por qué'); await p.waitForTimeout(500);
await foto(p, '03-acido-antiguo-porque');
// 3. Hidróxido: falta paréntesis y solución
await p.goto(raiz + '?ej=Fe(OH)3&sentido=formular&tipo=stock');
await p.waitForTimeout(300);
await p.keyboard.type('FeOH3'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
await p.click('text=Ver la solución'); await p.waitForTimeout(500);
await foto(p, '04-hidroxido-solucion');
// 4. Oxisal acierto con prefijos y curiosidad
await p.goto(raiz + '?ej=Ca3(PO4)2&sentido=nombrar');
await p.waitForTimeout(300);
await p.keyboard.type('bis(fosfato) de tricalcio'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
await p.click('text=Ver por qué'); await p.waitForTimeout(500);
await foto(p, '05-oxisal-acierto');
// 5. Panel de elementos: preset ESO y quitar Ba
await p.click('#el-cambiar'); await p.waitForTimeout(200);
await p.click('[data-p="eso"]'); await p.waitForTimeout(100);
await foto(p, '06-elementos-eso');
await p.click('[data-p="ninguno"]'); await p.click('[data-el="Na"]'); await p.click('[data-el="Cl"]'); await p.waitForTimeout(100);
await foto(p, '07-elementos-poco');
await p.click('[data-p="eso"]'); await p.click('#el-aplicar'); await p.waitForTimeout(300);
await foto(p, '08-tras-aplicar');
// 6. Binarios abiertos en el lateral
await p.click('text=Elegir una a una'); await p.waitForTimeout(200);
await foto(p, '09-binarios-abiertos');
// 7. Hoja
await p.click('.pestanas [data-m="hoja"]'); await p.waitForTimeout(400);
await foto(p, '10-hoja-A');
await p.click('#h-seg [data-v="S"]'); await p.waitForTimeout(200);
await foto(p, '11-hoja-soluciones');
for (let i = 0; i < 5; i++) await p.click('#h-mas');
await p.waitForTimeout(200);
await foto(p, '12-hoja-30');
await p.emulateMedia({ media: 'print' }); await p.pdf({ path: out + '/hoja.pdf', format: 'A4' }); await p.emulateMedia({ media: 'screen' });
// 8. Clase con ternarios destapado
await p.click('.pestanas [data-m="clase"]'); await p.waitForTimeout(300);
await p.click('#c-destapar'); await p.waitForTimeout(300);
await foto(p, '13-clase');
// 9. Reto
await p.click('.pestanas [data-m="reto"]'); await p.waitForTimeout(300);
await foto(p, '14-reto');
// 10. Ajustes
await p.click('#btn-ajustes'); await p.waitForTimeout(200);
await foto(p, '15-ajustes');
// Móvil
const movil = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
p = await nueva(movil);
await p.goto(raiz + '?ej=Fe2(SO4)3&sentido=formular&tipo=stock');
await p.waitForTimeout(400);
await foto(p, '20-movil-teclado');
for (const t of ['Fe', '2', '(', 'S', 'O', '4', ')', '2']) { await p.click('#teclado [data-t="' + t + '"]'); }
await p.click('#b-principal'); await p.waitForTimeout(200);
await p.click('#b-principal'); await p.click('#b-principal'); await p.waitForTimeout(600);
await p.screenshot({ path: out + '/21-movil-porque.png', fullPage: true });
await p.goto(raiz + '?ej=Fe2(SO4)3'); await p.waitForTimeout(300);
await p.click('#el-cambiar'); await p.waitForTimeout(300);
await foto(p, '22-movil-elementos');
console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de consola');
await b.close();
