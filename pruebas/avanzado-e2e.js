// Práctica avanzada (rangos 6–13) en un navegador real: cada tipo de ítem se resuelve de verdad, el código de
// partida no pasa y el logro queda en el perfil.   node pruebas/avanzado-e2e.js   (docs/ en el puerto 8770)
const { chromium } = require('playwright');
const A = require('../avanzado.js');
const URL = 'http://localhost:8770/';
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function espera(p, fn, arg, ms = 30000) { const fin = Date.now() + ms; while (Date.now() < fin) { if (await p.evaluate(fn, arg)) return true; await pausa(150); } return false; }

(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1300, height: 950 } });   // sin serviceWorkers:'block': Playwright lo inyecta también en los marcos aislados y ahí falla
  await c.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); localStorage.setItem('dojo-iniciado', '1'); } catch (e) {} });
  const p = await c.newPage(), errores = [];
  p.on('pageerror', e => errores.push(e.message)); p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  const logros = () => p.evaluate(() => (JSON.parse(localStorage.getItem('dojo-progreso') || '{}').logros) || {});
  const portada = async () => { await p.locator('#menu-lateral a[href="#estudio"]').click(); await pausa(250); const v = p.getByRole('button', { name: '← Estudio' }); if (await v.count()) { await v.first().click(); await pausa(200); } const e = p.getByRole('button', { name: '← Elegir lenguaje' }); if (await e.count()) await e.click(); await p.locator('.practica-avanzada').click(); await pausa(250); };
  const abreItem = async titulo => { await portada(); await p.locator('.item-av', { hasText: titulo }).first().click(); await pausa(300); };
  /* Escribe en todos los archivos de un proyecto abierto en el IDE */
  const ponArchivos = async archivos => {
    for (const [ruta, texto] of Object.entries(archivos)) {
      await p.keyboard.press('Control+p'); await p.locator('.dialogo-ide.rapido input').fill(ruta); await pausa(100); await p.keyboard.press('Enter'); await pausa(200);
      if (!(await p.locator('.pestana-ide .abre[aria-current=page]', { hasText: ruta.split('/').pop() }).count())) {
        if (await p.locator('dialog[open]').count()) await p.keyboard.press('Escape');
        await p.locator('.ide-explorador').getByRole('button', { name: 'Nuevo archivo' }).click(); await p.locator('.dialogo-ide input').fill(ruta); await p.locator('.dialogo-ide button[type=submit]').click(); await pausa(300);
      }
      await p.locator('.cm-content').click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Delete'); await p.locator('.cm-content').fill(texto); await pausa(120);
    }
  };
  const compruebaProyecto = async () => { await p.locator('[data-p=guia]').click(); await p.locator('#ide-comprobar-paso').click(); await espera(p, () => { const b = document.querySelector('#ide-comprobar-paso'); return b && !b.disabled && !!document.querySelector('.guia-ide .checks'); }, null, 150000); return p.locator('.guia-ide').innerText(); };

  console.log('1. Portada');
  await p.goto(URL + '#estudio'); await pausa(400); await p.locator('.practica-avanzada').click(); await pausa(300);
  ok('la práctica avanzada muestra los cinco bloques de rango', await p.locator('#v-estudio section.tarjeta h2').allInnerTexts().then(t => ['Programador intermedio', 'Programador avanzado', 'Programador senior', 'Arquitecto de software', 'Ingeniero de élite'].every(n => t.includes(n))));

  console.log('2. Tarea de escribir (rango 6, Python y C++)');
  const t = A.tareas.find(x => A.competencias.find(cc => cc.id === x.competencia).rango === 6);
  await abreItem(t.enunciado.split('\n')[0].slice(0, 40));
  await p.locator('#av-editor').fill('print("hola")'); await p.locator('#av-comprobar').click(); await pausa(400);
  ok('un programa incorrecto no pasa y dice por qué', /Todavía no/.test(await p.locator('#av-resultado').innerText()));
  await p.locator('#av-editor').fill(t.sol.py); await p.locator('#av-comprobar').click(); await pausa(500);
  ok('la solución en Python pasa y queda el logro', /Correcto/.test(await p.locator('#av-resultado').innerText()) && ((await logros())['tarea:' + t.id] || {}).langs?.includes('py'), await logros());
  await p.locator('.chip', { hasText: 'C++' }).click(); await p.locator('#av-editor').fill(t.sol.cpp); await p.locator('#av-comprobar').click(); await pausa(600);
  ok('y en C++ se añade el lenguaje al mismo logro (sin pagar dos veces la tarea)', ((await logros())['tarea:' + t.id] || {}).langs?.includes('cpp'));

  console.log('3. Lectura de código y revisión');
  const lec = A.lectura.find(x => x.competencia === t.competencia);
  await abreItem('Leer código'); await p.locator('.opcion').first().click(); await pausa(300);
  const acerto = await p.locator('.respuesta.si').count() === 1;
  ok('la lectura corrige y explica; el logro solo si acierta', await p.locator('.respuesta').count() === 1 && (!!(await logros())['lectura:' + lec.id] === acerto || Object.keys(await logros()).some(k => k.startsWith('lectura:')) === acerto));
  const rv = A.revision[0];
  await abreItem(rv.pregunta.slice(0, 30)); await p.locator('.opcion').nth((rv.correcta + 1) % rv.opciones.length).click(); await pausa(300);
  ok('revisión: una respuesta equivocada no da el logro', !(await logros())['revision:' + rv.id]);
  await p.getByRole('button', { name: 'Volver a intentarlo' }).click(); await p.locator('.opcion').nth(rv.correcta).click(); await pausa(300);
  ok('revisión: la correcta sí', !!(await logros())['revision:' + rv.id]);

  console.log('4. Algoritmo en JavaScript (rango 13)');
  const al = A.algoritmos[0];
  await abreItem(al.titulo); await p.locator('.chip', { hasText: 'JavaScript' }).click();
  await p.locator('#av-editor').fill(al.sol.js); await p.locator('#av-comprobar').click();
  await espera(p, () => /Correcto|Todavía/.test(document.querySelector('#av-resultado')?.innerText || ''), null, 60000);
  ok('el algoritmo en JavaScript pasa todas las pruebas y queda el logro', /Correcto/.test(await p.locator('#av-resultado').innerText()) && ((await logros())['algoritmo:' + al.id] || {}).langs?.includes('js'), await p.locator('#av-resultado').innerText());

  console.log('5. Proyectos en el IDE: mantenimiento, pruebas, refactorización e integración');
  for (const [tipo, item] of [['mantenimiento', A.mantenimiento.find(x => x.lang === 'js')], ['tests', A.escribirPruebas[0]], ['refactor', A.refactorizacion[0]], ['integracion', A.integracion]]) {
    await abreItem(item.titulo); await p.getByRole('button', { name: /Abrir en Proyectos|Abrir otra vez/ }).click();
    await p.waitForSelector('.cm-editor', { timeout: 20000 }); await pausa(300);
    const antes = await compruebaProyecto();
    ok(`${tipo}: lo de partida no pasa`, !/Todo correcto/.test(antes), antes.slice(0, 300));
    await ponArchivos(item.solucion);
    const despues = await compruebaProyecto();
    ok(`${tipo}: con la solución se supera y queda el logro`, /Todo correcto/.test(despues) && !!(await logros())[tipo + ':' + item.id], despues.slice(0, 500));
  }

  ok('sin errores en la consola', errores.length === 0, errores);
  console.log(`\n${bien} bien, ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
