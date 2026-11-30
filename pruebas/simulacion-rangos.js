// node pruebas/simulacion-rangos.js [ruta/al/nucleo-anterior.js]
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
globalThis.Motor = require('../motor.js');
const D = require('../contenido.js');
const I = require('../ingles.js');
const J = require('../habla.js');
const E = require('../escribir.js');
const directorio = path.join(__dirname, '..');
const origen = Date.UTC(2026, 0, 1, 12);
let fecha = origen;
class Reloj extends Date {
  constructor(...args) {
    if (!args.length) super(fecha);
    else if (typeof args[0] === 'string' && args[0].endsWith('T12:00:00')) super(args[0] + 'Z');
    else super(...args);
  }
  static now() { return fecha; }
  getFullYear() { return this.getUTCFullYear(); }
  getMonth() { return this.getUTCMonth(); }
  getDate() { return this.getUTCDate(); }
  setDate(n) { return this.setUTCDate(n); }
}
function carga(codigo) {
  const modulo = { exports: {} };
  vm.runInNewContext(codigo, { module: modulo, Date: Reloj, Buffer, Escribir: E });
  return modulo.exports;
}
const N = carga(fs.readFileSync(path.join(directorio, 'nucleo.js'), 'utf8'));
const B = process.argv[2] ? carga(fs.readFileSync(process.argv[2], 'utf8')) : null;
const dia = n => { fecha = origen + n * 86400000; };
function rng(semilla) {
  let x = semilla >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}
