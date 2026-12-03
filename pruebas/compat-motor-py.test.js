'use strict';
const assert = require('node:assert/strict');
const { correr } = require('../motor');

const programas = [
  ['print("""\nMenú (ayuda):\n  1) sumar (a + b)\n  2) "citas" y \'comillas\'\n""")\nprint(\'\'\'otra\nmás\'\'\')',
    '\nMenú (ayuda):\n  1) sumar (a + b)\n  2) "citas" y \'comillas\'\n\notra\nmás\n'],
  ['n = 3\nprint(f"{n} * 2 = {n * 2}", "tab\\tfin")\nprint(r"C:\\nuevo")\nprint(R\'\'\'C:\\uno\nD:\\dos\'\'\')',
    '3 * 2 = 6 tab\tfin\nC:\\nuevo\nC:\\uno\nD:\\dos\n'],
  ['def suma(a, b):\n    return a + b\nargs = [10, 20]\nprint(suma(*args))\nprint({"suma": suma}["suma"](*args))\ndef todo(*args, **kwargs):\n    return len(args), sorted(kwargs)\nprint(todo(1, 2, *[3], x=1, **{"y": 2}))\nprint(2 ** 3 * 2)\nprimero, *resto = [1, 2, 3]\nprint(primero, resto, [*resto, 4], {**{"a": 1}, "b": 2})',
    '30\n30\n(3, [\'x\', \'y\'])\n16\n1 [2, 3] [2, 3, 4] {\'a\': 1, \'b\': 2}\n'],
  ['class A:\n    def echo(self, *, prefijo="!", **datos):\n        return prefijo + datos["x"]\nprint(A().echo(**{"x": "a"}))\nprint(*[1, 2], **{"sep": "|"})',
    '!a\n1|2\n'],
  ['import math, random as azar\nfrom math import (pi as PI, floor,)\nprint(math.sqrt(81), floor(PI), callable(azar.randint), azar.randint(3, 3))',
    '9.0 3 True 3\n'],
  ['def f():\n    import math as m\n    return m.sqrt(9)\nprint(f())\ntry:\n    print(m)\nexcept NameError:\n    print("local")',
    '3.0\nlocal\n'],
  ['ops = {"+": lambda a, b: a + b, "*": lambda a, b: a * b}\nfor s in "+*":\n    print(s, ops[s](6, 7))\nprint(list(map(lambda x: x ** 2, range(4))))\nprint(sorted(["bb", "a", "ccc"], key=len))',
    '+ 13\n* 42\n[0, 1, 4, 9]\n[\'a\', \'bb\', \'ccc\']\n'],
  ['def doble(x):\n    print("llamada", x)\n    return 2*x\nres = map(doble, [1, 2, 3])\nprint("creado")\nfor x in res:\n    print(x)\n    break\nprint(list(filter(lambda x: x > 4, res)))\nprint(list(res))\nprint(list(map(lambda a, b: a + b, [1, 2], [10])))',
    'creado\nllamada 1\n2\nllamada 2\nllamada 3\n[6]\n[]\n[11]\n']
];

for (const [codigo, salida] of programas) {
  const r = correr(codigo, 'py');
  assert.equal(r.error, null, r.error?.message);
  assert.equal(r.salida, salida);
}
for (const [codigo, tipo, linea, nombre] of [
  ['print(1)\nimport ast\nprint(ast.Add)', 'limitacion', 2],
  ['import modulo_que_no_existe', 'ejecucion', 1, 'ModuleNotFoundError'],
  ['import math\nprint(math.factorial(3))', 'limitacion', 2],
  ['from math import falto as f', 'ejecucion', 1, 'ImportError'],
  ['print("""a\nb\nc""")\nprint(falto)', 'ejecucion', 4, 'NameError'],
  ['print(1)\ntexto = """a\nb\nc', 'sintaxis', 2],
  ['def f(a): return a\nf(a=1, **{"a": 2})', 'ejecucion', 2, 'TypeError'],
  ['print(1)\nwith open("x") as f:\n    pass', 'limitacion', 2],
  ['while True: pass', 'recursos', 1]
]) {
  const { error } = correr(codigo, 'py', [], { limite: 100 });
  assert.deepEqual([error?.tipo, error?.linea], [tipo, linea], error?.message);
  if (nombre) assert.equal(error.name, nombre);
}
console.log('17 bien, 0 mal');
module.exports = programas;
