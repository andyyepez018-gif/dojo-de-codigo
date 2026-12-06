/* Núcleo del Dojo: la lógica sin pantalla (progreso, puntos y rangos, repaso espaciado, racha, inglés, recomendaciones).
   No toca el DOM, así que se prueba igual en Node que en el navegador. */
(function (raiz) {
'use strict';
const VERSION = '2.1.0';
const LANGS = ['ps', 'py', 'cpp'];
const FORMATOS_CODIGO = ['salida', 'cambiadas', 'completa', 'hueco', 'error', 'traducir', 'ordenar'];
const Escritos = raiz.Escribir || (typeof module !== 'undefined' && module.exports && typeof require === 'function' ? require('./escribir.js') : null);
const cacheNode = new Map();
function catalogo(nombre, archivo) {
  if (raiz[nombre]) return raiz[nombre];
  if (typeof module === 'undefined' || !module.exports || typeof require !== 'function') return null;
  if (cacheNode.has(nombre)) return cacheNode.get(nombre);
  try { cacheNode.set(nombre, require(archivo)); } catch (e) {
    if (e.code !== 'MODULE_NOT_FOUND' || !e.message.startsWith(`Cannot find module '${archivo}'`)) throw e;
    cacheNode.set(nombre, null);
  }
  return cacheNode.get(nombre);
}
const bancos = () => ({ A: catalogo('Avanzado', './avanzado.js'), W: catalogo('Web', './web.js') });
const REGLA = 'Si tengo un rato muerto (una espera, una fila, una pausa), entonces abro el Dojo y hago unos retos.';
const INTERVALOS = [0, 1, 3, 7, 16, 35];   // días hasta el siguiente repaso según la caja (0 = fallado)

/* El rango aprobado se conserva. Para ascender hacen falta puntos de las tres áreas,
   dominio de los contenidos, un proyecto terminado y un examen sin fallos. */
// Nombres, umbrales y alcance histórico usados exclusivamente por la migración.
const ESCALERA_V3 = [
  ['Aprendiz', 0],
  ['Estudiante de código', 300, 2, 1, 1, 12],
  ['Pasante', 1000, 3, 2, 1, 14],
  ['Programador junior', 2200, 4, 3, 2, 16],
  ['Programador', 4000, 5, 4, 2, 18],
  ['Programador senior', 6500, 6, 6, 3, 20],
  ['Ingeniero de software', 10000, 7, 7, 3, 22],
  ['Ingeniero senior', 15000, 8, 9, 4, 25],
  ['Arquitecto de software', 22000, 9, 10, 5, 28],
  ['Ingeniero de élite', 30000, 10, 14, 8, 36]
].map(([n, min, temas, unidades, bloques, preguntas]) => ({ n, min, examen: preguntas ? { temas, unidades, bloques, preguntas } : null }));
const afirma = (texto, ...verifica) => ({ texto, verifica });
// En cada receta: técnica nueva, técnica acumulada, inglés y habla.
const PLANES = [
  null,
  [['e', 'b', 'b', 'b', 'b', 'b'], [], 3, 3],
  [['e', 'b', 'b', 'b'], ['b', 'b', 'b', 'b'], 4, 3],
  [['e', 'b', 'b', 'b', 'b'], ['e', 'b', 'b', 'b', 'b'], 5, 4],
  [['e', 'b', 'b', 'b', 'b', 'b', 'b'], ['e', 'b', 'b', 'b', 'b', 'b', 'b'], 6, 3],
  [['t6', 'l6', 'l6', 'l6'], ['e', 'b', 'b', 'b'], 4, 3],
  [['t7', 'l7', 'l7', 'l7'], ['t6', 'l6', 'b', 'b'], 4, 3],
  [['w:html', 'w:css', 'w:js'], ['l6', 't7', 'b'], 4, 3],
  [['w:php', 'w:php', 'q:php'], ['w:js', 'l7', 'b'], 4, 3],
  [['w:js', 'w:php', 'ti', 'li'], ['w:html', 'w:css', 'l6', 'b'], 5, 4],
  [['r', 'r', 'r', 'r', 'r', 'r'], ['w:php', 'q:js', 'l6', 'l7', 'b', 'b'], 4, 3],
  [['d', 'd', 'd', 'd', 'd', 'd'], ['r', 'r', 'w:js', 'q:php', 'l7', 'b'], 4, 4],
  [['a', 'a', 'a'], ['d', 'r', 'w:php'], 4, 4]
];
// Las API indexan desde cero. Los números de rango de Avanzado son ordinales.
const RANGOS = [
  { n: 'Aprendiz', min: 0, lema: 'Empiezas la ruta.', sabe: [] },
  rango('Iniciado', 450, [3, 1, 1], 12, 2, 'Calculas con variables en programas cortos.',
    afirma('Resuelve problemas de salida, variables y operaciones.', 'temas', 'proyecto'),
    afirma('Interpreta presentaciones y vocabulario básico de código.', 'unidades', 'bloques')),
  rango('Estudiante de código', 1400, [5, 3, 2], 16, 4, 'Procesas entradas y eliges entre alternativas.',
    afirma('Implementa entrada de datos y decisiones con casos comprobados.', 'temas', 'proyecto'),
    afirma('Interpreta números, símbolos, instrucciones de teclado y vocabulario de depuración.', 'unidades', 'bloques')),
  rango('Programador en formación', 3000, [7, 5, 3], 20, 6, 'Construyes programas con bucles.',
    afirma('Implementa bucles condicionales y contados.', 'temas', 'proyecto'),
    afirma('Interpreta palabras y verbos del código y situaciones de trabajo con código.', 'unidades', 'bloques')),
  rango('Programador principiante', 5400, [10, 6, 3], 24, 9, 'Terminas el primer curso con un analizador de texto.',
    afirma('Resuelve ejercicios con listas, funciones y cadenas y completa el analizador guiado.', 'temas', 'proyecto'),
    afirma('Interpreta y compone frases sobre lo que hace el código.', 'unidades')),
  rango('Programador intermedio', 9000, [10, 7, 3], 27, null, 'Pones en práctica colecciones, validación y referencias en Python y C++.',
    afirma('Resuelve y lee tareas de colecciones, validación, funciones, registros y referencias del banco intermedio.', 'av:6')),
  rango('Programador avanzado', 13800, [10, 8, 4], 29, null, 'Resuelves tareas de objetos, recursión y búsqueda.',
    afirma('Implementa y lee soluciones con clases, invariantes, recursión y búsqueda de frontera en los lenguajes probados.', 'av:7')),
  rango('Desarrollador frontend', 19900, [10, 9, 4], 33, null, 'Construyes un portafolio adaptable y una lista persistente.',
    afirma('Resuelve ejercicios de HTML, CSS y JavaScript y completa ambos proyectos frontend guiados.', 'web:html', 'web:css', 'web:js', 'web:perfil', 'web:tareas')),
  rango('Desarrollador full-stack', 27900, [10, 10, 5], 35, null, 'Conectas formularios y vistas con PHP.',
    afirma('Valida y procesa entradas de formularios y construye las vistas de los proyectos PHP guiados.', 'web:php', 'web:contacto', 'web:blog')),
  rango('Ingeniero de software', 37900, [10, 13, 6], 39, null, 'Integras interfaz, lógica de servidor y validación en proyectos comprobados.',
    afirma('Completa el blog y el formulario guiados, el trabajo de integración frontend y casos avanzados de Python y C++.', 'web:blog', 'web:contacto', 'web:tareas', 'integracion:10'),
    afirma('Interpreta inglés de equipo, documentación y revisión, y vocabulario de producción.', 'unidades', 'bloques')),
  rango('Programador senior', 50400, [10, 13, 6], 39, null, 'Corriges y revisas código existente con pruebas.',
    afirma('Corrige proyectos ajenos, identifica hallazgos reproducibles, escribe pruebas que detectan variantes defectuosas y refactoriza conservando el comportamiento.', 'mant', 'revision', 'tests', 'refactor')),
  rango('Arquitecto de software', 64900, [10, 13, 7], 41, null, 'Diseñas sistemas modulares a partir de especificaciones.',
    afirma('Construye sistemas con módulos, modelos y contratos verificados y distingue decisiones justificadas por restricciones del problema.', 'diseno', 'decisiones', 'bloques')),
  rango('Ingeniero de élite', 82400, [10, 14, 8], 43, null, 'Resuelves problemas algorítmicos y mantienes lo aprendido.',
    afirma('Resuelve problemas con casos exigentes e integra una interfaz y una API PHP a partir de una especificación.', 'algoritmos', 'fullstack'),
    afirma('Recuerda código, inglés y habla en repasos separados en el tiempo e interpreta preguntas de entrevista del curso.', 'retencion', 'unidades', 'bloques'))
];
function rango(n, min, [temas, unidades, bloques], totalE2, proyectoId, lema, ...sabe) {
  return { n, min, lema, sabe, proyectoId, examen: { temas, unidades, bloques, preguntas: totalE2, nota: 1 } };
}
const E2_PREGUNTAS = RANGOS.map(r => r.examen?.preguntas || 0);
for (let k = 1; k < PLANES.length; k++) {
  const [nuevas, previas, ingles, habla] = PLANES[k];
  RANGOS[k].examen.preguntas = nuevas.length + previas.length + ingles + habla;
}
const CURSO_WEB = { html: 8, css: 8, js: 8, php: 9 };
const ARCHIVOS_AV = {
  tarea: 'tareas', lectura: 'lectura', mantenimiento: 'mantenimiento', revision: 'revision',
  tests: 'escribirPruebas', refactor: 'refactorizacion', diseno: 'diseno', algoritmo: 'algoritmos',
  decisiones: 'cuestionario', integracion: 'integracion'
};
/* Cuánto vale cada cosa. El combo queda como indicador de práctica. */
const PUNTOS = {
  reto: 10, retoFallo: -5, comboMax: 0, meta: 0, cinturon: 100, ejercicio: 50, html: 30, focoMin: 0,
  ingles: 8, inglesFallo: -4, habla: 12, hablaCasi: 0, hablaFallo: -2, metaIngles: 0, conversa: 40, conversaOtra: 0, unidad: 100,
  examen: 150, repasoBien: 0, repasoFallo: 0,
  ejercicioFallo: -5, conversaFallo: -2, jerga: 8, jergaFallo: -4,   // también restan el laboratorio, las conversaciones y la jerga
  completa: 10, escribe: 15, paso: 40, proyecto: 100,
  webEjercicio: [35, 50, 70, 95, 125], webPaso: 40, webProyecto: 100,
  practicaDiaria: { codigo: 100, ingles: 85, habla: 65 }, practicaRepetida: 0.9,
  logros: { tarea: 90, lectura: 12, mantenimiento: 120, revision: 20, tests: 110,
    refactor: 110, diseno: 180, decisiones: 15, algoritmo: 150, integracion: 220 }
};
const PASOS_PROYECTO = 3;
const MUESTRAS_DOMINIO = 8;
/* Puntos por partes: los puntos que separan un rango del siguiente se reparten entre código (40 %),
   inglés (35 %) y habla de programador (25 %). Cada parte da
   su porción y ahí se para: para llegar al examen hay que llenar las tres. d.tramo guarda lo que lleva cada
   parte en el tramo actual. Siempre se cumple:
   d.puntos = mínimo del rango aprobado + código + inglés + habla. En el último rango no hay tope. */
const AREAS = ['codigo', 'ingles', 'habla'];
const REPARTO = { codigo: 0.4, ingles: 0.35, habla: 0.25 };
const NOMBRE_AREA = { codigo: 'Código', ingles: 'Inglés', habla: 'Habla de programador' };
function topes(k) {
  const G = RANGOS[k].min - RANGOS[k - 1].min, c = Math.round(G * REPARTO.codigo), i = Math.round(G * REPARTO.ingles);
  return { codigo: c, ingles: i, habla: G - c - i };
}
/* Reparte n puntos entre las tres partes según el reparto, sin pasar de los topes */
function reparte(n, T) {
  const c = Math.round(n * REPARTO.codigo), i = Math.round(n * REPARTO.ingles), x = { codigo: c, ingles: i, habla: n - c - i };
  if (T) for (const a of AREAS) x[a] = Math.min(x[a], T[a]);
  return x;
}
/* El tramo hacia el rango siguiente; se crea o se repara si no cuadra con los puntos */
function tramoDe(d) {
  const k = d.rangoMax + 1; if (!RANGOS[k]) { d.tramo = null; return null; }
  const base = RANGOS[k - 1].min, T = topes(k), t = d.tramo;
  const ok = t && t.k === k && AREAS.every(a => Number.isInteger(t[a]) && t[a] >= 0 && t[a] <= T[a]) && base + AREAS.reduce((s, a) => s + t[a], 0) === d.puntos;
  if (!ok) {
    // progreso de antes de los topes (o datos que no cuadran): lo que pasa del rango aprobado se reparte entre las partes
    const extra = Math.max(0, Math.min(d.puntos - base, RANGOS[k].min - base)), x = reparte(extra, T);
    d.tramo = { k, codigo: x.codigo, ingles: x.ingles, habla: x.habla };
    d.puntos = Math.max(0, base + AREAS.reduce((s, a) => s + d.tramo[a], 0));
  }
  return d.tramo;
}
/* Los puntos que el proyecto del rango tiene guardados dentro de la parte de código (para que siempre quepan) */
function reservaProyecto(d, k) {
  if (!RANGOS[k].proyectoId) return 0;
  const hechos = d.proyectos[k] || 0; if (hechos >= PASOS_PROYECTO) return 0;
  const pendiente = (PASOS_PROYECTO - hechos) * PUNTOS.paso + PUNTOS.proyecto;
  return Math.min(pendiente, Math.round(topes(k).codigo / 2));
}
/* Cómo va cada parte en el tramo actual: { codigo: { tiene, tope, lleno }, … } */
function estadoAreas(d) {
  const t = tramoDe(d); if (!t) return null;
  const T = topes(t.k), out = {};
  for (const a of AREAS) out[a] = { tiene: t[a], tope: T[a], lleno: t[a] >= T[a], nombre: NOMBRE_AREA[a] };
  out.codigo.reserva = reservaProyecto(d, t.k);   // lo que solo puede dar el proyecto
  return out;
}
/* La multa se calcula sobre el tramo que se está cursando. */
const multaExamen = k => Math.max(20, Math.round((RANGOS[k].min - RANGOS[k - 1].min) * 0.05));

const hoyClave = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const sumaDias = (clave, n) => { const d = new Date(clave + 'T12:00:00'); d.setDate(d.getDate() + n); return hoyClave(d); };
const diasAtras = n => sumaDias(hoyClave(), -n);
const esFecha = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const entero = (x, min = 0, max = 1e9) => { x = Math.round(Number(x)); return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : min; };

function NUEVO() {
  return {
    v: 4, niveles: normalizaNiveles(), actualizado: 0, estudio: {}, perfil: {}, puntos: 0, rangoMax: 0, combo: 0, dias: {}, temas: {}, ejercicios: {}, tarjetas: {}, html: {}, bienvenida: false,
    ingles: { unidades: {}, tarjetas: {} }, jerga: { bloques: {}, tarjetas: {} }, examenes: { legado: 0, historial: [], repaso: [] }, escritos: {}, proyectos: {},
    premios: {}, web: { hechos: {}, pasos: {}, evaluaciones: {} }, logros: {}, retencion: {}, practica: null,
    porLang: { ps: { retos: 0, aciertos: 0 }, py: { retos: 0, aciertos: 0 }, cpp: { retos: 0, aciertos: 0 } },
    ajustes: { meta: 20, metaIngles: 10, foco: 25, lang: 'mezcla', tema: 'auto', aspecto: 'sistema', temaCodigo: 'dojo', vibrar: true, voz: 1 },
    plan: { checks: {}, regla: REGLA }
  };
}
const elige = (v, opciones, def) => (opciones.includes(v) ? v : def);

const tarjetaLimpia = (x, hoy) => ({ caja: entero(x.caja, 0, 5), vence: esFecha(x.vence) ? x.vence : hoy, aciertos: entero(x.aciertos), fallos: entero(x.fallos), visto: esFecha(x.visto) ? x.visto : hoy });
const ultimosLimpios = x => (Array.isArray(x) ? x : []).slice(-10).map(v => (v ? 1 : 0));
const claveValida = x => typeof x === 'string' && /^[a-z0-9][a-z0-9:_|.-]{0,159}$/.test(x);
const propias = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const tareaValida = id => typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id) && !!Escritos && propias(Escritos.porId, id);
const mapaLimpio = (o, valido) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => k.includes(':') && claveValida(k) && valido(v)));
function preguntaRepasoValida(q, D, I, J) {
  const s = q?.spec;
  if (!s || typeof s !== 'object') return false;
  if (['lectura', 'escribe-av', 'web', 'test', 'algoritmo'].includes(q.area)) {
    const { A, W } = bancos();
    if (q.area === 'web') return !!W?.ejercicios.some(x => x.id === s.ejercicio);
    if (q.area === 'test') {
      if (s.fuente === 'revision') return A?.revisionExamen ? A.revisionExamen.some(x => x.id === s.id) : claveValida(s.id);
      if (s.fuente === 'diseno') return A ? !!itemAv(A, 'decisiones', s.id) : claveValida(s.id);
      return s.fuente === 'web-eval' && Object.values(W?.evaluaciones || {}).some(lista => lista.some(x => x.id === s.id));
    }
    const id = q.area === 'escribe-av' ? s.tarea : s.id;
    const item = itemAv(A, q.area === 'escribe-av' ? 'tarea' : q.area, id);
    const langs = A ? lenguajesAv(item) : ['py', 'cpp', 'js'];
    return claveValida(id) && langs.includes(s.lang) && (q.area !== 'lectura' || Number.isFinite(s.seed));
  }
  if (!Number.isFinite(s.seed)) return false;
  if (q.area === 'codigo') return propias(D.porId, s.tpl) && LANGS.includes(s.lang);
  if (q.area === 'escribe') return tareaValida(s.tarea) && LANGS.includes(s.lang);
  if (q.area === 'ingles') return !I || propias(I.porId, s.unidad);
  return q.area === 'habla' && (!J || propias(J.porId, s.bloque));
}
function progLimpio(x) {
  const ultimos = ultimosLimpios(x.ultimos);
  const claves = Array.isArray(x.claves) && x.claves.length === ultimos.length
    ? x.claves.map(k => claveValida(k) ? k : null) : ultimos.map(() => null);
  const unicas = new Set();
  const p = { ultimos: [], claves: [], intentos: entero(x.intentos), aciertos: entero(x.aciertos, 0, entero(x.intentos)) };
  for (let i = claves.length - 1; i >= 0; i--) {
    const k = claves[i]; if (k && unicas.has(k)) continue;
    if (k) unicas.add(k);
    p.claves.unshift(k); p.ultimos.unshift(ultimos[i]);
  }
  return p;
}
function recortaHistorial({ historial, legado }) {
  // Conserva la cadena de ascensos, aunque haya más de 30 suspensos.
  if (historial.length <= 30) return;
  const ascenso = x => x.aprobado && x.rango > legado;
  let descarta = historial.length - 30;
  const queda = historial.filter(x => ascenso(x) || descarta-- <= 0);
  historial.splice(0, historial.length, ...queda);
}

