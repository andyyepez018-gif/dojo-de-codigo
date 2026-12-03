'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises'), path = require('node:path'), os = require('node:os');
globalThis.Motor = require('../motor.js');
const D = require('../contenido.js'), E = require('../escribir.js');
const W = require('../web.js'), A = require('../avanzado.js');
const I = require('../ingles.js'), J = require('../habla.js'), N = require('../nucleo.js');
const L = N.niveles;

function transversales(d) {
  for (const u of I.unidades) d.ingles.unidades[u.id] = { ultimos: Array(8).fill(1), intentos: 8, aciertos: 8, conversa: 1 };
  for (const b of J.bloques) d.jerga.bloques[b.id] = { ultimos: Array(8).fill(1), intentos: 8, aciertos: 8 };
}

async function dominio(d, id) {
  const lang = L.catalogo().find(x => x.id === id).motor;
  const { temas } = L.estado(d, id).requisitos;
  for (const tema of temas) {
    const familias = D.plantillasNivel(lang).filter(x => x.tema === tema);
    const escritura = E.tareas.filter(x => x.tema === tema)[1];
    await L.registraPractica(d, id, tema, { tipo: 'escribe', id: escritura.id, lang, codigo: escritura.sol[lang] });
    for (let vuelta = 0; vuelta < 120 && L.estado(d, id).requisitos.temas.includes(tema); vuelta++) {
      const t = familias[vuelta % familias.length];
      L.registraPractica(d, id, tema, { tipo: 'reto', id: t.id, lang, semilla: 42851 * (vuelta + 1), ok: true });
    }
    assert(!L.estado(d, id).requisitos.temas.includes(tema), id + ' · ' + tema);
  }
}

async function pruebaRutasWeb() {
  const d = N.NUEVO();
  assert(L.selecciona(d, { lenguajes: ['js', 'php'] }));
  transversales(d);
  for (const id of ['js', 'php']) {
    assert.equal(L.catalogo().find(x => x.id === id).maximo, 5);
    for (const tema of D.temas) {
      const familias = D.plantillasNivel(id).filter(x => x.tema === tema.id);
      assert.equal(familias.length, 4);
      for (const plantilla of familias) {
        for (const seed of [8, 513]) {
          const reto = D.generar({ tpl: plantilla.id, lang: id, tipo: 'salida', seed });
          const resultado = await E.corrige(reto.codigo, id, [{ entradas: reto.entradas, salida: reto.salida }], D);
          assert(resultado.ok, JSON.stringify({ id, plantilla: plantilla.id, seed, resultado }));
        }
      }
      for (const tarea of E.tareas.filter(t => t.tema === tema.id)) {
        assert((await E.corrige(tarea.sol[id], id, tarea.pruebas, D)).ok, tarea.id + ' ' + id);
      }
    }
    for (let nivel = 2; nivel <= 5; nivel++) {
      await dominio(d, id);
      const proyecto = E.proyectosWeb[nivel];
      assert.equal(L.consigna(d, id).id, proyecto.id);
      assert.equal(L.planExamen(d, id, 100), null);
      for (const [i, paso] of proyecto.pasos.entries()) {
        const resultado = await L.entrega(d, id, i, paso.sol[id]);
        assert(resultado?.ok, JSON.stringify({ id, nivel, i, resultado }));
      }
      const plan = L.planExamen(d, id, 100);
      assert(plan);
      for (const q of plan.preguntas.filter(x => x.tema)) {
        assert.equal(q.spec.lang, id);
        if (q.area === 'codigo') assert(D.generar(q.spec));
        if (q.area === 'escribe') assert(E.porId[q.spec.tarea].sol[id]);
      }
      assert(L.registraExamen(d, plan, plan.preguntas.map(() => true)).aprobado);
      d.niveles = L.normaliza(d.niveles);
      assert.equal(L.estado(d, id).nivel, nivel);
      assert.equal(L.estado(d, id).puntos, 500 * (nivel - 1));
    }
  }
}

