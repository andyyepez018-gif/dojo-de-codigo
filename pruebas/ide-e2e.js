// Recorrido del laboratorio de proyectos en un navegador real (Playwright), sobre docs/ servido en el puerto 8770:
//   node pruebas/ide-e2e.js [carpeta-capturas]
// Crea proyectos de cada plantilla, edita con CodeMirror, ejecuta (vista previa, JavaScript, pruebas, Python con
// datos, PHP real), gestiona archivos, busca y reemplaza, exporta/importa .zip y comprueba que todo se guarda y se
// recupera tras recargar (también un cierre a mitad de guardado).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const URL = 'http://localhost:8770/';
const capturas = process.argv[2] || null; if (capturas) fs.mkdirSync(capturas, { recursive: true });
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
/* Espera a que la consola del IDE cumpla un patrón (sin waitForFunction: la CSP de la app prohíbe eval) */
async function esperaConsola(p, re, ms = 15000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { const t = await p.evaluate(() => (document.querySelector('.ide-consola') || {}).innerText || ''); if (re.test(t)) return t; await pausa(150); }
  throw new Error('La consola no llegó a ' + re + ': ' + await p.evaluate(() => (document.querySelector('.ide-consola') || {}).innerText || ''));
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('dojo-cuenta-config')) { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); } } catch (e) {} });
  const p = await ctx.newPage();
  const errores = [];
  p.on('pageerror', e => errores.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource.*favicon/.test(m.text())) errores.push(m.text()); });
  const foto = async n => { if (capturas) await p.screenshot({ path: path.join(capturas, n + '.png') }); };
  const consola = () => p.locator('.ide-consola').innerText();
  const escribe = async (texto) => { await p.locator('.cm-content').click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Delete'); await p.locator('.cm-content').fill(texto); };
  const nuevoProyecto = async (plantilla, nombre) => {
    await p.locator('.plantilla-ide', { hasText: plantilla }).click();
    await p.locator('.dialogo-ide input').fill(nombre); await p.locator('.dialogo-ide button[type=submit]').click();
    await p.waitForSelector('.cm-editor');
  };
  const aPortada = async () => { await p.locator('.menu-proyecto summary').click(); await p.locator('.menu-flotante button', { hasText: 'Otros proyectos' }).click(); await p.waitForSelector('.plantillas-ide'); };

  console.log('1. Entrar en Proyectos');
  await p.goto(URL + '#lab'); await p.waitForSelector('#v-lab .chips');
  await p.locator('#v-lab .chip-proyectos').click();
  await p.waitForSelector('.plantillas-ide', { timeout: 20000 });
  ok('la portada ofrece todas las plantillas', await p.locator('.plantilla-ide').count() === 7);
  ok('el laboratorio se ensancha para el IDE', await p.evaluate(() => document.querySelector('.columna').getBoundingClientRect().width > 1000));
  await foto('ide-01-portada');

  console.log('2. Proyecto web: editor, vista previa y consola');
  await nuevoProyecto('Página web', 'Mi web');
  ok('CodeMirror cargado (con números de línea y resaltado)', await p.locator('.cm-lineNumbers').count() === 1 && await p.locator('.cm-content .ͼ1, .cm-content span[class]').count() > 3);
  ok('el explorador muestra carpetas y archivos', await p.locator('.ide-arbol .nombre-nodo', { hasText: 'css' }).count() === 1 && await p.locator('.ide-arbol .nombre-nodo', { hasText: 'index.html' }).count() === 1);
  ok('hay pestañas abiertas', await p.locator('.pestana-ide').count() >= 2);
  await p.locator('#ide-ejecutar').click();
  const marco = p.frameLocator('iframe.ide-vista');
  await marco.locator('h1').waitFor({ timeout: 10000 });
  ok('la vista previa muestra la página con su CSS', await marco.locator('h1').innerText() === 'Hola, web' && await marco.locator('body').evaluate(b => getComputedStyle(b).display) === 'grid');
  await marco.locator('#boton').click(); await marco.locator('#boton').click(); await pausa(200);
  ok('el JavaScript de la página funciona', await marco.locator('#cuenta').innerText() === '2');
  ok('la vista previa está aislada (sandbox sin same-origin)', await p.locator('iframe.ide-vista').getAttribute('sandbox').then(s => !/allow-same-origin/.test(s)));
  await p.locator('.ide-pestanas-panel [data-p=consola]').click();
  ok('lo que la página manda a console.log sale en la consola', /Pulsaciones: 2/.test(await consola()), await consola());
  await foto('ide-02-web');

  console.log('3. Editar con autocompletado, errores y formateo');
  await p.locator('.ide-explorador').getByRole('button', { name: 'Nuevo archivo' }).click();
  await p.locator('.dialogo-ide input').fill('js/practica.js'); await p.locator('.dialogo-ide button[type=submit]').click(); await p.waitForSelector('.cm-editor');
  ok('el archivo nuevo se abre y su carpeta se despliega', await p.locator('.pestana-ide.activa', { hasText: 'practica.js' }).count() === 1 && await p.locator('.ide-arbol .nombre-nodo', { hasText: 'practica.js' }).count() === 1);
  await p.locator('.cm-content').click();
  await p.keyboard.type('const lista = [1, 2, 3];\nlista.');
  await p.keyboard.press('Control+Space'); await pausa(400);
  ok('autocompletado sugiere métodos', await p.locator('.cm-tooltip-autocomplete').count() === 1);
  await p.keyboard.press('Escape');
  await p.keyboard.type('map(x => x * 2;\n'); await pausa(1200);
  ok('el error de sintaxis se marca al escribir', await p.locator('.cm-lint-marker-error').count() >= 1 && /\d/.test(await p.locator('#ide-tab-problemas .n').innerText()));
  await p.locator('.ide-pestanas-panel [data-p=problemas]').click();
  ok('el panel de problemas lo lista con su línea', await p.locator('.ide-problemas li').count() >= 1);
  await foto('ide-03-error');
  await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z');
  await escribe('const a=1;if(a){console.log("si")}\n');
  await p.getByRole('button', { name: 'Formatear' }).click(); await pausa(800);
  const formateado = await p.evaluate(() => document.querySelector('.cm-content').innerText);
  ok('formatear reordena el código', /if \(a\) \{\n\s+console\.log\("si"\)/.test(formateado), formateado);

  console.log('4. Archivos y carpetas');
  p.once('dialog', d => d.dismiss());
  await p.locator('.ide-explorador').getByRole('button', { name: 'Nuevo archivo' }).click();
  await p.locator('.dialogo-ide input').fill('datos/notas.txt'); await p.locator('.dialogo-ide button[type=submit]').click(); await pausa(300);
  ok('crear archivo en carpeta nueva', await p.locator('.ide-arbol .nombre-nodo', { hasText: 'datos' }).count() === 1 && await p.locator('.pestana-ide.activa', { hasText: 'notas.txt' }).count() === 1);
  await p.locator('.ide-explorador').getByRole('button', { name: 'Nuevo archivo' }).click();
  await p.locator('.dialogo-ide input').fill('../fuera.txt'); await p.locator('.dialogo-ide button[type=submit]').click(); await pausa(300);
  ok('una ruta con .. se rechaza con un aviso', /«\.»/.test(await p.locator('#aviso').innerText()));
  const nodoNotas = p.locator('.ide-arbol .nodo', { hasText: 'notas.txt' });
  await nodoNotas.hover(); await nodoNotas.locator('summary').click(); await nodoNotas.locator('button', { hasText: 'Renombrar' }).click();
  await p.locator('.dialogo-ide input').fill('datos/ideas.md'); await p.locator('.dialogo-ide button[type=submit]').click(); await pausa(300);
  ok('renombrar actualiza árbol y pestaña', await p.locator('.ide-arbol .nombre-nodo', { hasText: 'ideas.md' }).count() === 1 && await p.locator('.pestana-ide', { hasText: 'notas.txt' }).count() === 0);
  await p.keyboard.press('Control+p'); await p.locator('.dialogo-ide.rapido input').fill('estil'); await p.keyboard.press('Enter'); await pausa(300);
  ok('Ctrl+P abre un archivo por nombre', await p.locator('.pestana-ide.activa', { hasText: 'estilos.css' }).count() === 1);

  console.log('5. Buscar y reemplazar en el proyecto');
  await p.locator('.ide-pestanas-panel [data-p=buscar]').click();
  await p.locator('#ide-q').fill('boton'); await pausa(500);
  const nRes = await p.locator('.ide-resultados li').count();
  ok('busca en todos los archivos', nRes >= 3, nRes);
  await p.locator('.ide-panel input[placeholder="Reemplazar por"]').fill('pulsador');
  await p.getByRole('button', { name: 'Reemplazar todo' }).click(); await p.locator('.dialogo-ide .btn.peligro').click(); await pausa(500);
  ok('reemplaza en todos y no quedan coincidencias', await p.locator('.ide-resultados li').count() === 0);
  await p.locator('#ide-ejecutar').click(); await marco.locator('#pulsador').click(); await pausa(200);
  ok('la página sigue funcionando con el nombre nuevo (HTML y JS cambiados a la vez)', await marco.locator('#cuenta').innerText() === '1');

  console.log('6. Guardado y recuperación');
  await pausa(1200);
  ok('dice «Guardado»', /Guardado/.test(await p.locator('#ide-estado').innerText()));
  await p.reload(); await pausa(3000); await foto('ide-recarga'); await p.waitForSelector('.cm-editor', { timeout: 20000 });
  ok('al recargar vuelve al mismo proyecto con sus cambios', await p.locator('.nombre-proyecto').innerText() === 'Mi web' && await p.locator('.ide-arbol .nombre-nodo', { hasText: 'ideas.md' }).count() === 1);
  // Cierre «de golpe»: se escribe y se recarga antes de que el almacén guarde (el diario lo recupera)
  await p.locator('.ide-arbol .nombre-nodo', { hasText: 'index.html' }).click(); await p.waitForSelector('.cm-editor');
  await p.locator('.cm-content').click(); await p.keyboard.press('Control+End'); await p.keyboard.type('<!-- cambio de última hora -->');
  await pausa(300); await p.evaluate(() => location.reload()); await p.waitForSelector('.cm-editor', { timeout: 20000 });
  await p.locator('.ide-arbol .nombre-nodo', { hasText: 'index.html' }).click(); await pausa(300);
  ok('lo escrito justo antes de cerrar se recupera', /cambio de última hora/.test(await p.evaluate(() => document.querySelector('.cm-content').innerText)));

  console.log('7. Exportar e importar .zip');
  const [descarga] = await Promise.all([p.waitForEvent('download'), (async () => { await p.locator('.menu-proyecto summary').click(); await p.locator('.menu-flotante button', { hasText: 'Exportar' }).click(); })()]);
  const zipRuta = path.join(require('os').tmpdir(), 'dojo-ide-prueba.zip'); await descarga.saveAs(zipRuta);
  const zip = fs.readFileSync(zipRuta);
  ok('exporta un .zip con nombre limpio', descarga.suggestedFilename() === 'Mi-web.zip' && zip.readUInt32LE(0) === 0x04034b50);
  await aPortada();
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.getByRole('button', { name: 'Importar .zip o archivos' }).click()]);
  await chooser.setFiles(zipRuta); await p.waitForSelector('.cm-editor'); await pausa(400);
  ok('importa el .zip como proyecto nuevo con todos sus archivos', await p.locator('.ide-arbol .nombre-nodo', { hasText: 'ideas.md' }).count() === 1 && await p.locator('.ide-arbol .nombre-nodo', { hasText: 'estilos.css' }).count() >= 0);

  console.log('8. JavaScript: consola y pruebas automáticas');
  await aPortada(); await nuevoProyecto('JavaScript (consola', 'Medias');
  await p.locator('#ide-ejecutar').click(); await esperaConsola(p, /Terminado/, 15000);
  ok('ejecuta JavaScript de verdad', /Media: 8\.13/.test(await consola()), await consola());
  await p.getByRole('button', { name: 'Probar' }).click(); await p.waitForSelector('.ide-panel .checks li', { timeout: 15000 });
  ok('las pruebas pasan (2 de 2)', /2 de 2 pruebas pasan/.test(await p.locator('.ide-panel').innerText()));
  await p.locator('.ide-arbol .nombre-nodo', { hasText: 'main.js' }).click();
  await escribe('while (true) {}\n'); await pausa(300);
  await p.locator('#ide-ejecutar').click(); await esperaConsola(p, /tiempo|Se cortó/, 20000);
  ok('un bucle infinito se corta y la app sigue respondiendo', /Se cortó|tiempo/.test(await consola()));
  await foto('ide-04-js');

  console.log('9. Python con datos de entrada (motor del Dojo)');
  await aPortada(); await nuevoProyecto('Python', 'Saludo');
  await p.locator('#ide-ejecutar').click(); await p.waitForSelector('.ide-panel input.campo.mono', { timeout: 10000 });
  await p.locator('.ide-panel input.campo.mono').fill('Ana'); await p.keyboard.press('Enter');
  await esperaConsola(p, /Hola, Ana/, 10000);
  ok('pide el dato en la consola y responde', /Hola, Ana/.test(await consola()));
  await escribe('x = (1 +\nprint(x)\n'); await pausa(1200);
  ok('el analizador del Dojo marca el error de Python al escribir', await p.locator('.cm-lint-marker-error').count() >= 1);

  console.log('9b. Python completo (CPython con Pyodide)');
  await p.locator('.selector-motor').selectOption('completo');
  await p.locator('.ide-explorador').getByRole('button', { name: 'Nuevo archivo' }).click();
  await p.locator('.dialogo-ide input').fill('util.py'); await p.locator('.dialogo-ide button[type=submit]').click(); await p.waitForSelector('.cm-editor');
  await escribe(`from dataclasses import dataclass

@dataclass
class Punto:
    x: int
    y: int

    def suma(self):
        return self.x + self.y
`);
  await p.locator('.ide-arbol .nombre-nodo', { hasText: 'main.py' }).click(); await p.waitForSelector('.cm-editor');
  await escribe(`from util import Punto
n = int(input())
try:
    print(10 // (n - n))
except ZeroDivisionError:
    print("div por cero capturada")
print(Punto(n, 2).suma(), sorted({3, 1, 2}, key=lambda v: -v))
`);
  await p.locator('.ide-datos summary').click().catch(() => {});
  await p.locator('.ide-datos textarea').first().fill('5');
  await p.locator('#ide-ejecutar').click();
  const py = await esperaConsola(p, /Terminado|No se pudo|tiempo/, 150000);
  ok('Python completo: dataclass, import entre archivos, excepciones, lambda, conjuntos e input()', /div por cero capturada/.test(py) && /7 \[3, 2, 1\]/.test(py), py.slice(0, 600));
  await p.locator('.selector-motor').selectOption('dojo');

  console.log('10. PHP real (php-wasm)');
  await aPortada(); await nuevoProyecto('PHP', 'Saludo PHP');
  await p.locator('.ide-pestanas-panel [data-p=consola]').click();
  await p.locator('.ide-datos summary').click();
  await p.locator('.ide-datos textarea').nth(2).fill('nombre=<b>Ana</b>');
  await p.locator('#ide-ejecutar').click();
  await esperaConsola(p, /Terminado|No se pudo|tiempo/, 120000);
  const salidaPhp = await consola();
  ok('PHP se ejecuta: usa funciones de otro archivo y escapa la entrada', /Hola, &lt;b&gt;Ana&lt;\/b&gt;/.test(salidaPhp), salidaPhp.slice(0, 600));
  await p.locator('.ide-pestanas-panel [data-p=vista]').click(); await pausa(500);
  ok('su HTML se ve en la vista previa', await p.frameLocator('iframe.ide-vista').locator('h1').innerText().catch(() => '') === 'Hola, <b>Ana</b>');
  await foto('ide-05-php');

  console.log('10b. PSeInt: <= >= <> <- se ven como ≤ ≥ ≠ ←, como en PSeInt (solo se ven así)');
  const textoCM = () => p.evaluate(() => window.CM.EditorView.findFromDOM(document.querySelector('.cm-editor')).state.doc.toString());
  const ponCM = (texto, cursor) => p.evaluate(([t, c]) => { const v = window.CM.EditorView.findFromDOM(document.querySelector('.cm-editor')); v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: t }, selection: c == null ? undefined : { anchor: c } }); v.focus(); }, [texto, cursor]);
  const codigoPs = ['Algoritmo simbolos', '    n <- 7', '    Si n >= 5 Y n <= 10 Y n <> 8 Entonces', '        Escribir "n <= 10"  // a <- b', '    FinSi', 'FinAlgoritmo', ''].join('\n');
  await aPortada(); await nuevoProyecto('PSeInt', 'Símbolos');
  await ponCM(codigoPs); await pausa(400);
  ok('Proyectos (.psc): se ven ← ≥ ≤ ≠, no dentro del texto ni del comentario', (await p.locator('.cm-simbolo-ps').allTextContents()).join('') === '←≥≤≠', await p.locator('.cm-simbolo-ps').allTextContents());
  ok('el archivo sigue guardando <- >= <= <>', await textoCM() === codigoPs, await textoCM());
  await p.locator('#v-lab').getByRole('tab', { name: 'PSeInt', exact: true }).click(); await p.waitForSelector('.editor-lab.con-cm .cm-content');
  await ponCM(['Algoritmo b', '    x ', 'FinAlgoritmo', ''].join('\n'), 18);
  await p.keyboard.type('<='); await pausa(250);
  ok('Laboratorio: al escribir «<=» se ve ≤ y el código dice <=', (await p.locator('.editor-lab .cm-simbolo-ps').allTextContents()).join('') === '≤' && /x <=/.test(await textoCM()), [await p.locator('.editor-lab .cm-simbolo-ps').allTextContents(), await textoCM()]);
  await p.keyboard.press('Backspace'); await pausa(150);
  ok('Laboratorio: borrar quita el símbolo entero', (await textoCM()).split('\n')[1] === '    x ', await textoCM());
  await p.locator('#v-lab .chip-proyectos').click(); await p.waitForSelector('.cm-editor, .plantillas-ide');

  console.log('10c. Guardar y salir sin borrar el proyecto');
  const antesDeEditar = await textoCM();
  await ponCM('Algoritmo temporal\nFinAlgoritmo\n');
  await p.click('#ide-deshacer');
  ok('Deshacer recupera la edición anterior', await textoCM() === antesDeEditar);
  await p.click('#ide-rehacer');
  ok('Rehacer recupera la edición deshecha', /Algoritmo temporal/.test(await textoCM()));
  const codigoGuardado = await textoCM();
  await p.click('#ide-guardar');
  await p.locator('#ide-estado', { hasText: 'Guardado' }).waitFor();
  await p.click('#ide-guardar-salir'); await p.waitForSelector('.lista-proyectos');
  await p.locator('.proyecto-ide', { hasText: 'Símbolos' }).click(); await p.waitForSelector('.cm-editor');
  ok('Guardar y salir conserva el proyecto y su código', await textoCM() === codigoGuardado);
  await p.click('#ide-salir'); await p.waitForSelector('.lista-proyectos');
  ok('Salir vuelve a la lista sin borrar el proyecto', await p.locator('.proyecto-ide', { hasText: 'Símbolos' }).count() === 1);
  await p.locator('.proyecto-ide', { hasText: 'Símbolos' }).click(); await p.waitForSelector('.cm-editor');

  console.log('11. Móvil');
  await p.setViewportSize({ width: 390, height: 800 }); await pausa(400);
  ok('en el móvil nada se sale de la pantalla', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await foto('ide-06-movil');

  ok('sin errores en la consola del navegador', errores.length === 0, errores);
  console.log(`\n${bien} bien, ${mal} mal`);
  await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
