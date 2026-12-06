// Accesibilidad con axe-core (WCAG 2.1 A y AA) en cada pantalla, en claro y oscuro, escritorio y móvil.
//   node pruebas/accesibilidad.js   (docs/ en el puerto 8770; npm install --no-save axe-core)
const { chromium } = require('playwright');
const fs = require('fs');
const { supabaseFalso } = require('./supabase-falso.js');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const URL = 'http://localhost:8770/';
const VISTAS = ['hoy', 'hoy-2', 'retos', 'estudio', 'ruta', 'ingles', 'habla', 'lab', 'plan', 'perfil', 'perfil-entrega'];
/* El examen por lenguaje se revisa con un progreso de Python que deja abierto el del nivel 6 (preguntas avanzadas):
   la lista de exámenes de #examen, la portada, una pregunta, el resultado y el repaso */
const EXAMEN = ['examen-lista', 'examen-portada', 'examen-pregunta', 'examen-resultado', 'examen-repaso'];
function progresoExamen() {
  globalThis.Motor = require('../motor.js');
  const path = require('path'), N = require('../nucleo.js'), D = require('../contenido.js'), I = require('../ingles.js'), J = require('../habla.js'), A = require('../avanzado.js'), L = N.niveles;
  const d = N.normaliza(JSON.parse(fs.readFileSync(path.join(__dirname, 'progreso-nivel5.json'), 'utf8')), D, I, J); d.bienvenida = true;
  for (const u of I.unidades) d.ingles.unidades[u.id] = { ultimos: Array(8).fill(1), intentos: 8, aciertos: 8, conversa: 1 };
  for (const bl of J.bloques) d.jerga.bloques[bl.id] = { ultimos: Array(8).fill(1), intentos: 8, aciertos: 8 };
  const { grupos, proyecto } = A.planNivel(6);
  for (const g of grupos) {
    for (const t of g.tareas) L.registraPractica(d, 'python', g.id, { tipo: 'tarea-avanzada', id: t.id, lang: 'py', codigo: t.sol.py });
    for (const q of g.preguntas) {
      const semilla = L.practicaAvanzada(d, 'python').find(x => x.id === g.id).preguntas.find(x => x.id === q.id).semilla;
      L.registraPractica(d, 'python', g.id, { tipo: 'lectura-avanzada', id: q.id, lang: 'py', semilla, opcion: L.preguntaAvanzada('python', 6, q.id, semilla).correcta });
    }
  }
  proyecto.pasos.forEach((paso, i) => L.entrega(d, 'python', i, paso.sol.py));
  if (!L.estado(d, 'python').examenDisponible) throw new Error('el progreso de prueba no deja abierto el examen de Python');
  return JSON.stringify(d);
}
function progresoHerramientas() {
  const N = require('../nucleo.js'), D = require('../contenido.js'), I = require('../ingles.js'), J = require('../habla.js');
  const d = N.normaliza(null, D, I, J); d.bienvenida = true;
  N.niveles.selecciona(d, { lenguajes: ['python'], herramientas: ['html', 'css', 'pseint'] });
  return JSON.stringify(d);
}
(async () => {
  const b = await chromium.launch(); const hallazgos = new Map(), conExamen = progresoExamen(), conHerramientas = progresoHerramientas();
  const conNivel5 = (() => { const d = JSON.parse(fs.readFileSync(require('path').join(__dirname, 'progreso-nivel5.json'), 'utf8')); d.bienvenida = true; return JSON.stringify(d); })();
  /* Python aprobado hasta el nivel 12: el perfil pide la retención del nivel 13 y su único grupo de preguntas */
  const conNivel12 = (() => { const A = require('../avanzado.js'), d = JSON.parse(fs.readFileSync(require('path').join(__dirname, 'progreso-nivel5.json'), 'utf8')), r = d.niveles.rutas.python;
    d.bienvenida = true; r.avanzadas = {};
    for (let n = 6; n <= 12; n++) { const pl = A.planNivel(n); r.pagos[n] = ['dominio', 'entrega', 'ingles', 'habla', 'examen']; r.entregas[n] = pl.proyecto.pasos.map(() => true); r.avanzadas[n] = pl.grupos.flatMap(g => [...g.tareas, ...g.preguntas]).map(x => x.id); }
    return JSON.stringify(d); })();
  const revisa = async (p, donde) => {
    await p.addScriptTag({ content: AXE });
    const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })).violations.map(x => ({ id: x.id, impact: x.impact, help: x.help, nodos: x.nodes.slice(0, 3).map(n => n.target.join(' ') + ' — ' + (n.failureSummary || '').split('\n').slice(1, 2).join('')) })));
    for (const x of r) { const k = x.id + '|' + x.nodos[0]; if (!hallazgos.has(k)) hallazgos.set(k, Object.assign(x, { donde })); }
  };
  for (const [ancho, esquema] of [[1280, 'light'], [1280, 'dark'], [390, 'light']]) {
    const c = await b.newContext({ viewport: { width: ancho, height: 860 }, colorScheme: esquema, bypassCSP: true, serviceWorkers: 'block' });
    await c.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); localStorage.setItem('dojo-iniciado', '1'); } catch (e) {} });
    const p = await c.newPage();
    for (const v of VISTAS) {
      await p.goto(URL + '#' + v.split('-')[0]); await p.waitForTimeout(500);
      /* hoy-2: el paso 2 de la bienvenida (cómo funciona el Dojo) */
      if (v === 'hoy-2' && await p.locator('.bienvenida').count()) { await p.getByRole('button', { name: 'Python' }).click(); await p.getByRole('button', { name: 'Seguir' }).click(); await p.waitForSelector('.guia-secciones'); }
      if (v === 'lab') {
        await p.locator('#v-lab .chip-proyectos').click(); await p.waitForSelector('.plantillas-ide, .cm-editor', { timeout: 15000 });
        if (await p.locator('.plantillas-ide').count()) { await p.locator('.plantilla-ide').first().click(); await p.locator('.dialogo-ide input').fill('A11y'); await p.locator('.dialogo-ide button[type=submit]').click(); await p.waitForSelector('.cm-editor'); }
      }
      /* perfil: con las escaleras de cada lenguaje abiertas */
      if (v === 'perfil') { await p.waitForSelector('#niveles-lenguaje'); await p.evaluate(() => document.querySelectorAll('#v-perfil details').forEach(d => { d.open = true; })); }
      /* perfil-entrega: la entrega del nivel, con un paso comprobado que no funciona (se ven las pruebas) */
      if (v === 'perfil-entrega') {
        await p.waitForSelector('#niveles-lenguaje'); await p.getByRole('button', { name: /la entrega de/ }).first().click(); await p.waitForSelector('#hoja-entrega');
        await p.fill('#hoja-entrega', 'print(1)'); await p.locator('#comprobar-entrega').click(); await p.waitForSelector('#resultado-entrega', { timeout: 30000 });
      }
      await revisa(p, `${v} ${ancho}px ${esquema}`);
    }
    await c.close();
    const ce = await b.newContext({ viewport: { width: ancho, height: 860 }, colorScheme: esquema, bypassCSP: true, serviceWorkers: 'block' });
    await ce.addInitScript(d => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); if (!localStorage.getItem('dojo-iniciado')) { localStorage.setItem('dojo-progreso', d); localStorage.setItem('dojo-iniciado', '1'); } } catch (e) {} }, conExamen);
    const pe = await ce.newPage();
    await pe.goto(URL + '#perfil'); await pe.waitForSelector('#niveles-lenguaje');
    for (const v of EXAMEN) {
      if (v === 'examen-lista') { await pe.goto(URL + '#examen'); await pe.waitForSelector('#v-examen .examenes-lenguaje'); }
      if (v === 'examen-portada') { await pe.goto(URL + '#perfil'); await pe.waitForSelector('#niveles-lenguaje'); await pe.getByRole('button', { name: 'Hacer el examen de Python' }).click(); await pe.waitForSelector('#ex-empezar'); }
      if (v === 'examen-pregunta') { await pe.click('#ex-empezar'); await pe.waitForSelector('#v-examen .pregunta'); }
      if (v === 'examen-resultado') {   // se responde cualquier cosa hasta el final
        for (let k = 0; k < 80 && await pe.locator('#v-examen .pregunta').count(); k++) {
          if (await pe.locator('#v-examen .opcion').count()) await pe.locator('#v-examen .opcion').first().click();
          else if (await pe.locator('#ex-hoja').count()) await pe.fill('#ex-hoja', 'x');
          else if (await pe.locator('#ex-linea').count()) await pe.fill('#ex-linea', 'x');
          else if (await pe.locator('#ex-texto').count()) await pe.fill('#ex-texto', 'x');
          else while (await pe.locator('#v-examen .fichas .ficha, #v-examen .piezas .pieza').count()) await pe.locator('#v-examen .fichas .ficha, #v-examen .piezas .pieza').first().click();
          await pe.locator('#ex-siguiente').click();
        }
        await pe.waitForSelector('.resultado-examen', { timeout: 60000 });
      }
      if (v === 'examen-repaso') { await pe.click('#ex-repasar'); await pe.waitForSelector('#v-examen .pregunta'); }
      await pe.waitForTimeout(400);
      await revisa(pe, `${v} ${ancho}px ${esquema}`);
    }
    await ce.close();
    /* La práctica de los niveles 6 a 13 (Python 5 → 6): la portada de grupos, una tarea que no funciona y una pregunta fallada */
    const ca = await b.newContext({ viewport: { width: ancho, height: 860 }, colorScheme: esquema, bypassCSP: true, serviceWorkers: 'block' });
    await ca.addInitScript(d => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); if (!localStorage.getItem('dojo-iniciado')) { localStorage.setItem('dojo-progreso', d); localStorage.setItem('dojo-iniciado', '1'); } } catch (e) {} }, conNivel5);
    const pa = await ca.newPage();
    await pa.goto(URL + '#perfil'); await pa.waitForSelector('#niveles-lenguaje');
    await pa.getByRole('button', { name: /^Practicar en Python: / }).first().click(); await pa.waitForSelector('#v-avanzada .items-avanzados');
    await pa.getByRole('button', { name: /^Todos los grupos del nivel/ }).click(); await pa.waitForSelector('#v-avanzada .grupos-avanzados');
    await pa.waitForTimeout(300);
    await revisa(pa, `avanzada-grupos ${ancho}px ${esquema}`);
    await pa.locator('#v-avanzada .grupos-avanzados .item-av').first().click(); await pa.waitForSelector('#v-avanzada .items-avanzados');
    await pa.locator('#v-avanzada .item-avanzado').first().click(); await pa.waitForSelector('#hoja-avanzada');
    await pa.fill('#hoja-avanzada', 'print(0)'); await pa.locator('#comprobar-avanzada').click(); await pa.waitForSelector('#resultado-avanzada');
    await pa.waitForTimeout(300);
    await revisa(pa, `avanzada-tarea ${ancho}px ${esquema}`);
    await pa.locator('#v-avanzada .item-avanzado').last().click(); await pa.waitForSelector('#v-avanzada .opcion');
    await pa.locator('#v-avanzada .opcion').first().click(); await pa.waitForSelector('#resultado-avanzada');
    await pa.waitForTimeout(300);
    await revisa(pa, `avanzada-pregunta ${ancho}px ${esquema}`);
    await ca.close();
    /* El nivel 13: la retención en el perfil y el grupo único, que se abre directamente */
    const c13 = await b.newContext({ viewport: { width: ancho, height: 860 }, colorScheme: esquema, bypassCSP: true, serviceWorkers: 'block' });
    await c13.addInitScript(d => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); if (!localStorage.getItem('dojo-iniciado')) { localStorage.setItem('dojo-progreso', d); localStorage.setItem('dojo-iniciado', '1'); } } catch (e) {} }, conNivel12);
    const p13 = await c13.newPage();
    await p13.goto(URL + '#perfil'); await p13.waitForSelector('#niveles-lenguaje .retencion-nivel');
    await p13.waitForTimeout(300);
    await revisa(p13, `perfil-retencion ${ancho}px ${esquema}`);
    await p13.getByRole('button', { name: /^Practicar en Python: / }).first().click(); await p13.waitForSelector('#v-avanzada .items-avanzados');
    await p13.locator('#v-avanzada .item-avanzado').first().click(); await p13.waitForSelector('#v-avanzada .opcion');
    await p13.waitForTimeout(300);
    await revisa(p13, `avanzada-nivel13 ${ancho}px ${esquema}`);
    await c13.close();
    /* Las insignias: el perfil con las tres herramientas, CSS con un resultado que falla y PSeInt con un programa que no funciona */
    const ci = await b.newContext({ viewport: { width: ancho, height: 860 }, colorScheme: esquema, bypassCSP: true, serviceWorkers: 'block' });
    await ci.addInitScript(d => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); if (!localStorage.getItem('dojo-iniciado')) { localStorage.setItem('dojo-progreso', d); localStorage.setItem('dojo-iniciado', '1'); } } catch (e) {} }, conHerramientas);
    const pi = await ci.newPage();
    await pi.goto(URL + '#perfil'); await pi.waitForSelector('#herramientas-perfil');
    await pi.waitForTimeout(400);
    await revisa(pi, `perfil-herramientas ${ancho}px ${esquema}`);
    await pi.getByRole('button', { name: 'Conseguir la insignia de CSS' }).click(); await pi.waitForSelector('#hoja-insignia');
    await pi.locator('#comprobar-insignia').click(); await pi.waitForSelector('#resultado-insignia', { timeout: 30000 });
    await pi.waitForTimeout(400);
    await revisa(pi, `insignia-css ${ancho}px ${esquema}`);
    await pi.goto(URL + '#perfil'); await pi.waitForSelector('#herramientas-perfil');
    await pi.getByRole('button', { name: 'Conseguir la insignia de PSeInt' }).click(); await pi.waitForSelector('#hoja-insignia');
    await pi.locator('#comprobar-parte').click(); await pi.waitForSelector('#resultado-parte');
    await pi.waitForTimeout(400);
    await revisa(pi, `insignia-pseint ${ancho}px ${esquema}`);
    await ci.close();
    /* El aviso que sale al crear la cuenta (diálogo modal), con el Supabase de mentira */
    const cr = await b.newContext({ viewport: { width: ancho, height: 860 }, colorScheme: esquema, bypassCSP: true, serviceWorkers: 'block' });
    await supabaseFalso(cr);
    const pr = await cr.newPage();
    await pr.goto(URL + '#hoy'); await pr.waitForSelector('#acceso');
    await pr.getByRole('tab', { name: 'Crear cuenta' }).click(); await pr.waitForSelector('#acceso-ficha');
    for (const [k, v] of Object.entries({ nombre: 'Ana Pérez', correo: 'ana@correo.com', ficha: '2834567', clave: 'clave1234', clave2: 'clave1234' })) await pr.fill('#acceso-' + k, v);
    await pr.check('#acceso-acepta'); await pr.click('#acceso-crear'); await pr.waitForSelector('#acceso', { state: 'detached' });
    await pr.locator('#bienvenida-registro:modal').waitFor();
    await pr.waitForTimeout(700);   // que termine la animación de entrada (el contraste se mide sin transparencias)
    /* axe no mide el contraste dentro de un diálogo modal si la app de detrás queda debajo («se solapa con otros
       elementos»): se oculta lo de detrás para que lo mida. El título va sobre un degradado, que axe no mide: se
       comprueba aparte contra el fondo y contra el degradado más intenso puesto encima. */
    await pr.evaluate(() => document.querySelectorAll('body > :not(dialog)').forEach(x => { x.style.visibility = 'hidden'; }));
    await revisa(pr, `aviso-registro ${ancho}px ${esquema}`);
    const sinMedir = await pr.evaluate(async () => (await axe.run('#bienvenida-registro', { runOnly: ['color-contrast'] })).incomplete
      .flatMap(v => v.nodes.map(n => n.target.join(' '))).filter(t => t !== '#bienvenida-registro-t'));
    if (sinMedir.length) hallazgos.set('aviso-sin-medir|' + ancho + esquema, { id: 'color-contrast', impact: 'serious', help: 'axe no pudo medir el contraste en el aviso de registro', nodos: sinMedir, donde: `aviso-registro ${ancho}px ${esquema}` });
    const titulo = await pr.evaluate(() => {
      const rgb = t => (t.match(/[\d.]+/g) || []).map(Number), lum = c => { const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const t = document.querySelector('#bienvenida-registro-t'), cab = t.closest('header');
      /* el fondo liso más cercano: el de la cabecera o, si es transparente, el de quien la contiene */
      let caja = t; while (caja.parentElement && (rgb(getComputedStyle(caja).backgroundColor)[3] ?? 1) === 0) caja = caja.parentElement;
      const fondo = rgb(getComputedStyle(caja).backgroundColor).slice(0, 3);
      /* Todos los fondos posibles: cada parada de cada capa del degradado (o nada de esa capa), unas encima de otras.
         Entre dos paradas el color pasa en línea recta, así que el peor contraste está en una parada. */
      const sobre = (c, f) => { const a = c.length > 3 ? c[3] : 1; return f.map((v, i) => c[i] * a + v * (1 - a)); };
      let fondos = [fondo];
      for (const capa of getComputedStyle(cab).backgroundImage.split(/,\s*(?=radial|linear|conic)/).reverse()) {   // la última capa va debajo
        const paradas = (capa.match(/rgba?\([^)]*\)/g) || []).map(rgb);
        if (paradas.length) fondos = fondos.flatMap(f => [f, ...paradas.map(c => sobre(c, f))]);
      }
      /* El texto, con su transparencia, puesto sobre cada fondo */
      const cs = getComputedStyle(t), letra = rgb(cs.color), grande = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && Number(cs.fontWeight) >= 700);
      return { minimo: Math.min(...fondos.map(f => contraste(sobre(letra, f), f))), pide: grande ? 3 : 4.5 };
    });
    if (titulo.minimo < titulo.pide) hallazgos.set('aviso-titulo|' + ancho + esquema, { id: 'color-contrast', impact: 'serious', help: `el título del aviso de registro tiene un contraste de ${titulo.minimo.toFixed(2)} (pide ${titulo.pide})`, nodos: ['#bienvenida-registro-t'], donde: `aviso-registro ${ancho}px ${esquema}` });
    await cr.close();
  }
  for (const x of hallazgos.values()) console.log(`✗ [${x.impact}] ${x.id}: ${x.help} (${x.donde})\n    ${x.nodos.join('\n    ')}`);
  console.log(`\n${hallazgos.size ? 0 : 1} bien, ${hallazgos.size} mal`); await b.close(); process.exit(hallazgos.size ? 1 : 0);
})();