function itemAv(A, tipo, id) {
  if (!propias(ARCHIVOS_AV, tipo)) return null;
  const banco = A?.[ARCHIVOS_AV[tipo]];
  return Array.isArray(banco) ? banco.find(x => x.id === id) : banco?.id === id ? banco : null;
}
const fechasRetencion = { espera: 14, vigencia: 90, muestras: 10, nota: 0.9 };
const aprendizajeWeb = (W, lang) => W?.ejercicios.filter(x => x.lang === lang) || [];

function recuperaEscalera(d, n, ex) {
  const valida = k => Number.isInteger(k) && k >= 0 && k < ESCALERA_V3.length;
  // Un rango adquirido por puntos antes de los exámenes se muestra en el aviso, pero no certifica temario.
  const estimado = ESCALERA_V3.reduce((i, r, k) => r.min <= n.puntos ? k : i, 0);
  let visible = valida(d.rangoMax) && ex ? d.rangoMax : estimado;
  if (d.v === 3) visible = valida(ex?.legado) ? ex.legado : 0;
  const orden = Array.isArray(ex?.historial) ? ex.historial : [];
  // Los aprobados de v3 habilitan el temario declarado; aprobar con nota parcial no acredita cobertura completa.
  let comprobado = 0;
  const acreditados = new Set();
  for (const x of orden) {
    if (!valida(x?.rango) || !x.rango || x.aprobado !== true || x.abandonado || !esFecha(x.dia) ||
        x.total !== ESCALERA_V3[x.rango].examen.preguntas || x.bien !== x.total) continue;
    if (d.v === 3 && x.rango === visible + 1) visible++;
    if (x.rango <= visible) { comprobado = Math.max(comprobado, x.rango); acreditados.add(x); }
  }
  n.examenes.legado = rangoPorCobertura(comprobado, k => d.proyectos?.[RANGOS[k].proyectoId]);
  n.rangoMax = n.examenes.legado;
  n.avisoEscalera = { de: ESCALERA_V3[visible].n, a: RANGOS[n.rangoMax].n };
  n.puntosEscaleraAnterior = n.puntos;
  n.puntos = RANGOS[n.rangoMax].min + Math.max(0, n.puntos - ESCALERA_V3[visible].min);
  n.examenes.anteriores = orden.filter(x => valida(x?.rango) && x.rango && esFecha(x.dia))
    .slice(-30).map(x => limpiaAnterior(x, acreditados.has(x)));
}
function rangoPorCobertura(comprobado, pasos) {
  const cobertura = ESCALERA_V3[comprobado].examen;
  let rango = 0;
  for (let k = 1; k <= 4 && cobertura; k++) {
    const { examen } = RANGOS[k];
    if (!['temas', 'unidades', 'bloques'].every(a => cobertura[a] >= examen[a]) ||
        pasos(k) !== PASOS_PROYECTO) break;
    rango = k;
  }
  return rango;
}
function limpiaIntento(x, aprobado) {
  const total = entero(x.total, 1, 100);
  return { dia: x.dia, rango: x.rango, bien: entero(x.bien, 0, total), total, aprobado, abandonado: x.abandonado === true };
}
function limpiaAnterior(x, acredita) {
  const aprobado = x.aprobado === true && !x.abandonado && Number.isInteger(x.bien) && Number.isInteger(x.total) &&
    x.bien > 0 && x.bien <= x.total && x.total <= 100;
  const limpio = limpiaIntento(x, aprobado);
  return { ...limpio, acredita: acredita && aprobado && x.total === ESCALERA_V3[x.rango].examen.preguntas && x.bien === x.total };
}
const fechaPasada = (x, hoy) => esFecha(x) && x <= hoy && sumaDias(x, 0) === x;
const diasPermitidos = (q, hoy) => fechaPasada(q?.dia, hoy) && fechaPasada(q.anterior, hoy) &&
  q.anterior <= sumaDias(q.dia, -fechasRetencion.espera) && typeof q.ok === 'boolean';
const lenguajesAv = item => item?.langs || (item?.lang ? [item.lang] : []);
function limpiaEvidencias(n, d, D, I, J, hoy) {
  const { A, W } = bancos();
  for (const x of W?.ejercicios || []) {
    const f = d.web?.hechos?.[x.id];
    if (d.v === 4 && fechaPasada(f, hoy)) n.web.hechos[x.id] = f;
    else if (d.v === 3 && d.web?.['web:' + x.id] === true) n.web.hechos[x.id] = hoy;
  }
  for (const p of W?.proyectos || []) {
    const pasos = d.web?.pasos?.[p.id];
    const hechos = [];
    for (const [i, s] of p.pasos.entries()) {
      if (!(d.v === 4 && Array.isArray(pasos) && pasos[i] === s.id) &&
          !(d.v === 3 && d.web?.['web:' + s.id] === true)) break;
      hechos.push(s.id);
    }
    if (hechos.length) n.web.pasos[p.id] = hechos;
    const f = d.web?.hechos?.[p.id];
    if (hechos.length === p.pasos.length && d.v === 4 && fechaPasada(f, hoy)) n.web.hechos[p.id] = f;
    if (hechos.length === p.pasos.length && d.v === 3 && d.web?.['web:' + p.id] === true) n.web.hechos[p.id] = hoy;
  }
  if (d.v !== 4) return;
  for (const lang of Object.keys(W?.evaluaciones || {})) {
    const nota = d.web?.evaluaciones?.[lang], total = W.evaluaciones[lang].length;
    if (Number.isFinite(nota) && nota >= 0 && nota <= 1 && Math.abs(nota * total - Math.round(nota * total)) < 1e-9) n.web.evaluaciones[lang] = nota;
  }
  for (const [clave, x] of Object.entries(d.logros || {})) {
    const [tipo, id, extra] = clave.split(':');
    if (extra || clave !== tipo + ':' + id || !claveValida(id) || !propias(ARCHIVOS_AV, tipo) ||
        !fechaPasada(x?.dia, hoy) || !Array.isArray(x.langs)) continue;
    const item = itemAv(A, tipo, id);
    if (A && !item) continue;
    const previstos = A ? lenguajesAv(item) : ['py', 'cpp', 'js', 'php', 'python'];
    const langs = previstos.filter(lang => x.langs.includes(lang));
    if (!A || !previstos.length || langs.length) n.logros[clave] = { dia: x.dia, langs };
  }
  const valida = {
    codigo: id => { const [tpl, lang] = id.split('|'); return id === tpl + '|' + lang && propias(D.porId, tpl) && D.langsDe(D.porId[tpl]).includes(lang); },
    ingles: id => I && itemDe(id.split(':')[0], id, I), habla: id => J && itemDe(id.split(':')[0], id, J)
  };
  for (const area of AREAS) {
    const items = Object.entries(d.retencion?.[area] || {}).filter(([id, q]) => valida[area](id) && diasPermitidos(q, hoy))
      .sort(([, x], [, y]) => x.dia.localeCompare(y.dia)).slice(-fechasRetencion.muestras);
    if (items.length) n.retencion[area] = Object.fromEntries(items.map(([id, { anterior, dia, ok }]) => [id, { anterior, dia, ok }]));
  }
}

/* Devuelve un progreso limpio a partir de cualquier cosa guardada (versiones 1 a 3, un código
   pegado o datos dañados). Lo que no se reconoce se descarta; nada puede romper la app.
   I (el curso de inglés) es opcional: sin él, el progreso de inglés se conserva solo si tiene buena forma. */
/* Estudio (capítulos leídos, programas guiados, capítulos personalizados, notas de evaluaciones web): solo
   para recordarlo en la cuenta; no da puntos ni cuenta para el rango. Se valida la forma y el tamaño. */
