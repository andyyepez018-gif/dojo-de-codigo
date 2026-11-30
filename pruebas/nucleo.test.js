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
  ok('normaliza ' + JSON.stringify(basura).slice(0, 30), n.v === 3 && n.ajustes.meta === 20 && n.ajustes.tema === 'auto' && n.puntos >= 0 && n.plan.regla.length <= 500 && typeof n.dias === 'object', n);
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
const e = N.normaliza({ v: 2, puntos: 22000, rangoMax: 8, examenes: {} }, D, I, J);   // rango alto: hay sitio de sobra para medir lo que da cada cosa
const primerosRetos = retosDe('salida').slice(0, 8);
for (const r of primerosRetos) N.registraReto(e, D, { ...r, ok: true });
ok('8 aciertos sin ejercicio: aún no hay cinturón', N.dominados(e, D) === 0 && N.estadoTema(e, D, 'salida').retos);
ok('el siguiente paso pide el ejercicio', N.siguientePaso(e, D).id === 'ejercicio', N.siguientePaso(e, D));
const r = N.registraEjercicio(e, D, 'salida-2', 'ps');
ok('el ejercicio 2 también cuenta y sube el cinturón', r.nuevo && r.cinturon === 1 && N.temaActual(e, D).id === 'variables', r);
ok('puntos: aciertos por plantilla, ejercicio y cinturón', e.puntos - 22000 === new Set(primerosRetos.map(r => r.tpl)).size * N.PUNTOS.reto + 50 + 100, e.puntos);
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
ok('variar idioma y formato de una sola plantilla no demuestra variedad', N.estadoTema(monoplanta, D, 'salida').n === 10 && !N.estadoTema(monoplanta, D, 'salida').dominado);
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