const plantillas = t => D.plantillas.filter(p => p.tema === t.id);
const teclado = t => plantillas(t).flatMap(p => D.langsDe(p).map(lang => ({ tema: t.id, tpl: p.id, lang })));
const retoFacil = { tema: 'salida', tpl: 'comas', lang: 'py', tipo: 'completa', ok: true };
const ingFacil = { unidad: 'u1', item: 'u1:hello', ok: true };
const jergaFacil = { bloque: 'b1', item: 'b1:variable', ok: true };
const nuevo = n => n.normaliza(null, D, I, J);
const conversa = (n, d, u, bien = u.dialogo.length) => n.registraConversacion(d, I, u.id, { turnos: u.dialogo.length, bien });
const suma = (veces, f) => Array.from({ length: veces }, (_, i) => f(i)).reduce((a, b) => a + b, 0);
const alto = n => n.normaliza({ v: 2, puntos: 30000, rangoMax: 9, examenes: {} }, D, I, J);
function examenInicial(n) {
  const d = nuevo(n);
  for (const t of D.temas.slice(0, 2)) {
    n.registraEjercicio(d, D, t.ejercicios[0].id, 'py');
    for (const r of teclado(t).slice(0, 8)) n.registraReto(d, D, { ...r, ok: true });
  }
  const u = I.unidades[0], b = J.bloques[0];
  conversa(n, d, u);
  for (const x of I.items(u).slice(0, 8)) n.registraIngles(d, I, { unidad: u.id, item: x.clave, ok: true });
  for (const x of J.items(b).slice(0, 8)) n.registraJerga(d, J, { bloque: b.id, item: x.clave, ok: true });
  for (let paso = 0; paso < n.PASOS_PROYECTO; paso++) n.registraPaso(d, 1, paso, true);
  for (const [a, x] of Object.entries(n.estadoAreas(d))) n.sumaPuntos(d, x.tope - x.tiene, a);
  assert(n.estadoExamen(d).disponible);
  return d;
}
const casos = [
  ['Mismo completa + combo + metas', n => {
    const d = alto(n);
    return suma(50, () => n.registraReto(d, D, retoFacil).puntos);
  }, N.PUNTOS.completa],
  ['Mismo ítem de inglés', n => {
    const d = alto(n);
    return suma(50, () => n.registraIngles(d, I, ingFacil).puntos);
  }, N.PUNTOS.ingles],
  ['Mismo ítem de habla', n => {
    const d = alto(n);
    return suma(50, () => n.registraJerga(d, J, jergaFacil).puntos);
  }, N.PUNTOS.jerga],
  ['Repetir conversación', n => {
    const d = alto(n); conversa(n, d, I.unidades[0]);
    return suma(20, () => conversa(n, d, I.unidades[0]).puntos);
  }, 0],
  ['Metas con fallos (saldo inicial cero)', n => {
    const d = nuevo(n);
    for (let i = 0; i < d.ajustes.meta; i++) n.registraReto(d, D, { ...retoFacil, ok: false });
    for (let i = 0; i < d.ajustes.metaIngles; i++) n.registraIngles(d, I, { ...ingFacil, ok: false });
    return d.puntos;
  }, 0],
  ['Foco sin evidencia de aprendizaje', n => {
    const d = nuevo(n);
    n.dia(d).foco += 60;
    return n.sumaPuntos(d, 60 * n.PUNTOS.focoMin, 'codigo').delta;
  }, 0],
  ['El mismo ejercicio de laboratorio en varios idiomas', n => {
    const d = alto(n); n.registraEjercicio(d, D, 'salida-1', 'ps');
    return n.registraEjercicio(d, D, 'salida-1', 'py').puntos;
  }, 0],
  ['Repetición sube dominio sin variedad', n => {
    const d = nuevo(n);
    n.registraEjercicio(d, D, 'salida-1', 'py'); conversa(n, d, I.unidades[0]);
    for (let i = 0; i < 8; i++) {
      n.registraReto(d, D, retoFacil); n.registraIngles(d, I, ingFacil); n.registraJerga(d, J, jergaFacil);
    }
    return Number(n.estadoTema(d, D, 'salida').dominado) + Number(n.estadoUnidad(d, I, 'u1').dominada) + Number(n.estadoBloque(d, J, 'b1').dominado);
  }, 0],
  ['Recobrar dominio vuelve a pagar', n => {
    const d = alto(n), t = D.temas[0], retos = teclado(t).slice(0, 10);
    n.registraEjercicio(d, D, t.ejercicios[0].id, 'py');
    for (const r of retos) n.registraReto(d, D, { ...r, ok: true });
    for (const r of retos.slice(0, 3)) n.registraReto(d, D, { ...r, ok: false });
    assert(!n.estadoTema(d, D, t.id).dominado);
    const p = d.puntos;
    for (const r of retos) n.registraReto(d, D, { ...r, ok: true });
    assert(n.estadoTema(d, D, t.id).dominado);
    return d.puntos - p;
  }, 0],
  ['Proyecto ajeno o cuarto paso', n => {
    const d = nuevo(n); n.registraPaso(d, 1, 0, true); n.registraPaso(d, 1, 1, true); n.registraPaso(d, 1, 2, true);
    n.registraPaso(d, 1, 3, true); n.registraPaso(d, 2, 0, true);
    return (d.proyectos[1] - 3) + (d.proyectos[2] || 0);
  }, 0],
  ['Salto de examen con una respuesta', n => {
    const d = nuevo(n); n.registraExamen(d, 9, { bien: 1, total: 1 });
    return d.rangoMax;
  }, 0],
  ['Reenvío de examen aprobado', n => {
    const d = alto(n); return n.registraExamen(d, 9, { bien: 1, total: 1 }).puntos;
  }, 0],
  ['Reintentar con deuda y sin repasar', n => {
    const d = examenInicial(n), plan = n.planExamen(D, I, 1, 71, { sale: false }, J, E);
    const fallos = [{ ...plan[0], spec: { ...plan[0].spec, lang: plan[0].spec.lang || 'py' } }];
    const suspendido = n.registraExamen(d, 1, { bien: plan.length - 1, total: plan.length, fallos, areas: plan.map((q, i) => ({ area: q.area, ok: i !== 0 })) });
    assert(!suspendido.aprobado && n.estadoExamen(d).repaso === 1 && n.estadoExamen(d).espera > 0);
    return Number(n.registraExamen(d, 1, { bien: plan.length, total: plan.length, areas: plan.map(q => ({ area: q.area, ok: true })) }).aprobado);
  }, 0],
  ['Repaso inexistente', n => {
    const d = alto(n); return n.registraRepasoExamen(d, 400, true).puntos;
  }, 0],
  ['Repetir una tarjeta y saltar cajas del repaso', n => {
    const d = nuevo(n);
    for (let i = 0; i < 5; i++) n.apuntaTarjeta(d, 'comas', 'py', true);
    return d.tarjetas['comas|py'].caja;
  }, 1],
  ['Oscilación de rango', n => {
    const d = n.normaliza({ v: 2, rangoMax: 1, puntos: 300, examenes: {} }, D, I, J);
    return [n.sumaPuntos(d, -5, 'codigo').cambio, n.sumaPuntos(d, 5, 'codigo').cambio].filter(Boolean).length;
  }, 0],
  ['Déficit de un área consume saldo de otra', n => {
    const d = nuevo(n); n.sumaPuntos(d, 40, 'ingles'); return n.sumaPuntos(d, -20, 'codigo').delta;
  }, 0],
  ['Importación actual sin pruebas de ascenso', n => n.normaliza({ v: 3, puntos: 30000, rangoMax: 9, examenes: {} }, D, I, J).rangoMax, 0],
  ['Importación sin versión ni exámenes', n => n.normaliza({ puntos: 30000 }, D, I, J).rangoMax, 0],
  ['NaN al sumar en rango final (saldo dañado)', n => {
    const d = alto(n); n.sumaPuntos(d, NaN, 'codigo'); return Number(!Number.isFinite(d.puntos));
  }, 0]
];