function datosPreguntaPractica(d, id, grupoId, preguntaId) {
  const grupo = L.practicaAvanzada(d, id).find(g => g.id === grupoId);
  const pregunta = grupo.preguntas.find(q => q.id === preguntaId);
  const nivel = L.estado(d, id).siguiente.nivel;
  return { ...pregunta, ...L.preguntaAvanzada(id, nivel, preguntaId, pregunta.semilla) };
}

function pruebaBloqueoPractica(d, id, grupoId, muestra, cuestion) {
  const copia = structuredClone(d);
  const hoy = N.hoyClave();
  const ayer = N.sumaDias(hoy, -1);
  const Fecha = globalThis.Date;
  const fechaAyer = new Fecha(ayer + 'T12:00:00');
  let anterior;
  try {
    globalThis.Date = class extends Fecha {
      constructor(...args) { super(...(args.length ? args : [fechaAyer.getTime()])); }
    };
    anterior = datosPreguntaPractica(copia, id, grupoId, muestra.id);
    const mal = { ...muestra, semilla: anterior.semilla, opcion: (anterior.correcta + 1) % anterior.opciones.length };
    assert.deepEqual(L.registraPractica(copia, id, grupoId, mal), { ok: false, puntos: 0, bloqueadaHasta: hoy });
    copia.niveles = L.normaliza(copia.niveles);
    assert.equal(datosPreguntaPractica(copia, id, grupoId, muestra.id).bloqueadaHasta, hoy);
    assert.equal(L.registraPractica(copia, id, grupoId, { ...mal, opcion: anterior.correcta }), null);
    assert.equal(L.registraPractica(copia, id, grupoId, muestra), null);
  } finally {
    globalThis.Date = Fecha;
  }
  assert.notEqual(anterior.semilla, cuestion.semilla);
  assert.equal(datosPreguntaPractica(copia, id, grupoId, muestra.id).bloqueadaHasta, null);
  assert(L.registraPractica(copia, id, grupoId, muestra).ok);
}

function pruebaRubricasAvanzadas() {
  const paso = A.planNivel(11).proyecto.pasos[0];
  const { py, cpp } = paso.inicio;
  assert(A.corrigeNivel(paso, py, 'py', Motor).resultados.every(r => r.ok));
  assert(A.corrigeNivel(paso, cpp, 'cpp', Motor).resultados.every(r => r.ok));
  assert.equal(A.corrigeNivel(paso, paso.sol.py + '\n' + py, 'py', Motor).ok, false);
  assert.equal(A.corrigeNivel(paso, cpp + '\n/*' + paso.sol.cpp + '*/', 'cpp', Motor).ok, false);
  const expandido = paso.sol.py.replaceAll('return conRecargo(n)', 'return conRecargo(*[n])');
  const porNombre = paso.sol.py.replaceAll('return conRecargo(n)', 'return conRecargo(n=n)');
  for (const codigo of [expandido, porNombre]) {
    const resultado = A.corrigeNivel(paso, codigo, 'py', Motor);
    assert(resultado.resultados.every(r => r.ok), 'el intérprete admite la llamada de Python');
    assert.equal(resultado.estructura, false, 'la rúbrica exige reenviar el parámetro posicional sin envolverlo');
  }
  const suite = A.planNivel(10).proyecto.pasos[0];
  assert.equal(A.corrigeNivel(suite, 'def prueba(): return recorta(-5) == 0 and recorta(500) == 100 and recorta(50) == 50',
    'py', Motor).ok, false);
  assert.equal(L.actividadExamenAvanzado({ avanzada: true, lang: 'py', seed: 1, nivel: '__proto__' }), null);
}

function pruebaVariacionLecturas(d, id, plan) {
  const firma = examen => examen.preguntas.filter(q => q.area === 'lectura' && q.nueva).map(q => q.spec.id).sort().join(',');
  const firmas = new Set(Array.from({ length: 24 }, (_, i) => firma(L.planExamen(d, id, i + 1))));
  assert(firmas.size >= 8, id + ' nivel ' + plan.nivel);
  assert.deepEqual(L.planExamen(d, id, plan.semilla), plan);
}