// 6. Puntos y rangos
ok('diez rangos, de Aprendiz a Ingeniero de élite', N.RANGOS.length === 10 && N.RANGOS[0].n === 'Aprendiz' && N.RANGOS[9].n === 'Ingeniero de élite');
ok('mínimos crecientes', N.RANGOS.every((r, k) => k === 0 ? r.min === 0 : r.min > N.RANGOS[k - 1].min));
ok('rango con 0 puntos', N.rangoDe(0).i === 0 && N.rangoDe(299).i === 0 && N.rangoDe(300).i === 1, N.rangoDe(300));
ok('rango máximo', N.rangoDe(30000).i === 9 && N.rangoDe(1e7).siguiente === null && N.rangoDe(1e7).prop === 1);
ok('faltan y progreso', N.rangoDe(650).faltan === 350 && Math.abs(N.rangoDe(650).prop - 0.5) < 1e-9, N.rangoDe(650));
// Para probar el examen: dominar todo lo que entra en él (temas, unidades y bloques)
const dominaExamen = (d, k) => {
  const E = N.RANGOS[k].examen, diez = () => Array(10).fill(1);
  for (const t of D.temas.slice(0, E.temas)) { d.temas[t.id] = { ultimos: diez(), intentos: 10, aciertos: 10 }; d.ejercicios[t.ejercicios[0].id] = { ps: true }; }
  for (const u of I.unidades.slice(0, E.unidades)) d.ingles.unidades[u.id] = { ultimos: diez(), intentos: 10, aciertos: 10, conversa: 1 };
  for (const b of J.bloques.slice(0, E.bloques)) d.jerga.bloques[b.id] = { ultimos: diez(), intentos: 10, aciertos: 10 };
};
// Topes por parte: el tramo hacia el rango 2 (300 puntos) se reparte 120 código, 105 inglés y 75 habla
ok('topes del rango 2: 120 / 105 / 75', JSON.stringify(N.topes(1)) === JSON.stringify({ codigo: 120, ingles: 105, habla: 75 }), N.topes(1));
ok('los topes de cada tramo suman lo que separa un rango del siguiente', N.RANGOS.every((R, k) => !k || Object.values(N.topes(k)).reduce((a, b) => a + b) === R.min - N.RANGOS[k - 1].min));
const soloIngles = N.normaliza({ v: 2, bienvenida: true, examenes: {} }, D, I, J);
for (let k = 0; k < 40; k++) N.registraIngles(soloIngles, I, { unidad: 'u1', item: 'u1:hello', ok: true });
ok('un mismo ítem de inglés solo paga una vez por día', soloIngles.puntos === N.PUNTOS.ingles && N.estadoUnidad(soloIngles, I, 'u1').n === 1);
for (const it of I.items(I.unidades[0])) N.registraIngles(soloIngles, I, { unidad: 'u1', item: it.clave, ok: true });
ok('el tope diario limita la práctica de inglés', soloIngles.puntos === N.PUNTOS.practicaDiaria.ingles);
ok('solo con inglés no se llega al examen: el inglés se para en su tope (105)', N.sumaPuntos(soloIngles, 100, 'ingles').tope === 'ingles' && soloIngles.puntos === 105 && !N.estadoExamen(soloIngles).puntosOk);
ok('el primer fallo del ítem resta aunque la parte esté llena', N.registraIngles(soloIngles, I, { unidad: 'u1', item: 'u1:hello', ok: false }).puntos === -4 && soloIngles.tramo.ingles === 101);
const mismoDia = N.leeCodigoProgreso(N.codigoProgreso(soloIngles), D, I, J);
ok('el tope por ítem y día sigue activo tras exportar', N.registraIngles(mismoDia, I, { unidad: 'u1', item: 'u1:hello', ok: false }).puntos === 0 && mismoDia.practica.puntos.ingles === N.PUNTOS.practicaDiaria.ingles);
const soloCod = N.normaliza({ v: 2, bienvenida: true, examenes: {} }, D, I, J);
for (const r of [...retosDe('salida'), ...retosDe('variables')]) N.registraReto(soloCod, D, { ...r, ok: true });
ok('el código guarda sitio para el proyecto (la mitad de su parte)', soloCod.tramo.codigo === 60 && soloCod.puntos === 60, soloCod.tramo);
ok('el estado de las partes', (() => { const a = N.estadoExamen(soloCod).areas; return a.codigo.tiene === 60 && a.codigo.tope === 120 && !a.codigo.lleno && a.ingles.tiene === 0; })());
ok('los puntos siempre cuadran: mínimo del rango + las tres partes', [soloIngles, soloCod].every(x => x.puntos === N.RANGOS[x.rangoMax].min + x.tramo.codigo + x.tramo.ingles + x.tramo.habla));
const migr = N.normaliza({ v: 2, puntos: 5000, examenes: {} }, D, I, J);
ok('progreso de antes: los puntos de más se recortan al tope del tramo y se reparten', migr.puntos === 300 && migr.tramo.codigo === 120 && migr.tramo.ingles === 105 && migr.tramo.habla === 75, migr.tramo);
const migr2 = N.normaliza({ v: 2, puntos: 1500, rangoMax: 2, examenes: {} }, D, I, J);
ok('progreso de antes en el rango 3: lo que pasa de su mínimo se reparte 40/35/25', migr2.puntos === 1500 && migr2.tramo.k === 3 && migr2.tramo.codigo === 200 && migr2.tramo.ingles === 175 && migr2.tramo.habla === 125, migr2.tramo);
ok('un tramo que no cuadra con los puntos se repara', N.normaliza({ v: 2, puntos: 100, examenes: {}, tramo: { k: 1, codigo: 999, ingles: 0, habla: 0 } }, D, I, J).tramo.codigo === 40);
ok('un tramo bueno se conserva', JSON.stringify(N.normaliza({ v: 2, puntos: 100, examenes: {}, tramo: { k: 1, codigo: 0, ingles: 100, habla: 0 } }, D, I, J).tramo) === JSON.stringify({ k: 1, codigo: 0, ingles: 100, habla: 0 }));

