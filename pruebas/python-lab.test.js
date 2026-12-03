/* Python del Laboratorio con CPython real: los incidentes del 2-12-2026, la calculadora científica completa,
   input() en vivo, paso a paso y diagnósticos honestos. Si hay python instalado, compara con CPython oficial. */
'use strict';
const assert = require('node:assert/strict');
const path = require('path'), fs = require('fs'), { spawnSync } = require('child_process');
globalThis.Motor = require('../motor.js');
const PL = require('../python-lab.js'), Diag = require('../diagnostico-python.js');
const N = require('../nucleo.js'), D = require('../contenido.js'), W = require('../escribir.js');
const casos = require('./programas/incidentes.js');
let bien = 0, mal = 0;
const ok = (c, msg) => { if (c) bien++; else { mal++; console.log('✗', msg); } };
const texto = ev => ev.filter(e => e.t === 'out').map(e => e.s).join('');
const conPython = spawnSync('python', ['--version'], { encoding: 'utf8' }).status === 0;
const oficial = (codigo, entradas) => spawnSync('python', ['-X', 'utf8', '-c', codigo], { input: entradas.map(x => x + '\n').join(''), encoding: 'utf8' });

/* Ejecución en vivo: responde a cada input() en cuanto el programa lo pide */
function enVivo(codigo, datos) {
  return new Promise(resolve => {
    const cola = datos.slice(); let eventos = [], pedidas = 0;
    const ctl = PL.ejecutar(codigo, {
      salida: ev => { eventos = ev; }, pide: () => { pedidas++; setTimeout(() => cola.length ? ctl.enviar(cola.shift()) : ctl.finEntrada(), 0); },
      fin: () => resolve({ eventos, error: null, pedidas }), error: er => resolve({ eventos, error: er, pedidas }), detenido: () => resolve({ eventos, error: 'detenido', pedidas })
    });
  });
}

