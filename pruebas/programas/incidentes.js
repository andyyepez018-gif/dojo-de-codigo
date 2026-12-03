/* Los programas de los incidentes del laboratorio (2-12-2026). Cada uno es Python válido:
   CPython lo ejecuta y da la salida indicada. Se usan en las pruebas de regresión. */
'use strict';
module.exports = [
  { id: 'i1-comillas-triples', codigo: 'print("""\nMenú (ayuda):\n  1) sumar (a + b)\n  2) "citas" y \'comillas\'\n""")\nprint(\'\'\'otra\nmás\'\'\')',
    entradas: [], salida: '\nMenú (ayuda):\n  1) sumar (a + b)\n  2) "citas" y \'comillas\'\n\notra\nmás\n' },
  { id: 'i1-escapes-fstring', codigo: 'n = 3\nprint("Primera linea\\nSegunda linea")\nprint(f"{n} * 2 = {n * 2}", "tab\\tfin")\nprint(r"C:\\nuevo")',
    entradas: [], salida: 'Primera linea\nSegunda linea\n3 * 2 = 6 tab\tfin\nC:\\nuevo\n' },
  { id: 'i2-desempaquetado', codigo: 'def suma(a, b):\n    return a + b\n\nargumentos = [10, 20]\nprint(suma(*argumentos))\nfunciones = {"suma": suma}\nprint(funciones["suma"](*argumentos))\ndef todo(*args, **kwargs):\n    return len(args), sorted(kwargs)\nprint(todo(1, 2, *[3], x=1, **{"y": 2}))\nprint(2 ** 3 * 2)\nprimero, *resto = [1, 2, 3]\nprint(primero, resto, [*resto, 4], {**{"a": 1}, "b": 2})',
    entradas: [], salida: '30\n30\n(3, [\'x\', \'y\'])\n16\n1 [2, 3] [2, 3, 4] {\'a\': 1, \'b\': 2}\n' },
  { id: 'i3-sangria-anidada', codigo: 'def clasifica(n):\n    if n > 0:\n        if n % 2 == 0:\n            return "par positivo"\n        else:\n            return "impar positivo"\n    elif n == 0:\n        return "cero"\n    return "negativo"\n\nfor x in [4, 3, 0, -1]:\n    try:\n        if x < 0:\n            raise ValueError("neg")\n        print(clasifica(x))\n    except ValueError as e:\n        print("error", e)\n    else:\n        pass\n    finally:\n        pass',
    entradas: [], salida: 'par positivo\nimpar positivo\ncero\nerror neg\n' },
  { id: 'i4-importaciones', codigo: 'import ast\nimport math\nimport operator\n\nprint(math.sqrt(81))\nprint(operator.add(2, 3), type(ast.parse("1+1")).__name__)\nfrom math import pi as PI, floor\nimport random as azar\nprint(floor(PI), callable(azar.randint))',
    entradas: [], salida: '9.0\n5 Module\n3 True\n' },
  { id: 'i4-modulo-inexistente', codigo: 'import modulo_que_no_existe', entradas: [], error: 'ModuleNotFoundError' },
  { id: 'i5-lambda-dinamica', codigo: 'ops = {"+": lambda a, b: a + b, "*": lambda a, b: a * b}\nfor s in "+*":\n    print(s, ops[s](6, 7))\nprint(list(map(lambda x: x ** 2, range(4))))\nprint(sorted(["bb", "a", "ccc"], key=len))',
    entradas: [], salida: '+ 13\n* 42\n[0, 1, 4, 9]\n[\'a\', \'bb\', \'ccc\']\n' },
  { id: 'i6-menu-interactivo', codigo: 'while True:\n    op = input("Elige una opcion: ")\n    if op == "0":\n        break\n    a = float(input("Primer numero: "))\n    b = float(input("Segundo numero: "))\n    print("Resultado:", a + b)',
    entradas: ['1', '113', '13', '0'], salida: 'Elige una opcion: Primer numero: Segundo numero: Resultado: 126.0\nElige una opcion: ' },
  { id: 'calculadora-cientifica', archivo: 'calculadora_cientifica.py',
    entradas: ['(5 + 3) * sqrt(81)', 'sin(30)', 'factorial(6)', 'pi * 5^2', 'round(3.14159, 2)', 'ans + 1', '1/0', 'foo(2)', 'radianes', 'cos(0)', 'log(1000)', 'salir'],
    contiene: ['= 72', '= 0.49999999999999994', '= 720', '= 78.53981633974483', '= 3.14', '= 4.140000000000001', 'Error: división entre cero', "Error: La función 'foo' no existe", 'Modo: radianes', '= 1', '= 2.9999999999999996', '¡Hasta luego!'] }
];