// El proyecto: sus puntos caben siempre en la parte de código
const sinProy = N.normaliza({ v: 2, bienvenida: true, puntos: 180, examenes: {}, tramo: { k: 1, codigo: 0, ingles: 105, habla: 75 } }, D, I, J);
ok('con inglés y habla llenos pero sin código ni proyecto, el examen no se abre', !N.estadoExamen(sinProy).disponible && N.estadoExamen(sinProy).proyecto === 0);
let rpp = N.registraPaso(sinProy, 1, 0, false);
ok('un paso mal en un área sin saldo no resta de las otras', rpp.puntos === 0 && (sinProy.proyectos[1] || 0) === 0 && sinProy.tramo.codigo === 0);
rpp = N.registraPaso(sinProy, 1, 0, true); N.registraPaso(sinProy, 1, 1, true);
ok('cada paso bien +40', rpp.puntos === 40 && sinProy.proyectos[1] === 1 + 1);
rpp = N.registraPaso(sinProy, 1, 2, true);
ok('terminar el proyecto llena el código hasta su tope (120)', rpp.terminado && rpp.puntos === 40 && rpp.tope === 'codigo' && sinProy.tramo.codigo === 120 && sinProy.puntos === 300, rpp);
ok('con los puntos y el proyecto, pero sin dominar los temas, el examen sigue cerrado', N.estadoExamen(sinProy).puntosOk && !N.estadoExamen(sinProy).dominioOk && !N.estadoExamen(sinProy).disponible);
ok('dice qué falta dominar: 2 temas, 1 unidad y 1 bloque', (() => { const f = N.estadoExamen(sinProy).faltan; return f.length === 4 && f[0].area === 'codigo' && f[0].id === 'salida' && /0 de 8 retos/.test(f[0].falta) && f.some(x => x.area === 'ingles' && /conversación/.test(x.falta)) && f.some(x => x.area === 'habla'); })(), N.estadoExamen(sinProy).faltan);
ok('el siguiente paso no manda al proyecto si ya está hecho', N.siguientePaso(sinProy, D, {}, I).id !== 'proyecto');
dominaExamen(sinProy, 1);
ok('dominando lo que entra, el examen se abre', N.estadoExamen(sinProy).disponible && N.estadoExamen(sinProy).faltan.length === 0);
ok('repetir un paso ya hecho no da puntos', N.registraPaso(sinProy, 1, 0, true).puntos === 0);

// El examen del rango 2
const ga = N.normaliza({ v: 2, bienvenida: true, puntos: 290, examenes: {}, proyectos: { 1: 3 }, tramo: { k: 1, codigo: 110, ingles: 105, habla: 75 } }, D, I, J);
dominaExamen(ga, 1);
const r1 = retosDe('salida')[0], r2 = retosDe('salida').find(x => x.tpl !== r1.tpl);
let rr = N.registraReto(ga, D, { ...r1, ok: true });
ok('llenar la última parte abre el examen y conserva el rango aprobado', rr.cambio?.tipo === 'examen' && rr.cambio.i === 1 && N.rangoActual(ga).i === 0 && ga.puntos === 300);
ok('equivocarse resta 5 y corta el combo', N.registraReto(ga, D, { ...r1, ok: false }).puntos === -5 && ga.combo === 0 && ga.puntos === 295);
ok('repetir acierto con la misma plantilla no devuelve puntos', N.registraReto(ga, D, { ...r1, ok: true }).puntos === 0);
rr = N.registraReto(ga, D, { ...r2, ok: true });
ok('un acierto nuevo recupera hasta el tope', rr.puntos === 5 && rr.tope === 'codigo' && ga.puntos === 300, rr);

