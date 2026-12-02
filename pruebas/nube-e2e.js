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

  console.log('6. Panel del instructor y compañeros de ficha');
  const fotoPx = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  const sq = sb;   // la cuenta de Ana y de Bea ya existen en el Supabase de mentira; se añaden las de la ficha
  const P1 = await aparato(null); const sb2 = P1.sb;
  await registra(P1.p, 'Ana Pérez', 'ana@correo.com'); await P1.p.goto(URL + '#plan'); await pausa(500);
  ok('sin instructor ni código, Ana ve «Ver mi ficha» y el formulario de código', await P1.p.locator('#ir-ficha').count() === 1 && await P1.p.locator('#codigo-instructor').count() === 1);
  const idDe = correo => [...sb2.usuarios.values()].find(x => x.email === correo).id;
  const B2 = await aparato(sb2); await registra(B2.p, 'Bea Ruiz', 'bea@correo.com');
  const C2 = await aparato(sb2); await registra(C2.p, 'Profe Gómez', 'profe@correo.com');
  const hoyK = new Date().toISOString().slice(0, 10), ayerK = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const dia = { retos: 12, aciertos: 10, foco: 0, esperas: 0, perdidas: 0, segEspera: 0, puntos: 20, ingles: 6, inglesOk: 5, jerga: 0, jergaOk: 0 };
  sb2.progreso.set(idDe('bea@correo.com'), { datos: { perfil: { nombre: 'Bea R.', foto: fotoPx, bio: 'hola' }, dias: { [hoyK]: dia, [ayerK]: dia }, puntos: 40, proyectos: { secreto: 1 } }, actualizado: Date.now() });
  sb2.usuarios.set('u-otra', { id: 'u-otra', email: 'otra@correo.com', password: 'x', meta: { nombre: 'De otra ficha', ficha: '9999999' }, confirmado: true });
  sb2.progreso.set('u-otra', { datos: { puntos: 1 }, actualizado: 1 });
  await A_pausa();
  async function A_pausa() { await pausa(300); }
  await P1.p.goto(URL + '#ficha'); await P1.p.waitForSelector('#ficha-lista .companero, #ficha-vacia', { timeout: 15000 }).catch(async e => { console.log('FICHA:', await P1.p.locator('#v-ficha').innerText()); throw e; });
  const textoFicha = await P1.p.locator('#v-ficha').innerText();
  ok('Ana ve a Bea en su ficha (con su nombre para mostrar)', /Bea R\./.test(textoFicha), textoFicha);
  ok('no se ve a sí misma ni a otra ficha', !/Ana Pérez/.test(textoFicha) && !/De otra ficha/.test(textoFicha), textoFicha);
  ok('no se ve ningún correo ni los proyectos', !/@/.test(textoFicha) && !/secreto/.test(textoFicha));
  ok('la foto de Bea se muestra', await P1.p.locator('#ficha-lista .companero img').count() === 1);
  ok('hay niveles de lenguajes y sin ranking', /nivel \d de \d/.test(textoFicha) && !/puesto|ranking|clasificaci[oó]n:/i.test(textoFicha));
  ok('Ana, que no es instructora, no puede leer el panel (la base de datos lo niega)', await P1.p.evaluate(async () => { try { await window.Cuenta.panelInstructor(); return false; } catch (e) { return true; } }));
  await C2.p.goto(URL + '#plan'); await C2.p.waitForSelector('#codigo-instructor', { state: 'attached' });
  await C2.p.locator('#ficha-plan summary').click(); await C2.p.fill('#codigo-instructor', 'CODIGO-MALO-1'); await C2.p.click('#canjear-codigo');
  ok('un código que no existe se rechaza', await espera(C2.p, () => /no es válido|ya se usó/.test(document.querySelector('#codigo-mensaje')?.innerText || '')));
  sb2.codigos.set('ABCD1234EF56', { fichas: ['2834567'], usadoPor: null });
  await C2.p.fill('#codigo-instructor', 'abcd1234ef56'); await C2.p.click('#canjear-codigo');
  ok('el código bueno vuelve instructor a la cuenta', await C2.p.locator('#ir-panel').waitFor({ timeout: 8000 }).then(() => true, () => false) && sb2.roles.get(idDe('profe@correo.com')) === 'instructor');
  ok('el código ya no sirve una segunda vez', await A_otro());
  async function A_otro() { const r = await P1.p.evaluate(async () => { try { await window.Cuenta.canjeaCodigo('ABCD1234EF56'); return true; } catch (e) { return false; } }); return r === false; }
  ok('el rol de Ana sigue siendo aprendiz', (sb2.roles.get(idDe('ana@correo.com')) || 'aprendiz') === 'aprendiz');
  await C2.p.click('#ir-panel'); await C2.p.waitForSelector('#panel-lista .aprendiz-panel', { timeout: 15000 });
  const textoPanel = await C2.p.locator('#v-panel').innerText();
  ok('el panel muestra a Ana y a Bea de su ficha', /Ana Pérez/.test(textoPanel) && /Bea R\./.test(textoPanel), textoPanel);
  ok('el panel no muestra al instructor ni a otra ficha', !/Profe/.test(textoPanel) && !/De otra ficha/.test(textoPanel));
  ok('el panel dice racha y el último día que practicó', /2 días/.test(textoPanel) && /Último día que practicó/.test(textoPanel) && /Inglés/.test(textoPanel) && /Habla/.test(textoPanel));
  ok('el panel no muestra correos ni proyectos', !/@/.test(textoPanel) && !/secreto/.test(textoPanel));
  const [desc] = await Promise.all([C2.p.waitForEvent('download'), C2.p.click('#panel-descargar')]);
  const csv = require('fs').readFileSync(await desc.path(), 'utf8');
  ok('la lista es UTF-8 con BOM, separada por «;» y con los nombres', csv.charCodeAt(0) === 0xFEFF && csv.split('\r\n')[0].includes(';') && /Ana Pérez/.test(csv) && /Bea R\./.test(csv), csv.slice(0, 300));
  ok('la lista no trae correos', !/@/.test(csv) && /\.csv$/.test(desc.suggestedFilename()));

  console.log('7. Sin el SQL nuevo, la app no cambia y no muestra nada del panel');
  const Q = await aparato(null, { sinSqlPanel: true });
  await registra(Q.p, 'Dora Díaz', 'dora@correo.com'); await Q.p.goto(URL + '#plan'); await pausa(1200);
  ok('Plan no muestra «Tu ficha» ni el código', await Q.p.locator('#ficha-plan section').count() === 0 && await Q.p.locator('#codigo-instructor').count() === 0);
  await Q.p.goto(URL + '#ficha'); await pausa(1200);
  ok('la pantalla «Tu ficha» avisa con calma, sin romperse', /todavía no está disponible/.test(await Q.p.locator('#v-ficha').innerText()));

  ok('sin errores de JavaScript', errores.length === 0, errores);
  console.log(`\n${bien} bien, ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
