// Versiones nuevas en la app instalada (móvil): llegan solas sin cerrar la app del todo.
//   node pruebas/actualizacion-e2e.js
// Copia docs/ a una carpeta temporal, la sirve en el puerto 8772 y «publica» versiones nuevas cambiando la copia
// mientras la app sigue abierta, como un móvil que nunca la cierra del todo (queda en «recientes»).
const { chromium, devices } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const PUERTO = 8772, URL = `http://localhost:${PUERTO}/`;
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 300) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'dojo-actualizacion-'));
fs.cpSync(path.join(__dirname, '..', 'docs'), raiz, { recursive: true });
/* Publica la versión «n» como lo haría construir.py: otra huella en sw.js (otra caché) y en la página, y una marca
   en index.html para saber qué versión se ve */
const huella = n => n.toString(16).padStart(10, '0');
function publica(n) {
  const sw = path.join(raiz, 'sw.js'), idx = path.join(raiz, 'index.html');
  fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/const VERSION = '([^-']+)-[^']*';/, `const VERSION = '$1-${huella(n)}';`));
  const html = fs.readFileSync(idx, 'utf8').replace(/<meta name="prueba-version" content="\d+">/, '')
    .replace(/<meta name="dojo-compilacion" content="[^"]*">/, `<meta name="dojo-compilacion" content="${huella(n)}">`);
  fs.writeFileSync(idx, html.replace('<head>', `<head><meta name="prueba-version" content="${n}">`));
}
publica(1);
const servidor = spawn('python3', ['-m', 'http.server', String(PUERTO)], { cwd: raiz, stdio: 'ignore' });