const intento = (k, falla = [], abandonado = false) => {
  const plan = N.planExamen(D, I, k, 1234 + k, { sale: false }, J, E);
  const areas = plan.map((q, i) => ({ area: q.area, ok: !abandonado && !falla.includes(i) }));
  const fallos = plan.filter((_, i) => !areas[i].ok).map(q => ({ area: q.area, spec: { ...q.spec, lang: q.spec.lang || 'py' } }));
  return { bien: plan.length - fallos.length, total: plan.length, abandonado, fallos, areas };
};
const datosAntes = JSON.stringify(ga);
ok('una respuesta no basta y no modifica el examen actual', !N.registraExamen(ga, 1, { bien: 1, total: 1 }).aprobado && JSON.stringify(ga) === datosAntes);
ok('un examen futuro y un resultado sin desglose no se aceptan', !N.registraExamen(ga, 9, intento(9)).aprobado && !N.registraExamen(ga, 1, { bien: 12, total: 12 }).aprobado);
const suspenso = intento(1, [0, 1]);
let rx = N.registraExamen(ga, 1, suspenso);
ok('suspender descuenta la multa del tramo y no sube', !rx.aprobado && rx.puntos === -20 && ga.puntos === 280 && ga.rangoMax === 0 && rx.flojas.length, rx);
ok('suspender exige recuperar puntos y repasar fallos', N.estadoExamen(ga).repaso === 2 && N.estadoExamen(ga).objetivo === 300 && N.estadoExamen(ga).espera === 20 && !N.estadoExamen(ga).disponible);
ok('reintento inmediato se rechaza sin registrar intento', !N.registraExamen(ga, 1, intento(1)).aprobado && ga.examenes.historial.length === 1);
ok('índices inexistentes o negativos no pagan ni eliminan preguntas', [-1, 9, 0.2].every(i => N.registraRepasoExamen(ga, i, true).quedan === 2));
let rp = N.registraRepasoExamen(ga, 0, false);
ok('repasar mal conserva la pregunta sin deuda', rp.puntos === 0 && rp.quedan === 2);
rp = N.registraRepasoExamen(ga, 0, true); N.registraRepasoExamen(ga, 0, true);
ok('repasar bien quita una pregunta sin generar puntos', rp.puntos === 0 && ga.examenes.repaso.length === 0 && !N.estadoExamen(ga).disponible);
let avisos = [];
for (const a of N.AREAS) { const x = N.estadoAreas(ga)[a]; if (x.tope > x.tiene) avisos.push(N.sumaPuntos(ga, x.tope - x.tiene, a).cambio); }
ok('al recuperar puntos tras el repaso vuelve a abrirse el examen', N.estadoExamen(ga).disponible && avisos.some(c => c?.tipo === 'examen'));
const gx = JSON.parse(JSON.stringify(ga));
rx = N.registraExamen(gx, 1, intento(1, [0]));
ok('con 11 de 12 se suspende', !rx.aprobado && rx.puntos === -20 && rx.nota === 11 / 12);
const gAbandono = JSON.parse(JSON.stringify(ga));
rx = N.registraExamen(gAbandono, 1, intento(1, [], true));
ok('abandonar un examen abierto aplica multa y deja todo para repasar', !rx.aprobado && rx.puntos === -20 && rx.repaso === 12);
ok('todos los exámenes piden el 100 %', N.RANGOS.slice(1).every(R => R.examen.nota === 1));
rx = N.registraExamen(ga, 1, intento(1));
ok('aprobar sube y da +150', rx.aprobado && rx.cambio.tipo === 'sube' && ga.rangoMax === 1 && N.rangoActual(ga).i === 1 && rx.puntos === 150);
ok('el premio empieza el tramo siguiente, repartido entre las tres partes', ga.tramo.k === 2 && ga.tramo.codigo === 60 && ga.tramo.ingles === 53 && ga.tramo.habla === 37 && ga.puntos === 450, ga.tramo);
ok('el mismo examen aprobado no se puede volver a registrar', !N.registraExamen(ga, 1, intento(1)).aprobado && ga.examenes.historial.length === 2);
const cadena = N.leeCodigoProgreso(N.codigoProgreso(ga), D, I, J);
ok('el ascenso v3 sobrevive a la exportación', cadena.rangoMax === 1 && cadena.examenes.legado === 0);
const largo = JSON.parse(JSON.stringify(ga));
for (let i = 0; i < 35; i++) largo.examenes.historial.push({ dia: hoy, rango: 2, bien: 13, total: 14, aprobado: false });
const recortado = N.normaliza(largo, D, I, J);
ok('el historial retiene los ascensos cuando se llena de suspensos', recortado.rangoMax === 1 && recortado.examenes.historial.length === 30 && recortado.examenes.historial[0].aprobado);
ok('la multa usa el 5 % del salto con mínimo de 20', N.multaExamen(1) === 20 && N.multaExamen(2) === 35 && N.multaExamen(9) === 400);
ok('en el último rango los fallos respetan el mínimo y no hay tramo', (() => {
  const x = N.normaliza({ v: 2, puntos: 40000, rangoMax: 9, examenes: {} }, D, I, J);
  N.sumaPuntos(x, 500, 'ingles');
  return x.puntos === 40500 && !x.tramo && !N.estadoExamen(x) && N.sumaPuntos(x, -50000, 'codigo').delta === -10500 && x.puntos === 30000;
})());
const gb = N.normaliza({ v: 2, puntos: 297, rangoMax: 1, examenes: {}, tramo: { k: 2, codigo: -3, ingles: 0, habla: 0 } }, D, I, J);
ok('v2 conserva rango aprobado y sanea deuda al migrar', gb.puntos === 300 && gb.rangoMax === 1 && gb.tramo.codigo === 0);
const antiguo = N.normaliza({ v: 2, puntos: 300, rangoMax: 1, examenes: { historial: [
  { dia: ayer, rango: 1, bien: 9, total: 12, aprobado: true }
] } }, D, I, J);
ok('un aprobado legítimo de la época de notas parciales se conserva incluso al volver a cargar', N.leeCodigoProgreso(N.codigoProgreso(antiguo), D, I, J).examenes.historial[0].aprobado);
ok('fallar con código vacío conserva rango y el saldo de inglés', (() => {
  N.sumaPuntos(gb, 10, 'ingles');
  return N.sumaPuntos(gb, -5, 'codigo').delta === 0 && gb.tramo.ingles === 10 && N.rangoActual(gb).i === 1;
})());
ok('v1 anterior a los exámenes conserva rango por puntos y el legado sobrevive a exportar', (() => {
  const x = N.normaliza({ v: 1, puntos: 5000 }, D, I, J);
  return x.rangoMax === 4 && x.puntos === 5000 && N.leeCodigoProgreso(N.codigoProgreso(x), D, I, J).rangoMax === 4;
})());
ok('v3 ignora rangoMax suelto, saltos en historial y aprobaciones parciales', N.normaliza({
  v: 3, puntos: 30000, rangoMax: 9, examenes: { historial: [
    { dia: hoy, rango: 2, bien: 14, total: 14, aprobado: true },
    { dia: hoy, rango: 1, bien: 1, total: 1, aprobado: true }
  ] }
}, D, I, J).rangoMax === 0);
ok('v2 corrupto y progreso sin versión no conceden rango', N.normaliza({ v: 2, puntos: 5000, rangoMax: 99, examenes: {} }, D, I, J).rangoMax === 0 && N.normaliza({ puntos: 5000 }, D, I, J).rangoMax === 0);
ok('cada rango dice qué debe saber (código, inglés y habla)', N.RANGOS.every(R => Array.isArray(R.sabe) && R.sabe.length === 3));
ok('el repaso guardado se limpia al normalizar', N.normaliza({ examenes: { repaso: [{ area: 'codigo', spec: { tpl: 'comas', lang: 'py', seed: 3 } }, { area: 'x', spec: {} }, { area: 'habla', spec: { bloque: 'b9', seed: 1 } }] } }, D, I, J).examenes.repaso.length === 1);
ok('cada rango (2 a 10) tiene examen, cada vez más grande y exigente', N.RANGOS.slice(1).every((R, k, a) => R.examen && (k === 0 || (R.examen.preguntas >= a[k - 1].examen.preguntas && R.examen.nota >= a[k - 1].examen.nota && R.examen.temas >= a[k - 1].examen.temas && R.examen.unidades >= a[k - 1].examen.unidades))));
ok('el último examen cubre todo: 10 temas, todas las unidades y todos los bloques', N.RANGOS[9].examen.temas === D.temas.length && N.RANGOS[9].examen.unidades === I.unidades.length && N.RANGOS[9].examen.bloques === J.bloques.length);
for (let k = 1; k < 10; k++) {
  for (const sale of [false, true]) {
    const plan = N.planExamen(D, I, k, 1234 + k, { sale }, J, E), R = N.RANGOS[k].examen;
    const esc = plan.filter(x => x.area === 'escribe');
    ok(`examen ${k + 1}: hay que escribir código desde cero (${k <= 2 ? 1 : 2}) de los temas que entran`, esc.length === (k <= 2 ? 1 : 2) && esc.every(x => E.porId[x.spec.tarea] && D.temas.findIndex(t => t.id === x.tema) < R.temas));
    const cod = plan.filter(x => x.area === 'codigo' || x.area === 'escribe'), ing = plan.filter(x => x.area === 'ingles'), hab = plan.filter(x => x.area === 'habla');
    const temas = new Set(cod.map(x => x.tema)), unidades = new Set(ing.map(x => x.unidad)), bloques = new Set(hab.map(x => x.bloque));
    ok(`examen ${k + 1}: ${R.preguntas} preguntas de código, inglés y habla`, plan.length === R.preguntas && cod.length && ing.length && hab.length);
    ok(`examen ${k + 1}: entra todo lo de ese rango y nada de más`, temas.size === R.temas && unidades.size === R.unidades && bloques.size === R.bloques
      && cod.every(x => D.temas.findIndex(t => t.id === x.tema) < R.temas) && ing.every(x => I.porId[x.unidad].n <= R.unidades) && hab.every(x => J.porId[x.bloque].n <= R.bloques), [temas.size, unidades.size, bloques.size]);
    ok(`examen ${k + 1}: lo más nuevo del rango siempre entra`, temas.has(D.temas[R.temas - 1].id) && unidades.has(I.unidades[R.unidades - 1].id) && bloques.has(J.bloques[R.bloques - 1].id));
    ok(`examen ${k + 1}: escuchar solo si hay voz; nunca hablar`, plan.every(x => x.area !== 'ingles' || x.spec.tipo !== 'habla') && (sale || plan.every(x => !['escucha', 'dictado'].includes(x.spec.tipo))));
    let generadas = 0; for (const x of plan) { try { const g = x.area === 'escribe' ? E.porId[x.spec.tarea] : x.area === 'codigo' ? (D.generar(x.spec) || D.generar({ ...x.spec, tipo: 'salida' })) : x.area === 'ingles' ? I.generar(x.spec, { sale, entra: false }) : J.generar(x.spec); if (g) generadas++; } catch (e) {} }
    ok(`examen ${k + 1}: todas las preguntas se generan`, generadas === plan.length, generadas);
  }
}
// Habla de programador y fallos que ahora restan
const hj = N.normaliza({ v: 2, bienvenida: true, puntos: 100 }, D, I, J);
ok('Habla empieza en el bloque 1', N.bloqueActual(hj, J).id === 'b1');
let rj = N.registraJerga(hj, J, { bloque: 'b1', item: 'b1:variable', ok: true });
ok('acierto de habla +8', rj.puntos === 8 && N.leeDia(hj).jerga === 1);
rj = N.registraJerga(hj, J, { bloque: 'b1', item: 'b1:variable', ok: false });
ok('fallo de habla −4 y vuelve a repasarse', rj.puntos === -4 && hj.jerga.tarjetas['b1:variable'].caja === 0);
for (const it of J.items(J.bloques[0]).slice(0, 8)) N.registraJerga(hj, J, { bloque: 'b1', item: it.clave, ok: true });
ok('dominar un bloque pasa al siguiente', N.estadoBloque(hj, J, 'b1').dominado && N.bloqueActual(hj, J).id === 'b2');
ok('fallar un ejercicio del laboratorio resta 5', N.registraFallo(hj, N.PUNTOS.ejercicioFallo).delta === -5);
ok('un turno de conversación no entendido resta 2', N.registraFallo(hj, N.PUNTOS.conversaFallo).delta === -2);
const ew = N.normaliza({ puntos: 50 }, D, I, J);
ok('escribir bien vale 15', N.registraReto(ew, D, { tema: 'leer', tarea: 'doble', lang: 'py', ok: true, tipo: 'escribe' }).puntos === 15 && ew.escritos.doble.aciertos === 1);
const retoCompleta = { ...retosDe('leer')[0], ok: true, tipo: 'completa' };
ok('completar una línea vale como un reto y alternar tipo no duplica el premio', N.registraReto(ew, D, retoCompleta).puntos === 10 &&
  N.registraReto(ew, D, { ...retoCompleta, tipo: 'salida' }).puntos === 0);
