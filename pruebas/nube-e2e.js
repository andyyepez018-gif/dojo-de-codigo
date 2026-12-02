// Los proyectos del laboratorio en la cuenta: dos «aparatos» (dos contextos del navegador) con la misma cuenta
// y un Supabase de mentira compartido. node pruebas/nube-e2e.js   (docs/ en el puerto 8770)
const { chromium } = require('playwright');
const { supabaseFalso } = require('./supabase-falso.js');
const URL = 'http://localhost:8770/';
let AXE = null; try { AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { /* sin axe-core: se salta esa comprobación */ }
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function espera(p, fn, arg, ms = 15000) { const fin = Date.now() + ms; while (Date.now() < fin) { if (await p.evaluate(fn, arg)) return true; await pausa(150); } return false; }

/* El SQL del panel del instructor (supabase/esquema.sql) sobre el Supabase de mentira: roles, resúmenes, fichas de
   cada instructor y códigos de un solo uso, con las mismas reglas de acceso que las funciones de la base de datos.
   Con panel.sinPanel = true responde como Supabase antes de que Andy ejecute ese SQL (no existen ni las tablas ni las
   funciones). */
async function panelFalso(c, sb, panel) {
  sb.panel = sb.panel || panel; const P = sb.panel;
  for (const k of ['roles', 'resumenes', 'fichas']) P[k] = P[k] || new Map(); P.codigos = P.codigos || new Map();
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, prefer', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS' };
  const json = (route, status, body) => route.fulfill({ status, headers: Object.assign({ 'Content-Type': 'application/json' }, cors), body: body === undefined ? '' : JSON.stringify(body) });
  await c.route(/\/rest\/v1\/(rpc\/(mi_rol|companeros_de_mi_ficha|mis_fichas|aprendices_de_ficha|canjear_codigo_instructor)|resumenes|fichas_instructor)/, async route => {
    const req = route.request(), u = new globalThis.URL(req.url()), ruta = u.pathname, metodo = req.method();
    if (metodo === 'OPTIONS' || sb.caerRed) return route.fallback();
    const yo = sb.tokens.get((req.headers().authorization || '').replace(/^Bearer /, '')) || null;
    if (!yo || !sb.usuarios.get(yo)) return route.fallback();
    sb.llamadas.push(metodo + ' ' + ruta + u.search);
    if (P.sinPanel) return ruta.includes('/rpc/') ? json(route, 404, { code: 'PGRST202', message: 'Could not find the function ' + ruta.split('/').pop() + ' without parameters in the schema cache' })
      : json(route, 404, { code: 'PGRST205', message: "Could not find the table 'public." + ruta.split('/').pop() + "' in the schema cache" });
    const cuerpo = req.postData() ? JSON.parse(req.postData()) : {};
    const rol = id => P.roles.get(id) || 'aprendiz', ficha = id => String(sb.usuarios.get(id).meta.ficha || ''), nombre = id => sb.usuarios.get(id).meta.nombre;
    const fichasDe = id => P.fichas.get(id) || (P.fichas.set(id, new Set()), P.fichas.get(id));
    const aprendices = f => [...sb.usuarios.keys()].filter(id => ficha(id) === f && rol(id) === 'aprendiz').sort((a, b) => nombre(a).localeCompare(nombre(b)));
    const fin = ruta.split('/').pop();
    if (fin === 'mi_rol') return json(route, 200, rol(yo));
    if (fin === 'companeros_de_mi_ficha') return json(route, 200, aprendices(ficha(yo)).filter(id => id !== yo).map(id => ({ nombre: nombre(id), resumen: (P.resumenes.get(id) || {}).companeros || {} })));
    if (fin === 'mis_fichas') return json(route, 200, rol(yo) !== 'instructor' ? [] : [...fichasDe(yo)].sort().map(f => ({ ficha: f, aprendices: aprendices(f).length })));
    if (fin === 'aprendices_de_ficha') {
      const f = String(cuerpo.numero || ''); if (rol(yo) !== 'instructor' || !fichasDe(yo).has(f)) return json(route, 200, []);
      return json(route, 200, aprendices(f).map(id => { const r = P.resumenes.get(id) || {}; return { nombre: nombre(id), companeros: r.companeros || {}, instructor: r.instructor || {}, actualizado: r.actualizado || null }; }));
    }
    if (fin === 'canjear_codigo_instructor') {
      if (rol(yo) === 'instructor') return json(route, 200, true);
      const k = String(cuerpo.clave || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
      if (!P.codigos.has(k) || P.codigos.get(k)) return json(route, 200, false);
      P.codigos.set(k, yo); P.roles.set(yo, 'instructor'); fichasDe(yo).add(ficha(yo)); return json(route, 200, true);
    }
    if (fin === 'resumenes' && metodo === 'POST') {
      if (cuerpo.id !== yo) return json(route, 403, { code: '42501', message: 'new row violates row-level security policy' });
      P.resumenes.set(yo, cuerpo); return json(route, 201);
    }
    if (fin === 'fichas_instructor' && metodo === 'POST') {
      if (cuerpo.instructor !== yo || rol(yo) !== 'instructor') return json(route, 403, { code: '42501', message: 'new row violates row-level security policy' });
      if (!/^[0-9]{4,10}$/.test(cuerpo.ficha)) return json(route, 400, { code: '23514', message: 'check constraint' });
      fichasDe(yo).add(cuerpo.ficha); return json(route, 201);
    }
    if (fin === 'fichas_instructor' && metodo === 'DELETE') { fichasDe(yo).delete((u.searchParams.get('ficha') || '').replace(/^eq\./, '')); return json(route, 204); }
    return route.fallback();
  });
}
async function sinFallosAxe(p, nombre) {
  if (!AXE) { console.log('  · (sin axe-core: no se revisa la accesibilidad de ' + nombre + ')'); return; }
  if (!await p.evaluate(() => !!window.axe)) await p.addScriptTag({ content: AXE });
  /* Que termine la animación de entrada de la sección (mientras aparece, el texto está a medio opacar) */
  await p.evaluate(() => Promise.all(document.getAnimations().filter(x => x.effect && x.effect.getTiming().iterations !== Infinity).map(x => x.finished.catch(() => null))));
  const v = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })).violations.map(x => ({ id: x.id, nodos: x.nodes.slice(0, 3).map(n => n.target.join(' ')) })));
  ok('accesibilidad (axe) sin infracciones: ' + nombre, v.length === 0, v);
}

