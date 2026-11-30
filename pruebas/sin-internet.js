// Sin internet: tras usar una vez los proyectos (editor) y PHP con conexión, siguen funcionando sin ella.
//   node pruebas/sin-internet.js   (docs/ en el puerto 8770, con Service Worker)
const { chromium } = require('playwright');
const URL = 'http://localhost:8770/';
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) { bien++; console.log('  ✓ ' + n); } else { mal++; console.log('  ✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d).slice(0, 300) : '')); } };
const pausa = ms => new Promise(r => setTimeout(r, ms));
async function esperaTexto(p, sel, re, ms) { const fin = Date.now() + ms; while (Date.now() < fin) { const t = await p.evaluate(s => (document.querySelector(s) || {}).innerText || '', sel); if (re.test(t)) return t; await pausa(200); } return p.evaluate(s => (document.querySelector(s) || {}).innerText || '', sel); }
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1300, height: 900 } });
  await c.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); localStorage.setItem('dojo-iniciado', '1'); localStorage.setItem('dojo-lab-lang', '"proyectos"'); } catch (e) {} });
  const p = await c.newPage();
  await p.goto(URL + '#lab'); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload();
  await p.waitForSelector('.plantillas-ide', { timeout: 20000 });
  await p.locator('.plantilla-ide', { hasText: 'PHP' }).click(); await p.locator('.dialogo-ide input').fill('Offline'); await p.locator('.dialogo-ide button[type=submit]').click();
  await p.waitForSelector('.cm-editor');
  await p.locator('#ide-ejecutar').click();
  ok('con internet, PHP se ejecuta', /Terminado/.test(await esperaTexto(p, '.ide-consola', /Terminado|No se pudo/, 120000)));
  await pausa(1500);
  await c.setOffline(true);
  ok('sin internet de verdad', await p.evaluate(() => fetch('https://example.com', { mode: 'no-cors' }).then(() => false, () => true)));
  await p.reload(); await p.waitForSelector('.cm-editor', { timeout: 20000 });
  ok('sin internet, la app abre y el editor avanzado carga desde la caché', await p.locator('.cm-lineNumbers').count() === 1);
  await p.locator('#ide-ejecutar').click();
  const t = await esperaTexto(p, '.ide-consola', /Terminado|No se pudo/, 120000);
  ok('sin internet, PHP se ejecuta desde la caché', /Terminado/.test(t), t);
  await p.goto(URL + '#retos'); await p.waitForSelector('.reto', { timeout: 10000 });
  ok('sin internet, los retos funcionan', await p.locator('.reto').count() === 1);
  console.log(`\n${bien} bien, ${mal} mal`); await b.close(); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
