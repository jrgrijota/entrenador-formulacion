// Prueba única en escritorio y móvil con capturas. Uso: node herramientas/capturas.mjs <carpeta-salida>
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import path from 'node:path';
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
// 1. Escritorio: fallo dos veces y «Ver por qué» automático
let p = await nueva(esc);
await p.goto(raiz + '?ej=Fe2O3&sentido=formular&tipo=stock');
await p.waitForTimeout(300);
await p.screenshot({ path: out + '/1-inicio.png' });
await p.keyboard.type('FeO3'); await p.keyboard.press('Enter');
await p.waitForTimeout(200);
await p.screenshot({ path: out + '/2-fallo1.png' });
await p.keyboard.press('Enter'); // intentar otra vez
await p.keyboard.press('Enter');
await p.waitForTimeout(400);
await p.screenshot({ path: out + '/3-fallo2-porque.png' });
for (let i = 0; i < 4; i++) await p.keyboard.press('Backspace');
await p.keyboard.type('Fe2O3'); await p.keyboard.press('Enter');
await p.waitForTimeout(400);
await p.screenshot({ path: out + '/4-acierto.png' });
// 2. Nombrar con tilde olvidada y norma antigua
p = await nueva(esc);
await p.goto(raiz + '?ej=O7Cl2&sentido=nombrar');
await p.waitForTimeout(300);
await p.keyboard.type('heptaóxido de dicloro'); await p.keyboard.press('Enter');
await p.waitForTimeout(300);
await p.screenshot({ path: out + '/5-ambar.png' });
p = await nueva(esc);
await p.goto(raiz + '?ej=PbO2&sentido=nombrar');
await p.waitForTimeout(300);
await p.keyboard.type('oxido de plomo (IV)'); await p.keyboard.press('Enter');
await p.waitForTimeout(300);
await p.getByText('Ver por qué').click();
await p.waitForTimeout(400);
await p.screenshot({ path: out + '/6-nombrar-ok.png' });
// 3. Reto completo (respuestas al azar)
p = await nueva(esc);
await p.goto(raiz + '?modo=reto&sentido=formular');
for (let i = 0; i < 10; i++) { await p.keyboard.type('NaCl'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); await p.keyboard.press('Enter'); await p.waitForTimeout(80); }
await p.waitForTimeout(300);
await p.screenshot({ path: out + '/7-fin-reto.png' });
// 4. Clase
p = await nueva(esc);
await p.goto(raiz + '?modo=clase&ej=PbO2&sentido=nombrar');
await p.waitForTimeout(300);
await p.screenshot({ path: out + '/8-clase-tapado.png' });
await p.click('#c-destapar'); await p.click('#c-reloj'); await p.click('[data-eq="1"][data-d="1"]');
await p.waitForTimeout(1300);
await p.screenshot({ path: out + '/9-clase-destapado.png' });
// 5. Móvil con teclado propio
const movil = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
p = await nueva(movil);
await p.goto(raiz + '?ej=FeS&sentido=formular&tipo=stock');
await p.waitForTimeout(300);
await p.tap('[data-t="Fe"]');
await p.screenshot({ path: out + '/10-movil.png' });
await p.tap('[data-t="S"]'); await p.tap('[data-t="2"]'); await p.tap('#b-principal'); await p.waitForTimeout(200);
await p.tap('#b-principal'); await p.tap('[data-t="borrar"]'); await p.tap('#b-principal'); await p.waitForTimeout(500);
await p.screenshot({ path: out + '/11-movil-porque.png', fullPage: true });
await p.tap('[data-t="tabla"]').catch(() => {});
p = await nueva(movil);
await p.goto(raiz + '?ej=Na2O2&sentido=formular');
await p.tap('[data-t="tabla"]'); await p.waitForTimeout(200);
await p.screenshot({ path: out + '/12-movil-tabla.png' });
console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'Sin errores de consola');
await b.close();