function invariantes(d) {
  const rango = N.RANGOS[d.rangoMax];
  assert(d.puntos >= rango.min);
  assert.equal(N.rangoActual(d).i, d.rangoMax);
  if (!d.tramo) { assert.equal(d.rangoMax, N.RANGOS.length - 1); return; }
  const topes = N.topes(d.tramo.k);
  assert.equal(d.tramo.k, d.rangoMax + 1);
  assert.equal(d.puntos, rango.min + N.AREAS.reduce((s, a) => s + d.tramo[a], 0));
  for (const a of N.AREAS) assert(d.tramo[a] >= 0 && d.tramo[a] <= topes[a]);
}
const perfiles = [
  { nombre: 'Constante', min: 20, acierto: 0.70, semilla: 3 },
  { nombre: 'Intensivo', min: 120, acierto: 0.85, semilla: 5 },
  { nombre: 'Granjero', min: 120, acierto: 1, semilla: 7, granja: true },
  { nombre: 'Código sin inglés', min: 20, acierto: 0.85, semilla: 11, sinIngles: true },
  { nombre: 'Flojo (acierto fijo)', min: 20, acierto: 0.50, semilla: 13, fijo: true },
  { nombre: 'Pausa y vuelta', min: 20, acierto: 0.70, semilla: 3, pausa: [60, 120] }
];
const horizonte = 540;
const tiempos = { codigo: 97, ingles: 77, habla: 75, ejercicio: 180, paso: 240, conversa: 115, repaso: 27, escritoExamen: 160, preguntaExamen: 23 };
const porcentaje = p => (p > 0 && p < 0.0001 ? (p * 100).toExponential(2) : (p * 100).toFixed(2)) + '%';
const diasMeta = [270, 540];
const techoAcierto = 0.995, escalaPractica = 19;

