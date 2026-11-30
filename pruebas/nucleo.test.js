// Pruebas del núcleo (sin navegador): node pruebas/nucleo.test.js
globalThis.Motor = require('../motor.js');
const { isDeepStrictEqual } = require('node:util');
const D = require('../contenido.js');
const I = require('../ingles.js');
const J = require('../habla.js');
const E = require('../escribir.js');
const N = require('../nucleo.js');
let bien = 0, mal = 0;
const ok = (nombre, cond, detalle) => { if (cond) bien++; else { mal++; console.log('✗ ' + nombre + (detalle !== undefined ? ' → ' + JSON.stringify(detalle) : '')); } };
const hoy = N.hoyClave(), ayer = N.diasAtras(1);
const retosDe = id => D.plantillas.filter(p => p.tema === id).flatMap(p =>
  D.langsDe(p).map(lang => ({ tema: id, tpl: p.id, lang })));

// 1. Migración desde la versión 1 (la que tiene instalada el usuario)
const v1 = { v: 1, actualizado: 5, puntos: 120, dias: { [ayer]: { retos: 12, aciertos: 9, foco: 25, esperas: 3, perdidas: 1, segEspera: 300 } },
  temas: { salida: { ultimos: [1, 1, 1, 1, 1, 1, 1, 1, 0, 1], intentos: 10, aciertos: 9, ejercicio: { py: true } } },
  repaso: [{ tpl: 'sin-salto', lang: 'ps', tipo: 'salida', seed: 3, desde: 4, dia: ayer }, { tpl: 'no-existe', lang: 'py' }],
  html: { 'html-1': true }, ajustes: { meta: 30, foco: 25, lang: 'py', tema: 'auto' }, plan: { checks: { tiktok: true }, regla: 'Mi regla' } };
const m = N.normaliza(v1, D);
ok('migra ejercicio v1', m.ejercicios['salida-1'] && m.ejercicios['salida-1'].py === true, m.ejercicios);
ok('migra repaso v1 a tarjetas', m.tarjetas['sin-salto|ps'] && m.tarjetas['sin-salto|ps'].caja === 0 && !m.tarjetas['no-existe|py'], m.tarjetas);
ok('conserva ajustes y añade los nuevos', m.ajustes.meta === 30 && m.ajustes.lang === 'py' && m.ajustes.aspecto === 'sistema' && m.ajustes.vibrar === true, m.ajustes);
ok('conserva días, puntos, html y plan', m.dias[ayer].retos === 12 && m.puntos === 120 && m.html['html-1'] && m.plan.checks.tiktok && m.plan.regla === 'Mi regla');
ok('un usuario con historial no ve la bienvenida', m.bienvenida === true);
ok('tema 1 dominado tras migrar', N.estadoTema(m, D, 'salida').dominado === true && N.dominados(m, D) === 1);
ok('racha cuenta ayer', N.racha(m) === 1, N.racha(m));
ok('la tarjeta migrada toca hoy', N.pendientes(m, D).some(x => x.tpl === 'sin-salto'), N.pendientes(m, D));

// 2. Datos dañados o maliciosos no rompen nada
for (const basura of [null, 42, 'hola', [], { dias: 'x', temas: [], ajustes: { meta: 'mucho', tema: '<img onerror=alert(1)>' }, puntos: -5, tarjetas: { 'a|b|c': 1, 'doble|py': { caja: 99, vence: 'ayer' } }, plan: { regla: 'x'.repeat(2000), checks: { '__proto__': true, 'ok-1': true } } }]) {
  const n = N.normaliza(basura, D);
  ok('normaliza ' + JSON.stringify(basura).slice(0, 30), n.v === 4 && n.ajustes.meta === 20 && n.ajustes.tema === 'auto' && n.puntos >= 0 && n.plan.regla.length <= 500 && typeof n.dias === 'object', n);
}
const raro = N.normaliza({ tarjetas: { 'doble|py': { caja: 99, vence: 'ayer', aciertos: 'tres' } } }, D);
ok('tarjeta con datos raros se corrige', raro.tarjetas['doble|py'].caja === 5 && raro.tarjetas['doble|py'].vence === hoy && raro.tarjetas['doble|py'].aciertos === 0, raro.tarjetas);