function limpiaEstudio(e) {
  const out = {};
  if (!e || typeof e !== 'object' || Array.isArray(e)) return out;
  for (const [k, v] of Object.entries(e).slice(0, 200)) {
    if (!/^[\w-]{1,60}$/.test(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) { out[k] = v; continue; }
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const o = {};
    for (const [a, b] of Object.entries(v).slice(0, 500)) if (/^[\w-]{1,80}$/.test(a) && (b === true || (typeof b === 'number' && Number.isFinite(b)) || (typeof b === 'string' && b.length <= 40))) o[a] = b;
    out[k] = o;
  }
  return out;
}
/* Perfil: nombre para mostrar, una frase y la foto (una imagen pequeña JPEG/PNG/WebP en base64, ≤ 120 KB).
   Cualquier otra cosa se descarta: la foto se pinta en un <img> y no puede llevar código. */
const FOTO_OK = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
function limpiaPerfil(x) {
  const out = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  const texto = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
  const nombre = texto(x.nombre, 40), bio = texto(x.bio, 160);
  if (nombre) out.nombre = nombre;
  if (bio) out.bio = bio;
  if (typeof x.foto === 'string' && x.foto.length <= 160000 && FOTO_OK.test(x.foto)) out.foto = x.foto;
  return out;
}
function normaliza(d, D, I, J) {
  if (D && I && J) CONT = { D, I, J };   // para comprobar lo que hay que dominar antes de cada examen
  const n = NUEVO(); if (!d || typeof d !== 'object' || Array.isArray(d)) { tramoDe(n); return n; }
  const hoy = hoyClave();
  n.niveles = normalizaNiveles(d.niveles);
  n.actualizado = entero(d.actualizado, 0, 1e15); n.puntos = entero(d.puntos);
  n.estudio = limpiaEstudio(d.estudio);
  n.perfil = limpiaPerfil(d.perfil);
  const ex = d.examenes && typeof d.examenes === 'object' && !Array.isArray(d.examenes) ? d.examenes : null;
  const rangoValido = k => Number.isInteger(k) && k >= 0 && k < RANGOS.length;
  if ([1, 2, 3].includes(d.v)) recuperaEscalera(d, n, ex);
  if (d.v === 4 && ex) {
    if (Array.isArray(ex.anteriores)) n.examenes.anteriores = ex.anteriores.filter(x =>
      Number.isInteger(x?.rango) && !!ESCALERA_V3[x.rango]?.examen && esFecha(x.dia)).slice(-30)
      .map(x => limpiaAnterior(x, x.acredita === true));
    const confirmado = (n.examenes.anteriores || []).reduce((k, x) =>
      x.acredita ? Math.max(k, x.rango) : k, 0);
    const maxLegado = rangoPorCobertura(confirmado, k => d.proyectos?.[k]);
    n.examenes.legado = Number.isInteger(ex.legado) && ex.legado >= 0 ? Math.min(ex.legado, maxLegado) : 0;
    n.rangoMax = n.examenes.legado;
    if (typeof d.avisoEscalera?.de === 'string' && ESCALERA_V3.some(r => r.n === d.avisoEscalera.de) &&
        d.avisoEscalera.a === RANGOS[n.examenes.legado].n) n.avisoEscalera = { de: d.avisoEscalera.de, a: d.avisoEscalera.a };
    if (Number.isFinite(d.puntosEscaleraAnterior)) n.puntosEscaleraAnterior = entero(d.puntosEscaleraAnterior);
  }
  n.combo = entero(d.combo, 0, 1e6);
  if (d.v === 4 && ex) {
    if (Array.isArray(ex.historial)) for (const x of ex.historial) {
      if (!x || !esFecha(x.dia) || !rangoValido(x.rango) || !x.rango) continue;
      const total = entero(x.total, 1, 100), bien = entero(x.bien, 0, total), abandonado = x.abandonado === true;
      const notaValida = x.rango <= n.examenes.legado ? x.bien === bien && bien > 0 && x.total === total
        : x.bien === total && (x.total === RANGOS[x.rango].examen.preguntas || x.total === E2_PREGUNTAS[x.rango]);
      const aprobado = x.aprobado === true && !abandonado && notaValida;
      if (aprobado && x.rango === n.rangoMax + 1) n.rangoMax++;
      else if (aprobado && x.rango > n.examenes.legado) continue;
      n.examenes.historial.push({ dia: x.dia, rango: x.rango, bien, total, aprobado, abandonado });
    }
    recortaHistorial(n.examenes);
    if (Array.isArray(ex.repaso)) n.examenes.repaso = ex.repaso.filter(x => preguntaRepasoValida(x, D, I, J))
      .slice(0, 40).map(x => ({ area: x.area, spec: JSON.parse(JSON.stringify(x.spec)) }));
  }
  // los días de antes de los puntos no los tienen: cuentan 0 (no el mínimo permitido)
  if (d.dias && typeof d.dias === 'object') for (const k of Object.keys(d.dias)) {
    if (!esFecha(k)) continue; const x = d.dias[k] || {};
    const retos = entero(x.retos), ingles = entero(x.ingles);
    const jerga = entero(x.jerga);
    n.dias[k] = { retos, aciertos: entero(x.aciertos, 0, retos), foco: entero(x.foco, 0, 1440), esperas: entero(x.esperas), perdidas: entero(x.perdidas), segEspera: entero(x.segEspera),
      puntos: Number.isFinite(Number(x.puntos)) ? entero(x.puntos, -1e9) : 0, ingles, inglesOk: entero(x.inglesOk, 0, ingles), jerga, jergaOk: entero(x.jergaOk, 0, jerga) };
  }
  for (const t of D.temas) {
    const x = d.temas && d.temas[t.id]; if (!x || typeof x !== 'object') continue;
    n.temas[t.id] = progLimpio(x);
    if (x.ejercicio && typeof x.ejercicio === 'object') {   // versión 1: un solo ejercicio por tema
      const e = n.ejercicios[t.id + '-1'] || (n.ejercicios[t.id + '-1'] = {});
      for (const l of LANGS) if (x.ejercicio[l] === true) e[l] = true;
    }
  }
  if (d.ejercicios && typeof d.ejercicios === 'object') for (const k of Object.keys(d.ejercicios)) {
    if (!D.ejercicioPorId(k)) continue; const x = d.ejercicios[k] || {};
    const e = n.ejercicios[k] || (n.ejercicios[k] = {}); for (const l of LANGS) if (x[l] === true) e[l] = true;
  }
  if (d.tarjetas && typeof d.tarjetas === 'object') for (const k of Object.keys(d.tarjetas)) {
    const [tpl, lang] = k.split('|'); if (k !== tpl + '|' + lang || !propias(D.porId, tpl) || !LANGS.includes(lang)) continue; const x = d.tarjetas[k] || {};
    n.tarjetas[k] = tarjetaLimpia(x, hoy);
  }
  if (Array.isArray(d.repaso)) for (const r of d.repaso) {   // versión 1: cola de fallos
    if (!r || !propias(D.porId, r.tpl) || !LANGS.includes(r.lang)) continue; const k = r.tpl + '|' + r.lang;
    if (!n.tarjetas[k]) n.tarjetas[k] = { caja: 0, vence: hoy, aciertos: 0, fallos: 1, visto: esFecha(r.dia) ? r.dia : sumaDias(hoy, -1) };
  }
  for (const l of LANGS) { const x = (d.porLang && d.porLang[l]) || {}; const retos = entero(x.retos); n.porLang[l] = { retos, aciertos: entero(x.aciertos, 0, retos) }; }
  for (const x of D.html) if (d.html && d.html[x.id] === true) n.html[x.id] = true;
  const ing = d.ingles && typeof d.ingles === 'object' ? d.ingles : {};
  const unidadValida = id => (I ? propias(I.porId, id) : /^u\d{1,2}$/.test(id)), itemValido = k => (I ? itemDe(k.split(':')[0], k, I) : /^u\d{1,2}:[a-z0-9-]{1,30}$/.test(k));
  if (ing.unidades && typeof ing.unidades === 'object') for (const k of Object.keys(ing.unidades)) {
    const x = ing.unidades[k]; if (!unidadValida(k) || !x || typeof x !== 'object') continue;
    n.ingles.unidades[k] = { ...progLimpio(x), conversa: entero(x.conversa) };
  }
  if (ing.tarjetas && typeof ing.tarjetas === 'object') for (const k of Object.keys(ing.tarjetas)) {
    const x = ing.tarjetas[k]; if (itemValido(k) && x && typeof x === 'object') n.ingles.tarjetas[k] = tarjetaLimpia(x, hoy);
  }
  if (d.escritos && typeof d.escritos === 'object') for (const k of Object.keys(d.escritos)) {
    const x = d.escritos[k]; if (tareaValida(k) && x && typeof x === 'object') n.escritos[k] = { aciertos: entero(x.aciertos), fallos: entero(x.fallos) };
  }
  for (let k = 1; k <= 4; k++) {
    const origen = d.v === 4 ? k : RANGOS[k].proyectoId;
    if (propias(d.proyectos || {}, origen)) n.proyectos[k] = entero(d.proyectos[origen], 0, PASOS_PROYECTO);
  }
  const proyectosAnteriores = d.v === 4 ? d.proyectosAnteriores : d.proyectos;
  if ([1, 2, 3, 4].includes(d.v) && proyectosAnteriores) {
    n.proyectosAnteriores = Object.fromEntries(Object.entries(proyectosAnteriores)
      .filter(([k]) => /^[1-9]$/.test(k)).map(([k, v]) => [k, entero(v, 0, PASOS_PROYECTO)]));
  }
  const jg = d.jerga && typeof d.jerga === 'object' ? d.jerga : {};
  if (jg.bloques && typeof jg.bloques === 'object') for (const k of Object.keys(jg.bloques)) {
    const x = jg.bloques[k]; if (!(J ? propias(J.porId, k) : /^b\d$/.test(k)) || !x || typeof x !== 'object') continue;
    n.jerga.bloques[k] = progLimpio(x);
  }
  if (jg.tarjetas && typeof jg.tarjetas === 'object') for (const k of Object.keys(jg.tarjetas)) {
    const x = jg.tarjetas[k]; if ((J ? itemDe(k.split(':')[0], k, J) : /^b\d:[a-z0-9-]{1,30}$/.test(k)) && x && typeof x === 'object') n.jerga.tarjetas[k] = tarjetaLimpia(x, hoy);
  }
  const a = d.ajustes || {};
  n.ajustes = {
    meta: elige(a.meta, [10, 20, 30, 50], 20), metaIngles: elige(a.metaIngles, [5, 10, 15, 20], 10), foco: elige(a.foco, [15, 25, 45, 60], 25), lang: elige(a.lang, ['mezcla', ...LANGS, 'js', 'php'], 'mezcla'),
    tema: a.tema === 'auto' || a.tema === 'todo' || a.tema === 'repaso' || D.temas.some(t => t.id === a.tema) ? a.tema : 'auto',
    aspecto: elige(a.aspecto, ['sistema', 'claro', 'oscuro'], 'sistema'), temaCodigo: elige(a.temaCodigo, ['dojo', 'vscode'], 'dojo'), vibrar: a.vibrar !== false, voz: elige(a.voz, [0.75, 1], 1)
  };
  const pl = d.plan || {};
  if (pl.checks && typeof pl.checks === 'object') for (const k of Object.keys(pl.checks)) if (/^[a-z-]{1,30}$/.test(k) && pl.checks[k] === true) n.plan.checks[k] = true;
  if (typeof pl.regla === 'string' && pl.regla.trim()) n.plan.regla = pl.regla.slice(0, 500);
  n.bienvenida = d.bienvenida === true || Object.keys(n.dias).length > 0;
  n.premios = mapaLimpio(d.premios, v => v === true);
  limpiaEvidencias(n, d, D, I, J, hoy);
  if (![3, 4].includes(d.v)) {
    for (const t of D.temas) if (n.temas[t.id]?.intentos >= 8 && t.ejercicios.some(e => ejercicioHecho(n, e.id))) n.premios['codigo:' + t.id] = true;
    for (const [id, u] of Object.entries(n.ingles.unidades)) if (u.intentos >= 8 && u.conversa) n.premios['ingles:' + id] = true;
    for (const [id, b] of Object.entries(n.jerga.bloques)) if (b.intentos >= 8) n.premios['habla:' + id] = true;
  }
  if (d.practica?.dia === hoy) n.practica = {
    dia: hoy, items: mapaLimpio(d.practica.items, v => Number.isInteger(v) && v >= 1 && v <= 3),
    puntos: Object.fromEntries(AREAS.map(a => [a, entero(d.practica.puntos?.[a], 0, PUNTOS.practicaDiaria[a])]))
  };
  n.puntos = Math.max(n.puntos, RANGOS[n.rangoMax].min);
  const tr = d.tramo && typeof d.tramo === 'object' ? d.tramo : null;
  if (tr && d.v === 4) n.tramo = { k: entero(tr.k, 0, RANGOS.length), codigo: Math.round(Number(tr.codigo)) || 0, ingles: Math.round(Number(tr.ingles)) || 0, habla: Math.round(Number(tr.habla)) || 0 };
  tramoDe(n);   // repara el tramo si no cuadra con los puntos (o lo crea si el progreso es de antes)
  return n;
}

/* ── Temas, rango y racha ── */
const ejercicioHecho = (d, id) => !!d.ejercicios[id] && LANGS.some(l => d.ejercicios[id][l]);
function estadoTema(d, D, id) {
  const t = d.temas[id] || { ultimos: [], intentos: 0 }; const u = t.ultimos.slice(-MUESTRAS_DOMINIO);
  const prop = u.length ? u.reduce((a, b) => a + b, 0) / u.length : 0;
  const tema = D.temas.find(x => x.id === id);
  const ej = !!tema && tema.ejercicios.some(e => ejercicioHecho(d, e.id));
  const claves = t.claves?.slice(-MUESTRAS_DOMINIO);
  const plantillas = claves?.filter(k => k?.includes('|')).map(k => k.split('|')[0]) || [];
  const variedad = !claves || claves.includes(null) || new Set(plantillas).size >= 3;
  const retos = u.length === MUESTRAS_DOMINIO && prop >= 0.8 && variedad;
  return { prop, n: u.length, retos, ej, variedad, dominado: retos && ej, visto: t.intentos > 0 };
}
const dominados = (d, D) => D.temas.filter(t => estadoTema(d, D, t.id).dominado).length;
const temaActual = (d, D) => D.temas.find(t => !estadoTema(d, D, t.id).dominado) || D.temas[D.temas.length - 1];
const cuentaDia = (d, k) => { const x = d.dias[k]; return !!x && (x.retos >= 5 || x.foco >= 10 || x.ingles >= 5 || x.jerga >= 5); };
function racha(d) { let n = 0, k = cuentaDia(d, hoyClave()) ? 0 : 1; while (cuentaDia(d, diasAtras(k))) { n++; k++; } return n; }
const diaVacio = () => ({ retos: 0, aciertos: 0, foco: 0, esperas: 0, perdidas: 0, segEspera: 0, puntos: 0, ingles: 0, inglesOk: 0, jerga: 0, jergaOk: 0 });
const dia = (d, k = hoyClave()) => d.dias[k] || (d.dias[k] = diaVacio());
const leeDia = (d, k = hoyClave()) => d.dias[k] || diaVacio();

/* ── Puntos y rangos ── */
function rangoDe(puntos) {
  let i = 0; while (i < RANGOS.length - 1 && puntos >= RANGOS[i + 1].min) i++;
  const r = RANGOS[i], sig = RANGOS[i + 1] || null;
  return { i, n: i + 1, rango: r, siguiente: sig, faltan: sig ? sig.min - puntos : 0, prop: sig ? (puntos - r.min) / (sig.min - r.min) : 1 };
}
/* El rango visible coincide con el último ascenso aprobado o migrado. */
const indiceRango = d => d.rangoMax;
function rangoActual(d) {
  const i = indiceRango(d), r = RANGOS[i], sig = RANGOS[i + 1] || null;
  return { i, n: i + 1, rango: r, siguiente: sig, faltan: sig ? Math.max(0, sig.min - d.puntos) : 0,
    prop: sig ? Math.max(0, Math.min(1, (d.puntos - r.min) / (sig.min - r.min))) : 1, examen: estadoExamen(d) };
}
/* Lo que entra en el examen hay que dominarlo antes de hacerlo (no basta con los puntos). Necesita el
   contenido (temas, unidades y bloques): normaliza lo recibe y lo recuerda; sin él no se comprueba. */
let CONT = null;
function requisitosRango(k) {
  if (!RANGOS[k]?.examen) return [];
  const ids = ['temas', 'unidades', 'bloques'];
  if (k <= 4) ids.push('proyecto');
  if (k >= 5) ids.push('av:6');
  if (k >= 6) ids.push('av:7');
  for (const [lang, desde] of Object.entries(CURSO_WEB)) if (k + 1 >= desde) ids.push('web:' + lang);
  if (k >= 7) ids.push('web:perfil', 'web:tareas');
  if (k >= 8) ids.push('web:contacto', 'web:blog');
  if (k >= 9) ids.push('integracion:10');
  if (k >= 10) ids.push('mant', 'revision', 'tests', 'refactor');
  if (k >= 11) ids.push('diseno', 'decisiones');
  if (k >= 12) ids.push('algoritmos', 'fullstack', 'retencion');
  return ids;
}
function requisitosEspeciales(d, k) {
  const ids = requisitosRango(k), { A, W } = bancos(), out = [];
  const falta = (requisito, titulo, texto, accion, id = requisito, area = 'codigo') =>
    out.push({ requisito, area, id, titulo, falta: texto, accion });
  if (k <= 4 && (d.proyectos[k] || 0) < PASOS_PROYECTO) {
    const p = Escritos?.proyectoDe(RANGOS[k].proyectoId);
    falta('proyecto', p?.titulo || 'Proyecto del curso', 'Completa los pasos del proyecto de ascenso.', { tipo: 'tema', id: CONT?.D.temas[RANGOS[k].examen.temas - 1]?.id });
  }
  if (k >= 5 && !A) falta('av:6', 'Banco avanzado', 'Falta cargar Avanzado para comprobar las competencias.', { tipo: 'avanzado', id: 'avanzado' }, 'avanzado');
  if (k >= 10 && A && !A.revisionExamen?.length) falta('revision', 'Examen de revisión', 'Falta cargar el banco de preguntas de revisión.', { tipo: 'avanzado', id: 'revision' });
  if (k >= 7 && !W) falta('web:html', 'Rutas web', 'Falta cargar el catálogo Web.', { tipo: 'web', lang: 'html' });
  const aprendido = (tipo, id) => d.logros[tipo + ':' + id];
  if (A) for (const nivel of [6, 7]) {
    const req = 'av:' + nivel;
    if (!ids.includes(req)) continue;
    const comps = A.porCompetencia(nivel);
    for (const c of comps) {
      const tareas = A.tareas.filter(x => x.competencia === c.id);
      const lecturas = A.lectura.filter(x => x.competencia === c.id);
      const resueltas = tareas.filter(x => aprendido('tarea', x.id));
      const lenguajes = new Set(resueltas.flatMap(x => aprendido('tarea', x.id).langs));
      const esperados = new Set(tareas.flatMap(lenguajesAv));
      const lectura = new Set(lecturas.flatMap(x => aprendido('lectura', x.id)?.langs || []));
      if (resueltas.length >= 2 && [...esperados].every(l => lenguajes.has(l) && lectura.has(l))) continue;
      const [lang, capitulo] = Object.entries(c.capitulos)[0] || [];
      falta(req, c.titulo, 'Resuelve dos tareas distintas y comprueba lectura y escritura en los lenguajes del banco.',
        capitulo ? { tipo: 'estudio', lang, capitulo } : { tipo: 'avanzado', id: c.id }, c.id);
    }
  }
  if (W) for (const req of ids.filter(id => id.startsWith('web:'))) {
    const id = req.slice(4);
    if (propias(CURSO_WEB, id)) {
      const hechos = aprendizajeWeb(W, id).filter(x => propias(d.web.hechos, x.id));
      const niveles = new Set(hechos.map(x => x.nivel));
      if (niveles.size < 5 || hechos.filter(x => x.nivel >= 4).length < 3 || d.web.evaluaciones[id] !== 1)
        falta(req, id.toUpperCase(), 'Completa los cinco niveles, tres ejercicios distintos de niveles 4–5 y la evaluación completa al 100 %.', { tipo: 'web', lang: id }, id);
    } else {
      const p = W.proyectos.find(x => x.id === id);
      if (!p || !propias(d.web.hechos, id) || !p.pasos.every((s, i) => d.web.pasos[id]?.[i] === s.id))
        falta(req, p?.titulo || id, 'Verifica todos los pasos y la entrega del proyecto.', { tipo: 'web', lang: ['contacto', 'blog'].includes(id) ? 'php' : 'js' }, id);
    }
  }
  if (A && ids.includes('integracion:10')) {
    const usados = ['algoritmos-clasicos-4', 'constructores-4'];
    for (const [i, lang] of ['py', 'cpp'].entries()) if (!aprendido('tarea', usados[i])?.langs.includes(lang))
      falta('integracion:10', 'Entrega de integración', 'Completa el caso de integración en ' + lang + '.', { tipo: 'avanzado', id: usados[i] }, usados[i]);
  }
  const cuenta = (req, tipo, minimo, titulo) => {
    if (!ids.includes(req)) return;
    const items = A[ARCHIVOS_AV[tipo]];
    const hechos = items.filter(x => aprendido(tipo, x.id));
    if (hechos.length < minimo) falta(req, titulo, `${hechos.length} de ${minimo} entregas distintas.`, { tipo: 'avanzado', id: items.find(x => !aprendido(tipo, x.id))?.id || req });
  };
  if (A) {
    cuenta('mant', 'mantenimiento', 4, 'Mantenimiento de código ajeno');
    cuenta('revision', 'revision', 4, 'Revisión de código');
    cuenta('tests', 'tests', 2, 'Pruebas contra implementaciones defectuosas');
    cuenta('refactor', 'refactor', 2, 'Refactorización');
    cuenta('diseno', 'diseno', 2, 'Diseño de sistemas modulares');
    cuenta('decisiones', 'decisiones', 8, 'Decisiones de diseño');
    if (ids.includes('decisiones') && A.porCompetencia(12).some(c => !A.cuestionario.some(x => x.competencia === c.id && aprendido('decisiones', x.id))))
      falta('decisiones', 'Decisiones de diseño', 'Justifica alternativas en modelado, módulos, interfaces y restricciones.', { tipo: 'avanzado', id: 'decisiones' });
    cuenta('algoritmos', 'algoritmo', 4, 'Problemas de algoritmos');
    if (ids.includes('algoritmos') && ['py', 'cpp', 'js'].some(l => !A.algoritmos.some(x => aprendido('algoritmo', x.id)?.langs.includes(l))))
      falta('algoritmos', 'Algoritmos en tres lenguajes', 'Resuelve casos en Python, C++ y JavaScript.', { tipo: 'avanzado', id: 'complejidad' });
    if (ids.includes('fullstack') && !aprendido('integracion', A.integracion.id))
      falta('fullstack', A.integracion.titulo, 'Entrega la interfaz y la API desde la especificación.', { tipo: 'avanzado', id: A.integracion.id });
  }
  if (ids.includes('retencion')) for (const area of AREAS) {
    const r = estadoRetencion(d, area);
    if (!r.cumple) falta('retencion', 'Retención de ' + NOMBRE_AREA[area],
      `${r.bien}/${r.total} repasos acertados. Se necesitan 10 ítems distintos con al menos 90 % tras 14 días de intervalo.`,
      { tipo: { codigo: 'tema', ingles: 'unidad', habla: 'bloque' }[area], id: { codigo: 'salida', ingles: 'u1', habla: 'b1' }[area] }, 'retencion:' + area, area);
  }
  return out;
}
function requisitosDominio(d, k) {
  if (!CONT || !RANGOS[k]?.examen) return [];
  const E = RANGOS[k].examen, out = [], pct = x => Math.round(x * 100) + ' %';
  for (const t of CONT.D.temas.slice(0, E.temas)) {
    const e = estadoTema(d, CONT.D, t.id); if (e.dominado) continue;
    const falta = [];
    if (e.n < 8) falta.push(`${e.n} de 8 retos`); else if (e.prop < 0.8) falta.push(`aciertas el ${pct(e.prop)} de los últimos retos (hace falta el 80 %)`);
    if (e.n >= 8 && !e.variedad) falta.push('practica retos con plantillas distintas');
    if (!e.ej) falta.push('falta un ejercicio de escribir');
    out.push({ requisito: 'temas', area: 'codigo', id: t.id, titulo: t.titulo, falta: falta.join(' · '), accion: { tipo: 'tema', id: t.id } });
  }
  if (CONT.I) for (const u of CONT.I.unidades.slice(0, E.unidades)) {
    const e = estadoUnidad(d, CONT.I, u.id); if (e.dominada) continue;
    const falta = [];
    if (e.n < 8) falta.push(`${e.n} de 8 ejercicios`); else if (e.prop < 0.8) falta.push(`aciertas el ${pct(e.prop)} (hace falta el 80 %)`);
    if (!e.conversa) falta.push('falta la conversación de la unidad');
    out.push({ requisito: 'unidades', area: 'ingles', id: u.id, titulo: u.titulo, falta: falta.join(' · '), accion: { tipo: 'unidad', id: u.id } });
  }
  if (CONT.J) for (const b of CONT.J.bloques.slice(0, E.bloques)) {
    const e = estadoBloque(d, CONT.J, b.id); if (e.dominado) continue;
    out.push({ requisito: 'bloques', area: 'habla', id: b.id, titulo: b.titulo, falta: e.n < 8 ? `${e.n} de 8 ejercicios` : `aciertas el ${pct(e.prop)} (hace falta el 80 %)`, accion: { tipo: 'bloque', id: b.id } });
  }
  return out.concat(requisitosEspeciales(d, k));
}
/* El examen del rango siguiente: disponible con los puntos de las tres partes, lo que entra dominado,
   el proyecto hecho y, si lo suspendiste, el repaso terminado */
function estadoExamen(d) {
  const k = d.rangoMax + 1, R = RANGOS[k];
  if (!R) return null;
  const areas = estadoAreas(d), objetivo = R.min, puntosOk = d.puntos >= objetivo, espera = objetivo - d.puntos, repaso = d.examenes.repaso.length;
  const faltan = requisitosDominio(d, k), dominioOk = !faltan.length;
  const proyecto = d.proyectos[k] || 0, proyectoHecho = R.proyectoId ? proyecto >= PASOS_PROYECTO :
    !faltan.some(x => ['av:6', 'av:7', 'web:perfil', 'web:tareas', 'web:contacto', 'web:blog', 'integracion:10', 'mant', 'tests', 'refactor', 'diseno', 'fullstack', 'algoritmos'].includes(x.requisito));
  return { rango: k, nombre: R.n, ...R.examen, sabe: R.sabe, min: R.min, objetivo, puntosOk, espera, repaso, multa: multaExamen(k), proyecto, proyectoHecho, proyectoId: R.proyectoId,
    areas, faltan, dominioOk,
    disponible: puntosOk && repaso === 0 && proyectoHecho && dominioOk && !!CONT };
}
function examenDisponible(d) {
  const siguiente = RANGOS[d.rangoMax + 1];
  return siguiente && d.puntos >= siguiente.min && !d.examenes.repaso.length ? estadoExamen(d) : null;
}
/* Suma o resta dentro del tramo activo. El examen es el único evento de ascenso. */
function sumaPuntos(d, n, area, exAntes) {
  const t = tramoDe(d);
  const antes = d.puntos; if (exAntes === undefined) exAntes = examenDisponible(d);
  n = Number.isFinite(n) ? entero(n, -1e9, 1e9) : 0;
  let tope = null;
  if (!t) d.puntos = Math.min(1e9, Math.max(RANGOS[d.rangoMax].min, antes + n));
  else {
    const T = topes(t.k), mete = (a, x) => {
      const zona = a === 'proyecto' ? 'codigo' : a;
      const techo = T[zona] - (zona === 'codigo' && a !== 'proyecto' ? reservaProyecto(d, t.k) : 0);
      const v = x > 0 ? Math.max(0, Math.min(x, techo - t[zona])) : Math.max(x, -t[zona]);
      if (x > 0 && v < x) tope = tope || zona;
      t[zona] += v; d.puntos += v;
    };
    if (area && (AREAS.includes(area) || area === 'proyecto')) mete(area, n);
    else { const x = reparte(n); for (const a of AREAS) mete(a, x[a]); }   // sin parte (aprobar o suspender un examen): se reparte
  }
  const delta = d.puntos - antes; dia(d).puntos += delta;
  const ex = examenDisponible(d), cambio = ex?.disponible && !exAntes?.disponible ? { tipo: 'examen', i: ex.rango } : null;
  return { delta, cambio, puntos: d.puntos, tope };
}

/* Exámenes de ascenso. La receta fija los cupos y la semilla elige ítems del catálogo. */
const AREA_RECETA = {
  b: 'codigo', e: 'escribe', l6: 'lectura', l7: 'lectura', li: 'lectura',
  t6: 'escribe-av', t7: 'escribe-av', ti: 'escribe-av', r: 'test', d: 'test', a: 'algoritmo'
};
const areaReceta = tipo => AREA_RECETA[tipo] || (tipo.startsWith('w:') ? 'web' : 'test');
function cuposExamen(k) {
  if (!PLANES[k]) return {};
  const [nuevas, previas, ingles, habla] = PLANES[k];
  const cupos = { ingles, habla };
  for (const tipo of [...nuevas, ...previas]) {
    const a = areaReceta(tipo);
    cupos[a] = (cupos[a] || 0) + 1;
  }
  return cupos;
}
const MINUTOS_EXAMEN = { codigo: 1, escribe: 5, ingles: 1, habla: 1, lectura: 1, 'escribe-av': 7, web: 6, test: 1, algoritmo: 12 };
function duracionExamen(plan) {
  return plan.reduce((total, q) => total + (['completa', 'ordenar'].includes(q.spec?.tipo) ? 1.5 : MINUTOS_EXAMEN[q.area]), 0);
}
function planExamen(D, I, k, semilla, voz = { sale: false }, J = null, E = null) {
  const R = RANGOS[k]?.examen, { A, W } = bancos();
  if (!R || !D || !I || !J || !E || (k >= 5 && !A) || (k >= 7 && !W) || (k >= 10 && !A.revisionExamen?.length)) return [];
  const [nuevas, previas, nIng, nHab] = PLANES[k];
  const anterior = RANGOS[k - 1].examen || { temas: 0, unidades: 0, bloques: 0 };
  const r = I.rng(semilla >>> 0 || 1), semillaNueva = () => Math.floor(r.f() * 2147483647);
  const tiposCod = FORMATOS_CODIGO.filter(tipo => tipo !== 'cambiadas');
  const tiposIng = ['significado', 'palabra', 'hueco', 'ordenar', 'traducir', ...(voz.sale ? ['escucha', 'dictado'] : [])];
  const tiposHab = ['profesional', 'definicion', 'ingles', 'hueco', 'frase-en', 'termino'];
  const usados = new Set(), plan = [];
  const extrae = lista => {
    const item = r.pick(lista.filter(x => !usados.has(x.id)));
    usados.add(item.id);
    return item;
  };
  const porCompetencia = (banco, nivel) => {
    const ids = new Set(A.porCompetencia(nivel).map(c => c.id));
    return banco.filter(x => ids.has(x.competencia));
  };
  const webIntegrada = { js: 'js-fetch', php: 'php-interfaz' };
  const preparaTecnica = (receta, nueva) => {
    const temas = r.shuffle(nueva ? D.temas.slice(anterior.temas, R.temas) : D.temas.slice(0, anterior.temas));
    let t = 0, revision = 0, algoritmo = 0;
    for (const [i, tipo] of receta.entries()) {
      const a = areaReceta(tipo);
      if (a === 'codigo' || a === 'escribe') {
        const tema = temas[t++ % temas.length].id;
        if (a === 'escribe') {
          const tarea = r.pick(E.tareas.filter(x => x.tema === tema));
          plan.push({ area: a, tema, nueva, spec: { tarea: tarea.id, lang: null, seed: semillaNueva() } });
        } else {
          const tpl = r.pick(D.plantillas.filter(x => x.tema === tema));
          plan.push({ area: a, tema, nueva, spec: { tpl: tpl.id, lang: r.pick(D.langsDe(tpl)), tipo: tiposCod[(i + k) % tiposCod.length], seed: semillaNueva() } });
        }
      } else if (a === 'lectura' || a === 'escribe-av') {
        const banco = a === 'lectura' ? A.lectura : A.tareas;
        const integrados = a === 'lectura' ? ['lectura-excepciones', 'lectura-funciones-avanzadas'] : ['constructores-4', 'algoritmos-clasicos-4'];
        const lista = tipo.endsWith('i') ? banco.filter(x => integrados.includes(x.id)) :
          porCompetencia(banco, Number(tipo[1])).filter(x => k !== 9 || nueva || !integrados.includes(x.id));
        const x = extrae(lista), lang = x.langs[(i + k) % x.langs.length];
        const spec = a === 'lectura' ? { id: x.id, lang, seed: semillaNueva() } : { tarea: x.id, lang };
        plan.push({ area: a, competencia: x.competencia, nueva, spec });
      } else if (a === 'web') {
        const lang = tipo.slice(2);
        const x = extrae(aprendizajeWeb(W, lang).filter(e => e.nivel >= 4 && (k !== 9 || !nueva || e.id === webIntegrada[lang])));
        plan.push({ area: a, lang, nueva, spec: { ejercicio: x.id } });
      } else if (a === 'algoritmo') {
        const lang = ['py', 'cpp', 'js'][algoritmo++];
        const x = extrae(A.algoritmos.filter(x => x.langs.includes(lang)));
        plan.push({ area: a, nueva, competencia: x.competencia, spec: { id: x.id, lang } });
      } else {
        let fuente, x;
        if (tipo === 'r') {
          fuente = 'revision';
          const lang = ['py', 'js', 'php'][revision % 3];
          const seguridad = revision === 3 + (semilla >>> 0) % 3;
          x = extrae(A.revisionExamen.filter(x => x.lang === lang && (revision < 3 ? !!x.caso : !x.caso) &&
            (!seguridad || /-(sql|xss|validacion|html|autorizacion)$/.test(x.id))));
          revision++;
        } else if (tipo === 'd') {
          fuente = 'diseno';
          const c = nueva && A.porCompetencia(12)[i];
          x = extrae(c ? A.cuestionario.filter(x => x.competencia === c.id) : A.cuestionario);
        } else {
          fuente = 'web-eval';
          x = extrae(W.evaluaciones[tipo.slice(2)]);
        }
        plan.push({ area: 'test', nueva, spec: { fuente, id: x.id } });
      }
    }
  };
  preparaTecnica(nuevas, true);
  preparaTecnica(previas, false);
  const ordenLengua = (lista, desde, hasta) => [
    ...r.shuffle(lista.slice(desde, hasta)), ...r.shuffle(lista.slice(0, desde))
  ];
  const unidades = ordenLengua(I.unidades, anterior.unidades, R.unidades);
  const bloques = ordenLengua(J.bloques, anterior.bloques, R.bloques);
  for (let i = 0; i < nIng; i++) {
    const u = unidades[i % unidades.length], tipos = u.n >= 7 ? [...tiposIng, 'error'] : tiposIng;
    plan.push({ area: 'ingles', unidad: u.id, spec: { unidad: u.id, tipo: tipos[(i + k) % tipos.length], seed: semillaNueva() } });
  }
  for (let i = 0; i < nHab; i++) {
    const b = bloques[i % bloques.length];
    plan.push({ area: 'habla', bloque: b.id, spec: { bloque: b.id, tipo: tiposHab[(i + k) % tiposHab.length], seed: semillaNueva() } });
  }
  return r.shuffle(plan);
}
/* Anota un examen terminado (o abandonado, que cuenta como suspenso). Aprobar sube de rango y da puntos. */
/* fallos: las preguntas falladas ({ area, spec }); quedan para repasar antes de poder repetirlo */
function registraExamen(d, k, { bien, total, abandonado = false, fallos = [], areas = [] }) {
  const ex = estadoExamen(d), porArea = {};
  const rechazado = { aprobado: false, nota: 0, puntos: 0, cambio: null, repaso: ex?.repaso || 0, porArea, flojas: [] };
  if (!ex?.disponible || k !== ex.rango || total !== ex.preguntas || !Number.isInteger(bien) || bien < 0 || bien > total ||
      typeof abandonado !== 'boolean' || (abandonado && bien !== 0)) return rechazado;
  const cupos = cuposExamen(k);
  if (!abandonado) {
    if (!Array.isArray(areas) || areas.length !== total || areas.some(q => !q || !propias(cupos, q.area) || typeof q.ok !== 'boolean')) return rechazado;
    for (const q of areas) {
      const x = porArea[q.area] || (porArea[q.area] = { bien: 0, total: 0 }); x.total++; if (q.ok) x.bien++;
    }
    if (Object.entries(cupos).some(([a, n]) => porArea[a]?.total !== n) ||
        areas.filter(q => q.ok).length !== bien) return rechazado;
  }
  if (!Array.isArray(fallos) || fallos.length !== (abandonado ? total : total - bien) ||
      fallos.some(q => !preguntaRepasoValida(q, CONT.D, CONT.I, CONT.J)) ||
      Object.entries(cupos).some(([a, n]) => fallos.filter(q => q.area === a).length !==
        (abandonado ? n : n - porArea[a].bien))) return rechazado;
  const flojas = Object.keys(porArea).filter(a => porArea[a].bien < porArea[a].total);
  const aprobado = !abandonado && bien / total >= ex.nota && !flojas.length;
  d.examenes.historial.push({ dia: hoyClave(), rango: k, bien, total, aprobado, abandonado });
  recortaHistorial(d.examenes);
  if (!aprobado) {
    const p = sumaPuntos(d, -multaExamen(k));
    d.examenes.repaso = fallos.map(x => ({ area: x.area, spec: JSON.parse(JSON.stringify(x.spec)) }));
    return { aprobado, nota: bien / total, puntos: p.delta, cambio: null, repaso: d.examenes.repaso.length, porArea, flojas };
  }
  d.rangoMax = k; d.examenes.repaso = [];
  tramoDe(d);   // empieza el tramo hacia el rango siguiente, con las tres partes vacías
  const p = sumaPuntos(d, PUNTOS.examen);   // el premio se reparte entre las tres partes del tramo nuevo
  return { aprobado, nota: bien / total, puntos: p.delta, cambio: { tipo: 'sube', i: k }, porArea, flojas };
}
/* Resolver una pregunta la quita del repaso. La multa se recupera practicando. */
function registraRepasoExamen(d, i, ok) {
  const repaso = d.examenes.repaso;
  const resuelto = ok === true && Number.isInteger(i) && i >= 0 && i < repaso.length;
  if (resuelto) repaso.splice(i, 1);
  const ex = estadoExamen(d), cambio = resuelto && ex?.disponible ? { tipo: 'examen', i: ex.rango } : null;
  return { puntos: 0, cambio, quedan: repaso.length, tope: null };
}
/* Un paso del proyecto del rango k (0, 1 o 2): bien lo da por hecho (+40, y +100 al terminar); mal resta */
function registraPaso(d, k, paso, ok) {
  const exAntes = estadoExamen(d), hechos = d.proyectos[k] || 0;
  if (!exAntes?.proyectoId || k !== exAntes.rango || paso !== hechos || hechos >= PASOS_PROYECTO) return { puntos: 0, cambio: null, hechos, terminado: hechos >= PASOS_PROYECTO };
  if (!ok) { const f = registraFallo(d, PUNTOS.ejercicioFallo, 'codigo'); return { puntos: f.delta, cambio: f.cambio, hechos, terminado: false }; }
  d.proyectos[k] = hechos + 1; const terminado = d.proyectos[k] >= PASOS_PROYECTO;
  const p = sumaPuntos(d, PUNTOS.paso + (terminado ? PUNTOS.proyecto : 0), 'proyecto', exAntes), ex = estadoExamen(d);
  let cambio = p.cambio;
  if (!cambio && ex && ex.disponible && !(exAntes && exAntes.disponible)) cambio = { tipo: 'examen', i: ex.rango };
  return { puntos: p.delta, cambio, hechos: d.proyectos[k], terminado, tope: p.tope };
}
/* Fallos que también restan: comprobar un ejercicio del laboratorio que no pasa, o un turno de conversación no entendido */
function registraFallo(d, cuanto, area) { d.combo = 0; return Object.assign(sumaPuntos(d, Math.min(0, cuanto), area), { combo: 0 }); }

/* ── Habla de programador: bloques, repaso y práctica ── */
const progBloque = (d, id) => d.jerga.bloques[id] || (d.jerga.bloques[id] = { ultimos: [], intentos: 0, aciertos: 0 });
function estadoBloque(d, J, id) {
  const b = d.jerga.bloques[id] || { ultimos: [], intentos: 0 }, l = b.ultimos.slice(-MUESTRAS_DOMINIO);
  const prop = l.length ? l.reduce((x, y) => x + y, 0) / l.length : 0;
  return { prop, n: l.length, dominado: l.length === MUESTRAS_DOMINIO && prop >= 0.8, visto: b.intentos > 0 };
}
const bloquesDominados = (d, J) => J.bloques.filter(b => estadoBloque(d, J, b.id).dominado).length;
const bloqueActual = (d, J) => J.bloques.find(b => !estadoBloque(d, J, b.id).dominado) || J.bloques[J.bloques.length - 1];
function pendientesJerga(d, J, hoy = hoyClave()) {
  const tope = J.bloques.indexOf(bloqueActual(d, J));
  return Object.entries(d.jerga.tarjetas).map(([clave, t]) => ({ clave, t, bloque: clave.split(':')[0] }))
    .filter(x => J.porId[x.bloque] && J.bloques.indexOf(J.porId[x.bloque]) <= tope && x.t.vence <= hoy && x.t.visto < hoy && J.itemPorClave(x.clave))
    .sort((a, b) => (a.t.vence < b.t.vence ? -1 : a.t.vence > b.t.vence ? 1 : a.t.caja - b.t.caja));
}
function registraJerga(d, J, r) {
  const ex0 = examenDisponible(d), antes = bloquesDominados(d, J), x = dia(d);
  x.jerga++; if (r.ok) x.jergaOk++;
  const item = itemDe(r.bloque, r.item, J);
  if (propias(J.porId, r.bloque)) anota(progBloque(d, r.bloque), r.ok, item);
  const repetido = item && d.jerga.tarjetas[item]?.aciertos > 0;
  if (item) {
    anotaRetencion(d, 'habla', item, d.jerga.tarjetas[item], r.ok);
    apunta(d.jerga.tarjetas, item, r.ok);
  }
  const base = puntosRespuesta(d, 'habla', item, r.ok, PUNTOS.jerga, PUNTOS.jergaFallo, repetido);
  const ahora = bloquesDominados(d, J), bloque = ahora > antes ? ahora : 0;
  const p = sumaPuntos(d, base + premio(d, 'habla', r.bloque, bloque, PUNTOS.unidad), 'habla', ex0);
  return { bloque, puntos: p.delta, cambio: p.cambio, combo: d.combo, tope: p.tope };
}
const itemDe = (id, clave, C) => propias(C.porId, id) && claveValida(clave) && clave.split(':').length === 2 && clave.startsWith(id + ':') && C.itemPorClave(clave) ? clave : null;
function premio(d, area, id, nuevo, puntos) {
  const clave = area + ':' + id;
  if (!nuevo || propias(d.premios, clave)) return 0;
  d.premios[clave] = true;
  return puntos;
}
/* Por día, cada ítem aporta un acierto y un fallo como máximo. El tope cuenta XP bruto. */
function puntosRespuesta(d, area, item, ok, base, fallo, repetido) {
  d.combo = ok ? Math.min(d.combo + 1, 1e6) : 0;
  if (!item || (!ok && fallo === 0)) return 0;
  const hoy = hoyClave();
  if (d.practica?.dia !== hoy) d.practica = { dia: hoy, items: {}, puntos: { codigo: 0, ingles: 0, habla: 0 } };
  const p = d.practica, clave = area + ':' + item, marca = ok ? 1 : 2, visto = p.items[clave] || 0;
  if (visto & marca) return 0;
  p.items[clave] = visto | marca;
  if (!ok) return fallo;
  const valor = repetido ? Math.round(base * PUNTOS.practicaRepetida) : base;
  const puntos = Math.min(valor, PUNTOS.practicaDiaria[area] - p.puntos[area]);
  p.puntos[area] += puntos;
  return puntos;
}

/* ── Repaso espaciado (cajas de Leitner por plantilla y lenguaje, o por palabra y frase de inglés) ── */
function anotaRetencion(d, area, id, tarjeta, ok) {
  const dia = hoyClave(), anterior = tarjeta?.visto;
  if (!anterior || anterior > sumaDias(dia, -fechasRetencion.espera) || !fechaPasada(anterior, dia)) return;
  const items = d.retencion[area] || (d.retencion[area] = {});
  delete items[id];
  items[id] = { anterior, dia, ok: ok === true };
  const claves = Object.keys(items);
  if (claves.length > fechasRetencion.muestras) delete items[claves[0]];
}
function estadoRetencion(d, area, hoy = hoyClave()) {
  const desde = sumaDias(hoy, -fechasRetencion.vigencia);
  const muestras = Object.values(d.retencion[area] || {}).filter(q => q.dia >= desde && q.dia <= hoy);
  const total = muestras.length, bien = muestras.filter(q => q.ok).length;
  return { total, bien, cumple: total >= fechasRetencion.muestras && bien / total >= fechasRetencion.nota };
}
function apunta(mapa, k, ok, hoy = hoyClave()) {
  const t = mapa[k] || { caja: 0, vence: hoy, aciertos: 0, fallos: 0, visto: hoy };
  if (ok) {
    t.aciertos++;
    if (hoy >= t.vence) {
      t.caja = Math.min(5, t.caja + 1);
      t.vence = sumaDias(hoy, INTERVALOS[t.caja]);
    }
  } else { t.fallos++; t.caja = 0; t.vence = hoy; }
  t.visto = hoy; mapa[k] = t;
  return t;
}
const apuntaTarjeta = (d, tpl, lang, ok, hoy = hoyClave()) => apunta(d.tarjetas, tpl + '|' + lang, ok, hoy);
/* Tocan hoy: vencidas y no vistas hoy (lo fallado hoy vuelve por la cola de la sesión) */
function pendientes(d, D, hoy = hoyClave()) {
  const visibles = new Set(D.temas.slice(0, D.temas.indexOf(temaActual(d, D)) + 1).map(t => t.id));
  return Object.entries(d.tarjetas)
    .map(([k, t]) => { const [tpl, lang] = k.split('|'); return { tpl, lang, t, tema: D.porId[tpl] && D.porId[tpl].tema }; })
    .filter(x => x.tema && visibles.has(x.tema) && x.t.vence <= hoy && x.t.visto < hoy)
    .sort((a, b) => (a.t.vence < b.t.vence ? -1 : a.t.vence > b.t.vence ? 1 : a.t.caja - b.t.caja));
}
function debiles(d, D, n = 3) {
  const por = {};
  for (const [k, t] of Object.entries(d.tarjetas)) {
    const [tpl, lang] = k.split('|'); if (!D.porId[tpl]) continue;
    const x = por[tpl] || (por[tpl] = { tpl, aciertos: 0, fallos: 0, langs: {} });
    x.aciertos += t.aciertos; x.fallos += t.fallos; x.langs[lang] = (x.langs[lang] || 0) + t.fallos;
  }
  return Object.values(por)
    .map(x => ({ ...x, prop: x.aciertos / (x.aciertos + x.fallos), titulo: D.porId[x.tpl].titulo, tema: D.porId[x.tpl].tema, peorLang: Object.entries(x.langs).sort((a, b) => b[1] - a[1])[0][0] }))
    .filter(x => x.fallos >= 2 && x.prop < 0.7)
    .sort((a, b) => a.prop - b.prop || b.fallos - a.fallos)
    .slice(0, n);
}

/* ── Registrar un reto respondido ── */
function anota(t, ok, clave) {
  t.intentos++; if (ok) t.aciertos++;
  if (!clave) return;
  const claves = t.claves || (t.claves = t.ultimos.map(() => null));
  const i = claves.indexOf(clave);
  if (i >= 0) { claves.splice(i, 1); t.ultimos.splice(i, 1); }
  claves.push(clave); t.ultimos.push(ok ? 1 : 0);
  if (claves.length > 10) { claves.shift(); t.ultimos.shift(); }
}
function registraReto(d, D, r) {
  const web = r.lang === 'js' || r.lang === 'php';
  if (web) {
    const esReto = r.tipo === 'salida' && propias(D.porId, r.tpl) &&
      D.porId[r.tpl].tema === r.tema && D.plantillasNivel(r.lang).includes(D.porId[r.tpl]);
    const esEscritura = r.tipo === 'escribe' && tareaValida(r.tarea) &&
      Escritos.porId[r.tarea].tema === r.tema && !!Escritos.porId[r.tarea].sol[r.lang];
    if (typeof r.ok !== 'boolean' || (!esReto && !esEscritura)) {
      return { cinturon: 0, metaCumplida: false, puntos: 0, cambio: null, combo: d.combo, tope: null };
    }
  }
  const x = dia(d);
  x.retos++; if (r.ok) x.aciertos++;
  const metaCumplida = x.retos === d.ajustes.meta;
  // JavaScript y PHP comparten la actividad diaria. Sus niveles se acreditan con registraPractica.
  if (web) return { cinturon: 0, metaCumplida, puntos: 0, cambio: null, combo: d.combo, tope: null };
  const ex0 = examenDisponible(d), antes = dominados(d, D);
  const tpl = propias(D.porId, r.tpl) && D.porId[r.tpl].tema === r.tema && D.langsDe(D.porId[r.tpl]).includes(r.lang) ? r.tpl : null;
  const tarea = r.tipo === 'escribe' && tareaValida(r.tarea) && Escritos.porId[r.tarea].tema === r.tema && LANGS.includes(r.lang) ? r.tarea : null;
  const temaValido = D.temas.some(t => t.id === r.tema);
  const tarjeta = tpl && tpl + '|' + r.lang;
  const formato = FORMATOS_CODIGO.includes(r.tipo) && r.tipo !== 'salida' ? '|' + r.tipo : '';
  const clave = tarjeta ? tarjeta + formato : tarea ? 'escribe:' + tarea : null;
  if (temaValido) anota(d.temas[r.tema] || (d.temas[r.tema] = { ultimos: [], intentos: 0, aciertos: 0 }), r.ok, clave);
  const pl = LANGS.includes(r.lang) && d.porLang[r.lang]; if (pl) { pl.retos++; if (r.ok) pl.aciertos++; }
  const repetido = tarjeta && d.tarjetas[tarjeta]?.aciertos > 0;
  if (tpl) {
    anotaRetencion(d, 'codigo', tarjeta, d.tarjetas[tarjeta], r.ok);
    apuntaTarjeta(d, tpl, r.lang, r.ok);
  }
  const escritoPrevio = tarea && propias(d.escritos, tarea) && d.escritos[tarea].aciertos;
  if (tarea) {
    if (!propias(d.escritos, tarea)) d.escritos[tarea] = { aciertos: 0, fallos: 0 };
    const e = d.escritos[tarea]; if (r.ok) e.aciertos++; else e.fallos++;
  }
  const item = tpl || (tarea ? 'escribe:' + tarea : r.tipo === 'pieza' && temaValido ? 'pieza:' + r.tema : null);
  const base = puntosRespuesta(d, 'codigo', item, r.ok, tarea && !escritoPrevio ? PUNTOS.escribe : r.tipo === 'completa' ? PUNTOS.completa : PUNTOS.reto,
    PUNTOS.retoFallo, repetido || escritoPrevio);
  const ahora = dominados(d, D), cinturon = ahora > antes ? ahora : 0;
  const p = sumaPuntos(d, base + premio(d, 'codigo', r.tema, cinturon, PUNTOS.cinturon), 'codigo', ex0);
  return { cinturon, metaCumplida, puntos: p.delta, cambio: p.cambio, combo: d.combo, tope: p.tope };
}
function registraEjercicio(d, D, id, lang) {
  const ejercicio = D.ejercicioPorId(id);
  if (!ejercicio || !LANGS.includes(lang)) return { nuevo: false, cinturon: 0, puntos: 0, cambio: null, tope: null };
  const ex0 = examenDisponible(d), antes = dominados(d, D); const e = d.ejercicios[id] || (d.ejercicios[id] = {});
  const primero = !ejercicioHecho(d, id), nuevo = !e[lang]; e[lang] = true;
  const ahora = dominados(d, D), cinturon = ahora > antes ? ahora : 0;
  const tema = D.temas.find(t => t.ejercicios.some(e => e.id === id));
  const p = sumaPuntos(d, (primero ? PUNTOS.ejercicio : 0) + premio(d, 'codigo', tema.id, cinturon, PUNTOS.cinturon), 'codigo', ex0);
  return { nuevo, cinturon, puntos: p.delta, cambio: p.cambio, tope: p.tope };
}

/* La pantalla llama tras verificar el trabajo. El id debe ser estable en el catálogo. */
function sumaPuntosWeb(d, datos) {
  const { tipo, id, nivel, proyectoId, ok = true } = datos || {};
  const { W } = bancos();
  if (!W || !claveValida(id) || ok !== true) return sinPremio(d);
  const antes = examenDisponible(d);
  let puntos;
  if (tipo === 'paso') {
    const p = W.proyectos.find(x => (!proyectoId || proyectoId === x.id) && x.pasos.some(s => s.id === id));
    if (!p) return sinPremio(d);
    const pasos = d.web.pasos[p.id] || [];
    if (p.pasos[pasos.length]?.id !== id) return sinPremio(d);
    d.web.pasos[p.id] = [...pasos, id];
    puntos = PUNTOS.webPaso;
  } else {
    if (propias(d.web.hechos, id)) return sinPremio(d);
    if (tipo === 'ejercicio') {
      const x = W.ejercicios.find(e => e.id === id);
      if (!x || (nivel !== undefined && nivel !== x.nivel)) return sinPremio(d);
      puntos = PUNTOS.webEjercicio[x.nivel - 1];
    } else if (tipo === 'proyecto') {
      const p = W.proyectos.find(x => x.id === id);
      if (!p || !p.pasos.every((s, i) => d.web.pasos[id]?.[i] === s.id)) return sinPremio(d);
      puntos = PUNTOS.webProyecto;
    } else return sinPremio(d);
    d.web.hechos[id] = hoyClave();
  }
  return { ...sumaPuntos(d, puntos, 'codigo', antes), nuevo: true };
}
const sinPremio = d => ({ nuevo: false, delta: 0, cambio: null, puntos: d.puntos, tope: null });
function registraEvaluacionWeb(d, lang, bien, total) {
  const preguntas = bancos().W?.evaluaciones;
  if (!preguntas || !propias(preguntas, lang) || total !== preguntas[lang].length ||
      !Number.isInteger(bien) || bien < 0 || bien > total) return { ...sinPremio(d), nota: null };
  const nota = bien / total, anterior = d.web.evaluaciones[lang] ?? -1;
  if (nota <= anterior) return { ...sinPremio(d), nota };
  const antes = examenDisponible(d);
  d.web.evaluaciones[lang] = nota;
  return { ...sumaPuntos(d, 0, 'codigo', antes), nuevo: true, nota };
}
function registraLogro(d, datos) {
  const { tipo, id, lang, opcion, estresOk, ok = true } = datos || {};
  const item = itemAv(bancos().A, tipo, id), langs = lenguajesAv(item);
  if (!item || ok !== true || (langs.length && !langs.includes(lang) && !(langs.length === 1 && lang === undefined))) return sinPremio(d);
  if ((tipo === 'revision' || tipo === 'decisiones') && opcion !== item.correcta) return sinPremio(d);
  if (tipo === 'algoritmo' && estresOk !== true) return sinPremio(d);
  const clave = tipo + ':' + id, logro = d.logros[clave], lenguaje = lang || langs[0];
  if (logro && (!lenguaje || logro.langs.includes(lenguaje))) return sinPremio(d);
  const antes = examenDisponible(d);
  d.logros[clave] = { dia: logro?.dia || hoyClave(), langs: lenguaje ? [...(logro?.langs || []), lenguaje] : [] };
  return { ...sumaPuntos(d, logro ? 0 : PUNTOS.logros[tipo], 'codigo', antes), nuevo: true };
}

/* ── Inglés: unidades, repaso y conversación ── */
const progUnidad = (d, id) => d.ingles.unidades[id] || (d.ingles.unidades[id] = { ultimos: [], intentos: 0, aciertos: 0, conversa: 0 });
function estadoUnidad(d, I, id) {
  const u = d.ingles.unidades[id] || { ultimos: [], intentos: 0, conversa: 0 }, l = u.ultimos.slice(-MUESTRAS_DOMINIO);
  const prop = l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0, retos = l.length === MUESTRAS_DOMINIO && prop >= 0.8;
  return { prop, n: l.length, retos, conversa: u.conversa > 0, conversaciones: u.conversa, dominada: retos && u.conversa > 0, visto: u.intentos > 0 };
}
const unidadesDominadas = (d, I) => I.unidades.filter(u => estadoUnidad(d, I, u.id).dominada).length;
const unidadActual = (d, I) => I.unidades.find(u => !estadoUnidad(d, I, u.id).dominada) || I.unidades[I.unidades.length - 1];
function pendientesIngles(d, I, hoy = hoyClave()) {
  const tope = I.unidades.indexOf(unidadActual(d, I));
  return Object.entries(d.ingles.tarjetas)
    .map(([clave, t]) => ({ clave, t, unidad: clave.split(':')[0] }))
    .filter(x => I.porId[x.unidad] && I.unidades.indexOf(I.porId[x.unidad]) <= tope && x.t.vence <= hoy && x.t.visto < hoy && I.itemPorClave(x.clave))
    .sort((a, b) => (a.t.vence < b.t.vence ? -1 : a.t.vence > b.t.vence ? 1 : a.t.caja - b.t.caja));
}
/* r: { unidad, item, ok, habla, casi }. «habla» = ejercicio de pronunciar (resta menos: el micrófono también se equivoca) */
function registraIngles(d, I, r) {
  const ex0 = examenDisponible(d);
  const antes = unidadesDominadas(d, I), x = dia(d);
  x.ingles++; if (r.ok) x.inglesOk++;
  const tarjeta = itemDe(r.unidad, r.item, I);
  const item = tarjeta || (r.item === 'u7:error' && I.porId[r.unidad]?.n >= 7 ? r.unidad + ':error' : null);
  const repetido = tarjeta && d.ingles.tarjetas[tarjeta]?.aciertos > 0;
  if (propias(I.porId, r.unidad)) anota(progUnidad(d, r.unidad), r.ok, item);
  if (tarjeta) {
    anotaRetencion(d, 'ingles', tarjeta, d.ingles.tarjetas[tarjeta], r.ok);
    apunta(d.ingles.tarjetas, tarjeta, r.ok);
  }
  const base = puntosRespuesta(d, 'ingles', item, r.ok, r.habla ? PUNTOS.habla : PUNTOS.ingles,
    r.habla ? (r.casi ? PUNTOS.hablaCasi : PUNTOS.hablaFallo) : PUNTOS.inglesFallo, repetido);
  const ahora = unidadesDominadas(d, I), unidad = ahora > antes ? ahora : 0, metaCumplida = x.ingles === d.ajustes.metaIngles;
  const p = sumaPuntos(d, base + premio(d, 'ingles', r.unidad, unidad, PUNTOS.unidad), 'ingles', ex0);
  return { unidad, metaCumplida, puntos: p.delta, cambio: p.cambio, combo: d.combo, tope: p.tope };
}
/* Una conversación cuenta si respondiste bien a casi todos los turnos (puedes fallar uno). No resta: es para soltarse. */
function registraConversacion(d, I, id, { turnos, bien }) {
  const ex0 = examenDisponible(d);
  const completa = propias(I.porId, id) && turnos === I.porId[id].dialogo.length && Number.isInteger(bien) && bien >= turnos - 1 && bien <= turnos;
  if (!completa) return { completa, puntos: 0, cambio: null, unidad: 0 };
  const antes = unidadesDominadas(d, I), u = progUnidad(d, id), primera = u.conversa === 0; u.conversa++;
  const ahora = unidadesDominadas(d, I), unidad = ahora > antes ? ahora : 0;
  const p = sumaPuntos(d, (primera ? PUNTOS.conversa : PUNTOS.conversaOtra) + premio(d, 'ingles', id, unidad, PUNTOS.unidad), 'ingles', ex0);
  return { completa, primera, puntos: p.delta, cambio: p.cambio, unidad, tope: p.tope };
}

/* ── Qué hacer ahora ── */
function siguientePaso(d, D, estado = {}, I = null) {
  const t = temaActual(d, D), e = estadoTema(d, D, t.id), hoy = leeDia(d), pend = pendientes(d, D).length;
  const ex = estadoExamen(d);
  const retosLlenos = ex && ex.areas && ex.areas.codigo.tiene >= ex.areas.codigo.tope - ex.areas.codigo.reserva;
  if (ex?.proyectoId && retosLlenos && !ex.proyectoHecho && !ex.repaso && !estado.foco) return { id: 'proyecto', titulo: `Termina tu proyecto para el examen de «${ex.nombre}»`, texto: `Los retos ya dieron su parte de código; el resto lo da el proyecto del rango: llevas ${ex.proyecto} de ${PASOS_PROYECTO} pasos. Se escribe a mano, como en papel.`, accion: 'examen', boton: 'Seguir el proyecto' };
  if (ex && ex.repaso && !estado.foco) return { id: 'repaso-examen', titulo: `Repasa lo que fallaste en el examen`, texto: `Te quedan ${ex.repaso} ${ex.repaso === 1 ? 'pregunta' : 'preguntas'} del examen de «${ex.nombre}». Respóndelas bien para poder repetirlo${ex.espera ? ` (y recupera ${ex.espera} puntos)` : ''}.`, accion: 'examen', boton: 'Repasar' };
  if (ex?.puntosOk && !ex.repaso && !ex.dominioOk && !estado.foco) {
    const f = ex.faltan[0];
    return { id: 'requisito', titulo: `Para el examen te falta «${f.titulo}»`, texto: `${NOMBRE_AREA[f.area]}: ${f.falta}`, accion: 'requisito', req: f, boton: 'Practicarlo' };
  }
  if (ex && ex.disponible && !estado.foco) return { id: 'examen', titulo: `Examen para «${ex.nombre}»`, texto: `Ya tienes los puntos y dominas lo que entra. Para subir de rango, aprueba el examen: ${ex.preguntas} preguntas sin ayuda de código, inglés y habla; hay que acertarlas todas.`, accion: 'examen', boton: 'Ver el examen' };
  if (estado.foco) return { id: 'foco', titulo: 'Estás en tu bloque de foco', texto: `Lee la lección de «${t.titulo}» y resuelve su ejercicio sin interrupciones.`, accion: 'tema', boton: 'Abrir la lección' };
  if (dominados(d, D) >= D.temas.length) return { id: 'fin', titulo: 'Dominaste los diez temas', texto: 'Ya tienes la base de los tres lenguajes. Ahora toca un proyecto tuyo en el laboratorio, y repasar para no olvidar.', accion: 'lab', boton: 'Ir al laboratorio' };
  if (e.retos && !e.ej) return { id: 'ejercicio', titulo: `Te falta el ejercicio de «${t.titulo}»`, texto: 'Ya dominas sus retos. Escribe el ejercicio en el laboratorio para ganar el siguiente cinturón.', accion: 'ejercicio', boton: 'Resolver el ejercicio' };
  if (pend >= 3) return { id: 'repaso', titulo: `Tienes ${pend} repasos para hoy`, texto: 'Son retos que fallaste o aprendiste hace días. Repasarlos a tiempo es lo que hace que no se olviden.', accion: 'repaso', boton: 'Repasar ahora' };
  if (hoy.retos < d.ajustes.meta) { const f = d.ajustes.meta - hoy.retos; return { id: 'retos', titulo: hoy.retos ? `Te faltan ${f} retos para tu meta` : `Hoy toca: ${d.ajustes.meta} retos`, texto: `Tema actual: «${t.titulo}». Unos minutos en cada rato libre bastan.`, accion: 'retos', boton: hoy.retos ? 'Seguir con los retos' : 'Empezar' }; }
  if (I && hoy.ingles < d.ajustes.metaIngles) { const u = unidadActual(d, I), f = d.ajustes.metaIngles - hoy.ingles; return { id: 'ingles', titulo: hoy.ingles ? `Te faltan ${f} ejercicios de inglés` : `Ahora, ${d.ajustes.metaIngles} ejercicios de inglés`, texto: `Unidad ${u.n}: «${u.titulo}». Escuchar, leer y hablar el inglés que usan los programadores.`, accion: 'ingles', boton: 'Practicar inglés' }; }
  if (hoy.foco < 10) return { id: 'foco', titulo: 'Meta de retos cumplida: falta el foco', texto: 'Lo nuevo se aprende escribiendo código con calma. Un bloque al día marca la diferencia.', accion: 'foco', boton: 'Empezar el bloque' };
  return { id: 'hecho', titulo: 'Día completo', texto: 'Retos y foco hechos. Si quieres más, prueba algo tuyo en el laboratorio o adelanta el tema siguiente.', accion: 'lab', boton: 'Ir al laboratorio' };
}

/* ── Estadísticas ── */
function semana(d) { const r = []; for (let k = 6; k >= 0; k--) { const c = diasAtras(k); r.push({ k: c, ...leeDia(d, c) }); } return r; }
function totales(d) {
  let retos = 0, aciertos = 0, foco = 0, segEspera = 0, esperas = 0, perdidas = 0, ingles = 0, inglesOk = 0, jerga = 0;
  for (const x of Object.values(d.dias)) { retos += x.retos; aciertos += x.aciertos; foco += x.foco; segEspera += x.segEspera; esperas += x.esperas; perdidas += x.perdidas; ingles += x.ingles || 0; inglesOk += x.inglesOk || 0; jerga += x.jerga || 0; }
  return { retos, aciertos, foco, segEspera, esperas, perdidas, ingles, inglesOk, jerga, dias: Object.values(d.dias).filter(x => x.retos > 0 || x.foco > 0 || x.ingles > 0 || x.jerga > 0).length };
}

/* ── Código para pasar el progreso a otro dispositivo ── */
const aBase64 = s => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64'));
const deBase64 = s => (typeof atob === 'function' ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, 'base64').toString('utf8'));
const codigoProgreso = d => 'DOJO1:' + aBase64(JSON.stringify(d));
function leeCodigoProgreso(txt, D, I, J) {
  const m = /DOJO1:([A-Za-z0-9+/=]+)/.exec(String(txt).replace(/\s+/g, ''));
  if (!m) throw new Error('Ese texto no es un código de progreso del Dojo. Tiene que empezar por DOJO1:');
  let d; try { d = JSON.parse(deBase64(m[1])); } catch (e) { throw new Error('El código está incompleto. Cópialo entero otra vez.'); }
  if (!d || typeof d !== 'object' || ![1, 2, 3, 4].includes(d.v) || !d.dias || typeof d.dias !== 'object' || Array.isArray(d.dias)) throw new Error('El código no tiene el formato del Dojo.');
  return normaliza(d, D, I, J);
}

