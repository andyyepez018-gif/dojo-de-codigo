// node pruebas/simulacion-rangos.js
'use strict';
const assert = require('node:assert/strict');
globalThis.Motor = require('../motor.js');
const D = require('../contenido.js'), I = require('../ingles.js'), J = require('../habla.js');
const E = require('../escribir.js'), A = require('../avanzado.js'), W = require('../web.js');
const N = require('../nucleo.js');
const Fecha = Date;
const origen = Date.UTC(2026, 0, 1, 12);
let ahora = origen;
class Reloj extends Fecha {
  constructor(v) { super(typeof v === 'string' && v.endsWith('T12:00:00') ? v + 'Z' : (v ?? ahora)); }
  getFullYear() { return this.getUTCFullYear(); }
  getMonth() { return this.getUTCMonth(); }
  getDate() { return this.getUTCDate(); }
  setDate(n) { return this.setUTCDate(n); }
}
const horizonte = 1100;
const hoy = n => { ahora = origen + n * 86400000; };
function rng(semilla) {
  let n = semilla;
  return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
}
const perfiles = [
  { nombre: 'Constante', min: 20, p: 0.70, semilla: 3 },
  { nombre: 'Intensivo', min: 120, p: 0.85, semilla: 5 },
  { nombre: 'Granjero', min: 120, p: 1, semilla: 7, granja: true },
  { nombre: 'Código sin inglés', min: 20, p: 0.85, semilla: 11, sinIngles: true },
  { nombre: 'Acierto fijo bajo', min: 20, p: 0.50, semilla: 13, fijo: true },
  { nombre: 'Solo web', min: 120, p: 0.90, semilla: 17, web: true },
  { nombre: 'Pausa y vuelta', min: 20, p: 0.70, semilla: 3, pausa: [60, 120] }
];
const seg = { codigo: 97, ingles: 77, habla: 75, ejercicio: 180, conversa: 115, paso: 270,
  tarea: 300, lectura: 95, web: 300, pasoWeb: 525, evalWeb: 400, mantenimiento: 1400,
  revision: 105, tests: 1200, refactor: 1100, diseno: 2300, decisiones: 105, algoritmo: 1550, integracion: 3150 };
const tema = new Map(D.temas.map(t => [t.id, t]));
const banco = {
  codigo: D.temas.map(t => ({ id: t.id, opcion: D.plantillas.filter(p => p.tema === t.id)
    .flatMap(p => D.langsDe(p).map(lang => ({ tpl: p.id, lang, tema: t.id, clave: p.id + '|' + lang }))) })),
  ingles: I.unidades.map(u => ({ id: u.id, opcion: I.items(u).map(x => ({ unidad: u.id, item: x.clave, clave: x.clave })) })),
  habla: J.bloques.map(b => ({ id: b.id, opcion: J.items(b).map(x => ({ bloque: b.id, item: x.clave, clave: x.clave })) }))
};
const alcance = { codigo: 'temas', ingles: 'unidades', habla: 'bloques' };
// Guarda una cohorte de tarjetas para dejar que envejezcan aunque haya sesiones largas todos los días.
const cohortesRetencion = Object.fromEntries(Object.entries(banco).map(([area, lista]) => [area,
  lista.flatMap(t => t.opcion.slice(0, 2).map(x => ({ t, x }))).slice(0, 16)]));
const clavesReserva = Object.fromEntries(Object.entries(cohortesRetencion).map(([area, lista]) =>
  [area, new Set(lista.map(({ x }) => x.clave))]));