function simula(p, modelo = N) {
  const N = modelo;
  dia(0);
  let d = nuevo(N), activo = 0;
  const azar = rng(p.semilla), dias = [0], pruebas = [], fuentes = {};
  const areas = N.AREAS.filter(a => !(p.sinIngles && a === 'ingles'));
  const saber = (a, id) => a === 'codigo' ? d.temas[id] : a === 'ingles' ? d.ingles.unidades[id] : d.jerga.bloques[id];
  const prob = (a, id) => p.fijo ? p.acierto : techoAcierto - (techoAcierto - p.acierto) * Math.exp(-(saber(a, id)?.intentos || 0) / escalaPractica);
  const comprueba = () => { if (modelo !== B) invariantes(d); };
  const resultado = (a, id) => azar() < prob(a, id);
  const agrega = (fuente, accion) => {
    const antes = d.puntos;
    const res = accion();
    fuentes[fuente] = (fuentes[fuente] || 0) + d.puntos - antes;
    return res;
  };
  const opciones = {
    codigo: D.temas.map(t => ({ ...t, actividades: teclado(t) })),
    ingles: I.unidades.map(u => ({ ...u, actividades: I.items(u).map(x => ({ unidad: u.id, item: x.clave })) })),
    habla: J.bloques.map(b => ({ ...b, actividades: J.items(b).map(x => ({ bloque: b.id, item: x.clave })) }))
  };
  const registra = {
    codigo: r => N.registraReto(d, D, r),
    ingles: r => N.registraIngles(d, I, r),
    habla: r => N.registraJerga(d, J, r)
  };
  const requiere = { codigo: 'temas', ingles: 'unidades', habla: 'bloques' };
  for (let n = 1; n <= horizonte && dias.length < N.RANGOS.length; n++) {
    dia(n);
    if (p.pausa && n >= p.pausa[0] && n < p.pausa[1]) continue;
    if (p.pausa && n === p.pausa[1]) d = N.leeCodigoProgreso(N.codigoProgreso(d), D, I, J);
    activo++;
    if (p.granja) {
      const ex = N.estadoExamen(d);
      if (!ex.proyectoHecho) agrega('proyecto', () => N.registraPaso(d, ex.rango, ex.proyecto, true));
      agrega('ejercicio', () => N.registraEjercicio(d, D, 'salida-1', 'py'));
      for (let i = 0; i < 30; i++) {
        agrega('codigo', () => registra.codigo(retoFacil));
        agrega('ingles', () => registra.ingles(ingFacil));
        agrega('habla', () => registra.habla(jergaFacil));
        agrega('conversa', () => conversa(N, d, I.unidades[0]));
      }
      N.dia(d).foco += 60;
      agrega('foco', () => N.sumaPuntos(d, 60 * N.PUNTOS.focoMin, 'codigo'));
      comprueba();
      continue;
    }
    const inicial = N.estadoExamen(d);
    let queda = p.min * 60;
    if (inicial.disponible) {
      const plan = N.planExamen(D, I, inicial.rango, n * 97 + p.semilla, { sale: false }, J, E);
      const coste = suma(plan.length, i => plan[i].area === 'escribe' ? tiempos.escritoExamen : tiempos.preguntaExamen);
      assert(coste <= queda);
      queda -= coste;
      let posibilidad = 1;
      const areasExamen = plan.map(q => {
        const area = q.area === 'escribe' ? 'codigo' : q.area;
        const id = q.tema || q.unidad || q.bloque;
        const acierto = prob(area, id);
        posibilidad *= acierto;
        return { area: q.area, ok: azar() < acierto };
      });
      const fallos = plan.filter((q, i) => !areasExamen[i].ok).map(q => ({ ...q, spec: { ...q.spec, lang: q.spec.lang || 'py' } }));
      const res = agrega('examen', () => N.registraExamen(d, inicial.rango, { bien: plan.length - fallos.length, total: plan.length, areas: areasExamen, fallos }));
      pruebas.push({ k: inicial.rango, n, posibilidad, aprobado: res.aprobado });
      if (res.aprobado) dias.push(n);
      comprueba();
      if (dias.length === N.RANGOS.length) break;
    }
    const hechosHoy = {};
    const invertido = { codigo: 0, ingles: 0, habla: 0 };
    while (queda >= tiempos.habla) {
      const ex = N.estadoExamen(d);
      if (ex.disponible) break;
      if (ex.repaso && queda >= tiempos.repaso) {
        agrega('repaso', () => N.registraRepasoExamen(d, 0, azar() < Math.max(p.acierto, 0.85)));
        queda -= tiempos.repaso;
        continue;
      }
      if (!ex.proyectoHecho && queda >= tiempos.paso && !hechosHoy.paso) {
        agrega('proyecto', () => N.registraPaso(d, ex.rango, ex.proyecto, resultado('codigo', D.temas[ex.temas - 1].id)));
        queda -= tiempos.paso; hechosHoy.paso = true;
        continue;
      }
      const candidatas = areas.filter(a => tiempos[a] <= queda).map(a => {
        const pendientes = ex.faltan.filter(x => x.area === a);
        const faltaPuntos = ex.areas[a].tiene < ex.areas[a].tope;
        return { a, pendientes, prioridad: faltaPuntos || pendientes.length ? 1 : 0 };
      }).filter(x => x.prioridad);
      candidatas.sort((x, y) => invertido[x.a] / N.REPARTO[x.a] - invertido[y.a] / N.REPARTO[y.a]);
      if (!candidatas.length) break;
      const { a, pendientes } = candidatas[0];
      const lista = opciones[a].slice(0, ex[requiere[a]]);
      const objetivo = pendientes.find(x => !hechosHoy[a + ':' + x.id]) || pendientes[0];
      const t = objetivo ? lista.find(x => x.id === objetivo.id) : lista.slice().sort((x, y) =>
        (hechosHoy[a + ':' + x.id] || 0) - (hechosHoy[a + ':' + y.id] || 0) ||
        (saber(a, x.id)?.intentos || 0) - (saber(a, y.id)?.intentos || 0))[0];
      const clave = a + ':' + t.id;
      const estado = saber(a, t.id);
      if (a === 'codigo' && !N.estadoTema(d, D, t.id).ej && (estado?.intentos || 0) >= 4 && queda >= tiempos.ejercicio && !hechosHoy['ej:' + t.id]) {
        agrega('ejercicio', () => resultado(a, t.id) ? N.registraEjercicio(d, D, t.ejercicios[0].id, 'py') : N.registraFallo(d, N.PUNTOS.ejercicioFallo, a));
        queda -= tiempos.ejercicio; hechosHoy['ej:' + t.id] = true;
        continue;
      }
      if (a === 'ingles' && !estado?.conversa && (estado?.intentos || 0) >= 4 && queda >= tiempos.conversa && !hechosHoy['conv:' + t.id]) {
        const bien = suma(t.dialogo.length, () => Number(resultado(a, t.id)));
        agrega('conversa', () => conversa(N, d, t, bien));
        queda -= tiempos.conversa; hechosHoy['conv:' + t.id] = true;
        continue;
      }
      const ix = (estado?.intentos || 0) % t.actividades.length;
      agrega(a, () => registra[a]({ ...t.actividades[ix], ok: resultado(a, t.id) }));
      hechosHoy[clave] = (hechosHoy[clave] || 0) + 1;
      queda -= tiempos[a]; invertido[a] += tiempos[a];
    }
    comprueba();
  }
  return { p, d, dias, activo, fuentes, pruebas };
}