// 3. Repaso espaciado
const d = N.NUEVO();
let t = N.apuntaTarjeta(d, 'doble', 'py', true, '2026-01-01'); ok('acierto 1 → 1 día', t.caja === 1 && t.vence === '2026-01-02', t);
t = N.apuntaTarjeta(d, 'doble', 'py', true, '2026-01-02'); ok('acierto 2 → 3 días', t.caja === 2 && t.vence === '2026-01-05', t);
t = N.apuntaTarjeta(d, 'doble', 'py', false, '2026-01-05'); ok('fallo → vuelve a la caja 0', t.caja === 0 && t.vence === '2026-01-05' && t.fallos === 1, t);
for (let i = 0; i < 9; i++) t = N.apuntaTarjeta(d, 'doble', 'py', true, t.vence);
ok('la caja no pasa de 5 (35 días)', t.caja === 5 && t.vence === N.sumaDias(t.visto, 35), t);
const vence = t.vence;
t = N.apuntaTarjeta(d, 'doble', 'py', true, t.visto);
ok('repetir una tarjeta antes de vencer no altera su próxima fecha', t.caja === 5 && t.vence === vence);

// 4. Registrar retos, subir de cinturón, puntos débiles
const e = N.normaliza(guardado(8), D, I, J);   // rango alto: hay sitio de sobra para medir lo que da cada cosa
const primerosRetos = retosDe('salida').slice(0, 8);
for (const r of primerosRetos) N.registraReto(e, D, { ...r, ok: true });
ok('8 aciertos sin ejercicio: aún no hay cinturón', N.dominados(e, D) === 0 && N.estadoTema(e, D, 'salida').retos);
ok('el siguiente paso pide el ejercicio', N.siguientePaso(e, D).id === 'ejercicio', N.siguientePaso(e, D));
const r = N.registraEjercicio(e, D, 'salida-2', 'ps');
ok('el ejercicio 2 también cuenta y sube el cinturón', r.nuevo && r.cinturon === 1 && N.temaActual(e, D).id === 'variables', r);
ok('puntos: aciertos por plantilla, ejercicio y cinturón', e.puntos - N.RANGOS[8].min === new Set(primerosRetos.map(r => r.tpl)).size * N.PUNTOS.reto + 50 + 100, e.puntos);
ok('estadística por lenguaje', N.LANGS.every(lang => e.porLang[lang].aciertos === primerosRetos.filter(r => r.lang === lang).length));
for (const tema of D.temas) for (const lang of N.LANGS) {
  const fijo = N.normaliza(null, D, I, J);
  N.registraEjercicio(fijo, D, tema.ejercicios[0].id, lang);
  const elegibles = retosDe(tema.id).filter(r => r.lang === lang);
  for (const tipo of ['salida', 'completa', 'ordenar', 'hueco', 'error', 'traducir']) for (const r of elegibles) {
    const generado = D.generar({ ...r, tipo, seed: 17 });
    if (generado) N.registraReto(fijo, D, { ...r, tipo: generado.tipo, ok: true });
  }
  ok('se puede dominar ' + tema.id + ' sin salir de ' + lang, N.estadoTema(fijo, D, tema.id).dominado);
}
const monoplanta = N.normaliza(null, D, I, J);
N.registraEjercicio(monoplanta, D, 'salida-1', 'py');
for (const lang of N.LANGS) for (const tipo of ['salida', 'completa', 'hueco', 'ordenar']) {
  N.registraReto(monoplanta, D, { tema: 'salida', tpl: 'comas', lang, tipo, ok: true });
}
ok('variar idioma y formato de una sola plantilla no demuestra variedad', N.estadoTema(monoplanta, D, 'salida').n === 8 && !N.estadoTema(monoplanta, D, 'salida').dominado);
const ultimosOcho = N.normaliza(null, D, I, J);
const ventana = { ultimos: [1, 1, 1, 1, 1, 1, 1, 1, 0, 0], intentos: 10, aciertos: 8 };
ultimosOcho.temas.salida = ventana;
ultimosOcho.ingles.unidades.u1 = { ...ventana, conversa: 1 };
ultimosOcho.jerga.bloques.b1 = ventana;
ok('en las tres áreas contar los últimos ocho da 75 %, aunque los últimos diez den 80 %', [
  N.estadoTema(ultimosOcho, D, 'salida'), N.estadoUnidad(ultimosOcho, I, 'u1'), N.estadoBloque(ultimosOcho, J, 'b1')
].every(s => s.n === 8 && s.prop === 0.75));
for (let i = 0; i < 3; i++) N.registraReto(e, D, { tema: 'variables', tpl: 'cambio', lang: 'py', ok: false });
N.registraReto(e, D, { tema: 'variables', tpl: 'cambio', lang: 'ps', ok: true });
const deb = N.debiles(e, D);
ok('puntos débiles', deb.length === 1 && deb[0].tpl === 'cambio' && deb[0].peorLang === 'py' && deb[0].titulo === 'Intercambiar dos variables', deb);

