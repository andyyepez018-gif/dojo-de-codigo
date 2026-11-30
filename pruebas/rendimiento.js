// Mide la carga de la app (sin caché, sin Service Worker): bytes transferidos, tiempo hasta pintar «Hoy»,
// memoria JS y cuánto se precachea para usar sin internet.
//   node pruebas/rendimiento.js [url=http://localhost:8770/] [repeticiones=7]
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8770/', N = +(process.argv[3] || 7);
const mediana = xs => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
(async () => {
  const b = await chromium.launch(); const filas = [];
  for (let k = 0; k < N; k++) {
    const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 860 } });
    await c.addInitScript(() => { try { localStorage.setItem('dojo-pruebas', '1'); localStorage.setItem('dojo-cuenta-config', JSON.stringify({ url: '', anon: '' })); localStorage.setItem('dojo-iniciado', '1'); } catch (e) {} });
    const p = await c.newPage(); let bytes = 0, peticiones = 0;
    const cdp = await c.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Performance.enable');
    cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; peticiones++; });
    const t0 = Date.now(); await p.goto(URL + '#hoy'); await p.waitForSelector('#v-hoy .tarjeta'); const listo = Date.now() - t0;
    await p.waitForTimeout(300);
    const m = (await cdp.send('Performance.getMetrics')).metrics.reduce((o, x) => (o[x.name] = x.value, o), {});
    filas.push({ listo, bytes, peticiones, heap: m.JSHeapUsedSize / 1048576, scriptMs: m.ScriptDuration * 1000 });
    await c.close();
  }
  const sw = await (await fetch(URL + 'sw.js')).text(); const lista = JSON.parse(/\[[^\]]*\]/.exec(sw.slice(sw.indexOf('['))) [0]);
  let pre = 0; for (const a of lista) if (a !== './') pre += (await (await fetch(URL + a)).arrayBuffer()).byteLength;
  const r = { url: URL, repeticiones: N, msHastaHoy: mediana(filas.map(f => f.listo)), kbTransferidos: +(mediana(filas.map(f => f.bytes)) / 1024).toFixed(1), peticiones: mediana(filas.map(f => f.peticiones)),
    mbMemoriaJS: +mediana(filas.map(f => f.heap)).toFixed(2), msScript: Math.round(mediana(filas.map(f => f.scriptMs))), archivosPrecache: lista.length, kbPrecache: +(pre / 1024).toFixed(0) };
  console.log(JSON.stringify(r)); await b.close();
})();