(async () => {
  const t0 = Date.now();
  await PL.precargar();
  console.log(`  Python cargado en ${Date.now() - t0} ms · CPython ${PL.info.version} · input en vivo: ${PL.info.vivo ? 'sí (JSPI)' : 'no (se repite)'}`);
  ok(/^3\.\d+/.test(PL.info.version), 'versión de Python');

  // 1. Cada incidente da la salida de CPython oficial
  for (const c of casos) {
    const codigo = c.archivo ? fs.readFileSync(path.join(__dirname, 'programas', c.archivo), 'utf8') : c.codigo;
    const r = await PL.ejecutarConDatos(codigo, c.entradas);
    const out = texto(r.eventos);
    if (c.salida != null) ok(!r.error && out === c.salida, `${c.id}: salida\n${JSON.stringify(out)}\n${r.error && r.error.original}`);
    if (c.contiene) ok(!r.error && c.contiene.every(s => out.includes(s)), `${c.id}: contiene\n${out}\n${r.error && r.error.original}`);
    if (c.error) ok(r.error && r.error.clase === c.error && r.error.tipo === 'modulo-inexistente' && r.error.linea === 1, `${c.id}: error ${JSON.stringify(r.error)}`);
    if (conPython && !c.error) { const p = oficial(codigo, c.entradas); ok(p.stdout.replace(/\r/g, '') === out.replace(/^.*$/s, m => m), `${c.id}: igual que CPython oficial`); }
  }

  // 2. La calculadora en vivo (input() de verdad, sin datos preparados)
  const calc = fs.readFileSync(path.join(__dirname, 'programas', 'calculadora_cientifica.py'), 'utf8');
  const v = await enVivo(calc, ['(5 + 3) * sqrt(81)', 'sin(30)', 'salir']);
  ok(!v.error && v.pedidas === 3 && texto(v.eventos).includes('= 72') && texto(v.eventos).includes('¡Hasta luego!'), 'calculadora en vivo ' + JSON.stringify(v.error));
  ok(v.eventos.some(e => e.t === 'in' && e.s === 'sin(30)\n'), 'la consola registra lo que escribe el usuario');
  const eof = await enVivo(calc, ['2+2']);   // sin «salir»: Ctrl+D (fin de la entrada) → EOFError capturado por el programa
  ok(!eof.error && texto(eof.eventos).includes('= 4'), 'fin de la entrada ' + JSON.stringify(eof.error));

  // 2b. Navegadores sin JSPI: el programa se repite con los datos escritos y la consola queda igual
  const sinPausa = await new Promise(resolve => {
    const cola = ['5', '7']; let eventos = [], pedidas = 0;
    const ctl = PL.ejecutar('import random\nr = random.random()\na = int(input("a? "))\nb = int(input("b? "))\nprint(a + b, r == r)\n', {
      salida: ev => { eventos = ev; }, pide: () => { pedidas++; setTimeout(() => ctl.enviar(cola.shift()), 0); },
      fin: () => resolve({ eventos, pedidas }), error: er => resolve({ eventos, er }), detenido: () => resolve({})
    }, { sinPausa: true });
  });
  ok(sinPausa.pedidas === 2 && texto(sinPausa.eventos) === 'a? b? 12 True\n' && sinPausa.eventos.filter(e => e.t === 'in').length === 2, 'modo sin pausa (se repite) ' + JSON.stringify(sinPausa));

  // 3. Diagnósticos: línea real, tipo y responsable
  const diag = async (codigo, entradas = []) => (await PL.ejecutarConDatos(codigo, entradas)).error;
  let e = await diag('x = 1\nprint("hola)\n');
  ok(e && e.tipo === 'sintaxis' && e.linea === 2 && e.deQuien === 'alumno' && /comillas/.test(e.message), 'comillas sin cerrar: ' + JSON.stringify(e));
  e = await diag('def f():\n    if True:\n    return 1\n');
  ok(e && e.tipo === 'sintaxis' && e.linea === 3 && /if \(línea 2\)/.test(e.message), 'sangría: ' + JSON.stringify(e));
  e = await diag('print("a")\nprint(nombre)\n');
  ok(e && e.tipo === 'ejecucion' && e.linea === 2 && /«nombre» no existe/.test(e.message), 'NameError: ' + JSON.stringify(e));
  e = await diag('edad = input()\nprint(edad + 1)\n', ['5']);
  ok(e && e.linea === 2 && /texto/.test(e.message + e.pista), 'TypeError str+int: ' + JSON.stringify(e));
  e = await diag('import tkinter\n');
  ok(e && e.tipo === 'modulo-no-disponible' && e.deQuien === 'laboratorio' && e.linea === 1, 'tkinter: ' + JSON.stringify(e));
  e = await diag('import numpy as np\n');
  ok(e && e.tipo === 'modulo-externo' && e.deQuien === 'laboratorio', 'numpy: ' + JSON.stringify(e));
  e = await diag('import mathh\n');
  ok(e && e.tipo === 'modulo-inexistente' && e.deQuien === 'alumno', 'módulo mal escrito: ' + JSON.stringify(e));
  e = await diag('def f(n):\n    return f(n + 1)\nf(0)\n');
  ok(e && e.clase === 'RecursionError' && e.linea === 2, 'recursión infinita: ' + JSON.stringify(e && e.original));
  e = await diag('while True:\n    print("x" * 1000)\n');
  ok(e && e.tipo === 'recursos', 'salida infinita: ' + JSON.stringify(e && e.original));
  e = await diag('n = int(input())\n', []);
  ok(e && e.tipo === 'entrada', 'falta un dato: ' + JSON.stringify(e));
  /* sys.stdin con datos preparados llega a fin de archivo, como en CPython (hallazgo de Codex en el #17) */
  for (const [codigo, datos, esperada] of [
    ['import sys\nprint(sys.stdin.read(), end="")\n', ['hola'], 'hola\n'],
    ['import sys\nprint(len(sys.stdin.readlines()))\n', ['a', 'b', 'c'], '3\n'],
    ['import sys\nfor linea in sys.stdin:\n    print(linea.strip().upper())\n', ['uno', 'dos'], 'UNO\nDOS\n'],
    ['import sys\nprint(repr(sys.stdin.readline()))\n', [], "''\n"],
    ['import sys\nprint(sum(int(x) for x in sys.stdin.read().split()))\n', ['1 2', '3'], '6\n']
  ]) {
    const r = await PL.ejecutarConDatos(codigo, datos);
    ok(!r.error && texto(r.eventos) === esperada, 'stdin hasta el fin de archivo: ' + JSON.stringify([codigo, texto(r.eventos), r.error]));
  }
  e = await diag('import sys\nsys.stdin.readline()\nn = input()\n', ['x']);
  ok(e && e.tipo === 'entrada', 'después de leer stdin, input() sin datos sigue avisando que falta: ' + JSON.stringify(e));

  // Retos: se acredita la misma corrección de CPython, incluso si el intérprete del Dojo rechaza el programa.
  const nivel = N.niveles;
  const progreso = () => {
    const d = N.NUEVO();
    nivel.selecciona(d, { lenguajes: ['python'] });
    return d;
  };
  const tarea = W.porId.menu;
  const codigoCPython = 'exec(' + JSON.stringify(tarea.sol.py) + ')';
  assert.equal(W.corrige(codigoCPython, 'py', tarea.pruebas, D).ok, false);
  const corrige = codigo => PL.compruebaPruebas(W.prepara(codigo, 'py', D), tarea.pruebas);
  const anota = (d, codigo) => {
    nivel.registraPractica(d, 'python', tarea.tema, { tipo: 'escribe', id: tarea.id, lang: 'py', codigo, ok: true });
    return d.niveles.rutas.python.temas[tarea.tema][0].ok;
  };
  const d = progreso();
  assert((await corrige(codigoCPython)).every(r => r.ok));
  assert.equal(anota(progreso(), 'print("otra cosa")'), false, 'otro programa no puede consumir el aprobado');
  assert.equal(anota(d, codigoCPython), true, 'CPython acredita el programa que la pantalla mostró como correcto');
  assert.equal(anota(progreso(), codigoCPython), false, 'una segunda anotación no reutiliza la corrección anterior');
  assert((await corrige('print("otra cosa")')).every(r => !r.ok));
  assert.equal(anota(progreso(), 'print("otra cosa")'), false, 'un fallo de CPython sigue contando como fallo');
  assert.equal(anota(progreso(), tarea.sol.py), true, 'sin corrección previa se conserva el intérprete del Dojo');

  e = await diag('print(“hola”)\n');
  ok(e && e.tipo === 'sintaxis' && /comillas rectas/.test(e.pista), 'comillas tipográficas: ' + JSON.stringify(e));
  e = await diag('def f():\n    return 1\n');
  ok(e && e.tipo === 'sintaxis' && /espacio duro|especiales/.test(e.message), 'espacio duro al pegar: ' + JSON.stringify(e));
  e = await diag('import random\nprint(random.randint(1, 6))\n');
  ok(e === null, 'random funciona');

  // 4. Paso a paso con CPython: líneas, variables y funciones
  const t = await PL.ejecutarConDatos('def doble(x):\n    y = x * 2\n    return y\nn = int(input())\nprint(doble(n))\n', ['21'], { traza: true });
  ok(!t.error && t.traza && t.traza.length > 4, 'hay traza');
  const enDoble = t.traza.find(p => p.linea === 3);
  ok(enDoble && enDoble.pila.join() === 'doble' && enDoble.vars.some(x => x.n === 'y' && x.v === '42' && x.t === 'entero (int)' && x.donde === 'local'), 'variables locales en la traza ' + JSON.stringify(enDoble));
  ok(t.traza[t.traza.length - 1].fin && t.traza[t.traza.length - 1].vars.some(x => x.n === 'n' && x.v === '21'), 'último paso con las variables finales');
  ok(texto(t.eventos) === '42\n', 'salida en el paso a paso');
  const inf = await PL.ejecutarConDatos('i = 0\nwhile True:\n    i += 1\n', [], { traza: true });
  ok(inf.cortada && inf.traza.length === 3000 && !inf.error, 'bucle infinito en el paso a paso se corta a los 3000 pasos');
  const terr = await PL.ejecutarConDatos('a = 1\nb = a / 0\n', [], { traza: true });
  ok(terr.error && terr.traza.some(p => p.error && p.linea === 2), 'error dentro del paso a paso');

  // 5. Cada ejecución empieza limpia
  await PL.ejecutarConDatos('import math\nmath.pi = 3\nglobal_raro = 1\n', []);
  const limpio = await PL.ejecutarConDatos('import math\nprint(math.pi > 3.14, "global_raro" in globals())\n', []);
  ok(texto(limpio.eventos) === 'True False\n', 'aislamiento entre ejecuciones: ' + texto(limpio.eventos));
  await PL.ejecutarConDatos('with open("notas.txt", "w") as f:\n    f.write("x")\nimport builtins\nbuiltins.print = None\nimport sys\nsys.setrecursionlimit(40)\n', []);
  const limpio2 = await PL.ejecutarConDatos('import os, sys\nprint(os.path.exists("notas.txt"), sys.getrecursionlimit())\n', []);
  ok(texto(limpio2.eventos) === 'False 1000\n', 'archivos, builtins y límites no pasan a la siguiente ejecución: ' + texto(limpio2.eventos));
  const asin = await PL.ejecutarConDatos('import asyncio\nasync def f():\n    await asyncio.sleep(0.01)\n    return 42\nprint(asyncio.run(f()))\n', []);
  ok(PL.info.vivo ? texto(asin.eventos) === '42\n' : asin.error && asin.error.deQuien === 'laboratorio', 'asyncio funciona (o se explica como límite) ' + JSON.stringify(asin.error && asin.error.original));
  const hilo = await PL.ejecutarConDatos('import threading\nthreading.Thread(target=print).start()\n', []);
  ok(hilo.error && hilo.error.deQuien === 'laboratorio' && hilo.error.linea === 2, 'threading es límite del laboratorio ' + JSON.stringify(hilo.error));
  // Hallazgos de la revisión de Codex (regresiones)
  const bucle = await PL.ejecutarConDatos('while True:\n    pass\n', [], { limiteMs: 1500 });
  ok(bucle.error && bucle.error.clase === 'TiempoAgotado' && bucle.error.tipo === 'recursos', 'un bucle infinito sin Detener se corta por tiempo ' + JSON.stringify(bucle.error && bucle.error.original));
  const despues = await PL.ejecutarConDatos('print(1)\n', []);
  ok(texto(despues.eventos) === '1\n', 'después del corte Python sigue atendiendo');
  const terco = await PL.ejecutarConDatos('try:\n    while True:\n        pass\nexcept BaseException:\n    while True:\n        pass\n', [], { traza: true, limiteMs: 3000 });
  ok(terco.error && terco.error.clase === 'TiempoAgotado', 'el paso a paso no se queda colgado aunque el programa capture el corte');
  await PL.ejecutarConDatos('import os, sys\nos.environ["DOJO_MARCA"] = "42"\nsys.meta_path.clear()\n', []);
  const estado2 = await PL.ejecutarConDatos('import os, sys\nprint(os.environ.get("DOJO_MARCA"), len(sys.meta_path) > 0)\nimport turtle\n', []);
  ok(!estado2.error && texto(estado2.eventos) === 'None True\n', 'os.environ y sys.meta_path se restauran ' + texto(estado2.eventos) + JSON.stringify(estado2.error && estado2.error.original));
  const salida1 = await PL.compruebaPruebas('import sys\nprint(42)\nsys.exit("fallo")\n', [{ entradas: [], salida: '42' }]);
  ok(salida1 && !salida1[0].ok, 'sys.exit("fallo") no aprueba una prueba');
  const efecto = await PL.ejecutarConDatos('class C:\n    def __repr__(self):\n        print("efecto")\n        return "C"\nx = C()\nprint("fin")\n', [], { traza: true });
  ok(texto(efecto.eventos) === 'fin\n' && efecto.traza.some(p => p.vars.some(v => v.n === 'x' && v.v === '<C>')), 'el paso a paso no ejecuta __repr__ del alumno ' + texto(efecto.eventos));
  const bytesOut = await PL.ejecutarConDatos('import sys\nsys.stdout.buffer.write("hola ñ\\n".encode())\n', []);
  ok(!bytesOut.error && texto(bytesOut.eventos) === 'hola ñ\n', 'sys.stdout.buffer.write ' + JSON.stringify(bytesOut.error && bytesOut.error.original));
  const enorme = await PL.ejecutarConDatos('x = bytearray(3 * 10**9)\n', []);
  ok(enorme.error && enorme.error.tipo === 'recursos' && enorme.error.deQuien === 'laboratorio', 'objeto demasiado grande: recursos del laboratorio');

  // 6. Detener un bucle infinito
  const det = await new Promise(resolve => { const c = PL.ejecutar('while True:\n    pass\n', { salida() {}, pide() {}, fin: () => resolve('fin'), error: () => resolve('error'), detenido: () => resolve('detenido') }); setTimeout(() => c.detener(), 1500); });
  ok(det === 'detenido', 'detener');

  // 6b. turtle en el navegador: misma geometría que el turtle de Python
  const tortuga = await PL.ejecutarConDatos('import turtle\nt = turtle.Turtle()\nturtle.bgcolor("black")\nt.color("red", "yellow")\nt.begin_fill()\nfor i in range(5):\n    t.forward(100)\n    t.right(144)\nt.end_fill()\nt.penup(); t.goto(0, -50); t.pendown()\nt.circle(30)\nt.write("Hola", align="center")\nturtle.done()\nx, y = t.position()\nprint(round(x), round(y), t.heading())\n', []);
  const ops = tortuga.eventos.filter(e => e.t === 'dib').map(e => e.s).join('').trim().split('\n').map(l => JSON.parse(l));
  ok(!tortuga.error && texto(tortuga.eventos) === '0 -50 0.0\n', 'turtle: posición y rumbo como en CPython ' + JSON.stringify(tortuga.error || texto(tortuga.eventos)));
  ok(ops.filter(o => o[0] === 'linea').length >= 5 + 10 && ops.some(o => o[0] === 'relleno' && o[3] === 'yellow') && ops.some(o => o[0] === 'fondo' && o[1] === 'black') && ops.some(o => o[0] === 'texto' && o[4] === 'Hola'), 'turtle: estrella rellena, fondo, círculo y texto');
  const t255 = await PL.ejecutarConDatos('import turtle\nturtle.colormode(255)\nturtle.pencolor(255, 128, 0)\nturtle.forward(10)\n', []);
  ok(!t255.error && /#ff8000/.test(t255.eventos.filter(e => e.t === 'dib').map(e => e.s).join('')), 'turtle: colores RGB con colormode(255)');
  const tk = await PL.ejecutarConDatos('import tkinter\n', []);
  ok(tk.error && /import turtle/.test(tk.error.pista), 'tkinter sugiere turtle');

  // 7. Diagnósticos sin Python (unidad)
  ok(Diag.explica({ clase: 'ErrorInterno', mensaje: 'x' }).deQuien === 'laboratorio', 'interno es del laboratorio');
  ok(/no digas que el código está mal/.test(Diag.paraTutor(Diag.explica({ clase: 'ModuleNotFoundError', mensaje: "No module named 'tkinter'", modulo: 'tkinter', del_programa: true, linea: 1 }))), 'el tutor sabe que es límite del laboratorio');

  console.log(`  ${(Date.now() - t0) / 1000} s`);
  console.log(`${bien} bien, ${mal} mal`);
  process.exit(mal ? 1 : 0);
})().catch(e => { console.log('✗ excepción', e); process.exit(1); });
