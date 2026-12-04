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
const corresponde = (k, q) => {
  if (k <= 4) return D.temas.findIndex(t => t.id === q.tema) >= (N.RANGOS[k - 1].examen?.temas || 0);
  if (k === 5 || k === 6) {
    const item = q.area === 'lectura' ? A.lectura.find(x => x.id === q.spec.id) :
      q.area === 'escribe-av' && A.tareas.find(x => x.id === q.spec.tarea);
    return !!item && A.porCompetencia(k + 1).some(c => c.id === item.competencia);
  }
  const web = q.area === 'web' && W.ejercicios.find(x => x.id === q.spec.ejercicio);
  if (k === 7) return !!web && ['html', 'css', 'js'].includes(web.lang);
  if (k === 8) return web?.lang === 'php' || q.spec.fuente === 'web-eval' && W.evaluaciones.php.some(x => x.id === q.spec.id);
  if (k === 9) return ['js-fetch', 'php-interfaz'].includes(web?.id) ||
    q.area === 'lectura' && ['lectura-excepciones', 'lectura-funciones-avanzadas'].includes(q.spec.id) ||
    q.area === 'escribe-av' && ['constructores-4', 'algoritmos-clasicos-4'].includes(q.spec.tarea);
  if (k === 10) return q.spec.fuente === 'revision';
  if (k === 11) return q.spec.fuente === 'diseno';
  return q.area === 'algoritmo';
};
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
  for (let seed = 12345; seed < 12395; seed++) {
    const sale = !!(seed % 2), plan = N.planExamen(D, I, k, seed, { sale }, J, E);
    const tecnica = plan.filter(q => q.area !== 'ingles' && q.area !== 'habla');
    const nueva = tecnica.filter(q => corresponde(k, q));
    const revision = k === 10 ? nueva.map(q => A.revisionExamen.find(x => x.id === q.spec.id)) : [];
    const anterior = N.RANGOS[k - 1].examen || {};
    const cubre = (campo, lista, inicio, fin) => lista.slice(inicio || 0, fin).every(x => plan.some(q => q[campo] === x.id));
    const escritoBasico = plan.filter(q => q.area === 'escribe');
    ok('plan, foco y duración de ' + r.n + ' semilla ' + seed, plan.length === r.examen.preguntas &&
      nueva.length * 2 >= tecnica.length && (k === 1 || nueva.length < tecnica.length) &&
      tecnica.every(q => q.nueva === !!corresponde(k, q)) && N.duracionExamen(plan) <= 60 &&
      (k !== 11 || nueva.length >= 6) && (k !== 12 || nueva.length >= 2) &&
      (k !== 7 || new Set(nueva.map(q => q.lang)).size === 3) &&
      (k !== 10 || new Set(revision.map(q => q?.lang)).size === 3 && revision.filter(q => q?.caso).length === 3 &&
        revision.some(q => /-(sql|xss|validacion|html|autorizacion)$/.test(q?.id || ''))) &&
      (k !== 12 || new Set(nueva.map(q => q.spec.lang)).size === 3) &&
      (k > 4 || cubre('tema', D.temas, 0, r.examen.temas) && escritoBasico.length >= 1) &&
      cubre('unidad', I.unidades, anterior.unidades, r.examen.unidades) &&
      cubre('bloque', J.bloques, anterior.bloques, r.examen.bloques) &&
      plan.filter(q => q.unidad).every(q => I.porId[q.unidad]?.n <= r.examen.unidades && q.spec.tipo !== 'habla' &&
        (sale || !['escucha', 'dictado'].includes(q.spec.tipo))) &&
      plan.filter(q => q.bloque).every(q => J.porId[q.bloque]?.n <= r.examen.bloques) &&
      Object.entries(N.cuposExamen(k)).every(([a, n]) => plan.filter(q => q.area === a).length === n));
    const motor = globalThis.Motor;
    ok('cada pregunta se puede generar para ' + r.n, plan.every(({ area, spec }) => {
      if (area === 'codigo') return D.generar(spec) || D.generar({ ...spec, tipo: 'salida' });
      if (area === 'ingles') return I.generar(spec, { sale, entra: false });
      if (area === 'habla') return J.generar(spec);
      if (area === 'escribe') return E.porId[spec.tarea];
      if (area === 'lectura') return A.pregunta(spec.id, spec.lang, spec.seed, motor);
      if (area === 'escribe-av') return A.tareas.some(x => x.id === spec.tarea && x.langs.includes(spec.lang));
      if (area === 'web') return W.ejercicios.some(x => x.id === spec.ejercicio && x.nivel >= 4);
      if (area === 'test') return { 'web-eval': Object.values(W.evaluaciones).flat(), diseno: A.cuestionario,
        revision: A.revisionExamen }[spec.fuente]?.some(x => x.id === spec.id);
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

function aprueba(k, falla = null, fuente = null) {
  const plan = N.planExamen(D, I, k, 81, { sale: false }, J, E);
  const i = falla ? plan.findIndex(q => q.area === falla && (!fuente || q.spec.fuente === fuente)) : -1;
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
for (const [k, area, fuente] of [[5, 'lectura'], [5, 'escribe-av'], [12, 'web'], [12, 'test'], [12, 'algoritmo'], [10, 'test', 'revision']]) {
  const original = N.leeCodigoProgreso(preparado, D, I, J);
  const intento = N.normaliza({ ...original, ...guardado(k - 1), proyectos: { 1: 3, 2: 3, 3: 3, 4: 3 } }, D, I, J);
  llena(intento);
  const res = N.registraExamen(intento, k, aprueba(k, area, fuente));
  const retomado = N.leeCodigoProgreso(N.codigoProgreso(intento), D, I, J);
  ok('un fallo de ' + area + ' suspende y permite importar el ítem de repaso',
    res.puntos === -N.multaExamen(k) && retomado.examenes.repaso[0]?.area === area && retomado.rangoMax === k - 1 &&
    (!fuente || retomado.examenes.repaso[0]?.spec.fuente === fuente));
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

// E3: regresiones recuperadas de E1. Las etiquetas coinciden con la matriz de rangos.md.
const limpio = (datos = null) => N.normaliza(datos, D, I, J);
const reinicia = d => N.leeCodigoProgreso(N.codigoProgreso(d), D, I, J);
const primero = N.RANGOS[1].min, cima = N.RANGOS.at(-1).min, T = N.topes(1);
const banda = { k: 1, codigo: 0, ingles: 100, habla: 0 };
ok('R1 · índices, extremos y proporción de la escalera', N.RANGOS.length === 13 &&
  N.RANGOS[0].n === 'Aprendiz' && N.RANGOS.at(-1).n === 'Ingeniero de élite' &&
  N.rangoDe(0).i === 0 && N.rangoDe(primero - 1).i === 0 && N.rangoDe(primero).i === 1 &&
  N.rangoDe(cima).i === 12 && N.rangoDe(cima + 1).siguiente === null && N.rangoDe(cima + 1).prop === 1 &&
  N.rangoDe(925).faltan === 475 && N.rangoDe(925).prop === 0.5);
ok('R2 · topes, reparto y longitud de los tramos', isDeepStrictEqual(T, { codigo: 180, ingles: 158, habla: 112 }) &&
  N.RANGOS.slice(1).every((r, i) => Object.values(N.topes(i + 1)).reduce((a, b) => a + b) === r.min - N.RANGOS[i].min));
const soloIngles = limpio(), itemFacil = { unidad: 'u1', item: 'u1:hello', ok: true };
for (let i = 0; i < 40; i++) N.registraIngles(soloIngles, I, itemFacil);
ok('R3 · inglés repetido: un único cobro y una única muestra', soloIngles.puntos === N.PUNTOS.ingles && N.estadoUnidad(soloIngles, I, 'u1').n === 1);
for (const it of I.items(I.unidades[0])) N.registraIngles(soloIngles, I, { ...itemFacil, item: it.clave });
ok('R4 · tope diario bruto del inglés', soloIngles.puntos === N.PUNTOS.practicaDiaria.ingles);
ok('R5 · una sola área se detiene en su propio tope', N.sumaPuntos(soloIngles, 1000, 'ingles').tope === 'ingles' &&
  soloIngles.puntos === T.ingles && !N.estadoExamen(soloIngles).puntosOk);
ok('R6 · el primer fallo resta aunque el área esté llena', N.registraIngles(soloIngles, I, { ...itemFacil, ok: false }).puntos === N.PUNTOS.inglesFallo &&
  soloIngles.tramo.ingles === T.ingles + N.PUNTOS.inglesFallo);
const mismoDia = reinicia(soloIngles);
ok('R7 · exportar conserva ambos topes y el fallo ya cobrado', N.registraIngles(mismoDia, I, { ...itemFacil, ok: false }).puntos === 0 &&
  mismoDia.practica.puntos.ingles === N.PUNTOS.practicaDiaria.ingles);
const soloCodigo = limpio();
N.sumaPuntos(soloCodigo, 1000, 'codigo');
const ar = N.estadoExamen(soloCodigo).areas;
ok('R8 · reserva, estados y suma del tramo', ar.codigo.tiene === T.codigo / 2 && ar.codigo.tope === T.codigo &&
  ar.codigo.reserva === T.codigo / 2 && !ar.codigo.lleno && ar.ingles.tiene === 0 &&
  [soloCodigo, soloIngles].every(compruebaTramo));
ok('R9 · se conserva un tramo válido y se repara uno incoherente', isDeepStrictEqual(limpio({ v: 4, puntos: 100, tramo: banda }).tramo, banda) &&
  limpio({ v: 4, puntos: 100, tramo: { ...banda, codigo: 999 } }).tramo.codigo === 40);
const recorte = limpio({ v: 2, puntos: 5000, examenes: {} });
const saldoLegado = limpio({ v: 2, puntos: 1500, rangoMax: 2, proyectos: proyectosViejos, examenes: { historial: [guardadoPerfecto(2, 14)] } });
ok('R10 · el exceso legado se recorta y el saldo disponible se reparte', recorte.puntos === primero && compruebaTramo(recorte) &&
  saldoLegado.puntos === primero + 500 && isDeepStrictEqual(saldoLegado.tramo, { k: 2, codigo: 200, ingles: 175, habla: 125 }));
const deudaLegada = limpio({ v: 2, puntos: 990, rangoMax: 2, proyectos: proyectosViejos, examenes: { historial: [guardadoPerfecto(2, 14)] } });
ok('R11 · migrar deuda sanea el saldo y conserva la cobertura acreditada', deudaLegada.puntos === primero && deudaLegada.rangoMax === 1 &&
  deudaLegada.tramo.codigo === 0 && reinicia(deudaLegada).rangoMax === 1);
ok('R12 · migraciones corruptas y aprobados parciales no acreditan', reinicia(parcial).examenes.anteriores[0].aprobado &&
  !reinicia(parcial).rangoMax && !limpio({ v: 2, rangoMax: 99, puntos: 5000, examenes: {} }).rangoMax &&
  !limpio({ puntos: 5000 }).rangoMax && !limpio({ v: 3, rangoMax: 9, proyectos: proyectosViejos,
    examenes: { historial: [guardadoPerfecto(9, 36), { ...guardadoPerfecto(1, 12), bien: 11 }] } }).rangoMax &&
  !limpio({ v: 4, rangoMax: 2, examenes: { historial: [
    { ...guardadoPerfecto(1, 12), bien: 11 }, guardadoPerfecto(2, N.RANGOS[2].examen.preguntas)
  ] } }).rangoMax);
const proy = limpio({ v: 4, puntos: T.ingles + T.habla, tramo: { k: 1, codigo: 0, ingles: T.ingles, habla: T.habla } });
ok('R13 · las dos áreas llenas no suplen el proyecto; fallar no gasta su saldo', !N.estadoExamen(proy).disponible &&
  N.estadoExamen(proy).proyecto === 0 && N.registraPaso(proy, 1, 0, false).puntos === 0 &&
  proy.tramo.ingles === T.ingles && proy.tramo.habla === T.habla);
const paso1 = N.registraPaso(proy, 1, 0, true), paso2 = N.registraPaso(proy, 1, 1, true), paso3 = N.registraPaso(proy, 1, 2, true);
ok('R14 · los pasos pagan una vez y el final respeta el tope', paso1.puntos === 40 && paso2.puntos === 40 && paso2.hechos === 2 &&
  paso3.terminado && paso3.puntos === T.codigo - 80 && paso3.tope === 'codigo' && proy.puntos === primero &&
  N.registraPaso(proy, 1, 0, true).puntos === 0);
const faltas = N.estadoExamen(proy).faltan;
ok('R15 · dominio pendiente identifica código, conversación y habla, sin reenviar a proyecto', N.estadoExamen(proy).puntosOk &&
  !N.estadoExamen(proy).dominioOk && !N.estadoExamen(proy).disponible && faltas.length === 5 &&
  faltas.some(f => f.id === 'salida' && /0 de 8/.test(f.falta)) &&
  faltas.some(f => f.area === 'ingles' && /conversación/.test(f.falta)) && faltas.some(f => f.area === 'habla') &&
  N.siguientePaso(proy, D, {}, I).id !== 'proyecto');
dominaBase(proy);
ok('R16 · completar el dominio abre el examen y vacía la lista de faltantes', N.estadoExamen(proy).disponible && !N.estadoExamen(proy).faltan.length);
N.sumaPuntos(proy, -10, 'codigo');
const [rr1, ...alternos] = retosDe('salida'), rr2 = alternos.find(x => x.tpl !== rr1.tpl);
const entrada = N.registraReto(proy, D, { ...rr1, ok: true });
ok('R17 · el último acierto abre el examen pero no concede el rango', entrada.cambio?.tipo === 'examen' &&
  entrada.cambio.i === 1 && N.rangoActual(proy).i === 0 && proy.puntos === primero);
const errorReto = N.registraReto(proy, D, { ...rr1, ok: false }), comboAlFallar = proy.combo;
const repetido = N.registraReto(proy, D, { ...rr1, ok: true }), recuperado = N.registraReto(proy, D, { ...rr2, ok: true });
ok('R18 · error, combo, repetición y recuperación parcial', errorReto.puntos === -5 &&
  comboAlFallar === 0 && repetido.puntos === 0 && recuperado.puntos === 5 && recuperado.tope === 'codigo' && proy.puntos === primero);
const antesError = JSON.stringify(proy);
ok('R19 · examen corto, futuro o sin desglose no modifica el guardado', !N.registraExamen(proy, 1, { bien: 1, total: 1 }).aprobado &&
  !N.registraExamen(proy, 2, aprueba(2)).aprobado && !N.registraExamen(proy, 1, { ...aprueba(1), areas: [] }).aprobado &&
  JSON.stringify(proy) === antesError);
const planInicial = N.planExamen(D, I, 1, 81, { sale: false }, J, E);
const fallosPlan = plan => plan.map(q => ({ ...q, spec: { ...q.spec, ...(q.area === 'escribe' ? { lang: 'py' } : {}) } }));
const foto = N.codigoProgreso(proy);
const abandono = N.leeCodigoProgreso(foto, D, I, J);
const salida = N.registraExamen(abandono, 1, { bien: 0, total: planInicial.length, abandonado: true, fallos: fallosPlan(planInicial) });
ok('R20 · abandonar aplica multa y conserva cada pregunta para repasar', !salida.aprobado && salida.puntos === -N.multaExamen(1) &&
  salida.repaso === planInicial.length && abandono.examenes.historial[0].abandonado);
const mala = N.registraExamen(proy, 1, aprueba(1, 'codigo'));
const fallida = N.estadoExamen(proy);
ok('R21 · fallar una pregunta suspende, muestra el área floja y exige puntos y repaso', !mala.aprobado &&
  mala.nota === (planInicial.length - 1) / planInicial.length && mala.flojas.includes('codigo') && !proy.rangoMax &&
  mala.puntos === -N.multaExamen(1) && fallida.objetivo === primero && fallida.espera === N.multaExamen(1) && fallida.repaso === 1);
ok('R22 · reintento e índices inválidos dejan intactos historial y repaso', !N.registraExamen(proy, 1, aprueba(1)).aprobado &&
  proy.examenes.historial.length === 1 && [-1, 9, 0.2].every(i => {
    const a = N.registraRepasoExamen(proy, i, true); return a.quedan === 1 && a.puntos === 0;
  }));
const malRepaso = N.registraRepasoExamen(proy, 0, false), bienRepaso = N.registraRepasoExamen(proy, 0, true);
ok('R23 · el repaso sólo quita aciertos, jamás paga y todavía queda recuperar XP', malRepaso.quedan === 1 &&
  bienRepaso.quedan === 0 && !malRepaso.puntos && !bienRepaso.puntos && !N.estadoExamen(proy).disponible);
const cambiosRecupera = N.AREAS.map(a => {
  const x = N.estadoAreas(proy)[a]; return N.sumaPuntos(proy, x.tope - x.tiene, a).cambio;
});
ok('R24 · recuperar el saldo abre un nuevo examen', N.estadoExamen(proy).disponible && cambiosRecupera.some(x => x?.tipo === 'examen'));
const ascenso = N.registraExamen(proy, 1, aprueba(1));
ok('R25 · aprobar paga una vez, reparte el premio y persiste el nuevo rango', ascenso.aprobado && ascenso.cambio.tipo === 'sube' &&
  ascenso.puntos === N.PUNTOS.examen && isDeepStrictEqual(proy.tramo, { k: 2, codigo: 60, ingles: 53, habla: 37 }) &&
  proy.puntos === primero + N.PUNTOS.examen && reinicia(proy).rangoMax === 1 && !N.registraExamen(proy, 1, aprueba(1)).aprobado &&
  proy.examenes.historial.length === 2 && !proy.examenes.historial[0].aprobado && proy.examenes.historial[1].aprobado);
const historialLargo = reinicia(proy);
for (let i = 0; i < 35; i++) historialLargo.examenes.historial.push({ ...guardadoPerfecto(2, 16), aprobado: false });
ok('R26 · los suspensos antiguos no expulsan el ascenso', reinicia(historialLargo).rangoMax === 1 &&
  reinicia(historialLargo).examenes.historial.length === 30 && reinicia(historialLargo).examenes.historial.some(x => x.aprobado));
ok('R27 · cada multa depende del salto', N.RANGOS.slice(1).every((r, i) => r.examen.nota === 1 &&
  N.multaExamen(i + 1) === Math.max(20, Math.round((r.min - N.RANGOS[i].min) * 0.05))));
const ultimo = limpio({ ...guardado(12), puntos: cima + 1000 });
const noDeuda = limpio(guardado(1));
N.sumaPuntos(noDeuda, 10, 'ingles');
ok('R28 · suelo de puntos y deuda aislada por área', N.sumaPuntos(ultimo, 500, 'ingles').delta === 500 &&
  N.sumaPuntos(ultimo, -2000, 'codigo').delta === -1500 && !ultimo.tramo && !N.estadoExamen(ultimo) &&
  N.sumaPuntos(noDeuda, -5, 'codigo').delta === 0 && noDeuda.tramo.ingles === 10 && N.rangoActual(noDeuda).i === 1);
const sucio = limpio({ v: 4, examenes: { repaso: [fallosPlan(planInicial).find(x => x.area === 'codigo'),
  { area: 'x', spec: {} }, { area: 'habla', spec: { bloque: 'b99', seed: 1 } }] } });
ok('R29 · la importación limpia ítems del repaso', sucio.examenes.repaso.length === 1);
ok('R30 · v4 conserva los ascensos E2 con la composición certificada entonces', limpio({
  v: 4, examenes: { historial: [12, 16, 20, 24, 27, 29, 33, 35, 39, 39, 41, 43].map((n, i) => guardadoPerfecto(i + 1, n)) }
}).rangoMax === 12);
const hablaBase = limpio(guardado(8));
ok('R31 · empieza en el primer bloque', N.bloqueActual(hablaBase, J).id === 'b1');
const habla1 = { bloque: 'b1', item: 'b1:variable' };
ok('R32 · XP, actividad, fallo y estado de tarjeta de habla', N.registraJerga(hablaBase, J, { ...habla1, ok: true }).puntos === 8 &&
  N.leeDia(hablaBase).jerga === 1 && N.registraJerga(hablaBase, J, { ...habla1, ok: false }).puntos === -4 &&
  hablaBase.jerga.tarjetas[habla1.item].caja === 0);
for (const it of J.items(J.bloques[0]).slice(0, 8)) N.registraJerga(hablaBase, J, { bloque: 'b1', item: it.clave, ok: true });
ok('R33 · domina y avanza de bloque; el guardado conserva el progreso', N.estadoBloque(hablaBase, J, 'b1').dominado &&
  N.bloqueActual(hablaBase, J).id === 'b2' && isDeepStrictEqual(reinicia(hablaBase).jerga, hablaBase.jerga));
N.sumaPuntos(hablaBase, 100);
ok('R34 · penalizaciones de laboratorio y turno de conversación', N.registraFallo(hablaBase, N.PUNTOS.ejercicioFallo).delta === -5 &&
  N.registraFallo(hablaBase, N.PUNTOS.conversaFallo).delta === -2);
const escrito = limpio(guardado(8)), linea = { ...retosDe('leer')[0], ok: true, tipo: 'completa' };
const libre = { tema: 'leer', tarea: 'doble', lang: 'py', tipo: 'escribe' };
ok('R35 · escribir y completar pagan según el tipo, sin duplicar una plantilla', N.registraReto(escrito, D, { ...libre, ok: true }).puntos === 15 &&
  escrito.escritos.doble.aciertos === 1 && N.registraReto(escrito, D, linea).puntos === 10 &&
  N.registraReto(escrito, D, { ...linea, tipo: 'salida' }).puntos === 0 &&
  N.registraReto(escrito, D, { ...libre, ok: false }).puntos === -5 && escrito.escritos.doble.fallos === 1);
const saneado = limpio({ v: 4, escritos: { doble: { aciertos: 2 }, 'MAL ID': {} }, proyectos: { 1: 9, 3: 1, x: 2 } });
ok('R36 · normaliza escritos y proyectos', saneado.escritos.doble.aciertos === 2 && !saneado.escritos['MAL ID'] &&
  isDeepStrictEqual(saneado.proyectos, { 1: 3, 3: 1 }));
const cero = limpio({ v: 4, puntos: 3 });
ok('R37 · XP infinito o negativo no rompe el saldo ni el registro neto', N.sumaPuntos(cero, -50).delta === -3 &&
  cero.puntos === 0 && N.sumaPuntos(cero, NaN).delta === 0 && N.sumaPuntos(cero, Infinity).delta === 0 && N.leeDia(cero).puntos === -3);
ok('R38 · días importados sin XP quedan en cero; los débitos registrados se conservan', limpio({
  v: 2, dias: { [ayer]: { retos: 3 }, [hoy]: { puntos: -1e9 } }
}).dias[ayer].puntos === 0 && limpio({ v: 2, dias: { [hoy]: { puntos: -1e9 } } }).dias[hoy].puntos === -1e9);
const meta = limpio({ ...guardado(8), ajustes: { meta: 10 } });
const serie = Array.from({ length: 10 }, () => N.registraReto(meta, D, { ...facil, ok: true }));
ok('R39 · alcanzar la meta avisa sin bonificación', serie.at(-1).metaCumplida && serie.reduce((s, x) => s + x.puntos, 0) === 10);
for (const lang of ['js', 'php']) {
  const base = limpio({ ...guardado(8), ajustes: { meta: 10 }, dias: { [ayer]: { retos: 5 } } });
  N.niveles.selecciona(base, { lenguajes: [lang] });
  const antes = structuredClone(base);
  const reto = { tema: 'salida', tpl: D.plantillasNivel(lang)[0].id, lang, tipo: 'salida', ok: true };
  const idsPractica = N.niveles.tareasPractica(lang, 'salida');
  ok(lang + ' · la pantalla puede elegir escritura de práctica sin usar la tarea reservada',
    isDeepStrictEqual(idsPractica, ['menu']) && N.niveles.tareasPractica(lang, 'inventado').length === 0);
  const escritura = { tema: 'salida', lang, tipo: 'escribe', tarea: idsPractica[0], ok: false };
  for (const invalido of [{ ...reto, tpl: 'inventado' }, { ...reto, tema: 'variables' }, { ...reto, tipo: 'traducir' },
    { ...reto, ok: undefined }, { ...escritura, tarea: 'inventada' }]) N.registraReto(base, D, invalido);
  ok(lang + ' · solo se registran retos o tareas del catálogo con una respuesta', isDeepStrictEqual(base, antes));
  const resultados = Array.from({ length: 11 }, (_, i) => N.registraReto(base, D, i % 2 ? escritura : reto));
  const hoyWeb = N.leeDia(base);
  ok(lang + ' · aciertos y fallos cuentan para la meta y la racha', hoyWeb.retos === 11 && hoyWeb.aciertos === 6 &&
    N.racha(base) === 2 && isDeepStrictEqual(resultados.flatMap((x, i) => x.metaCumplida ? [i + 1] : []), [10]));
  ok(lang + ' · la actividad no cambia los cinturones, los puntos ni el progreso de nivel',
    resultados.every(r => r.puntos === 0 && r.cinturon === 0 && r.cambio === null) &&
    isDeepStrictEqual({ ...base, dias: antes.dias }, antes));
  const recargado = limpio(JSON.parse(JSON.stringify(base)));
  ok(lang + ' · la actividad se conserva al recargar', N.leeDia(recargado).retos === 11 &&
    N.totales(recargado).retos === 16 && N.racha(recargado) === 2);
}
const inglesBase = limpio(guardado(8));
ok('R40 · empieza en la primera unidad', N.unidadActual(inglesBase, I).id === 'u1' && !N.unidadesDominadas(inglesBase, I));
ok('R41 · acierto, fallo y actividad de inglés', N.registraIngles(inglesBase, I, itemFacil).puntos === 8 &&
  N.leeDia(inglesBase).ingles === 1 && N.leeDia(inglesBase).inglesOk === 1 &&
  N.registraIngles(inglesBase, I, { ...itemFacil, ok: false }).puntos === -4 && inglesBase.ingles.tarjetas[itemFacil.item].caja === 0);
const voz = { unidad: 'u1', item: 'u1:f2', habla: true, ok: false };
ok('R42 · casi, error único, acierto de pronunciación', N.registraIngles(inglesBase, I, { ...voz, casi: true }).puntos === 0 &&
  N.registraIngles(inglesBase, I, voz).puntos === -2 && N.registraIngles(inglesBase, I, voz).puntos === 0 &&
  N.registraIngles(inglesBase, I, { ...voz, ok: true }).puntos === 12);
for (const it of I.items(I.unidades[0]).slice(0, 9)) N.registraIngles(inglesBase, I, { ...itemFacil, item: it.clave });
const estadoAntesConversacion = N.estadoUnidad(inglesBase, I, 'u1');
const parcialConversacion = N.registraConversacion(inglesBase, I, 'u1', { turnos: 4, bien: 2 });
const completaConversacion = N.registraConversacion(inglesBase, I, 'u1', { turnos: 4, bien: 3 });
ok('R43 · aún hace falta conversación; sólo premia primera finalización', estadoAntesConversacion.retos &&
  !estadoAntesConversacion.dominada && !parcialConversacion.completa && completaConversacion.completa &&
  completaConversacion.unidad === 1 && completaConversacion.puntos === 140 &&
  N.unidadActual(inglesBase, I).id === 'u2' && !N.registraConversacion(inglesBase, I, 'u1', { turnos: 4, bien: 4 }).puntos &&
  N.leeDia(inglesBase).ingles === 15);
inglesBase.ingles.tarjetas['u1:hello'].visto = ayer;
inglesBase.ingles.tarjetas['u1:hello'].vence = hoy;
inglesBase.ingles.tarjetas['u9:f1'] = { caja: 0, vence: hoy, aciertos: 0, fallos: 1, visto: ayer };
ok('R44 · sólo aparecen repasos pendientes y de unidades desbloqueadas', N.pendientesIngles(inglesBase, I).some(x => x.clave === 'u1:hello') &&
  !N.pendientesIngles(inglesBase, I).some(x => x.clave === 'u9:f1'));
const inglesSaneado = limpio({ ingles: { unidades: { u1: { ultimos: [1, 'x', 0], intentos: '3', conversa: -2 }, u99: {} },
  tarjetas: { 'u1:hello': { caja: 9 }, 'u1:nada': {}, 'constructor:hello': {}, 'u1:hello:alias': {} } }, jerga: { tarjetas: { 'constructor:variable': {} } } });
ok('R45 · normalización comprueba claves y valores de inglés y habla', inglesSaneado.ingles.unidades.u1.ultimos.join() === '1,1,0' &&
  inglesSaneado.ingles.unidades.u1.conversa === 0 && !inglesSaneado.ingles.unidades.u99 &&
  Object.keys(inglesSaneado.ingles.tarjetas).join() === 'u1:hello' && inglesSaneado.ingles.tarjetas['u1:hello'].caja === 5 &&
  !Object.keys(inglesSaneado.jerga.tarjetas).length);
const inglesVuelta = reinicia(inglesBase);
ok('R46 · exportación conserva inglés, rango y saldo', isDeepStrictEqual(inglesVuelta.ingles, inglesBase.ingles) &&
  inglesVuelta.rangoMax === inglesBase.rangoMax && inglesVuelta.puntos === inglesBase.puntos);
const sugerencia = N.siguientePaso(limpio({ v: 4, bienvenida: true, dias: { [hoy]: { retos: 20, aciertos: 18 } } }), D, {}, I);
ok('R47 · inglés recomendado tras la meta y computado para la racha', sugerencia.id === 'ingles' && sugerencia.accion === 'ingles' &&
  N.racha(limpio({ dias: { [ayer]: { ingles: 6 } } })) === 1);
const diaNuevo = limpio({ ...soloIngles, practica: { ...soloIngles.practica, dia: ayer } });
ok('R48 · otro día se vuelve a cobrar con rendimiento decreciente', N.registraIngles(diaNuevo, I, itemFacil).puntos === 4 &&
  diaNuevo.practica.puntos.ingles === Math.round(N.PUNTOS.ingles * N.PUNTOS.practicaRepetida));
const webValores = limpio(guardado(8));
ok('R49 · niveles web pagan sólo en código', N.PUNTOS.webEjercicio.every((p, i) => {
  const x = W.ejercicios.find(e => e.nivel === i + 1); return N.sumaPuntosWeb(webValores, { tipo: 'ejercicio', id: x.id }).delta === p;
}) && webValores.tramo.codigo === N.PUNTOS.webEjercicio.reduce((a, b) => a + b) && !webValores.tramo.ingles && !webValores.tramo.habla);
for (const paso of pp.pasos) {
  ok('R50 · paso web paga una vez ' + paso.id, N.sumaPuntosWeb(webValores, { tipo: 'paso', id: paso.id }).delta === N.PUNTOS.webPaso &&
    N.sumaPuntosWeb(webValores, { tipo: 'paso', id: paso.id }).delta === 0);
}
ok('R51 · proyecto web paga una vez incluso tras exportar', N.sumaPuntosWeb(webValores, { tipo: 'proyecto', id: pp.id }).delta === N.PUNTOS.webProyecto &&
  N.sumaPuntosWeb(reinicia(webValores), { tipo: 'proyecto', id: pp.id }).delta === 0);
ok('R52 · web rechaza cambios de nivel o tipo e IDs inválidos', [
  { tipo: 'ejercicio', id: ejercicio.id, nivel: 0 }, { tipo: 'ejercicio', id: ejercicio.id, nivel: 6 },
  { tipo: 'prueba', id: ejercicio.id }, { tipo: 'paso', id: '<img>' }, { tipo: 'proyecto', id: ejercicio.id }
].every(x => !N.sumaPuntosWeb(reinicia(paz), x).nuevo) &&
  !N.sumaPuntosWeb(reinicia(paz), { tipo: 'ejercicio', id: ejercicio.id, nivel: ejercicio.nivel }).delta);
const webPrimero = limpio(), webAlto = W.ejercicios.find(x => x.nivel === 5);
const cobro = N.sumaPuntosWeb(webPrimero, { tipo: 'ejercicio', id: webAlto.id });
ok('R53 · web respeta la reserva del proyecto de ascenso', cobro.delta === T.codigo / 2 && cobro.tope === 'codigo' &&
  !N.estadoExamen(webPrimero).proyectoHecho);
ok('R54 · el alcance acumulado de élite conserva todos los bancos básicos', N.RANGOS.at(-1).examen.temas === D.temas.length &&
  N.RANGOS.at(-1).examen.unidades === I.unidades.length && N.RANGOS.at(-1).examen.bloques === J.bloques.length);

{ // Estudio en el perfil: se conserva lo válido y se descarta lo raro (claves, tipos y tamaño)
  const e = N.normaliza({ v: 4, estudio: { 'estudio-leidos-py': { empezar: true, '<x>': true, largo: 'x'.repeat(41) }, 'mal key!': { a: 1 }, 'web-eval-js': 87, lista: [1] } }, D, I, J).estudio;
  ok('d.estudio conserva lo válido y descarta lo raro', JSON.stringify(e) === JSON.stringify({ 'estudio-leidos-py': { empezar: true }, 'web-eval-js': 87 }), e);
}
{ // Perfil: nombre, frase y foto validados
  const ok1 = N.normaliza({ v: 4, perfil: { nombre: '  Ana\n Pérez  ', bio: 'Hola'.repeat(60), foto: 'data:image/jpeg;base64,/9j/AAA=' } }, D, I, J).perfil;
  ok('perfil: limpia el nombre, recorta la frase y acepta una foto JPEG', ok1.nombre === 'Ana Pérez' && ok1.bio.length === 160 && ok1.foto === 'data:image/jpeg;base64,/9j/AAA=', ok1);
  const malo = N.normaliza({ v: 4, perfil: { foto: 'data:image/svg+xml;base64,PHN2Zz4=' } }, D, I, J).perfil;
  const malo2 = N.normaliza({ v: 4, perfil: { foto: 'javascript:alert(1)' } }, D, I, J).perfil;
  const grande = N.normaliza({ v: 4, perfil: { foto: 'data:image/png;base64,' + 'A'.repeat(170000) } }, D, I, J).perfil;
  ok('perfil: rechaza SVG, URLs raras y fotos demasiado grandes', !malo.foto && !malo2.foto && !grande.foto);
}
for (const lang of ['js', 'php']) {
  const d = N.NUEVO(); d.ajustes.lang = lang;
  ok('conserva el filtro de retos de ' + lang, N.normaliza(d, D, I, J).ajustes.lang === lang);
}
console.log(bien + ' bien, ' + mal + ' mal');
process.exit(mal ? 1 : 0);