/* Progreso v5 por lenguaje. El contenedor de la pantalla actual sigue usando su API de rangos. */
const NIVEL_TITULOS = [
  ['Aprendiz', 'Empieza su ruta de programación.'],
  ['Iniciado', 'Hace cálculos con variables y operaciones.'],
  ['Estudiante de código', 'Procesa entradas y toma decisiones.'],
  ['Programador en formación', 'Resuelve problemas con bucles.'],
  ['Programador principiante', 'Organiza código con funciones, colecciones y texto.'],
  ['Programador intermedio', 'Modela datos, actualiza colecciones y valida reglas.'],
  ['Programador avanzado', 'Implementa y compara algoritmos.'],
  ['Desarrollador de aplicaciones', 'Integra entrada, lógica y salida mediante contratos definidos.'],
  ['Desarrollador profesional', 'Reproduce, localiza y corrige fallos en código ajeno.'],
  ['Ingeniero de software', 'Escribe pruebas que detectan fallos.'],
  ['Programador senior', 'Revisa y refactoriza código.'],
  ['Arquitecto de software', 'Diseña sistemas modulares con contratos definidos.'],
  ['Ingeniero de élite', 'Resuelve problemas de eficiencia y mantiene lo aprendido.']
];
const REGISTRO_NIVELES = new Map([
  ['python', { nombre: 'Python', tipo: 'lenguaje', motor: 'py', maximo: 13, servidor: true }],
  ['cpp', { nombre: 'C++', tipo: 'lenguaje', motor: 'cpp', maximo: 13, servidor: false }],
  ['js', { nombre: 'JavaScript', tipo: 'lenguaje', motor: 'js', maximo: 5, servidor: false }],
  ['php', { nombre: 'PHP', tipo: 'lenguaje', motor: 'php', maximo: 5, servidor: true }],
  ['html', { nombre: 'HTML', tipo: 'herramienta', motor: 'html' }],
  ['css', { nombre: 'CSS', tipo: 'herramienta', motor: 'css' }],
  ['pseint', { nombre: 'PSeInt', tipo: 'herramienta', motor: 'ps' }]
]);
const PAGO_NIVEL = Object.freeze({ dominio: 200, entrega: 150, ingles: 25, habla: 25, examen: 100 });
const TAREAS_HTML = { estructura: 'html-regiones', 'formulario-accesible': 'html-correo' };
const ANCHOS_CSS = { 'composicion-estrecha': 360, 'composicion-amplia': 1024 };
const TAREAS_PSEINT = {
  entradas: 'doble', decisiones: 'mayor-edad', bucles: 'contar-numeros',
  funciones: 'cuadrado', arreglos: 'menor-arreglo'
};
const RUBRICAS_INSIGNIA = {
  html: Object.keys(TAREAS_HTML),
  css: Object.keys(ANCHOS_CSS),
  pseint: Object.keys(TAREAS_PSEINT),
  frontend: ['html', 'css', 'interaccion-js', 'teclado', 'adaptable'],
  fullstack: ['interfaz-api', 'validacion', 'manejo-errores', 'persistencia']
};
const datosNivel = () => ({
  D: catalogo('Dojo', './contenido.js'), I: catalogo('Ingles', './ingles.js'), J: catalogo('Habla', './habla.js')
});
const nivelVisible = n => NIVEL_TITULOS[n - 1]
  ? { nivel: n, nombre: NIVEL_TITULOS[n - 1][0], descripcion: NIVEL_TITULOS[n - 1][1] } : null;