ok('escribir mal resta 5', N.registraReto(ew, D, { tema: 'leer', tarea: 'doble', lang: 'py', ok: false, tipo: 'escribe' }).puntos === -5 && ew.escritos.doble.fallos === 1);
ok('normaliza escritos y proyectos', (() => { const z = N.normaliza({ escritos: { doble: { aciertos: 2 }, 'MAL ID': {} }, proyectos: { 1: 9, x: 2, 3: 1 } }, D, I, J); return z.escritos.doble.aciertos === 2 && !z.escritos['MAL ID'] && z.proyectos[1] === 3 && z.proyectos[3] === 1 && !z.proyectos.x; })());
ok('el código de progreso lleva habla y exámenes', isDeepStrictEqual(N.leeCodigoProgreso(N.codigoProgreso(hj), D, I, J).jerga, hj.jerga));
const g3 = N.normaliza({ v: 2, puntos: 3 }, D, I);
ok('los puntos nunca bajan de 0 ni admiten valores no finitos', N.sumaPuntos(g3, -50).delta === -3 && g3.puntos === 0 &&
  N.sumaPuntos(g3, NaN).delta === 0 && N.sumaPuntos(g3, Infinity).delta === 0);
ok('un día guardado sin puntos (de antes de los puntos) queda en 0, no en −1.000.000.000', N.normaliza({ v: 2, dias: { '2026-11-24': { retos: 3 } } }, D, I, J).dias['2026-11-24'].puntos === 0 && N.normaliza({ v: 2, dias: { '2026-11-24': { retos: 3, puntos: -1e9 } } }, D, I, J).dias['2026-11-24'].puntos === -1e9);
ok('el día guarda los puntos netos', N.leeDia(g3).puntos === -3, N.leeDia(g3));
const g4 = N.normaliza({ v: 2, puntos: 22000, rangoMax: 8, examenes: {}, ajustes: { meta: 10 } }, D, I); let tot = 0;
for (let k = 0; k < 10; k++) tot += N.registraReto(g4, D, { tema: 'salida', tpl: 'comas', lang: 'ps', ok: true }).puntos;
ok('la meta conserva el aviso sin dar XP por volumen', tot === 10 && N.leeDia(g4).retos === g4.ajustes.meta, tot);

