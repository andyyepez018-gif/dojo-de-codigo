// Prueba «mono»: en cada pantalla pulsa uno a uno todos los botones y enlaces visibles (salvo los que borran
// datos o salen de la app) y registra errores de JavaScript, violaciones de CSP y desbordes horizontales.
//   node pruebas/mono.js        (docs/ servido en el puerto 8770)
const { chromium } = require('playwright');
const URL = 'http://localhost:8770/';
const VISTAS = ['hoy', 'retos', 'estudio', 'ruta', 'ingles', 'habla', 'lab', 'plan'];
const PROHIBIDO = /borrar|eliminar|salir|cerrar sesi|instalar|copia|importar|exportar|descargar|recordatorio|calendario|conversar con claude|copiar/i;
(async () => {
  const b = await chromium.launch();
  const problemas = []; let pulsados = 0;
  for (const ancho of [1280, 390]) {
    for (const v of VISTAS) {
      const c = await b.newContext({ viewport: { width: ancho, height: 860 }, permissions: [] });
      await c.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); localStorage.setItem('dojo-iniciado', '1'); } catch (e) {} });
      const p = await c.newPage();
      let donde = '';
      p.on('pageerror', e => problemas.push(`[${ancho}] ${v} ${donde}: ${e.message}`));
      p.on('console', m => { if (m.type() === 'error') problemas.push(`[${ancho}] ${v} ${donde}: consola: ${m.text().slice(0, 200)}`); });
      p.on('dialog', d => d.dismiss());
      await p.goto(URL + '#' + v); await p.waitForTimeout(500);
      const empezar = p.getByRole('button', { name: 'Empezar', exact: true }); if (await empezar.count()) { await empezar.first().click(); await p.waitForTimeout(300); await p.goto(URL + '#' + v); await p.waitForTimeout(400); }
      for (let k = 0; k < 60; k++) {
        const objetivos = await p.$$eval(`#v-${v} button:not([disabled]), #v-${v} a[href], #v-${v} summary`, els => els.filter(e => e.offsetParent !== null).map((e, i) => ({ i, t: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 60) })));
        const o = objetivos[k]; if (!o) break;
        if (PROHIBIDO.test(o.t)) continue;
        donde = `«${o.t}»`;
        try {
          const els = await p.$$(`#v-${v} button:not([disabled]), #v-${v} a[href], #v-${v} summary`);
          const vis = []; for (const e of els) if (await e.evaluate(x => x.offsetParent !== null)) vis.push(e);
          await vis[k].click({ timeout: 2000 }); pulsados++;
          await p.waitForTimeout(250);
          const des = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (des > 1) problemas.push(`[${ancho}] ${v} ${donde}: la página se desborda ${des}px`);
          if (!(location.hash || '').includes(v) && !p.url().includes('#' + v)) { await p.goto(URL + '#' + v); await p.waitForTimeout(300); }
          await p.keyboard.press('Escape').catch(() => {});
        } catch (e) { /* elemento tapado o desaparecido: no es un fallo */ }
      }
      await c.close();
    }
  }
  console.log(`${pulsados} pulsaciones`);
  const unicos = [...new Set(problemas)];
  unicos.forEach(x => console.log('✗ ' + x));
  console.log(`\n${unicos.length ? 0 : 1} bien, ${unicos.length} mal`);
  await b.close(); process.exit(unicos.length ? 1 : 0);
})();
