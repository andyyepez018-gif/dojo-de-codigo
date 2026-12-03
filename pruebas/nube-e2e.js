// Los proyectos del laboratorio en la cuenta: dos «aparatos» (dos contextos del navegador) con la misma cuenta
// y un Supabase de mentira compartido. node pruebas/nube-e2e.js   (docs/ en el puerto 8770)
const { chromium } = require('playwright');
const { supabaseFalso } = require('./supabase-falso.js');
const URL = 'http://localhost:8770/';
let AXE = null; try { AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { /* sin axe-core: se salta esa comprobación */ }
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
/* Si la página se recarga mientras se pregunta (p. ej. la sección 9), se vuelve a preguntar */
async function espera(p, fn, arg, ms = 15000) { const fin = Date.now() + ms; while (Date.now() < fin) { if (await p.evaluate(fn, arg).catch(() => false)) return true; await pausa(150); } return false; }

/* El SQL del panel del instructor (supabase/esquema.sql) sobre el Supabase de mentira: roles, resúmenes, fichas con
   su código, quién está en cada una y códigos de instructor de un solo uso, con las mismas reglas de acceso que las
   funciones de la base de datos (la prueba de verdad del SQL está en supabase/prueba-panel.sql).
   Con panel.sinPanel = true responde como Supabase antes de que Andy ejecute ese SQL (no existen ni las tablas ni las
   funciones). */
const FUNCIONES_PANEL = ['mi_panel', 'companeros_de_mi_ficha', 'mis_fichas', 'aprendices_de_ficha', 'canjear_codigo_instructor', 'crear_ficha', 'unirme_a_ficha',
  'salir_de_mi_ficha', 'nuevo_codigo_ficha', 'sacar_de_ficha', 'dejar_ficha', 'compartir_ficha', 'nuevo_codigo_instructores'];
async function panelFalso(c, sb, panel) {
  sb.panel = sb.panel || panel; const P = sb.panel;
  for (const k of ['roles', 'resumenes', 'fichas', 'miembros', 'codigos']) P[k] = P[k] || new Map(); P.subidas = P.subidas || [];
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, prefer', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS' };
  const json = (route, status, body) => route.fulfill({ status, headers: Object.assign({ 'Content-Type': 'application/json' }, cors), body: body === undefined ? '' : JSON.stringify(body) });
  const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', codigoNuevo = (n = 8) => Array.from({ length: n }, () => LETRAS[Math.floor(Math.random() * 32)]).join('');
  const conGuion = k => k.length === 10 ? k.slice(0, 5) + '-' + k.slice(5) : k.slice(0, 4) + '-' + k.slice(4);
  await c.route(new RegExp('/rest/v1/(rpc/(' + FUNCIONES_PANEL.join('|') + ')|resumenes)'), async route => {
    const req = route.request(), u = new globalThis.URL(req.url()), ruta = u.pathname, metodo = req.method();
    if (metodo === 'OPTIONS' || sb.caerRed) return route.fallback();
    const yo = sb.tokens.get((req.headers().authorization || '').replace(/^Bearer /, '')) || null;
    if (!yo || !sb.usuarios.get(yo)) return route.fallback();
    sb.llamadas.push(metodo + ' ' + ruta + u.search);
    if (P.sinPanel) return ruta.includes('/rpc/') ? json(route, 404, { code: 'PGRST202', message: 'Could not find the function ' + ruta.split('/').pop() + ' without parameters in the schema cache' })
      : json(route, 404, { code: 'PGRST205', message: "Could not find the table 'public." + ruta.split('/').pop() + "' in the schema cache" });
    const cuerpo = req.postData() ? JSON.parse(req.postData()) : {};
    const rol = id => P.roles.get(id) || 'aprendiz', nombre = id => sb.usuarios.get(id).meta.nombre;
    const instruyo = f => rol(yo) === 'instructor' && P.fichas.has(f) && P.fichas.get(f).instructores.has(yo);
    const aprendices = f => [...P.miembros.keys()].filter(id => P.miembros.get(id) === f && sb.usuarios.get(id) && rol(id) === 'aprendiz').sort((a, b) => nombre(a).localeCompare(nombre(b)));
    const limpio = x => String(x || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    const error = (status, mensaje) => json(route, status, { code: 'P0001', message: mensaje });
    const fin = ruta.split('/').pop();
    if (fin === 'mi_panel') return json(route, 200, { rol: rol(yo), ficha: P.miembros.has(yo) ? P.fichas.get(P.miembros.get(yo)).numero : null });
    if (fin === 'companeros_de_mi_ficha') return json(route, 200, rol(yo) !== 'aprendiz' || !P.miembros.has(yo) ? [] : aprendices(P.miembros.get(yo)).filter(id => id !== yo).map(id => ({ nombre: nombre(id), resumen: (P.resumenes.get(id) || {}).companeros || {} })));
    if (fin === 'mis_fichas') return json(route, 200, rol(yo) !== 'instructor' ? [] : [...P.fichas.entries()].filter(([, f]) => f.instructores.has(yo)).sort((a, b) => a[1].numero.localeCompare(b[1].numero))
      .map(([id, f]) => ({ id, numero: f.numero, codigo: conGuion(f.codigo), codigo_instructores: conGuion(f.codigoInstr), aprendices: aprendices(id).length })));
    if (fin === 'aprendices_de_ficha') {
      const f = String(cuerpo.cual || ''); if (!instruyo(f)) return json(route, 200, []);
      return json(route, 200, aprendices(f).map(id => { const r = P.resumenes.get(id) || {}; return { id, nombre: nombre(id), companeros: r.companeros || {}, instructor: r.instructor || {}, actualizado: r.actualizado || null }; }));
    }
    if (fin === 'canjear_codigo_instructor') {
      if (rol(yo) === 'instructor') return json(route, 200, true);
      const k = limpio(cuerpo.clave);
      if (!P.codigos.has(k) || P.codigos.get(k)) return json(route, 200, false);
      P.codigos.set(k, yo); P.roles.set(yo, 'instructor'); P.miembros.delete(yo); return json(route, 200, true);
    }
    if (fin === 'crear_ficha') {
      if (rol(yo) !== 'instructor') return error(400, 'Solo los instructores crean fichas.');
      if (!/^[0-9]{4,10}$/.test(String(cuerpo.num || ''))) return error(400, 'La ficha son solo números (entre 4 y 10 cifras).');
      const id = require('crypto').randomUUID(); P.fichas.set(id, { numero: cuerpo.num, codigo: codigoNuevo(), codigoInstr: codigoNuevo(10), instructores: new Set([yo]) }); return json(route, 200, id);
    }
    /* El código de los aprendices nunca da acceso de instructor: los instructores comparten con el código para instructores */
    if (fin === 'unirme_a_ficha') {
      if (rol(yo) === 'instructor') return error(400, 'Ese es el código para los aprendices. Para compartir la ficha, usa el código para instructores.');
      const e = [...P.fichas.entries()].find(([, f]) => f.codigo === limpio(cuerpo.clave)); if (!e) return json(route, 200, null);
      P.miembros.set(yo, e[0]); return json(route, 200, e[1].numero);
    }
    if (fin === 'compartir_ficha') {
      if (rol(yo) !== 'instructor') return error(400, 'Solo los instructores comparten fichas.');
      const e = [...P.fichas.entries()].find(([, f]) => f.codigoInstr === limpio(cuerpo.clave)); if (!e) return json(route, 200, null);
      e[1].instructores.add(yo); return json(route, 200, e[1].numero);
    }
    if (fin === 'nuevo_codigo_instructores') { if (!instruyo(cuerpo.cual)) return error(400, 'No es una de tus fichas.'); const f = P.fichas.get(cuerpo.cual); f.codigoInstr = codigoNuevo(10); return json(route, 200, conGuion(f.codigoInstr)); }
    if (fin === 'salir_de_mi_ficha') { P.miembros.delete(yo); return json(route, 204); }
    if (fin === 'nuevo_codigo_ficha') { if (!instruyo(cuerpo.cual)) return error(400, 'No es una de tus fichas.'); const f = P.fichas.get(cuerpo.cual); f.codigo = codigoNuevo(); return json(route, 200, conGuion(f.codigo)); }
    if (fin === 'sacar_de_ficha') { if (!instruyo(cuerpo.cual)) return error(400, 'No es una de tus fichas.'); if (P.miembros.get(cuerpo.quien) === cuerpo.cual) P.miembros.delete(cuerpo.quien); return json(route, 204); }
    if (fin === 'dejar_ficha') {
      const f = P.fichas.get(cuerpo.cual); if (f && f.instructores.delete(yo) && !f.instructores.size) { P.fichas.delete(cuerpo.cual); for (const [a, x] of P.miembros) if (x === cuerpo.cual) P.miembros.delete(a); }
      return json(route, 204);
    }
    if (fin === 'resumenes' && metodo === 'POST') {
      P.subidas.push({ yo, cuerpo });
      if (cuerpo.id !== yo) return json(route, 403, { code: '42501', message: 'new row violates row-level security policy' });
      P.resumenes.set(yo, cuerpo); return json(route, 201);
    }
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
    await p.locator('#bienvenida-registro').getByRole('button', { name: 'Entendido' }).click();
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
  ok('tras el primer intento, no se insiste en subir el resumen', S.sb.llamadas.filter(x => x.startsWith('POST /rest/v1/resumenes')).length <= 1, S.sb.llamadas.filter(x => /resumenes|rpc\/mi_panel/.test(x)));

  console.log('7. Con el SQL del panel: código de la ficha, compañeros, código de instructor, panel y lista para Excel');
  const conPanel = { conPanel: true };
  const Ana = await aparato(null, conPanel), sp = Ana.sb;
  await registra(Ana.p, 'Ana Torres', 'ana2@correo.com');
  const Beto = await aparato(sp, conPanel); await registra(Beto.p, 'Beto Díaz', 'beto@correo.com');
  /* Carla escribe el mismo número de ficha al registrarse, pero no tiene el código: no debe ver ni ser vista */
  const Carla = await aparato(sp, conPanel); await registra(Carla.p, 'Carla Ruiz', 'carla2@correo.com');
  const idDe = correo => [...sp.usuarios.values()].find(x => x.email === correo).id;
  for (let k = 0; k < 40 && !sp.panel.resumenes.has(idDe('ana2@correo.com')); k++) await pausa(150);
  const rAna = sp.panel.resumenes.get(idDe('ana2@correo.com'));
  ok('la app de Ana publica su resumen al guardar', !!rAna && rAna.companeros && Array.isArray(rAna.companeros.lenguajes) && rAna.instructor && 'racha' in rAna.instructor && 'ultimoDia' in rAna.instructor, rAna);
  ok('el resumen no lleva su correo ni sus proyectos', rAna && !JSON.stringify(rAna).includes('@') && !/proyecto/i.test(JSON.stringify(rAna)));
  /* Beto ya practicó con la versión nueva: su resumen trae niveles */
  sp.panel.resumenes.set(idDe('beto@correo.com'), { companeros: { nombre: 'Beto', lenguajes: [{ id: 'python', nivel: 3, nombre: 'Estudiante de código', maximo: 5 }], herramientas: [], insignias: ['html'], ingles: { dominadas: 2, total: 14 }, habla: { dominados: 1, total: 8 } },
    instructor: { foto: '', racha: 4, ultimoDia: await Ana.p.evaluate(() => Nucleo.hoyClave()), diasPracticados: 9, temas: { dominados: 3, total: 10 }, examenes: { aprobados: 1, intentos: 2 } }, actualizado: new Date().toISOString() });

  await Ana.p.goto(URL + '#plan'); await Ana.p.waitForSelector('#abrir-ficha', { timeout: 10000 }).catch(() => {});
  ok('en «Tu cuenta» aparece «Entrar en tu ficha con su código»', await Ana.p.locator('#tu-cuenta #abrir-ficha', { hasText: 'Entrar en tu ficha' }).count() === 1);
  await Ana.p.locator('#codigo-instructor').evaluate(e => e.closest('details').open = true);
  await Ana.p.fill('#codigo-instructor', 'AAAA-BBBB-CCCC'); await Ana.p.locator('#tu-cuenta button[type=submit]', { hasText: 'Usar el código' }).click();
  ok('un código de instructor que no existe no la hace instructora', await espera(Ana.p, () => /no vale o ya se usó/.test(document.querySelector('#tu-cuenta .error-campo')?.innerText || '')) && !sp.panel.roles.get(idDe('ana2@correo.com')));
  await Ana.p.locator('#abrir-ficha').click(); await Ana.p.waitForSelector('#codigo-ficha');
  const sinCodigo = await Ana.p.locator('#v-ficha').innerText();
  ok('escribir el número de la ficha al registrarse no basta: pide el código y no enseña a nadie', /Entra en tu ficha/.test(sinCodigo) && !/Beto|Carla/.test(sinCodigo) && await Ana.p.locator('.lista-companeros').count() === 0, sinCodigo);
  ok('el título dice dónde está', /Entra en tu ficha/.test(await Ana.p.title()));
  await sinFallosAxe(Ana.p, 'entrar en la ficha');

  const Profe = await aparato(sp, conPanel); await registra(Profe.p, 'Profe Luis', 'luis@correo.com');
  sp.panel.codigos.set('9F3A12B7C0DE', null);
  await Profe.p.goto(URL + '#plan'); await Profe.p.waitForSelector('#codigo-instructor', { state: 'attached', timeout: 10000 }).catch(() => {});
  await Profe.p.locator('#codigo-instructor').evaluate(e => e.closest('details').open = true);
  await Profe.p.fill('#codigo-instructor', '9f3a-12b7-c0de'); await Profe.p.locator('#tu-cuenta button[type=submit]', { hasText: 'Usar el código' }).click();
  ok('con el código bueno pasa a instructor y abre su panel', await espera(Profe.p, () => location.hash === '#ficha' && /Tus fichas/.test(document.querySelector('#v-ficha h1')?.innerText || '')) && sp.panel.roles.get(idDe('luis@correo.com')) === 'instructor');
  ok('el código queda gastado', sp.panel.codigos.get('9F3A12B7C0DE') === idDe('luis@correo.com'));
  await Profe.p.waitForSelector('#nueva-ficha');
  ok('sin fichas todavía: no ve a nadie solo por haber escrito el número', await Profe.p.locator('.abrir-ficha').count() === 0 && /Todavía no tienes fichas/.test(await Profe.p.locator('#v-ficha').innerText()));
  ok('el número de su ficha ya viene escrito para crearla', await Profe.p.inputValue('#nueva-ficha') === '2834567');
  await Profe.p.locator('#v-ficha form', { has: Profe.p.locator('#nueva-ficha') }).getByRole('button', { name: 'Crear la ficha' }).click();
  await Profe.p.waitForSelector('.codigo-ficha');
  const codigo = (await Profe.p.locator('.lista-fichas li', { hasText: '2834567' }).locator('.codigo-ficha b').innerText()).trim();
  ok('al crear la ficha, el Dojo le da su código (8 letras y números) y aún no tiene aprendices', /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(codigo) && /0 aprendices/.test(await Profe.p.locator('.lista-fichas').innerText()), codigo);
  await sinFallosAxe(Profe.p, 'tus fichas');

  await Ana.p.fill('#codigo-ficha', '2834567'); await Ana.p.getByRole('button', { name: 'Entrar en la ficha' }).click();
  ok('el número de la ficha no sirve de código', await espera(Ana.p, () => /8 letras y números/.test(document.querySelector('#v-ficha .error-campo')?.innerText || '')));
  await Ana.p.fill('#codigo-ficha', 'ZZZZ-ZZZZ'); await Ana.p.getByRole('button', { name: 'Entrar en la ficha' }).click();
  ok('un código que no es de ninguna ficha se explica', await espera(Ana.p, () => /no es de ninguna ficha/.test(document.querySelector('#v-ficha .error-campo')?.innerText || '')));
  await Ana.p.fill('#codigo-ficha', codigo.toLowerCase()); await Ana.p.getByRole('button', { name: 'Entrar en la ficha' }).click();
  ok('con el código bueno (en minúsculas también) entra en la ficha', await espera(Ana.p, () => /Compañeros de tu ficha/.test(document.querySelector('#v-ficha h1')?.innerText || '')) && sp.panel.miembros.has(idDe('ana2@correo.com')));
  /* Beto entra también con el código (desde su aparato) */
  await Beto.p.goto(URL + '#ficha'); await Beto.p.waitForSelector('#codigo-ficha'); await Beto.p.fill('#codigo-ficha', codigo); await Beto.p.getByRole('button', { name: 'Entrar en la ficha' }).click();
  await espera(Beto.p, () => /Compañeros de tu ficha/.test(document.querySelector('#v-ficha h1')?.innerText || ''));
  await Ana.p.goto(URL + '#plan'); await Ana.p.waitForSelector('#abrir-ficha');
  ok('ya dentro, «Tu cuenta» dice «Ver a tus compañeros de ficha»', /compañeros/.test(await Ana.p.locator('#abrir-ficha').innerText()));
  await Ana.p.locator('#abrir-ficha').click(); await Ana.p.waitForSelector('.lista-companeros');
  const textoAna = await Ana.p.locator('#v-ficha').innerText();
  ok('Ana ve a Beto (entró con el código), sin ella misma ni Carla (solo escribió el número)', /Beto Díaz/.test(textoAna) && !/Ana Torres/.test(textoAna) && !/Carla/.test(textoAna), textoAna);
  ok('con su nivel, Inglés y Habla, sin ranking ni lo que es solo del instructor', /Python: nivel 3/.test(textoAna) && /Inglés: 2\/14/.test(textoAna) && !/racha|examen/i.test(textoAna), textoAna);
  ok('el título dice dónde está', /Compañeros de tu ficha/.test(await Ana.p.title()));
  await sinFallosAxe(Ana.p, 'compañeros de la ficha');
  await Carla.p.goto(URL + '#ficha'); await Carla.p.waitForSelector('#codigo-ficha');
  ok('Carla, sin el código, no ve a Ana ni a Beto', !/Ana|Beto/.test(await Carla.p.locator('#v-ficha').innerText()));
  await Ana.p.goto(URL + '#perfil'); await Ana.p.waitForSelector('#perfil-nombre-visible');
  ok('el perfil enlaza a la ficha', await Ana.p.locator('#v-perfil button', { hasText: 'Ver a tus compañeros' }).count() === 1);

  await Profe.p.goto(URL + '#plan'); await Profe.p.goto(URL + '#ficha'); await Profe.p.waitForSelector('.abrir-ficha');
  ok('su ficha sale con 2 aprendices (ni él ni Carla cuentan)', await espera(Profe.p, () => /Ficha 2834567[\s\S]*2 aprendices/.test(document.querySelector('.lista-fichas')?.innerText || '')), await Profe.p.locator('.lista-fichas').innerText());
  await Profe.p.locator('.abrir-ficha', { hasText: '2834567' }).click(); await Profe.p.waitForSelector('.tabla-ficha');
  const filas = await Profe.p.locator('.tabla-ficha tbody tr').allInnerTexts();
  ok('la tabla trae a Ana y a Beto, en orden alfabético, y no a Carla', filas.length === 2 && /Ana Torres/.test(filas[0]) && /Beto Díaz/.test(filas[1]), filas);
  ok('con niveles, racha, último día, temas y exámenes', /Python 3/.test(filas[1]) && /\b4\b/.test(filas[1]) && /Hoy/.test(filas[1]) && /3\/10/.test(filas[1]), filas[1]);
  ok('sin correos', !/@/.test(await Profe.p.locator('#v-ficha').innerText()));
  await sinFallosAxe(Profe.p, 'tabla de la ficha');
  const [descarga] = await Promise.all([Profe.p.waitForEvent('download'), Profe.p.locator('#descargar-lista').click()]);
  const archivo = require('fs').readFileSync(await descarga.path(), 'utf8');
  ok('«Descargar lista» baja un CSV para Excel: BOM, «;» y una fila por aprendiz', archivo.charCodeAt(0) === 0xFEFF && archivo.split('\r\n').filter(Boolean).length === 3 && /^﻿Ficha;Aprendiz;/.test(archivo) && /2834567;Beto Díaz;Python 3;4;/.test(archivo), archivo.slice(0, 300));
  ok('el CSV no trae correos', !archivo.includes('@'));
  ok('se llama con la ficha y la fecha', /^ficha-2834567-\d{4}-\d{2}-\d{2}\.csv$/.test(descarga.suggestedFilename()), descarga.suggestedFilename());
  await Profe.p.locator('.nombre-aprendiz', { hasText: 'Beto Díaz' }).click(); await Profe.p.waitForSelector('#sacar-de-ficha');
  const det = await Profe.p.locator('#v-ficha').innerText();
  ok('el avance de Beto: niveles, constancia, temas, exámenes, Inglés y Habla', ['Niveles por lenguaje', 'Constancia', 'Temas y exámenes', 'Inglés y Habla', 'Python: nivel 3'].every(t => det.includes(t)), det);
  await sinFallosAxe(Profe.p, 'avance de un aprendiz');
  await Profe.p.goBack(); await Profe.p.waitForSelector('.tabla-ficha');
  ok('atrás vuelve a la tabla de la ficha', await Profe.p.locator('.tabla-ficha').count() === 1);
  await Profe.p.locator('.nombre-aprendiz', { hasText: 'Beto Díaz' }).click(); await Profe.p.waitForSelector('#sacar-de-ficha');
  await Profe.p.click('#sacar-de-ficha'); await Profe.p.click('#sacar-de-ficha');
  ok('«Sacar de la ficha» (dos toques) lo saca y vuelve a la tabla', await espera(Profe.p, () => { const t = document.querySelector('.tabla-ficha'); return !!t && !/Beto/.test(t.innerText) && /Ana Torres/.test(t.innerText); }) && !sp.panel.miembros.has(idDe('beto@correo.com')));
  await Beto.p.goto(URL + '#plan'); await Beto.p.goto(URL + '#ficha'); await Beto.p.waitForSelector('#codigo-ficha');
  ok('Beto, fuera de la ficha, ya no ve a Ana', !/Ana/.test(await Beto.p.locator('#v-ficha').innerText()));

  await Profe.p.locator('#v-ficha .migas button', { hasText: 'Tus fichas' }).click(); await Profe.p.waitForSelector('#nueva-ficha');
  await Profe.p.fill('#nueva-ficha', '12a'); await Profe.p.getByRole('button', { name: 'Crear la ficha' }).click();
  ok('una ficha mal escrita se explica', /solo números/.test(await Profe.p.locator('#v-ficha .error-campo').first().innerText()));
  await Profe.p.fill('#nueva-ficha', '1111111'); await Profe.p.getByRole('button', { name: 'Crear la ficha' }).click();
  await espera(Profe.p, () => /1111111/.test(document.querySelector('.lista-fichas')?.innerText || ''));
  const fila2 = Profe.p.locator('.lista-fichas li', { hasText: '1111111' }), codigo2 = (await fila2.locator('.codigo-ficha b').innerText()).trim();
  ok('cada ficha tiene su propio código', /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(codigo2) && codigo2 !== codigo, [codigo, codigo2]);
  const cambiar = fila2.getByRole('button', { name: /código de la ficha 1111111/ }); await cambiar.click(); await cambiar.click();
  ok('«Cambiar el código» (dos toques) da otro', await espera(Profe.p, c => { const li = [...document.querySelectorAll('.lista-fichas li')].find(x => /1111111/.test(x.innerText)); const b = li && li.querySelector('.codigo-ficha b'); return !!b && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(b.innerText.trim()) && b.innerText.trim() !== c; }, codigo2));
  await Carla.p.fill('#codigo-ficha', codigo2); await Carla.p.getByRole('button', { name: 'Entrar en la ficha' }).click();
  ok('el código viejo ya no sirve', await espera(Carla.p, () => /no es de ninguna ficha/.test(document.querySelector('#v-ficha .error-campo')?.innerText || '')));
  const dejar = Profe.p.locator('.lista-fichas li', { hasText: '1111111' }).getByRole('button', { name: /dejar la ficha 1111111/i });
  await dejar.click(); await dejar.click();
  ok('«Dejar la ficha» pide tocar dos veces y la quita', await espera(Profe.p, () => !/1111111/.test(document.querySelector('.lista-fichas')?.innerText || '')) && ![...sp.panel.fichas.values()].some(f => f.numero === '1111111'));
  await Ana.p.goto(URL + '#ficha'); await Ana.p.waitForSelector('.lista-companeros, #salir-ficha');
  ok('el instructor no sale entre los compañeros de Ana', !/Profe/.test(await Ana.p.locator('#v-ficha').innerText()));

  console.log('7b. Otro instructor comparte la ficha con el código para instructores; el de los aprendices no le sirve');
  await Profe.p.goto(URL + '#plan'); await Profe.p.goto(URL + '#ficha'); await Profe.p.waitForSelector('.abrir-ficha');
  const filaF = Profe.p.locator('.lista-fichas li', { hasText: '2834567' });
  await filaF.locator('.compartir-ficha summary').click();
  const codigoI = (await filaF.locator('.codigo-instructores b').innerText()).trim();
  ok('la ficha tiene un código para instructores (10 letras y números) distinto del de los aprendices', /^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(codigoI) && codigoI.replace('-', '') !== codigo.replace('-', ''), [codigo, codigoI]);
  await sinFallosAxe(Profe.p, 'compartir la ficha con otro instructor');
  const Marta = await aparato(sp, conPanel); await registra(Marta.p, 'Profe Marta', 'marta@correo.com');
  sp.panel.codigos.set('ABCDEF123456', null);
  await Marta.p.goto(URL + '#plan'); await Marta.p.waitForSelector('#codigo-instructor', { state: 'attached', timeout: 10000 }).catch(() => {});
  await Marta.p.locator('#codigo-instructor').evaluate(e => e.closest('details').open = true);
  await Marta.p.fill('#codigo-instructor', 'ABCD-EF12-3456'); await Marta.p.locator('#tu-cuenta button[type=submit]', { hasText: 'Usar el código' }).click();
  await espera(Marta.p, () => location.hash === '#ficha' && !!document.querySelector('#codigo-otra-ficha'));
  await Marta.p.fill('#codigo-otra-ficha', codigo); await Marta.p.getByRole('button', { name: 'Compartir la ficha' }).click();
  ok('el código de los aprendices no sirve en «¿Otro instructor ya creó la ficha?»', await espera(Marta.p, () => /10 letras y números/.test(document.querySelector('#codigo-otra-ficha')?.closest('form').querySelector('.error-campo')?.innerText || '')));
  const conCodigoAprendiz = await Marta.p.evaluate(c => Cuenta.uneFicha(c).then(r => 'entró: ' + r, e => e.message), codigo);
  ok('y el servidor no deja a un instructor entrar con el código de los aprendices', /código para instructores/.test(conCodigoAprendiz) && ![...sp.panel.fichas.values()].some(f => f.instructores.has(idDe('marta@correo.com'))) && !sp.panel.miembros.has(idDe('marta@correo.com')), conCodigoAprendiz);
  await Marta.p.fill('#codigo-otra-ficha', 'ZZZZZ-ZZZZZ'); await Marta.p.getByRole('button', { name: 'Compartir la ficha' }).click();
  ok('un código para instructores que no existe se explica', await espera(Marta.p, () => /no es de ninguna ficha/.test(document.querySelector('#codigo-otra-ficha')?.closest('form').querySelector('.error-campo')?.innerText || '')));
  await Marta.p.fill('#codigo-otra-ficha', codigoI.toLowerCase()); await Marta.p.getByRole('button', { name: 'Compartir la ficha' }).click();
  ok('con el código para instructores comparte la ficha y ve a su aprendiz', await espera(Marta.p, () => /Ficha 2834567[\s\S]*1 aprendiz/.test(document.querySelector('.lista-fichas')?.innerText || '')));
  const ki = filaF.getByRole('button', { name: /código para instructores de la ficha 2834567/ }); await ki.click(); await ki.click();
  ok('«Cambiar el código para instructores» (dos toques) da otro y deja el de los aprendices', await espera(Profe.p, ([ci, ca]) => {
    const li = [...document.querySelectorAll('.lista-fichas li')].find(x => /2834567/.test(x.innerText)); const b = li && li.querySelector('.codigo-instructores b'), a = li && li.querySelector('.codigo-ficha b');
    return !!b && /^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(b.innerText.trim()) && b.innerText.trim() !== ci && !!a && a.innerText.trim() === ca; }, [codigoI, codigo]));

  console.log('8. Cambiar de cuenta con el resumen a medio subir no lo sube en la cuenta nueva');
  /* La foto de Ana tarda en reducirse: mientras, Ana sale y entra Dani en el mismo aparato */
  await Ana.p.evaluate(() => {
    const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), Original = window.Image;
    window.__soltarFoto = null;
    window.Image = function () {
      const img = new Original();
      Object.defineProperty(img, 'src', { set(v) { if (String(v).startsWith('data:image/jpeg') && !window.__soltarFoto) window.__soltarFoto = () => desc.set.call(img, v); else desc.set.call(img, v); }, get() { return desc.get.call(img); } });
      return img;
    };
  });
  await Ana.p.goto(URL + '#perfil'); await Ana.p.waitForSelector('.cambiar-foto');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP4z8CAFWEXHbQSACj/P8Fu7N9hAAAAAElFTkSuQmCC', 'base64');
  const [elige] = await Promise.all([Ana.p.waitForEvent('filechooser'), Ana.p.locator('.cambiar-foto').click()]);
  await elige.setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: png });
  ok('la subida del resumen de Ana queda esperando la foto', await espera(Ana.p, () => typeof window.__soltarFoto === 'function', null, 5000));
  await Ana.p.goto(URL + '#plan'); await Ana.p.locator('#tu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click(); await Ana.p.waitForSelector('#acceso');
  await Ana.p.getByRole('tab', { name: 'Crear cuenta' }).click();
  for (const [k, v] of Object.entries({ nombre: 'Dani Gil', correo: 'dani@correo.com', ficha: '5555555', clave: 'clave1234', clave2: 'clave1234' })) await Ana.p.fill('#acceso-' + k, v);
  await Ana.p.check('#acceso-acepta'); await Ana.p.click('#acceso-crear'); await Ana.p.waitForSelector('#acceso', { state: 'detached' });
  await Ana.p.locator('#bienvenida-registro').getByRole('button', { name: 'Entendido' }).click();
  const antes = sp.panel.subidas.length;
  await Ana.p.evaluate(() => window.__soltarFoto()); await pausa(1500);
  const dani = idDe('dani@correo.com'), deDani = sp.panel.subidas.slice(antes).filter(x => x.yo === dani);
  ok('al llegar la foto de Ana, no se sube nada suyo con la sesión de Dani', deDani.every(x => !(x.cuerpo.instructor && x.cuerpo.instructor.foto)) && !(sp.panel.resumenes.get(dani) && sp.panel.resumenes.get(dani).instructor.foto), sp.panel.subidas.slice(antes).map(x => ({ yo: x.yo, id: x.cuerpo.id, foto: !!(x.cuerpo.instructor || {}).foto })));
  ok('ni se intenta subir con el id de Ana', !sp.panel.subidas.slice(antes).some(x => x.cuerpo.id === idDe('ana2@correo.com')));
  await Ana.p.goto(URL + '#ficha'); await Ana.p.waitForSelector('#v-ficha .tarjeta');
  ok('y no quedan los compañeros de Ana: Dani tiene que entrar con el código', !/Beto/.test(await Ana.p.locator('#v-ficha').innerText()) && await Ana.p.locator('#codigo-ficha').count() === 1);

  console.log('9. Dos pestañas: si en otra pestaña se entra con otra cuenta, esta no publica su progreso con la sesión nueva');
  const beto = idDe('beto@correo.com'), T1 = Beto.p;
  await T1.goto(URL + '#perfil'); await T1.waitForSelector('#perfil-nombre-visible');
  await T1.getByRole('button', { name: 'Editar perfil' }).click(); await T1.fill('#perfil-nombre', 'Beto Secreto'); await T1.getByRole('button', { name: 'Guardar' }).click();
  for (let k = 0; k < 40 && !/Beto Secreto/.test(JSON.stringify(sp.progreso.get(beto) || {})); k++) await pausa(150);
  const [eligeB] = await Promise.all([T1.waitForEvent('filechooser'), T1.locator('.cambiar-foto').click()]);
  await eligeB.setFiles({ name: 'foto.png', mimeType: 'image/png', buffer: png });
  for (let k = 0; k < 40 && !((sp.panel.resumenes.get(beto) || {}).instructor || {}).foto; k++) await pausa(150);
  ok('el progreso de Beto (con su nombre nuevo y su foto) está en su cuenta', /Beto Secreto/.test(JSON.stringify(sp.progreso.get(beto) || {})) && !!sp.panel.resumenes.get(beto).instructor.foto);
  const Eva = await aparato(sp, conPanel); await registra(Eva.p, 'Eva Luna', 'eva@correo.com');
  const eva = idDe('eva@correo.com'), sesionEva = await Eva.p.evaluate(() => localStorage.getItem('dojo-sesion'));
  await T1.evaluate(() => { window.__sinRecargar = true; });
  const T2 = await Beto.c.newPage(); T2.on('pageerror', e => errores.push(e.message));
  await T2.goto(URL + '#plan'); await T2.waitForSelector('#tu-cuenta');
  const subidasAntes = sp.panel.subidas.length;
  await T2.evaluate(s => localStorage.setItem('dojo-sesion', s), sesionEva);   // la otra pestaña entra con la cuenta de Eva
  ok('la primera pestaña se recarga con la sesión nueva', await espera(T1, () => !window.__sinRecargar && /Eva Luna/.test(document.querySelector('#perfil-nombre-visible')?.innerText || '')),
    await T1.locator('#perfil-nombre-visible').innerText().catch(() => ''));
  await T1.getByRole('button', { name: 'Editar perfil' }).click(); await T1.fill('#perfil-nombre', 'Eva Cambiada'); await T1.getByRole('button', { name: 'Guardar' }).click();
  for (let k = 0; k < 40 && !/Eva Cambiada/.test(JSON.stringify(sp.progreso.get(eva) || {})); k++) await pausa(150);
  await pausa(1500);
  ok('lo que se hace después en esa pestaña va a la cuenta de Eva, sin nada de Beto', /Eva Cambiada/.test(JSON.stringify(sp.progreso.get(eva) || {})) && !/Beto Secreto/.test(JSON.stringify(sp.progreso.get(eva) || {}))
    && !((sp.progreso.get(eva) || {}).datos || {}).perfil?.foto);
  const deEva = sp.panel.subidas.slice(subidasAntes).filter(x => x.yo === eva);
  ok('el resumen de Eva se publica, sin el nombre ni la foto de Beto', /Eva Cambiada/.test(JSON.stringify(sp.panel.resumenes.get(eva) || {})) && !deEva.some(x => /Beto/.test(JSON.stringify(x.cuerpo)) || !!(x.cuerpo.instructor || {}).foto),
    deEva.map(x => ({ nombre: (x.cuerpo.companeros || {}).nombre, foto: !!(x.cuerpo.instructor || {}).foto })));
  ok('y la cuenta de Beto conserva su progreso', /Beto Secreto/.test(JSON.stringify(sp.progreso.get(beto) || {})) && !/Eva Cambiada/.test(JSON.stringify(sp.progreso.get(beto) || {})));
  await T2.close();

  console.log('10. Una renovación de la sesión que llega tarde no cambia la cuenta que entró mientras tanto');
  const R = await aparato(sp, conPanel); await registra(R.p, 'Rita Mora', 'rita@correo.com');
  const rita = idDe('rita@correo.com'), retenidas = []; let fallar = false;
  /* La renovación queda esperando hasta que la prueba la suelta (con su respuesta de verdad o con un error) */
  await R.c.route(/\/auth\/v1\/token\?grant_type=refresh_token/, async route => {
    if (route.request().method() === 'OPTIONS') return route.fallback();
    await new Promise(r => retenidas.push(r));
    if (fallar) return route.fulfill({ status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }) });
    return route.fallback();
  });
  const aPuntoDeCaducar = () => { const x = JSON.parse(localStorage.getItem('dojo-sesion')); x.expira = Date.now() + 5000; localStorage.setItem('dojo-sesion', JSON.stringify(x)); };
  const pidePerfil = () => { window.__pedido = Cuenta.perfil().then(() => 'bien', e => e.codigo || e.message); };
  const quienEs = () => { const x = JSON.parse(localStorage.getItem('dojo-sesion') || 'null'); return x && x.user ? x.user.id : null; };
  const esperaRetenida = async () => { for (let k = 0; k < 50 && !retenidas.length; k++) await pausa(100); return retenidas.length > 0; };
  /* a) Rita pide algo con la sesión a punto de caducar; mientras se renueva, sale y entra Dani en la misma pestaña */
  await R.p.evaluate(aPuntoDeCaducar); await R.p.evaluate(pidePerfil);
  ok('la sesión de Rita, a punto de caducar, pide renovarse', await esperaRetenida());
  await R.p.evaluate(() => Cuenta.sale().then(() => Cuenta.entra({ correo: 'dani@correo.com', clave: 'clave1234' })));
  retenidas.splice(0).forEach(r => r());
  const pedidoA = await R.p.evaluate(() => window.__pedido);
  ok('al llegar tarde la renovación de Rita, la sesión sigue siendo la de Dani', await R.p.evaluate(quienEs) === dani, await R.p.evaluate(quienEs));
  ok('y lo que pidió Rita no se hace con la cuenta de Dani', pedidoA !== 'bien', pedidoA);
  /* b) Ahora la sesión de Dani está a punto de caducar y su renovación falla tarde, cuando ya entró Rita */
  fallar = true;
  await R.p.evaluate(aPuntoDeCaducar); await R.p.evaluate(pidePerfil);
  ok('la sesión de Dani pide renovarse', await esperaRetenida());
  await R.p.evaluate(() => Cuenta.entra({ correo: 'rita@correo.com', clave: 'clave1234' }));
  retenidas.splice(0).forEach(r => r());
  await R.p.evaluate(() => window.__pedido);
  ok('un fallo tardío de la renovación de Dani no cierra la sesión de Rita', await R.p.evaluate(quienEs) === rita, await R.p.evaluate(quienEs));
  /* c) Si la renovación falla y la sesión es la misma que la pidió, sí se cierra (como antes) */
  await R.p.evaluate(aPuntoDeCaducar); await R.p.evaluate(pidePerfil);
  await esperaRetenida(); retenidas.splice(0).forEach(r => r());
  const pedidoC = await R.p.evaluate(() => window.__pedido);
  ok('si falla la renovación de la sesión abierta, se cierra esa sesión', await R.p.evaluate(quienEs) === null && pedidoC !== 'bien', [await R.p.evaluate(quienEs), pedidoC]);
  /* d) Otra pestaña de la misma cuenta ya renovó: se usa esa sesión, sin pisarla con la respuesta vieja */
  fallar = false;
  await R.p.evaluate(() => Cuenta.entra({ correo: 'rita@correo.com', clave: 'clave1234' }));
  await R.p.evaluate(aPuntoDeCaducar); await R.p.evaluate(pidePerfil);
  await esperaRetenida();
  const otraPestana = await R.p.evaluate(() => Cuenta.entra({ correo: 'rita@correo.com', clave: 'clave1234' }).then(x => x.refresh_token));
  retenidas.splice(0).forEach(r => r());
  const pedidoD = await R.p.evaluate(() => window.__pedido), rtFinal = await R.p.evaluate(() => JSON.parse(localStorage.getItem('dojo-sesion')).refresh_token);
  ok('si la misma cuenta ya renovó en otra pestaña, el pedido sale bien y se queda la sesión más nueva', pedidoD === 'bien' && rtFinal === otraPestana, [pedidoD, rtFinal, otraPestana]);

  console.log('11. Aparato compartido: el borrador de la entrega del nivel es de cada cuenta');
  const E = await aparato();
  const aEntrega = async () => { await E.p.goto(URL + '#perfil'); await E.p.waitForSelector('#niveles-lenguaje'); await E.p.getByRole('button', { name: /la entrega de/ }).first().click(); await E.p.waitForSelector('#hoja-entrega'); };
  const cierra = async () => { await E.p.goto(URL + '#plan'); await E.p.locator('#tu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click(); await E.p.waitForSelector('#acceso'); };
  await registra(E.p, 'Ana Gil', 'ana.gil@correo.com'); await aEntrega();
  await E.p.fill('#hoja-entrega', 'print("borrador de Ana")'); await pausa(300);
  await cierra(); await registra(E.p, 'Beto Paz', 'beto.paz@correo.com'); await aEntrega();
  ok('otra cuenta en el mismo aparato no recibe el borrador de la entrega de la anterior', !(await E.p.locator('#hoja-entrega').inputValue()).includes('borrador de Ana'));
  await cierra(); await entra(E.p, 'ana.gil@correo.com'); await aEntrega();
  ok('y al volver, la primera cuenta recupera el suyo', (await E.p.locator('#hoja-entrega').inputValue()).includes('borrador de Ana'));
  await E.c.close();

  ok('sin errores de JavaScript', errores.length === 0, errores);
  console.log(`\n${bien} bien, ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
