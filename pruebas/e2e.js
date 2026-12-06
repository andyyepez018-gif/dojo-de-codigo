// Prueba de extremo a extremo en un navegador real (Chromium con Playwright).
// Sin waitForFunction: la app prohíbe eval (política de seguridad) y eso rompería esas esperas.
// Uso: sirve docs/ en http://localhost:8770 y ejecuta  node pruebas/e2e.js [carpeta-capturas]
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
const URL = process.env.DOJO_URL || 'http://localhost:8770/';
const CAPTURAS = process.argv[2] || path.join(__dirname, '..', 'capturas');
fs.mkdirSync(CAPTURAS, { recursive: true });
let bien = 0, mal = 0; const errores = [];
const ok = (n, c, det) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (det !== undefined ? ' → ' + JSON.stringify(det).slice(0, 300) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
/* Para probar los exámenes: un progreso que domina todo lo que entra en el examen del rango k */
const Nm = require('../nucleo.js'), Dm = require('../contenido.js'), Im = require('../ingles.js'), Jm = require('../habla.js');
function domina(k, base = {}) {
  const E = Nm.RANGOS[k].examen, diez = () => Array(10).fill(1), o = JSON.parse(JSON.stringify(base));
  o.temas = Object.assign({}, o.temas); o.ejercicios = Object.assign({}, o.ejercicios);
  o.ingles = Object.assign({ unidades: {}, tarjetas: {} }, o.ingles); o.jerga = Object.assign({ bloques: {}, tarjetas: {} }, o.jerga);
  for (const t of Dm.temas.slice(0, E.temas)) { o.temas[t.id] = { ultimos: diez(), intentos: 10, aciertos: 10 }; o.ejercicios[t.ejercicios[0].id] = { ps: true }; }
  for (const u of Im.unidades.slice(0, E.unidades)) o.ingles.unidades[u.id] = { ultimos: diez(), intentos: 10, aciertos: 10, conversa: 1 };
  for (const b of Jm.bloques.slice(0, E.bloques)) o.jerga.bloques[b.id] = { ultimos: diez(), intentos: 10, aciertos: 10 };
  return o;
}
/* Las cuentas (Supabase) se apagan en todas las pruebas salvo en la suya, que usa un Supabase de mentira */
function sinCuentas(b) {
  const orig = b.newContext.bind(b);
  b.newContext = async (...a) => { const c = await orig(...a); await c.addInitScript(() => { try { if (!localStorage.getItem('dojo-cuenta-config')) { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); } } catch (e) { /* nada */ } }); return c; };
  return b;
}
/* El progreso se fabrica con el propio núcleo (domina, hace el proyecto y llena las partes): así vale con las
   reglas vigentes y los nombres, tamaños y multas salen de N.RANGOS, no de cifras escritas a mano. */
const Wm = require('../escribir.js');
const planDe = (d, k) => Nm.planExamen(Dm, Im, k, 81, { sale: false }, Jm, Wm);
const listoPara = (k, sinProyecto = false) => {
  const d = Nm.normaliza(null, Dm, Im, Jm); d.bienvenida = true;
  const dom = () => ({ ultimos: Array(10).fill(1), intentos: 10, aciertos: 10 });
  for (const t of Dm.temas) { d.temas[t.id] = dom(); d.ejercicios[t.ejercicios[0].id] = { py: true }; }
  for (const u of Im.unidades) d.ingles.unidades[u.id] = Object.assign(dom(), { conversa: 1 });
  for (const bl of Jm.bloques) d.jerga.bloques[bl.id] = dom();
  const llena = () => { for (const a of Nm.AREAS) { const zz = Nm.estadoAreas(d)[a]; Nm.sumaPuntos(d, zz.tope - zz.tiene, a); } };
  for (let r = 1; r <= k; r++) {
    if (!(sinProyecto && r === k)) for (let i = 0; i < Nm.PASOS_PROYECTO; i++) Nm.registraPaso(d, r, i, true);
    llena();
    if (r < k) { const plan = planDe(d, r); Nm.registraExamen(d, r, { bien: plan.length, total: plan.length, areas: plan.map(q => ({ area: q.area, ok: true })), fallos: [] }); }
  }
  if (!sinProyecto && !Nm.estadoExamen(d).disponible) throw new Error('el progreso de prueba no deja abierto el examen ' + k);
  return d;
};
/* El examen por lenguaje (N.niveles): progresos fabricados con el núcleo que dejan abierto el examen de un nivel */
function transversalesNivel(d) {
  for (const u of Im.unidades) d.ingles.unidades[u.id] = { ultimos: Array(8).fill(1), intentos: 8, aciertos: 8, conversa: 1 };
  for (const bl of Jm.bloques) d.jerga.bloques[bl.id] = { ultimos: Array(8).fill(1), intentos: 8, aciertos: 8 };
}
async function listoNivelWeb(id) {   // nivel 1 → examen del nivel 2, con los temas dominados y la entrega hecha
  const L = Nm.niveles, d = Nm.normaliza(null, Dm, Im, Jm); d.bienvenida = true;
  L.selecciona(d, { lenguajes: [id], herramientas: [] }); transversalesNivel(d);
  for (const tema of L.estado(d, id).requisitos.temas) {
    const familias = Dm.plantillasNivel(id).filter(x => x.tema === tema), escrita = Wm.tareas.filter(x => x.tema === tema)[1];
    await L.registraPractica(d, id, tema, { tipo: 'escribe', id: escrita.id, lang: id, codigo: escrita.sol[id] });
    for (let v = 0; v < 120 && L.estado(d, id).requisitos.temas.includes(tema); v++) L.registraPractica(d, id, tema, { tipo: 'reto', id: familias[v % familias.length].id, lang: id, semilla: 42851 * (v + 1), ok: true });
  }
  for (const [i, paso] of Wm.proyectosWeb[2].pasos.entries()) await L.entrega(d, id, i, paso.sol[id]);
  return d;
}
function listoNivelAvanzado() {   // Python en el nivel 5 (progreso real) → examen del nivel 6, con su práctica y su entrega
  globalThis.Motor = globalThis.Motor || require('../motor.js');
  const L = Nm.niveles, Am = require('../avanzado.js'), id = 'python';
  const d = Nm.normaliza(JSON.parse(fs.readFileSync(path.join(__dirname, 'progreso-nivel5.json'), 'utf8')), Dm, Im, Jm); d.bienvenida = true; transversalesNivel(d);
  const { grupos, proyecto } = Am.planNivel(6);
  for (const g of grupos) {
    for (const t of g.tareas) L.registraPractica(d, id, g.id, { tipo: 'tarea-avanzada', id: t.id, lang: 'py', codigo: t.sol.py });
    for (const q of g.preguntas) {
      const semilla = L.practicaAvanzada(d, id).find(x => x.id === g.id).preguntas.find(x => x.id === q.id).semilla;
      L.registraPractica(d, id, g.id, { tipo: 'lectura-avanzada', id: q.id, lang: 'py', semilla, opcion: L.preguntaAvanzada(id, 6, q.id, semilla).correcta });
    }
  }
  proyecto.pasos.forEach((paso, i) => L.entrega(d, id, i, paso.sol.py));
  return d;
}
/* El progreso guardado: el rango general y los puntos se siguen calculando aunque ya no salgan en pantalla */
const guardado = p => p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')));
async function nueva(b, opts = {}, progreso, antes) {
  const c = await b.newContext(opts);
  if (antes) await c.addInitScript(antes);
  if (progreso !== undefined) await c.addInitScript(p => { try { if (!localStorage.getItem('dojo-iniciado')) { localStorage.setItem('dojo-progreso', p); localStorage.setItem('dojo-iniciado', '1'); } } catch (e) {} }, JSON.stringify(progreso));
  const p = await c.newPage();
  p.on('pageerror', e => errores.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errores.push('consola: ' + m.text()); });
  return { c, p };
}
async function responderReto(p) {
  if (await p.locator('#linea-escrita:not([disabled])').count()) { await p.fill('#linea-escrita', 'x'); await p.keyboard.press('Enter'); return 'línea escrita'; }
  if (await p.locator('#hoja-escribe:not([disabled])').count()) { await p.fill('#hoja-escribe', 'x'); await p.locator('#v-retos').getByRole('button', { name: 'Comprobar' }).click(); return 'programa escrito'; }
  if (await p.locator('.opcion:not([disabled])').count()) { await p.locator('.opcion:not([disabled])').first().click(); return 'opción'; }
  const n = await p.locator('.codigo li.toca').count(); if (n) { await p.locator('.codigo li.toca').nth(Math.min(1, n - 1)).click(); return 'línea'; }
  if (await p.locator('.piezas .pieza').count()) { while (await p.locator('.piezas .pieza').count()) await p.locator('.piezas .pieza').first().click(); await p.getByRole('button', { name: 'Comprobar' }).click(); return 'orden'; }
  return 'nada';
}
const sinDesbordar = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const { vozFalsa, resuelveIngles, resuelveExamen, cierraFiesta, CURSO } = require('./robot-ingles.js');