(async () => {
  await pausa(800);
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 5'] });
  await ctx.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); } catch (e) {} });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', e => errores.push('pageerror: ' + e.message));
  const version = () => p.evaluate(() => { const m = document.querySelector('meta[name="prueba-version"]'); return m ? m.content : null; });
  async function esperaVersion(n, ms = 30000) {
    const fin = Date.now() + ms;
    while (Date.now() < fin) { try { if (await version() === String(n)) return true; } catch (e) { /* recargando */ } await pausa(200); }
    return false;
  }
  /* La app «se va a segundo plano» o «vuelve» (como al cambiar de app en el móvil) */
  const visibilidad = estado => p.evaluate(v => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => v === 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  }, estado);
  const toca = () => p.locator('.cabecera').first().click({ position: { x: 5, y: 5 } }).catch(() => {});
  /* Llega una versión nueva mientras se usa la app: se descarga y queda en espera (el aviso) */
  async function llegaVersionNueva() {
    await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
    await p.waitForSelector('#actualizacion:not([hidden])', { timeout: 30000 });
  }

  console.log('1. Primera visita: la app queda guardada en el móvil');
  await p.goto(URL); await p.waitForSelector('#v-hoy *', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 });
  ok('la versión 1 la sirve el service worker', await version() === '1' && await p.evaluate(() => !!navigator.serviceWorker.controller));

  console.log('2. Se publica una versión nueva con la app abierta y en uso');
  await toca(); publica(2); await llegaVersionNueva();
  ok('sale el aviso de versión nueva y no recarga mientras la usas', /versión nueva/.test(await p.locator('#actualizacion').innerText()) && await version() === '1', await p.locator('#actualizacion').innerText());
  await visibilidad('hidden');
  ok('al salir de la app se pone sola la versión nueva', await esperaVersion(2));
  ok('ya no queda el aviso', await p.locator('#actualizacion').isHidden());

  console.log('3. Se reabre la app con una versión ya descargada');
  await toca(); publica(3); await llegaVersionNueva();
  await p.reload();   // reabrir la app: en el móvil no se cierra del todo, así que la versión nueva seguía en espera
  ok('al abrir la app se pone sola, sin tocar nada', await esperaVersion(3));
  { const marca = await p.evaluate(() => (window.__marca = 1)); await pausa(3000); ok('una sola recarga, sin bucles', await p.evaluate(() => window.__marca).catch(() => null) === marca); }

  console.log('3b. Vuelve a la app tras un rato fuera y la versión nueva llega después');
  await toca(); await visibilidad('hidden');
  await p.evaluate(() => { const ahora = Date.now(); Date.now = () => ahora + 6 * 60e3; });   // seis minutos después
  publica(7); await visibilidad('visible');
  ok('se pone sola al volver, sin esperar a la siguiente salida', await esperaVersion(7));

  console.log('4. Nunca a mitad de un examen');
  await toca(); publica(4); await llegaVersionNueva();
  await p.evaluate(() => localStorage.setItem('dojo-examen-en-curso', JSON.stringify({ nivel: 'prueba', dueno: 'local', total: 0, inicio: Date.now() })));
  await visibilidad('hidden'); await pausa(4000);
  ok('con un examen a medias no recarga al salir', await version() === '7');
  await visibilidad('visible');
  ok('el aviso sigue a la vista con su botón', await p.locator('#actualizacion button', { hasText: 'Actualizar ahora' }).isVisible());
  await p.evaluate(() => localStorage.removeItem('dojo-examen-en-curso'));
  await visibilidad('hidden');
  ok('terminado el examen, se pone al salir de la app', await esperaVersion(4));

  console.log('4b. Nunca con un programa de Proyectos ejecutándose (esperando un dato)');
  await p.goto(URL + '#lab'); await p.waitForSelector('#v-lab .chips');
  await p.locator('#v-lab .chip-proyectos').click(); await p.waitForSelector('.plantillas-ide', { timeout: 20000 });
  await p.locator('.plantilla-ide', { hasText: 'Python' }).click();
  await p.locator('.dialogo-ide input').fill('Saludo'); await p.locator('.dialogo-ide button[type=submit]').click();
  await p.waitForSelector('.cm-editor', { timeout: 20000 });
  await p.locator('#ide-ejecutar').click(); await p.waitForSelector('.ide-panel input.campo.mono', { timeout: 15000 });
  publica(9); await llegaVersionNueva();
  await visibilidad('hidden'); await pausa(4000);
  ok('con un programa de Proyectos esperando un dato no recarga al salir', await version() === '4');
  await visibilidad('visible');
  await p.locator('#actualizacion button', { hasText: 'Actualizar ahora' }).click(); await pausa(1500);
  ok('«Actualizar ahora» tampoco lo corta y explica por qué', await version() === '4' && /Termina primero/.test(await p.locator('#aviso').innerText()));
  await p.locator('.ide-panel input.campo.mono').fill('Ana'); await p.keyboard.press('Enter');
  const finPrograma = Date.now() + 10000;
  while (Date.now() < finPrograma && !/Hola, Ana/.test(await p.locator('.ide-consola').innerText())) await pausa(200);
  ok('el programa terminó con su dato', /Hola, Ana/.test(await p.locator('.ide-consola').innerText()));
  await visibilidad('hidden');
  ok('terminado el programa, se pone al salir de la app', await esperaVersion(9));

  console.log('4c. Algo empieza entre pedir la versión nueva y recargar');
  await p.goto(URL + '#hoy'); await p.waitForSelector('#v-hoy *', { state: 'attached' });
  await toca(); publica(10); await llegaVersionNueva();
  /* Justo cuando la app pide la versión nueva (al salir), el aprendiz vuelve y empieza un examen */
  await p.evaluate(async () => {
    const w = (await navigator.serviceWorker.getRegistration()).waiting, envia = w.postMessage.bind(w);
    w.postMessage = m => { localStorage.setItem('dojo-examen-en-curso', JSON.stringify({ nivel: 'prueba', dueno: 'local', total: 0, inicio: Date.now() })); envia(m); };
  });
  await visibilidad('hidden'); await pausa(12000);   // más que los 10 s de reserva de aplicaVersion
  ok('si empezó un examen mientras tanto, no recarga', await version() === '9' && await p.evaluate(() => !!localStorage.getItem('dojo-examen-en-curso')));
  await p.evaluate(() => localStorage.removeItem('dojo-examen-en-curso'));
  await visibilidad('hidden');
  ok('terminado el examen, se pone al salir de la app', await esperaVersion(10));

  console.log('5. «Actualizar ahora» y «Buscar actualizaciones»');
  await toca(); publica(5); await llegaVersionNueva();
  await p.locator('#actualizacion button', { hasText: 'Actualizar ahora' }).click();
  ok('«Actualizar ahora» pone la versión nueva', await esperaVersion(5));
  await p.goto(URL + '#plan'); await p.waitForSelector('#buscar-version', { timeout: 15000 });
  ok('«La app» enseña la compilación que tiene el móvil', /compilación 0000000005/.test(await p.locator('#v-plan').innerText()));
  await p.locator('#buscar-version').click();
  await p.waitForFunction(() => /última versión/.test(document.querySelector('#aviso') ? document.querySelector('#aviso').innerText : ''), null, { timeout: 30000 }).catch(() => {});
  ok('sin versión nueva dice que ya tienes la última', /última versión/.test(await p.locator('#aviso').innerText()));
  publica(6);
  await p.locator('#buscar-version').click();
  ok('con versión nueva la pone al momento', await esperaVersion(6));

  console.log('6. PC: otra pestaña del Dojo abierta en el navegador y la app se cierra y se vuelve a abrir');
  const pestana = await ctx.newPage(); await pestana.goto(URL + '#retos'); await pausa(1500);
  await toca(); publica(8); await llegaVersionNueva();
  await p.close();                                   // se cierra la ventana de la app (la pestaña sigue abierta)
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errores.push('pageerror: ' + e.message));
  await p2.goto(URL);                                // se vuelve a abrir
  const fin = Date.now() + 30000; let v = null;
  while (Date.now() < fin) { v = await p2.evaluate(() => (document.querySelector('meta[name="prueba-version"]') || {}).content).catch(() => null); if (v === '8') break; await pausa(300); }
  ok('al reabrir la app se pone sola aunque haya otra pestaña abierta', v === '8', v);
  ok('la otra pestaña no se queda con una versión vieja sin avisar', await (async () => {
    const f = Date.now() + 15000;
    while (Date.now() < f) { const r = await pestana.evaluate(() => ({ v: (document.querySelector('meta[name="prueba-version"]') || {}).content, aviso: !document.querySelector('#actualizacion').hidden })).catch(() => null); if (r && (r.v === '8' || r.aviso)) return true; await pausa(300); }
    return false; })());

  ok('sin errores de JavaScript', errores.length === 0, errores);
  await b.close();
  console.log(`\n${bien} bien, ${mal} mal`);
  servidor.kill(); fs.rmSync(raiz, { recursive: true, force: true });
  process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); servidor.kill(); fs.rmSync(raiz, { recursive: true, force: true }); process.exit(1); });
