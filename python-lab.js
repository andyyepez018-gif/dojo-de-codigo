/* Python del Laboratorio: ejecuta con CPython real (Pyodide) en un hilo aparte.
   Misma interfaz que Ejecutor (ejecutor.js) para que la pantalla no cambie de forma:
     ejecutar(codigo, cb, opciones) → ctl {activo, enviar(texto), detener()}
       cb: salida(eventos), pide(), fin(traza), error(er, traza), detenido(), cargando(texto), modo(info)
     ejecutarConDatos(codigo, entradas, {traza}) → Promise {eventos, traza, error}
   Los errores llegan ya explicados por diagnostico-python.js ({tipo, deQuien, message, pista, linea, original…}).

   Un solo hilo con Python cargado atiende las ejecuciones una tras otra; después de cada una el hilo deja Python
   limpio (quita módulos nuevos y deshace cambios). «Detener» o un fallo grave cierran el hilo y se carga otro.
   input() en vivo: con JSPI el programa se pausa de verdad. Sin JSPI (navegadores sin esa función) se repite el
   programa desde el principio con los datos ya escritos (con la misma semilla de random); la consola se ve igual. */
(function (raiz) {
'use strict';
const enNode = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
const Diag = enNode ? require('./diagnostico-python.js') : raiz.DiagnosticoPython;
const MAX_CARGA_MS = 90000;
const urlScript = !enNode && typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : null;
let reserva = null, info = { listo: false, vivo: false, version: '' };

function crearHilo() {
  if (enNode) {
    const { Worker } = require('node:worker_threads');
    return new Worker(require.resolve('./trabajador-python.js'));
  }
  const base = urlScript || document.baseURI;
  const dir = new URL('python/', base).href, trabajador = new URL('trabajador-python.js', base).href;
  // Worker de módulo desde un blob: hereda la CSP de la página (que permite compilar WebAssembly).
  const fuente = 'self.dojoDirectorioPython = ' + JSON.stringify(dir) + '; self.dojoPendientes = []; self.onmessage = e => self.dojoPendientes.push(e); await import(' + JSON.stringify(trabajador) + ');';
  const url = URL.createObjectURL(new Blob([fuente], { type: 'text/javascript' }));
  const w = new Worker(url, { type: 'module' });
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return w;
}
/* Cada escucha devuelve cómo quitarla (en Node se acumularían). */
/* Varias escuchas a la vez (la ejecución y la revisión de sintaxis): addEventListener, no onmessage. */
function escucha(w, f) {
  if (enNode) { w.on('message', f); return () => w.off('message', f); }
  const g = e => f(e.data); w.addEventListener('message', g); return () => w.removeEventListener('message', g);
}
function escuchaFallo(w, f) {
  if (enNode) { const fx = c => c && f(new Error('El hilo de Python terminó (' + c + ').')); w.on('error', f); w.on('exit', fx); return () => { w.off('error', f); w.off('exit', fx); }; }
  const g = e => { if (e.preventDefault) e.preventDefault(); f(new Error(e.message || 'No se pudo abrir el hilo de Python.')); };
  w.addEventListener('error', g); return () => w.removeEventListener('error', g);
}
const termina = w => { try { w.terminate(); } catch (e) { /* ya cerrado */ } };

/* Un hilo cargado: {w, listo: Promise<info>} */
function nuevoHilo() {
  let w;
  try { w = crearHilo(); } catch (e) { return { w: null, listo: Promise.reject(e) }; }
  const listo = new Promise((resolve, reject) => {
    const reloj = setTimeout(() => { termina(w); reject(new Error('Python tardó demasiado en cargar.')); }, MAX_CARGA_MS);
    let q1, q2;
    const quita = () => { q1(); q2(); };
    q1 = escucha(w, m => {
      if (m.tipo === 'listo') { clearTimeout(reloj); quita(); info = { listo: true, vivo: !!m.vivo, version: m.version, caido: false }; resolve(info); }
      else if (m.tipo === 'fallo') { clearTimeout(reloj); quita(); reject(new Error(m.mensaje)); }
    });
    q2 = escuchaFallo(w, e => { clearTimeout(reloj); quita(); reject(e); });
  });
  listo.catch(() => {});
  w.postMessage({ tipo: 'preparar' });
  if (enNode && w.unref) w.unref();
  return { w, listo };
}
function precargar() {
  if (!reserva) reserva = nuevoHilo();
  const h = reserva;   // si falla, solo se olvida ESTE hilo (puede haber ya otro de reemplazo)
  return h.listo.then(() => true, () => { if (reserva === h) reserva = null; if (h.w) termina(h.w); info = Object.assign({}, info, { caido: true }); return false; });
}
function tira(h) { if (reserva === h) reserva = null; if (h.w) termina(h.w); }

/* Las ejecuciones van en fila: el hilo atiende una cada vez. */
let fila = Promise.resolve();
function correrUna(codigo, { entradas = [], vivo = false, finArchivo = false, traza = false, maxPasos = 3000, semilla = 1, limiteMs = 0 }, ev) {
  let cerrado = false, h = null, suelta, quitar = () => {}, reloj = null;
  const turno = new Promise(r => { suelta = r; });
  const antes = fila; fila = fila.then(() => turno);
  const acaba = (romper) => { if (cerrado) return; cerrado = true; clearTimeout(reloj); quitar(); if (h && romper) tira(h); if (h && h.w && enNode && h.w.unref) h.w.unref(); suelta(); };
  antes.then(() => {
    if (cerrado) return suelta();
    ocupado++; turno.then(() => { ocupado--; });
    if (!reserva) { ev.cargando && ev.cargando('Preparando Python…'); reserva = nuevoHilo(); }
    h = reserva;
    h.listo.then(inf => {
      if (cerrado) return;
      ev.listo && ev.listo(inf);
      if (enNode && h.w.ref) h.w.ref();
      const q1 = escucha(h.w, m => {
        if (cerrado) return;
        if (m.tipo === 'eventos') ev.eventos(m.nuevos);
        else if (m.tipo === 'pide') ev.pide(texto => { if (!cerrado) h.w.postMessage({ tipo: 'entrada', texto }); });
        else if (m.tipo === 'fin') { const grave = m.error && /^(ErrorInterno|SalidaExcesiva|MemoryError)$/.test(m.error.clase); acaba(grave); ev.fin(m); }
        else if (m.tipo === 'fallo') { acaba(true); ev.fin({ error: { clase: 'ErrorInterno', mensaje: m.mensaje, del_programa: false } }); }
      });
      const q2 = escuchaFallo(h.w, e => { if (cerrado) return; acaba(true); ev.fin({ error: { clase: 'ErrorInterno', mensaje: e.message, del_programa: false } }); });
      quitar = () => { q1(); q2(); };
      /* Sin nadie que pulse Detener (comprobar, paso a paso, Estudio): un tope de tiempo cierra el hilo */
      if (limiteMs > 0) reloj = setTimeout(() => { if (cerrado) return; acaba(true); if (!enNode) setTimeout(precargar, 300); ev.fin({ error: { clase: 'TiempoAgotado', mensaje: String(Math.round(limiteMs / 1000)), del_programa: false } }); }, limiteMs);
      h.w.postMessage({ tipo: 'correr', codigo: String(codigo), entradas: entradas.map(String), vivo, finArchivo, traza, maxPasos, semilla });
    }, e => {
      if (cerrado) return; acaba(true); info = Object.assign({}, info, { caido: true });
      ev.fin({ error: { clase: 'CargaFallida', mensaje: 'No se pudo preparar Python. La primera vez necesitas conexión a internet. (' + (e && e.message || e) + ')', del_programa: false } });
    });
  });
  /* Detener: el único modo seguro de parar un bucle infinito es cerrar el hilo; luego se carga otro. */
  return { cerrar: () => { const habia = h; acaba(true); if (habia && !enNode) setTimeout(precargar, 300); } };
}
const juntaEventos = (lista, nuevos) => {
  for (const n of nuevos) { const u = lista[lista.length - 1]; if (u && u.t === n.t && n.t !== 'in') u.s += n.s; else lista.push({ t: n.t, s: n.s }); }
  return lista;
};

function ejecutar(codigo, cb, opciones = {}) {
  let activo = true, eventos = [], vuelta = null, responder = null, entradas = [], esperando = false;
  const semilla = Math.floor(Math.random() * 2 ** 31);
  const terminaCon = f => { activo = false; responder = null; f(); };
  const ctl = {
    get activo() { return activo; },
    get esperando() { return esperando; },
    enviar(texto) {
      if (!activo || !esperando) return;
      esperando = false;
      if (responder) { const r = responder; responder = null; r(String(texto)); }
      else { entradas.push(String(texto)); arranca(); }   // sin JSPI: se repite con un dato más
    },
    finEntrada() { if (activo && esperando && responder) { esperando = false; const r = responder; responder = null; r(null); } },
    detener() { if (!activo) return; vuelta && vuelta.cerrar(); terminaCon(() => cb.detenido && cb.detenido()); }
  };
  function arranca() {
    const repite = entradas.length > 0;
    let mios = [];
    vuelta = correrUna(codigo, { entradas, vivo: !opciones.sinPausa, semilla }, {
      cargando: t => cb.cargando && cb.cargando(t),
      listo: inf => cb.modo && cb.modo(inf),
      eventos: nuevos => { if (!activo) return; if (repite) { juntaEventos(mios, nuevos); if (mios.reduce((n, e) => n + e.s.length, 0) >= eventos.reduce((n, e) => n + e.s.length, 0)) { eventos = mios.map(e => ({ ...e })); cb.salida(eventos); } } else { juntaEventos(eventos, nuevos); cb.salida(eventos); } },
      pide: r => { if (!activo) return; if (repite) { eventos = mios.map(e => ({ ...e })); cb.salida(eventos); } esperando = true; responder = r; cb.pide(); },
      fin: m => {
        if (!activo) return;
        if (repite) { eventos = mios.map(e => ({ ...e })); cb.salida(eventos); }
        if (m.faltaDato) { esperando = true; responder = null; cb.pide(); return; }
        if (m.error) terminaCon(() => cb.error(Diag.explica(m.error), null));
        else terminaCon(() => cb.fin(null));
      }
    });
  }
  arranca();
  return ctl;
}

/* Hasta el final con datos ya preparados: para el paso a paso y para comprobar ejercicios. */
function ejecutarConDatos(codigo, entradas, opciones = {}) {
  return new Promise(resolve => {
    const eventos = [];
    correrUna(codigo, { entradas: entradas || [], vivo: false, finArchivo: true, traza: !!opciones.traza, maxPasos: opciones.maxPasos || 3000, semilla: opciones.semilla || 1, limiteMs: opciones.limiteMs === undefined ? (opciones.traza ? 20000 : 10000) : opciones.limiteMs }, {
      cargando: opciones.cargando,
      eventos: n => juntaEventos(eventos, n),
      pide: () => {},
      fin: m => {
        const error = m.faltaDato ? Diag.explica({ clase: 'FaltaDato' }) : m.error ? Diag.explica(m.error) : null;
        let traza = m.traza || null;
        if (traza && m.faltaDato) traza.push({ linea: 0, vars: [], salida: eventos.filter(e => e.t === 'out').reduce((n, e) => n + e.s.length, 0), desde: 0, pila: [], error: error.message });
        resolve({ eventos, traza, error, cortada: !!m.cortada });
      }
    });
  });
}

/* Comprueba la sintaxis con CPython sin ejecutar nada. Si Python está ocupado o aún no cargó, devuelve undefined
   (quien lo usa para marcar errores al escribir lo intentará en la próxima pausa). */
let ocupado = 0, idCompila = 0;
function compilar(codigo) {
  if (ocupado || !reserva) return Promise.resolve(undefined);
  const h = reserva;
  return h.listo.then(() => new Promise(resolve => {
    if (ocupado || reserva !== h) return resolve(undefined);
    const id = ++idCompila;
    const reloj = setTimeout(() => { q(); resolve(undefined); }, 3000);
    const q = escucha(h.w, m => { if (m.tipo === 'compilado' && m.id === id) { clearTimeout(reloj); q(); resolve(m.error ? Diag.explica(m.error) : null); } });
    h.w.postMessage({ tipo: 'compilar', codigo: String(codigo), id });
  }), () => undefined);
}

/* Ejecuta con datos y devuelve { salida, error } (como Motor.correr, pero async y con CPython). */
async function correr(codigo, entradas) {
  const r = await ejecutarConDatos(codigo, entradas || []);
  return { salida: r.eventos.filter(e => e.t === 'out').map(e => e.s).join(''), error: r.error, eventos: r.eventos };
}
/* Mismo criterio que Dojo.compruebaEjercicio (contenido.js): las últimas líneas de la salida deben coincidir con las
   esperadas (se aceptan los textos de input() delante). Devuelve null si Python no se pudo cargar. */
const limpia = s => String(s).split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
let ultimaCorreccion = null;

/* La pantalla de Retos registra la práctica justo después de mostrar esta corrección. Conserva su veredicto
   durante ese turno, ligado al programa preparado y a las pruebas exactas de la tarea. */
function tomaCorreccionPractica(codigo, pruebas) {
  if (!ultimaCorreccion || ultimaCorreccion.codigo !== codigo || ultimaCorreccion.pruebas !== pruebas) return undefined;
  const { ok } = ultimaCorreccion;
  ultimaCorreccion = null;
  return ok;
}

async function compruebaPruebas(codigo, pruebas) {
  const res = [];
  for (const pr of pruebas) {
    const r = await correr(codigo, pr.entradas);
    if (r.error && r.error.clase === 'CargaFallida') return null;
    const out = limpia(r.salida);
    const esp = pr.salida.split('\n'), ult = out.split('\n').slice(-esp.length);
    const coincide = (a, e) => { a = a.trim(); e = e.trim(); return a === e || (a.endsWith(e) && /[\s:?¿]/.test(a[a.length - e.length - 1] || '')); };
    res.push({ ok: !r.error && ult.length === esp.length && esp.every((e, k) => coincide(ult[k], e)), entradas: pr.entradas, esperado: pr.salida, salida: out, error: r.error });
  }
  const correccion = { codigo, pruebas, ok: res.every(r => r.ok) };
  ultimaCorreccion = correccion;
  setTimeout(() => { if (ultimaCorreccion === correccion) ultimaCorreccion = null; }, 0);
  return res;
}

const PythonLab = { ejecutar, ejecutarConDatos, correr, compruebaPruebas, tomaCorreccionPractica, compilar, precargar, get info() { return info; } };
if (enNode) module.exports = PythonLab; else raiz.PythonLab = PythonLab;
})(typeof window !== 'undefined' ? window : globalThis);