// 5. Siguiente paso
const f = N.NUEVO();
ok('día nuevo: retos', N.siguientePaso(f, D).id === 'retos');
ok('en foco: foco', N.siguientePaso(f, D, { foco: true }).id === 'foco');
N.dia(f).retos = 20;
ok('meta cumplida sin foco: foco', N.siguientePaso(f, D).id === 'foco');
N.dia(f).foco = 25;
ok('día completo', N.siguientePaso(f, D).id === 'hecho');
const g = N.NUEVO(); for (const tpl of ['dos-lineas', 'sin-salto', 'comas']) g.tarjetas[tpl + '|py'] = { caja: 1, vence: ayer, aciertos: 1, fallos: 0, visto: N.diasAtras(2) };
ok('repasos pendientes', N.siguientePaso(g, D).id === 'repaso' && N.pendientes(g, D).length === 3);
g.tarjetas['digitos|py'] = { caja: 1, vence: ayer, aciertos: 1, fallos: 0, visto: N.diasAtras(2) };
ok('no repasa temas que aún no tocan', !N.pendientes(g, D).some(x => x.tpl === 'digitos'));

// 6. Código de progreso: ida y vuelta, también con tildes
e.plan.regla = 'Después de comer, foco. Año, acción, ñ';
const vuelta = N.leeCodigoProgreso(N.codigoProgreso(e), D);
ok('código ida y vuelta', JSON.stringify(vuelta.ejercicios) === JSON.stringify(e.ejercicios) && vuelta.plan.regla === e.plan.regla && vuelta.puntos === e.puntos);
ok('código de la versión 1 también entra', N.leeCodigoProgreso(N.codigoProgreso(v1), D).ejercicios['salida-1'].py === true);
let err = ''; try { N.leeCodigoProgreso('hola', D); } catch (x) { err = x.message; } ok('código malo', /DOJO1/.test(err));
err = ''; try { N.leeCodigoProgreso('DOJO1:abc', D); } catch (x) { err = x.message; } ok('código cortado', /incompleto/.test(err), err);