const rutaSoloWeb = [
  ...W.ejercicios.map(x => d => N.sumaPuntosWeb(d, { tipo: 'ejercicio', id: x.id })),
  ...Object.entries(W.evaluaciones).map(([lang, qs]) => d => N.registraEvaluacionWeb(d, lang, qs.length, qs.length)),
  ...W.proyectos.flatMap(p => [
    ...p.pasos.map(s => d => N.sumaPuntosWeb(d, { tipo: 'paso', id: s.id })),
    d => N.sumaPuntosWeb(d, { tipo: 'proyecto', id: p.id })
  ])
];
const registrar = {
  codigo: (d, x) => N.registraReto(d, D, x),
  ingles: (d, x) => N.registraIngles(d, I, x),
  habla: (d, x) => N.registraJerga(d, J, x)
};
const domina = {
  codigo: (d, id) => N.estadoTema(d, D, id).dominado,
  ingles: (d, id) => N.estadoUnidad(d, I, id).dominada,
  habla: (d, id) => N.estadoBloque(d, J, id).dominado
};
const contadores = (d, area) => area === 'codigo' ? d.temas : area === 'ingles' ? d.ingles.unidades : d.jerga.bloques;
const tarjetas = (d, area) => area === 'codigo' ? d.tarjetas : area === 'ingles' ? d.ingles.tarjetas : d.jerga.tarjetas;
const logro = (d, tipo, id, lang) => !!d.logros[tipo + ':' + id] && (!lang || d.logros[tipo + ':' + id].langs.includes(lang));
const destrezas = { mant: ['mantenimiento', A.mantenimiento, 4], revision: ['revision', A.revision, 4],
  tests: ['tests', A.escribirPruebas, 2], refactor: ['refactor', A.refactorizacion, 2],
  diseno: ['diseno', A.diseno, 2], decisiones: ['decisiones', A.cuestionario, 8], algoritmos: ['algoritmo', A.algoritmos, 4] };
