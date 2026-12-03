/* Escribir código desde cero: la otra mitad de aprender a programar (reconocer es más fácil que escribir).
   - tareas: dos por tema, cortas, para escribir en una hoja en blanco (como en papel o en el bloc de notas).
   - proyectos: uno por rango (del 2 al 10), en tres pasos que se van construyendo; hay que terminarlo para
     poder hacer el examen de ese rango.
   Cada cosa trae varias pruebas (datos de entrada → lo que debe mostrar) y una solución de referencia en
   PSeInt, Python y C++, que se enseña al fallar y que las pruebas automáticas comprueban con el motor.
   En C++ basta con escribir el cuerpo: si no hay main, se añade solo. */
(function (raiz) {
'use strict';
const P = (entradas, salida) => ({ entradas: entradas.map(String), salida });
const tareas = [
  // 1 · Mostrar en pantalla
  { id: 'hola-mundo', tema: 'salida', enunciado: 'Muestra estas dos líneas:\nHola\nMundo', pruebas: [P([], 'Hola\nMundo')],
    sol: { ps: 'Escribir "Hola"\nEscribir "Mundo"', py: 'print("Hola")\nprint("Mundo")', cpp: 'cout << "Hola" << endl;\ncout << "Mundo" << endl;' } },
  { id: 'menu', tema: 'salida', enunciado: 'Muestra este menú, tal cual:\n1. Jugar\n2. Salir', pruebas: [P([], '1. Jugar\n2. Salir')],
    sol: { ps: 'Escribir "1. Jugar"\nEscribir "2. Salir"', py: 'print("1. Jugar")\nprint("2. Salir")', cpp: 'cout << "1. Jugar" << endl;\ncout << "2. Salir" << endl;' } },
  // 2 · Variables
  { id: 'suma-variables', tema: 'variables', enunciado: 'Guarda 8 en una variable a y 5 en una variable b. Muestra la suma de las dos.', pruebas: [P([], '13')],
    sol: { ps: 'a <- 8\nb <- 5\nEscribir a + b', py: 'a = 8\nb = 5\nprint(a + b)', cpp: 'int a = 8, b = 5;\ncout << a + b << endl;' } },
  { id: 'saludo-variable', tema: 'variables', enunciado: 'Guarda el nombre Ana en una variable y muestra:\nHola, Ana', pruebas: [P([], 'Hola, Ana')],
    sol: { ps: 'nombre <- "Ana"\nEscribir "Hola, ", nombre', py: 'nombre = "Ana"\nprint("Hola,", nombre)', cpp: 'string nombre = "Ana";\ncout << "Hola, " << nombre << endl;' } },
  // 3 · Operaciones
  { id: 'area', tema: 'operaciones', enunciado: 'Un rectángulo mide 7 de base y 4 de altura. Calcula su área y muéstrala.', pruebas: [P([], '28')],
    sol: { ps: 'base <- 7\naltura <- 4\nEscribir base * altura', py: 'base = 7\naltura = 4\nprint(base * altura)', cpp: 'int base = 7, altura = 4;\ncout << base * altura << endl;' } },
  { id: 'reparto', tema: 'operaciones', enunciado: 'Hay 17 manzanas para 5 niños. Muestra en una línea cuántas le tocan a cada uno y en otra cuántas sobran (usa la división entera y el resto).', pruebas: [P([], '3\n2')],
    sol: { ps: 'Escribir TRUNC(17 / 5)\nEscribir 17 MOD 5', py: 'print(17 // 5)\nprint(17 % 5)', cpp: 'cout << 17 / 5 << endl;\ncout << 17 % 5 << endl;' } },
  // 4 · Pedir datos
  { id: 'doble', tema: 'leer', enunciado: 'Pide un número entero y muestra su doble.', pruebas: [P([4], '8'), P([10], '20'), P([-3], '-6')],
    sol: { ps: 'Leer n\nEscribir n * 2', py: 'n = int(input())\nprint(n * 2)', cpp: 'int n;\ncin >> n;\ncout << n * 2 << endl;' } },
  { id: 'hola-nombre', tema: 'leer', enunciado: 'Pide un nombre y muestra:\nHola, <el nombre>', pruebas: [P(['Ana'], 'Hola, Ana'), P(['Leo'], 'Hola, Leo')],
    sol: { ps: 'Leer nombre\nEscribir "Hola, ", nombre', py: 'nombre = input()\nprint("Hola,", nombre)', cpp: 'string nombre;\ncin >> nombre;\ncout << "Hola, " << nombre << endl;' } },
  // 5 · Decisiones
  { id: 'mayor-edad', tema: 'decisiones', enunciado: 'Pide una edad. Si es 18 o más, muestra «mayor»; si no, «menor».', pruebas: [P([20], 'mayor'), P([18], 'mayor'), P([5], 'menor')],
    sol: { ps: 'Leer edad\nSi edad >= 18 Entonces\nEscribir "mayor"\nSiNo\nEscribir "menor"\nFinSi', py: 'edad = int(input())\nif edad >= 18:\n    print("mayor")\nelse:\n    print("menor")', cpp: 'int edad;\ncin >> edad;\nif (edad >= 18) cout << "mayor" << endl;\nelse cout << "menor" << endl;' } },
  { id: 'mayor-de-dos', tema: 'decisiones', enunciado: 'Pide dos números y muestra el mayor (si son iguales, ese número).', pruebas: [P([3, 9], '9'), P([12, 4], '12'), P([6, 6], '6')],
    sol: { ps: 'Leer a\nLeer b\nSi a > b Entonces\nEscribir a\nSiNo\nEscribir b\nFinSi', py: 'a = int(input())\nb = int(input())\nif a > b:\n    print(a)\nelse:\n    print(b)', cpp: 'int a, b;\ncin >> a >> b;\nif (a > b) cout << a << endl;\nelse cout << b << endl;' } },
  // 6 · Repetir mientras
  { id: 'contar-hasta', tema: 'mientras', enunciado: 'Pide un número n y muestra los números del 1 al n, uno por línea, con un bucle Mientras (while).', pruebas: [P([3], '1\n2\n3'), P([1], '1'), P([5], '1\n2\n3\n4\n5')],
    sol: { ps: 'Leer n\ni <- 1\nMientras i <= n Hacer\nEscribir i\ni <- i + 1\nFinMientras', py: 'n = int(input())\ni = 1\nwhile i <= n:\n    print(i)\n    i += 1', cpp: 'int n, i = 1;\ncin >> n;\nwhile (i <= n) {\ncout << i << endl;\ni++;\n}' } },
  { id: 'contar-numeros', tema: 'mientras', enunciado: 'Pide números hasta que escriban 0. Al final, muestra cuántos números se escribieron sin contar el 0.', pruebas: [P([5, 2, 7, 0], '3'), P([0], '0'), P([9, 0], '1')],
    sol: { ps: 'c <- 0\nLeer n\nMientras n <> 0 Hacer\nc <- c + 1\nLeer n\nFinMientras\nEscribir c', py: 'c = 0\nn = int(input())\nwhile n != 0:\n    c += 1\n    n = int(input())\nprint(c)', cpp: 'int n, c = 0;\ncin >> n;\nwhile (n != 0) {\nc++;\ncin >> n;\n}\ncout << c << endl;' } },
  // 7 · Repetir contando
  { id: 'suma-hasta', tema: 'para', enunciado: 'Pide un número n y muestra la suma de todos los números del 1 al n.', pruebas: [P([4], '10'), P([10], '55'), P([1], '1')],
    sol: { ps: 'Leer n\ns <- 0\nPara i <- 1 Hasta n Hacer\ns <- s + i\nFinPara\nEscribir s', py: 'n = int(input())\ns = 0\nfor i in range(1, n + 1):\n    s += i\nprint(s)', cpp: 'int n, s = 0;\ncin >> n;\nfor (int i = 1; i <= n; i++) s += i;\ncout << s << endl;' } },
  { id: 'tabla-corta', tema: 'para', enunciado: 'Pide un número y muestra su tabla del 1 al 3, así:\n5 x 1 = 5\n5 x 2 = 10\n5 x 3 = 15', pruebas: [P([5], '5 x 1 = 5\n5 x 2 = 10\n5 x 3 = 15'), P([2], '2 x 1 = 2\n2 x 2 = 4\n2 x 3 = 6')],
    sol: { ps: 'Leer n\nPara i <- 1 Hasta 3 Hacer\nEscribir n, " x ", i, " = ", n * i\nFinPara', py: 'n = int(input())\nfor i in range(1, 4):\n    print(n, "x", i, "=", n * i)', cpp: 'int n;\ncin >> n;\nfor (int i = 1; i <= 3; i++) cout << n << " x " << i << " = " << n * i << endl;' } },
  // 8 · Arreglos y listas
  { id: 'suma-arreglo', tema: 'arreglos', enunciado: 'Lee 4 números, guárdalos en un arreglo (o lista) y muestra su suma.', pruebas: [P([1, 2, 3, 4], '10'), P([5, 5, 0, -2], '8')],
    sol: { ps: 'Dimension a[4]\ns <- 0\nPara i <- 1 Hasta 4 Hacer\nLeer a[i]\ns <- s + a[i]\nFinPara\nEscribir s', py: 'a = []\nfor i in range(4):\n    a.append(int(input()))\nprint(sum(a))', cpp: 'int a[4], s = 0;\nfor (int i = 0; i < 4; i++) {\ncin >> a[i];\ns += a[i];\n}\ncout << s << endl;' } },
  { id: 'menor-arreglo', tema: 'arreglos', enunciado: 'Lee 4 números en un arreglo (o lista) y muestra el menor.', pruebas: [P([7, 3, 9, 5], '3'), P([-1, 4, -6, 2], '-6'), P([1, 2, 3, 4], '1')],
    sol: { ps: 'Dimension a[4]\nPara i <- 1 Hasta 4 Hacer\nLeer a[i]\nFinPara\nm <- a[1]\nPara i <- 2 Hasta 4 Hacer\nSi a[i] < m Entonces\nm <- a[i]\nFinSi\nFinPara\nEscribir m', py: 'a = []\nfor i in range(4):\n    a.append(int(input()))\nm = a[0]\nfor x in a:\n    if x < m:\n        m = x\nprint(m)', cpp: 'int a[4];\nfor (int i = 0; i < 4; i++) cin >> a[i];\nint m = a[0];\nfor (int i = 1; i < 4; i++) if (a[i] < m) m = a[i];\ncout << m << endl;' } },
  // 9 · Funciones
  { id: 'cuadrado', tema: 'funciones', enunciado: 'Escribe una función cuadrado(n) que devuelva n por n. Pide un número y muestra su cuadrado usando la función.', pruebas: [P([3], '9'), P([7], '49'), P([-2], '4')],
    sol: { ps: 'Funcion r <- cuadrado(n)\nr <- n * n\nFinFuncion\nAlgoritmo prueba\nLeer x\nEscribir cuadrado(x)\nFinAlgoritmo', py: 'def cuadrado(n):\n    return n * n\n\nx = int(input())\nprint(cuadrado(x))', cpp: 'int cuadrado(int n) {\nreturn n * n;\n}\nint x;\ncin >> x;\ncout << cuadrado(x) << endl;' } },
  { id: 'mayor-de-tres', tema: 'funciones', enunciado: 'Escribe una función mayor(a, b) que devuelva el mayor de los dos. Pide tres números y muestra el mayor de los tres usando la función dos veces.', pruebas: [P([1, 9, 4], '9'), P([8, 2, 5], '8'), P([3, 3, 7], '7')],
    sol: { ps: 'Funcion m <- mayor(a, b)\nSi a > b Entonces\nm <- a\nSiNo\nm <- b\nFinSi\nFinFuncion\nAlgoritmo prueba\nLeer x\nLeer y\nLeer z\nEscribir mayor(mayor(x, y), z)\nFinAlgoritmo', py: 'def mayor(a, b):\n    if a > b:\n        return a\n    return b\n\nx = int(input())\ny = int(input())\nz = int(input())\nprint(mayor(mayor(x, y), z))', cpp: 'int mayor(int a, int b) {\nif (a > b) return a;\nreturn b;\n}\nint x, y, z;\ncin >> x >> y >> z;\ncout << mayor(mayor(x, y), z) << endl;' } },
  // 10 · Trabajar con texto
  { id: 'cuantas-letras', tema: 'texto', enunciado: 'Pide una palabra y muestra cuántas letras tiene.', pruebas: [P(['hola'], '4'), P(['programar'], '9'), P(['a'], '1')],
    sol: { ps: 'Leer s\nEscribir Longitud(s)', py: 's = input()\nprint(len(s))', cpp: 'string s;\ncin >> s;\ncout << s.length() << endl;' } },
  { id: 'al-reves', tema: 'texto', enunciado: 'Pide una palabra y muéstrala al revés.', pruebas: [P(['hola'], 'aloh'), P(['Dojo'], 'ojoD'), P(['ab'], 'ba')],
    sol: { ps: 'Leer s\nr <- ""\nPara i <- Longitud(s) Hasta 1 Con Paso -1 Hacer\nr <- r + Subcadena(s, i, i)\nFinPara\nEscribir r', py: 's = input()\nprint(s[::-1])', cpp: 'string s, r = "";\ncin >> s;\nfor (int i = s.length() - 1; i >= 0; i--) r += s[i];\ncout << r << endl;' } }
];

const solucionesConsola = {
  'hola-mundo': ['console.log("Hola");\nconsole.log("Mundo");', 'echo "Hola\\nMundo";'],
  menu: ['console.log("1. Jugar");\nconsole.log("2. Salir");', 'echo "1. Jugar\\n2. Salir";'],
  'suma-variables': ['const a = 8, b = 5;\nconsole.log(a + b);', '$a = 8;\n$b = 5;\necho $a + $b;'],
  'saludo-variable': ['const nombre = "Ana";\nconsole.log("Hola, " + nombre);', '$nombre = "Ana";\necho "Hola, " . $nombre;'],
  area: ['const base = 7, altura = 4;\nconsole.log(base * altura);', '$base = 7;\n$altura = 4;\necho $base * $altura;'],
  reparto: ['console.log(Math.trunc(17 / 5));\nconsole.log(17 % 5);', 'echo intdiv(17, 5), "\\n", 17 % 5;'],
  doble: ['const n = Number(prompt());\nconsole.log(n * 2);', '$n = (int) readline();\necho $n * 2;'],
  'hola-nombre': ['const nombre = prompt();\nconsole.log("Hola, " + nombre);', '$nombre = readline();\necho "Hola, " . $nombre;'],
  'mayor-edad': ['const edad = Number(prompt());\nconsole.log(edad >= 18 ? "mayor" : "menor");', '$edad = (int) readline();\necho $edad >= 18 ? "mayor" : "menor";'],
  'mayor-de-dos': ['const a = Number(prompt()), b = Number(prompt());\nconsole.log(a > b ? a : b);', '$a = (int) readline();\n$b = (int) readline();\necho $a > $b ? $a : $b;'],
  'contar-hasta': ['const n = Number(prompt());\nlet i = 1;\nwhile (i <= n) {\n  console.log(i);\n  i++;\n}', '$n = (int) readline();\n$i = 1;\nwhile ($i <= $n) {\n    echo "$i\\n";\n    $i++;\n}'],
  'contar-numeros': ['let cantidad = 0;\nlet n = Number(prompt());\nwhile (n !== 0) {\n  cantidad++;\n  n = Number(prompt());\n}\nconsole.log(cantidad);', '$cantidad = 0;\n$n = (int) readline();\nwhile ($n !== 0) {\n    $cantidad++;\n    $n = (int) readline();\n}\necho $cantidad;'],
  'suma-hasta': ['const n = Number(prompt());\nlet suma = 0;\nfor (let i = 1; i <= n; i++) suma += i;\nconsole.log(suma);', '$n = (int) readline();\n$suma = 0;\nfor ($i = 1; $i <= $n; $i++) $suma += $i;\necho $suma;'],
  'tabla-corta': ['const n = Number(prompt());\nfor (let i = 1; i <= 3; i++) console.log(n, "x", i, "=", n * i);', '$n = (int) readline();\nfor ($i = 1; $i <= 3; $i++) echo "$n x $i = ", $n * $i, "\\n";'],
  'suma-arreglo': ['const a = [];\nfor (let i = 0; i < 4; i++) a.push(Number(prompt()));\nlet suma = 0;\nfor (const n of a) suma += n;\nconsole.log(suma);', '$a = [];\nfor ($i = 0; $i < 4; $i++) $a[] = (int) readline();\n$suma = 0;\nforeach ($a as $n) $suma += $n;\necho $suma;'],
  'menor-arreglo': ['const a = [];\nfor (let i = 0; i < 4; i++) a.push(Number(prompt()));\nconsole.log(Math.min(...a));', '$a = [];\nfor ($i = 0; $i < 4; $i++) $a[] = (int) readline();\necho min($a);'],
  cuadrado: ['function cuadrado(n) {\n  return n * n;\n}\nconsole.log(cuadrado(Number(prompt())));', 'function cuadrado($n) {\n    return $n * $n;\n}\necho cuadrado((int) readline());'],
  'mayor-de-tres': ['function mayor(a, b) {\n  return a > b ? a : b;\n}\nconst a = Number(prompt()), b = Number(prompt()), c = Number(prompt());\nconsole.log(mayor(mayor(a, b), c));', 'function mayor($a, $b) {\n    return $a > $b ? $a : $b;\n}\n$a = (int) readline();\n$b = (int) readline();\n$c = (int) readline();\necho mayor(mayor($a, $b), $c);'],
  'cuantas-letras': ['console.log([...prompt()].length);', 'echo preg_match_all("/./us", readline());'],
  'al-reves': ['console.log([...prompt()].reverse().join(""));', 'echo implode("", array_reverse(preg_split("//u", readline(), -1, PREG_SPLIT_NO_EMPTY)));']
};
for (const tarea of tareas) {
  const [js, php] = solucionesConsola[tarea.id];
  Object.assign(tarea.sol, { js, php: '<?php\n' + php });
}

const pasoWeb = (enunciado, casos, js, php) => ({
  enunciado, pruebas: casos.map(([entradas, salida]) => P(entradas, salida)), sol: { js, php: '<?php\n' + php }
});
const leeNumeroJS = 'const n = Number(prompt());\n';
const leeNumeroPHP = '$n = (int) readline();\n';
const cuentaVocalesJS = 'function vocales(s) {\n  return [...s].filter(c => "aeiou".includes(c)).length;\n}\n';
const cuentaVocalesPHP = 'function vocales($s) {\n    return preg_match_all("/[aeiou]/", $s);\n}\n';
const palindromoJS = 'function palindromo(s) {\n  return s === [...s].reverse().join("") ? "sí" : "no";\n}\n';
const palindromoPHP = 'function palindromo($s) {\n    return $s === strrev($s) ? "sí" : "no";\n}\n';
const proyectosWeb = {
  2: { id: 'propinas-web', titulo: 'Calculadora de propinas', pasos: [
    pasoWeb('Lee el valor entero de una cuenta no negativa y muestra «Cuenta: » seguido del valor.',
      [[[80], 'Cuenta: 80'], [[0], 'Cuenta: 0'], [[19], 'Cuenta: 19']],
      leeNumeroJS + 'console.log("Cuenta:", n);', leeNumeroPHP + 'echo "Cuenta: ", $n;'),
    pasoWeb('Lee el valor entero de la cuenta y muestra solo la propina del 10 %, descartando la parte decimal.',
      [[[60], '6'], [[29], '2'], [[0], '0']],
      leeNumeroJS + 'console.log(Math.trunc(n / 10));', leeNumeroPHP + 'echo intdiv($n, 10);'),
    pasoWeb('Calcula el total con la propina del 10 % en división entera. Lee la cuenta y muestra solo el total.',
      [[[80], '88'], [[19], '20'], [[0], '0']],
      leeNumeroJS + 'console.log(n + Math.trunc(n / 10));', leeNumeroPHP + 'echo $n + intdiv($n, 10);')
  ] },
  3: { id: 'notas-web', titulo: 'Calificador de notas', pasos: [
    pasoWeb('Lee un número del 0 al 10. Muestra «aprobado» desde 5 y «suspendido» por debajo.',
      [[[1], 'suspendido'], [[4], 'suspendido'], [[5], 'aprobado'], [[9], 'aprobado']],
      leeNumeroJS + 'console.log(n >= 5 ? "aprobado" : "suspendido");',
      leeNumeroPHP + 'echo $n >= 5 ? "aprobado" : "suspendido";'),
    pasoWeb('Lee una nota entera de 0 a 10. Acepta ceros iniciales (por ejemplo, «05» vale 5). Si la entrada no representa un entero del intervalo, muestra «nota no válida». En los demás casos, muestra «aprobado» desde 5 y «suspendido» por debajo.',
      [[[4], 'suspendido'], [[5], 'aprobado'], [[10], 'aprobado'], [[11], 'nota no válida'], [[-1], 'nota no válida'],
        [['abc'], 'nota no válida'], [['5.5'], 'nota no válida'], [[''], 'nota no válida'], [['05'], 'aprobado']],
      'const entrada = prompt().trim();\nconst nota = Number(entrada);\nif (!/^[+-]?\\d+$/.test(entrada) || nota < 0 || nota > 10) console.log("nota no válida");\nelse console.log(nota >= 5 ? "aprobado" : "suspendido");',
      '$entrada = trim(readline());\n$nota = (int) $entrada;\nif (!preg_match("/^[+-]?\\d+$/D", $entrada) || $nota < 0 || $nota > 10) echo "nota no válida";\nelse echo $nota >= 5 ? "aprobado" : "suspendido";')
  ] },
  4: { id: 'bucles-web', titulo: 'Dos maneras de acumular', pasos: [
    pasoWeb('Lee un entero n no negativo. Usa un bucle contado para sumar los números de 1 a n y muestra solo la suma.',
      [[[0], '0'], [[1], '1'], [[5], '15'], [[12], '78']],
      leeNumeroJS + 'let suma = 0;\nfor (let i = 1; i <= n; i++) suma += i;\nconsole.log(suma);',
      leeNumeroPHP + '$suma = 0;\nfor ($i = 1; $i <= $n; $i++) $suma += $i;\necho $suma;'),
    pasoWeb('Usa un bucle condicional para leer y sumar enteros hasta encontrar un cero. Muestra solo la suma.',
      [[[0], '0'], [[3, 0], '3'], [[2, -4, 6, 0], '4'], [[-2, -6, 0], '-8']],
      'let suma = 0;\nlet n = Number(prompt());\nwhile (n !== 0) {\n  suma += n;\n  n = Number(prompt());\n}\nconsole.log(suma);',
      '$suma = 0;\n$n = (int) readline();\nwhile ($n !== 0) {\n    $suma += $n;\n    $n = (int) readline();\n}\necho $suma;')
  ] },
  5: { id: 'analizador-web', titulo: 'Analizador de palabras', pasos: [
    pasoWeb('Escribe la función vocales, que cuenta a, e, i, o y u. Lee una palabra sin tildes en minúsculas y muestra solo su conteo.',
      [[['sol'], '1'], [['aeiou'], '5'], [['rhythm'], '0'], [[''], '0']],
      cuentaVocalesJS + 'console.log(vocales(prompt()));', cuentaVocalesPHP + 'echo vocales(readline());'),
    pasoWeb('Escribe la función palindromo. Lee una palabra sin tildes en minúsculas y muestra «sí» si se lee igual al revés o «no» en caso contrario.',
      [[['a'], 'sí'], [['radar'], 'sí'], [['ab'], 'no'], [[''], 'sí']],
      palindromoJS + 'console.log(palindromo(prompt()));', palindromoPHP + 'echo palindromo(readline());'),
    pasoWeb('Lee tres palabras sin tildes en minúsculas y guárdalas en una colección. Usa las dos funciones y muestra una línea por palabra con longitud, cantidad de vocales y «sí» o «no», separados por espacios.',
      [[['oso', 'sol', 'a'], '3 2 sí\n3 1 no\n1 1 sí'], [['rhythm', 'aeiou', 'radar'], '6 0 no\n5 5 no\n5 2 sí']],
      cuentaVocalesJS + palindromoJS + 'const palabras = [prompt(), prompt(), prompt()];\nfor (const s of palabras) console.log(s.length, vocales(s), palindromo(s));',
      cuentaVocalesPHP + palindromoPHP + '$palabras = [readline(), readline(), readline()];\nforeach ($palabras as $s) echo strlen($s), " ", vocales($s), " ", palindromo($s), "\\n";')
  ] }
};

/* Proyectos guiados: k = índice del rango al que dan acceso (1 = Estudiante de código … 9 = Ingeniero de élite) */
const proyectos = [
  { k: 1, id: 'ficha', titulo: 'Tu ficha de programador', idea: 'Un programa que se presenta: mostrar texto, usar variables y hacer una cuenta.', pasos: [
    { enunciado: 'Muestra tu ficha en tres líneas, exactamente así:\nNombre: Ana\nLenguaje: Python\nNivel: 1', pruebas: [P([], 'Nombre: Ana\nLenguaje: Python\nNivel: 1')],
      sol: { ps: 'Escribir "Nombre: Ana"\nEscribir "Lenguaje: Python"\nEscribir "Nivel: 1"', py: 'print("Nombre: Ana")\nprint("Lenguaje: Python")\nprint("Nivel: 1")', cpp: 'cout << "Nombre: Ana" << endl;\ncout << "Lenguaje: Python" << endl;\ncout << "Nivel: 1" << endl;' } },
    { enunciado: 'Guarda el nombre, el lenguaje y el nivel en tres variables y muestra la misma ficha usando las variables.', pruebas: [P([], 'Nombre: Ana\nLenguaje: Python\nNivel: 1')],
      sol: { ps: 'nombre <- "Ana"\nlenguaje <- "Python"\nnivel <- 1\nEscribir "Nombre: ", nombre\nEscribir "Lenguaje: ", lenguaje\nEscribir "Nivel: ", nivel', py: 'nombre = "Ana"\nlenguaje = "Python"\nnivel = 1\nprint("Nombre:", nombre)\nprint("Lenguaje:", lenguaje)\nprint("Nivel:", nivel)', cpp: 'string nombre = "Ana", lenguaje = "Python";\nint nivel = 1;\ncout << "Nombre: " << nombre << endl;\ncout << "Lenguaje: " << lenguaje << endl;\ncout << "Nivel: " << nivel << endl;' } },
    { enunciado: 'Añade una cuarta línea con el nivel siguiente, calculado con la variable (nivel + 1):\nSiguiente nivel: 2', pruebas: [P([], 'Nombre: Ana\nLenguaje: Python\nNivel: 1\nSiguiente nivel: 2')],
      sol: { ps: 'nombre <- "Ana"\nlenguaje <- "Python"\nnivel <- 1\nEscribir "Nombre: ", nombre\nEscribir "Lenguaje: ", lenguaje\nEscribir "Nivel: ", nivel\nEscribir "Siguiente nivel: ", nivel + 1', py: 'nombre = "Ana"\nlenguaje = "Python"\nnivel = 1\nprint("Nombre:", nombre)\nprint("Lenguaje:", lenguaje)\nprint("Nivel:", nivel)\nprint("Siguiente nivel:", nivel + 1)', cpp: 'string nombre = "Ana", lenguaje = "Python";\nint nivel = 1;\ncout << "Nombre: " << nombre << endl;\ncout << "Lenguaje: " << lenguaje << endl;\ncout << "Nivel: " << nivel << endl;\ncout << "Siguiente nivel: " << nivel + 1 << endl;' } }] },
  { k: 2, id: 'propinas', titulo: 'Calculadora de propinas', idea: 'Cuentas de verdad: porcentajes, repartir y lo que sobra.', pasos: [
    { enunciado: 'La cuenta del restaurante es 80. Guárdala en una variable y muestra:\nCuenta: 80', pruebas: [P([], 'Cuenta: 80')],
      sol: { ps: 'cuenta <- 80\nEscribir "Cuenta: ", cuenta', py: 'cuenta = 80\nprint("Cuenta:", cuenta)', cpp: 'int cuenta = 80;\ncout << "Cuenta: " << cuenta << endl;' } },
    { enunciado: 'Calcula la propina del 10 % (cuenta por 10, entre 100, con división entera) y muéstrala debajo:\nPropina: 8', pruebas: [P([], 'Cuenta: 80\nPropina: 8')],
      sol: { ps: 'cuenta <- 80\nEscribir "Cuenta: ", cuenta\nEscribir "Propina: ", TRUNC(cuenta * 10 / 100)', py: 'cuenta = 80\nprint("Cuenta:", cuenta)\nprint("Propina:", cuenta * 10 // 100)', cpp: 'int cuenta = 80;\ncout << "Cuenta: " << cuenta << endl;\ncout << "Propina: " << cuenta * 10 / 100 << endl;' } },
    { enunciado: 'Pagan 3 personas. Muestra el total, cuánto pone cada una (división entera) y cuánto sobra:\nTotal: 88\nCada uno: 29\nSobra: 1', pruebas: [P([], 'Cuenta: 80\nPropina: 8\nTotal: 88\nCada uno: 29\nSobra: 1')],
      sol: { ps: 'cuenta <- 80\npropina <- TRUNC(cuenta * 10 / 100)\ntotal <- cuenta + propina\nEscribir "Cuenta: ", cuenta\nEscribir "Propina: ", propina\nEscribir "Total: ", total\nEscribir "Cada uno: ", TRUNC(total / 3)\nEscribir "Sobra: ", total MOD 3', py: 'cuenta = 80\npropina = cuenta * 10 // 100\ntotal = cuenta + propina\nprint("Cuenta:", cuenta)\nprint("Propina:", propina)\nprint("Total:", total)\nprint("Cada uno:", total // 3)\nprint("Sobra:", total % 3)', cpp: 'int cuenta = 80;\nint propina = cuenta * 10 / 100;\nint total = cuenta + propina;\ncout << "Cuenta: " << cuenta << endl;\ncout << "Propina: " << propina << endl;\ncout << "Total: " << total << endl;\ncout << "Cada uno: " << total / 3 << endl;\ncout << "Sobra: " << total % 3 << endl;' } }] },
  { k: 3, id: 'conversor', titulo: 'Conversor de unidades', idea: 'Un programa que pregunta y responde: pedir datos y calcular con ellos.', pasos: [
    { enunciado: 'Pide una distancia en kilómetros (entero) y muestra los metros:\nMetros: 3000', pruebas: [P([3], 'Metros: 3000'), P([12], 'Metros: 12000')],
      sol: { ps: 'Leer km\nEscribir "Metros: ", km * 1000', py: 'km = int(input())\nprint("Metros:", km * 1000)', cpp: 'int km;\ncin >> km;\ncout << "Metros: " << km * 1000 << endl;' } },
    { enunciado: 'Después pide unos minutos y muestra los segundos:\nSegundos: 120', pruebas: [P([3, 2], 'Metros: 3000\nSegundos: 120'), P([1, 10], 'Metros: 1000\nSegundos: 600')],
      sol: { ps: 'Leer km\nEscribir "Metros: ", km * 1000\nLeer minutos\nEscribir "Segundos: ", minutos * 60', py: 'km = int(input())\nprint("Metros:", km * 1000)\nminutos = int(input())\nprint("Segundos:", minutos * 60)', cpp: 'int km, minutos;\ncin >> km;\ncout << "Metros: " << km * 1000 << endl;\ncin >> minutos;\ncout << "Segundos: " << minutos * 60 << endl;' } },
    { enunciado: 'Al final pide el nombre de quien lo usa y despídete:\nListo, Ana', pruebas: [P([3, 2, 'Ana'], 'Metros: 3000\nSegundos: 120\nListo, Ana'), P([1, 1, 'Leo'], 'Metros: 1000\nSegundos: 60\nListo, Leo')],
      sol: { ps: 'Leer km\nEscribir "Metros: ", km * 1000\nLeer minutos\nEscribir "Segundos: ", minutos * 60\nLeer nombre\nEscribir "Listo, ", nombre', py: 'km = int(input())\nprint("Metros:", km * 1000)\nminutos = int(input())\nprint("Segundos:", minutos * 60)\nnombre = input()\nprint("Listo,", nombre)', cpp: 'int km, minutos;\nstring nombre;\ncin >> km;\ncout << "Metros: " << km * 1000 << endl;\ncin >> minutos;\ncout << "Segundos: " << minutos * 60 << endl;\ncin >> nombre;\ncout << "Listo, " << nombre << endl;' } }] },
  { k: 4, id: 'notas', titulo: 'Calificador de notas', idea: 'Decisiones en cadena y validar lo que escribe el usuario.', pasos: [
    { enunciado: 'Pide una nota (0 a 10). Si es 5 o más, muestra «aprobado»; si no, «suspendido».', pruebas: [P([7], 'aprobado'), P([5], 'aprobado'), P([3], 'suspendido')],
      sol: { ps: 'Leer n\nSi n >= 5 Entonces\nEscribir "aprobado"\nSiNo\nEscribir "suspendido"\nFinSi', py: 'n = int(input())\nif n >= 5:\n    print("aprobado")\nelse:\n    print("suspendido")', cpp: 'int n;\ncin >> n;\nif (n >= 5) cout << "aprobado" << endl;\nelse cout << "suspendido" << endl;' } },
    { enunciado: 'Ahora muestra la calificación: 9 o 10 «sobresaliente», 7 u 8 «notable», 5 o 6 «aprobado» y menos de 5 «suspendido».', pruebas: [P([9], 'sobresaliente'), P([10], 'sobresaliente'), P([7], 'notable'), P([6], 'aprobado'), P([2], 'suspendido')],
      sol: { ps: 'Leer n\nSi n >= 9 Entonces\nEscribir "sobresaliente"\nSiNo\nSi n >= 7 Entonces\nEscribir "notable"\nSiNo\nSi n >= 5 Entonces\nEscribir "aprobado"\nSiNo\nEscribir "suspendido"\nFinSi\nFinSi\nFinSi', py: 'n = int(input())\nif n >= 9:\n    print("sobresaliente")\nelif n >= 7:\n    print("notable")\nelif n >= 5:\n    print("aprobado")\nelse:\n    print("suspendido")', cpp: 'int n;\ncin >> n;\nif (n >= 9) cout << "sobresaliente" << endl;\nelse if (n >= 7) cout << "notable" << endl;\nelse if (n >= 5) cout << "aprobado" << endl;\nelse cout << "suspendido" << endl;' } },
    { enunciado: 'Si la nota no está entre 0 y 10, muestra «nota no válida» en vez de la calificación.', pruebas: [P([11], 'nota no válida'), P([-1], 'nota no válida'), P([8], 'notable'), P([0], 'suspendido')],
      sol: { ps: 'Leer n\nSi n < 0 O n > 10 Entonces\nEscribir "nota no válida"\nSiNo\nSi n >= 9 Entonces\nEscribir "sobresaliente"\nSiNo\nSi n >= 7 Entonces\nEscribir "notable"\nSiNo\nSi n >= 5 Entonces\nEscribir "aprobado"\nSiNo\nEscribir "suspendido"\nFinSi\nFinSi\nFinSi\nFinSi', py: 'n = int(input())\nif n < 0 or n > 10:\n    print("nota no válida")\nelif n >= 9:\n    print("sobresaliente")\nelif n >= 7:\n    print("notable")\nelif n >= 5:\n    print("aprobado")\nelse:\n    print("suspendido")', cpp: 'int n;\ncin >> n;\nif (n < 0 || n > 10) cout << "nota no válida" << endl;\nelse if (n >= 9) cout << "sobresaliente" << endl;\nelse if (n >= 7) cout << "notable" << endl;\nelse if (n >= 5) cout << "aprobado" << endl;\nelse cout << "suspendido" << endl;' } }] },
  { k: 5, id: 'adivina', titulo: 'Adivina el número', idea: 'Un juego: repetir mientras no acierten, dar pistas y contar intentos.', pasos: [
    { enunciado: 'El número secreto es 7. Pide números hasta que acierten; cuando acierten, muestra «¡Acertaste!».', pruebas: [P([3, 9, 7], '¡Acertaste!'), P([7], '¡Acertaste!')],
      sol: { ps: 'Leer n\nMientras n <> 7 Hacer\nLeer n\nFinMientras\nEscribir "¡Acertaste!"', py: 'n = int(input())\nwhile n != 7:\n    n = int(input())\nprint("¡Acertaste!")', cpp: 'int n;\ncin >> n;\nwhile (n != 7) cin >> n;\ncout << "¡Acertaste!" << endl;' } },
    { enunciado: 'Después de cada intento fallido, da una pista: «Más alto» si el secreto es mayor y «Más bajo» si es menor.', pruebas: [P([3, 9, 7], 'Más alto\nMás bajo\n¡Acertaste!'), P([7], '¡Acertaste!'), P([10, 8, 7], 'Más bajo\nMás bajo\n¡Acertaste!')],
      sol: { ps: 'Leer n\nMientras n <> 7 Hacer\nSi n < 7 Entonces\nEscribir "Más alto"\nSiNo\nEscribir "Más bajo"\nFinSi\nLeer n\nFinMientras\nEscribir "¡Acertaste!"', py: 'n = int(input())\nwhile n != 7:\n    if n < 7:\n        print("Más alto")\n    else:\n        print("Más bajo")\n    n = int(input())\nprint("¡Acertaste!")', cpp: 'int n;\ncin >> n;\nwhile (n != 7) {\nif (n < 7) cout << "Más alto" << endl;\nelse cout << "Más bajo" << endl;\ncin >> n;\n}\ncout << "¡Acertaste!" << endl;' } },
    { enunciado: 'Al final, muestra también en cuántos intentos acertaron:\nIntentos: 3', pruebas: [P([3, 9, 7], 'Más alto\nMás bajo\n¡Acertaste!\nIntentos: 3'), P([7], '¡Acertaste!\nIntentos: 1')],
      sol: { ps: 'Leer n\nc <- 1\nMientras n <> 7 Hacer\nSi n < 7 Entonces\nEscribir "Más alto"\nSiNo\nEscribir "Más bajo"\nFinSi\nLeer n\nc <- c + 1\nFinMientras\nEscribir "¡Acertaste!"\nEscribir "Intentos: ", c', py: 'n = int(input())\nc = 1\nwhile n != 7:\n    if n < 7:\n        print("Más alto")\n    else:\n        print("Más bajo")\n    n = int(input())\n    c += 1\nprint("¡Acertaste!")\nprint("Intentos:", c)', cpp: 'int n, c = 1;\ncin >> n;\nwhile (n != 7) {\nif (n < 7) cout << "Más alto" << endl;\nelse cout << "Más bajo" << endl;\ncin >> n;\nc++;\n}\ncout << "¡Acertaste!" << endl;\ncout << "Intentos: " << c << endl;' } }] },
  { k: 6, id: 'tabla', titulo: 'Tabla de multiplicar con estadísticas', idea: 'Bucles que cuentan, acumulan y deciden a la vez.', pasos: [
    { enunciado: 'Pide un número n y muestra su tabla del 1 al 10, así:\n3 x 1 = 3\n…\n3 x 10 = 30', pruebas: [P([3], Array.from({ length: 10 }, (_, i) => `3 x ${i + 1} = ${3 * (i + 1)}`).join('\n')), P([7], Array.from({ length: 10 }, (_, i) => `7 x ${i + 1} = ${7 * (i + 1)}`).join('\n'))],
      sol: { ps: 'Leer n\nPara i <- 1 Hasta 10 Hacer\nEscribir n, " x ", i, " = ", n * i\nFinPara', py: 'n = int(input())\nfor i in range(1, 11):\n    print(n, "x", i, "=", n * i)', cpp: 'int n;\ncin >> n;\nfor (int i = 1; i <= 10; i++) cout << n << " x " << i << " = " << n * i << endl;' } },
    { enunciado: 'Debajo de la tabla, muestra la suma de los 10 resultados:\nSuma: 165', pruebas: [P([3], 'Suma: 165'), P([7], 'Suma: 385')],
      sol: { ps: 'Leer n\ns <- 0\nPara i <- 1 Hasta 10 Hacer\nEscribir n, " x ", i, " = ", n * i\ns <- s + n * i\nFinPara\nEscribir "Suma: ", s', py: 'n = int(input())\ns = 0\nfor i in range(1, 11):\n    print(n, "x", i, "=", n * i)\n    s += n * i\nprint("Suma:", s)', cpp: 'int n, s = 0;\ncin >> n;\nfor (int i = 1; i <= 10; i++) {\ncout << n << " x " << i << " = " << n * i << endl;\ns += n * i;\n}\ncout << "Suma: " << s << endl;' } },
    { enunciado: 'Y en la última línea, cuántos de esos 10 resultados son pares:\nPares: 5', pruebas: [P([3], 'Suma: 165\nPares: 5'), P([4], 'Suma: 220\nPares: 10'), P([7], 'Suma: 385\nPares: 5')],
      sol: { ps: 'Leer n\ns <- 0\np <- 0\nPara i <- 1 Hasta 10 Hacer\nEscribir n, " x ", i, " = ", n * i\ns <- s + n * i\nSi (n * i) MOD 2 = 0 Entonces\np <- p + 1\nFinSi\nFinPara\nEscribir "Suma: ", s\nEscribir "Pares: ", p', py: 'n = int(input())\ns = 0\np = 0\nfor i in range(1, 11):\n    print(n, "x", i, "=", n * i)\n    s += n * i\n    if n * i % 2 == 0:\n        p += 1\nprint("Suma:", s)\nprint("Pares:", p)', cpp: 'int n, s = 0, p = 0;\ncin >> n;\nfor (int i = 1; i <= 10; i++) {\ncout << n << " x " << i << " = " << n * i << endl;\ns += n * i;\nif (n * i % 2 == 0) p++;\n}\ncout << "Suma: " << s << endl;\ncout << "Pares: " << p << endl;' } }] },
  { k: 7, id: 'clase', titulo: 'Las notas de la clase', idea: 'Guardar muchos datos en un arreglo y sacar conclusiones.', pasos: [
    { enunciado: 'Lee 5 notas en un arreglo (o lista) y muestra la media entera (la suma entre 5, con división entera):\nMedia: 6', pruebas: [P([5, 6, 7, 8, 4], 'Media: 6'), P([10, 10, 9, 9, 7], 'Media: 9')],
      sol: { ps: 'Dimension a[5]\ns <- 0\nPara i <- 1 Hasta 5 Hacer\nLeer a[i]\ns <- s + a[i]\nFinPara\nEscribir "Media: ", TRUNC(s / 5)', py: 'a = []\nfor i in range(5):\n    a.append(int(input()))\nprint("Media:", sum(a) // 5)', cpp: 'int a[5], s = 0;\nfor (int i = 0; i < 5; i++) {\ncin >> a[i];\ns += a[i];\n}\ncout << "Media: " << s / 5 << endl;' } },
    { enunciado: 'Muestra también la nota más alta y la más baja:\nMayor: 8\nMenor: 4', pruebas: [P([5, 6, 7, 8, 4], 'Media: 6\nMayor: 8\nMenor: 4'), P([10, 10, 9, 9, 7], 'Media: 9\nMayor: 10\nMenor: 7')],
      sol: { ps: 'Dimension a[5]\ns <- 0\nPara i <- 1 Hasta 5 Hacer\nLeer a[i]\ns <- s + a[i]\nFinPara\nmayor <- a[1]\nmenor <- a[1]\nPara i <- 2 Hasta 5 Hacer\nSi a[i] > mayor Entonces\nmayor <- a[i]\nFinSi\nSi a[i] < menor Entonces\nmenor <- a[i]\nFinSi\nFinPara\nEscribir "Media: ", TRUNC(s / 5)\nEscribir "Mayor: ", mayor\nEscribir "Menor: ", menor', py: 'a = []\nfor i in range(5):\n    a.append(int(input()))\nprint("Media:", sum(a) // 5)\nprint("Mayor:", max(a))\nprint("Menor:", min(a))', cpp: 'int a[5], s = 0;\nfor (int i = 0; i < 5; i++) {\ncin >> a[i];\ns += a[i];\n}\nint mayor = a[0], menor = a[0];\nfor (int i = 1; i < 5; i++) {\nif (a[i] > mayor) mayor = a[i];\nif (a[i] < menor) menor = a[i];\n}\ncout << "Media: " << s / 5 << endl;\ncout << "Mayor: " << mayor << endl;\ncout << "Menor: " << menor << endl;' } },
    { enunciado: 'Y cuántos aprobaron (nota de 5 o más):\nAprobados: 4', pruebas: [P([5, 6, 7, 8, 4], 'Media: 6\nMayor: 8\nMenor: 4\nAprobados: 4'), P([1, 2, 3, 10, 9], 'Media: 5\nMayor: 10\nMenor: 1\nAprobados: 2')],
      sol: { ps: 'Dimension a[5]\ns <- 0\nap <- 0\nPara i <- 1 Hasta 5 Hacer\nLeer a[i]\ns <- s + a[i]\nSi a[i] >= 5 Entonces\nap <- ap + 1\nFinSi\nFinPara\nmayor <- a[1]\nmenor <- a[1]\nPara i <- 2 Hasta 5 Hacer\nSi a[i] > mayor Entonces\nmayor <- a[i]\nFinSi\nSi a[i] < menor Entonces\nmenor <- a[i]\nFinSi\nFinPara\nEscribir "Media: ", TRUNC(s / 5)\nEscribir "Mayor: ", mayor\nEscribir "Menor: ", menor\nEscribir "Aprobados: ", ap', py: 'a = []\nfor i in range(5):\n    a.append(int(input()))\nprint("Media:", sum(a) // 5)\nprint("Mayor:", max(a))\nprint("Menor:", min(a))\nap = 0\nfor x in a:\n    if x >= 5:\n        ap += 1\nprint("Aprobados:", ap)', cpp: 'int a[5], s = 0, ap = 0;\nfor (int i = 0; i < 5; i++) {\ncin >> a[i];\ns += a[i];\nif (a[i] >= 5) ap++;\n}\nint mayor = a[0], menor = a[0];\nfor (int i = 1; i < 5; i++) {\nif (a[i] > mayor) mayor = a[i];\nif (a[i] < menor) menor = a[i];\n}\ncout << "Media: " << s / 5 << endl;\ncout << "Mayor: " << mayor << endl;\ncout << "Menor: " << menor << endl;\ncout << "Aprobados: " << ap << endl;' } }] },
  { k: 8, id: 'caja', titulo: 'Caja registradora', idea: 'Partir el problema en funciones que hacen una sola cosa.', pasos: [
    { enunciado: 'Escribe una función subtotal(precio, cantidad) que devuelva precio por cantidad. Pide precio y cantidad (enteros) y muestra:\nSubtotal: 30', pruebas: [P([10, 3], 'Subtotal: 30'), P([50, 3], 'Subtotal: 150')],
      sol: { ps: 'Funcion r <- subtotal(precio, cantidad)\nr <- precio * cantidad\nFinFuncion\nAlgoritmo caja\nLeer p\nLeer c\nEscribir "Subtotal: ", subtotal(p, c)\nFinAlgoritmo', py: 'def subtotal(precio, cantidad):\n    return precio * cantidad\n\np = int(input())\nc = int(input())\nprint("Subtotal:", subtotal(p, c))', cpp: 'int subtotal(int precio, int cantidad) {\nreturn precio * cantidad;\n}\nint p, c;\ncin >> p >> c;\ncout << "Subtotal: " << subtotal(p, c) << endl;' } },
    { enunciado: 'Añade una función descuento(total) que devuelva el 10 % (división entera) si el total es 100 o más, y 0 si no. Muéstralo debajo:\nDescuento: 15', pruebas: [P([50, 3], 'Subtotal: 150\nDescuento: 15'), P([10, 3], 'Subtotal: 30\nDescuento: 0')],
      sol: { ps: 'Funcion r <- subtotal(precio, cantidad)\nr <- precio * cantidad\nFinFuncion\nFuncion d <- descuento(total)\nSi total >= 100 Entonces\nd <- TRUNC(total / 10)\nSiNo\nd <- 0\nFinSi\nFinFuncion\nAlgoritmo caja\nLeer p\nLeer c\ns <- subtotal(p, c)\nEscribir "Subtotal: ", s\nEscribir "Descuento: ", descuento(s)\nFinAlgoritmo', py: 'def subtotal(precio, cantidad):\n    return precio * cantidad\n\ndef descuento(total):\n    if total >= 100:\n        return total // 10\n    return 0\n\np = int(input())\nc = int(input())\ns = subtotal(p, c)\nprint("Subtotal:", s)\nprint("Descuento:", descuento(s))', cpp: 'int subtotal(int precio, int cantidad) {\nreturn precio * cantidad;\n}\nint descuento(int total) {\nif (total >= 100) return total / 10;\nreturn 0;\n}\nint p, c;\ncin >> p >> c;\nint s = subtotal(p, c);\ncout << "Subtotal: " << s << endl;\ncout << "Descuento: " << descuento(s) << endl;' } },
    { enunciado: 'Por último, muestra el total a pagar (subtotal menos descuento):\nTotal: 135', pruebas: [P([50, 3], 'Subtotal: 150\nDescuento: 15\nTotal: 135'), P([10, 3], 'Subtotal: 30\nDescuento: 0\nTotal: 30')],
      sol: { ps: 'Funcion r <- subtotal(precio, cantidad)\nr <- precio * cantidad\nFinFuncion\nFuncion d <- descuento(total)\nSi total >= 100 Entonces\nd <- TRUNC(total / 10)\nSiNo\nd <- 0\nFinSi\nFinFuncion\nAlgoritmo caja\nLeer p\nLeer c\ns <- subtotal(p, c)\nEscribir "Subtotal: ", s\nEscribir "Descuento: ", descuento(s)\nEscribir "Total: ", s - descuento(s)\nFinAlgoritmo', py: 'def subtotal(precio, cantidad):\n    return precio * cantidad\n\ndef descuento(total):\n    if total >= 100:\n        return total // 10\n    return 0\n\np = int(input())\nc = int(input())\ns = subtotal(p, c)\nprint("Subtotal:", s)\nprint("Descuento:", descuento(s))\nprint("Total:", s - descuento(s))', cpp: 'int subtotal(int precio, int cantidad) {\nreturn precio * cantidad;\n}\nint descuento(int total) {\nif (total >= 100) return total / 10;\nreturn 0;\n}\nint p, c;\ncin >> p >> c;\nint s = subtotal(p, c);\ncout << "Subtotal: " << s << endl;\ncout << "Descuento: " << descuento(s) << endl;\ncout << "Total: " << s - descuento(s) << endl;' } }] },
  { k: 9, id: 'texto', titulo: 'Analizador de texto', idea: 'Recorrer un texto letra a letra: contar, comparar y decidir.', pasos: [
    { enunciado: 'Pide una palabra (en minúsculas) y muestra cuántas letras tiene:\nLetras: 4', pruebas: [P(['casa'], 'Letras: 4'), P(['oso'], 'Letras: 3')],
      sol: { ps: 'Leer s\nEscribir "Letras: ", Longitud(s)', py: 's = input()\nprint("Letras:", len(s))', cpp: 'string s;\ncin >> s;\ncout << "Letras: " << s.length() << endl;' } },
    { enunciado: 'Muestra también cuántas vocales tiene (a, e, i, o, u):\nVocales: 2', pruebas: [P(['casa'], 'Letras: 4\nVocales: 2'), P(['programar'], 'Letras: 9\nVocales: 3')],
      sol: { ps: 'Leer s\nv <- 0\nPara i <- 1 Hasta Longitud(s) Hacer\nl <- Subcadena(s, i, i)\nSi l = "a" O l = "e" O l = "i" O l = "o" O l = "u" Entonces\nv <- v + 1\nFinSi\nFinPara\nEscribir "Letras: ", Longitud(s)\nEscribir "Vocales: ", v', py: 's = input()\nv = 0\nfor l in s:\n    if l in "aeiou":\n        v += 1\nprint("Letras:", len(s))\nprint("Vocales:", v)', cpp: 'string s;\ncin >> s;\nint v = 0;\nfor (int i = 0; i < s.length(); i++) {\nchar l = s[i];\nif (l == \'a\' || l == \'e\' || l == \'i\' || l == \'o\' || l == \'u\') v++;\n}\ncout << "Letras: " << s.length() << endl;\ncout << "Vocales: " << v << endl;' } },
    { enunciado: 'Y si es un palíndromo (se lee igual al revés), así:\nPalíndromo: sí\no bien:\nPalíndromo: no', pruebas: [P(['oso'], 'Letras: 3\nVocales: 2\nPalíndromo: sí'), P(['casa'], 'Letras: 4\nVocales: 2\nPalíndromo: no'), P(['reconocer'], 'Letras: 9\nVocales: 4\nPalíndromo: sí')],
      sol: { ps: 'Leer s\nv <- 0\nr <- ""\nPara i <- 1 Hasta Longitud(s) Hacer\nl <- Subcadena(s, i, i)\nr <- l + r\nSi l = "a" O l = "e" O l = "i" O l = "o" O l = "u" Entonces\nv <- v + 1\nFinSi\nFinPara\nEscribir "Letras: ", Longitud(s)\nEscribir "Vocales: ", v\nSi r = s Entonces\nEscribir "Palíndromo: sí"\nSiNo\nEscribir "Palíndromo: no"\nFinSi', py: 's = input()\nv = 0\nfor l in s:\n    if l in "aeiou":\n        v += 1\nprint("Letras:", len(s))\nprint("Vocales:", v)\nif s == s[::-1]:\n    print("Palíndromo: sí")\nelse:\n    print("Palíndromo: no")', cpp: 'string s, r = "";\ncin >> s;\nint v = 0;\nfor (int i = 0; i < s.length(); i++) {\nchar l = s[i];\nr = l + r;\nif (l == \'a\' || l == \'e\' || l == \'i\' || l == \'o\' || l == \'u\') v++;\n}\ncout << "Letras: " << s.length() << endl;\ncout << "Vocales: " << v << endl;\nif (r == s) cout << "Palíndromo: sí" << endl;\nelse cout << "Palíndromo: no" << endl;' } }] }
];

const porId = {}; tareas.forEach(t => { porId[t.id] = t; });
const proyectoDe = k => proyectos.find(p => p.k === k) || null;
/* Preparar lo escrito para ejecutarlo: en C++ basta con el cuerpo (se añade main si falta) */
function prepara(codigo, lang, D) {
  const c = String(codigo || '').replace(/\t/g, '    ');
  if (lang === 'php' && !c.trimStart().startsWith('<?')) return '<?php\n' + c;
  if (lang === 'cpp' && !/\bmain\s*\(/.test(c)) return D.completo(c, 'cpp');
  return c;
}
/* Corrige un programa escrito: todas las pruebas deben pasar. Devuelve { ok, resultados } */
function corrige(codigo, lang, pruebas, D) {
  if (!String(codigo || '').trim()) return { ok: false, vacio: true, resultados: [] };
  const preparado = prepara(codigo, lang, D);
  if (lang === 'js' || lang === 'php') return corrigeWeb(preparado, lang, pruebas, D);
  const resultados = D.compruebaEjercicio(preparado, lang, pruebas);
  return { ok: resultados.every(r => r.ok), resultados };
}

async function corrigeWeb(codigo, lang, pruebas, D) {
  const ejecutor = typeof module !== 'undefined' && module.exports ? require('./ejecutor-web.js') : raiz.EjecutorWeb;
  const resultados = [];
  for (const { entradas, salida: esperado } of pruebas) {
    const r = await ejecutor.ejecutar({ lang, codigo, entradas });
    const salida = D.limpia(r.salida);
    const error = r.errores[0] || null;
    resultados.push({ ok: !error && salida === D.limpia(esperado), entradas, esperado, salida, error });
  }
  return { ok: resultados.every(r => r.ok), resultados };
}

const Escribir = { tareas, proyectos, proyectosWeb, porId, proyectoDe, prepara, corrige };
if (typeof module !== 'undefined' && module.exports) module.exports = Escribir; else raiz.Escribir = Escribir;
})(typeof window !== 'undefined' ? window : globalThis);