(async () => {
  const b = sinCuentas(await chromium.launch());
  const hoy = new Date(); const clave = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const ayer = new Date(hoy); ayer.setDate(hoy.getDate() - 1);

  console.log('1. Primera vez: bienvenida');
  let { c, p } = await nueva(b, { viewport: { width: 1280, height: 860 } });
  await p.goto(URL); await p.waitForSelector('.bienvenida');
  ok('se ve la bienvenida', await p.locator('.bienvenida h1').isVisible());
  await pausa(400); await p.screenshot({ path: path.join(CAPTURAS, '01-bienvenida.png') });
  await p.getByRole('button', { name: 'Seguir' }).click();
  ok('sin lenguaje no deja seguir', await p.locator('.bienvenida .error-campo').isVisible() && await p.locator('.bienvenida h1').textContent() === '¿Qué te asignó tu instructor?');
  await p.getByRole('button', { name: 'Python' }).click(); await p.locator('.bienvenida').getByRole('button', { name: '10', exact: true }).click();
  await p.getByRole('button', { name: 'Seguir' }).click();
  ok('el paso 2 explica cada sección, con el laboratorio en detalle', await p.locator('.guia-secciones > li').count() === 8 && await p.locator('.guia-lab li').count() >= 6);
  ok('la bienvenida explica los niveles por lenguaje y los cinturones de Ruta',
    /Cada lenguaje tiene su propio nivel.*En Ruta, los cinturones/.test(await p.locator('.bienvenida').textContent()));
  await p.getByRole('button', { name: 'Empezar' }).click();
  ok('los lenguajes elegidos se guardan', await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('dojo-progreso')).niveles.lenguajes) === '["python"]'));
  ok('tras empezar se ve la portada y el siguiente paso', await p.locator('.portada').isVisible() && await p.locator('.siguiente').isVisible());
  ok('el ajuste elegido se guarda', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('dojo-progreso')); return d.ajustes.lang === 'py' && d.ajustes.meta === 10 && d.bienvenida; }));
  await p.screenshot({ path: path.join(CAPTURAS, '02-hoy.png'), fullPage: true });

  console.log('2. Retos (todas las clases), espera y paso a paso desde un reto');
  await p.locator('#menu-lateral a[href="#retos"]').click(); await p.waitForSelector('.reto');
  ok('Retos muestra solo el lenguaje seleccionado en la bienvenida',
    JSON.stringify(await p.getByRole('group', { name: 'Lenguaje de los retos', exact: true }).getByRole('button').allTextContents()) === JSON.stringify(['Tus lenguajes', 'Python']));
  ok('ya no existe el modo «esperas de Claude»', await p.getByRole('button', { name: /escribir a Claude|Esperar a Claude/ }).count() === 0 && await p.locator('.banda.espera').count() === 0);
  const vistos = new Set();
  for (let i = 0; i < 16; i++) {
    vistos.add(await p.locator('.reto .etiqueta').first().textContent());
    const como = await responderReto(p);
    await p.waitForSelector('.respuesta');
    if (i === 3) await p.screenshot({ path: path.join(CAPTURAS, '03-reto.png'), fullPage: true });
    if (como === 'nada') { ok('reto sin forma de responder', false, await p.locator('.reto').innerHTML()); break; }
    await p.locator('#siguiente').click(); await p.waitForSelector('.reto');
  }
  ok('se respondieron 16 retos', await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).porLang.py.retos) === 16);
  ok('el repaso espaciado anota tarjetas', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('dojo-progreso')).tarjetas).length) > 0);
  console.log('     clases vistas:', [...vistos].join(', '));
  // un reto respondido con «Ver paso a paso»
  for (let i = 0; i < 10; i++) { await responderReto(p); await p.waitForSelector('.respuesta'); if (await p.getByRole('button', { name: 'Ver paso a paso' }).count()) break; await p.locator('#siguiente').click(); await p.waitForSelector('.reto'); }
  await p.getByRole('button', { name: 'Ver paso a paso' }).click();
  await p.waitForSelector('.traza .controles-traza', { timeout: 8000 });
  ok('desde un reto se abre el paso a paso', await p.locator('.traza').isVisible());

  console.log('3. Laboratorio: hilo aparte, datos, detener, avisos');
  await p.locator('#menu-lateral a[href="#lab"]').click(); await p.waitForSelector('#editor-codigo');
  ok('el menú lleva al editor aunque estuviera el paso a paso', true);
  await p.locator('#v-lab').getByRole('tab', { name: 'Python', exact: true }).click();
  await p.fill('#editor-codigo', 'nombre = input("¿Nombre? ")\nd = {"a": 1}\nfor i in range(2):\n    print(i, nombre, d["a"])\n');
  await p.click('#btn-ejecutar'); await p.waitForSelector('.consola input');
  await p.fill('.consola input', 'Ana'); await p.press('.consola input', 'Enter');
  await p.locator('#consola', { hasText: /fin del programa/ }).waitFor({ timeout: 15000 });
  ok('programa con dato y diccionario', /0 Ana 1\n1 Ana 1/.test(await p.textContent('#consola')), await p.textContent('#consola'));
  ok('el editor pinta colores', await p.locator('.editor .pintado .kw, .editor-lab .cm-content span[class]').count() > 0);
  await p.fill('#editor-codigo', 'i = 0\nwhile True:\n    i += 1\n');
  await p.click('#btn-ejecutar'); await pausa(400);
  ok('mientras corre, el botón dice Detener', (await p.textContent('#btn-ejecutar')) === 'Detener');
  const clicable = await p.evaluate(() => { const t = performance.now(); return new Promise(r => setTimeout(() => r(performance.now() - t), 50)); });
  ok('la pantalla no se congela durante un bucle infinito', clicable < 400, clicable);
  await p.click('#btn-ejecutar'); await p.locator('#consola', { hasText: /detenido/ }).waitFor({ timeout: 15000 });
  ok('Detener para el programa', true);
  await p.locator('#v-lab').getByRole('tab', { name: 'C++', exact: true }).click();
  await p.fill('#editor-codigo', '#include <iostream>\n#include <iomanip>\nusing namespace std;\nint main() {\n    int a = 5;\n    if (a = 3) cout << fixed << setprecision(2) << 10.0 / 3 << endl;\n    return 0;\n}\n');
  await p.click('#btn-ejecutar'); await p.locator('#consola', { hasText: /fin del programa/ }).waitFor({ timeout: 15000 });
  ok('C++ con setprecision', /3\.33/.test(await p.textContent('#consola')));
  ok('aviso de «=» en el if', /Aviso, línea 6/.test(await p.textContent('#avisos-lab')), await p.textContent('#avisos-lab'));
  await p.fill('#editor-codigo', '#include <iostream>\nusing namespace std;\nint main() {\n    int x = 5\n    cout << x;\n}\n');
  await p.click('#btn-ejecutar'); await p.waitForSelector('#consola .err');
  await pausa(300); ok('error con su línea marcada en el editor', /Línea 4/.test(await p.textContent('#consola .err')) && await p.locator('.editor-lab .cm-lintRange-error, .editor-lab .cm-lintRange-info').count() >= 1 && await p.evaluate(() => { const v = window.CM.EditorView.findFromDOM(document.querySelector('.editor-lab .cm-editor')); return v.state.doc.lineAt(v.state.selection.main.head).number; }) === 4);
  await p.screenshot({ path: path.join(CAPTURAS, '04-lab-error.png'), fullPage: true });

  // PSeInt completo en el laboratorio: Borrar Pantalla, Para Cada y el aviso del Para hacia atrás
  await p.locator('#v-lab').getByRole('tab', { name: 'PSeInt', exact: true }).click();
  await p.fill('#editor-codigo', 'Algoritmo prueba\n    Escribir "antes"\n    Borrar Pantalla\n    Dimension v[3]\n    v[1] <- 4\n    v[2] <- 5\n    v[3] <- 6\n    Para Cada x de v Hacer\n        Escribir x Sin Saltar\n    FinPara\n    Para i <- 3 Hasta 1 Hacer\n        Escribir i\n    FinPara\nFinAlgoritmo\n');
  await p.click('#btn-ejecutar'); await p.locator('#consola', { hasText: /fin del programa/ }).waitFor({ timeout: 15000 });
  { const c = await p.textContent('#consola'); ok('PSeInt: Borrar Pantalla limpia la consola y Para Cada recorre', /^456/.test(c) && !/antes/.test(c), c); }
  ok('PSeInt: aviso del Para hacia atrás sin Con Paso', /Aviso, línea 11/.test(await p.textContent('#avisos-lab')), await p.textContent('#avisos-lab'));
  await p.getByRole('button', { name: 'Paso a paso' }).click(); await p.waitForSelector('.controles-traza');
  await p.keyboard.press('ArrowRight');   // paso 2: en la línea 3 (Borrar Pantalla), ya se escribió «antes»
  ok('PSeInt paso a paso: antes de borrar se ve lo escrito', /antes/.test(await p.locator('.traza .salida').last().textContent()));
  await p.getByRole('button', { name: 'Último paso' }).click();
  { const t = await p.locator('.traza .salida').last().textContent(); ok('PSeInt paso a paso: al final solo lo de después de borrar', /456/.test(t) && !/antes/.test(t), t); }
  await p.getByRole('button', { name: '← Volver al editor' }).click(); await p.waitForSelector('#editor-codigo');

  // en PSeInt los tipos también valen como nombre de variable: azul solo después de «Como»
  { const c = await p.evaluate(() => ['Definir numero Como Entero', 'Leer texto'].map(l => UI.piezas(l, 'ps').filter(x => x.t.trim()).map(x => x.c).join(' ')));
    ok('«numero» o «texto» como variable no salen como palabra clave', c[0] === 'kw var kw kw' && c[1] === 'kw var', c); }
  // editor CodeMirror: con 30 líneas se llega al final con Ctrl+Fin y la última línea queda a la vista
  await p.fill('#editor-codigo', Array.from({ length: 30 }, (_, i) => 'Escribir "línea ' + (i + 1) + '"').join('\n'));
  await p.locator('#editor-codigo').press('Control+End'); await pausa(200);
  ok('con 30 líneas el editor muestra la última al ir al final', await p.locator('.editor-lab .cm-line', { hasText: 'línea 30' }).isVisible());

  console.log('4. Paso a paso');
  await p.locator('#v-lab').getByRole('tab', { name: 'Python', exact: true }).click();
  await p.fill('#editor-codigo', 'def doble(x):\n    y = x * 2\n    return y\n\nn = int(input())\nm = doble(n)\nprint("Resultado:", m)\n');
  await p.getByRole('button', { name: 'Paso a paso' }).click(); await p.waitForSelector('.traza, #datos-traza');
  ok('pide los datos que necesita', await p.locator('#datos-traza').count() === 1);
  await p.fill('#datos-traza', '21'); await p.getByRole('button', { name: 'Repetir con estos datos' }).click();
  await p.waitForSelector('.controles-traza');
  for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight');
  ok('dentro de la función se ve la pila', /Dentro de doble\(\)/.test(await p.textContent('.estado-traza')), await p.textContent('.estado-traza'));
  ok('la variable x vale 21', await p.locator('.variables tr', { hasText: 'x' }).locator('td.valor').first().textContent() === '21');
  await p.screenshot({ path: path.join(CAPTURAS, '05-paso-a-paso.png'), fullPage: true });
  await p.getByRole('button', { name: 'Último paso' }).click();
  ok('al final: terminó y la salida completa', /terminó/.test(await p.textContent('.estado-traza')) && /Resultado: 42/.test(await p.locator('.traza .salida').last().textContent()));
  await p.getByRole('button', { name: '← Volver al editor' }).click();
  ok('vuelve al editor con el código', (await p.textContent('#editor-codigo')).includes('def doble'));
  await p.locator('#menu-lateral a[href="#ruta"]').click(); await p.locator('.tema').nth(1).click();
  await p.locator('#v-ruta .chip', { hasText: 'PSeInt' }).click(); await p.getByRole('button', { name: 'Ver paso a paso' }).click();
  await p.waitForSelector('.controles-traza');
  ok('el paso a paso desde la Ruta muestra el ejemplo, no el código viejo del editor', /manzanas/.test(await p.textContent('.traza .codigo')) && !/doble/.test(await p.textContent('.traza .codigo')));

  console.log('5. Ejercicio y celebración de cinturón');
  await c.close();
  const casi = { v: 2, bienvenida: true, dias: { [clave(hoy)]: { retos: 9, aciertos: 9 } }, temas: { salida: { ultimos: [1, 1, 1, 1, 1, 1, 1, 1, 1], intentos: 9, aciertos: 9 } }, ajustes: { lang: 'py' } };
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 860 } }, casi));
  await p.goto(URL + '#ruta'); await p.locator('.tema').first().click();
  await p.locator('section.tarjeta', { hasText: 'Ejercicio 2: escríbelo tú' }).getByRole('button', { name: 'Resolver en Python' }).click();
  await p.fill('#editor-codigo', 'for i in range(3):\n    print("***")\n');
  await p.getByRole('button', { name: 'Comprobar el ejercicio' }).click();
  await p.waitForSelector('.capa .celebra');
  ok('celebración de cinturón nuevo', /9\.º kyū/.test(await p.textContent('.celebra h2')));
  await pausa(900); ok('el cinturón grande se ve', await p.locator('.celebra .cinturon.grande').isVisible()); await p.screenshot({ path: path.join(CAPTURAS, '06-cinturon.png') });
  await p.keyboard.press('Escape');
  ok('la celebración se cierra con Escape', await p.locator('.capa').count() === 0);
  await p.goto(URL + '#hoy');
  ok('el tema actual pasa a Variables', /Variables/.test(await p.textContent('.siguiente')));

  console.log('6. Migración del progreso de la versión 1.1');
  await c.close();
  const v1 = { v: 1, actualizado: 5, puntos: 120, dias: { [clave(ayer)]: { retos: 12, aciertos: 9, foco: 25, esperas: 3, perdidas: 1, segEspera: 300 } },
    temas: { salida: { ultimos: [1, 1, 1, 1, 1, 1, 1, 1, 0, 1], intentos: 10, aciertos: 9, ejercicio: { py: true } } },
    repaso: [{ tpl: 'sin-salto', lang: 'ps', tipo: 'salida', seed: 3, desde: 4, dia: clave(ayer) }], html: {}, ajustes: { meta: 20, foco: 25, lang: 'mezcla', tema: 'auto' }, plan: { checks: {}, regla: 'Mi regla' } };
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 860 } }, v1));
  await p.goto(URL);
  ok('sin bienvenida para quien ya usaba la app', await p.locator('.bienvenida').count() === 0);
  ok('conserva el cinturón (9.º kyū)', /9\.º kyū/.test(await p.textContent('#v-hoy')));
  ok('la cabecera ya no muestra el rango general ni los puntos', !/puntos|Rango \d/.test(await p.textContent('#rango-lateral')) && await p.locator('#rango-lateral .emblema, #rango-lateral .partes-rango').count() === 0, await p.textContent('#rango-lateral'));
  ok('conserva puntos y racha (el rango sigue guardado: Aprendiz)', (await guardado(p)).puntos === 120 && !(await guardado(p)).rangoMax && /1 día/.test(await p.textContent('#rango-lateral')), [(await guardado(p)).puntos, (await guardado(p)).rangoMax, await p.textContent('#rango-lateral')]);
  await p.goto(URL + '#plan');
  ok('conserva la regla', (await p.inputValue('#regla')) === 'Mi regla');

  console.log('7. Plan: aspecto, código de progreso, borrar');
  await p.selectOption('#aj-aspecto', 'oscuro');
  ok('aspecto oscuro', await p.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'dark');
  await p.screenshot({ path: path.join(CAPTURAS, '07-plan-oscuro.png'), fullPage: true });
  await c.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new globalThis.URL(URL).origin });
  await p.getByRole('button', { name: 'Copiar mi progreso' }).click(); await pausa(200);
  const codigo = await p.evaluate(() => navigator.clipboard.readText());
  ok('código de progreso copiado', codigo.startsWith('DOJO1:'));
  const borrar = p.getByRole('button', { name: 'Borrar mi progreso' }); await borrar.click(); await p.getByRole('button', { name: /Toca otra vez/ }).click();
  ok('borrar vuelve a la bienvenida', !!(await p.waitForSelector('.bienvenida', { timeout: 3000 }).catch(() => null)));
  await p.goto(URL + '#plan'); await p.fill('#pegar-progreso', codigo);
  await p.getByRole('button', { name: 'Cargar este progreso' }).click(); await p.getByRole('button', { name: /Toca otra vez/ }).click();
  ok('el código lo devuelve todo', /120 puntos/.test(await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).puntos + ' puntos')));

  console.log('8. HTML');
  const erroresAntesHtml = errores.length;
  await p.goto(URL + '#lab'); await p.locator('#v-lab').getByRole('tab', { name: 'HTML y CSS', exact: true }).click();
  await p.fill('#editor-codigo', '<h1>Ana</h1><p>Hola</p><p>Aprendo</p><img src=x onerror="document.title=\'hackeado\'"><img/onerror="document.title=\'hackeado2\'" src=y><svg><a xlink:href="javascript:alert(1)">s</a></svg><a href="javascript:alert(1)">x</a>');
  await pausa(600);
  ok('la vista previa se pinta', await p.evaluate(() => document.querySelector('#vista-html').shadowRoot.querySelector('h1').textContent) === 'Ana');
  ok('no ejecuta código metido en el HTML', !/hackeado/.test(await p.title()) && await p.evaluate(() => { const r = document.querySelector('#vista-html').shadowRoot; return ![...r.querySelectorAll('*')].some(n => [...n.attributes].some(a => /^on/i.test(a.name) || /javascript:/i.test(a.value))); }));

  await p.fill('#editor-css', 'h1 { color: rgb(30, 90, 150); }');
  await pausa(400);
  ok('HTML y CSS comparten la vista previa', await p.evaluate(() => getComputedStyle(document.querySelector('#vista-html').shadowRoot.querySelector('h1')).color) === 'rgb(30, 90, 150)');

  // las imágenes x / y no existen a propósito (para provocar onerror): sus 404 son esperados
  for (let k = errores.length - 1; k >= erroresAntesHtml; k--) if (/404/.test(errores[k])) errores.splice(k, 1);
  console.log('9. Sin internet y actualización');
  await c.close();
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 860 } }, { v: 2, bienvenida: true }));
  await p.goto(URL); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await pausa(700);
  ok('el service worker controla la página', await p.evaluate(() => !!navigator.serviceWorker.controller));
  const cdp = await c.newCDPSession(p);
  ok('el navegador la acepta como instalable', (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.length === 0);
  await c.setOffline(true); await p.reload(); await p.waitForSelector('.portada');
  await p.goto(URL + '#lab'); await p.locator('#v-lab').getByRole('tab', { name: 'PSeInt', exact: true }).click();
  await p.click('#btn-ejecutar'); await p.locator('#consola', { hasText: /fin del programa/ }).waitFor({ timeout: 15000 });
  ok('sin internet: carga y ejecuta código (hilo aparte incluido)', /Hola desde PSeInt/.test(await p.textContent('#consola')));
  ok('sin internet: usa las fuentes propias', await p.evaluate(() => document.fonts.check('16px "IBM Plex Sans"')));
  await c.setOffline(false);
  await c.close();

  console.log('11. Inglés: práctica con voz, micrófono, puntos y subir de rango');
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, domina(1, { v: 2, bienvenida: true, puntos: 195, examenes: {}, proyectos: { 1: 3 }, tramo: { k: 1, codigo: 120, ingles: 0, habla: 75 } }), vozFalsa));
  await p.goto(URL + '#ingles'); await p.waitForSelector('.portada-en');
  ok('la pestaña Inglés está en el menú', await p.locator('#menu-lateral a[href="#ingles"]').count() === 1);
  ok('dice qué voz y micrófono hay', /voz del dispositivo/.test(await p.textContent('.estado-voz')) && /micrófono del dispositivo/.test(await p.textContent('.estado-voz')));
  ok('las 14 unidades, en cuatro niveles', await p.locator('#v-ingles .temas .tema').count() === CURSO.unidades.length && /A1 · Principiante/.test(await p.textContent('#v-ingles')) && /B2 · Intermedio alto/.test(await p.textContent('#v-ingles')));
  await p.screenshot({ path: path.join(CAPTURAS, '11-ingles.png') });
  await p.locator('#v-ingles').getByRole('button', { name: 'Practicar', exact: true }).click(); await p.waitForSelector('#v-ingles .ejercicio');
  const tiposIngles = new Set(); let puntosAntes = 280, sumaOk = true, fiesta = false;
  const tiposAlEmpezar = [];   // los ejercicios nuevos (sin «Repaso» ni «Otra vez») de la unidad actual, con menos de 4 respuestas
  for (let k = 0; k < 14; k++) {
    const dAntes = await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')));
    const uAct = Nm.unidadActual(dAntes, Im), alEmpezar = Nm.estadoUnidad(dAntes, Im, uAct.id).n < 4;
    const deLaActual = (await p.locator('#v-ingles .reto-cab .insignia:not(.kihada):not(.ai)').textContent()).trim() === `Unidad ${uAct.n}`;
    const nuevo = !(await p.locator('#v-ingles .reto-cab .insignia.kihada').count());
    const t = await resuelveIngles(p, true); tiposIngles.add(t);
    if (alEmpezar && deLaActual && nuevo) tiposAlEmpezar.push(t);
    if (!(await p.locator('#v-ingles .respuesta.si').count())) { sumaOk = false; console.log('     no aceptó la respuesta buena de', t, await p.textContent('#v-ingles .ejercicio')); }
    if (await p.locator('.capa').count()) { fiesta = fiesta || /Examen de ascenso disponible/.test(await p.textContent('.capa')); if (k === 2 || fiesta) await p.screenshot({ path: path.join(CAPTURAS, '12-nuevo-rango.png') }); await cierraFiesta(p); }
    await p.locator('#ing-siguiente').click(); await p.waitForSelector('#v-ingles .ejercicio');
  }
  console.log('     tipos de inglés vistos:', [...tiposIngles].join(', '));
  ok('el alumno robot acierta todos los tipos que salen', sumaOk);
  ok('al empezar una unidad sale primero el vocabulario', tiposAlEmpezar.length > 0 && tiposAlEmpezar.every(t => ['significado', 'palabra', 'escucha'].includes(t)), tiposAlEmpezar);
  ok('al responder se oye la palabra o la frase', await p.evaluate(() => window.__dicho.length >= 10));
  const dIng = await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')));
  ok('practicar inglés suma a la parte de inglés', ((dIng.tramo || {}).ingles || 0) > 0, dIng.tramo);
  ok('los puntos solos no abren el examen ni suben de rango (hace falta dominar lo que entra y el proyecto)', !fiesta && (await guardado(p)).rangoMax === 0);
  // forzar frases (unidad con ejercicios ya hechos): practicar la unidad 1 hasta ver frases y el micrófono
  const vistosFrase = new Set();
  for (let k = 0; k < 80 && !(vistosFrase.has('habla') && vistosFrase.has('ordenar') && vistosFrase.size >= 4); k++) {
    const t = await resuelveIngles(p, true); vistosFrase.add(t); await cierraFiesta(p);
    if (!(await p.locator('#v-ingles .respuesta.si').count())) { sumaOk = false; console.log('     no aceptó la respuesta buena de', t); }
    await p.locator('#ing-siguiente').click(); await p.waitForSelector('#v-ingles .ejercicio');
  }
  console.log('     después:', [...vistosFrase].join(', '));
  ok('salen frases: ordenar, hablar y otras', vistosFrase.has('ordenar') && vistosFrase.has('habla'), [...vistosFrase]);
  ok('el robot sigue acertando con frases y voz', sumaOk);
  // un fallo resta (en el progreso guardado; la respuesta ya no enseña puntos)
  const antesFallo = (await guardado(p)).puntos;
  let tFallo = await resuelveIngles(p, false);
  ok(`fallar resta puntos (${tFallo})`, await p.locator('#v-ingles .respuesta.no, #v-ingles .respuesta.casi').count() === 1 && (await guardado(p)).puntos < antesFallo && !/[−+]\d+ puntos/.test(await p.textContent('#v-ingles .respuesta')), [antesFallo, (await guardado(p)).puntos, await p.textContent('#v-ingles .respuesta')]);
  await p.screenshot({ path: path.join(CAPTURAS, '13-ingles-fallo.png') });
  await p.locator('#ing-siguiente').click(); await p.waitForSelector('#v-ingles .ejercicio');
  // hablar: hasta encontrar un ejercicio de hablar y decirlo bien
  for (let k = 0; k < 90; k++) { if ((await p.textContent('#v-ingles .reto-cab .etiqueta')).trim() === 'Habla') break; await resuelveIngles(p, true); await cierraFiesta(p); await p.locator('#ing-siguiente').click(); await p.waitForSelector('#v-ingles .ejercicio'); }
  if ((await p.textContent('#v-ingles .reto-cab .etiqueta')).trim() === 'Habla') {
    await resuelveIngles(p, true);
    ok('hablar bien: palabras en verde y correcto', await p.locator('#v-ingles .palabras-dichas .mal').count() === 0 && /Correcto/.test(await p.textContent('#v-ingles .respuesta')), await p.textContent('#v-ingles .respuesta'));
    await p.screenshot({ path: path.join(CAPTURAS, '14-ingles-habla.png') });
  } else ok('aparece un ejercicio de hablar', false);
  await c.close();

  console.log('12. Conversación guiada, unidad dominada y bajar de rango');
  const u1 = CURSO.unidades[0];
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, { v: 2, bienvenida: true, puntos: 1000, rangoMax: 2, ingles: { unidades: { u1: { ultimos: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], intentos: 10, aciertos: 10, conversa: 0 } }, tarjetas: {} } }, vozFalsa));
  await p.goto(URL + '#ingles'); await p.waitForSelector('.portada-en');
  await p.locator('#v-ingles .portada-en').getByRole('button', { name: 'Conversar' }).click(); await p.waitForSelector('#v-ingles .chat');
  ok('la conversación empieza con la voz del compañero', (await p.evaluate(() => window.__dicho.at(-1))) === u1.dialogo[0].app);
  await p.evaluate(() => { window.__oir = 'banana pizza'; }); await p.locator('#v-ingles .microfono').click(); await p.locator('#v-ingles .chat .nota').waitFor();
  ok('una respuesta sin sentido pide repetir', /No te entendí/.test(await p.textContent('#v-ingles .chat')));
  const antesConversa = (await guardado(p)).puntos;
  for (const t of u1.dialogo) {
    await p.evaluate(x => { window.__oir = x; }, t.ejemplo);
    await p.locator('#v-ingles .microfono').click(); await pausa(250);
  }
  await p.locator('#v-ingles .conversa .respuesta').waitFor();
  ok('conversación completada: +40 y unidad dominada (+100), sin enseñar los puntos', /Conversación completada/.test(await p.textContent('#v-ingles .conversa')) && (await guardado(p)).puntos - antesConversa === 140 && !/[−+]\d+ puntos/.test(await p.textContent('#v-ingles .conversa .respuesta')), [(await guardado(p)).puntos - antesConversa, await p.textContent('#v-ingles .conversa')]);
  ok('celebra la unidad dominada', await p.locator('.capa').count() === 1 && /Unidad de inglés dominada/.test(await p.textContent('.capa')));
  await p.screenshot({ path: path.join(CAPTURAS, '15-conversacion.png') }); await cierraFiesta(p);
  await p.locator('#v-ingles .migas').getByRole('button', { name: 'Inglés', exact: true }).click(); await p.waitForSelector('.portada-en');
  ok('ahora toca la unidad 2', /Números y símbolos/.test(await p.textContent('#v-ingles .siguiente')));
  await c.close();
  // el rango aprobado tiene suelo: fallar resta del tramo, pero no te baja del rango que aprobaste con examen
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, listoPara(2), vozFalsa));
  await p.goto(URL + '#ingles'); await p.waitForSelector('.portada-en');
  await p.locator('#v-ingles').getByRole('button', { name: 'Practicar', exact: true }).click(); await p.waitForSelector('#v-ingles .ejercicio');
  tFallo = await resuelveIngles(p, false);
  ok('fallar no te baja del rango aprobado (ni lo anuncia)', !/Bajaste/.test(await p.textContent('#aviso').catch(() => '')) && (await guardado(p)).rangoMax === 1, [tFallo, (await guardado(p)).rangoMax]);
  await p.goto(URL + '#hoy'); await p.waitForSelector('#niveles-hoy');
  ok('Hoy muestra tus niveles y el inglés, sin la tarjeta del rango general ni sus puntos', /Tus niveles/.test(await p.textContent('#niveles-hoy')) && await p.locator('#v-hoy .rango-tarjeta').count() === 0 && !/Tu rango|\d puntos/.test(await p.textContent('#v-hoy')) && /Inglés para programar/.test(await p.textContent('#v-hoy')), await p.textContent('#niveles-hoy'));
  ok('Hoy ya no tiene la escalera de los rangos generales', await p.locator('#v-hoy .escalera').count() === 0);
  await p.screenshot({ path: path.join(CAPTURAS, '16-hoy-rango.png'), fullPage: true });
  await p.goto(URL + '#plan'); await p.waitForSelector('#puntos');
  ok('el Plan explica los niveles por lenguaje, no los puntos del rango general', /Niveles por lenguaje/.test(await p.textContent('#puntos')) && /13 niveles/.test(await p.textContent('#puntos')) && !/Reto de código fallado|−5/.test(await p.textContent('#puntos')));
  await c.close();
  // sin voz ni micrófono: no salen ejercicios de escuchar ni de hablar, y se puede conversar escribiendo
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, { v: 2, bienvenida: true, ingles: { unidades: { u2: { ultimos: [1, 1, 1, 1, 1], intentos: 5, aciertos: 5, conversa: 0 } } } },
    () => { Object.defineProperty(window, 'speechSynthesis', { value: undefined, configurable: true }); window.webkitSpeechRecognition = undefined; window.SpeechRecognition = undefined; }));
  await p.goto(URL + '#ingles'); await p.waitForSelector('.portada-en');
  ok('sin voz lo dice', /sin audio/.test(await p.textContent('.estado-voz')) && /sin micrófono/.test(await p.textContent('.estado-voz')));
  await p.locator('#v-ingles').getByRole('button', { name: 'Practicar', exact: true }).click(); await p.waitForSelector('#v-ingles .ejercicio');
  const sinVoz = new Set();
  for (let k = 0; k < 25; k++) { sinVoz.add(await resuelveIngles(p, true)); await cierraFiesta(p); await p.locator('#ing-siguiente').click(); await p.waitForSelector('#v-ingles .ejercicio'); }
  ok('sin voz no hay escucha, dictado ni habla', !sinVoz.has('escucha') && !sinVoz.has('dictado') && !sinVoz.has('habla') && !(await p.locator('#v-ingles .microfono, #v-ingles .oir').count()), [...sinVoz]);
  await p.locator('#v-ingles .migas').getByRole('button', { name: 'Inglés', exact: true }).click();
  await p.locator('#v-ingles .portada-en').getByRole('button', { name: 'Conversar' }).click(); await p.waitForSelector('#v-ingles .chat');
  await p.fill('#conv-texto', CURSO.unidades[0].dialogo[0].ejemplo); await p.keyboard.press('Enter');
  ok('sin micrófono se conversa escribiendo', (await p.locator('#v-ingles .burbuja.yo.bien').count()) === 1);
  ok('fuera de Claude ofrece copiar la instrucción para el modo de voz de Claude', await p.getByRole('button', { name: 'Copiar la instrucción para Claude' }).count() === 1);
  await c.close();

  console.log('13. Sin examen de ascenso general: Hoy y #examen llevan a los exámenes por lenguaje');
  const R1 = Nm.RANGOS[1];
  const modoPruebas = () => { localStorage.setItem('dojo-pruebas', '1'); };
  // un progreso con todo lo del examen general de «R1» listo: antes Hoy lo proponía
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, listoPara(1), modoPruebas));
  await p.goto(URL + '#hoy'); await p.waitForSelector('.siguiente');
  const txSig = await p.textContent('.siguiente');
  ok(`con todo listo para «${R1.n}», Hoy ya no propone el examen de ascenso ni sube de rango`, (await guardado(p)).rangoMax === 0 && !/Examen para|examen de ascenso|Termina tu proyecto|Repasa lo que fallaste en el examen|Para el examen te falta/i.test(txSig)
    && await p.locator('.siguiente').getByRole('button', { name: 'Ver el examen' }).count() === 0, txSig);
  ok('Hoy propone otra cosa del día, con su botón', await p.locator('.siguiente .btn.primario').count() === 1 && (await p.textContent('.siguiente .btn.primario')).trim().length > 0, txSig);
  await p.goto(URL + '#examen'); await p.waitForSelector('#v-examen .examen-intro');
  const txLista = await p.textContent('#v-examen');
  ok('#examen enseña los exámenes por lenguaje, no el de ascenso, su proyecto ni lo que debe saber un rango', /Exámenes por lenguaje/.test(txLista) && await p.locator('#ex-empezar, #ex-requisitos, #proyecto-hoja, #ex-proyecto').count() === 0
    && !new RegExp(`Examen de ascenso|Lo que debe saber un ${R1.n}|proyecto del rango`).test(txLista), txLista.slice(0, 400));
  const nLangs = (await guardado(p)).niveles.lenguajes.length;
  ok('una tarjeta por lenguaje elegido; sin su examen abierto, lleva a lo que falta', nLangs > 0 && await p.locator('#v-examen .examen-lenguaje').count() === nLangs
    && await p.locator('#v-examen').getByRole('button', { name: 'Ver lo que falta' }).count() === nLangs && /se abre cuando tengas lo demás/.test(txLista), [nLangs, txLista.slice(0, 300)]);
  await p.screenshot({ path: path.join(CAPTURAS, '17-examenes-lenguaje.png') });
  await p.locator('#v-examen').getByRole('button', { name: 'Ver lo que falta' }).first().click(); await p.waitForSelector('#niveles-lenguaje');
  ok('«Ver lo que falta» abre el perfil', /#perfil$/.test(p.url()));
  await c.close();
  // un examen general que se quedó a medias antes de retirarlo: ya no cuenta, ni resta puntos ni lo anota
  const l1 = listoPara(1);
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, l1, () => {
    if (!localStorage.getItem('dojo-examen-en-curso')) localStorage.setItem('dojo-examen-en-curso', JSON.stringify({ rango: 1, total: 12, inicio: Date.now(), plan: [] }));
  }));
  await p.goto(URL + '#hoy'); await p.waitForSelector('.siguiente'); await pausa(300);
  const tras = await guardado(p);
  ok('un examen de ascenso a medias de antes no cuenta: ni suspenso, ni resta, ni repaso', tras.puntos === l1.puntos && tras.rangoMax === 0 && !((tras.examenes || {}).historial || []).length && !((tras.examenes || {}).repaso || []).length
    && !/suspendido|resta puntos/.test(await p.textContent('#aviso').catch(() => '')), [tras.puntos, l1.puntos, tras.examenes]);
  ok('y se borra la marca del examen a medias', await p.evaluate(() => { const x = localStorage.getItem('dojo-examen-en-curso'); return !x || x === 'null'; }));
  await c.close();

  console.log('14. Habla de programador y fallos que restan');
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, { v: 2, bienvenida: true, puntos: 500, examenes: {} }));
  await p.goto(URL + '#habla'); await p.waitForSelector('.portada-habla');
  ok('la pestaña Habla muestra los 8 bloques', await p.locator('#v-habla .tema').count() === require('../habla.js').bloques.length && await p.locator('#menu-lateral a[href="#habla"]').count() === 1);
  await p.locator('#v-habla .tema').first().click();
  ok('el bloque enseña términos en español e inglés y la forma profesional', /variable/.test(await p.textContent('#v-habla .glosario')) && /return value/.test(await p.textContent('#v-habla .glosario')) && await p.locator('#v-habla .bien-dicho').count() === 4 && await p.locator('#v-habla .mal-dicho').count() === 4);
  await p.screenshot({ path: path.join(CAPTURAS, '22-habla-bloque.png'), fullPage: true });
  await p.getByRole('button', { name: 'Practicar este bloque' }).click(); await p.waitForSelector('#v-habla .ejercicio');
  const J = require('../habla.js'); let bienH = 0, malH = 0;
  for (let k = 0; k < 8; k++) {
    const op = await p.evaluate(() => { const b = [...document.querySelectorAll('#v-habla .opcion')]; return b.length; });
    await p.locator('#v-habla .opcion').nth(k % op).click(); await p.waitForSelector('#v-habla .respuesta');
    if (await p.locator('#v-habla .respuesta.si').count()) bienH++; else malH++;
    await cierraFiesta(p); await p.click('#hab-siguiente'); await p.waitForSelector('#v-habla .ejercicio');
  }
  ok('la práctica de habla corrige, suma y resta', bienH + malH === 8 && await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).dias[Object.keys(JSON.parse(localStorage.getItem('dojo-progreso')).dias)[0]].jerga === 8));
  await p.screenshot({ path: path.join(CAPTURAS, '23-habla-practica.png') });
  await p.goto(URL + '#lab'); await p.waitForSelector('#v-lab');
  const antesLab = await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).puntos);
  const botonComprobar = p.getByRole('button', { name: /Comprobar/ });
  if (!(await botonComprobar.count())) { await p.goto(URL + '#ruta'); await p.locator('.tema').first().click(); await p.getByRole('button', { name: /Resolver/ }).first().click(); await p.waitForSelector('#editor-codigo'); }
  await p.fill('#editor-codigo', 'Escribir "mal"'); await p.getByRole('button', { name: /Comprobar/ }).click(); await pausa(800);
  ok('un ejercicio del laboratorio que no pasa resta 5 puntos', await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).puntos) === antesLab - 5);
  await c.close();

  console.log('15. Escribir código: completar líneas, escribir desde cero y sin el proyecto del rango');
  const W = require('../escribir.js'); const G = require('../estudio.js');
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, { v: 2, bienvenida: true, puntos: 2000, examenes: {}, ajustes: { lang: 'py' },
    temas: { salida: { ultimos: [1, 1, 1, 1, 1, 1, 1, 1], intentos: 8, aciertos: 8 } } }, modoPruebas));
  await p.goto(URL + '#retos'); await p.waitForSelector('.reto');
  // forzar los dos tipos de escritura: se busca hasta que salgan (en el tema 1 dominado salen a menudo)
  let vioCompleta = false, vioEscribe = false;
  for (let k = 0; k < 150 && !(vioCompleta && vioEscribe); k++) {
    const tipo = (await p.textContent('.reto-cab .etiqueta')).trim();
    if (tipo === 'Escribe la línea que falta' && !vioCompleta) {
      const linea = await p.evaluate(() => null);
      await p.fill('#linea-escrita', 'print(zzz)'); await p.keyboard.press('Enter'); await p.waitForSelector('.respuesta');
      ok('completar mal: lo corrige ejecutándolo y enseña la línea (lo que resta lo fija el núcleo: solo el primer fallo del ítem y sin pasar de cero)', /La línea era/.test(await p.textContent('.respuesta')));
      vioCompleta = true; await p.screenshot({ path: path.join(CAPTURAS, '24-completa.png') });
    } else if (tipo === 'Escríbelo tú' && !vioEscribe) {
      const enun = (await p.textContent('.reto .enunciado')).trim(), tarea = W.tareas.find(t => t.enunciado === enun);
      await p.fill('#hoja-escribe', tarea.sol.py); await p.locator('#v-retos').getByRole('button', { name: 'Comprobar' }).click(); await p.waitForSelector('.respuesta');
      ok('escribir desde cero: la solución pasa todas las pruebas (y suma, si a la parte de código le queda sitio)', /Funciona: lo escribiste tú/.test(await p.textContent('.respuesta')) && !/puntos|ya está lleno/.test(await p.textContent('.respuesta')), await p.textContent('.respuesta'));
      vioEscribe = true; await p.screenshot({ path: path.join(CAPTURAS, '25-escribe.png'), fullPage: true });
    } else { await responderReto(p); await p.waitForSelector('.respuesta').catch(() => {}); }
    await cierraFiesta(p); await p.click('#siguiente'); await p.waitForSelector('.reto');
  }
  ok('en Retos salen los dos tipos de escritura', vioCompleta && vioEscribe, [vioCompleta, vioEscribe]);
  // el proyecto del rango era el requisito del examen de ascenso: ya no se pide (las entregas son por lenguaje, sección 21)
  await p.evaluate(o => localStorage.setItem('dojo-progreso', JSON.stringify(o)), listoPara(1, true));   // todo dominado y las partes llenas; solo faltaría el proyecto
  await p.reload(); await p.goto(URL + '#hoy'); await p.waitForSelector('.siguiente');
  ok('con los puntos pero sin proyecto, Hoy ya no pide el proyecto del rango', !/Termina tu proyecto|proyecto del rango|Seguir el proyecto/.test(await p.textContent('.siguiente')), await p.textContent('.siguiente'));
  await p.goto(URL + '#examen'); await p.waitForSelector('#v-examen .examen-intro');
  ok('ni #examen lo ofrece', await p.locator('#proyecto-hoja, #proy-comprobar, #ex-proyecto').count() === 0 && !/Proyecto para|proyecto del rango/.test(await p.textContent('#v-examen')));
  await p.goto(URL + '#hoy'); await p.locator('.tiempos .btn', { hasText: '1 hora' }).click(); await p.waitForSelector('.banda.foco'); await pausa(400);
  ok('una hora de foco abre la lección, no el proyecto del rango', await p.locator('#v-ruta').isVisible() && await p.locator('#proyecto-hoja').count() === 0, await p.evaluate(() => location.hash));
  await p.locator('.banda.foco').getByRole('button', { name: 'Terminar' }).click(); await p.waitForSelector('.banda.foco', { state: 'detached' });
  // recordatorio diario
  await p.goto(URL + '#plan'); await p.waitForSelector('#recordatorio');
  ok('Plan ya no muestra Prepara el terreno', await p.getByRole('heading', { name: 'Prepara el terreno', exact: true }).count() === 0);
  const [descarga] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Añadir al calendario' }).click()]);
  const ics = fs.readFileSync(await descarga.path(), 'utf8');
  ok('el recordatorio es un evento diario con aviso', /BEGIN:VCALENDAR/.test(ics) && /RRULE:FREQ=DAILY/.test(ics) && /BEGIN:VALARM/.test(ics) && /T180000/.test(ics), ics.slice(0, 200));
  await c.close();

  console.log('16. Los colores del código: lección, tema de VS Code y «¿Qué pieza es?»');
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, { v: 2, bienvenida: true, puntos: 50 }));
  await p.goto(URL + '#ruta'); await p.waitForSelector('.leccion-colores-tarjeta');
  await p.locator('.leccion-colores-tarjeta').getByRole('button', { name: 'Abrir la lección' }).click(); await p.waitForSelector('.categorias');
  ok('la lección enseña las seis categorías y VS Code', await p.locator('.categoria').count() === 6 && /resaltado de sintaxis/.test(await p.textContent('#v-ruta')) && /Dark\+/.test(await p.textContent('#v-ruta')));
  const color = sel => p.evaluate(sl => getComputedStyle(document.querySelector(sl)).color, sel);
  ok('con el tema del Dojo, los textos son ámbar', await color('#v-ruta .lenguajes3 .codigo .str') === 'rgb(243, 198, 119)');
  await p.getByRole('button', { name: 'Colores de VS Code' }).click(); await pausa(150);
  ok('con el tema de VS Code: textos naranja, control morado, variables celeste, fondo #1E1E1E', await color('#v-ruta .lenguajes3 .codigo .str') === 'rgb(206, 145, 120)' && await color('#v-ruta .lenguajes3 .codigo .ctl') === 'rgb(197, 134, 192)' && await color('#v-ruta .lenguajes3 .codigo .var') === 'rgb(156, 220, 254)' && await p.evaluate(() => getComputedStyle(document.querySelector('#v-ruta .lenguajes3 .codigo')).backgroundColor) === 'rgb(30, 30, 30)');
  await p.screenshot({ path: path.join(CAPTURAS, '27-leccion-colores.png'), fullPage: true });
  await p.goto(URL + '#plan'); await p.waitForSelector('#aj-tema-codigo');
  ok('el tema elegido se guarda y está en Ajustes', await p.inputValue('#aj-tema-codigo') === 'vscode');
  await p.locator('#menu-lateral a[href="#ruta"]').click(); await p.locator('.leccion-colores-tarjeta').getByRole('button', { name: 'Practicar: ¿qué pieza es?' }).click(); await p.waitForSelector('.reto');
  const NOMBRE_CAT = { kw: 'Palabra clave', str: 'Texto (entre comillas)', nu: 'Número', fn: 'Función', var: 'Variable', com: 'Comentario' };
  let piezasBien = 0, piezasVistas = 0;
  for (let k = 0; k < 30 && piezasVistas < 6; k++) {
    if ((await p.textContent('.reto-cab .etiqueta')).trim() === '¿Qué pieza es?' || await p.locator('.codigo .marcada').count()) {
      piezasVistas++;
      const clase = await p.evaluate(() => document.querySelector('.codigo .marcada').className.split(' ').find(x => ['kw', 'str', 'nu', 'fn', 'var', 'com'].includes(x)));
      const ops = await p.locator('.opcion pre').allTextContents();
      await p.locator('.opcion').nth(ops.indexOf(NOMBRE_CAT[clase])).click(); await p.waitForSelector('.respuesta');
      if (await p.locator('.respuesta.si').count()) piezasBien++;
      if (piezasVistas === 1) await p.screenshot({ path: path.join(CAPTURAS, '28-que-pieza.png') });
    } else { await responderReto(p); await p.waitForSelector('.respuesta').catch(() => {}); }
    await cierraFiesta(p); await p.click('#siguiente'); await p.waitForSelector('.reto');
  }
  ok('«¿Qué pieza es?»: la categoría marcada es la buena (el robot lee el color y acierta)', piezasVistas >= 1 && piezasBien === piezasVistas, [piezasBien, piezasVistas]);
  await c.close();

  console.log('17. ¿Cuánto tiempo tienes? Sesiones de 5 y 20 minutos y una hora');
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, { v: 2, bienvenida: true, puntos: 50 }));
  await p.goto(URL + '#hoy'); await p.waitForSelector('.tiempos');
  ok('la portada pregunta cuánto tiempo tienes, con tres opciones y sin el modo de esperas de Claude', /¿Cuánto tiempo tienes\?/.test(await p.textContent('.portada')) && await p.locator('.tiempos .btn').count() === 3 && !/Claude/.test(await p.textContent('.portada')));
  await p.screenshot({ path: path.join(CAPTURAS, '29-cuanto-tiempo.png') });
  await p.locator('.tiempos .btn', { hasText: '20 minutos' }).click(); await p.waitForSelector('.banda.sesion');
  ok('20 minutos: barra con reloj y las tres partes', /Sesión de 20 minutos/.test(await p.textContent('.banda.sesion')) && /Retos 0\/8/.test(await p.textContent('.banda.sesion')) && /Habla 0\/5/.test(await p.textContent('.banda.sesion')));
  for (let k = 0; k < 3; k++) { await responderReto(p); await p.waitForSelector('.respuesta'); await cierraFiesta(p); await p.click('#siguiente'); await p.waitForSelector('.reto'); }
  await pausa(1100);
  ok('la sesión cuenta lo que haces', /Retos 3\/8/.test(await p.textContent('.banda.sesion')), await p.textContent('.banda.sesion'));
  await p.locator('.banda.sesion').getByRole('button', { name: /^Inglés/ }).click(); await p.waitForSelector('#v-ingles .ejercicio');
  ok('desde la barra se salta a inglés', await p.locator('#v-ingles .ejercicio').count() === 1);
  await p.locator('.banda.sesion').getByRole('button', { name: 'Terminar' }).click();
  ok('al terminar, un resumen', /3 retos/.test(await p.textContent('#aviso')));
  await p.goto(URL + '#hoy'); await p.locator('.tiempos .btn', { hasText: '1 hora' }).click(); await p.waitForSelector('.banda.foco');
  await pausa(400);
  ok('una hora: bloque de foco de 60 minutos con la lección abierta', /^(60|59):/.test(await p.textContent('#reloj-foco')) && await p.locator('#v-ruta').isVisible(), [await p.textContent('#reloj-foco'), await p.evaluate(() => location.hash)]);
  await c.close();

  console.log('18. Estudio intensivo: guía desde cero, laboratorio libre, diccionario, chuleta y prueba, sin puntos');
  ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, { v: 2, bienvenida: true, puntos: 777 }));
  /* Los puntos que muestra la app (ya migrados), no la cifra cruda inyectada: estudiar guarda en el perfil lo leído */
  const puntosAhora = async () => Number((await p.textContent('#rango-lateral .rango-texto small')).replace(/\D/g, ''));
  let puntosEst0 = null;
  await p.goto(URL + '#estudio'); await p.waitForSelector('.lenguajes-estudio'); puntosEst0 = await puntosAhora();
  const LECTURA = require('../estudio.js').LANGS_GUIAS.filter(l => !require('../estudio.js').LANGS.includes(l));
  ok('Estudio está en el menú y ofrece los lenguajes de programación, los web y los de solo lectura', await p.locator('#menu-lateral a[href="#estudio"]').count() === 1 && await p.locator('.lenguaje-estudio').count() === require('../estudio.js').LANGS.length + require('../web.js').LANGS.length + LECTURA.length);
  /* Java, C# y Dart: guías para leer, sin nada que necesite ejecutarlos */
  ok('«Más lenguajes, para leer» trae Java, C# y Dart con su logo', LECTURA.length === 3 && await p.locator('.lenguajes-estudio.lectura .lenguaje-estudio .marca-lenguaje').count() === 3 && /Java/.test(await p.textContent('.lenguajes-estudio.lectura')) && /C#/.test(await p.textContent('.lenguajes-estudio.lectura')) && /Dart/.test(await p.textContent('.lenguajes-estudio.lectura')));
  await p.locator('.lenguajes-estudio.lectura .lenguaje-estudio', { hasText: 'Java' }).click(); await p.waitForSelector('.capitulos');
  ok('la guía de Java no ofrece laboratorio, «Cómo armar» ni «Ponte a prueba»', /Guía de Java/.test(await p.textContent('#v-estudio h1')) && await p.getByRole('button', { name: 'Laboratorio libre' }).count() === 0 && await p.locator('#v-estudio .armar-acceso').count() === 0 && await p.locator('#v-estudio .tarjeta.acceso', { hasText: 'Ponte a prueba' }).count() === 0 && await p.locator('#v-estudio .tarjeta.acceso', { hasText: 'Diccionario' }).count() === 1);
  await p.getByRole('button', { name: 'Empezar desde cero' }).click(); await p.waitForSelector('.objetivo');
  const ejJava = await p.textContent('.ejemplo-estudio');
  ok('el ejemplo de Java se lee con lo que muestra, sin «Ejecutar»', /Lo que muestra/.test(ejJava) && /Hola, Java/.test(ejJava) && /no se ejecutan/.test(ejJava) && await p.locator('.ejemplo-estudio button').count() === 0, ejJava);
  await p.selectOption('#cap-ir', '11'); await p.waitForSelector('.objetivo');
  ok('el último capítulo de Java no ofrece una prueba que no existe: lleva a la chuleta', await p.getByRole('button', { name: /Ponte a prueba/ }).count() === 0 && await p.getByRole('button', { name: 'Repasar con la chuleta →' }).count() === 1);
  await p.getByRole('button', { name: 'Repasar con la chuleta →' }).click(); await p.waitForSelector('table.chuleta');
  ok('y la chuleta de Java se ve', /Chuleta de Java/.test(await p.textContent('#v-estudio h1')));
  await p.locator('#v-estudio .migas button', { hasText: 'Estudio' }).click(); await p.waitForSelector('.lenguajes-estudio');
  await p.locator('.lenguaje-estudio', { hasText: 'PSeInt' }).click(); await p.waitForSelector('.capitulos');
  ok('la guía de PSeInt tiene 12 capítulos', await p.locator('.capitulo').count() === 12);
  await p.getByRole('button', { name: 'Empezar desde cero' }).click(); await p.waitForSelector('.objetivo');
  ok('empieza desde cero: qué es programar', /Qué es programar/.test(await p.textContent('#v-estudio h1')));
  await p.locator('.ejemplo-estudio').first().getByRole('button', { name: '▶ Ejecutar' }).click();
  ok('los ejemplos se ejecutan ahí mismo', /Hola, mundo/.test(await p.textContent('.ejemplo-estudio')));
  await p.screenshot({ path: path.join(CAPTURAS, '30-estudio-capitulo.png'), fullPage: true });
  await p.getByRole('button', { name: /Mostrar en pantalla: Escribir →/ }).click(); await p.waitForSelector('.palabras-estudio');
  ok('cada capítulo explica sus palabras y errores típicos', /Sin Saltar/.test(await p.textContent('.palabras-estudio')) && await p.locator('.errores-estudio li').count() >= 2);
  // moverse entre capítulos desde arriba y con el botón «atrás»
  await p.click('#cap-siguiente'); await p.waitForSelector('.objetivo');
  ok('arriba: «Siguiente →» pasa al capítulo 3', /capítulo 3 de 12/.test(await p.textContent('#v-estudio .etiqueta')));
  await p.click('#cap-anterior'); await p.waitForSelector('.objetivo');
  ok('arriba: «← Anterior» vuelve al capítulo 2', /capítulo 2 de 12/.test(await p.textContent('#v-estudio .etiqueta')));
  await p.selectOption('#cap-ir', '8'); await p.waitForSelector('.objetivo');
  ok('el selector lleva a cualquier capítulo', /Arreglos/.test(await p.textContent('#v-estudio h1')) && await p.inputValue('#cap-ir') === '8');
  await p.goBack(); await p.waitForSelector('.objetivo');
  ok('el botón atrás del navegador vuelve al capítulo de antes', /capítulo 2 de 12/.test(await p.textContent('#v-estudio .etiqueta')), await p.textContent('#v-estudio .etiqueta'));
  const capituloTras = async mover => { await mover(); await p.waitForTimeout(150); return (await p.textContent('#v-estudio .etiqueta')).match(/capítulo (\d+)/)?.[1]; };
  const recorrido = [];
  for (let i = 0; i < 3; i++) recorrido.push(await capituloTras(() => p.goBack()));
  ok('atrás repite el camino al revés (3, 2, 1)', recorrido.join() === '3,2,1', recorrido);
  await p.goBack(); await p.waitForSelector('.capitulos');
  ok('y un atrás más vuelve a la portada de la guía', await p.locator('.capitulo').count() === 12);
  ok('adelante vuelve al capítulo 1', await capituloTras(() => p.goForward()) === '1');
  // ejercicios de matrices como los de clase: corrección con la rúbrica de 5 puntos
  await p.selectOption('#cap-ir', '8'); await p.waitForSelector('#ejercicios-matrices');
  ok('el capítulo de arreglos trae los 4 ejercicios de matrices', await p.locator('#ejercicios-matrices .practica-estudio').count() === 4);
  const ejPares = G.guias.ps.capitulos.find(x => x.id === 'arreglos').ejercicios.find(x => x.id === 'mat-pares');
  await p.fill('#est-mat-pares', ejPares.sol.replace('Definir matriz, i, j Como Entero\n', ''));
  await p.locator('#ej-mat-pares').getByRole('button', { name: 'Comprobar' }).click();
  ok('rúbrica: sin Definir da 4.0 / 5.0 y dice qué falta', /4\.0 \/ 5\.0/.test(await p.textContent('#ej-mat-pares')) && /Falta declarar las variables con Definir/.test(await p.textContent('#ej-mat-pares .rubrica')));
  await p.fill('#est-mat-pares', ejPares.sol); await p.locator('#ej-mat-pares').getByRole('button', { name: 'Comprobar' }).click();
  ok('rúbrica: la solución completa da 5.0 / 5.0', /5\.0 \/ 5\.0/.test(await p.textContent('#ej-mat-pares')) && /Funciona y cumple la rúbrica/.test(await p.textContent('#ej-mat-pares')));
  await p.screenshot({ path: path.join(CAPTURAS, '31-estudio-matrices.png'), fullPage: false });
  { const boton = p.locator('#ej-mat-notas').getByRole('button', { name: 'Ver una solución' }); await boton.scrollIntoViewIfNeeded(); await p.mouse.wheel(0, 120); await pausa(200);
    const antes = await p.evaluate(() => scrollY); await boton.click(); await pausa(300); const despues = await p.evaluate(() => scrollY);
    ok('pulsar un botón de la guía no te lleva al inicio de la página', antes > 500 && Math.abs(antes - despues) < 5, [antes, despues]); }
  // desde el capítulo 9, el capítulo personalizado de matrices
  await p.getByRole('button', { name: 'Abrirlo' }).click(); await p.waitForSelector('.seccion-personal');
  ok('el capítulo personalizado sigue la presentación: 7 partes, 7 ejercicios, rúbrica y cierre', await p.locator('.seccion-personal').count() === 7 && await p.locator('#p-actividad .practica-estudio').count() === 7 && await p.locator('#p-evaluacion tbody tr').count() === 6 && await p.locator('#p-cierre li').count() === 5);
  await p.locator('#p-que-es .celda').nth(5).click();
  ok('la matriz de la imagen se puede tocar: dice el nombre de cada casilla', /m\[2,3\] = 60 → fila 2, columna 3/.test(await p.textContent('#p-que-es .celda-info')), await p.textContent('#p-que-es .celda-info'));
  for (let k = 0; k < 3; k++) await p.locator('#p-recorrer').getByRole('button', { name: 'Siguiente →' }).click();
  ok('el recorrido paso a paso enseña i y j', /Paso 3 de 4: .*i = 2.*j = 1/.test(await p.textContent('#p-recorrer .celda-info')) && await p.locator('#p-recorrer .celda.visitada').count() === 2, await p.textContent('#p-recorrer .celda-info'));
  await p.locator('#p-que-es').getByRole('button', { name: 'Marcar como entendido' }).click();
  const ejEdades = G.MATRIZ_EXTRA.find(x => x.id === 'mat-edades');
  await p.fill('#est-mat-edades', ejEdades.sol); await p.locator('#ej-mat-edades').getByRole('button', { name: 'Comprobar' }).click();
  ok('un ejercicio extra se corrige con la rúbrica y cuenta en el progreso', /5\.0 \/ 5\.0/.test(await p.textContent('#ej-mat-edades')) && /1 de 7 partes entendidas/.test(await p.textContent('.personal .portada-estudio')) && /1 de 7 ejercicios con 5\/5/.test(await p.textContent('.personal .portada-estudio')));
  ok('fuera de Claude, el chat ofrece copiar la pregunta con el capítulo', await p.locator('#chat-personal').getByRole('button', { name: 'Copiar mi pregunta para Claude' }).count() === 1);
  await p.screenshot({ path: path.join(CAPTURAS, '32-capitulo-personalizado.png'), fullPage: false });
  await p.goBack(); await p.waitForSelector('#cap-ir');
  ok('atrás vuelve al capítulo 9 de la guía', await p.inputValue('#cap-ir') === '8');
  // Cómo armar un programa: el método y un programa guiado, de principio a fin
  { const A = require('../armar.js'), g = A.porId('mayor'), toca = async sel => { await p.locator(sel).evaluate(e => e.scrollIntoView({ block: 'center' })); await p.click(sel); };
    await p.locator('#menu-lateral a[href="#estudio"]').click(); await p.waitForSelector('#v-estudio .lenguajes-estudio'); await p.waitForSelector('#armar-inicio'); await p.locator('#armar-inicio').getByRole('button', { name: 'Python', exact: true }).click(); await p.waitForSelector('#armar-metodo');
    ok('«Cómo armar un programa»: método de 6 pasos, 6 piezas y 6 guiados', await p.locator('#armar-metodo li').count() === 6 && await p.locator('.pieza-armar').count() === 6 && await p.locator('#armar-practica .capitulo').count() === 6);
    await p.locator('#armar-practica .capitulo').nth(2).click(); await p.waitForSelector('#guiado-paso-1');
    await p.locator('#guiado-paso-1 .opcion', { hasText: g.entra[2] }).click(); await p.locator('#guiado-paso-1 .opcion', { hasText: g.sale[0] }).click(); await toca('#guiado-1-ok');
    ok('guiado: con «qué entra» mal no se avanza', await p.locator('#guiado-paso-2').count() === 0);
    await p.locator('#guiado-paso-1 .opcion', { hasText: g.entra[0] }).click(); await toca('#guiado-1-ok'); await p.waitForSelector('#guiado-paso-2');
    await p.fill('#guiado-mano', '12'); await toca('#guiado-2-ok'); await p.waitForSelector('#guiado-paso-3');
    for (const k of [0, 2, 1, 3, 4]) await p.locator('#guiado-paso-3 .opcion', { hasText: g.receta[k][0] }).click();
    await toca('#guiado-3-ok');
    ok('guiado: una receta en mal orden no vale', await p.locator('#guiado-paso-4').count() === 0 && await p.locator('#guiado-paso-3 .receta-armada.mal').count() === 1);
    for (let k = 0; k < 5; k++) await p.locator('#guiado-paso-3').getByRole('button', { name: 'Quitar el último' }).click();
    for (let k = 0; k < 5; k++) await p.locator('#guiado-paso-3 .opcion', { hasText: g.receta[k][0] }).click();
    await toca('#guiado-3-ok'); await p.waitForSelector('#guiado-paso-4');
    for (let k = 0; k < 5; k++) await p.selectOption('#guiado-pieza-' + k, g.receta[k][2][0]);
    await toca('#guiado-4-ok'); await p.waitForSelector('#guiado-paso-5');
    await toca('#guiado-esqueleto');
    ok('guiado: «Poner la receta como comentarios» escribe la receta en el editor', /^# 1\. Preguntar cuántos números hay/.test(await p.inputValue('#guiado-hoja')), await p.inputValue('#guiado-hoja'));
    await p.fill('#guiado-hoja', g.sol.py); await toca('#guiado-comprobar'); await p.waitForSelector('#guiado-paso-5 .respuesta');
    ok('guiado: el programa se prueba solo y el método queda completo', /Armado/.test(await p.textContent('#guiado-paso-5 .respuesta')) && await p.locator('.pasos-guiado li.hecho').count() === 6);
    await p.screenshot({ path: path.join(CAPTURAS, '33-armar-guiado.png'), fullPage: false });
    await p.goBack(); await p.waitForSelector('#armar-practica');
    ok('guiado: cuenta en el progreso', /1 de 6 programas armados/.test(await p.textContent('#v-estudio .portada-estudio'))); }
  await p.locator('#menu-lateral a[href="#estudio"]').click(); await p.waitForSelector('#v-estudio .lenguajes-estudio'); await p.locator('.lenguaje-estudio', { hasText: 'PSeInt' }).click(); await p.waitForSelector('.capitulos'); await p.locator('.capitulo').first().click(); await p.waitForSelector('.objetivo');
  const t = W.tareas.find(x => x.tema === 'salida');
  await p.fill('#est-' + t.id, t.sol.ps); await p.locator('.practica-estudio').first().getByRole('button', { name: 'Comprobar' }).click();
  ok('practicar escribiendo: se corrige', /Funciona/.test(await p.textContent('.practica-estudio')));
  await p.locator('#v-estudio .migas').getByRole('button', { name: 'Guía de PSeInt' }).click(); await p.locator('.acceso', { hasText: 'Diccionario' }).click(); await p.waitForSelector('#dic-busca');
  await p.fill('#dic-busca', 'leer');
  ok('el diccionario busca palabras', /Espera a que el usuario escriba/.test(await p.textContent('.palabras-estudio')));
  await p.locator('#v-estudio .migas').getByRole('button', { name: 'Guía de PSeInt' }).click(); await p.locator('.acceso', { hasText: 'Chuleta' }).click();
  ok('la chuleta resume todo', await p.locator('.chuleta tbody tr').count() >= 10);
  await p.locator('#v-estudio .migas').getByRole('button', { name: 'Guía de PSeInt' }).click(); await p.locator('.acceso', { hasText: 'Ponte a prueba' }).click(); await p.waitForSelector('.reto');
  for (let k = 0; k < 10; k++) { await p.locator('#v-estudio .opcion').first().click(); await p.click('#est-siguiente'); }
  ok('la prueba sin puntos da un resultado', / de 10/.test(await p.textContent('#v-estudio h1')));
  await p.getByRole('button', { name: 'Volver a la guía' }).click(); await p.getByRole('button', { name: 'Laboratorio libre' }).click(); await p.waitForSelector('#estudio-editor');
  await p.fill('#estudio-editor', 'Leer n\nEscribir n * 3'); await p.fill('#estudio-datos', '7'); await p.click('#estudio-ejecutar');
  ok('el laboratorio libre ejecuta con datos', /21/.test(await p.textContent('#estudio-consola')));
  await p.fill('#estudio-editor', 'Escribir "sin cerrar'); await p.click('#estudio-ejecutar');
  ok('y explica los errores', /Error en la línea 1/.test(await p.textContent('#estudio-consola')));
  ok('nada de lo estudiado cambia los puntos', puntosEst0 !== null && await puntosAhora() === puntosEst0, [puntosEst0, await puntosAhora()]);
  await p.screenshot({ path: path.join(CAPTURAS, '31-estudio-lab.png') });
  await c.close();

  console.log('19. Cuentas de los aprendices (con un Supabase de mentira)');
  { const { supabaseFalso } = require('./supabase-falso.js');
    c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const sb = await supabaseFalso(c);
    // (aquí el navegador avisa solo de las respuestas 400 de la contraseña mal y del «sin internet» simulado: son esperadas)
    p = await c.newPage(); p.on('pageerror', e => errores.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errores.push('consola: ' + m.text()); });
    await p.goto(URL + '#hoy'); await p.waitForSelector('#acceso');
    ok('con cuentas activadas, primero hay que entrar (y la app de detrás no se puede tocar)', await p.locator('#acceso h1').textContent() === 'Entra con tu cuenta' && await p.evaluate(() => document.querySelector('.app').inert === true));
    await p.screenshot({ path: path.join(CAPTURAS, '34-entrar.png') });
    await p.getByRole('tab', { name: 'Crear cuenta' }).click(); await p.waitForSelector('#acceso-ficha');
    const rellena = async (o) => { for (const [k, v] of Object.entries(o)) await p.fill('#acceso-' + k, v); };
    await rellena({ nombre: 'Ana Pérez', correo: 'ana@correo.com', ficha: 'abc', clave: 'clave1234', clave2: 'clave1234' }); await p.click('#acceso-crear');
    ok('registro: la ficha tiene que ser solo números', /ficha del SENA son solo números/.test(await p.textContent('#acceso .error-acceso')));
    await rellena({ ficha: '2834567', clave2: 'otra1234' }); await p.click('#acceso-crear');
    ok('registro: las dos contraseñas tienen que coincidir', /no coinciden/.test(await p.textContent('#acceso .error-acceso')));
    await rellena({ clave2: 'clave1234' }); await p.click('#acceso-crear');
    ok('registro: sin aceptar el aviso de datos no se crea', /aceptar el tratamiento/.test(await p.textContent('#acceso .error-acceso')) && sb.usuarios.size === 0);
    await p.screenshot({ path: path.join(CAPTURAS, '35-registro.png'), fullPage: true });
    await p.check('#acceso-acepta'); await p.click('#acceso-crear'); await p.waitForSelector('#acceso', { state: 'detached' });
    const ana = [...sb.usuarios.values()][0];
    ok('registro: se crea la cuenta con nombre, ficha y el aviso aceptado', ana && ana.email === 'ana@correo.com' && ana.meta.nombre === 'Ana Pérez' && ana.meta.ficha === '2834567' && ana.meta.acepta_datos === true && ana.password === 'clave1234');
    ok('tras registrarse entra a la app y el menú dice quién es', /Ana Pérez · ficha 2834567/.test(await p.textContent('#pie-lateral')) && await p.evaluate(() => !document.querySelector('.app').inert));
    const bienvenidaRegistro = p.locator('#bienvenida-registro');
    await p.locator('#bienvenida-registro:modal').waitFor();
    ok('el aviso de registro se abre en el centro de la pantalla', await bienvenidaRegistro.evaluate(el => {
      const r = el.getBoundingClientRect();
      return Math.abs(r.x + r.width / 2 - innerWidth / 2) < 2 && Math.abs(r.y + r.height / 2 - innerHeight / 2) < 2;
    }));
    ok('el registro avisa de las actualizaciones y pide reportar errores con una captura',
      /en desarrollo.*actualizará con frecuencia.*Avísame por WhatsApp.*captura de pantalla/.test(await bienvenidaRegistro.textContent()));
    await bienvenidaRegistro.getByRole('button', { name: 'Entendido' }).click();
    await bienvenidaRegistro.waitFor({ state: 'detached' });
    ok('la bienvenida se puede cerrar', await bienvenidaRegistro.count() === 0);
    await p.reload(); await pausa(800);
    ok("con la sesión iniciada, al recargar la app arranca (antes: pantalla en blanco por compartir la clave «sesion»)", await p.locator("#menu-lateral a").count() > 0 && !(await p.locator("#acceso").count()));
    await p.goto(URL + '#retos'); await p.waitForSelector('.reto');
    for (let k = 0; k < 3; k++) { await responderReto(p); await p.waitForSelector('.respuesta'); await cierraFiesta(p); await p.locator('#siguiente').click(); await p.waitForSelector('.reto'); }
    await pausa(2600);
    const fila = sb.progreso.get(ana.id);
    ok('el progreso se guarda en la base de datos de su cuenta', fila && fila.datos.dias && Object.values(fila.datos.dias)[0].retos === 3 && fila.actualizado > 0, fila && fila.datos.dias);
    await p.goto(URL + '#plan'); await p.waitForSelector('#tu-cuenta');
    ok('Plan → «Tu cuenta»: nombre, correo y ficha', /Ana Pérez/.test(await p.textContent('#tu-cuenta')) && /ana@correo\.com/.test(await p.textContent('#tu-cuenta')) && /2834567/.test(await p.textContent('#tu-cuenta')));
    await p.locator('#tu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click(); await p.waitForSelector('#acceso');
    ok('cerrar sesión: vuelve a pedir entrar y borra el progreso de este aparato', await p.evaluate(() => localStorage.getItem('dojo-progreso') === null && localStorage.getItem('dojo-sesion') === null));
    await p.fill('#acceso-correo', 'ana@correo.com'); await p.fill('#acceso-clave', 'mala1234'); await p.click('#acceso-entrar');
    await p.locator('#acceso .error-acceso', { hasText: /no son correctos/ }).waitFor({ timeout: 5000 }).catch(() => {});
    ok('entrar con la contraseña mal: lo dice en español', /El correo o la contraseña no son correctos/.test(await p.textContent('#acceso .error-acceso')));
    await p.fill('#acceso-clave', 'clave1234'); await p.click('#acceso-entrar'); await p.waitForSelector('#acceso', { state: 'detached' });
    ok('la bienvenida del registro no se repite al iniciar sesión', await bienvenidaRegistro.count() === 0);
    ok('al volver a entrar recupera su progreso de la base de datos', await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('dojo-progreso')).dias)[0].retos === 3));
    // otra persona en el mismo aparato: no ve el progreso de Ana
    await p.goto(URL + '#plan'); await p.locator('#tu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click(); await p.waitForSelector('#acceso');
    await p.getByRole('tab', { name: 'Crear cuenta' }).click(); await rellena({ nombre: 'Luis Gómez', correo: 'luis@correo.com', ficha: '2834567', clave: 'luis12345', clave2: 'luis12345' }); await p.check('#acceso-acepta'); await p.click('#acceso-crear'); await p.waitForSelector('#acceso', { state: 'detached' });
    await bienvenidaRegistro.getByRole('button', { name: 'Entendido' }).click();
    ok('otra persona en el mismo aparato empieza de cero (no se mezclan los progresos)', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('dojo-progreso')); return d.puntos === 0 && Object.keys(d.dias).length === 0; }) && /Luis Gómez/.test(await p.textContent('#pie-lateral')));
    await p.getByRole('tab', { name: 'Crear cuenta' }).count();
    // sin conexión: sigue funcionando y lo sube al volver
    sb.caerRed = true; await p.goto(URL + '#retos'); await p.waitForSelector('.reto'); await responderReto(p); await p.waitForSelector('.respuesta'); await pausa(2600);
    sb.caerRed = false; await p.evaluate(() => window.dispatchEvent(new Event('online'))); await pausa(600);
    const luis = [...sb.usuarios.values()].find(x => x.email === 'luis@correo.com');
    ok('sin conexión guarda en el aparato y lo sube al volver internet', sb.progreso.get(luis.id) && Object.values(sb.progreso.get(luis.id).datos.dias)[0].retos === 1);
    // borrar la cuenta
    await p.goto(URL + '#plan'); await p.waitForSelector('#borrar-cuenta'); await p.click('#borrar-cuenta'); await p.click('#borrar-cuenta'); await p.waitForSelector('#acceso');
    ok('«Borrar mi cuenta» (con doble confirmación) borra la cuenta y su progreso', !sb.usuarios.has(luis.id) && !sb.progreso.has(luis.id) && sb.usuarios.has(ana.id));
    await c.close();
    // un aparato con progreso de antes (sin cuenta): se ofrece pasarlo a la cuenta nueva
    c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const sb2 = await supabaseFalso(c);
    await c.addInitScript(() => { if (!localStorage.getItem('dojo-iniciado')) { localStorage.setItem('dojo-progreso', JSON.stringify({ v: 2, bienvenida: true, puntos: 120, examenes: {}, dias: { '2026-11-20': { retos: 12, aciertos: 10, puntos: 120 } } })); localStorage.setItem('dojo-iniciado', '1'); } });
    p = await c.newPage(); await p.goto(URL + '#hoy'); await p.waitForSelector('#acceso');
    await p.getByRole('tab', { name: 'Crear cuenta' }).click(); await rellena({ nombre: 'Andrea Ruiz', correo: 'andrea@correo.com', ficha: '3001234', clave: 'andrea123', clave2: 'andrea123' }); await p.check('#acceso-acepta'); await p.click('#acceso-crear');
    await p.waitForSelector('#pasar-si');
    ok('con progreso sin cuenta en el aparato, pregunta si es suyo', /120 puntos/.test(await p.textContent('.pasar-progreso')));
    await p.click('#pasar-si'); await p.waitForSelector('#acceso', { state: 'detached' }); await pausa(400);
    const andrea = [...sb2.usuarios.values()][0];
    ok('«Es mío»: el progreso de antes pasa a su cuenta', sb2.progreso.get(andrea.id) && sb2.progreso.get(andrea.id).datos.puntos === 120);
    await c.close(); }

  console.log('20. Niveles por lenguaje: el perfil, los enlaces y la práctica que cuenta para cada lenguaje');
  {
    const base = Nm.normaliza(null, Dm, Im, Jm); base.bienvenida = true; Nm.niveles.selecciona(base, { lenguajes: ['python', 'js'], herramientas: [] }); base.ajustes.lang = 'py';   // los retos, solo en Python
    const u1 = Im.unidades[0], b1 = Jm.bloques[0];
    base.ingles.unidades[u1.id] = { ultimos: Array(10).fill(1), intentos: 10, aciertos: 10, conversa: 1 };   // Inglés de la unidad 1 ya dominado
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, base));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    const tx = await p.locator('#niveles-lenguaje').innerText();
    ok('el perfil enseña cada lenguaje elegido con su nivel actual y el siguiente', /Python/.test(tx) && /JavaScript/.test(tx) && /Nivel 1 · Aprendiz/.test(tx) && /nivel 2 · Iniciado/i.test(tx), tx.slice(0, 300));
    ok('con su logo', await p.locator('#niveles-lenguaje .nivel-lang .marca-lenguaje').count() === 2);
    ok('lo que falta: temas, entrega, Inglés, Habla y examen', /faltan 3 temas/.test(tx) && /Entrega del nivel: 0 de 4 pasos/.test(tx) && /Habla: completa/.test(tx) && /Examen de Python para el nivel 2/.test(tx), tx);
    ok('al abrir el perfil se acredita el Inglés ya dominado (25 puntos de Python)', /25 puntos en Python/.test(tx) && /Inglés al día/.test(tx), tx);
    ok('y se guarda en el progreso', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('dojo-progreso')); return (d.niveles.rutas.python.pagos['2'] || []).length === 1; }));
    ok('JavaScript (con el contenido de los niveles 2 a 5) enseña lo que le falta', /JavaScript[\s\S]*Para el nivel 2 · Iniciado[\s\S]*faltan 3 temas/.test(tx), tx);
    await p.locator('#niveles-lenguaje summary', { hasText: 'Los 13 niveles de Python' }).click();
    await p.locator('#niveles-lenguaje summary', { hasText: 'Los 13 niveles de JavaScript' }).click();
    const escaleras = p.locator('#niveles-lenguaje .escalera-lenguaje');
    ok('la escalera del lenguaje: 13 niveles, el actual marcado y los que aún no tienen contenido (JavaScript llega al 5; Python, al 13)', await escaleras.first().locator('li').count() === 13
      && await p.locator('#niveles-lenguaje .escalera-lenguaje li[aria-current="step"]').first().innerText().then(t => /Aprendiz/.test(t))
      && !/todavía no disponible/.test(await escaleras.first().innerText()) && (await escaleras.nth(1).innerText()).split('todavía no disponible').length - 1 === 8);
    await p.getByRole('button', { name: 'Practicar en Python: Variables' }).click(); await p.waitForSelector('.reto');
    const cabPy = await p.locator('.reto-cab').innerText();
    ok('el enlace de un tema lleva a practicarlo en ese lenguaje', /#retos$/.test(p.url()) && /Variables/.test(cabPy) && /Python/.test(cabPy) && /tu nivel de Python/.test(await p.locator('.foco-nivel').innerText()), cabPy);
    await p.goBack(); await p.waitForSelector('#niveles-lenguaje');
    ok('atrás vuelve al perfil', /#perfil$/.test(p.url()));
    await p.getByRole('button', { name: 'Practicar en JavaScript: Variables' }).click(); await p.waitForSelector('.reto');
    const cabJs = await p.locator('.reto-cab').innerText();
    ok('y el de JavaScript, a retos de JavaScript de ese tema', /Variables/.test(cabJs) && /JavaScript/.test(cabJs) && await p.locator('.opcion').count() >= 2, cabJs);
    const deJs = () => p.evaluate(() => { const d = JSON.parse(localStorage.getItem('dojo-progreso')); return ((((d.niveles.rutas.js || {}).temas) || {}).variables || []); });
    await p.locator('.opcion').first().click(); await p.waitForSelector('.respuesta'); await pausa(200);
    ok('un reto de JavaScript no ofrece el laboratorio (no corre JavaScript)', await p.getByRole('button', { name: 'Abrir en el laboratorio' }).count() === 0 && await p.getByRole('button', { name: 'Ver paso a paso' }).count() === 0);
    ok('responderlo deja la muestra en el nivel de JavaScript, con semilla válida', (await deJs()).length === 1 && Number.isInteger((await deJs())[0].semilla) && (await deJs())[0].semilla > 0, await deJs());
    await p.locator('#siguiente').click(); await p.waitForSelector('.reto');
    ok('la práctica sigue en el mismo lenguaje y tema', /JavaScript/.test(await p.locator('.reto-cab').innerText()) && /Variables/.test(await p.locator('.reto-cab').innerText()));
    await p.getByRole('button', { name: 'Volver a la mezcla' }).click(); await p.waitForSelector('.reto');
    ok('«Volver a la mezcla» quita la práctica fija (y los retos vuelven a Python)', await p.locator('.foco-nivel').count() === 0 && /Python/.test(await p.locator('.reto-cab').innerText()));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Abrir en Habla: ' + b1.titulo }).first().click(); await pausa(300);
    ok('el enlace de Habla abre su bloque', /#habla$/.test(p.url()) && (await p.locator('#v-habla').innerText()).includes(b1.titulo) && await p.locator('#v-habla .tema').count() === 0);
    // La práctica de retos cuenta para el nivel de Python
    await p.goto(URL + '#retos'); await p.waitForSelector('.reto');
    const muestras = () => p.evaluate(() => { const d = JSON.parse(localStorage.getItem('dojo-progreso')); return Object.values((d.niveles.rutas.python || {}).temas || {}).flat(); });
    for (let i = 0; i < 12 && !(await muestras()).length; i++) { await responderReto(p); await p.waitForSelector('.respuesta'); await pausa(100); if ((await muestras()).length) break; await p.locator('#siguiente').click(); await p.waitForSelector('.reto'); }
    const m = await muestras();
    ok('responder retos de Python deja muestras en el nivel de Python (con la plantilla y la semilla del reto)', m.length > 0 && m.every(x => (x.tipo === 'reto' && Number.isInteger(x.semilla) && x.semilla > 0 && Dm.porId[x.id]) || (x.tipo === 'escribe' && typeof x.id === 'string')), m);
    ok('y no cuenta para JavaScript (no lo corrió)', await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('dojo-progreso')); return Object.keys(((d.niveles.rutas.js || {}).temas) || {}).join() === 'variables'; }));
    await c.close();
    // Solo JavaScript: los retos son de JavaScript y cuentan para su nivel
    const soloJs = Nm.normaliza(null, Dm, Im, Jm); soloJs.bienvenida = true; Nm.niveles.selecciona(soloJs, { lenguajes: ['js'], herramientas: [] });
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, soloJs));
    await p.goto(URL + '#retos'); await p.waitForSelector('.reto');
    const vistos = new Set();
    for (let i = 0; i < 4; i++) { vistos.add(await p.locator('.reto .insignia.ai').innerText()); await p.locator('.opcion').first().click(); await p.waitForSelector('.respuesta'); await p.locator('#siguiente').click(); await p.waitForSelector('.reto'); }
    ok('con solo JavaScript elegido, los retos son de JavaScript', [...vistos].join() === 'JavaScript', [...vistos]);
    ok('y dejan muestras en su nivel', await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('dojo-progreso')).niveles.rutas.js.temas).flat().length >= 4));
    await c.close();
    // Con solo JavaScript, un reto fallado vuelve «Otra vez» unos retos después
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, soloJs));
    await p.goto(URL + '#retos'); await p.waitForSelector('.reto');
    let fallado = false, otraVez = false;
    for (let i = 0; i < 30 && !otraVez; i++) {
      if (fallado && /Otra vez/.test(await p.locator('.reto-cab').innerText())) { otraVez = true; break; }
      await responderReto(p); await p.waitForSelector('.respuesta', { timeout: 30000 });
      if (await p.locator('.respuesta.no').count()) fallado = true;
      await p.locator('#siguiente').click(); await p.waitForSelector('.reto');
    }
    ok('con solo JavaScript, un reto fallado vuelve «Otra vez» unos retos después', fallado && otraVez);
    await c.close();
    // Con solo JavaScript, un tema elegido en «Qué practicar» manda también en sus retos
    const temaJs = Dm.temas.find(t => t.id === 'operaciones');
    const soloJsTema = Nm.normaliza(null, Dm, Im, Jm); soloJsTema.bienvenida = true; Nm.niveles.selecciona(soloJsTema, { lenguajes: ['js'], herramientas: [] }); soloJsTema.ajustes.tema = temaJs.id;
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, soloJsTema));
    await p.goto(URL + '#retos'); await p.waitForSelector('.reto');
    const cabs = [];
    for (let i = 0; i < 4; i++) { cabs.push(await p.locator('.reto-cab').innerText()); await p.locator('.opcion').first().click(); await p.waitForSelector('.respuesta'); await p.locator('#siguiente').click(); await p.waitForSelector('.reto'); }
    ok('con solo JavaScript, el tema elegido en «Qué practicar» se respeta', cabs.every(t => t.includes(temaJs.titulo) && /JavaScript/.test(t)), cabs);
    ok('y sus muestras van a ese tema del nivel', await p.evaluate(id => Object.keys(JSON.parse(localStorage.getItem('dojo-progreso')).niveles.rutas.js.temas).join() === id, temaJs.id));
    // Desde «Practicar en …» del perfil, cambiar «Qué practicar» deja la práctica fija y sigue el tema elegido
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Practicar en JavaScript: Variables' }).click(); await p.waitForSelector('.foco-nivel');
    await p.selectOption('#tema-retos', temaJs.id); await p.waitForSelector('.reto'); await pausa(200);
    ok('cambiar «Qué practicar» quita la práctica fija y manda el tema elegido', await p.locator('.foco-nivel').count() === 0 && (await p.locator('.reto-cab').innerText()).includes(temaJs.titulo), await p.locator('.reto-cab').innerText());
    await c.close();
    // Escribir para el nivel (JavaScript y PHP): si del tema solo falta el programa escrito, la práctica lo pide.
    // Se corrige ejecutándolo (asíncrono), cuenta para el día y la muestra sigue tras recargar.
    for (const [ruta, nombre] of [['js', 'JavaScript'], ['php', 'PHP']]) {
      const d0 = Nm.normaliza(null, Dm, Im, Jm); d0.bienvenida = true; Nm.niveles.selecciona(d0, { lenguajes: [ruta], herramientas: [] });
      const tpls = Dm.plantillasNivel(ruta).filter(t => t.tema === 'variables');
      for (let k = 0; k < 6; k++) Nm.niveles.registraPractica(d0, ruta, 'variables', { tipo: 'reto', id: tpls[k % tpls.length].id, lang: ruta, semilla: 1000 + k, formato: 'salida', ok: true });
      const reservada = Wm.tareas.find(t => t.tema === 'variables' && t.sol[ruta]);
      ok(`${nombre} · preparado: en Variables solo falta el programa escrito`, d0.niveles.rutas[ruta].temas.variables.length === 6 && Nm.niveles.estado(d0, ruta).requisitos.temas.includes('variables'));
      ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, d0));
      await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
      await p.getByRole('button', { name: `Practicar en ${nombre}: Variables` }).click(); await p.waitForSelector('.reto');
      const enunciado = await p.locator('.reto .enunciado').innerText().catch(() => '');
      const tarea = Wm.tareas.find(t => t.enunciado === enunciado);
      ok(`${nombre} · la práctica del tema pide escribir el programa en ${nombre}`, !!tarea && tarea.tema === 'variables' && new RegExp('Escríbelo en ' + nombre).test(await p.locator('.reto h2').innerText()), enunciado);
      ok(`${nombre} · nunca ofrece la tarea reservada para el examen`, !!tarea && tarea.id !== reservada.id, tarea && tarea.id);
      await p.fill('#hoja-escribe', tarea.sol[ruta]); await p.locator('#v-retos').getByRole('button', { name: 'Comprobar' }).click();
      await p.waitForSelector('.respuesta', { timeout: 120000 });
      ok(`${nombre} · lo escrito se corrige ejecutándolo y funciona`, /Funciona: lo escribiste tú/.test(await p.locator('.respuesta').innerText()) && await p.getByRole('button', { name: 'Abrir lo mío en el laboratorio' }).count() === 0, await p.locator('.respuesta').innerText());
      const escritas = () => p.evaluate(r => { const d = JSON.parse(localStorage.getItem('dojo-progreso')); return (d.niveles.rutas[r].temas.variables || []).filter(x => x.tipo === 'escribe'); }, ruta);
      for (let i = 0; i < 100 && !(await escritas()).length; i++) await pausa(100);
      await p.reload(); await p.waitForSelector('.reto');
      const tras = await escritas();
      ok(`${nombre} · tras recargar, la muestra escrita aprobada sigue en su nivel`, tras.length === 1 && tras[0].ok === true && tras[0].id === tarea.id, tras);
      ok(`${nombre} · y la respuesta contó para el día`, await p.evaluate(k => (JSON.parse(localStorage.getItem('dojo-progreso')).dias[k] || {}).retos === 1, Nm.hoyClave()));
      await c.close();
    }
    // En el nivel más alto con contenido (JavaScript 5, progreso real del núcleo), el siguiente sale como «todavía no disponible»
    const js5 = JSON.parse(fs.readFileSync(path.join(__dirname, 'progreso-js-nivel5.json'), 'utf8')); js5.bienvenida = true;
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, js5));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    const t5 = await p.locator('#niveles-lenguaje .nivel-lang', { hasText: 'JavaScript' }).innerText();
    ok('un nivel sin contenido sale como «todavía no disponible»', /Nivel 5/.test(t5) && /Nivel 6 · [^\n]+[\s\S]*Todavía no disponible/.test(t5), t5);
    await p.goto(URL + '#examen'); await p.waitForSelector('#v-examen .examenes-lenguaje');
    const tx5 = await p.locator('#v-examen .examen-lenguaje', { hasText: 'JavaScript' }).textContent();
    ok('#examen tampoco pide nada para un nivel sin contenido', /nivel 6 todavía no está disponible/.test(tx5) && !/se abre cuando tengas/.test(tx5)
      && await p.locator('#v-examen .examen-lenguaje', { hasText: 'JavaScript' }).getByRole('button').count() === 0, tx5);
    await c.close();
    // Python 5 (con C3, el nivel 6 tiene contenido): enseña lo que falta para el 6; con N3, cada grupo avanzado abre su práctica
    const n5 = JSON.parse(fs.readFileSync(path.join(__dirname, 'progreso-nivel5.json'), 'utf8')); n5.bienvenida = true;
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, n5));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    const tp5 = await p.locator('#niveles-lenguaje .nivel-lang', { hasText: 'Python' }).innerText();
    ok('Python 5 enseña lo que falta para el nivel 6, con un enlace a cada grupo avanzado', /Nivel 5/.test(tp5) && /Para el nivel 6/.test(tp5) && /faltan \d+ grupos/.test(tp5) && !/Todavía no disponible: su contenido/.test(tp5)
      && await p.locator('#niveles-lenguaje .nivel-lang', { hasText: 'Python' }).getByRole('button', { name: /^Practicar en Python/ }).count() === require('../avanzado.js').planNivel(6).grupos.length, tp5);
    await c.close();
  }

  console.log('21. La entrega del nivel: paso a paso desde el perfil (JavaScript, corrección asíncrona)');
  {
    const d0 = Nm.normaliza(null, Dm, Im, Jm); d0.bienvenida = true; Nm.niveles.selecciona(d0, { lenguajes: ['js'], herramientas: [] });
    const proy = Wm.proyectosWeb[2];
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, d0));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Empezar la entrega de JavaScript' }).click(); await p.waitForSelector('#hoja-entrega');
    ok('el perfil abre la entrega del nivel con su consigna y sus pasos', /#entrega$/.test(p.url()) && /Entrega del nivel 2 de JavaScript/.test(await p.locator('#v-entrega h1').innerText())
      && await p.locator('.pasos-entrega li').count() === proy.pasos.length && (await p.locator('#v-entrega').innerText()).includes(proy.pasos[0].enunciado));
    await p.fill('#hoja-entrega', 'console.log("nada");'); await p.locator('#comprobar-entrega').click();
    await p.waitForSelector('#resultado-entrega', { timeout: 60000 });
    ok('un paso que no funciona lo dice y enseña las pruebas', await p.locator('#resultado-entrega.no').count() === 1 && await p.locator('#resultado-entrega .prueba.no').count() > 0
      && await p.evaluate(() => !((JSON.parse(localStorage.getItem('dojo-progreso')).niveles.rutas.js || {}).entregas || {})['2']));
    for (const [i, paso] of proy.pasos.entries()) {
      if (i) await p.waitForSelector('#hoja-entrega');
      await p.fill('#hoja-entrega', paso.sol.js); await p.locator('#comprobar-entrega').click();
      await p.waitForSelector(i < proy.pasos.length - 1 ? `.pasos-entrega li:nth-child(${i + 1}).hecho` : '#v-entrega h3:has-text("Entrega completa")', { timeout: 60000 });
    }
    const txE = await p.locator('#v-entrega').innerText();
    ok('aprobar todos los pasos completa la entrega', /Entrega completa/.test(txE) && await p.locator('.pasos-entrega li.hecho').count() === proy.pasos.length, txE.slice(0, 400));
    await p.reload(); await p.waitForSelector('#v-entrega h3:has-text("Entrega completa")');
    ok('tras recargar sigue completa y guardada en el nivel de JavaScript', await p.evaluate(n => ((JSON.parse(localStorage.getItem('dojo-progreso')).niveles.rutas.js.entregas || {})['2'] || []).length === n, proy.pasos.length));
    await p.getByRole('button', { name: 'Ver lo que falta en tu perfil' }).click(); await p.waitForSelector('#niveles-lenguaje');
    ok('y el perfil la da por hecha', new RegExp(`Entrega del nivel: ${proy.pasos.length} de ${proy.pasos.length} pasos`).test(await p.locator('#niveles-lenguaje').innerText()));
    await c.close();
  }

  {
    // Nivel 9 (reparar): cada paso trae su propio programa inicial, que sale en el editor y tiene su borrador aparte
    const Am = require('../avanzado.js'), proy9 = Am.planNivel(9).proyecto;
    const n8 = JSON.parse(fs.readFileSync(path.join(__dirname, 'progreso-nivel8.json'), 'utf8')); n8.bienvenida = true;
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, n8));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Empezar la entrega de Python' }).click(); await p.waitForSelector('#hoja-entrega');
    const valorHoja = () => p.locator('#hoja-entrega').inputValue();
    ok('un paso de reparación empieza con su propio programa en el editor', (await valorHoja()) === proy9.pasos[0].inicio.py && /trae su propio programa/.test(await p.locator('#v-entrega').innerText()));
    await p.locator('#comprobar-entrega').click(); await p.waitForSelector('#resultado-entrega');
    ok('sin repararlo, el paso no pasa', await p.locator('#resultado-entrega.no').count() === 1);
    await p.fill('#hoja-entrega', proy9.pasos[0].sol.py); await p.locator('#comprobar-entrega').click();
    await p.waitForSelector('.pasos-entrega li:nth-child(1).hecho', { timeout: 60000 });
    ok('el paso siguiente trae su propio programa, no el del paso anterior', (await valorHoja()) === proy9.pasos[1].inicio.py, (await valorHoja()).slice(0, 200));
    await c.close();
  }

  console.log('22. El examen por lenguaje: JavaScript nivel 2 (suspender, repasar, abandonar y aprobar)');
  {
    const L = Nm.niveles;
    const dJs = await listoNivelWeb('js');
    ok('(preparación) el progreso de JavaScript deja abierto el examen del nivel 2', L.estado(dJs, 'js').examenDisponible === true);
    const nPlan = L.planExamen(dJs, 'js', 1).preguntas.length, sig = L.estado(dJs, 'js').siguiente;
    const txI0 = tx => tx.includes(`Nivel 2 · ${sig.nombre}`) && /Examen de JavaScript · para subir al nivel 2/.test(tx);
    const rutaJs = () => p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).niveles.rutas.js);
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, dJs));
    // #examen a secas: la lista de exámenes por lenguaje, con el de JavaScript abierto
    await p.goto(URL + '#examen'); await p.waitForSelector('#v-examen .examenes-lenguaje');
    const txL = await p.locator('#v-examen .examen-lenguaje', { hasText: 'JavaScript' }).innerText();
    ok('#examen enseña el examen de JavaScript abierto, con su nivel', /Nivel 1 · /.test(txL) && /nivel 2 está abierto/.test(txL), txL);
    await p.locator('#v-examen').getByRole('button', { name: 'Hacer el examen de JavaScript' }).click(); await p.waitForSelector('#ex-empezar');
    ok('desde la lista se abre la portada del examen de JavaScript', txI0(await p.textContent('#v-examen')), (await p.textContent('#v-examen')).slice(0, 300));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Hacer el examen de JavaScript' }).click(); await p.waitForSelector('#ex-empezar');
    const txI = await p.locator('#v-examen').innerText();
    ok('el perfil abre la portada del examen de JavaScript, con sus reglas', /#examen$/.test(p.url()) && txI.includes(`Nivel 2 · ${sig.nombre}`) && /todas bien/.test(txI) && /no pierdes puntos/.test(txI), txI.slice(0, 400));
    await p.screenshot({ path: path.join(CAPTURAS, '42-examen-nivel-portada.png'), fullPage: true });
    await p.click('#ex-empezar'); await p.waitForSelector('#v-examen .pregunta');
    const nJs = Number((/Pregunta 1 de (\d+)/.exec(await p.textContent('#v-examen')) || [])[1] || 0);
    ok('tiene las preguntas del plan del núcleo, y las de código son de JavaScript', nJs === nPlan && /Examen de JavaScript · nivel 2/.test(await p.textContent('#v-examen'))
      && await p.evaluate(() => window.__examen().preguntas.filter(q => q.area === 'codigo' || q.area === 'escribe').every(q => (q.r ? q.r.lang : q.lang) === 'js')), nJs);
    ok('durante el examen no hay tutor, ni paso a paso, ni laboratorio', await p.locator('#v-examen').getByRole('button', { name: /Explícamelo|Copiar la pregunta|Paso a paso|laboratorio/i }).count() === 0);
    const areasJs = new Set(); let sinPistaJs = true;
    for (let k = 0; k < nJs; k++) {
      if (await p.locator('#v-examen .respuesta, #v-examen .correcta, #v-examen .fallada').count()) sinPistaJs = false;
      areasJs.add((await resuelveExamen(p, k !== 0)).split(':')[0]);
    }
    ok('no dice si aciertas hasta el final', sinPistaJs);
    ok('mezcla código de JavaScript (leer y escribir), inglés y habla', ['codigo', 'escribe', 'ingles', 'habla'].every(a => areasJs.has(a)), [...areasJs]);
    await p.waitForSelector('.resultado-examen', { timeout: 90000 });
    const txS = await p.locator('#v-examen').innerText(), rS = await rutaJs();
    ok('un fallo: suspendido, sin subir de nivel ni perder puntos, y queda para repasar', /Suspendido/.test(txS) && /Lo que fallaste \(1\)/.test(txS) && /no pierdes puntos/.test(txS)
      && rS.repaso && rS.repaso.pendientes.length === 1 && !(rS.pagos['2'] || []).includes('examen'), txS.slice(0, 400));
    await p.screenshot({ path: path.join(CAPTURAS, '43-examen-nivel-suspendido.png'), fullPage: true });
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    const tpR = await p.locator('#niveles-lenguaje').innerText();
    ok('el perfil pide el repaso y no ofrece el examen', /Repasa la pregunta que fallaste en el examen/.test(tpR) && await p.getByRole('button', { name: 'Hacer el examen de JavaScript' }).count() === 0, tpR.slice(0, 500));
    await p.getByRole('button', { name: 'Repasar el examen de JavaScript' }).click(); await p.waitForSelector('#v-examen .pregunta');
    ok('el repaso enseña la pregunta fallada', /Repaso del examen de JavaScript · nivel 2/.test(await p.textContent('#v-examen')) && /Quedan 1/.test(await p.textContent('#v-examen')));
    await resuelveExamen(p, false); await p.waitForSelector('#v-examen .respuesta.no', { timeout: 60000 });
    ok('fallar en el repaso deja la pregunta en el repaso (y aquí sí enseña la corrección)', /se queda en el repaso/.test(await p.textContent('#v-examen .respuesta')) && (await rutaJs()).repaso.pendientes.length === 1);
    await p.locator('#ex-siguiente').click(); await p.waitForSelector('#v-examen .pregunta');
    await resuelveExamen(p, true); await p.waitForSelector('#v-examen .respuesta.si', { timeout: 60000 });
    await p.locator('#ex-siguiente').click(); await p.waitForSelector('#ex-empezar');
    ok('acertarla la quita y el examen se puede repetir', (await rutaJs()).repaso === null);
    // salir a mitad: cuenta como no aprobado y deja todas para repasar
    await p.click('#ex-empezar'); await p.waitForSelector('#v-examen .pregunta');
    await p.goto(URL + '#hoy'); await p.waitForSelector('.portada');
    const rA = await rutaJs();
    ok('salir a mitad del examen cuenta como no aprobado: todas al repaso', rA.repaso && rA.repaso.pendientes.length === nJs && !(rA.pagos['2'] || []).includes('examen'), rA.repaso);
    ok('y lo avisa, sin restar puntos', /cuenta como no aprobado/.test(await p.textContent('#aviso')) && !/resta puntos/.test(await p.textContent('#aviso')), await p.textContent('#aviso'));
    await p.goto(URL + '#examen'); await p.waitForSelector('#v-examen .examenes-lenguaje');
    ok('la lista de exámenes pide repasar antes de repetir el de JavaScript', /repasa lo que fallaste/.test(await p.locator('#v-examen .examen-lenguaje', { hasText: 'JavaScript' }).textContent())
      && await p.locator('#v-examen').getByRole('button', { name: 'Repasar el examen de JavaScript' }).count() === 1 && await p.locator('#v-examen').getByRole('button', { name: 'Hacer el examen de JavaScript' }).count() === 0);
    await p.locator('#v-examen').getByRole('button', { name: 'Repasar el examen de JavaScript' }).click(); await p.waitForSelector('#v-examen .pregunta');
    ok('y desde ahí se abre el repaso', new RegExp(`Repaso del examen de JavaScript · nivel 2`).test(await p.textContent('#v-examen')) && new RegExp(`Quedan ${nJs}`).test(await p.textContent('#v-examen')));
    await c.close();
    // recargar a mitad: lo mismo (el núcleo lo anota al volver a abrir)
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, dJs));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Hacer el examen de JavaScript' }).click(); await p.click('#ex-empezar'); await p.waitForSelector('#v-examen .pregunta');
    await resuelveExamen(p, true); await p.reload(); await p.waitForSelector('.principal');
    const rR = await rutaJs();
    ok('recargar a mitad del examen también cuenta como no aprobado', rR.repaso && rR.repaso.pendientes.length === nJs && await p.evaluate(() => !localStorage.getItem('dojo-examen-en-curso') || localStorage.getItem('dojo-examen-en-curso') === 'null'), rR.repaso);
    await c.close();
    // aprobar
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, dJs));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Hacer el examen de JavaScript' }).click(); await p.click('#ex-empezar'); await p.waitForSelector('#v-examen .pregunta');
    for (let k = 0; k < nJs; k++) await resuelveExamen(p, true);
    await p.waitForSelector('.resultado-examen', { timeout: 90000 });
    ok('todo bien: aprobado, celebra el nivel nuevo y se guarda', /Aprobado: nivel 2 en JavaScript/.test(await p.textContent('.resultado-examen'))
      && await p.locator('.capa').count() === 1 && /Nivel 2/.test(await p.textContent('.capa')) && ((await rutaJs()).pagos['2'] || []).includes('examen'), await p.textContent('.resultado-examen'));
    await p.screenshot({ path: path.join(CAPTURAS, '44-examen-nivel-aprobado.png') }); await cierraFiesta(p);
    await p.getByRole('button', { name: 'Ver tu perfil' }).click(); await p.waitForSelector('#niveles-lenguaje');
    ok('el perfil ya dice nivel 2 en JavaScript', /Nivel 2 · /.test(await p.locator('#niveles-lenguaje .nivel-lang', { hasText: 'JavaScript' }).innerText()));
    ok('y sus números cuentan el examen de nivel aprobado', /1\s*examen aprobado/.test(await p.textContent('#v-perfil .datos-perfil')), await p.textContent('#v-perfil .datos-perfil'));
    await c.close();
  }

  console.log('23. El examen por lenguaje con preguntas avanzadas: Python nivel 6');
  {
    const L = Nm.niveles, Am = require('../avanzado.js');
    const d6 = listoNivelAvanzado();
    ok('(preparación) el progreso de Python deja abierto el examen del nivel 6', L.estado(d6, 'python').examenDisponible === true);
    const rutaPy = () => p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).niveles.rutas.python);
    /* Responde una pregunta del examen por lenguaje; las avanzadas, con el banco del núcleo */
    const resuelveNivel = async (pg, bien) => {
      const q = await pg.evaluate(() => { const st = window.__examen(), x = st.preguntas[st.i]; return x.av ? JSON.parse(JSON.stringify({ area: x.area, p: x.p, spec: x.spec })) : null; });
      if (!q) return resuelveExamen(pg, bien);
      if (q.area === 'lectura') await pg.locator('#v-examen .opcion').nth(bien ? q.p.correcta : (q.p.correcta + 1) % q.p.opciones.length).click();
      else { const t = Am.bancoExamenNivel(q.spec.nivel).tareas.find(x => x.id === (q.spec.tarea || q.spec.id)); await pg.fill('#ex-hoja', bien ? t.sol[q.spec.lang] : 'print("nada")'); }
      await pg.locator('#ex-siguiente').click();
      return 'av-' + q.area;
    };
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, d6));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Hacer el examen de Python' }).click(); await p.click('#ex-empezar'); await p.waitForSelector('#v-examen .pregunta');
    const n6 = Number((/Pregunta 1 de (\d+)/.exec(await p.textContent('#v-examen')) || [])[1] || 0);
    const lecturas = await p.evaluate(() => window.__examen().preguntas.map((q, i) => (q.av && q.area === 'lectura' ? i : -1)).filter(i => i >= 0));
    const vistos6 = new Set();
    for (let k = 0; k < n6; k++) vistos6.add(await resuelveNivel(p, k !== lecturas[0]));
    ok('trae preguntas de leer y de escribir código del nivel 6', vistos6.has('av-lectura') && (vistos6.has('av-escribe-av') || vistos6.has('av-algoritmo')), [...vistos6]);
    await p.waitForSelector('.resultado-examen', { timeout: 90000 });
    ok('fallar una de leer: suspendido, con esa para repasar', /Suspendido/.test(await p.textContent('.resultado-examen')) && (await rutaPy()).repaso.pendientes.length === 1);
    const lecturaFallada = await p.evaluate(i => { const x = window.__examen().preguntas[i]; return x.p.opciones[x.p.correcta]; }, lecturas[0]);
    const txRes = await p.locator('#v-examen').innerText();
    ok('el resultado no enseña la respuesta de la de leer fallada', /No te decimos cuál era/.test(txRes) && !txRes.includes('Era: ' + lecturaFallada), txRes.slice(0, 600));
    await p.click('#ex-repasar'); await p.waitForSelector('#v-examen .pregunta');
    const qR = await p.evaluate(() => { const x = window.__examen().preguntas[0]; return { av: !!x.av, area: x.area, correcta: x.p && x.p.correcta, n: x.p ? x.p.opciones.length : 0 }; });
    ok('el repaso enseña una pregunta de leer código', qR.av && qR.area === 'lectura' && qR.n > 1, qR);
    await p.locator('#v-examen .opcion').nth((qR.correcta + 1) % qR.n).click(); await p.locator('#ex-siguiente').click();
    await p.waitForSelector('#v-examen .respuesta.no');
    ok('fallarla en el repaso tampoco enseña la respuesta', /No te decimos cuál era/.test(await p.locator('#v-examen .respuesta.no').innerText()) && !/^Era: /m.test(await p.locator('#v-examen .respuesta.no').innerText()));
    await p.locator('#ex-siguiente').click(); await p.waitForSelector('#v-examen .respuesta');
    const txB = await p.locator('#v-examen').innerText();
    ok('fallarla en el repaso la deja para mañana, sin poder responder hoy', /Esta vuelve mañana/.test(txB)
      && await p.locator('#v-examen .tapa-pregunta[inert]').count() === 1 && !!((await rutaPy()).repaso.fallosLectura || {})[lecturas[0]], txB.slice(0, 400));
    await p.screenshot({ path: path.join(CAPTURAS, '45-examen-nivel-repaso-manana.png'), fullPage: true });
    await c.close();
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, d6));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Hacer el examen de Python' }).click(); await p.click('#ex-empezar'); await p.waitForSelector('#v-examen .pregunta');
    await p.screenshot({ path: path.join(CAPTURAS, '46-examen-nivel-avanzado.png') });
    for (let k = 0; k < n6; k++) await resuelveNivel(p, true);
    await p.waitForSelector('.resultado-examen', { timeout: 90000 });
    ok('todo bien: aprobado el nivel 6 de Python', /Aprobado: nivel 6 en Python/.test(await p.textContent('.resultado-examen')) && ((await rutaPy()).pagos['6'] || []).includes('examen'), await p.textContent('.resultado-examen'));
    await c.close();
  }

  console.log('24. Las insignias de HTML, CSS y PSeInt, desde el perfil');
  {
    const L = Nm.niveles, d0 = Nm.normaliza(null, Dm, Im, Jm); d0.bienvenida = true;
    L.selecciona(d0, { lenguajes: ['python'], herramientas: ['html', 'css', 'pseint'] });
    const insignias = () => p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).niveles.insignias || {});
    const resultado = () => p.locator('#resultado-insignia').innerText();
    const comprueba = async () => { await p.locator('#comprobar-insignia').click(); await p.waitForSelector('#resultado-insignia, #v-insignia h2:has-text("conseguida")', { timeout: 30000 }); };
    const pagina = (css, tarjetas = '<article><h2>Uno</h2><p>A</p></article><article><h2>Dos</h2><p>B</p></article>', extra = '') =>
      `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>T</title><style>${css}</style></head><body><main>${tarjetas}</main>${extra}</body></html>`;
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, d0));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#herramientas-perfil');
    const tH = await p.locator('#herramientas-perfil').innerText();
    ok('el perfil enseña las tres herramientas con su progreso y lo que pide cada insignia', await p.locator('#herramientas-perfil article').count() === 3
      && /Las herramientas no suben tus niveles/.test(tH) && /0 de \d+ ejercicios de HTML/.test(tH) && /temas con un ejercicio de PSeInt/.test(tH) && /Cinco programas/.test(tH), tH.slice(0, 500));

    // CSS: se mide de verdad a 360 y a 1024 px, sin scripts
    await p.getByRole('button', { name: 'Conseguir la insignia de CSS' }).click(); await p.waitForSelector('#hoja-insignia');
    ok('abre la pantalla de la insignia de CSS con su consigna y la vista previa', /#insignia$/.test(p.url()) && /Insignia de CSS/.test(await p.locator('#v-insignia h1').innerText()) && await p.locator('#vista-insignia').count() === 1);
    await p.fill('#hoja-insignia', pagina('main{display:grid;grid-template-columns:1fr 1fr}')); await comprueba();
    let tR = await resultado();
    ok('dos columnas siempre: falla en el celular y pasa en el computador', /○ En un celular \(360 px\), las tarjetas van en una columna/.test(tR) && /Se ven 2 columnas/.test(tR)
      && /✓ En un computador \(1024 px\), las tarjetas van en dos columnas/.test(tR) && !(await insignias()).css, tR);
    await p.fill('#hoja-insignia', pagina('main{display:grid;grid-template-columns:1fr}@media (min-width:700px){main{grid-template-columns:1fr 1fr}}', undefined, '<div style="width:1500px">ancho</div>')); await comprueba();
    tR = await resultado();
    ok('algo más ancho que la pantalla: falla aunque las columnas estén bien', /○ En un celular \(360 px\), nada se sale por la derecha/.test(tR) && /○ En un computador \(1024 px\), nada se sale/.test(tR) && /✓ En un celular \(360 px\), las tarjetas van en una columna/.test(tR) && !(await insignias()).css, tR);
    await p.fill('#hoja-insignia', pagina('main{display:grid;grid-template-columns:1fr}', undefined,
      '<script>document.querySelector("main").style.gridTemplateColumns = innerWidth > 700 ? "1fr 1fr" : "1fr"</script>')); await comprueba();
    tR = await resultado();
    ok('las medidas no se pueden hacer con un script: la página se mide sin ejecutarlo', /○ En un computador \(1024 px\), las tarjetas van en dos columnas/.test(tR) && /Se ve una columna/.test(tR) && !(await insignias()).css, tR);
    await p.fill('#hoja-insignia', pagina('main{display:grid;gap:12px;grid-template-columns:1fr}@media (min-width:700px){main{grid-template-columns:1fr 1fr}}', undefined, '<pre style="overflow-x:auto">' + 'x'.repeat(300) + '</pre>')); await comprueba();
    ok('una columna en el celular y dos en el computador: insignia de CSS conseguida', /Insignia de CSS conseguida/.test(await p.locator('#v-insignia').innerText()) && (await insignias()).css.entrega === 'composicion-css');
    await p.screenshot({ path: path.join(CAPTURAS, '47-insignia-css.png'), fullPage: true });

    // HTML: las comprobaciones de los ejercicios de regiones y de correo, sobre una misma página
    await p.goto(URL + '#perfil'); await p.waitForSelector('#herramientas-perfil');
    await p.getByRole('button', { name: 'Conseguir la insignia de HTML' }).click(); await p.waitForSelector('#hoja-insignia');
    const regiones = '<header><nav><a href="#inicio">Inicio</a></nav></header><main><h1 id="inicio">Mi taller</h1></main><footer>Dojo</footer>';
    const correo = '<form><label for="correo">Correo</label><input id="correo" name="correo" type="email" required><button>Enviar</button></form>';
    await p.fill('#hoja-insignia', `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>T</title></head><body>${regiones}</body></html>`); await comprueba();
    tR = await resultado();
    ok('sin el formulario de correo, la insignia de HTML no se da y dice lo que falta', /○ /.test(tR) && /✓ /.test(tR) && !(await insignias()).html, tR);
    await p.fill('#hoja-insignia', `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>T</title></head><body>${regiones.replace('</h1>', '</h1>' + correo)}</body></html>`); await comprueba();
    ok('con las regiones y el formulario accesible: insignia de HTML conseguida', /Insignia de HTML conseguida/.test(await p.locator('#v-insignia').innerText()) && (await insignias()).html.entrega === 'pagina-html');

    // PSeInt: cinco programas, cada uno con su borrador y sus pruebas
    await p.goto(URL + '#perfil'); await p.waitForSelector('#herramientas-perfil');
    await p.getByRole('button', { name: 'Conseguir la insignia de PSeInt' }).click(); await p.waitForSelector('#hoja-insignia');
    const reglas = L.reglasInsignias().pseint;
    ok('la insignia de PSeInt enseña sus cinco programas', await p.locator('#v-insignia .pasos-entrega li').count() === reglas.length && (await p.locator('#v-insignia').innerText()).includes(L.consignaPseint(reglas[0]).enunciado));
    await p.fill('#hoja-insignia', 'Algoritmo A\n Escribir "nada"\nFinAlgoritmo'); await p.locator('#comprobar-parte').click(); await p.waitForSelector('#resultado-parte');
    ok('un programa que no funciona lo dice con sus pruebas', await p.locator('#resultado-parte.no').count() === 1 && await p.locator('#resultado-parte .prueba.no').count() > 0);
    await comprueba();
    ok('con programas que no funcionan no se da la insignia', /○ /.test(await resultado()) && !(await insignias()).pseint);
    for (const [k, r] of reglas.entries()) {
      await p.locator('#v-insignia .pasos-entrega li').nth(k).getByRole('button').click(); await p.waitForSelector('#hoja-insignia');
      await p.fill('#hoja-insignia', Wm.porId[L.consignaPseint(r).id].sol.ps); await p.locator('#comprobar-parte').click(); await p.waitForSelector('#resultado-parte.si');
    }
    ok('los cinco programas funcionan', /Programas que funcionan: 5 de 5/.test(await p.locator('#v-insignia').innerText()));
    await p.reload(); await p.waitForSelector('#hoja-insignia');
    ok('tras recargar, los programas siguen guardados', /Programas que funcionan: 5 de 5/.test(await p.locator('#v-insignia').innerText()));
    await comprueba();
    ok('insignia de PSeInt conseguida', /Insignia de PSeInt conseguida/.test(await p.locator('#v-insignia').innerText()) && (await insignias()).pseint.entrega === 'programas-pseint');
    await p.goto(URL + '#perfil'); await p.waitForSelector('#herramientas-perfil');
    ok('el perfil enseña las tres insignias conseguidas y ya no las ofrece', await p.locator('#herramientas-perfil .insignia:has-text("Insignia conseguida")').count() === 3
      && await p.getByRole('button', { name: /Conseguir la insignia/ }).count() === 0
      && await p.locator('#herramientas-perfil').innerText().then(t => !/Para la insignia/.test(t)));
    await c.close();

    // En el móvil: la vista previa de 1024 px se desplaza dentro de su marco, sin sacar la página de la pantalla
    ({ c, p } = await nueva(b, { ...devices['iPhone 13'] }, d0));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#herramientas-perfil');
    await p.getByRole('button', { name: 'Conseguir la insignia de CSS' }).click(); await p.waitForSelector('#hoja-insignia');
    await p.getByRole('button', { name: 'Computador (1024 px)' }).click(); await pausa(200);
    ok('móvil · la insignia de CSS no se sale de la pantalla', await sinDesbordar(p));
    await c.close();
  }

  console.log('25. La práctica de los niveles 6 a 13: grupos, tareas y preguntas desde el perfil (Python nivel 5 → 6)');
  {
    const Am = require('../avanzado.js'), plan6 = Am.planNivel(6), g1 = plan6.grupos[0], g2 = plan6.grupos[1];
    const n5 = JSON.parse(fs.readFileSync(path.join(__dirname, 'progreso-nivel5.json'), 'utf8')); n5.bienvenida = true;
    const rutaPy = () => p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).niveles.rutas.python);
    const hechos6 = async () => ((await rutaPy()).avanzadas || {})['6'] || [];
    /* la opción buena de la pregunta en pantalla, con el banco del núcleo de la página (misma semilla del día) */
    const correctaDe = qid => p.evaluate(q => { const L = window.Nucleo.niveles, d = JSON.parse(localStorage.getItem('dojo-progreso'));
      const x = L.practicaAvanzada(window.Nucleo.normaliza(d, window.Dojo, window.Ingles, window.Habla), 'python').flatMap(g => g.preguntas).find(y => y.id === q);
      const pr = L.preguntaAvanzada('python', 6, q, x.semilla); return { correcta: pr.correcta, n: pr.opciones.length, texto: pr.opciones[pr.correcta] }; }, qid);
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, n5));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    const tp = await p.locator('#niveles-lenguaje .nivel-lang', { hasText: 'Python' }).innerText();
    ok('el perfil pide los grupos del nivel 6, cada uno con su enlace', new RegExp(`faltan ${plan6.grupos.length} grupos`).test(tp)
      && await p.locator('#niveles-lenguaje').getByRole('button', { name: /^Practicar en Python: / }).count() === plan6.grupos.length, tp.slice(0, 500));
    await p.getByRole('button', { name: `Practicar en Python: ${g1.titulo}` }).click(); await p.waitForSelector('#v-avanzada .items-avanzados');
    const txG = await p.locator('#v-avanzada').innerText();
    ok('abre la práctica de ese grupo, con sus tareas de escribir y su pregunta de leer', /#avanzada$/.test(p.url()) && txG.includes(g1.titulo) && /Hechos: 0 de 3/.test(txG)
      && await p.locator('#v-avanzada .item-avanzado').count() === g1.tareas.length + g1.preguntas.length, txG.slice(0, 400));
    // una tarea: mal y bien
    await p.locator('#v-avanzada .item-avanzado').first().click(); await p.waitForSelector('#hoja-avanzada');
    ok('la tarea enseña su enunciado y un editor', (await p.locator('#v-avanzada').innerText()).includes(g1.tareas[0].enunciado.split('\n')[0]));
    await p.fill('#hoja-avanzada', 'print(0)'); await p.locator('#comprobar-avanzada').click(); await p.waitForSelector('#resultado-avanzada');
    ok('un programa que no funciona lo dice, enseña qué pruebas fallan y no cuenta', await p.locator('#resultado-avanzada.no').count() === 1
      && await p.locator('#resultado-avanzada .prueba.no').count() > 0 && !(await hechos6()).includes(g1.tareas[0].id));
    ok('no enseña la solución', !(await p.locator('#v-avanzada').innerText()).includes(g1.tareas[0].sol.py.split('\n').slice(-1)[0]));
    await p.fill('#hoja-avanzada', g1.tareas[0].sol.py); await p.locator('#comprobar-avanzada').click(); await p.waitForSelector('#resultado-avanzada.si');
    ok('el programa correcto pasa y cuenta para el nivel 6', (await hechos6()).includes(g1.tareas[0].id) && /Hechos: 1 de 3/.test(await p.locator('#v-avanzada').innerText())
      && await p.locator('#v-avanzada .items-avanzados li.hecho').count() === 1);
    await p.reload(); await p.waitForSelector('#v-avanzada .items-avanzados');
    await p.locator('#v-avanzada .item-avanzado').first().click(); await p.waitForSelector('#hoja-avanzada');
    ok('tras recargar sigue en el grupo, con la tarea hecha y su programa guardado', /Hechos: 1 de 3/.test(await p.locator('#v-avanzada').innerText()) && (await p.locator('#hoja-avanzada').inputValue()) === g1.tareas[0].sol.py);
    // la pregunta de leer: fallarla no enseña la buena y la deja para mañana
    const q1 = g1.preguntas[0].id, r1 = await correctaDe(q1);
    await p.locator('#v-avanzada .item-avanzado').last().click(); await p.waitForSelector('#v-avanzada .opcion');
    await p.screenshot({ path: path.join(CAPTURAS, '50-avanzada-pregunta.png'), fullPage: true });
    await p.locator('#v-avanzada .opcion').nth((r1.correcta + 1) % r1.n).click(); await p.waitForSelector('#resultado-avanzada.no');
    const txF = await p.locator('#resultado-avanzada').innerText();
    ok('fallar la pregunta no dice cuál era la buena y la deja para mañana', /No te decimos cuál era/.test(txF) && await p.locator('#v-avanzada .opcion.correcta').count() === 0
      && await p.locator('#v-avanzada .opcion.fallada').count() === 1 && ((await rutaPy()).preguntasFalladas || {})['6'] && !!(await rutaPy()).preguntasFalladas['6'][q1], txF);
    await p.reload(); await p.waitForSelector('#v-avanzada .items-avanzados');
    ok('en la lista sale cuándo vuelve', /vuelve el /.test(await p.locator('#v-avanzada .items-avanzados').innerText()));
    await p.locator('#v-avanzada .item-avanzado').last().click(); await p.waitForSelector('#v-avanzada .respuesta');
    ok('hoy ya no se puede responder', /Esta vuelve mañana/.test(await p.locator('#v-avanzada').innerText()) && await p.locator('#v-avanzada .opcion').count() === 0);
    // otro grupo, entero: deja de faltar en el perfil
    await p.getByRole('button', { name: 'Todos los grupos del nivel 6' }).click(); await p.waitForSelector('#v-avanzada .grupos-avanzados');
    ok('la portada enseña todos los grupos del nivel con lo hecho', await p.locator('#v-avanzada .grupos-avanzados li').count() === plan6.grupos.length
      && /1 de 3 hechos/.test(await p.locator('#v-avanzada .grupos-avanzados li').first().innerText()));
    await p.locator('#v-avanzada .grupos-avanzados .item-av', { hasText: g2.titulo }).click(); await p.waitForSelector('#v-avanzada .items-avanzados');
    for (const [k, t] of g2.tareas.entries()) {
      await p.locator('#v-avanzada .item-avanzado').nth(k).click(); await p.waitForSelector('#hoja-avanzada');
      await p.fill('#hoja-avanzada', t.sol.py); await p.locator('#comprobar-avanzada').click(); await p.waitForSelector('#resultado-avanzada.si');
    }
    const q2 = g2.preguntas[0].id, r2 = await correctaDe(q2);
    await p.locator('#v-avanzada .item-avanzado').last().click(); await p.waitForSelector('#v-avanzada .opcion');
    await p.locator('#v-avanzada .opcion').nth(r2.correcta).click(); await p.waitForSelector('#resultado-avanzada.si');
    ok('acertar la pregunta cuenta y completa el grupo', /Hechos: 3 de 3/.test(await p.locator('#v-avanzada').innerText()) && (await hechos6()).includes(q2));
    await p.setViewportSize({ width: 390, height: 800 }); await pausa(200);
    ok('en el móvil nada se sale de la pantalla', await sinDesbordar(p));
    await p.screenshot({ path: path.join(CAPTURAS, '51-avanzada-movil.png'), fullPage: true });
    await p.setViewportSize({ width: 1280, height: 900 });
    await p.getByRole('button', { name: '← Tu perfil' }).click(); await p.waitForSelector('#niveles-lenguaje');
    const tp2 = await p.locator('#niveles-lenguaje .nivel-lang', { hasText: 'Python' }).innerText();
    ok('en el perfil ese grupo ya no falta', new RegExp(`faltan ${plan6.grupos.length - 1} grupos`).test(tp2)
      && await p.locator('#niveles-lenguaje').getByRole('button', { name: `Practicar en Python: ${g2.titulo}` }).count() === 0, tp2.slice(0, 500));
    await c.close();
  }

  console.log('25b. Los niveles 12 → 13 y el más alto: un solo grupo, la retención y «Llegaste al nivel más alto»');
  {
    const Am = require('../avanzado.js'), base5 = JSON.parse(fs.readFileSync(path.join(__dirname, 'progreso-nivel5.json'), 'utf8'));
    /* Python aprobado hasta el nivel `hasta`: en cada nivel avanzado, la práctica, la entrega y el examen */
    const hastaNivel = hasta => { const d = JSON.parse(JSON.stringify(base5)), r = d.niveles.rutas.python; d.bienvenida = true; r.avanzadas = {};
      for (let n = 6; n <= hasta; n++) { const pl = Am.planNivel(n); r.pagos[n] = ['dominio', 'entrega', 'ingles', 'habla', 'examen'];
        r.entregas[n] = pl.proyecto.pasos.map(() => true); r.avanzadas[n] = pl.grupos.flatMap(g => [...g.tareas, ...g.preguntas]).map(x => x.id); }
      return d; };
    const g13 = Am.planNivel(13).grupos;
    /* con los retos puestos en C++: «Repasar con retos de Python» tiene que dar retos de Python */
    const d12 = hastaNivel(12); d12.niveles.lenguajes.push('cpp'); d12.ajustes = Object.assign({}, d12.ajustes, { lang: 'cpp' });
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, d12));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    const t12 = await p.locator('#niveles-lenguaje .nivel-lang', { hasText: 'Python' }).innerText();
    ok('nivel 12: el perfil pide el grupo del nivel 13 con su enlace', /Nivel 12/.test(t12) && /falta 1 grupo/.test(t12) && g13.length === 1
      && await p.locator('#niveles-lenguaje').getByRole('button', { name: `Practicar en Python: ${g13[0].titulo}` }).count() === 1, t12.slice(0, 600));
    ok('nivel 12: pide «Recuerda lo aprendido» con código, inglés y habla', /Recuerda lo aprendido/.test(t12) && /Código en Python:\s*0 bien de 0 repasos/.test(t12)
      && /Inglés:\s*0 bien de 0 repasos/.test(t12) && /Habla:\s*0 bien de 0 repasos/.test(t12), t12.slice(0, 900));
    ok('cada parte de la retención que falta lleva a repasarla', await p.locator('#niveles-lenguaje .retencion-nivel .btn').count() === 3
      && await p.getByRole('button', { name: 'Repasar con retos de Python' }).count() === 1);
    await p.getByRole('button', { name: 'Repasar inglés' }).click(); await pausa(300);
    ok('«Repasar inglés» abre Inglés', /#ingles$/.test(p.url()), p.url());
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: 'Repasar con retos de Python' }).click(); await p.waitForSelector('#v-retos .reto .reto-cab .insignia.ai');
    const trep = await p.locator('#v-retos').innerText(), langRep = (await p.locator('#v-retos .reto .reto-cab .insignia.ai').innerText()).trim();
    ok('«Repasar con retos de Python» abre retos de Python aunque los retos estuvieran en C++', /#retos$/.test(p.url()) && langRep === 'Python'
      && /Repasas lo aprendido en Python/.test(trep) && /Recuerda/.test(trep), `${langRep} · ${trep.slice(0, 400)}`);
    ok('el repaso no da «Traduce», que no cuenta para la retención (ni como alternativa: con `estricto` cae en «¿Qué muestra?»)',
      !/Traduce/.test(await p.locator('#v-retos .reto .reto-cab .etiqueta').innerText())
      && await p.evaluate(() => ['ordenar', 'hueco', 'error'].every(tipo => { for (let seed = 1; seed <= 5; seed++) { const r = window.Dojo.generar({ tpl: 'comas', lang: 'py', tipo, seed, estricto: true }); if (!r || r.tipo === 'traducir') return false; } return true; })));
    ok('el repaso no cambia el lenguaje elegido para los retos', await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).ajustes.lang) === 'cpp');
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    await p.getByRole('button', { name: `Practicar en Python: ${g13[0].titulo}` }).click(); await p.waitForSelector('#v-avanzada .items-avanzados');
    const tx13 = await p.locator('#v-avanzada').innerText();
    ok('con un solo grupo, abre el grupo directamente, sin «Todos los grupos»', tx13.includes(g13[0].titulo) && new RegExp(`Hechos: 0 de ${g13[0].preguntas.length}`).test(tx13)
      && /Pregunta 1/.test(tx13) && await p.getByRole('button', { name: /^Todos los grupos del nivel/ }).count() === 0, tx13.slice(0, 500));
    const q = g13[0].preguntas[0].id, r = await p.evaluate(qid => { const L = window.Nucleo.niveles, d = JSON.parse(localStorage.getItem('dojo-progreso'));
      const x = L.practicaAvanzada(window.Nucleo.normaliza(d, window.Dojo, window.Ingles, window.Habla), 'python').flatMap(g => g.preguntas).find(y => y.id === qid);
      return L.preguntaAvanzada('python', 13, qid, x.semilla).correcta; }, q);
    await p.locator('#v-avanzada .item-avanzado').first().click(); await p.waitForSelector('#v-avanzada .opcion');
    await p.locator('#v-avanzada .opcion').nth(r).click(); await p.waitForSelector('#resultado-avanzada.si');
    ok('acertar una pregunta del nivel 13 cuenta', new RegExp(`Hechos: 1 de ${g13[0].preguntas.length}`).test(await p.locator('#v-avanzada').innerText())
      && ((await p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).niveles.rutas.python.avanzadas))['13'] || []).includes(q));
    await p.setViewportSize({ width: 390, height: 800 }); await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje'); await pausa(200);
    ok('móvil · el perfil con la retención no se sale de la pantalla', await sinDesbordar(p));
    await p.screenshot({ path: path.join(CAPTURAS, '52-nivel13-retencion.png'), fullPage: true });
    await c.close();
    /* como quien practicaba el grupo del nivel 13 y aprobó el examen: la práctica guardada sigue apuntando a Python */
    ({ c, p } = await nueva(b, { viewport: { width: 1280, height: 900 } }, hastaNivel(13),
      () => { try { localStorage.setItem('dojo-avanzada-ruta', '"python"'); localStorage.setItem('dojo-avanzada-grupo', '"decisiones-13"'); } catch (e) { /* nada */ } }));
    await p.goto(URL + '#perfil'); await p.waitForSelector('#niveles-lenguaje');
    const t13 = await p.locator('#niveles-lenguaje .nivel-lang', { hasText: 'Python' }).innerText();
    ok('nivel 13: el perfil dice que es el nivel más alto y no pide nada más', /Nivel 13/.test(t13) && /Llegaste al nivel más alto de Python/.test(t13)
      && !/Recuerda lo aprendido|Practicar en Python/.test(t13), t13.slice(0, 500));
    await p.goto(URL + '#avanzada'); await p.waitForSelector('#v-avanzada h1');
    ok('nivel 13: la práctica del nivel lo dice en lugar de hablar del nivel 5', /Llegaste al nivel más alto de Python/.test(await p.locator('#v-avanzada').innerText()));
    await c.close();
  }

  console.log('10. Móvil (claro y oscuro): nada se sale de la pantalla');
  for (const esquema of ['light', 'dark']) {
    ({ c, p } = await nueva(b, { ...devices['iPhone 13'], colorScheme: esquema }, { v: 2, bienvenida: true }));
    for (const v of ['hoy', 'retos', 'estudio', 'ingles', 'habla', 'ruta', 'lab', 'plan', 'examen']) {
      await p.goto(URL + '#' + v); await pausa(250);
      ok(`móvil ${esquema} · ${v} sin desbordar`, await sinDesbordar(p));
      if (esquema === 'dark' && (v === 'hoy' || v === 'retos' || v === 'lab' || v === 'ingles')) await p.screenshot({ path: path.join(CAPTURAS, `08-movil-${v}.png`) });
    }
    await c.close();
  }
  ok('sin errores en la consola ni violaciones de seguridad', errores.length === 0, errores);
  await b.close();
  console.log(`\n${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