function entrega(d, ex, sinIngles) {
  const itemAv = (x, tipo, lang = x.lang) => ({ fuente: tipo, coste: seg[tipo], aplica: ok =>
    N.registraLogro(d, { tipo, id: x.id, lang, opcion: x.correcta, estresOk: ok, ok }) });
  const proyectoWeb = p => {
    const siguiente = p.pasos[d.web.pasos[p.id]?.length || 0];
    return siguiente ? { fuente: 'pasoWeb', coste: seg.pasoWeb, aplica: ok => N.sumaPuntosWeb(d, { tipo: 'paso', id: siguiente.id, ok }) }
      : { fuente: 'proyectoWeb', coste: 60, aplica: ok => N.sumaPuntosWeb(d, { tipo: 'proyecto', id: p.id, ok }) };
  };
  const practicaWeb = lang => {
    const ejerc = W.ejercicios.filter(x => x.lang === lang);
    const hechos = ejerc.filter(x => d.web.hechos[x.id]);
    const x = ejerc.find(x => !hechos.some(h => h.nivel === x.nivel)) || ejerc.find(x => x.nivel >= 4 && !d.web.hechos[x.id]);
    if (x) return { fuente: 'web', coste: seg.web, aplica: ok => N.sumaPuntosWeb(d, { tipo: 'ejercicio', id: x.id, ok }) };
    if (d.web.evaluaciones[lang] !== 1) return { fuente: 'evalWeb', coste: seg.evalWeb, aplica: ok =>
      N.registraEvaluacionWeb(d, lang, W.evaluaciones[lang].length - Number(!ok), W.evaluaciones[lang].length) };
  };
  if (ex.proyectoId && !ex.proyectoHecho) return { fuente: 'proyecto', coste: seg.paso, aplica: ok => N.registraPaso(d, ex.rango, ex.proyecto, ok) };
  for (const f of ex.faltan) {
    if (f.requisito === 'temas') {
      const t = tema.get(f.id);
      if (d.temas[t.id]?.intentos >= 5 && !N.estadoTema(d, D, t.id).ej)
        return { fuente: 'ejercicio', coste: seg.ejercicio, aplica: ok => ok ? N.registraEjercicio(d, D, t.ejercicios[0].id, 'py') : N.registraFallo(d, N.PUNTOS.ejercicioFallo, 'codigo') };
    }
    if (f.requisito === 'unidades' && !sinIngles && d.ingles.unidades[f.id]?.intentos >= 5 && !d.ingles.unidades[f.id].conversa) {
      const u = I.porId[f.id];
      return { fuente: 'conversa', coste: seg.conversa, aplica: ok => N.registraConversacion(d, I, u.id, { turnos: u.dialogo.length, bien: u.dialogo.length - (ok ? 0 : 2) }) };
    }
    if (f.requisito === 'av:6' || f.requisito === 'av:7') {
      const tareas = A.tareas.filter(x => x.competencia === f.id);
      const lecturas = A.lectura.filter(x => x.competencia === f.id);
      for (const [i, lang] of [...new Set(tareas.flatMap(t => t.langs))].entries()) {
        const t = tareas.filter(x => x.langs.includes(lang))[i] || tareas.find(x => x.langs.includes(lang));
        if (!logro(d, 'tarea', t.id, lang)) return itemAv(t, 'tarea', lang);
        const l = lecturas.find(x => x.langs.includes(lang));
        if (!logro(d, 'lectura', l.id, lang)) return itemAv(l, 'lectura', lang);
      }
    }
    if (f.requisito.startsWith('web:')) {
      const p = W.proyectos.find(x => x.id === f.id);
      const act = p ? proyectoWeb(p) : practicaWeb(f.id);
      if (act) return act;
    }
    if (f.requisito === 'integracion:10') return itemAv(A.tareas.find(x => x.id === f.id), 'tarea', f.id.startsWith('constructores') ? 'cpp' : 'py');
    if (f.requisito === 'fullstack') return itemAv(A.integracion, 'integracion');
    if (destrezas[f.requisito]) {
      const [tipo, items] = destrezas[f.requisito];
      let x;
      if (tipo === 'decisiones') {
        const c = A.porCompetencia(12).find(c => !items.some(x => x.competencia === c.id && logro(d, tipo, x.id)));
        x = items.find(x => x.competencia === c?.id);
      }
      x ||= items.find(x => !logro(d, tipo, x.id));
      if (x) return itemAv(x, tipo, tipo === 'algoritmo' ? x.langs[items.indexOf(x) % x.langs.length] : x.lang);
    }
  }
  return null;
}
function invariantes(d) {
  assert(d.puntos >= N.RANGOS[d.rangoMax].min);
  if (!d.tramo) { assert.equal(d.rangoMax, 12); return; }
  assert.equal(d.tramo.k, d.rangoMax + 1);
  assert.equal(d.puntos, N.RANGOS[d.rangoMax].min + N.AREAS.reduce((s, a) => s + d.tramo[a], 0));
  for (const a of N.AREAS) assert(d.tramo[a] >= 0 && d.tramo[a] <= N.topes(d.tramo.k)[a]);
}
function simula(p) {
  hoy(0);
  const azar = rng(p.semilla), dias = [0], pruebas = [], fuentes = {};
  let d = N.normaliza(null, D, I, J), activo = 0, trabajo = null, pendiente = null;
  const areas = N.AREAS.filter(a => a !== 'ingles' || !p.sinIngles);
  const prob = (a, id) => p.fijo ? p.p : 0.997 - (0.997 - p.p) * Math.exp(-(contadores(d, a)[id]?.intentos || 0) / 17);
  const añade = (fuente, f) => {
    const antes = d.puntos, res = f();
    fuentes[fuente] = (fuentes[fuente] || 0) + d.puntos - antes;
    return res;
  };
  for (let n = 1; n <= horizonte && d.rangoMax < 12; n++) {
    hoy(n);
    if (p.pausa && n >= p.pausa[0] && n < p.pausa[1]) continue;
    if (p.pausa && n === p.pausa[1]) d = N.leeCodigoProgreso(N.codigoProgreso(d), D, I, J);
    activo++;
    if (p.web) {
      añade('web', () => rutaSoloWeb[(n - 1) % rutaSoloWeb.length](d));
      continue;
    }
    if (p.granja) {
      const ex = N.estadoExamen(d);
      if (!ex.proyectoHecho) añade('proyecto', () => N.registraPaso(d, ex.rango, ex.proyecto, true));
      for (let i = 0; i < 4; i++) for (const a of areas) añade(a, () => registrar[a](d, { ...banco[a][0].opcion[0], ok: true }));
      continue;
    }
    let ex = N.estadoExamen(d), queda = p.min * 60;
    if (ex.disponible) {
      const plan = pendiente?.plan || N.planExamen(D, I, ex.rango, n * 97 + p.semilla, { sale: false }, J, E);
      const coste = N.duracionExamen(plan) * 60;
      if (!pendiente) pendiente = { plan, reserva: 0 };
      // Ahorra el presupuesto de sesiones para reservar una sola sentada de examen.
      if (queda + pendiente.reserva < coste) { pendiente.reserva += queda; continue; }
      queda -= coste - pendiente.reserva; pendiente = null;
      let probTotal = 1;
      const respuestas = plan.map(q => {
        const a = q.tema ? 'codigo' : q.unidad ? 'ingles' : q.bloque ? 'habla' : null;
        const chance = a ? prob(a, q.tema || q.unidad || q.bloque) : (p.fijo ? p.p : Math.min(0.985, 0.94 + (p.p - 0.7) * 0.2));
        probTotal *= chance;
        return { area: q.area, ok: azar() < chance };
      });
      const fallos = plan.filter((q, i) => !respuestas[i].ok).map(q => ({ area: q.area, spec: { ...q.spec, ...(q.area === 'escribe' ? { lang: 'py' } : {}) } }));
      const res = añade('examen', () => N.registraExamen(d, ex.rango, { areas: respuestas, fallos, total: plan.length, bien: plan.length - fallos.length }));
      pruebas.push({ k: ex.rango, aprob: res.aprobado, p: probTotal });
      if (res.aprobado) { dias.push(n); trabajo = null; }
      if (d.rangoMax === 12) break;
      ex = N.estadoExamen(d);
    }
    while (d.examenes.repaso.length && queda >= 30) {
      N.registraRepasoExamen(d, 0, azar() < Math.max(0.8, p.p)); queda -= 30;
    }
    const act = trabajo || entrega(d, ex, p.sinIngles);
    if (act && queda >= 60) {
      const consumir = Math.min(act.resta ?? act.coste, Math.ceil(queda * 0.44));
      act.resta = (act.resta ?? act.coste) - consumir; queda -= consumir;
      trabajo = act.resta ? act : null;
      if (!trabajo) añade(act.fuente, () => act.aplica(azar() < (p.fijo ? p.p : 0.88 + (p.p - 0.7) * 0.5)));
    }
    const gasto = { codigo: 0, ingles: 0, habla: 0 }, visitas = {}, enEspera = new Set();
    const listas = Object.fromEntries(areas.map(a => [a, banco[a].slice(0, ex[alcance[a]])]));
    while (queda >= 75) {
      const saldos = N.estadoAreas(d), faltan = {}, retener = {};
      const posibles = areas.filter(a => {
        if (queda < seg[a] || enEspera.has(a)) return false;
        faltan[a] = listas[a].filter(t => !domina[a](d, t.id));
        retener[a] = ex.rango === 12 && !N.estadoRetencion(d, a).cumple;
        return saldos[a].tiene < saldos[a].tope || faltan[a].length || retener[a];
      });
      posibles.sort((a, b) => gasto[a] / N.REPARTO[a] - gasto[b] / N.REPARTO[b]);
      const a = posibles[0];
      if (!a) break;
      const lista = listas[a];
      let t = faltan[a].find(t => !visitas[t.id]) || faltan[a][0] || lista.slice().sort((x, y) =>
        (visitas[x.id] || 0) - (visitas[y.id] || 0) || (contadores(d, a)[x.id]?.intentos || 0) - (contadores(d, a)[y.id]?.intentos || 0))[0];
      const opciones = ex.rango === 12 ? t.opcion.filter(x => !clavesReserva[a].has(x.clave)) : t.opcion;
      let x = opciones[(contadores(d, a)[t.id]?.intentos || 0) % opciones.length];
      if (retener[a]) {
        const grabadas = tarjetas(d, a), corte = N.diasAtras(14), vigente = N.diasAtras(90), sesiones = d.retencion[a] || {};
        const candidata = cohortesRetencion[a].find(({ x }) => {
          const tarjeta = grabadas[x.clave], muestra = sesiones[x.clave];
          return !tarjeta || (tarjeta.visto <= corte && (!muestra?.ok || muestra.dia < vigente));
        });
        if (candidata) ({ t, x } = candidata);
        else if (!faltan[a].length && saldos[a].tiene === saldos[a].tope) {
          // La próxima revisión elegible llega en otra sesión.
          enEspera.add(a);
          continue;
        }
      }
      añade(a, () => registrar[a](d, { ...x, ok: azar() < prob(a, t.id) }));
      visitas[t.id] = (visitas[t.id] || 0) + 1; gasto[a] += seg[a]; queda -= seg[a];
    }
    invariantes(d);
  }
  return { p, d, dias, activo, fuentes, pruebas, fecha: N.hoyClave() };
}
function main() {
  console.log('Rango | umbral | salto | razón | examen | minutos modelados | proyecto');
  let anterior = 0;
  for (const [k, r] of N.RANGOS.entries()) {
    if (!k) { console.log(r.n + ' | 0'); continue; }
    const salto = r.min - N.RANGOS[k - 1].min, cupos = N.cuposExamen(k);
    const minutos = Math.max(...Array.from({ length: 50 }, (_, i) =>
      N.duracionExamen(N.planExamen(D, I, k, 12345 + i, { sale: !!(i % 2) }, J, E))));
    assert(salto > 0 && salto >= anterior && minutos <= 60);
    console.log([r.n, r.min, salto, anterior ? (salto / anterior).toFixed(2) : '—',
      Object.entries(cupos).map(([a, n]) => a + ':' + n).join(' '), minutos.toFixed(1), r.proyectoId || 'catálogo'].join(' | '));
    anterior = salto;
  }
  const resultados = [];
  for (const perfil of perfiles) {
    const r = simula(perfil);
    const { p, d, dias, activo, fuentes, pruebas, fecha } = r;
    resultados.push(r);
    console.log('\n' + p.nombre + ' · ' + p.min + ' min · p inicial ' + p.p + ' · semilla ' + p.semilla + ' · días activos ' + activo);
    console.log('Días de llegada: ' + N.RANGOS.map((r, k) => dias[k] ?? '—').join(' / '));
    console.log('XP neto por día activo: ' + Object.entries(fuentes).map(([a, x]) => a + ' ' + (x / activo).toFixed(2)).join(' | '));
    console.log('Exámenes (aprobados/intentos y P media): ' + N.RANGOS.slice(1).map((r, i) => {
      const lista = pruebas.filter(x => x.k === i + 1);
      return lista.length ? lista.filter(x => x.aprob).length + '/' + lista.length + ' ' + (100 * lista.reduce((s, x) => s + x.p, 0) / lista.length).toFixed(3) + '%' : '—';
    }).join(' | '));
    console.log('Rango certificado: ' + N.RANGOS[d.rangoMax].n + ' · retención final: ' + N.AREAS.map(a => {
      const r = N.estadoRetencion(d, a, fecha);
      return a + ' ' + r.bien + '/' + r.total;
    }).join(' | '));
  }
  const [constante, intensivo, granjero, sinIngles, flojo, soloWeb] = resultados;
  assert(constante.dias[9] >= 360 && constante.dias[9] <= 550, 'Rango 10 debe llegar entre 360 y 550 días.');
  assert(constante.dias[12] >= 720 && constante.dias[12] <= 1100, 'Rango 13 debe llegar entre 720 y 1100 días.');
  assert(intensivo.dias[12] < constante.dias[12]);
  assert([granjero, sinIngles, flojo].every(x => x.d.rangoMax <= 1) && soloWeb.d.rangoMax < 4);
  assert(W.proyectos.every(p => soloWeb.d.web.hechos[p.id]) &&
    Object.keys(W.evaluaciones).every(lang => soloWeb.d.web.evaluaciones[lang] === 1));
  console.log('Objetivo de llegada constante: 360–550 días al rango 10 y 720–1100 al rango 13. Horizonte: ' + horizonte);
}
if (require.main === module) {
  globalThis.Date = Reloj;
  try { main(); } finally { globalThis.Date = Fecha; }
}

