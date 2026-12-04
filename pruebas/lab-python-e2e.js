// Laboratorio de Python en un navegador real (Playwright) sobre docs/ servido en el puerto 8770:
//   node pruebas/lab-python-e2e.js [carpeta-capturas]
// Pega la calculadora científica original (import ast/math/operator, comillas triples, *args, lambdas), la ejecuta con
// input() en vivo, comprueba los errores explicados (alumno / laboratorio), el paso a paso con CPython y el pegado.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const URL = 'http://localhost:8770/';
const capturas = process.argv[2] || null; if (capturas) fs.mkdirSync(capturas, { recursive: true });
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 500) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
const calc = fs.readFileSync(path.join(__dirname, 'programas', 'calculadora_cientifica.py'), 'utf8');

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('dojo-cuenta-config')) { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); } } catch (e) {} });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', e => errores.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errores.push(m.text()); });
  const foto = async n => { if (capturas) await p.screenshot({ path: path.join(capturas, n + '.png'), fullPage: false }); };
  const consola = () => p.locator('#consola').innerText();
  async function espera(re, ms = 60000) {
    const fin = Date.now() + ms;
    while (Date.now() < fin) { const t = await consola(); if (re.test(t)) return t; await pausa(150); }
    throw new Error('La consola no llegó a ' + re + ':\n' + await consola());
  }
  /* El editor es CodeMirror: se pega con un evento de pegar de verdad y se lee el documento del editor */
  const valor = () => p.evaluate(() => window.CM.EditorView.findFromDOM(document.querySelector('.editor-lab .cm-editor')).state.doc.toString());
  async function pega(texto) {
    await p.waitForSelector('.editor-lab.con-cm .cm-content');
    await p.evaluate(t => {
      const v = window.CM.EditorView.findFromDOM(document.querySelector('.editor-lab .cm-editor'));
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: '' } }); v.focus();
      const dt = new DataTransfer(); dt.setData('text/plain', t);
      v.contentDOM.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
    }, texto);
  }
  async function responde(texto) { const inp = p.locator('#consola input'); await inp.waitFor({ timeout: 60000 }); await inp.fill(texto); await inp.press('Enter'); }

  console.log('1. Python del laboratorio');
  await p.goto(URL + '#lab'); await p.waitForSelector('#v-lab .chips');
  await p.locator('#v-lab').getByRole('tab', { name: 'Python', exact: true }).click();
  await p.waitForSelector('.editor-lab');
  ok('el texto «Qué entiende» anuncia Python completo', /Python 3 completo/.test(await p.locator('.que-entiende').textContent()));

  console.log('2. La calculadora científica original, con input() en vivo');
  await pega(calc);
  ok('el pegado conserva el código tal cual', await valor() === calc, (await valor()).slice(0, 200));
  await pausa(600); ok('el editor es CodeMirror con resaltado y plegado', await p.locator('.editor-lab .cm-foldGutter').count() >= 1 && await p.locator('.editor-lab .cm-content span[class]').count() > 10, [await p.locator('.editor-lab .cm-foldGutter').count(), await p.locator('.editor-lab .cm-content span[class]').count()]);
  const t0 = Date.now();
  await p.locator('#btn-ejecutar').click();
  await espera(/\[grados\] >/, 90000);
  console.log(`    Python listo en ${Date.now() - t0} ms`);
  ok('muestra el menú de comillas triples', /=== Calculadora científica ===/.test(await consola()));
  await responde('(5 + 3) * sqrt(81)'); await espera(/= 72/);
  await responde('sin(30)'); await espera(/= 0\.49999999999999994/);
  await responde('pi * 5^2'); await espera(/= 78\.539816/);
  await responde('factorial(6)'); await espera(/= 720/);
  await responde('1/0'); await espera(/división entre cero/);
  await foto('lab-py-01-calculadora');
  await responde('salir'); await espera(/Hasta luego[\s\S]*fin del programa/);
  ok('la calculadora completa funciona (ast, math, operator, lambdas, *args)', true);
  ok('se ve lo que escribió el usuario', await p.locator('#consola .in', { hasText: 'factorial(6)' }).count() === 1);

  console.log('3. Errores honestos');
  await pega('x = 1\nprint("hola)\n'); await p.locator('#btn-ejecutar').click(); await espera(/Línea 2/);
  ok('sintaxis: línea real, explicación y mensaje original', /Error de sintaxis/.test(await consola()) && await p.locator('#consola details.original').count() === 1, await consola());
  ok('el editor marca el error en su línea', await p.locator('.editor-lab .cm-lintRange-error').count() >= 1 && /hola/.test(await p.locator('.editor-lab .cm-lintRange-error').first().innerText()));
  await pega('import tkinter\n'); await p.locator('#btn-ejecutar').click(); await espera(/Límite del laboratorio/);
  ok('tkinter: límite del laboratorio, no culpa del alumno', /puede estar bien/.test(await consola()) && await p.locator('#consola .caja-error.del-lab').count() === 1);
  await foto('lab-py-02-limite');
  await pega('import ast\nimport math\nimport operator\n\nprint(math.sqrt(81))\n\nprint("Primera linea\\nSegunda linea")\n\ndef suma(a, b):\n    return a + b\n\nargumentos = [10, 20]\nprint(suma(*argumentos))\n');
  await p.locator('#btn-ejecutar').click(); await espera(/fin del programa/);
  ok('la prueba obligatoria del encargo da lo mismo que CPython', /9\.0\s+Primera linea\s+Segunda linea\s+30/.test(await consola()), await consola());
  await pega('print("\\x1b[31mrojo\\x1b[0m normal \\x1b[1;32mverde\\x1b[0m")\n'); await p.locator('#btn-ejecutar').click(); await espera(/fin del programa/);
  ok('colores ANSI en la consola', await p.locator('#consola .ansi-rojo').count() === 1 && await p.locator('#consola .ansi-verde.ansi-negrita').count() === 1 && !/\x1b|\[31m/.test(await consola()));

  console.log('3b. Herramientas de la interfaz');
  ok('la consola dice qué motor ejecuta y cómo terminó', /Terminó bien/.test(await p.locator('#estado-consola').innerText()), await p.locator('#estado-consola').innerText());
  await p.locator('button[aria-label="Letra más grande"]').click();
  ok('A+ agranda la letra del código', await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.editor-lab .cm-editor')).fontSize)) === 16);
  await p.locator('button[aria-label="Letra más pequeña"]').click();
  await p.locator('button[aria-label="Pantalla completa"]').click();
  ok('pantalla completa', await p.evaluate(() => { const r = document.querySelector('#lab-caja').getBoundingClientRect(); return r.width >= innerWidth - 1 && r.top === 0; }));
  await foto('lab-py-00-pantalla-completa');
  await p.keyboard.press('Escape'); await pausa(100);
  ok('Esc sale de la pantalla completa', !(await p.locator('#lab-caja.lab-completo').count()));
  const sep = await p.locator('.separador-lab').boundingBox();
  await p.mouse.move(sep.x + 5, sep.y + 100); await p.mouse.down(); await p.mouse.move(sep.x - 150, sep.y + 100, { steps: 5 }); await p.mouse.up();
  ok('el separador cambia el ancho del editor', await p.evaluate(() => document.querySelector('#lab-caja').style.getPropertyValue('--reparto')) !== '');
  await p.locator('.cab-consola button', { hasText: 'Limpiar' }).click();
  ok('Limpiar vacía la consola', /Consola limpia/.test(await consola()));
  await pega('pirnt("hola")\n');
  await p.locator('#btn-ejecutar').click(); await espera(/Línea 1/);
  ok('sugiere el nombre correcto (¿Quisiste decir «print»?)', /Quisiste decir «print»/.test(await consola()), await consola());

  console.log('4. Detener un bucle infinito');
  await pega('while True:\n    pass\n'); await p.locator('#btn-ejecutar').click(); await pausa(1500);
  ok('el botón cambia a Detener', await p.locator('#btn-ejecutar').innerText() === 'Detener');
  await p.locator('#btn-ejecutar').click(); await espera(/detenido/);
  ok('se detiene', true);
  await pega('print("otra vez")\n'); await p.locator('#btn-ejecutar').click(); await espera(/otra vez[\s\S]*fin del programa/);
  ok('después de detener se puede volver a ejecutar', true);

  console.log('5. Paso a paso con CPython');
  await pega('import math\ndef area(r):\n    a = math.pi * r ** 2\n    return round(a, 2)\nprint(area(2))\n');
  await p.locator('button', { hasText: 'Paso a paso' }).click();
  await p.waitForSelector('.controles-traza', { timeout: 60000 });
  let pasos = 0;
  for (; pasos < 12; pasos++) { if (/12\.566/.test(await p.locator('table.variables').innerText().catch(() => ''))) break; await p.locator('#traza-sig').click(); }
  ok('el paso a paso muestra la variable local a = 12.566…', pasos < 12, await p.locator('#v-lab').innerText());
  ok('indica que está dentro de area()', /Dentro de area\(\)/.test(await p.locator('.estado-traza').innerText()));
  await foto('lab-py-03-paso-a-paso');

  console.log('6. Pegar desde un chat (espacios duros)');
  await p.locator('button', { hasText: 'Volver al editor' }).click(); await p.waitForSelector('.editor-lab.con-cm');
  await pega('def f():\n    return 5\nprint(f())\n');
  ok('el pegado cambia los espacios duros por espacios normales', await valor() === 'def f():\n    return 5\nprint(f())\n', await valor());
  await p.locator('#btn-ejecutar').click(); await espera(/5[\s\S]*fin del programa/);

  console.log('6b. Dibujar con turtle');
  await pega('import turtle\nt = turtle.Turtle()\nt.speed(0)\nt.color("blue", "orange")\nt.begin_fill()\nfor i in range(36):\n    t.forward(150)\n    t.left(170)\nt.end_fill()\nturtle.done()\nprint("listo")\n');
  await p.locator('#btn-ejecutar').click(); await espera(/listo[\s\S]*fin del programa/);
  await pausa(800);
  const pintado = await p.evaluate(() => { const c = document.querySelector('#panel-lienzo canvas'); if (!c) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) n++; return n / (d.length / 4); });
  ok('turtle dibuja en el lienzo del laboratorio (trazos, no todo el lienzo)', pintado > 0.01 && pintado < 0.9, pintado);
  ok('la consola no muestra los datos del dibujo', !/\["linea"/.test(await consola()));
  await foto('lab-py-04-turtle');

  console.log('7. Sin internet (después de la primera vez)');
  await p.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await p.reload(); await p.waitForSelector('#v-lab, .portada', { timeout: 30000 });
  await ctx.setOffline(true);
  await p.reload(); await p.goto(URL + '#lab'); await p.waitForSelector('.editor-lab.con-cm', { timeout: 30000 });
  await pega('import math, json\nprint(json.dumps({"raiz": math.sqrt(16)}))\n');
  await p.locator('#btn-ejecutar').click(); await espera(/\{"raiz": 4\.0\}[\s\S]*fin del programa/, 90000);
  ok('Python completo funciona sin internet', true);
  await ctx.setOffline(false);

  ok('sin errores en la página', errores.filter(e => !/ERR_INTERNET_DISCONNECTED|Failed to fetch|net::/.test(e)).length === 0, errores);
  await b.close();
  console.log(`${bien} bien, ${mal} mal`);
  process.exit(mal ? 1 : 0);
})().catch(e => { console.log('✗ excepción', e.message); process.exit(1); });