function main() {
  console.log('Abusos y controles (base → actual)');
  for (const [nombre, caso, esperado] of casos) {
    const antes = B ? caso(B) : '—', ahora = caso(N);
    assert.equal(ahora, esperado, nombre);
    if (B) assert.notEqual(antes, ahora, nombre);
    console.log(nombre + ': ' + antes + ' → ' + ahora);
  }
  for (const n of [B, N].filter(Boolean)) {
    const d = alto(n), id = D.html[0].id;
    // Misma guardia de finalización usada por el llamador de HTML.
    const finHtml = () => {
      if (d.html[id]) return 0;
      d.html[id] = true;
      return n.sumaPuntos(d, n.PUNTOS.html, 'codigo').delta;
    };
    assert.equal(finHtml(), n.PUNTOS.html);
    assert.equal(finHtml(), 0);
    console.log('HTML verificado, primera y segunda vez: ' + n.PUNTOS.html + ', 0');
  }
  const perfilesMedidos = perfiles.map(p => simula(p));
  const constante = perfilesMedidos[0], granjero = perfilesMedidos.find(x => x.p.granja);
  const constanteBase = B ? simula(constante.p, B) : null;
  const cima = constante.dias.at(-1);
  assert.equal(constante.d.rangoMax, N.RANGOS.length - 1);
  assert(cima >= diasMeta[0] && cima <= diasMeta[1], 'Cima del constante en el rango objetivo: ' + constante.dias.join('/'));
  assert.equal(granjero.d.rangoMax, 0);
  const examenGranjero = N.estadoExamen(granjero.d);
  assert(examenGranjero.puntosOk && examenGranjero.proyectoHecho && !examenGranjero.dominioOk && !examenGranjero.disponible);
  assert.equal(perfilesMedidos.find(x => x.p.sinIngles).d.rangoMax, 0);
  const separacion = (k, n = N) => k > 0 ? n.RANGOS[k].min - n.RANGOS[k - 1].min : 0;
  console.log('\nCurva y auditoría');
  const cohortes = [constante, ...[19, 23, 31, 47].map(semilla => simula({ ...constante.p, semilla }))];
  assert(cohortes.every(x => x.dias[9] >= diasMeta[0] && x.dias[9] <= diasMeta[1]), 'Las semillas de control también entran en el objetivo');
  const cobertura = plan => ['tema', 'unidad', 'bloque'].map(campo => new Set(plan.filter(q => q[campo]).map(q => q[campo])).size);
  console.log('Rango | mínimo | salto | razón | preguntas | temas/unidades/bloques antes→actual | código/inglés/habla | escritura | multa antes→actual | premio | día constante antes→actual | media constante');
  N.RANGOS.forEach((r, k) => {
    const salto = separacion(k), anterior = separacion(k - 1);
    if (k) assert(salto > 0 && salto >= anterior);
    const plan = k ? N.planExamen(D, I, k, 301 + k, { sale: false }, J, E) : [];
    const cuenta = a => plan.filter(q => q.area === a).length;
    const e = r.examen;
    const scope = cobertura(plan);
    if (e) {
      assert.equal(e.nota, 1);
      assert.deepEqual(scope, [e.temas, e.unidades, e.bloques]);
    }
    const antes = B && k ? cobertura(B.planExamen(D, I, k, 301 + k, { sale: false }, J, E)).join('/') + '→' : '';
    const completados = cohortes.filter(x => Number.isInteger(x.dias[k]));
    const media = completados.length ? (completados.reduce((s, x) => s + x.dias[k], 0) / completados.length).toFixed(1) : '—';
    console.log([r.n, r.min, salto, k > 1 ? (salto / anterior).toFixed(2) : '—', plan.length, k ? antes + scope.join('/') : '—',
      k ? [cuenta('codigo') + cuenta('escribe'), cuenta('ingles'), cuenta('habla')].join('/') : '—', cuenta('escribe'),
      k ? (B ? B.multaExamen(k) + '→' : '') + N.multaExamen(k) : '—', k ? N.PUNTOS.examen : 0,
      (B ? (constanteBase.dias[k] ?? '—') + '→' : '') + constante.dias[k],
      media + ' (' + completados.length + '/' + cohortes.length + ')'].join(' | '));
  });
  console.log('Objetivo constante: ' + diasMeta.join('–') + ' días. Horizonte: ' + horizonte + '.');
  console.log('Cima en cohortes constantes (semilla:día): ' + cohortes.map(x => x.p.semilla + ':' + (x.dias[9] ?? '—')).join(' / '));
  console.log('Aprendizaje modelado: techo de acierto ' + porcentaje(techoAcierto) + ', escala ' + escalaPractica + ' intentos por tema/unidad/bloque.');
  console.log('Notas exigidas por examen: ' + [...new Set(N.RANGOS.slice(1).map(r => porcentaje(r.examen.nota)))].join(' / '));
  console.log('Reparto:', JSON.stringify(N.REPARTO), '· esquema:', N.NUEVO().v, '· pasos por proyecto:', N.PASOS_PROYECTO);
  console.log('Política XP:', JSON.stringify(N.PUNTOS));
  console.log('Tiempos en segundos:', JSON.stringify(tiempos));
  for (const x of perfilesMedidos) {
    const diasPorRango = N.RANGOS.map((_, k) => x.dias[k] ?? '—');
    assert(x.dias.every((n, i) => !i || n > x.dias[i - 1]));
    console.log('\n' + x.p.nombre + ' · ' + x.p.min + ' min/día · acierto inicial ' + porcentaje(x.p.acierto) +
      ' · semilla ' + x.p.semilla + ' · días activos ' + x.activo + ' · saldo ' + x.d.puntos);
    console.log('Días por rango: ' + diasPorRango.join(' / '));
    console.log('XP neto/día activo: ' + Object.entries(x.fuentes).map(([f, v]) => f + ' ' + (v / x.activo).toFixed(2)).join(' | '));
    console.log('P(pasar con acierto fijo): ' + N.RANGOS.slice(1).map(r => porcentaje(x.p.acierto ** r.examen.preguntas)).join(' / '));
    console.log('Exámenes simulados (aprobados/intentos, prob. media por intento): ' + N.RANGOS.slice(1).map((r, i) => {
      const pruebas = x.pruebas.filter(q => q.k === i + 1);
      return pruebas.length ? pruebas.filter(q => q.aprobado).length + '/' + pruebas.length + ' ' +
        porcentaje(pruebas.reduce((s, q) => s + q.posibilidad, 0) / pruebas.length) : '—';
    }).join(' | '));
    if (x.p.granja) console.log('Granjero bloqueado: ' + !N.estadoExamen(x.d).disponible + ' · falta ' + N.estadoExamen(x.d).faltan.length + ' requisitos de dominio');
  }
}
main();