async function simulaNiveles() {
  const L = N.niveles, { dominio, transversales } = require('./niveles.test.js');
  const catalogo = L.catalogo();
  const idiomas = catalogo.filter(x => x.tipo === 'lenguaje').map(x => x.id);
  const herramientas = catalogo.filter(x => x.tipo === 'herramienta').map(x => x.id);
  const elige = (opciones, mascara) => opciones.filter((_, i) => mascara & (1 << i));
  const preparacion = N.NUEVO();
  transversales(preparacion);
  await dominio(preparacion, 'python');
  const codigos = E.proyectoDe(2).pasos.map(x => x.sol.py).concat('n=int(input())\nprint(n+n//10)');
  codigos.forEach((codigo, i) => assert(L.entrega(preparacion, 'python', i, codigo).ok));
  const plan = L.planExamen(preparacion, 'python', 314);
  assert(L.registraExamen(preparacion, plan, plan.preguntas.map(() => true)).aprobado);

  const html = W.ejercicios.filter(x => ['html-regiones', 'html-correo'].includes(x.id)).map(x => x.solucion).join('');
  let configuraciones = 0;
  for (let i = 1; i < 1 << idiomas.length; i++) {
    const lenguajes = elige(idiomas, i);
    for (let j = 0; j < 1 << herramientas.length; j++) {
      const d = structuredClone(preparacion), seleccion = elige(herramientas, j);
      assert(L.selecciona(d, { lenguajes, herramientas: seleccion }));
      const avance = () => lenguajes.map(id => [L.estado(d, id).nivel, L.estado(d, id).puntos]);
      const antes = avance();
      for (const id of seleccion) {
        const verifica = (regla, entrega, ancho) => {
          if (id === 'pseint') return E.porId[L.consignaPseint(regla).id].sol.ps;
          if (id === 'html') return html;
          return { columnas: ancho === 360 ? 1 : 2, desborda: false };
        };
        assert(await L.acreditaInsignia(d, id, 'taller-' + id, verifica));
      }
      assert.deepEqual(avance(), antes);
      for (const id of lenguajes.filter(id => id !== 'python')) {
        for (let k = 1; k <= 40; k++) {
          assert.equal(L.registraPractica(d, id, 'salida',
            { tipo: 'reto', id: 'dos-lineas', lang: 'cpp', formato: 'traducir', semilla: k, ok: true }), null);
          const lang = catalogo.find(x => x.id === id).motor;
          L.registraPractica(d, id, 'salida',
            { tipo: 'reto', id: 'dos-lineas', lang, semilla: 17, ok: true });
          assert.equal(d.niveles.rutas[id].temas.salida.length, 1);
        }
        assert.equal(L.planExamen(d, id, 314), null);
        assert.equal(L.estado(d, id).nivel, 1);
      }
      configuraciones++;
    }
  }
  assert.equal(configuraciones, 120);
  console.log('Niveles · 15 selecciones de lenguajes × 8 de herramientas · 120 configuraciones sin ascensos indebidos');
}
if (require.main === module) simulaNiveles().catch(error => { console.error(error); process.exitCode = 1; });
