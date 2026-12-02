// Accesibilidad con axe-core (WCAG 2.1 A y AA) en cada pantalla, en claro y oscuro, escritorio y móvil.
//   node pruebas/accesibilidad.js   (docs/ en el puerto 8770; npm install --no-save axe-core)
const { chromium } = require('playwright');
const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const URL = 'http://localhost:8770/';
const VISTAS = ['hoy', 'hoy-2', 'retos', 'estudio', 'ruta', 'ingles', 'habla', 'lab', 'plan', 'perfil', 'perfil-entrega'];
(async () => {
  const b = await chromium.launch(); const hallazgos = new Map();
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
      await p.addScriptTag({ content: AXE });
      const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })).violations.map(x => ({ id: x.id, impact: x.impact, help: x.help, nodos: x.nodes.slice(0, 3).map(n => n.target.join(' ') + ' — ' + (n.failureSummary || '').split('\n').slice(1, 2).join('')) })));
      for (const x of r) { const k = x.id + '|' + x.nodos[0]; if (!hallazgos.has(k)) hallazgos.set(k, Object.assign(x, { donde: `${v} ${ancho}px ${esquema}` })); }
    }
    await c.close();
  }
  for (const x of hallazgos.values()) console.log(`✗ [${x.impact}] ${x.id}: ${x.help} (${x.donde})\n    ${x.nodos.join('\n    ')}`);
  console.log(`\n${hallazgos.size ? 0 : 1} bien, ${hallazgos.size} mal`); await b.close(); process.exit(hallazgos.size ? 1 : 0);
})();