function pruebaRepasoLectura(datos, id, plan) {
  const d = structuredClone(datos);
  const i = plan.preguntas.findIndex(q => q.area === 'lectura' && q.nueva);
  const enExamen = new Set(plan.preguntas.filter(q => q.area === 'lectura').map(q => q.spec.id));
  const resultados = plan.preguntas.map((_, k) => k !== i);
  assert.equal(L.registraExamen(d, plan, resultados).aprobado, false);
  const repaso = L.repaso(d, id, i);
  assert.equal(repaso.spec.nivel, plan.nivel);
  assert(!enExamen.has(repaso.spec.id));
  assert.deepEqual(L.repaso(d, id, i, true), repaso);
  const hoy = N.hoyClave();
  const manana = N.sumaDias(hoy, 1);
  const pregunta = L.preguntaAvanzada(id, repaso.spec.nivel, repaso.spec.id, repaso.spec.seed);
  const opcion = (pregunta.correcta + 1) % pregunta.opciones.length;
  assert.deepEqual(L.repaso(d, id, i, { opcion, spec: plan.preguntas[i].spec }), repaso);
  const fallo = L.repaso(d, id, i, { opcion, spec: repaso.spec });
  assert.deepEqual(fallo, { ...repaso, resuelto: false, bloqueadaHasta: manana });
  d.niveles = L.normaliza(JSON.parse(JSON.stringify(d.niveles)));
  assert.deepEqual(L.repaso(d, id, i), { ...repaso, bloqueadaHasta: manana });
  const importado = N.leeCodigoProgreso(N.codigoProgreso(d), D, I, J);
  assert.deepEqual(L.repaso(importado, id, i), { ...repaso, bloqueadaHasta: manana });
  assert.equal(L.repaso(d, id, i, { opcion: pregunta.correcta, spec: repaso.spec }).resuelto, undefined);
  assert.equal(L.planExamen(d, id, plan.semilla + 1), null);

  const Fecha = globalThis.Date;
  const fechaManana = new Fecha(manana + 'T12:00:00');
  try {
    globalThis.Date = class extends Fecha {
      constructor(...args) { super(...(args.length ? args : [fechaManana.getTime()])); }
    };
    const siguiente = L.repaso(d, id, i);
    assert.equal(siguiente.bloqueadaHasta, null);
    assert.notEqual(siguiente.spec.id, repaso.spec.id);
    assert(!enExamen.has(siguiente.spec.id));
    const { correcta } = L.preguntaAvanzada(id, siguiente.spec.nivel, siguiente.spec.id, siguiente.spec.seed);
    assert.equal(L.repaso(d, id, i, { opcion: correcta, spec: repaso.spec }).resuelto, undefined);
    assert.equal(L.repaso(d, id, i, { opcion: correcta, spec: siguiente.spec }).resuelto, true);
  } finally {
    globalThis.Date = Fecha;
  }
  assert.equal(L.repaso(d, id, i), null);
  assert(L.planExamen(d, id, plan.semilla + 1));
}