const idsRuta = tipo => [...REGISTRO_NIVELES].filter(([, x]) => x.tipo === tipo).map(([id]) => id);
function catalogoNiveles() {
  return [...REGISTRO_NIVELES].map(([id, datos]) => ({
    id, ...datos, niveles: datos.tipo === 'lenguaje' ? NIVEL_TITULOS.map((_, i) => ({
      ...nivelVisible(i + 1), disponible: i < datos.maximo
    })) : []
  }));
}

function validaSeleccion(seleccion) {
  const filtra = (lista, tipo) => Array.isArray(lista)
    ? idsRuta(tipo).filter(id => lista.includes(id)) : [];
  const lenguajes = filtra(seleccion?.lenguajes, 'lenguaje');
  const herramientas = filtra(seleccion?.herramientas, 'herramienta');
  return { ok: lenguajes.length > 0, lenguajes, herramientas };
}

const listaRuta = x => Array.isArray(x) ? x : [];
const casosNivel = (enunciado, casos) => ({
  enunciado, pruebas: casos.map(([entradas, salida]) => ({ entradas: entradas.map(String), salida }))
});
const bancoNivel = () => catalogo('Avanzado', './avanzado.js');
const motorLocal = () => catalogo('Motor', './motor.js');
function proyectoNivel(n, id) {
  if (n > 5) return bancoNivel().planNivel(n).proyecto;
  if (id === 'js' || id === 'php') return Escritos.proyectosWeb[n];
  const proyecto = Escritos.proyectoDe(RANGOS[n - 1].proyectoId);
  const pasos = [...proyecto.pasos];
  if (n === 2) pasos.push(casosNivel(
    'Lee la cuenta y calcula el total con una propina del 10 % con división entera. Muestra solo el total.',
    [[[80], '88'], [[19], '20'], [[0], '0']]));
  if (n === 3) pasos.push(casosNivel(
    'Lee una nota entera. Muestra «aprobado» desde 5 y «suspendido» por debajo. Escribe «nota no válida» si está fuera de 0 a 10 o si la entrada no es un entero.',
    [[[4], 'suspendido'], [[5], 'aprobado'], [[6], 'aprobado'], [[11], 'nota no válida'], [['abc'], 'nota no válida']]));
  if (n === 4) pasos.push(
    casosNivel('Usa un bucle contado para sumar desde 1 hasta el número leído. Muestra solo la suma.',
      [[[0], '0'], [[1], '1'], [[5], '15']]),
    casosNivel('Usa un bucle condicional para sumar los números leídos hasta un cero. Muestra solo la suma.',
      [[[0], '0'], [[3, 0], '3'], [[2, -4, 6, 0], '4']]));
  if (n === 5) pasos.push(
    casosNivel('Escribe una función que cuente las vocales de una palabra en minúsculas. Lee una palabra y muestra solo esa cantidad.',
      [[['sol'], '1'], [['aeiou'], '5'], [['rhythm'], '0']]),
    casosNivel('Escribe una función que detecte palíndromos. Lee una palabra y muestra solo «sí» o «no».',
      [[['a'], 'sí'], [['radar'], 'sí'], [['ab'], 'no']]),
    casosNivel('Integra las dos funciones. Lee tres palabras, guárdalas en una colección y, para cada una, imprime longitud, cantidad de vocales y si es palíndromo, separados por espacios.',
      [[['oso', 'sol', 'a'], '3 2 sí\n3 1 no\n1 1 sí'],
        [['rhythm', 'aeiou', 'radar'], '6 0 no\n5 5 no\n5 2 sí']]));
  return { ...proyecto, pasos };
}
const motorNivel = id => REGISTRO_NIVELES.get(id)?.motor;
const disponibleNivel = (id, n) => Number.isInteger(n) && n >= 1 && n <= REGISTRO_NIVELES.get(id)?.maximo;
const temasNivel = (D, n) => D.temas.slice(0, RANGOS[n - 1].examen.temas);
const tareasDelTema = (tema, lang) => Escritos.tareas.filter(t => t.tema === tema && t.sol[lang]);
const tareaReservada = (tema, lang) => tareasDelTema(tema, lang)[0];
function tareasPracticaNivel(id, tema) {
  return disponibleNivel(id, 2) ? tareasDelTema(tema, motorNivel(id)).slice(1).map(t => t.id) : [];
}
function practicaValida(D, lang, tema, muestra) {
  if (typeof muestra?.ok !== 'boolean') return false;
  if (muestra.tipo === 'escribe') {
    return propias(Escritos.porId, muestra.id) && Escritos.porId[muestra.id].tema === tema &&
      !!Escritos.porId[muestra.id].sol[lang] && muestra.id !== tareaReservada(tema, lang)?.id;
  }
  return muestra.tipo === 'reto' && propias(D.porId, muestra.id) && D.porId[muestra.id].tema === tema &&
    D.plantillasNivel(lang).includes(D.porId[muestra.id]) && Number.isInteger(muestra.semilla) &&
    muestra.semilla > 0 && muestra.semilla < 0x80000000;
}
function claveMuestra(D, lang, m) {
  if (m.tipo === 'escribe') return 'escribe:' + m.id;
  const t = D.porId[m.id], parametros = t.gen(D.rng(m.semilla));
  return JSON.stringify([m.id, D.codigoNivel(t, lang, parametros), t.entradas?.(parametros)]);
}
function anotaMuestra(lista, m, D, lang) {
  const clave = claveMuestra(D, lang, m);
  // Cambiar de formato o repetir el mismo caso no crea una muestra adicional.
  const anterior = lista.find(x => claveMuestra(D, lang, x) === clave);
  if (anterior) {
    if (m.tipo !== 'escribe' || anterior.ok || !m.ok) return false;
    anterior.ok = true;
    return true;
  }
  const familia = lista.filter(x => x.tipo === m.tipo && x.id === m.id);
  const sobra = familia.length >= 3 ? familia[0] : lista.length >= 8 ? lista[0] : null;
  if (sobra) lista.splice(lista.indexOf(sobra), 1);
  lista.push({ tipo: m.tipo, id: m.id, ...(m.tipo === 'reto' ? { semilla: m.semilla } : {}), ok: m.ok });
  return true;
}