const A = require('../avanzado.js'), W = require('../web.js');
function guardadoPerfecto(rango, total) { return { dia: hoy, rango, total, bien: total, aprobado: true }; }
function guardado(k) {
  return { v: 4, puntos: N.RANGOS[k].min, examenes: {
    historial: N.RANGOS.slice(1, k + 1).map((r, i) => guardadoPerfecto(i + 1, r.examen.preguntas))
  } };
}
function compruebaTramo(d) {
  if (!d.tramo) return d.rangoMax === 12 && d.puntos >= N.RANGOS[12].min;
  const T = N.topes(d.tramo.k);
  return d.tramo.k === d.rangoMax + 1 && N.AREAS.every(a => d.tramo[a] >= 0 && d.tramo[a] <= T[a]) &&
    d.puntos === N.RANGOS[d.rangoMax].min + N.AREAS.reduce((s, a) => s + d.tramo[a], 0);
}
const esperada = [0, 0, 1, 1, 2, 2, 3, 3, 3, 4];
const umbralesViejos = [0, 300, 1000, 2200, 4000, 6500, 10000, 15000, 22000, 30000];
const notasViejas = [0, 12, 14, 16, 18, 20, 22, 25, 28, 36];
const proyectosViejos = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i + 1, 3]));
for (const [k, nuevo] of esperada.entries()) {
  const historial = notasViejas.slice(1, k + 1).map((n, i) => guardadoPerfecto(i + 1, n));
  const s = N.normaliza({ v: 3, puntos: umbralesViejos[k] + 11, rangoMax: k, proyectos: proyectosViejos, examenes: { historial } }, D, I, J);
  const vuelta = N.leeCodigoProgreso(N.codigoProgreso(s), D, I, J);
  ok('migración v3 del índice ' + k, s.rangoMax === nuevo && s.avisoEscalera.a === N.RANGOS[nuevo].n &&
    s.puntos === N.RANGOS[nuevo].min + 11 && s.puntosEscaleraAnterior === umbralesViejos[k] + 11 &&
    compruebaTramo(s) && vuelta.rangoMax === nuevo && isDeepStrictEqual(vuelta.avisoEscalera, s.avisoEscalera) &&
    isDeepStrictEqual(vuelta.proyectosAnteriores, proyectosViejos), s.avisoEscalera);
  delete s.avisoEscalera;
  ok('el aviso del índice ' + k + ' no reaparece tras consumirlo', !N.normaliza(s, D, I, J).avisoEscalera);
}
ok('un rango previo por puntos no certifica cobertura', [1, 2].every(v => {
  const s = N.normaliza({ v, puntos: 30000 }, D, I, J);
  return !s.rangoMax && s.avisoEscalera.de === 'Ingeniero de élite' && s.puntosEscaleraAnterior === 30000;
}));
const antiguo = N.normaliza({ v: 2, puntos: 4000, rangoMax: 4, proyectos: proyectosViejos, examenes: { historial: [guardadoPerfecto(4, 18)] } }, D, I, J);
ok('v2 con aprobaciones completas y proyecto aporta cobertura', antiguo.rangoMax === 2 && antiguo.examenes.anteriores.length === 1);
const parcial = N.normaliza({ v: 2, puntos: 4000, rangoMax: 4, proyectos: proyectosViejos, examenes: {
  historial: [{ ...guardadoPerfecto(4, 18), bien: 16 }]
} }, D, I, J);
ok('un aprobado parcial antiguo se archiva sin certificar cobertura', parcial.rangoMax === 0 &&
  parcial.examenes.anteriores[0].aprobado && !parcial.examenes.anteriores[0].acredita);
const sinProyecto = N.normaliza({ v: 3, puntos: 30000, rangoMax: 9, examenes: { legado: 9, historial: [guardadoPerfecto(9, 36)] } }, D, I, J);
ok('ni un examen antiguo concede el proyecto nuevo que falta', sinProyecto.rangoMax === 0);
const falsa = N.normaliza({ v: 4, puntos: 90000, rangoMax: 12, proyectos: proyectosViejos, examenes: { legado: 12, historial: [guardadoPerfecto(12, 43)] } }, D, I, J);
ok('ni un rango aislado ni un legado sin respaldo ni un salto dan ascensos', falsa.rangoMax === 0 && compruebaTramo(falsa));