function pruebaRutaAvanzada(datos, id) {
  let d = structuredClone(datos);
  const lang = L.catalogo().find(x => x.id === id).motor;
  const hoy = N.hoyClave(), antes = N.sumaDias(hoy, -14);
  for (let nivel = 6; nivel <= 13; nivel++) {
    const { proyecto, grupos } = A.planNivel(nivel);
    assert.equal(L.estado(d, id).siguiente.nivel, nivel);
    assert.equal(L.planExamen(d, id, 17), null);
    assert.deepEqual(L.practicaAvanzada(d, id).map(g => g.id), grupos.map(g => g.id));
    for (const grupo of grupos) {
      for (const tarea of grupo.tareas) {
        const muestra = { tipo: 'tarea-avanzada', id: tarea.id, lang, codigo: '' };
        assert.deepEqual(L.registraPractica(d, id, grupo.id, muestra), { ok: false, puntos: 0 });
        muestra.codigo = tarea.sol[lang];
        assert(L.registraPractica(d, id, grupo.id, muestra).ok, tarea.id + ' ' + lang);
        assert.deepEqual(L.registraPractica(d, id, grupo.id, muestra), { ok: true, puntos: 0 });
      }
      for (const item of grupo.preguntas) {
        const cuestion = datosPreguntaPractica(d, id, grupo.id, item.id);
        const { semilla, correcta } = cuestion;
        const muestra = { tipo: 'lectura-avanzada', id: item.id, lang, semilla, opcion: correcta };
        if (nivel === 8) pruebaBloqueoPractica(d, id, grupo.id, muestra, cuestion);
        assert(L.registraPractica(d, id, grupo.id, muestra).ok);
      }
    }
    assert.equal(L.consigna(d, id).titulo, proyecto.titulo);
    for (const [i, paso] of proyecto.pasos.entries()) {
      assert(L.consigna(d, id).actividades[i].id);
      if (paso.inicio && nivel === 9) assert.equal(L.entrega(d, id, i, paso.inicio[lang]).ok, false);
      const resultado = L.entrega(d, id, i, paso.sol[lang]);
      assert(resultado.ok, JSON.stringify({ nivel, id, i, error: resultado.resultados.find(r => !r.ok)?.error?.message }));
      assert.equal(L.entrega(d, id, i, paso.sol[lang]), null);
    }
    if (nivel === 13) {
      assert.equal(L.planExamen(d, id, 17), null);
      const ruta = d.niveles.rutas[id];
      const familias = D.plantillas.filter(x => D.langsDe(x).includes(lang)).slice(0, 10);
      familias.forEach((x, i) => {
        ruta.vistoCodigo[x.id] = i === 0 ? N.sumaDias(hoy, -13) : antes;
        L.registraPractica(d, id, x.tema, { tipo: 'reto', id: x.id, lang, semilla: 43, ok: i !== 1 });
      });
      assert.deepEqual(L.estado(d, id).requisitos.retencion.codigo, { total: 9, bien: 8, cumple: false });
      ruta.vistoCodigo[familias[0].id] = antes;
      L.registraPractica(d, id, familias[0].tema, { tipo: 'reto', id: familias[0].id, lang, semilla: 47, ok: true });
      assert.deepEqual(L.estado(d, id).requisitos.retencion.codigo, { total: 10, bien: 9, cumple: true });
      const retencion = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, { anterior: antes, dia: hoy, ok: true }]));
      d.retencion.ingles = retencion;
      assert.equal(L.planExamen(d, id, 17), null);
      d.retencion.habla = retencion;
      const identificador = familias[2].id;
      const original = ruta.retencionCodigo[identificador];
      ruta.retencionCodigo[identificador] = { anterior: N.sumaDias(hoy, -105), dia: N.sumaDias(hoy, -91), ok: true };
      assert.equal(L.planExamen(d, id, 17), null);
      ruta.retencionCodigo[identificador] = original;
    }
    const plan = L.planExamen(d, id, 17);
    assert(plan, id + ' nivel ' + nivel);
    assert(N.duracionExamen(plan.preguntas) <= 60);
    pruebaVariacionLecturas(d, id, plan);
    pruebaRepasoLectura(d, id, plan);
    const bancoPractica = new Set(Array.from({ length: 8 }, (_, i) => A.planNivel(i + 6))
      .flatMap(p => [...p.proyecto.pasos, ...p.grupos.flatMap(g => [...g.tareas, ...g.preguntas])]).map(x => x.id));
    let indiceEscritura = -1;
    let solucionEscritura;
    for (const [i, q] of plan.preguntas.entries()) {
      if (q.area === 'ingles' || q.area === 'habla') continue;
      assert.equal(q.spec.lang, lang);
      const clave = q.spec.id || q.spec.tarea || q.spec.tpl;
      assert(clave && !bancoPractica.has(clave), clave);
      if (q.spec.avanzada && q.area === 'lectura') assert(L.preguntaAvanzada(id, q.spec.nivel, q.spec.id, q.spec.seed));
      if (q.area === 'escribe-av' || q.area === 'algoritmo') {
        const tarea = A.bancoExamenNivel(nivel).tareas.find(t => t.id === (q.spec.id || q.spec.tarea));
        assert.equal(L.actividadExamenAvanzado(q.spec).id, tarea.id);
        assert(L.corrigeEscrituraAvanzada(d, plan, i, tarea.sol[lang]).ok);
        indiceEscritura = i;
        solucionEscritura = tarea.sol[lang];
      }
    }
    assert(indiceEscritura >= 0, 'El examen debe corregir código en todos los niveles avanzados');
    const respuestas = plan.preguntas.map(() => true);
    respuestas[indiceEscritura] = false;
    assert.equal(L.registraExamen(d, plan, respuestas).aprobado, false);
    assert.equal(L.planExamen(d, id, 18), null);
    assert.equal(L.corrigeEscrituraAvanzada(d, { ...plan, semilla: 18 }, indiceEscritura, solucionEscritura), null);
    assert(L.corrigeEscrituraAvanzada(d, plan, indiceEscritura, solucionEscritura).ok);
    assert.deepEqual(L.repaso(d, id, indiceEscritura, true), plan.preguntas[indiceEscritura]);
    respuestas[indiceEscritura] = true;
    assert.equal(L.registraExamen(d, plan, respuestas).nivel, nivel);
    d.niveles = L.normaliza(d.niveles);
    assert.equal(L.estado(d, id).puntos, 500 * (nivel - 1));
  }
  assert.equal(L.estado(d, id).requisitos, null);
  assert.equal(L.estado(d, id).siguiente, null);
}