function normalizaNiveles(d) {
  const origen = d?.v === 5 ? d : null;
  const { D } = datosNivel();
  const { lenguajes, herramientas } = validaSeleccion(origen);
  const out = { v: 5, lenguajes: lenguajes.length ? lenguajes : idsRuta('lenguaje').slice(0, 1),
    herramientas, rutas: {}, insignias: {} };
  for (const id of idsRuta('lenguaje')) {
    const r = origen?.rutas?.[id];
    if (!r || !disponibleNivel(id, 2)) continue;
    const lang = motorNivel(id);
    const ruta = rutaVacia();
    if (disponibleNivel(id, 13)) {
      const hoy = hoyClave();
      for (const familia of D.plantillas.filter(t => D.langsDe(t).includes(lang))) {
        const fecha = r.vistoCodigo?.[familia.id];
        if (fechaPasada(fecha, hoy)) ruta.vistoCodigo[familia.id] = fecha;
        const q = r.retencionCodigo?.[familia.id];
        if (diasPermitidos(q, hoy) && q.dia <= fecha) ruta.retencionCodigo[familia.id] = { ...q };
      }
      ruta.retencionCodigo = Object.fromEntries(Object.entries(ruta.retencionCodigo)
        .sort(([, a], [, b]) => a.dia.localeCompare(b.dia)).slice(-fechasRetencion.muestras));
    }
    for (const t of D.temas) {
      const muestras = listaRuta(r.temas?.[t.id]).slice(-8).filter(m => practicaValida(D, lang, t.id, m));
      if (muestras.length) {
        ruta.temas[t.id] = [];
        for (const m of muestras) anotaMuestra(ruta.temas[t.id], m, D, lang);
      }
    }
    const max = REGISTRO_NIVELES.get(id).maximo;
    for (let n = 2; n <= max; n++) {
      const p = proyectoNivel(n, id);
      if (n > 5) {
        const grupos = bancoNivel().planNivel(n).grupos;
        const permitidos = grupos.flatMap(g => [...g.tareas, ...g.preguntas]).map(x => x.id);
        ruta.avanzadas[n] = permitidos.filter(k => listaRuta(r.avanzadas?.[n]).includes(k));
        const hoy = hoyClave();
        const fallos = grupos.flatMap(g => g.preguntas)
          .filter(q => r.preguntasFalladas?.[n]?.[q.id] === hoy);
        if (fallos.length) ruta.preguntasFalladas[n] = Object.fromEntries(fallos.map(q => [q.id, hoy]));
      }
      const pasos = listaRuta(r.entregas?.[n]);
      const corte = pasos.findIndex(x => x !== true);
      ruta.entregas[n] = p.pasos.slice(0, corte < 0 ? pasos.length : corte).map(() => true);
      const pagos = r.pagos?.[n];
      const entregaCompleta = ruta.entregas[n].length === p.pasos.length;
      const dominioCompleto = n <= 5 || gruposPendientes(ruta, n).length === 0;
      ruta.pagos[n] = Object.keys(PAGO_NIVEL).filter(k => listaRuta(pagos).includes(k) &&
        (k !== 'entrega' || entregaCompleta) && (k !== 'dominio' || dominioCompleto) &&
        (k !== 'examen' || (entregaCompleta && dominioCompleto && Object.keys(PAGO_NIVEL).every(x => listaRuta(pagos).includes(x)))));
      if (!ruta.pagos[n].includes('examen')) break;
    }
    const siguiente = nivelRuta(ruta) + 1;
    if (r.repaso?.nivel === siguiente && disponibleNivel(id, siguiente) && semillaValida(r.repaso.semilla)) {
      const bancoVariable = siguiente > 5 && r.repaso.bancoVariable === true;
      const plan = preguntasNivel(id, siguiente, r.repaso.semilla, bancoVariable);
      const pendientes = [...new Set(listaRuta(r.repaso.pendientes).filter(i => Number.isInteger(i) && i >= 0 && i < plan.length))];
      if (pendientes.length) {
        ruta.repaso = { nivel: siguiente, semilla: r.repaso.semilla, pendientes };
        if (bancoVariable) ruta.repaso.bancoVariable = true;
        const hoy = hoyClave();
        for (const i of pendientes) {
          const fallo = r.repaso.fallosLectura?.[i];
          if (plan[i].area !== 'lectura' || !fechaPasada(fallo?.dia, hoy) || !semillaValida(fallo.intentos)) continue;
          (ruta.repaso.fallosLectura ||= {})[i] = { dia: fallo.dia, intentos: fallo.intentos };
        }
      }
    }
    out.rutas[id] = ruta;
  }
  for (const id of Object.keys(RUBRICAS_INSIGNIA)) {
    const x = origen?.insignias?.[id];
    if (!idEntregaValido(x?.entrega)) continue;
    if (id === 'fullstack' && (!out.insignias.frontend || x.entrega === out.insignias.frontend.entrega ||
        !REGISTRO_NIVELES.get(x.servidor)?.servidor)) continue;
    out.insignias[id] = { entrega: x.entrega, ...(id === 'fullstack' ? { servidor: x.servidor } : {}) };
  }
  return out;
}

