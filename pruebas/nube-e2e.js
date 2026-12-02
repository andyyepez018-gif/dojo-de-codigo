// Los proyectos del laboratorio en la cuenta: dos «aparatos» (dos contextos del navegador) con la misma cuenta
// y un Supabase de mentira compartido. node pruebas/nube-e2e.js   (docs/ en el puerto 8770)
const { chromium } = require('playwright');
const { supabaseFalso } = require('./supabase-falso.js');
const URL = 'http://localhost:8770/';
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function espera(p, fn, arg, ms = 15000) { const fin = Date.now() + ms; while (Date.now() < fin) { if (await p.evaluate(fn, arg)) return true; await pausa(150); } return false; }

(async () => {
  const b = await chromium.launch(), errores = [];
  const aparato = async (sb, opciones) => {
    const c = await b.newContext({ viewport: { width: 1300, height: 900 }, serviceWorkers: 'block' });
    const s = await supabaseFalso(c, Object.assign({ sb }, opciones || {}));
    const p = await c.newPage(); p.on('pageerror', e => errores.push(e.message));
    return { c, p, sb: s };
  };
  const registra = async (p, nombre, correo) => {
    await p.goto(URL + '#hoy'); await p.waitForSelector('#acceso');
    await p.getByRole('tab', { name: 'Crear cuenta' }).click();
    for (const [k, v] of Object.entries({ nombre, correo, ficha: '2834567', clave: 'clave1234', clave2: 'clave1234' })) await p.fill('#acceso-' + k, v);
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

  console.log('6. Aparato compartido: el borrador de la entrega del nivel es de cada cuenta');
  const E = await aparato();
  const aEntrega = async () => { await E.p.goto(URL + '#perfil'); await E.p.waitForSelector('#niveles-lenguaje'); await E.p.getByRole('button', { name: /la entrega de/ }).first().click(); await E.p.waitForSelector('#hoja-entrega'); };
  const cierra = async () => { await E.p.goto(URL + '#plan'); await E.p.locator('#tu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click(); await E.p.waitForSelector('#acceso'); };
  await registra(E.p, 'Ana Gil', 'ana.gil@correo.com'); await aEntrega();
  await E.p.fill('#hoja-entrega', 'print("borrador de Ana")'); await pausa(300);
  await cierra(); await registra(E.p, 'Beto Paz', 'beto@correo.com'); await aEntrega();
  ok('otra cuenta en el mismo aparato no recibe el borrador de la entrega de la anterior', !(await E.p.locator('#hoja-entrega').inputValue()).includes('borrador de Ana'));
  await cierra(); await entra(E.p, 'ana.gil@correo.com'); await aEntrega();
  ok('y al volver, la primera cuenta recupera el suyo', (await E.p.locator('#hoja-entrega').inputValue()).includes('borrador de Ana'));
  await E.c.close();

  ok('sin errores de JavaScript', errores.length === 0, errores);
  console.log(`\n${bien} bien, ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
