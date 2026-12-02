/* Lo que enseña el Dojo sobre Python tiene que ser lo que hace Python de verdad.
   Para cada plantilla de retos en Python, con muchas semillas, compara la salida que el Dojo da por correcta
   (calculada con su intérprete, motor.js) con la de CPython real. También las soluciones en Python de las tareas
   de «escribe el programa» (escribir.js) frente a sus pruebas, ejecutadas con CPython.
   node pruebas/retos-cpython.test.js [semillas por plantilla]   (por defecto 12) */
'use strict';
globalThis.Motor = require('../motor.js');
const D = require('../contenido.js'), W = require('../escribir.js'), PL = require('../python-lab.js');
const SEMILLAS = Number(process.argv[2]) || 6;
let bien = 0, mal = 0; const fallos = [];
const ok = (c, msg) => { if (c) bien++; else { mal++; fallos.push(msg); } };

(async () => {
  const t0 = Date.now();
  await PL.precargar();
  const plantillas = D.plantillas.filter(t => typeof t.py === 'function' && D.langsDe(t).includes('py'));
  for (const t of plantillas) {
    for (let s = 1; s <= SEMILLAS; s++) {
      const r = D.rng(s * 7919 + 13), p = t.gen(r);
      const codigo = t.py(p), entradas = t.entradas ? t.entradas(p).map(String) : [];
      const dojo = globalThis.Motor.correr(codigo, 'py', entradas);
      const real = await PL.correr(codigo, entradas);
      const igual = !real.error && !dojo.error && real.salida === dojo.salida;
      ok(igual, `plantilla ${t.id} semilla ${s}\n--- código\n${codigo}\n--- entradas ${JSON.stringify(entradas)}\n--- el Dojo enseña:\n${dojo.error ? 'ERROR ' + dojo.error.message : dojo.salida}--- CPython da:\n${real.error ? 'ERROR ' + real.error.original : real.salida}`);
    }
  }
  console.log(`  ${plantillas.length} plantillas × ${SEMILLAS} semillas comparadas con CPython ${PL.info.version}`);
  // Soluciones de «escribe el programa» (tareas sueltas y pasos de los proyectos guiados)
  const conSolucion = [...W.tareas.map(t => [t.id, t]), ...W.proyectos.flatMap(p => p.pasos.map((x, k) => [`${p.id} paso ${k + 1}`, x]))].filter(([, x]) => x.sol && x.sol.py);
  for (const [nombre, x] of conSolucion) {
    const res = await PL.compruebaPruebas(W.prepara(x.sol.py, 'py', D), x.pruebas);
    ok(res && res.every(y => y.ok), `${nombre}: la solución en Python no pasa con CPython\n${JSON.stringify(res && res.find(y => !y.ok))}`);
  }
  // Ejercicios del laboratorio: el código inicial en Python tiene que ser Python válido para CPython
  for (const t of D.temas) for (const e of t.ejercicios) if (e.inicio && e.inicio.py) {
    const r = await PL.ejecutarConDatos(e.inicio.py, (e.pruebas[0] || { entradas: [] }).entradas);
    ok(!r.error || r.error.tipo !== 'sintaxis', `ejercicio ${e.id}: el código inicial no es Python válido: ${r.error && r.error.original}`);
  }
  console.log(`  ${conSolucion.length} soluciones de «escribe el programa» y los códigos iniciales de los ejercicios, con CPython`);
  for (const f of fallos.slice(0, 15)) console.log('✗ ' + f + '\n');
  if (fallos.length > 15) console.log(`… y ${fallos.length - 15} más`);
  console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  console.log(`${bien} bien, ${mal} mal`);
  process.exit(mal ? 1 : 0);
})().catch(e => { console.log('✗ excepción', e); process.exit(1); });
