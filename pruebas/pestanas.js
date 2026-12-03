// Dos pestañas abiertas a la vez no se pisan el progreso: node pruebas/pestanas.js (docs/ en el puerto 8770)
const { chromium } = require('playwright');
const URL = 'http://localhost:8770/';
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d) : '')); } };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await c.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); } catch (e) {} });
  const A = await c.newPage(), B = await c.newPage();
  await A.goto(URL + '#hoy'); await A.getByRole('button', { name: 'Python' }).click(); await A.getByRole('button', { name: 'Seguir' }).click(); await A.getByRole('button', { name: 'Empezar', exact: true }).click(); await A.waitForTimeout(300);
  await B.goto(URL + '#plan'); await B.waitForTimeout(500);
  /* La cabecera ya no enseña puntos: se mira el nombre del perfil, que sí sale en ella, y los puntos guardados */
  const nombre = async p => (await p.locator('#rango-lateral .rango-nombre').innerText()).trim();
  const puntos = p => p.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).puntos);
  // A guarda un progreso más nuevo, como hace la app al acertar (aquí, sin azar: +120 puntos de código y un nombre)
  await A.evaluate(() => { const d = JSON.parse(localStorage.getItem('dojo-progreso')); d.puntos += 120; if (d.tramo) d.tramo.codigo = (d.tramo.codigo || 0) + 120; d.perfil = Object.assign({}, d.perfil, { nombre: 'Ana Pestañas' }); d.actualizado = Date.now() + 1000; localStorage.setItem('dojo-progreso', JSON.stringify(d)); });
  await A.reload(); await A.waitForTimeout(400);
  const pa = await puntos(A); await A.waitForTimeout(300);
  ok('la pestaña A ganó puntos y su cabecera dice el nombre nuevo', pa > 0 && await nombre(A) === 'Ana Pestañas', [pa, await nombre(A)]);
  ok('la pestaña B ve lo de A sin recargar', await nombre(B) === 'Ana Pestañas', await nombre(B));
  // B hace un cambio (cambia un ajuste): no debe borrar lo de A
  await B.selectOption('#aj-meta', '50'); await B.waitForTimeout(300);
  const guardado = await B.evaluate(() => JSON.parse(localStorage.getItem('dojo-progreso')).puntos);
  ok('un cambio en B no borra lo ganado en A', guardado === pa, { guardado, pa });
  console.log(`\n${bien} bien, ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
})();