let anterior = 0;
for (const [k, r] of N.RANGOS.entries()) {
  const ids = N.requisitosRango(k);
  const ausentes = N.requisitosDominio(N.normaliza(null, D, I, J), k);
  ok('afirmaciones verificables en ' + r.n, r.sabe.every(s => typeof s.texto === 'string' && s.verifica.length &&
    s.verifica.every(id => ids.includes(id) && ausentes.some(f => f.requisito === id))) &&
    ausentes.every(f => f.area && f.id && f.titulo && f.falta && ['tema', 'unidad', 'bloque', 'estudio', 'web', 'avanzado'].includes(f.accion.tipo)));
  if (!k) continue;
  const salto = r.min - N.RANGOS[k - 1].min;
  ok('salto creciente y examen al 100 % para ' + r.n, salto >= anterior && salto > 0 && r.examen.nota === 1);
  anterior = salto;
  for (const seed of [1234, 3245]) {
    const plan = N.planExamen(D, I, k, seed, { sale: seed === 1234 }, J, E);
    const cubre = (campo, n) => new Set(plan.map(q => q[campo]).filter(Boolean)).size === n;
    ok('plan completo de ' + r.n + ' semilla ' + seed, plan.length === r.examen.preguntas &&
      cubre('tema', r.examen.temas) && cubre('unidad', r.examen.unidades) && cubre('bloque', r.examen.bloques) &&
      Object.entries(N.cuposExamen(k)).every(([a, n]) => plan.filter(q => q.area === a).length === n));
    const motor = globalThis.Motor;
    ok('cada pregunta se puede generar para ' + r.n, plan.every(({ area, spec }) => {
      if (area === 'codigo') return D.generar(spec) || D.generar({ ...spec, tipo: 'salida' });
      if (area === 'ingles') return I.generar(spec, { sale: seed === 1234, entra: false });
      if (area === 'habla') return J.generar(spec);
      if (area === 'escribe') return E.porId[spec.tarea];
      if (area === 'lectura') return A.pregunta(spec.id, spec.lang, spec.seed, motor);
      if (area === 'escribe-av') return A.tareas.some(x => x.id === spec.tarea && x.langs.includes(spec.lang));
      if (area === 'web') return W.ejercicios.some(x => x.id === spec.ejercicio && x.nivel >= 4);
      if (area === 'test') return (spec.fuente === 'web-eval' ? Object.values(W.evaluaciones).flat() : A.cuestionario).some(x => x.id === spec.id);
      return area === 'algoritmo' && A.algoritmos.some(x => x.id === spec.id && x.langs.includes(spec.lang));
    }));
  }
}
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const aislado = { exports: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../nucleo.js'), 'utf8'), { module: aislado, Escribir: E, Web: W });
const NA = aislado.exports, sinAv = NA.normaliza(guardado(4), D, I, J);
ok('sin Avanzado se conserva la ruta básica y se explica el bloqueo en rango 6',
  NA.planExamen(D, I, 4, 3, { sale: false }, J, E).length > 0 &&
  NA.planExamen(D, I, 5, 3, { sale: false }, J, E).length === 0 &&
  NA.estadoExamen(sinAv).faltan.some(f => f.id === 'avanzado' && f.accion.tipo === 'avanzado'));

const paz = N.normaliza(guardado(8), D, I, J);
const ejercicio = W.ejercicios[0], pp = W.proyectos[0];
ok('solo se aceptan IDs y niveles reales de web', !N.sumaPuntosWeb(paz, { tipo: 'ejercicio', id: 'inventado', nivel: 5 }).nuevo &&
  !N.sumaPuntosWeb(paz, { tipo: 'ejercicio', id: ejercicio.id, nivel: ejercicio.nivel + 1 }).nuevo);
ok('web paga una vez por ID y guarda fecha', N.sumaPuntosWeb(paz, { tipo: 'ejercicio', id: ejercicio.id }).delta === N.PUNTOS.webEjercicio[ejercicio.nivel - 1] &&
  N.sumaPuntosWeb(paz, { tipo: 'ejercicio', id: ejercicio.id }).delta === 0 && paz.web.hechos[ejercicio.id] === hoy);
ok('no permite anticipar el segundo paso ni finalizar prematuramente',
  !N.sumaPuntosWeb(paz, { tipo: 'paso', id: pp.pasos[1].id }).nuevo && !N.sumaPuntosWeb(paz, { tipo: 'proyecto', id: pp.id }).nuevo);
for (const p of pp.pasos) N.sumaPuntosWeb(paz, { tipo: 'paso', id: p.id, proyectoId: pp.id });
ok('proyecto web completo queda registrado', N.sumaPuntosWeb(paz, { tipo: 'proyecto', id: pp.id }).nuevo);
const totalWeb = W.evaluaciones.html.length;
ok('la evaluación web exige el banco completo y conserva la mejor nota',
  N.registraEvaluacionWeb(paz, 'html', 1, 1).nota === null &&
  N.registraEvaluacionWeb(paz, 'html', totalWeb, totalWeb).nota === 1 &&
  !N.registraEvaluacionWeb(paz, 'html', totalWeb - 1, totalWeb).nuevo && paz.web.evaluaciones.html === 1);
const tarea = A.tareas[0], problema = A.algoritmos[0], decision = A.cuestionario[0];
ok('los logros exigen IDs y lenguajes del banco', !N.registraLogro(paz, { tipo: 'tarea', id: 'inventado', lang: 'py' }).nuevo &&
  !N.registraLogro(paz, { tipo: 'tarea', id: tarea.id, lang: 'php' }).nuevo);
ok('un ID avanzado paga una vez aunque se practique en otro lenguaje',
  N.registraLogro(paz, { tipo: 'tarea', id: tarea.id, lang: 'py' }).delta === N.PUNTOS.logros.tarea &&
  N.registraLogro(paz, { tipo: 'tarea', id: tarea.id, lang: 'cpp' }).delta === 0 &&
  paz.logros['tarea:' + tarea.id].langs.length === 2);
ok('algoritmos requieren veredicto de estrés y decisiones la alternativa correcta',
  !N.registraLogro(paz, { tipo: 'algoritmo', id: problema.id, lang: 'py' }).nuevo &&
  N.registraLogro(paz, { tipo: 'algoritmo', id: problema.id, lang: 'py', estresOk: true }).nuevo &&
  !N.registraLogro(paz, { tipo: 'decisiones', id: decision.id, opcion: -1 }).nuevo &&
  N.registraLogro(paz, { tipo: 'decisiones', id: decision.id, opcion: decision.correcta }).nuevo);
const exportado = N.leeCodigoProgreso(N.codigoProgreso(paz), D, I, J);
ok('persisten los pasos, fechas, evaluaciones y logros', isDeepStrictEqual(exportado.web, paz.web) &&
  isDeepStrictEqual(exportado.logros, paz.logros) && compruebaTramo(exportado));
const contaminado = N.normaliza({ ...paz, web: { ...paz.web, pasos: { [pp.id]: [pp.pasos[2].id] }, evaluaciones: { html: 1.01 } },
  logros: { 'tarea:inventado': { dia: hoy, langs: ['py'] } } }, D, I, J);
ok('al importar se descartan entregas incoherentes', !contaminado.web.hechos[pp.id] && !contaminado.web.evaluaciones.html &&
  !Object.keys(contaminado.logros).length);

const repaso = N.normaliza(guardado(11), D, I, J);
const muestra = [
  ['codigo', repaso.tarjetas, retosDe('salida').slice(0, 10), r => r.tpl + '|' + r.lang, (r, ok) => N.registraReto(repaso, D, { ...r, ok })],
  ['ingles', repaso.ingles.tarjetas, I.items(I.unidades[0]).slice(0, 10), r => r.clave, (r, ok) => N.registraIngles(repaso, I, { unidad: 'u1', item: r.clave, ok })],
  ['habla', repaso.jerga.tarjetas, J.items(J.bloques[0]).slice(0, 10), r => r.clave, (r, ok) => N.registraJerga(repaso, J, { bloque: 'b1', item: r.clave, ok })]
];
for (const [area, mapa, items, clave, registra] of muestra) {
  items.forEach((r, i) => {
    const visto = N.diasAtras(i === 9 ? 13 : 14);
    mapa[clave(r)] = { visto, vence: visto, caja: 0, aciertos: 1, fallos: 0 };
    registra(r, i !== 0);
  });
  ok('trece días no cuentan para retención en ' + area, N.estadoRetencion(repaso, area).total === 9 && !N.estadoRetencion(repaso, area).cumple);
  const item = items.at(-1); mapa[clave(item)].visto = N.diasAtras(14); registra(item, true);
  registra(items[0], true);
  ok('nueve de diez en intervalos válidos y repetir hoy no borra el fallo de ' + area,
    N.estadoRetencion(repaso, area).total === 10 && N.estadoRetencion(repaso, area).bien === 9 && N.estadoRetencion(repaso, area).cumple);
  ok('la retención de ' + area + ' caduca', !N.estadoRetencion(repaso, area, N.sumaDias(hoy, 91)).cumple);
}
ok('retención verificable tras exportar', N.AREAS.every(a => N.estadoRetencion(N.leeCodigoProgreso(N.codigoProgreso(repaso), D, I, J), a).cumple));

function aprueba(k, falla = null) {
  const plan = N.planExamen(D, I, k, 81, { sale: false }, J, E);
  const i = falla ? plan.findIndex(q => q.area === falla) : -1;
  return { bien: plan.length - Number(i !== -1), total: plan.length, areas: plan.map((q, j) => ({ area: q.area, ok: j !== i })),
    fallos: i === -1 ? [] : [{ ...plan[i], spec: { ...plan[i].spec, ...(plan[i].area === 'escribe' ? { lang: 'py' } : {}) } }] };
}
function dominaBase(d) {
  const domina = () => ({ ultimos: Array(8).fill(1), intentos: 8, aciertos: 8 });
  for (const t of D.temas) { d.temas[t.id] = domina(); d.ejercicios[t.ejercicios[0].id] = { py: true }; }
  for (const u of I.unidades) d.ingles.unidades[u.id] = { ...domina(), conversa: 1 };
  for (const b of J.bloques) d.jerga.bloques[b.id] = domina();
}
function llena(d) {
  for (const a of N.AREAS) {
    const z = N.estadoAreas(d)[a];
    N.sumaPuntos(d, z.tope - z.tiene, a);
  }
}
const ga = N.normaliza(null, D, I, J);
dominaBase(ga);
llena(ga);
ok('el código reserva espacio para el proyecto inicial', !N.estadoExamen(ga).disponible && N.estadoAreas(ga).codigo.reserva > 0);
for (let i = 0; i < 3; i++) N.registraPaso(ga, 1, i, true);
llena(ga);
ok('dominio y proyecto vuelven disponible el examen', N.estadoExamen(ga).disponible);
ok('salto, registro parcial y falta de áreas son rechazados',
  !N.registraExamen(ga, 12, aprueba(12)).aprobado && !N.registraExamen(ga, 1, { bien: 1, total: 1 }).aprobado &&
  !N.registraExamen(ga, 1, { ...aprueba(1), areas: [] }).aprobado && ga.examenes.historial.length === 0);
const resultado = N.registraExamen(ga, 1, aprueba(1, 'codigo'));
ok('suspender deja multa y repaso, bloquea repetir y un índice falso no paga', resultado.puntos === -N.multaExamen(1) &&
  !N.registraExamen(ga, 1, aprueba(1)).aprobado && N.registraRepasoExamen(ga, 9, true).quedan === 1);
N.registraRepasoExamen(ga, 0, true); llena(ga);
ok('solo asciende tras recuperar puntos y aprobar el examen completo', N.registraExamen(ga, 1, aprueba(1)).aprobado &&
  ga.rangoMax === 1 && compruebaTramo(ga) && !N.registraExamen(ga, 1, aprueba(1)).aprobado);
const alta = N.normaliza(guardado(12), D, I, J);
ok('un error no revoca un ascenso ni crea saldo negativo', N.sumaPuntos(alta, -100000, 'codigo').delta === 0 &&
  N.sumaPuntos(alta, NaN).delta === 0 && compruebaTramo(alta));

dominaBase(repaso);
for (const item of A.tareas) for (const lang of item.langs) N.registraLogro(repaso, { tipo: 'tarea', id: item.id, lang });
for (const item of A.lectura) for (const lang of item.langs) N.registraLogro(repaso, { tipo: 'lectura', id: item.id, lang });
for (const ejercicio of W.ejercicios) N.sumaPuntosWeb(repaso, { tipo: 'ejercicio', id: ejercicio.id });
for (const p of W.proyectos) {
  for (const paso of p.pasos) N.sumaPuntosWeb(repaso, { tipo: 'paso', id: paso.id });
  N.sumaPuntosWeb(repaso, { tipo: 'proyecto', id: p.id });
}
for (const [lang, qs] of Object.entries(W.evaluaciones)) N.registraEvaluacionWeb(repaso, lang, qs.length, qs.length);
for (const [tipo, items] of Object.entries({
  mantenimiento: A.mantenimiento, revision: A.revision, tests: A.escribirPruebas,
  refactor: A.refactorizacion, diseno: A.diseno, decisiones: A.cuestionario, integracion: [A.integracion]
})) for (const item of items) N.registraLogro(repaso, { tipo, id: item.id, opcion: item.correcta });
for (const [i, item] of A.algoritmos.entries())
  N.registraLogro(repaso, { tipo: 'algoritmo', id: item.id, lang: item.langs[i % item.langs.length], estresOk: true });
llena(repaso);
const preparado = N.codigoProgreso(repaso);
ok('la cima se abre con todas las evidencias del catálogo y la retención persistida', N.estadoExamen(repaso).disponible);
for (const [clave, req] of [['integracion:' + A.integracion.id, 'fullstack'], ['mantenimiento:' + A.mantenimiento[0].id, 'mant']]) {
  const incompleto = N.leeCodigoProgreso(preparado, D, I, J);
  if (req === 'mant') for (const item of A.mantenimiento.slice(0, 3)) delete incompleto.logros['mantenimiento:' + item.id];
  else delete incompleto.logros[clave];
  ok('tener puntos y los demás logros no exime de ' + req, !N.estadoExamen(incompleto).disponible &&
    N.requisitosDominio(incompleto, 12).some(x => x.requisito === req));
}
for (const area of ['lectura', 'escribe-av', 'web', 'test', 'algoritmo']) {
  const intento = N.leeCodigoProgreso(preparado, D, I, J);
  const res = N.registraExamen(intento, 12, aprueba(12, area));
  const retomado = N.leeCodigoProgreso(N.codigoProgreso(intento), D, I, J);
  ok('un fallo de ' + area + ' suspende y permite importar el ítem de repaso',
    res.puntos === -N.multaExamen(12) && retomado.examenes.repaso[0]?.area === area && retomado.rangoMax === 11);
}
ok('un examen de élite completo acredita la cima y persiste su ascenso', N.registraExamen(repaso, 12, aprueba(12)).aprobado &&
  N.leeCodigoProgreso(N.codigoProgreso(repaso), D, I, J).rangoMax === 12);

const granja = N.normaliza(null, D, I, J);
const facil = retosDe('salida')[0];
for (let i = 0; i < 20; i++) N.registraReto(granja, D, { ...facil, ok: true });
ok('reto fácil no cobra combo, meta ni repeticiones', granja.puntos === N.PUNTOS.reto && N.estadoTema(granja, D, 'salida').n === 1);
const u = I.unidades[0], it = I.items(u)[0].clave;
N.registraIngles(granja, I, { unidad: u.id, item: it, ok: true });
ok('conversar varias veces no paga más', N.registraConversacion(granja, I, u.id, { turnos: u.dialogo.length, bien: u.dialogo.length }).puntos > 0 &&
  N.registraConversacion(granja, I, u.id, { turnos: u.dialogo.length, bien: u.dialogo.length }).puntos === 0);
const importada = N.leeCodigoProgreso(N.codigoProgreso(granja), D, I, J);
ok('recargar no reinicia los topes del día ni la marca del ítem', N.registraIngles(importada, I, { unidad: u.id, item: it, ok: true }).puntos === 0 &&
  compruebaTramo(importada));

console.log(bien + ' bien, ' + mal + ' mal');
process.exit(mal ? 1 : 0);