(async () => {
  const b = await chromium.launch(), errores = [];
  const aparato = async (sb, opciones) => {
    const c = await b.newContext({ viewport: { width: 1300, height: 900 }, serviceWorkers: 'block', bypassCSP: !!(opciones && opciones.conPanel) });   // sin CSP solo para poder inyectar axe-core en las pantallas del panel
    const s = await supabaseFalso(c, Object.assign({ sb }, opciones || {}));
    await panelFalso(c, s, { sinPanel: !(opciones && opciones.conPanel) });   // como hoy: sin el SQL del panel, salvo que se pida
    const p = await c.newPage(); p.on('pageerror', e => errores.push(e.message));
    return { c, p, sb: s };
  };
  const registra = async (p, nombre, correo, ficha = '2834567') => {
    await p.goto(URL + '#hoy'); await p.waitForSelector('#acceso');
    await p.getByRole('tab', { name: 'Crear cuenta' }).click();
    for (const [k, v] of Object.entries({ nombre, correo, ficha, clave: 'clave1234', clave2: 'clave1234' })) await p.fill('#acceso-' + k, v);
    await p.check('#acceso-acepta'); await p.click('#acceso-crear'); await p.waitForSelector('#acceso', { state: 'detached' });
  };
  const entra = async (p, correo) => { await p.goto(URL + '#hoy'); await p.waitForSelector('#acceso'); await p.fill('#acceso-correo', correo); await p.fill('#acceso-clave', 'clave1234'); await p.click('#acceso-entrar'); await p.waitForSelector('#acceso', { state: 'detached' }); };
  const aProyectos = async p => { await p.goto(URL + '#lab'); await p.locator('#v-lab .chip-proyectos').click(); await p.waitForSelector('.plantillas-ide, .cm-editor', { timeout: 20000 }); };
  const estado = p => p.locator('#ide-estado').innerText().catch(() => '');

  console.log('1. Aparato 1: crear un proyecto y que suba a la cuenta');
  const A = await aparato(null); const sb = A.sb;
  await registra(A.p, 'Ana Pérez', 'ana@correo.com');
  await aProyectos(A.p);
  await A.p.locator('.plantilla-ide', { hasText: 'JavaScript (consola' }).click(); await A.p.locator('.dialogo-ide input').fill('Mi proyecto'); await A.p.locator('.dialogo-ide button[type=submit]').click();
  await A.p.waitForSelector('.cm-editor');
  await A.p.locator('.cm-content').click(); await A.p.keyboard.press('Control+End'); await A.p.keyboard.type('\nconsole.log("desde el aparato 1");');
  ok('dice que está guardado en la cuenta', await espera(A.p, () => /en tu cuenta/.test(document.querySelector('#ide-estado')?.innerText || '')), await estado(A.p));
  await espera(A.p, () => true); for (let k = 0; k < 40 && !(sb.proyectos.size && /desde el aparato 1/.test([...sb.proyectos.values()][0].datos.archivos['main.js'])); k++) await pausa(150);
  const fila = [...sb.proyectos.values()][0];
  ok('el proyecto está en la base de datos, con lo último escrito', !!fila && /desde el aparato 1/.test(fila.datos.archivos['main.js']) && fila.nombre === 'Mi proyecto');

  console.log('2. Aparato 2 (misma cuenta): aparece y se puede seguir');
  const B = await aparato(sb);
  await entra(B.p, 'ana@correo.com'); await aProyectos(B.p);
  await espera(B.p, () => !!document.querySelector('.proyecto-ide, .cm-editor'));
  if (await B.p.locator('.proyecto-ide').count()) await B.p.locator('.proyecto-ide', { hasText: 'Mi proyecto' }).click();
  await B.p.waitForSelector('.cm-editor');
  ok('en el otro aparato está el proyecto con lo escrito en el primero', /desde el aparato 1/.test(await B.p.evaluate(() => document.querySelector('.cm-content').innerText)));
  await B.p.locator('.cm-content').click(); await B.p.keyboard.press('Control+End'); await B.p.keyboard.type('\nconsole.log("y desde el 2");');
  await espera(B.p, () => /en tu cuenta/.test(document.querySelector('#ide-estado')?.innerText || ''));
  await A.p.reload(); await A.p.waitForSelector('.cm-editor', { timeout: 20000 });
  ok('el aparato 1 recibe el cambio del 2 (gana el más reciente)', await espera(A.p, () => /y desde el 2/.test(document.querySelector('.cm-content')?.innerText || '')));

  console.log('3. Borrar en un aparato lo borra en el otro');
  await B.p.locator('.menu-proyecto summary').click(); await B.p.locator('.menu-flotante button', { hasText: 'Borrar el proyecto' }).click(); await B.p.locator('.dialogo-ide .btn.peligro').click(); await pausa(800);
  ok('queda la marca de borrado en la cuenta (sin el contenido)', fila && [...sb.proyectos.values()][0].borrado === true && !Object.keys([...sb.proyectos.values()][0].datos).length);
  await A.p.reload(); await espera(A.p, () => !!document.querySelector('.plantillas-ide'), null, 20000);
  ok('en el aparato 1 desaparece al sincronizar', await A.p.locator('.proyecto-ide', { hasText: 'Mi proyecto' }).count() === 0 && await A.p.locator('.plantillas-ide').count() === 1);

  console.log('4. Aparato compartido: otra cuenta no ve ni sube los proyectos de la anterior');
  await A.p.locator('.plantilla-ide', { hasText: 'Python' }).click(); await A.p.locator('.dialogo-ide input').fill('Secreto de Ana'); await A.p.locator('.dialogo-ide button[type=submit]').click(); await A.p.waitForSelector('.cm-editor');
  await espera(A.p, () => /en tu cuenta/.test(document.querySelector('#ide-estado')?.innerText || ''));
  await A.p.goto(URL + '#plan'); await A.p.locator('#tu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click(); await A.p.waitForSelector('#acceso');
  await registra(A.p, 'Bea Ruiz', 'bea@correo.com'); await aProyectos(A.p); await pausa(1500);
  ok('Bea no ve el proyecto de Ana en el aparato', await A.p.locator('.proyecto-ide', { hasText: 'Secreto de Ana' }).count() === 0 && await A.p.locator('.nombre-proyecto', { hasText: 'Secreto de Ana' }).count() === 0);
  const deBea = [...sb.proyectos.values()].filter(x => x.usuario !== fila.usuario);
  ok('y no se subió nada de Ana a la cuenta de Bea', deBea.length === 0, deBea.map(x => x.nombre));
  ok('el proyecto de Ana sigue en su cuenta', [...sb.proyectos.values()].some(x => x.nombre === 'Secreto de Ana' && x.usuario === fila.usuario && !x.borrado));

  console.log('5. Si la base de datos aún no tiene la tabla, se dice y se guarda en el aparato');
  const S = await aparato(null, { sinTablaProyectos: true });
  await registra(S.p, 'Carla Gómez', 'carla@correo.com'); await aProyectos(S.p);
  await S.p.locator('.plantilla-ide', { hasText: 'Python' }).click(); await S.p.locator('.dialogo-ide input').fill('Local'); await S.p.locator('.dialogo-ide button[type=submit]').click(); await S.p.waitForSelector('.cm-editor');
  ok('avisa: solo en este aparato (falta preparar la cuenta)', await espera(S.p, () => /falta preparar la cuenta/.test(document.querySelector('#ide-estado')?.innerText || '')), await estado(S.p));

  console.log('6. Sin el SQL del panel (como hoy en Supabase), no aparece nada nuevo y todo sigue igual');
  await S.p.goto(URL + '#plan'); await S.p.waitForSelector('#tu-cuenta'); await pausa(800);
  ok('«Tu cuenta» no ofrece la ficha ni el código de instructor', await S.p.locator('#abrir-ficha, #codigo-instructor').count() === 0);
  await S.p.goto(URL + '#perfil'); await S.p.waitForSelector('#perfil-nombre-visible');
  ok('el perfil no enseña la tarjeta de la ficha', await S.p.locator('#v-perfil h2', { hasText: /^Tu ficha$/ }).count() === 0);
  await S.p.goto(URL + '#ficha'); await S.p.waitForSelector('#v-ficha h1');
  ok('y #ficha solo dice que aún no está', /todavía|aparece cuando/i.test(await S.p.locator('#v-ficha').innerText()) && await S.p.locator('#v-ficha table, .lista-companeros').count() === 0);
  ok('tras el primer intento, no se insiste en subir el resumen', S.sb.llamadas.filter(x => x.startsWith('POST /rest/v1/resumenes')).length <= 1, S.sb.llamadas.filter(x => /resumenes|rpc\/mi_rol/.test(x)));

  console.log('7. Con el SQL del panel: compañeros de la ficha, código de instructor, panel y lista para Excel');
  const conPanel = { conPanel: true };
  const Ana = await aparato(null, conPanel), sp = Ana.sb;
  await registra(Ana.p, 'Ana Torres', 'ana2@correo.com');
  const Beto = await aparato(sp, conPanel); await registra(Beto.p, 'Beto Díaz', 'beto@correo.com');
  const Carla = await aparato(sp, conPanel); await registra(Carla.p, 'Carla Ruiz', 'carla2@correo.com', '1111111');
  const idDe = correo => [...sp.usuarios.values()].find(x => x.email === correo).id;
  await espera(Ana.p, () => true); for (let k = 0; k < 40 && !sp.panel.resumenes.has(idDe('ana2@correo.com')); k++) await pausa(150);
  const rAna = sp.panel.resumenes.get(idDe('ana2@correo.com'));
  ok('la app de Ana publica su resumen al guardar', !!rAna && rAna.companeros && Array.isArray(rAna.companeros.lenguajes) && rAna.instructor && 'racha' in rAna.instructor && 'ultimoDia' in rAna.instructor, rAna);
  ok('el resumen no lleva su correo ni sus proyectos', rAna && !JSON.stringify(rAna).includes('@') && !/proyecto/i.test(JSON.stringify(rAna)));
  /* Beto ya practicó con la versión nueva: su resumen trae niveles */
  sp.panel.resumenes.set(idDe('beto@correo.com'), { companeros: { nombre: 'Beto', lenguajes: [{ id: 'python', nivel: 3, nombre: 'Estudiante de código', maximo: 5 }], herramientas: [], insignias: ['html'], ingles: { dominadas: 2, total: 14 }, habla: { dominados: 1, total: 8 } },
    instructor: { foto: '', racha: 4, ultimoDia: await Ana.p.evaluate(() => Nucleo.hoyClave()), diasPracticados: 9, temas: { dominados: 3, total: 10 }, examenes: { aprobados: 1, intentos: 2 } }, actualizado: new Date().toISOString() });

  await Ana.p.goto(URL + '#plan'); await Ana.p.waitForSelector('#abrir-ficha', { timeout: 10000 }).catch(() => {});
  ok('en «Tu cuenta» aparece «Ver a tus compañeros de ficha»', await Ana.p.locator('#tu-cuenta #abrir-ficha', { hasText: 'compañeros' }).count() === 1);
  await Ana.p.locator('#codigo-instructor').evaluate(e => e.closest('details').open = true);
  await Ana.p.fill('#codigo-instructor', 'AAAA-BBBB-CCCC'); await Ana.p.locator('#tu-cuenta button[type=submit]', { hasText: 'Usar el código' }).click();
  ok('un código que no existe no la hace instructora', await espera(Ana.p, () => /no vale o ya se usó/.test(document.querySelector('#tu-cuenta .error-campo')?.innerText || '')) && !sp.panel.roles.get(idDe('ana2@correo.com')));
  await Ana.p.locator('#abrir-ficha').click(); await Ana.p.waitForSelector('.lista-companeros, #v-ficha .tarjeta');
  const textoAna = await Ana.p.locator('#v-ficha').innerText();
  ok('Ana ve a Beto (su ficha), sin ella misma ni Carla (otra ficha)', /Beto Díaz/.test(textoAna) && !/Ana Torres/.test(textoAna) && !/Carla/.test(textoAna), textoAna);
  ok('con su nivel, Inglés y Habla, sin ranking ni lo que es solo del instructor', /Python: nivel 3/.test(textoAna) && /Inglés: 2\/14/.test(textoAna) && !/racha|examen/i.test(textoAna), textoAna);
  ok('el título dice dónde está', /Compañeros de tu ficha/.test(await Ana.p.title()));
  await sinFallosAxe(Ana.p, 'compañeros de la ficha');
  await Ana.p.goto(URL + '#perfil'); await Ana.p.waitForSelector('#perfil-nombre-visible');
  ok('el perfil enlaza a la ficha', await Ana.p.locator('#v-perfil button', { hasText: 'Ver a tus compañeros' }).count() === 1);

  const Profe = await aparato(sp, conPanel); await registra(Profe.p, 'Profe Luis', 'luis@correo.com');
  sp.panel.codigos.set('9F3A12B7C0DE', null);
  await Profe.p.goto(URL + '#plan'); await Profe.p.waitForSelector('#codigo-instructor', { state: 'attached', timeout: 10000 }).catch(() => {});
  await Profe.p.locator('#codigo-instructor').evaluate(e => e.closest('details').open = true);
  await Profe.p.fill('#codigo-instructor', '9f3a-12b7-c0de'); await Profe.p.locator('#tu-cuenta button[type=submit]', { hasText: 'Usar el código' }).click();
  ok('con el código bueno pasa a instructor y abre su panel', await espera(Profe.p, () => location.hash === '#ficha' && /Tus fichas/.test(document.querySelector('#v-ficha h1')?.innerText || '')) && sp.panel.roles.get(idDe('luis@correo.com')) === 'instructor');
  ok('el código queda gastado', sp.panel.codigos.get('9F3A12B7C0DE') === idDe('luis@correo.com'));
  await Profe.p.waitForSelector('.abrir-ficha');
  ok('su ficha sale con 2 aprendices (él no cuenta)', /Ficha 2834567[\s\S]*2 aprendices/.test(await Profe.p.locator('.lista-fichas').innerText()));
  await sinFallosAxe(Profe.p, 'tus fichas');
  await Profe.p.locator('.abrir-ficha', { hasText: '2834567' }).click(); await Profe.p.waitForSelector('.tabla-ficha');
  const filas = await Profe.p.locator('.tabla-ficha tbody tr').allInnerTexts();
  ok('la tabla trae a Ana y a Beto, en orden alfabético', filas.length === 2 && /Ana Torres/.test(filas[0]) && /Beto Díaz/.test(filas[1]), filas);
  ok('con niveles, racha, último día, temas y exámenes', /Python 3/.test(filas[1]) && /\b4\b/.test(filas[1]) && /Hoy/.test(filas[1]) && /3\/10/.test(filas[1]), filas[1]);
  ok('sin correos', !/@/.test(await Profe.p.locator('#v-ficha').innerText()));
  await sinFallosAxe(Profe.p, 'tabla de la ficha');
  const [descarga] = await Promise.all([Profe.p.waitForEvent('download'), Profe.p.locator('#descargar-lista').click()]);
  const archivo = require('fs').readFileSync(await descarga.path(), 'utf8');
  ok('«Descargar lista» baja un CSV para Excel: BOM, «;» y una fila por aprendiz', archivo.charCodeAt(0) === 0xFEFF && archivo.split('\r\n').filter(Boolean).length === 3 && /^\ufeffFicha;Aprendiz;/.test(archivo) && /2834567;Beto Díaz;Python 3;4;/.test(archivo), archivo.slice(0, 300));
  ok('el CSV no trae correos', !archivo.includes('@'));
  ok('se llama con la ficha y la fecha', /^ficha-2834567-\d{4}-\d{2}-\d{2}\.csv$/.test(descarga.suggestedFilename()), descarga.suggestedFilename());
  await Profe.p.locator('.nombre-aprendiz', { hasText: 'Beto Díaz' }).click(); await Profe.p.waitForSelector('#v-ficha h2');
  const det = await Profe.p.locator('#v-ficha').innerText();
  ok('el avance de Beto: niveles, constancia, temas, exámenes, Inglés y Habla', ['Niveles por lenguaje', 'Constancia', 'Temas y exámenes', 'Inglés y Habla', 'Python: nivel 3'].every(t => det.includes(t)), det);
  await sinFallosAxe(Profe.p, 'avance de un aprendiz');
  await Profe.p.goBack(); await Profe.p.waitForSelector('.tabla-ficha');
  ok('atrás vuelve a la tabla de la ficha', await Profe.p.locator('.tabla-ficha').count() === 1);
  await Profe.p.locator('#v-ficha .migas button', { hasText: 'Tus fichas' }).click(); await Profe.p.waitForSelector('#nueva-ficha');
  await Profe.p.fill('#nueva-ficha', '12a'); await Profe.p.locator('#v-ficha button[type=submit]').click();
  ok('una ficha mal escrita se explica', /solo números/.test(await Profe.p.locator('#v-ficha .error-campo').innerText()));
  await Profe.p.fill('#nueva-ficha', '1111111'); await Profe.p.locator('#v-ficha button[type=submit]').click();
  await espera(Profe.p, () => /1111111/.test(document.querySelector('.lista-fichas')?.innerText || ''));
  await Profe.p.locator('.abrir-ficha', { hasText: '1111111' }).click(); await Profe.p.waitForSelector('.tabla-ficha');
  ok('añade otra ficha y ve a Carla', /Carla Ruiz/.test(await Profe.p.locator('.tabla-ficha').innerText()));
  await Profe.p.locator('#v-ficha .migas button', { hasText: 'Tus fichas' }).click(); await Profe.p.waitForSelector('.lista-fichas');
  const quitar = Profe.p.locator('.lista-fichas li', { hasText: '1111111' }).getByRole('button', { name: /ficha 1111111/ });
  await quitar.click(); await quitar.click();
  ok('quitar una ficha pide tocar dos veces y la quita', await espera(Profe.p, () => !/1111111/.test(document.querySelector('.lista-fichas')?.innerText || '')) && !sp.panel.fichas.get(idDe('luis@correo.com')).has('1111111'));
  await Ana.p.goto(URL + '#ficha'); await Ana.p.waitForSelector('.lista-companeros');
  ok('el instructor no sale entre los compañeros de Ana', !/Profe/.test(await Ana.p.locator('#v-ficha').innerText()));
  await Ana.p.goto(URL + '#plan'); await Ana.p.locator('#tu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click(); await Ana.p.waitForSelector('#acceso');
  await registra(Ana.p, 'Dani Gil', 'dani@correo.com', '5555555'); await Ana.p.goto(URL + '#ficha'); await Ana.p.waitForSelector('#v-ficha .tarjeta');
  ok('al cambiar de cuenta en el aparato no quedan los compañeros de la anterior', !/Beto/.test(await Ana.p.locator('#v-ficha').innerText()));

  ok('sin errores de JavaScript', errores.length === 0, errores);
  console.log(`\n${bien} bien, ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
