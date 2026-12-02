// Mide el Python del Laboratorio en un navegador real (docs/ en el puerto 8770):  node pruebas/lab-rendimiento.js
// Carga en frío y en caliente, tiempo por ejecución, cálculo pesado, salida grande, paso a paso y memoria.
const { chromium } = require('playwright');
const URL = 'http://localhost:8770/';
const pausa = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); localStorage.setItem('dojo-lab-lang', '"py"'); } catch (e) {} });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  const medir = async (codigo, entradas = []) => p.evaluate(async ([c, e]) => { const t = performance.now(); const r = await window.PythonLab.ejecutarConDatos(c, e); return { ms: Math.round(performance.now() - t), error: r.error && r.error.original, salida: r.eventos.filter(x => x.t === 'out').reduce((n, x) => n + x.s.length, 0) }; }, [codigo, entradas]);
  const filas = [];
  await p.goto(URL + '#lab'); await p.waitForSelector('#v-lab');
  let t = Date.now(); await p.evaluate(() => window.PythonLab.precargar()); filas.push(['Cargar Python la primera vez (descarga + compilación)', Date.now() - t]);
  await pausa(1500);
  await p.reload(); await p.waitForSelector('#v-lab');
  t = Date.now(); await p.evaluate(() => window.PythonLab.precargar()); filas.push(['Cargar Python con la caché (siguientes visitas)', Date.now() - t]);
  filas.push(['Ejecutar print("hola")', (await medir('print("hola")')).ms]);
  filas.push(['Ejecutar print("hola") otra vez (hilo ya listo)', (await medir('print("hola")')).ms]);
  filas.push(['Programa con input() y datos (3 datos)', (await medir('a=int(input());b=int(input());c=int(input());print(a+b+c)', ['1', '2', '3'])).ms]);
  filas.push(['Cálculo pesado: suma de cuadrados hasta 2 millones', (await medir('print(sum(i*i for i in range(2_000_000)))')).ms]);
  filas.push(['Salida grande: 20 000 líneas', (await medir('for i in range(20000):\n    print("línea", i)')).ms]);
  filas.push(['Calculadora científica (12 operaciones)', (await medir(require('fs').readFileSync(__dirname + '/programas/calculadora_cientifica.py', 'utf8'), ['(5 + 3) * sqrt(81)', 'sin(30)', 'factorial(6)', 'pi * 5^2', 'round(3.14159, 2)', 'ans + 1', '1/0', 'foo(2)', 'radianes', 'cos(0)', 'log(1000)', 'salir'])).ms]);
  t = Date.now(); await p.evaluate(() => window.PythonLab.ejecutarConDatos('def f(n):\n    return 1 if n < 2 else n * f(n - 1)\nfor i in range(50):\n    x = f(i)\n', [], { traza: true })); filas.push(['Paso a paso de 3 000 pasos (recursión)', Date.now() - t]);
  // Pintar 20 000 líneas en la consola del laboratorio
  await p.evaluate(() => { const v = window.CM && document.querySelector('.editor-lab .cm-editor'); if (v) window.CM.EditorView.findFromDOM(v).dispatch({ changes: { from: 0, to: window.CM.EditorView.findFromDOM(v).state.doc.length, insert: 'for i in range(20000):\n    print("línea", i)\n' } }); });
  await p.waitForSelector('.editor-lab.con-cm');
  t = Date.now(); await p.locator('#btn-ejecutar').click();
  while (!/fin del programa/.test(await p.locator('#consola').innerText())) await pausa(50);
  filas.push(['Ejecutar y pintar 20 000 líneas en la consola', Date.now() - t]);
  // Memoria y fugas: 30 ejecuciones seguidas
  await cdp.send('HeapProfiler.collectGarbage');
  const antes = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  for (let i = 0; i < 30; i++) await medir('x = [i for i in range(50000)]\nprint(len(x))');
  await cdp.send('HeapProfiler.collectGarbage');
  const despues = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  const met = await cdp.send('Performance.enable').then(() => cdp.send('Performance.getMetrics'));
  console.log('| Medida | Tiempo |\n| --- | ---: |');
  for (const [n, ms] of filas) console.log(`| ${n} | ${ms} ms |`);
  console.log(`\nMemoria JS de la página: ${(antes / 1048576).toFixed(1)} MB antes y ${(despues / 1048576).toFixed(1)} MB después de 30 ejecuciones (el Python del hilo aparte no cuenta aquí).`);
  console.log('Nodos DOM:', (met.metrics.find(m => m.name === 'Nodes') || {}).value);
  await b.close();
})().catch(e => { console.log('✗', e.message); process.exit(1); });
