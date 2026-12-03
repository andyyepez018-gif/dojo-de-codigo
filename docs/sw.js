/* Service worker del Dojo de código: guarda la app para usarla sin internet y detecta versiones nuevas.
   construir.py rellena VERSION (versión + huella del contenido) y la lista de archivos. */
const VERSION = '2.1.0-814a0e2b50';
const CACHE = 'dojo-' + VERSION;
const ARCHIVOS = ["./", "app.js", "armar.js", "avanzado.js", "contenido.js", "cuenta.js", "diagnostico-python.js", "editor-lab.js", "ejecutor-web.js", "ejecutor.js", "escribir.js", "estudio.js", "examen-extra.js", "fuentes/fuentes.css", "fuentes/ibm-plex-mono-latin-400-normal.woff2", "fuentes/ibm-plex-mono-latin-500-normal.woff2", "fuentes/ibm-plex-mono-latin-600-normal.woff2", "fuentes/ibm-plex-mono-latin-ext-400-normal.woff2", "fuentes/ibm-plex-mono-latin-ext-500-normal.woff2", "fuentes/ibm-plex-mono-latin-ext-600-normal.woff2", "fuentes/ibm-plex-sans-latin-400-normal.woff2", "fuentes/ibm-plex-sans-latin-500-normal.woff2", "fuentes/ibm-plex-sans-latin-600-normal.woff2", "fuentes/ibm-plex-sans-latin-ext-400-normal.woff2", "fuentes/ibm-plex-sans-latin-ext-500-normal.woff2", "fuentes/ibm-plex-sans-latin-ext-600-normal.woff2", "fuentes/zen-kaku-gothic-new-latin-500-normal.woff2", "fuentes/zen-kaku-gothic-new-latin-700-normal.woff2", "fuentes/zen-kaku-gothic-new-latin-900-normal.woff2", "fuentes/zen-kaku-gothic-new-latin-ext-500-normal.woff2", "fuentes/zen-kaku-gothic-new-latin-ext-700-normal.woff2", "fuentes/zen-kaku-gothic-new-latin-ext-900-normal.woff2", "habla.js", "icono-180.png", "icono-192.png", "icono-512.png", "icono-mascara-512.png", "ide.js", "index.html", "ingles.js", "lienzo-lab.js", "manifest.webmanifest", "motor.js", "nucleo.js", "personalizado.js", "python-lab.js", "trabajador-python.js", "trabajador-web.js", "trabajador.js", "ui.js", "vista-avanzado.js", "vista-estudio-web.js", "vista-estudio.js", "vista-examen.js", "vista-habla.js", "vista-ingles.js", "vista-perfil.js", "vista-proyectos.js", "voz.js", "web.js"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('dojo-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(c => c.match(r, { ignoreSearch: true }))
      .then(g => g || (r.mode === 'navigate' ? caches.open(CACHE).then(c => c.match('./')) : null))
      .then(async g => {
        if (g) return g;
        const respuesta = await fetch(r);
        if (respuesta.ok && CARGA_DIFERIDA.has(new URL(r.url).href)) {
          try { await (await caches.open(CACHE)).put(r, respuesta.clone()); }
          catch (error) { console.warn('No se pudo guardar el archivo para uso sin internet.', error); }
        }
        return respuesta;
      })
  );
});

const CARGA_DIFERIDA = new Set(["php/6733ae879e026f8b36961884052b87de4def4e15.wasm", "php/OutputBuffer.mjs", "php/PhpBase.mjs", "php/_Event.mjs", "php/fsOps.mjs", "php/php8.4-web.mjs", "php/resolveDependencies.mjs", "python/dojo-turtle.py", "python/pyodide-lock.json", "python/pyodide.asm.mjs", "python/pyodide.asm.wasm", "python/pyodide.mjs", "python/python_stdlib.zip", "vendor/editor.js", "vendor/formato.js"].map(a => new URL(a, self.registration.scope).href));