// 7. Inglés
const en = N.normaliza({ v: 2, bienvenida: true, puntos: 22000, rangoMax: 8, examenes: {} }, D, I);
ok('empieza en la unidad 1', N.unidadActual(en, I).id === 'u1' && N.unidadesDominadas(en, I) === 0);
let ri = N.registraIngles(en, I, { unidad: 'u1', item: 'u1:hello', ok: true });
ok('acierto de inglés +8', ri.puntos === 8 && N.leeDia(en).ingles === 1 && N.leeDia(en).inglesOk === 1, ri);
ri = N.registraIngles(en, I, { unidad: 'u1', item: 'u1:hello', ok: false });
ok('fallo de inglés −4 y vuelve a la caja 0', ri.puntos === -4 && en.ingles.tarjetas['u1:hello'].caja === 0, ri);
ri = N.registraIngles(en, I, { unidad: 'u1', item: 'u1:f2', ok: false, habla: true, casi: true });
ok('pronunciar casi bien sirve como práctica sin sumar XP', ri.puntos === 0, ri);
ri = N.registraIngles(en, I, { unidad: 'u1', item: 'u1:f2', ok: false, habla: true });
ok('pronunciar mal resta tras un casi que no penalizó', ri.puntos === -2, ri);
ok('el mismo fallo de pronunciación solo penaliza una vez por día', N.registraIngles(en, I, { unidad: 'u1', item: 'u1:f2', ok: false, habla: true }).puntos === 0);
ri = N.registraIngles(en, I, { unidad: 'u1', item: 'u1:f2', ok: true, habla: true });
ok('pronunciar bien +12', ri.puntos === 12, ri);
for (const it of I.items(I.unidades[0]).slice(0, 9)) N.registraIngles(en, I, { unidad: 'u1', item: it.clave, ok: true });
ok('retos de la unidad dominados, falta conversar', N.estadoUnidad(en, I, 'u1').retos && !N.estadoUnidad(en, I, 'u1').dominada);
ok('una conversación a medias no cuenta', N.registraConversacion(en, I, 'u1', { turnos: 4, bien: 2 }).completa === false);
const rc = N.registraConversacion(en, I, 'u1', { turnos: 4, bien: 3 });
ok('conversar domina la unidad: +40 y +100', rc.completa && rc.unidad === 1 && rc.puntos === 140 && N.unidadActual(en, I).id === 'u2', rc);
ok('otra conversación practica pero no paga', N.registraConversacion(en, I, 'u1', { turnos: 4, bien: 4 }).puntos === 0);
ok('la actividad de inglés sigue contabilizando repeticiones', N.leeDia(en).ingles === 15);
en.ingles.tarjetas['u1:hello'].visto = N.diasAtras(1); en.ingles.tarjetas['u1:hello'].vence = hoy;
ok('repaso de inglés pendiente', N.pendientesIngles(en, I).some(x => x.clave === 'u1:hello'), N.pendientesIngles(en, I));
en.ingles.tarjetas['u9:f1'] = { caja: 0, vence: hoy, aciertos: 0, fallos: 1, visto: N.diasAtras(2) };
ok('no repasa unidades que aún no tocan', !N.pendientesIngles(en, I).some(x => x.clave === 'u9:f1'));
const enLimpio = N.normaliza({ ingles: { unidades: { u1: { ultimos: [1, 'x', 0], intentos: '3', conversa: -2 }, u99: {}, __proto__: {} }, tarjetas: { 'u1:hello': { caja: 9 }, 'u1:nada': {}, 'x': 1 } } }, D, I);
ok('normaliza el inglés', enLimpio.ingles.unidades.u1.ultimos.join() === '1,1,0' && enLimpio.ingles.unidades.u1.conversa === 0 && !enLimpio.ingles.unidades.u99 && enLimpio.ingles.tarjetas['u1:hello'].caja === 5 && !enLimpio.ingles.tarjetas['u1:nada'], enLimpio.ingles);
const vueltaEn = N.leeCodigoProgreso(N.codigoProgreso(en), D, I);
ok('el código de progreso lleva el inglés y los rangos', isDeepStrictEqual(vueltaEn.ingles, en.ingles) && vueltaEn.puntos === en.puntos && vueltaEn.rangoMax === en.rangoMax);
const sp = N.siguientePaso(N.normaliza({ v: 2, bienvenida: true, dias: { [hoy]: { retos: 20, aciertos: 18 } } }, D, I), D, {}, I);
ok('tras la meta de retos, toca inglés', sp.id === 'ingles' && sp.accion === 'ingles', sp);
ok('la racha cuenta los días de inglés', N.racha(N.normaliza({ dias: { [ayer]: { ingles: 6 } } }, D, I)) === 1);
const otroDia = N.normaliza({ ...JSON.parse(JSON.stringify(soloIngles)), practica: { ...soloIngles.practica, dia: ayer } }, D, I, J);
ok('otro día vuelve a pagar el ítem con rendimiento decreciente', N.registraIngles(otroDia, I, { unidad: 'u1', item: 'u1:hello', ok: true }).puntos === 4 &&
  otroDia.practica.puntos.ingles === Math.round(N.PUNTOS.ingles * N.PUNTOS.practicaRepetida));