function seleccionaNiveles(d, seleccion) {
  const s = validaSeleccion(seleccion);
  if (!s.ok) return false;
  const anterior = normalizaNiveles(d.niveles);
  d.niveles = { ...anterior, lenguajes: s.lenguajes, herramientas: s.herramientas };
  return true;
}

const rutaVacia = () => ({ temas: {}, entregas: {}, pagos: {}, avanzadas: {}, preguntasFalladas: {}, vistoCodigo: {}, retencionCodigo: {}, repaso: null });
function gruposPendientes(ruta, nivel) {
  const hechos = ruta.avanzadas?.[nivel] || [];
  return bancoNivel().planNivel(nivel).grupos.filter(g => [...g.tareas, ...g.preguntas].some(x => !hechos.includes(x.id)));
}
function retencionNivel(d, ruta) {
  return {
    codigo: estadoRetencion({ retencion: { codigo: ruta.retencionCodigo } }, 'codigo'),
    ingles: estadoRetencion(d, 'ingles'),
    habla: estadoRetencion(d, 'habla')
  };
}
function guardaRetencionNivel(ruta, familia, ok) {
  const hoy = hoyClave();
  const anterior = ruta.vistoCodigo[familia];
  ruta.vistoCodigo[familia] = hoy;
  const q = { dia: hoy, anterior, ok };
  if (!diasPermitidos(q, hoy)) return;
  delete ruta.retencionCodigo[familia];
  ruta.retencionCodigo[familia] = q;
  const ids = Object.keys(ruta.retencionCodigo);
  if (ids.length > fechasRetencion.muestras) delete ruta.retencionCodigo[ids[0]];
}
const nivelRuta = ruta => 1 + Object.values(ruta.pagos).filter(p => p.includes('examen')).length;
function dominioNivel(ruta, temas) {
  return temas.filter(t => {
    const m = ruta.temas[t.id] || [];
    const aciertos = m.filter(x => x.ok);
    return m.length < 8 || aciertos.length < 7 || !aciertos.some(x => x.tipo === 'escribe') ||
      new Set(aciertos.filter(x => x.tipo === 'reto').map(x => x.id)).size < 3;
  }).map(t => t.id);
}
function estadoNivel(d, id) {
  if (!d?.niveles?.lenguajes?.includes(id)) return null;
  const ruta = d.niveles.rutas[id] || rutaVacia(), nivel = nivelRuta(ruta), siguiente = nivel + 1;
  const maximo = REGISTRO_NIVELES.get(id).maximo;
  const puntos = Object.values(ruta.pagos).flat().reduce((total, k) => total + PAGO_NIVEL[k], 0);
  const base = { id, ...nivelVisible(nivel), maximo, puntos, siguiente: nivelVisible(siguiente), requisitos: null, examenDisponible: false };
  if (!disponibleNivel(id, siguiente)) return base;
  const { D, I, J } = datosNivel(), cupos = RANGOS[siguiente - 1].examen;
  const temas = siguiente > 5 ? gruposPendientes(ruta, siguiente).map(g => g.id) : dominioNivel(ruta, temasNivel(D, siguiente));
  const retencion = siguiente === 13 ? retencionNivel(d, ruta) : null;
  const p = proyectoNivel(siguiente, id), pasos = ruta.entregas[siguiente]?.length || 0;
  const unidades = I.unidades.slice(0, cupos.unidades).filter(u => !estadoUnidad(d, I, u.id).dominada).map(u => u.id);
  const bloques = J.bloques.slice(0, cupos.bloques).filter(b => !estadoBloque(d, J, b.id).dominado).map(b => b.id);
  const requisitos = { temas, entrega: { id: p.id, pasos, total: p.pasos.length }, unidades, bloques,
    ...(retencion && { retencion }),
    repaso: ruta.repaso?.pendientes.length || 0, pagados: [...(ruta.pagos[siguiente] || [])] };
  return { ...base, requisitos, examenDisponible: !temas.length && pasos === p.pasos.length &&
    !unidades.length && !bloques.length && !requisitos.repaso && (!retencion || Object.values(retencion).every(x => x.cumple)) };
}

function acreditaNivel(d, id) {
  const e = estadoNivel(d, id);
  if (!e?.requisitos) return 0;
  const { temas, entrega, unidades, bloques } = e.requisitos;
  const ruta = d.niveles.rutas[id] ||= rutaVacia();
  const pagos = ruta.pagos[e.siguiente.nivel] ||= [];
  const cumplidos = { dominio: !temas.length, entrega: entrega.pasos === entrega.total, ingles: !unidades.length, habla: !bloques.length };
  let puntos = 0;
  for (const [k, ok] of Object.entries(cumplidos)) if (ok && !pagos.includes(k)) {
    pagos.push(k);
    puntos += PAGO_NIVEL[k];
  }
  return puntos;
}

function registraPracticaNivel(d, id, tema, muestra) {
  const e = estadoNivel(d, id), { D } = datosNivel(), lang = motorNivel(id);
  if (e?.requisitos && e.siguiente.nivel > 5 && muestra?.lang === lang) {
    if (muestra.tipo === 'reto' && muestra.formato !== 'traducir' && practicaValida(D, lang, tema, muestra)) {
      const ruta = d.niveles.rutas[id] ||= rutaVacia();
      guardaRetencionNivel(ruta, muestra.id, muestra.ok);
      return 0;
    }
    return registraAvanzada(d, id, e.siguiente.nivel, tema, muestra);
  }
  if (!e?.requisitos || muestra?.lang !== lang || muestra.formato === 'traducir' ||
      !temasNivel(D, e.siguiente.nivel).some(t => t.id === tema)) return null;
  if (muestra.tipo === 'escribe') {
    if (!practicaValida(D, lang, tema, { ...muestra, ok: false }) || typeof muestra.codigo !== 'string') return null;
    const tarea = Escritos.porId[muestra.id];
    if (lang === 'py') {
      const py = catalogo('PythonLab', './python-lab.js');
      const ok = py?.tomaCorreccionPractica?.(Escritos.prepara(muestra.codigo, lang, D), tarea.pruebas);
      if (typeof ok === 'boolean') return guardaPracticaNivel(d, id, tema, { ...muestra, ok }, D, lang);
    }
    const correccion = Escritos.corrige(muestra.codigo, lang, tarea.pruebas, D);
    if (correccion instanceof Promise) {
      return correccion.then(({ ok }) => {
        const actual = estadoNivel(d, id);
        if (actual?.siguiente.nivel !== e.siguiente.nivel || !actual.requisitos) return null;
        return guardaPracticaNivel(d, id, tema, { ...muestra, ok }, D, lang);
      });
    }
    muestra = { ...muestra, ok: correccion.ok };
  } else if (!practicaValida(D, lang, tema, muestra)) return null;
  return guardaPracticaNivel(d, id, tema, muestra, D, lang);
}

function guardaPracticaNivel(d, id, tema, muestra, D, lang) {
  const ruta = d.niveles.rutas[id] ||= rutaVacia();
  if (muestra.tipo === 'reto' && disponibleNivel(id, 13)) guardaRetencionNivel(ruta, muestra.id, muestra.ok);
  if (!anotaMuestra(ruta.temas[tema] ||= [], muestra, D, lang)) return 0;
  return acreditaNivel(d, id);
}

function semillaPracticaAvanzada(id, pregunta, hoy) {
  const clave = hoy + ':' + id + ':' + pregunta;
  let hash = 2166136261;
  for (const c of clave) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return (hash >>> 0) || 1;
}

function practicaAvanzada(d, id) {
  const e = estadoNivel(d, id);
  if (!e?.requisitos || e.siguiente.nivel <= 5) return [];
  const ruta = d.niveles.rutas[id], nivel = e.siguiente.nivel;
  const hechos = ruta?.avanzadas?.[nivel] || [];
  const A = bancoNivel(), hoy = hoyClave();
  return A.planNivel(e.siguiente.nivel).grupos.map(g => ({ id: g.id, titulo: g.titulo,
    tareas: g.tareas.map(t => ({ id: t.id, enunciado: t.enunciado, hecho: hechos.includes(t.id) })),
    preguntas: g.preguntas.map(q => ({ id: q.id, hecho: hechos.includes(q.id),
      semilla: semillaPracticaAvanzada(id, q.id, hoy),
      bloqueadaHasta: ruta?.preguntasFalladas?.[nivel]?.[q.id] === hoy ? sumaDias(hoy, 1) : null })) }));
}

function preguntaAvanzada(id, nivel, pregunta, semilla) {
  if (!disponibleNivel(id, nivel) || nivel <= 5 || !semillaValida(semilla)) return null;
  return bancoNivel().preguntaNivel(nivel, pregunta, motorNivel(id), semilla, motorLocal());
}

function registraAvanzada(d, id, nivel, tema, muestra) {
  const A = bancoNivel(), lang = motorNivel(id);
  const grupo = A.planNivel(nivel).grupos.find(g => g.id === tema);
  if (!grupo) return null;
  const ruta = d.niveles.rutas[id] ||= rutaVacia();
  const hechos = (ruta.avanzadas[nivel] ||= []);
  let ok;
  if (muestra.tipo === 'tarea-avanzada' && typeof muestra.codigo === 'string') {
    const t = grupo.tareas.find(t => t.id === muestra.id);
    if (!t) return null;
    ok = A.corrigeNivel(t, muestra.codigo, lang, motorLocal()).ok;
  } else if (muestra.tipo === 'lectura-avanzada' && grupo.preguntas.some(q => q.id === muestra.id)) {
    if (hechos.includes(muestra.id)) return { ok: true, puntos: 0 };
    const hoy = hoyClave(), semilla = semillaPracticaAvanzada(id, muestra.id, hoy);
    if (muestra.semilla !== semilla || ruta.preguntasFalladas?.[nivel]?.[muestra.id] === hoy) return null;
    const pregunta = preguntaAvanzada(id, nivel, muestra.id, semilla);
    if (!pregunta || !Number.isInteger(muestra.opcion) || !propias(pregunta.opciones, muestra.opcion)) return null;
    ok = muestra.opcion === pregunta.correcta;
    if (!ok) {
      ruta.preguntasFalladas ||= {};
      (ruta.preguntasFalladas[nivel] ||= {})[muestra.id] = hoy;
      return { ok, puntos: 0, bloqueadaHasta: sumaDias(hoy, 1) };
    }
  } else return null;
  if (!ok || hechos.includes(muestra.id)) return { ok, puntos: 0 };
  hechos.push(muestra.id);
  return { ok, puntos: acreditaNivel(d, id) };
}

