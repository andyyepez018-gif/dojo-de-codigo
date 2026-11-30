// Rutas web en un navegador real: guías, ejemplos, ejercicios corregidos (HTML, CSS, JS y PHP de verdad),
// evaluación y un proyecto guiado completo en el IDE.   node pruebas/web-e2e.js [capturas]   (docs/ en el 8770)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const Web = require('../web.js');
const URL = 'http://localhost:8770/';
const capturas = process.argv[2] || null; if (capturas) fs.mkdirSync(capturas, { recursive: true });
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function espera(p, fn, arg, ms = 30000) { const fin = Date.now() + ms; while (Date.now() < fin) { if (await p.evaluate(fn, arg)) return true; await pausa(150); } return false; }

(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1300, height: 950 } });
  await c.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); localStorage.setItem('dojo-iniciado', '1'); } catch (e) {} });
  const p = await c.newPage(), errores = [];
  p.on('pageerror', e => errores.push(e.message)); p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  const foto = async n => { if (capturas) await p.screenshot({ path: path.join(capturas, n + '.png'), fullPage: true }); };
  const aLenguaje = async nombre => { await p.locator('#menu-lateral a[href="#estudio"]').click(); await pausa(300); const v = p.getByRole('button', { name: '← Elegir lenguaje' }); if (await v.count()) { await v.click(); await pausa(200); } await p.locator('.lenguaje-estudio', { hasText: nombre }).first().click(); await pausa(300); };
  /* Escribe en la hoja de un ejercicio (textarea del editor del Dojo) */
  const escribeHoja = async texto => { const t = p.locator('#web-editor textarea, #v-estudio .editor textarea').first(); await t.fill(texto); };

  console.log('1. Portada de Estudio');
  await p.goto(URL + '#estudio'); await pausa(400);
  ok('dos grupos de lenguajes: programación y web', await p.locator('#v-estudio h2.etiqueta', { hasText: 'Desarrollo web' }).count() === 1 && await p.locator('.lenguajes-estudio.web .lenguaje-estudio').count() === 4);
  await foto('w1-portada');

  console.log('2. Guía de JavaScript: capítulo y ejemplo ejecutable');
  await aLenguaje('JavaScript');
  ok('la guía de JavaScript tiene sus capítulos', await p.locator('.capitulo').count() === Web.guias.js.capitulos.length);
  const capConEjemplo = Web.guias.js.capitulos.findIndex(c => c.secciones.some(s => s.ej));
  await p.locator('.capitulo').nth(capConEjemplo).click(); await pausa(300);
  await p.locator('.ejemplo-estudio').first().getByRole('button', { name: 'Ejecutar' }).click();
  ok('el ejemplo de JavaScript se ejecuta de verdad', await espera(p, () => /Lo que muestra/i.test(document.querySelector('.ejemplo-estudio')?.innerText || '')));
  await foto('w2-capitulo-js');

  console.log('3. Ejercicios: resolverlos de verdad en los cuatro lenguajes');
  for (const lang of ['html', 'css', 'js', 'php']) {
    const ej = Web.ejercicios.find(e => e.lang === lang && e.nivel === 1) || Web.ejercicios.find(e => e.lang === lang);
    await aLenguaje({ html: 'HTML', css: 'CSS', js: 'JavaScript', php: 'PHP' }[lang]);
    await p.locator('.tarjeta.acceso', { hasText: 'Ejercicios' }).click(); await pausa(300);
    await p.locator('.ejercicio-web', { hasText: ej.titulo }).first().click(); await pausa(300);
    await p.locator('#web-comprobar').click();
    await espera(p, () => /pruebas pasan|Resuelto/.test(document.querySelector('#web-resultado')?.innerText || ''), null, 120000);
    ok(`${lang}: el código de inicio NO pasa`, !/Resuelto/.test(await p.locator('#web-resultado').innerText()), await p.locator('#web-resultado').innerText());
    await escribeHoja(ej.solucion); await p.locator('#web-comprobar').click();
    await espera(p, () => /Resuelto|pruebas pasan/.test(document.querySelector('#web-resultado')?.innerText || '') && !/Comprobando/.test(document.querySelector('#web-resultado')?.innerText || ''), null, 120000);
    const res = await p.locator('#web-resultado').innerText();
    ok(`${lang}: la solución pasa todas las pruebas`, /Resuelto/.test(res), res.slice(0, 500));
    if (lang === 'php') await foto('w3-ejercicio-php');
  }

  console.log('4. Evaluación');
  await aLenguaje('CSS');
  await p.locator('.tarjeta.acceso', { hasText: 'Evaluación' }).click(); await pausa(300);
  const nPreg = Web.evaluaciones.css.length; let aciertos = 0;
  for (let k = 0; k < nPreg; k++) {
    const texto = await p.locator('.reto h2').innerText(), q = Web.evaluaciones.css.find(x => x.pregunta === texto);
    await p.locator('.opcion').nth(q ? q.correcta : 0).click(); await pausa(80);
    if (await p.locator('.respuesta.si').count()) aciertos++;
    await p.locator('#web-siguiente').click(); await pausa(80);
  }
  ok('la evaluación corrige, explica y da la nota', aciertos === nPreg && /100 %/.test(await p.locator('#v-estudio h1').innerText()), { aciertos, nPreg });

  console.log('5. Proyecto guiado en el IDE (con PHP)');
  await aLenguaje('PHP');
  const proy = Web.proyectos.find(x => x.id === 'contacto');
  await p.locator('.tarjeta.acceso', { hasText: proy.titulo }).click();
  await p.waitForSelector('.cm-editor', { timeout: 20000 });
  ok('el proyecto se abre en el IDE con el panel «Guía»', await p.locator('[data-p=guia][aria-selected=true]').count() === 1 && /paso 1 de 3/i.test(await p.locator('.guia-ide').innerText()));
  await p.locator('#ide-comprobar-paso').click();
  await espera(p, () => !/Comprobando/.test(document.querySelector('#ide-comprobar-paso')?.innerText || 'x') && !!document.querySelector('.guia-ide .checks'), null, 60000);
  ok('el paso 1 sin hacer no pasa', !/Paso superado/.test(await p.locator('.guia-ide').innerText()));
  // Resolver cada paso con la solución (simula al alumno) y avanzar
  for (let k = 0; k < proy.pasos.length; k++) {
    for (const [ruta, texto] of Object.entries(proy.pasos[k].solucion)) {
      await p.keyboard.press('Control+p'); await p.locator('.dialogo-ide.rapido input').fill(ruta); await p.keyboard.press('Enter'); await pausa(200);
      if (!(await p.locator('.pestana-ide .abre[aria-current=page]', { hasText: ruta.split('/').pop() }).count())) {
        await p.locator('.ide-explorador').getByRole('button', { name: 'Nuevo archivo' }).click(); await p.locator('.dialogo-ide input').fill(ruta); await p.locator('.dialogo-ide button[type=submit]').click(); await pausa(300);
      }
      await p.locator('.cm-content').click(); await p.keyboard.press('Control+A'); await p.keyboard.press('Delete'); await p.locator('.cm-content').fill(texto); await pausa(150);
    }
    await p.locator('[data-p=guia]').click(); await p.locator('#ide-comprobar-paso').click();
    const paso = await espera(p, () => /Paso superado/.test(document.querySelector('.guia-ide')?.innerText || ''), null, 120000);
    ok(`paso ${k + 1}: con la solución se supera`, paso, await p.locator('.guia-ide').innerText().catch(() => ''));
    if (!paso) break;
    if (k + 1 < proy.pasos.length) { await p.getByRole('button', { name: 'Ir al paso siguiente →' }).click(); await p.locator('.dialogo-ide .btn.peligro').click(); await pausa(500); }
  }
  ok('al terminar dice «¡Proyecto terminado!»', /Proyecto terminado/.test(await p.locator('.guia-ide').innerText()));
  ok('la solución del paso anterior queda guardada en mi-paso-N', await p.locator('.ide-arbol .nombre-nodo', { hasText: 'mi-paso-1' }).count() === 1);
  await foto('w5-proyecto-guiado');

  ok('sin errores en la consola', errores.length === 0, errores);
  console.log(`\n${bien} bien, ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