async function prueba() {
  await pruebaRutasWeb();
  pruebaRubricasAvanzadas();
  assert.equal(L.catalogo().find(x => x.id === 'python').niveles.length, 13);
  assert.deepEqual(L.validaSeleccion({ lenguajes: ['ps', 'cpp', 'cpp', {}, '__proto__', 'js'], herramientas: ['pseint', 'py'] }),
    { ok: true, lenguajes: ['cpp', 'js'], herramientas: ['pseint'] });
  assert.equal(L.validaSeleccion({ lenguajes: 'cpp' }).ok, false);
  assert.deepEqual(L.normaliza({ v: 4, rangoMax: 12 }).rutas, {});
  assert.deepEqual(L.normaliza({ v: 5, lenguajes: [], herramientas: [null, 'html', 'html'], rutas: { php: { pagos: {} } } }).lenguajes, ['python']);
  const saldoInventado = { v: 5, lenguajes: ['python'], rutas: {
    python: { pagos: { 2: Object.keys(L.PUNTOS), 3: Object.keys(L.PUNTOS) }, entregas: { 2: ['sí', true] } }
  } };
  const limpio = N.NUEVO();
  limpio.niveles = L.normaliza(saldoInventado);
  assert.equal(L.estado(limpio, 'python').nivel, 1);
  assert.deepEqual(limpio.niveles.rutas.python.entregas[2], []);
  assert.equal(limpio.niveles.rutas.python.pagos[3], undefined);
  let d = N.NUEVO();
  assert.equal(L.selecciona(d, { lenguajes: [], herramientas: ['html'] }), false);
  assert(L.selecciona(d, { lenguajes: ['python', 'cpp', 'js', 'php'], herramientas: ['html', 'css', 'pseint'] }));
  await dominio(d, 'python');
  assert.equal(L.estado(d, 'python').puntos, 200);
  assert.equal(L.planExamen(d, 'python', 10), null);
  transversales(d);
  assert.equal(L.acredita(d, 'python'), 50);
  assert.equal(L.acredita(d, 'python'), 0);
  assert.equal(L.entrega(d, 'python', 0, 'print(0)').ok, false);

  const extras = {
    2: { py: 'n=int(input())\nprint(n+n//10)', cpp: 'int n; cin >> n; cout << n + n/10;' },
    3: { py: 'try:\n    n=int(input())\nexcept ValueError:\n    n=-1\nprint("nota no válida" if n<0 or n>10 else "aprobado" if n>=5 else "suspendido")',
      cpp: 'string s; cin >> s; int n=-1; if(s.length()==1 && s[0]>=\'0\' && s[0]<=\'9\') n=s[0]-\'0\'; if(s=="10") n=10; if(n<0) cout << "nota no válida"; else if(n>=5) cout << "aprobado"; else cout << "suspendido";' },
    4: { py: 'n=int(input())\ns=0\nfor i in range(1,n+1):\n    s+=i\nprint(s)',
      cpp: 'int n,s=0; cin >> n; for(int i=1;i<=n;i++) s+=i; cout << s;' }
  };
  const bucle = { py: 'n=int(input())\ns=0\nwhile n!=0:\n    s+=n\n    n=int(input())\nprint(s)',
    cpp: 'int n,s=0; cin >> n; while(n!=0){s+=n; cin >> n;} cout << s;' };
  for (const id of ['python', 'cpp']) {
    const lang = id === 'python' ? 'py' : 'cpp';
    for (let nivel = 2; nivel <= 5; nivel++) {
      await dominio(d, id);
      const proyecto = E.proyectos.find(x => x.id === L.consigna(d, id).id);
      const codigos = proyecto.pasos.map(x => x.sol[lang]);
      if (extras[nivel]) codigos.push(extras[nivel][lang]);
      if (nivel === 4) codigos.push(bucle[lang]);
      if (nivel === 5) {
        const vocales = { py: 'def vocales(s):\n    return sum(1 for c in s if c in "aeiou")\n',
          cpp: 'int vocales(string s) {\nint v=0;\nfor(int i=0;i<s.length();i++){char c=s[i]; if(c==97||c==101||c==105||c==111||c==117) v++;}\nreturn v;\n}\n' };
        const palindromo = { py: 'def palindromo(s):\n    return "sí" if s==s[::-1] else "no"\n',
          cpp: 'string palindromo(string s) {\nfor(int i=0;i<s.length()/2;i++) if(s[i]!=s[s.length()-i-1]) return "no";\nreturn "sí";\n}\n' };
        codigos.push(
          vocales[lang] + (lang === 'py' ? 'print(vocales(input()))' : 'string s; cin >> s; cout << vocales(s);'),
          palindromo[lang] + (lang === 'py' ? 'print(palindromo(input()))' : 'string s; cin >> s; cout << palindromo(s);'),
          vocales[lang] + palindromo[lang] + (lang === 'py'
            ? 'palabras=[input(),input(),input()]\nfor s in palabras:\n    print(len(s),vocales(s),palindromo(s))'
            : 'string a[3]; for(int i=0;i<3;i++) cin >> a[i]; for(int i=0;i<3;i++) cout << a[i].length() << " " << vocales(a[i]) << " " << palindromo(a[i]) << endl;'));
      }
      codigos.forEach((codigo, i) => {
        const resultado = L.entrega(d, id, i, codigo);
        assert(resultado?.ok, JSON.stringify({ id, nivel, i, resultado }));
      });
      const plan = L.planExamen(d, id, 17);
      assert(plan);
      if (nivel === 2) {
        for (const retira of [
          copia => { delete copia.niveles.rutas[id].temas.salida; },
          copia => { copia.niveles.rutas[id].entregas[nivel].pop(); },
          copia => { copia.ingles.unidades.u1.conversa = 0; },
          copia => { delete copia.jerga.bloques.b1; }
        ]) {
          const incompleto = structuredClone(d);
          retira(incompleto);
          assert.equal(L.planExamen(incompleto, id, 17), null);
          assert.equal(L.registraExamen(incompleto, plan, plan.preguntas.map(() => true)), null);
          assert.equal(L.estado(incompleto, id).nivel, 1);
        }
      }
      assert(N.duracionExamen(plan.preguntas) <= 60);
      const tecnicas = plan.preguntas.filter(q => q.tema);
      assert(tecnicas.every(q => q.spec.lang === lang));
      assert(tecnicas.filter(q => q.nueva).length >= tecnicas.length / 2);
      for (const q of tecnicas.filter(q => q.area === 'codigo')) assert(D.generar(q.spec));
      const resultados = plan.preguntas.map(() => true);
      assert.equal(L.registraExamen(d, plan, Array(resultados.length)), null);
      resultados[0] = false;
      assert.equal(L.registraExamen(d, plan, resultados).aprobado, false);
      d = N.normaliza(JSON.parse(JSON.stringify(d)), D, I, J);
      assert.equal(L.planExamen(d, id, 18), null);
      assert.deepEqual(L.repaso(d, id, 0), plan.preguntas[0]);
      L.repaso(d, id, 0, true);
      resultados[0] = true;
      assert.deepEqual(L.registraExamen(d, plan, resultados), { aprobado: true, puntos: 100, nivel });
      assert.equal(L.registraExamen(d, plan, resultados), null);
      assert.equal(L.estado(d, id).puntos, 500 * (nivel - 1));
    }
    pruebaRutaAvanzada(d, id);
  }

  assert.equal(await L.acreditaInsignia(d, 'html', 'entrega-html', () => false), false);
  const html = W.ejercicios.filter(x => ['html-regiones', 'html-correo'].includes(x.id)).map(x => x.solucion).join('');
  assert(await L.acreditaInsignia(d, 'html', 'entrega-html', () => html));
  assert.equal(await L.acreditaInsignia(d, 'css', 'entrega-css', () => ({ columnas: 2, desborda: false })), false);
  assert(await L.acreditaInsignia(d, 'css', 'entrega-css', (_, entrega, ancho) => ({ columnas: ancho === 360 ? 1 : 2, desborda: false })));
  assert.equal(await L.acreditaInsignia(d, 'pseint', 'programas', () => true), false);
  assert(await L.acreditaInsignia(d, 'pseint', 'programas', regla => E.porId[L.consignaPseint(regla).id].sol.ps));
  assert(await L.acreditaInsignia(d, 'frontend', 'proyecto-a', () => true));
  const verifica = regla => regla === 'persistencia' ? { abre: () => ({ guarda() {}, recupera: () => '' }) } : true;
  assert.equal(await L.acreditaInsignia(d, 'fullstack', 'proyecto-b', verifica, 'php'), false);
  const carpeta = await fs.mkdtemp(path.join(os.tmpdir(), 'dojo-niveles-'));
  try {
    const archivo = path.join(carpeta, 'solicitud.txt');
    const verificaLocal = regla => regla === 'persistencia' ? {
      abre: () => ({ guarda: dato => fs.writeFile(archivo, dato), recupera: () => fs.readFile(archivo, 'utf8') })
    } : true;
    assert.equal(await L.acreditaInsignia(d, 'fullstack', 'proyecto-a', verificaLocal, 'php'), false);
    assert(await L.acreditaInsignia(d, 'fullstack', 'proyecto-b', verificaLocal, 'php'));
    assert.equal(await L.acreditaInsignia(d, 'fullstack', 'proyecto-c', verificaLocal, 'php'), false);
  } finally {
    await fs.unlink(path.join(carpeta, 'solicitud.txt')).catch(() => {});
    await fs.rmdir(carpeta);
  }
  d.perfil = { nombre: ' Ana ', correo: 'privado@ejemplo.com', bio: 'BIO PRIVADA' };
  d.correo = 'privado@ejemplo.com';
  d.voz = { audio: 'AUDIO PRIVADO' };
  d.niveles.rutas.python.respuestas = ['RESPUESTA PRIVADA'];
  d = N.normaliza(JSON.parse(JSON.stringify(d)), D, I, J);
  const publico = L.perfilCompaneros(d);
  assert.deepEqual(Object.keys(publico), ['nombre', 'lenguajes', 'herramientas', 'insignias', 'ingles', 'habla']);
  assert.equal(publico.nombre, 'Ana');
  assert.deepEqual(publico.insignias, ['html', 'css', 'pseint', 'frontend', 'fullstack']);
  assert(!/privad|audio|respuestas|entregas|puntos|proyecto-[ab]/i.test(JSON.stringify(publico)));
  assert.equal(L.estado(d, 'python').puntos, 2000);
  assert(L.selecciona(d, { lenguajes: ['js'] }));
  assert.equal(L.estado(d, 'python'), null);
  assert(L.selecciona(d, { lenguajes: ['python'] }));
  assert.equal(L.estado(d, 'python').nivel, 5);
  console.log('Niveles · selección, ascensos, puntos, insignias, persistencia y privacidad · 0 fallos');
}

if (require.main === module) prueba().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { dominio, transversales };