const clavesRaras = N.normaliza(JSON.parse('{"ingles":{"tarjetas":{"constructor:hello":{},"u1:hello:alias":{}}},"jerga":{"tarjetas":{"constructor:variable":{}}}}'), D, I, J);
ok('la importación descarta claves de tarjeta ajenas al catálogo', !Object.keys(clavesRaras.ingles.tarjetas).length && !Object.keys(clavesRaras.jerga.tarjetas).length);

const web = N.normaliza({ v: 2, puntos: 22000, rangoMax: 8, examenes: {} }, D, I, J);
const cobros = N.PUNTOS.webEjercicio.map((_, i) => N.sumaPuntosWeb(web, { tipo: 'ejercicio', id: 'html-e' + i, nivel: i + 1 }).delta);
ok('web paga por dificultad y solo en código', cobros.every((p, i) => p === N.PUNTOS.webEjercicio[i]) && web.tramo.codigo === cobros.reduce((a, b) => a + b, 0) && web.tramo.ingles === 0);
for (const [tipo, valor] of [['paso', N.PUNTOS.webPaso], ['proyecto', N.PUNTOS.webProyecto]]) {
  const id = 'sitio-1-' + tipo, res = N.sumaPuntosWeb(web, { tipo, id });
  ok('web paga cada ' + tipo + ' una vez', res.nuevo && res.delta === valor && N.sumaPuntosWeb(web, { tipo, id }).delta === 0);
}
const webRecargado = N.leeCodigoProgreso(N.codigoProgreso(web), D, I, J);
ok('web conserva el id pagado al cambiar de nivel y recargar', N.sumaPuntosWeb(webRecargado, { tipo: 'ejercicio', id: 'html-e0', nivel: 5 }).delta === 0);
ok('cambiar el tipo no duplica un id de web', N.sumaPuntosWeb(webRecargado, { tipo: 'proyecto', id: 'html-e0' }).delta === 0);
ok('web rechaza nivel, tipo e id inválidos', [
  { tipo: 'ejercicio', id: 'css-e1', nivel: 0 }, { tipo: 'ejercicio', id: 'css-e1', nivel: 6 },
  { tipo: 'prueba', id: 'css-e1' }, { tipo: 'paso', id: '<img>' }
].every(x => !N.sumaPuntosWeb(web, x).nuevo));
ok('web respeta reserva del proyecto de ascenso', (() => {
  const x = N.normaliza(null, D, I, J);
  const r = N.sumaPuntosWeb(x, { tipo: 'proyecto', id: 'web1' });
  return r.delta === 60 && r.tope === 'codigo' && !N.estadoExamen(x).proyectoHecho;
})());
console.log(`${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