function consignaNivel(d, id) {
  const e = estadoNivel(d, id);
  if (!e?.requisitos) return null;
  const p = proyectoNivel(e.siguiente.nivel, id);
  const resultado = { id: p.id, titulo: p.titulo, pasos: p.pasos.map(x => x.enunciado) };
  if (e.siguiente.nivel <= 5) return resultado;
  return { ...resultado, actividades: p.pasos.map(x => ({ id: x.id, inicio: x.inicio?.[motorNivel(id)] || '',
    presupuesto: x.presupuesto?.[motorNivel(id)] })) };
}

function entregaNivel(d, id, paso, codigo) {
  const e = estadoNivel(d, id), pendiente = e?.requisitos?.entrega;
  if (!pendiente || paso !== pendiente.pasos || paso >= pendiente.total || typeof codigo !== 'string') return null;
  const p = proyectoNivel(e.siguiente.nivel, id);
  const lang = motorNivel(id);
  const resultado = e.siguiente.nivel > 5
    ? bancoNivel().corrigeNivel(p.pasos[paso], codigo, lang, motorLocal())
    : Escritos.corrige(codigo, lang, p.pasos[paso].pruebas, datosNivel().D);
  if (resultado instanceof Promise) {
    return resultado.then(correccion => {
      const actual = estadoNivel(d, id);
      if (actual?.siguiente.nivel !== e.siguiente.nivel || actual.requisitos?.entrega.pasos !== paso) return null;
      return guardaEntregaNivel(d, id, e.siguiente.nivel, correccion);
    });
  }
  return guardaEntregaNivel(d, id, e.siguiente.nivel, resultado);
}

function guardaEntregaNivel(d, id, nivel, { ok, resultados }) {
  if (!ok) return { ok, resultados, puntos: 0 };
  const ruta = d.niveles.rutas[id] ||= rutaVacia();
  (ruta.entregas[nivel] ||= []).push(true);
  return { ok, resultados, puntos: acreditaNivel(d, id) };
}

const semillaValida = x => Number.isInteger(x) && x > 0 && x <= 0xffffffff;
function preguntasNivel(id, nivel, semilla, bancoVariable = true) {
  const { D, I, J } = datosNivel(), lang = motorNivel(id);
  if (nivel > 5) return preguntasAvanzadasNivel(id, nivel, semilla, D, I, J, bancoVariable);
  const anterior = RANGOS[nivel - 2].examen?.temas || 0;
  const temas = temasNivel(D, nivel);
  const r = I.rng(semilla);
  const plan = planExamen(D, I, nivel - 1, semilla, { sale: false }, J, Escritos);
  return plan.map(q => {
    if (!q.tema) return q;
    const t = temas.find(t => t.id === q.tema);
    if (q.area === 'escribe') return { ...q, spec: { ...q.spec, tarea: tareaReservada(t.id, lang).id, lang } };
    const tpl = r.pick(D.plantillasNivel(lang).filter(p => p.tema === t.id));
    // La práctica usa semillas en el espacio bajo y el examen en el alto.
    const seed = 0x80000000 + q.spec.seed;
    return { ...q, nueva: temas.indexOf(t) >= anterior, spec: { tpl: tpl.id, lang, tipo: 'salida', seed } };
  });
}

function preguntasAvanzadasNivel(id, nivel, semilla, D, I, J, bancoVariable) {
  const A = bancoNivel(), lang = motorNivel(id), r = I.rng(semilla);
  const nuevaSemilla = () => Math.floor(r.f() * 0x7fffffff) + 1;
  const examen = planExamen(D, I, nivel - 1, semilla, { sale: false }, J, Escritos);
  const transversal = examen.filter(q => q.area === 'ingles' || q.area === 'habla');
  // Los repasos guardados antes de ampliar el banco conservan los índices de su examen.
  const banco = A.bancoExamenNivel(nivel, !bancoVariable);
  const deLectura = (q, n, nueva) => ({ area: 'lectura', nueva,
    spec: { nivel: n, id: q.id, lang, seed: nuevaSemilla(), avanzada: true } });
  const lecturas = bancoVariable ? r.shuffle(banco.preguntas).slice(0, nivel === 12 ? 4 : 2) : banco.preguntas;
  const propiasNivel = lecturas.map(q => deLectura(q, nivel, true));
  const codigos = r.shuffle(banco.tareas).slice(0, nivel <= 7 ? 2 : 1);
  for (const t of codigos) {
    const seed = nuevaSemilla();
    propiasNivel.push(nivel === 13
      ? { area: 'algoritmo', nueva: true, competencia: t.competencia, spec: { id: t.id, nivel, lang, seed, avanzada: true } }
      : { area: 'escribe-av', nueva: true, competencia: t.competencia, spec: { tarea: t.id, nivel, lang, seed, avanzada: true } });
  }
  const previas = nivel === 6 ? preguntasNivel(id, 5, semilla).filter(q => q.area === 'codigo').slice(0, 2)
    : r.shuffle(A.bancoExamenNivel(nivel - 1, !bancoVariable).preguntas).slice(0, 2).map(q => deLectura(q, nivel - 1, false));
  return r.shuffle([...propiasNivel, ...previas.map(q => ({ ...q, nueva: false })), ...transversal]);
}

function planExamenNivel(d, id, semilla) {
  const e = estadoNivel(d, id);
  if (!e?.examenDisponible || !semillaValida(semilla)) return null;
  return { id, nivel: e.siguiente.nivel, semilla, preguntas: preguntasNivel(id, e.siguiente.nivel, semilla) };
}

function actividadExamenAvanzado(spec) {
  if (!spec?.avanzada || !['py', 'cpp'].includes(spec.lang) || !semillaValida(spec.seed)) return null;
  const t = bancoNivel().bancoExamenNivel(spec.nivel).tareas.find(t => t.id === (spec.tarea || spec.id));
  if (!t) return null;
  return { id: t.id, enunciado: t.enunciado, inicio: t.inicio?.[spec.lang] || '', presupuesto: t.presupuesto?.[spec.lang] };
}

function corrigeEscrituraAvanzada(d, intento, indice, codigo) {
  const { id, nivel, semilla } = intento || {};
  const e = estadoNivel(d, id);
  if (nivel <= 5 || e?.siguiente?.nivel !== nivel || !e.requisitos || !semillaValida(semilla) ||
      !Number.isInteger(indice) || typeof codigo !== 'string') return null;
  const repaso = d.niveles.rutas[id]?.repaso;
  const esRepaso = repaso?.nivel === nivel && repaso.semilla === semilla && repaso.pendientes.includes(indice);
  if (!e.examenDisponible && !esRepaso) return null;
  const q = preguntasNivel(id, nivel, semilla, !esRepaso || repaso.bancoVariable === true)[indice];
  if (q?.area !== 'escribe-av' && q?.area !== 'algoritmo') return null;
  const A = bancoNivel(), t = A.bancoExamenNivel(nivel).tareas.find(t => t.id === (q.spec.tarea || q.spec.id));
  return A.corrigeNivel(t, codigo, q.spec.lang, motorLocal(), q.spec.seed);
}

function registraExamenNivel(d, intento, resultados) {
  const { id, nivel, semilla } = intento || {};
  const plan = planExamenNivel(d, id, semilla);
  if (!plan || nivel !== plan.nivel || !Array.isArray(resultados) || resultados.length !== plan.preguntas.length ||
      !Array.from(resultados).every(x => typeof x === 'boolean')) return null;
  let puntos = acreditaNivel(d, id);
  const ruta = d.niveles.rutas[id];
  const pendientes = resultados.flatMap((ok, i) => ok ? [] : [i]);
  if (pendientes.length) {
    ruta.repaso = { nivel, semilla, pendientes };
    if (nivel > 5) ruta.repaso.bancoVariable = true;
  } else {
    ruta.pagos[nivel].push('examen');
    puntos += PAGO_NIVEL.examen;
  }
  return { aprobado: !pendientes.length, puntos, nivel: nivelRuta(ruta) };
}

function repasoNivel(d, id, indice, respuesta) {
  const e = estadoNivel(d, id), repaso = d?.niveles?.rutas[id]?.repaso;
  if (!e?.requisitos || !repaso?.pendientes.includes(indice)) return null;
  const plan = preguntasNivel(id, repaso.nivel, repaso.semilla, repaso.bancoVariable === true);
  const pregunta = plan[indice];
  if (pregunta.area === 'lectura' && pregunta.spec.avanzada) {
    return repasoLecturaAvanzada(d, id, plan, repaso, indice, respuesta);
  }
  if (respuesta === true) cierraRepasoNivel(d, id, repaso, indice);
  return pregunta;
}

function cierraRepasoNivel(d, id, repaso, indice) {
  repaso.pendientes.splice(repaso.pendientes.indexOf(indice), 1);
  if (repaso.fallosLectura) delete repaso.fallosLectura[indice];
  if (!repaso.pendientes.length) d.niveles.rutas[id].repaso = null;
}

function repasoLecturaAvanzada(d, id, plan, repaso, indice, respuesta) {
  const { spec, nueva } = plan[indice];
  const delNivel = q => q.area === 'lectura' && q.spec.nivel === spec.nivel;
  const vistas = new Set(plan.filter(delNivel).map(q => q.spec.id));
  const banco = bancoNivel().bancoExamenNivel(spec.nivel).preguntas.filter(q => !vistas.has(q.id));
  const { I } = datosNivel();
  const variantes = I.rng(repaso.semilla).shuffle(banco);
  const posicion = plan.slice(0, indice).filter(delNivel).length;
  const hoy = hoyClave(), fallo = repaso.fallosLectura?.[indice];
  const bloqueada = fallo?.dia === hoy;
  const intentos = fallo?.intentos || 0;
  const avance = bloqueada ? intentos - 1 : intentos;
  const variante = variantes[(posicion + avance) % variantes.length];
  const actividad = { area: 'lectura', nueva, spec: { ...spec, id: variante.id },
    bloqueadaHasta: bloqueada ? sumaDias(hoy, 1) : null };
  if (bloqueada || respuesta?.spec?.id !== variante.id || respuesta.spec.seed !== spec.seed ||
      !Number.isInteger(respuesta.opcion)) return actividad;
  const pregunta = preguntaAvanzada(id, spec.nivel, variante.id, spec.seed);
  if (!propias(pregunta.opciones, respuesta.opcion)) return actividad;
  const resuelto = respuesta.opcion === pregunta.correcta;
  if (resuelto) cierraRepasoNivel(d, id, repaso, indice);
  else {
    (repaso.fallosLectura ||= {})[indice] = { dia: hoy, intentos: Math.min(intentos + 1, 0xffffffff) };
    actividad.bloqueadaHasta = sumaDias(hoy, 1);
  }
  return { ...actividad, resuelto };
}

const idEntregaValido = id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(id);
function reglasInsignias() {
  return Object.fromEntries(Object.entries(RUBRICAS_INSIGNIA).map(([id, reglas]) => [id, [...reglas]]));
}
function consignaPseint(regla) {
  if (!propias(TAREAS_PSEINT, regla)) return null;
  const tarea = Escritos.porId[TAREAS_PSEINT[regla]];
  return { id: tarea.id, enunciado: tarea.enunciado };
}
async function acreditaInsignia(d, id, entrega, verifica, servidor) {
  const v5 = d?.niveles, reglas = propias(RUBRICAS_INSIGNIA, id) && RUBRICAS_INSIGNIA[id];
  const habilitada = () => v5 && d.niveles === v5 && !v5.insignias[id] &&
    (id === 'frontend' || (id === 'fullstack' ? v5.insignias.frontend && v5.insignias.frontend.entrega !== entrega &&
      REGISTRO_NIVELES.get(servidor)?.servidor && v5.lenguajes.includes(servidor) : v5.herramientas.includes(id)));
  if (!reglas || !idEntregaValido(entrega) || typeof verifica !== 'function' || !habilitada()) return false;
  for (const regla of reglas) {
    const ancho = id === 'css' ? ANCHOS_CSS[regla] : undefined;
    const resultado = await verifica(regla, entrega, ancho);
    if (regla === 'persistencia') {
      if (typeof resultado?.abre !== 'function') return false;
      const primera = await resultado.abre();
      if (typeof primera?.guarda !== 'function') return false;
      const dato = 'Solicitud ' + Math.random().toString(36).slice(2);
      await primera.guarda(dato);
      const segunda = await resultado.abre();
      if (segunda === primera || typeof segunda?.recupera !== 'function' || await segunda.recupera() !== dato) return false;
    } else if (id === 'html') {
      const { W } = bancos();
      const ejercicio = W.ejercicios.find(x => x.id === TAREAS_HTML[regla]);
      if (typeof resultado !== 'string' || !ejercicio?.pruebas.every(prueba => W.compruebaEstructura(resultado, prueba))) return false;
    } else if (id === 'css') {
      const columnas = ancho === ANCHOS_CSS['composicion-estrecha'] ? 1 : 2;
      if (resultado?.columnas !== columnas || resultado.desborda !== false) return false;
    } else if (id === 'pseint') {
      const tarea = Escritos.porId[TAREAS_PSEINT[regla]];
      if (typeof resultado !== 'string' || !Escritos.corrige(resultado, 'ps', tarea.pruebas, datosNivel().D).ok) return false;
    } else if (resultado !== true) return false;
  }
  if (!habilitada()) return false;
  v5.insignias[id] = { entrega, ...(id === 'fullstack' ? { servidor } : {}) };
  return true;
}

function perfilCompaneros(d) {
  const { D, I, J } = datosNivel(), v = normalizaNiveles(d?.niveles);
  const nombre = limpiaPerfil(d?.perfil).nombre;
  return {
    nombre: nombre && !nombre.includes('@') ? nombre : '',
    lenguajes: v.lenguajes.map(id => ({ id, ...nivelVisible(nivelRuta(v.rutas[id] || rutaVacia())),
      maximo: REGISTRO_NIVELES.get(id).maximo })),
    herramientas: v.herramientas.map(id => ({
      id, acreditada: !!v.insignias[id],
      completados: id === 'pseint' ? D.temas.filter(t => t.ejercicios.some(x => d?.ejercicios?.[x.id]?.ps === true)).length :
        (bancos().W?.ejercicios || []).filter(x => x.lang === id && !!d?.web?.hechos?.[x.id]).length
    })),
    insignias: Object.keys(RUBRICAS_INSIGNIA).filter(id => propias(v.insignias, id)),
    ingles: { dominadas: d?.ingles?.unidades ? unidadesDominadas(d, I) : 0, total: I.unidades.length },
    habla: { dominados: d?.jerga?.bloques ? bloquesDominados(d, J) : 0, total: J.bloques.length }
  };
}

const Nucleo = {
  niveles: { catalogo: catalogoNiveles, validaSeleccion, normaliza: normalizaNiveles, selecciona: seleccionaNiveles,
    estado: estadoNivel, PUNTOS: PAGO_NIVEL, acredita: acreditaNivel, tareasPractica: tareasPracticaNivel, registraPractica: registraPracticaNivel,
    practicaAvanzada, preguntaAvanzada, actividadExamenAvanzado, corrigeEscrituraAvanzada, consigna: consignaNivel, entrega: entregaNivel, planExamen: planExamenNivel, registraExamen: registraExamenNivel, repaso: repasoNivel,
    reglasInsignias, consignaPseint, acreditaInsignia, perfilCompaneros }, VERSION, LANGS, INTERVALOS, RANGOS, PUNTOS, hoyClave, sumaDias, diasAtras, NUEVO, normaliza, estadoTema, dominados, temaActual, racha, dia, leeDia,
  PASOS_PROYECTO, registraPaso, rangoDe, rangoActual, estadoExamen, planExamen, registraExamen, registraRepasoExamen, registraFallo, multaExamen, sumaPuntos,
  estadoBloque, bloquesDominados, bloqueActual, pendientesJerga, registraJerga, apuntaTarjeta, pendientes, debiles, registraReto, registraEjercicio, ejercicioHecho, siguientePaso, semana, totales, codigoProgreso, leeCodigoProgreso,
  estadoUnidad, unidadesDominadas, unidadActual, pendientesIngles, registraIngles, registraConversacion,
  AREAS, REPARTO, NOMBRE_AREA, topes, estadoAreas, requisitosDominio, requisitosRango,
  cuposExamen, duracionExamen, sumaPuntosWeb, registraEvaluacionWeb, registraLogro, estadoRetencion };
if (typeof module !== 'undefined' && module.exports) module.exports = Nucleo; else raiz.Nucleo = Nucleo;
})(typeof window !== 'undefined' ? window : globalThis);
