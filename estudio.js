/* Estudio intensivo: una guía completa de cada lenguaje, desde cero, para estudiar a fondo (por ejemplo, la
   víspera de una evaluación). No da ni quita puntos. Cada capítulo trae: la explicación por partes, ejemplos
   que se pueden ejecutar, las palabras del lenguaje explicadas una a una, los errores típicos y una chuleta.
   Sin DOM: las pruebas ejecutan todos los ejemplos con el motor. En C++ los ejemplos sin main se completan solos. */
(function (raiz) {
'use strict';
const S = (t, p, ej) => ({ t, p: [].concat(p), ej: ej || null });
const E = (codigo, nota, entradas) => ({ codigo, nota: nota || '', entradas: (entradas || []).map(String) });
const W = (palabra, que, ejemplo) => ({ palabra, que, ejemplo });
const X = (pasa, porque, arreglo) => ({ pasa, porque, arreglo });
const C = (id, titulo, objetivo, secciones, palabras, errores, practica) => ({ id, titulo, objetivo, secciones, palabras, errores, practica: practica || null });
const nivel = (n, capitulo) => ({ ...capitulo, nivel: n });

/* ═══════════════════════════ PSeInt ═══════════════════════════ */
const ps = {
  lang: 'ps', nombre: 'PSeInt',
  intro: 'PSeInt es un lenguaje en español pensado para aprender a programar: escribes algoritmos con palabras como Escribir, Leer, Si o Mientras. La guía usa sintaxis flexible e índices desde 1, como el Dojo. Si llevas un ejemplo a PSeInt, comprueba el perfil que usa tu curso.',
  capitulos: [
    C('empezar', 'Qué es programar y tu primer algoritmo', 'Saber qué es un programa, cómo se escribe uno en PSeInt y cómo se ejecuta.', [
      S('Qué es un programa', ['Un programa es una lista de instrucciones que la computadora sigue en orden, de arriba abajo, una por una. Programar es escribir esas instrucciones sin ambigüedad: la computadora hace exactamente lo que dices, ni más ni menos.', 'Un algoritmo es esa lista de pasos para resolver un problema. PSeInt se llama así porque es un «pseudo intérprete»: entiende pseudocódigo en español.']),
      S('La forma de un algoritmo', ['Todo algoritmo empieza con Algoritmo y un nombre, y termina con FinAlgoritmo. Lo de dentro son las instrucciones. En el Dojo puedes omitir esas dos líneas en los ejemplos cortos; en tu evaluación, ponlas siempre.'],
        E('Algoritmo saludo\n    Escribir "Hola, mundo"\nFinAlgoritmo', 'Escribir muestra un texto en la pantalla. Lo de dentro de las comillas sale tal cual.')),
      S('Comentarios', ['Un comentario es una nota para personas: empieza con // y la computadora lo ignora. Sirven para explicar qué hace cada parte.'],
        E('// Este algoritmo saluda\nEscribir "Hola" // esto también es un comentario', 'Solo se muestra «Hola».')),
      S('Cómo se ejecuta', ['En el programa PSeInt de tu PC: escribes el algoritmo y pulsas Ejecutar (el botón verde o F9). En el Dojo: pulsa «Ejecutar» en el ejemplo o llévalo al laboratorio de estudio.', 'Si hay un error, PSeInt te dice en qué línea está. Lee el mensaje: casi siempre dice exactamente qué falta.'])
    ], [W('Algoritmo', 'Empieza el algoritmo; va seguido de su nombre (sin espacios).', 'Algoritmo calculadora'), W('FinAlgoritmo', 'Marca el final del algoritmo.', 'FinAlgoritmo'), W('Proceso / FinProceso', 'Lo mismo que Algoritmo / FinAlgoritmo (forma antigua; PSeInt acepta las dos).', 'Proceso suma'), W('//', 'Comentario: lo que va detrás no se ejecuta.', '// pide la edad')],
    [X('«Falta FinAlgoritmo»', 'Abriste el algoritmo y no lo cerraste.', 'Añade FinAlgoritmo al final.'), X('El nombre del algoritmo tiene espacios', 'Los nombres no pueden llevar espacios.', 'Usa mi_algoritmo o miAlgoritmo.')], 'salida'),

    C('mostrar', 'Mostrar en pantalla: Escribir', 'Mostrar textos, números y resultados, en una línea o en varias.', [
      S('Escribir', ['Escribir muestra lo que le pongas y después baja de línea. Cada Escribir es una línea nueva.'],
        E('Escribir "Primera línea"\nEscribir "Segunda línea"')),
      S('Texto o cuenta', ['Entre comillas es TEXTO: se muestra literal. Sin comillas, PSeInt lo CALCULA. «3 + 4» entre comillas es un texto; 3 + 4 sin comillas es 7.'],
        E('Escribir "3 + 4"\nEscribir 3 + 4', 'Primero sale el texto tal cual; después, el resultado.')),
      S('Varias cosas en una línea', ['Separa con comas lo que quieras mostrar junto. PSeInt lo pega tal cual: los espacios los pones tú dentro de las comillas.'],
        E('Escribir "Tengo ", 3, " gatos"', 'Fíjate en los espacios dentro de las comillas.')),
      S('Sin Saltar', ['Si escribes Sin Saltar al final, el siguiente Escribir sigue en la misma línea.'],
        E('Escribir "Hola " Sin Saltar\nEscribir "Ana"')),
      S('Borrar la pantalla y esperar', ['Borrar Pantalla (o Limpiar Pantalla) quita todo lo que se había mostrado: lo siguiente aparece en una pantalla limpia. Sirve para menús y juegos.', 'Esperar Tecla detiene el algoritmo hasta que se pulsa una tecla; Esperar 2 Segundos (o 500 Milisegundos) hace una pausa. En el Dojo las esperas no detienen nada, pero en PSeInt sí.'],
        E('Escribir "Cargando…"\nEsperar 1 Segundos\nBorrar Pantalla\nEscribir "¡Listo!"', 'Solo queda «¡Listo!»: lo de antes se borró.'))
    ], [W('Escribir', 'Muestra en pantalla y baja de línea. También vale Imprimir o Mostrar.', 'Escribir "Hola"'), W('Sin Saltar', 'Al final de un Escribir: no baja de línea. También vale Sin Bajar.', 'Escribir "a" Sin Saltar'), W('Borrar Pantalla', 'Limpia todo lo mostrado (igual que Limpiar Pantalla).', 'Borrar Pantalla'), W('Esperar', 'Pausa: Esperar Tecla, Esperar 2 Segundos, Esperar 500 Milisegundos.', 'Esperar Tecla'), W('" "', 'Las comillas marcan un texto (cadena).', '"Buenos días"'), W(',', 'En Escribir, separa las cosas que se muestran juntas.', 'Escribir "Edad: ", 20')],
    [X('Sale la palabra en vez del valor', 'Pusiste comillas a una variable: "x" es el texto x, no la variable.', 'Quita las comillas: Escribir x'), X('Sale todo pegado', 'Escribir no pone espacios entre las cosas separadas por comas.', 'Pon el espacio dentro de las comillas: "Total: "'), X('Error de comillas', 'Abriste unas comillas y no las cerraste.', 'Cierra siempre las comillas en la misma línea.')], 'salida'),

    C('variables', 'Variables y tipos de datos', 'Guardar datos en variables, entender los tipos y declararlas con Definir.', [
      S('Qué es una variable', ['Una variable es una caja con nombre donde guardas un valor. Con <- (flecha) metes un valor en la caja; si ya había uno, el viejo se pierde.'],
        E('edad <- 20\nEscribir edad\nedad <- 21\nEscribir edad', 'La caja edad guarda solo el último valor.')),
      S('Los tipos', ['Cada dato tiene un tipo: Entero (números sin decimales: 7), Real (con decimales: 7.5), Caracter o Texto (letras: "Ana") y Logico (Verdadero o Falso).', 'Definir declara la variable y su tipo antes de usarla. Muchos profesores lo piden siempre: acostúmbrate.'],
        E('Definir nombre Como Caracter\nDefinir edad Como Entero\nDefinir altura Como Real\nnombre <- "Ana"\nedad <- 20\naltura <- 1.65\nEscribir nombre, " tiene ", edad, " años y mide ", altura')),
      S('Nombres válidos', ['Un nombre de variable empieza por letra, no lleva espacios ni tildes ni símbolos raros: total, precio_final, nota2. Elige nombres que digan lo que guardan.']),
      S('Cambiar una variable usando su valor', ['Puedes calcular el nuevo valor a partir del viejo: contador <- contador + 1 suma uno a lo que había.'],
        E('puntos <- 10\npuntos <- puntos + 5\nEscribir puntos'))
    ], [W('<-', 'Asignación: guarda el valor de la derecha en la variable de la izquierda. También se acepta =.', 'x <- 5'), W('Definir … Como …', 'Declara una o varias variables y su tipo.', 'Definir a, b Como Entero'), W('Entero', 'Tipo para números sin decimales.', 'Definir n Como Entero'), W('Real', 'Tipo para números con decimales.', 'Definir precio Como Real'), W('Caracter / Texto / Cadena', 'Tipo para textos.', 'Definir nombre Como Caracter'), W('Logico', 'Tipo que solo vale Verdadero o Falso.', 'Definir listo Como Logico'), W('Verdadero / Falso', 'Los dos valores lógicos.', 'listo <- Falso')],
    [X('«Variable no definida» o sin valor', 'Usaste una variable antes de darle valor.', 'Asígnale algo antes de usarla.'), X('Se guarda el texto "x" en vez del valor', 'Pusiste comillas al asignar.', 'precio <- 10, no precio <- "10".'), X('Tipo incompatible', 'Guardaste un texto en una variable Entero.', 'Revisa el Definir.')], 'variables'),

    C('operaciones', 'Operaciones y funciones matemáticas', 'Calcular con operadores, saber qué va primero y usar MOD, TRUNC, RC…', [
      S('Operadores', ['Suma +, resta -, multiplicación *, división /, potencia ^ y resto MOD. Primero se hacen ^, luego * / MOD, y al final + -. Los paréntesis mandan sobre todo.'],
        E('Escribir 2 + 3 * 4\nEscribir (2 + 3) * 4\nEscribir 2 ^ 3', '2 + 3 * 4 es 14, no 20.')),
      S('División y resto', ['/ da el resultado con decimales. Para quedarte con la parte entera usa TRUNC. MOD da el resto: 17 MOD 5 es 2.'],
        E('Escribir 17 / 5\nEscribir TRUNC(17 / 5)\nEscribir 17 MOD 5', 'Truco: n MOD 2 = 0 significa que n es par.')),
      S('Funciones matemáticas', ['RC(x) es la raíz cuadrada, ABS(x) el valor absoluto, REDON(x) redondea, TRUNC(x) corta los decimales, AZAR(n) da un entero al azar entre 0 y n-1.'],
        E('Escribir RC(16)\nEscribir ABS(-7)\nEscribir REDON(2.6)')),
      S('Más funciones y PI', ['LN(x) es el logaritmo natural y EXP(x) la exponencial. SEN, COS y TAN trabajan con ángulos en radianes; ASEN, ACOS y ATAN hacen lo contrario. PI vale 3.1415926536. ALEATORIO(a, b) da un entero al azar entre a y b (los dos incluidos).', 'Para pasar grados a radianes: grados * PI / 180.'],
        E('Escribir TRUNC(PI * 100)\nEscribir REDON(SEN(90 * PI / 180))\nEscribir RAIZ(2 ^ 2 + 3 ^ 2 + 6 ^ 2)', 'RAIZ es lo mismo que RC.'))
    ], [W('+ - * /', 'Suma, resta, multiplicación y división (con decimales).', 'total <- precio * 2'), W('^', 'Potencia.', '2 ^ 10'), W('MOD', 'Resto de la división entera.', '17 MOD 5 (da 2)'), W('TRUNC(x)', 'Parte entera (corta los decimales).', 'TRUNC(7 / 2) (da 3)'), W('REDON(x)', 'Redondea al entero más cercano.', 'REDON(2.6) (da 3)'), W('RC(x)', 'Raíz cuadrada.', 'RC(25) (da 5)'), W('ABS(x)', 'Valor absoluto.', 'ABS(-3) (da 3)'), W('AZAR(n)', 'Entero al azar de 0 a n-1.', 'AZAR(6) + 1 (un dado)'), W('ALEATORIO(a, b)', 'Entero al azar de a a b.', 'ALEATORIO(1, 6) (un dado)'), W('LN(x) · EXP(x)', 'Logaritmo natural y exponencial.', 'EXP(1) (da 2.7182818285)'), W('SEN · COS · TAN', 'Seno, coseno y tangente (en radianes).', 'COS(0) (da 1)'), W('ASEN · ACOS · ATAN', 'Las inversas: devuelven el ángulo en radianes.', 'ATAN(1) * 4 (da PI)'), W('PI', 'El número π.', 'area <- PI * r ^ 2')],
    [X('El resultado sale distinto', 'Olvidaste que * y / van antes que + y -.', 'Usa paréntesis: (a + b) / 2.'), X('Sale 3.5 y querías 3', '/ deja decimales.', 'Usa TRUNC(a / b).')], 'operaciones'),

    C('leer', 'Pedir datos: Leer', 'Pedir datos al usuario y usarlos en el algoritmo.', [
      S('Leer', ['Leer detiene el algoritmo hasta que el usuario escribe un valor y pulsa Enter; ese valor se guarda en la variable. Antes de Leer, muestra un mensaje para que sepa qué escribir.'],
        E('Definir edad Como Entero\nEscribir "¿Cuántos años tienes?"\nLeer edad\nEscribir "El año que viene tendrás ", edad + 1', 'En el Dojo, el dato se pone en «Datos» (uno por línea).', [20])),
      S('Leer varios datos', ['Leer a, b toma dos datos en el orden de las variables. En el Dojo prepara cada valor en una línea de entrada.'],
        E('Definir a, b Como Entero\nLeer a, b\nEscribir "Suma: ", a + b', '', [4, 6])),
      S('Textos', ['Para leer un nombre, declara la variable como Caracter.'],
        E('Definir nombre Como Caracter\nLeer nombre\nEscribir "Hola, ", nombre', '', ['Ana']))
    ], [W('Leer', 'Espera a que el usuario escriba y lo guarda en la variable.', 'Leer edad'), W('Escribir (antes de Leer)', 'El mensaje que dice qué hay que escribir.', 'Escribir "Precio:"')],
    [X('El usuario no sabe qué escribir', 'No mostraste ningún mensaje antes de Leer.', 'Pon un Escribir explicativo antes.'), X('Se lee un texto en una variable Entero', 'El tipo no coincide con lo que se escribe.', 'Declara Caracter para textos.')], 'leer'),

    C('decisiones', 'Decisiones: Si, SiNo y Segun', 'Hacer que el algoritmo elija qué hacer según una condición.', [
      S('Si … Entonces … FinSi', ['Si la condición es verdadera, se ejecuta lo de dentro; si no, se salta. La condición compara valores: = igual, <> distinto, <, >, <=, >=.'],
        E('Leer edad\nSi edad >= 18 Entonces\n    Escribir "Mayor de edad"\nFinSi', '', [20])),
      S('SiNo', ['SiNo es el camino cuando la condición es falsa. Siempre se ejecuta uno de los dos caminos, nunca los dos.'],
        E('Leer n\nSi n MOD 2 = 0 Entonces\n    Escribir "par"\nSiNo\n    Escribir "impar"\nFinSi', '', [7])),
      S('Varias opciones', ['Para varias opciones, pon un Si dentro del SiNo (anidados). Cada Si necesita su FinSi.'],
        E('Leer nota\nSi nota >= 9 Entonces\n    Escribir "sobresaliente"\nSiNo\n    Si nota >= 5 Entonces\n        Escribir "aprobado"\n    SiNo\n        Escribir "suspendido"\n    FinSi\nFinSi', '', [6])),
      S('Y, O, NO', ['Y: las dos condiciones deben cumplirse. O: basta con una. NO: invierte la condición.'],
        E('Leer edad\nSi edad >= 13 Y edad <= 17 Entonces\n    Escribir "adolescente"\nSiNo\n    Escribir "no adolescente"\nFinSi', '', [15])),
      S('Segun', ['Segun elige entre valores concretos de una variable, como un menú. Separa con comas los valores que comparten una acción. De Otro Modo cubre las demás opciones.'],
        E('Definir opcion Como Entero\nLeer opcion\nSegun opcion Hacer\n    1, 2: Escribir "Jugar"\n    3: Escribir "Salir"\n    De Otro Modo: Escribir "Opción no válida"\nFinSegun', 'Prueba también con 3 y 9.', [2]))
    ], [W('Si … Entonces', 'Empieza una decisión.', 'Si x > 0 Entonces'), W('SiNo', 'El camino si la condición es falsa.', 'SiNo'), W('FinSi', 'Cierra el Si.', 'FinSi'), W('= <> < > <= >=', 'Comparaciones: igual, distinto, menor, mayor, menor o igual, mayor o igual.', 'Si a <> b Entonces'), W('Y / O / NO', 'Unen o invierten condiciones.', 'Si a > 0 Y b > 0 Entonces'), W('Segun … Hacer', 'Elige un caso según el valor de una variable.', 'Segun dia Hacer'), W('De Otro Modo', 'En Segun: cualquier otro valor.', 'De Otro Modo: Escribir "?"'), W('FinSegun', 'Cierra el Segun.', 'FinSegun')],
    [X('«Falta FinSi»', 'Cada Si necesita su FinSi.', 'Cuenta los Si y los FinSi: deben ser los mismos.'), X('Nunca entra en el Si', 'La condición está al revés (< en vez de >).', 'Prueba la condición con un ejemplo a mano.'), X('Entra en los dos casos', 'Pusiste dos Si separados en vez de Si … SiNo.', 'Usa SiNo cuando los casos se excluyen.')], 'decisiones'),

    C('mientras', 'Repetir: Mientras y Repetir…Hasta Que', 'Repetir mientras se cumpla una condición, con contadores y acumuladores.', [
      S('Mientras', ['Mientras la condición sea verdadera, repite lo de dentro. Se comprueba ANTES de cada vuelta: si es falsa desde el principio, no entra nunca.'],
        E('i <- 1\nMientras i <= 5 Hacer\n    Escribir i\n    i <- i + 1\nFinMientras')),
      S('Contador y acumulador', ['Un contador suma 1 en cada vuelta (cuenta cuántas veces). Un acumulador suma valores (va guardando el total). Ambos empiezan en 0 antes del bucle.'],
        E('suma <- 0\nLeer n\nMientras n <> 0 Hacer\n    suma <- suma + n\n    Leer n\nFinMientras\nEscribir "Total: ", suma', 'Lee números hasta que escriban 0.', [5, 3, 2, 0])),
      S('Repetir … Hasta Que', ['Repite y comprueba la condición AL FINAL: siempre se ejecuta al menos una vez. Ojo: termina cuando la condición se CUMPLE (al revés que Mientras).'],
        E('i <- 1\nRepetir\n    Escribir i\n    i <- i + 1\nHasta Que i > 3')),
      S('El bucle infinito', ['Si la condición nunca se vuelve falsa, el bucle no termina. Casi siempre es porque olvidaste cambiar la variable dentro (por ejemplo, el i <- i + 1).'])
    ], [W('Mientras … Hacer', 'Repite mientras la condición sea verdadera.', 'Mientras x < 10 Hacer'), W('FinMientras', 'Cierra el Mientras.', 'FinMientras'), W('Repetir', 'Empieza un bucle que se comprueba al final.', 'Repetir'), W('Hasta Que', 'Termina el Repetir cuando la condición se cumple.', 'Hasta Que n = 0'), W('contador', 'Variable que suma 1 en cada vuelta.', 'c <- c + 1'), W('acumulador', 'Variable que va sumando valores.', 'total <- total + precio')],
    [X('El algoritmo no termina', 'Bucle infinito: la variable de la condición no cambia dentro.', 'Asegúrate de cambiarla en cada vuelta.'), X('El total sale mal', 'El acumulador no empezaba en 0, o se reinicia dentro del bucle.', 'Pon suma <- 0 ANTES del Mientras.')], 'mientras'),

    C('para', 'Repetir contando: Para', 'Repetir un número exacto de veces con Para.', [
      S('Para', ['Para repite contando: la variable empieza en un valor y llega hasta otro, sumando 1 en cada vuelta. Úsalo cuando sabes cuántas veces repetir.'],
        E('Para i <- 1 Hasta 5 Hacer\n    Escribir "Vuelta ", i\nFinPara')),
      S('Con Paso', ['Con Paso cambias cuánto avanza: de 2 en 2, o hacia atrás con Paso -1.'],
        E('Para i <- 10 Hasta 0 Con Paso -2 Hacer\n    Escribir i\nFinPara')),
      S('Tabla de multiplicar y sumas', ['Para se combina con acumuladores: sumar del 1 al n, la tabla de un número…'],
        E('Leer n\nPara i <- 1 Hasta 10 Hacer\n    Escribir n, " x ", i, " = ", n * i\nFinPara', '', [7])),
      S('Bucles dentro de bucles', ['Un Para dentro de otro: por cada vuelta del de fuera, el de dentro hace todas las suyas.'],
        E('Para fila <- 1 Hasta 3 Hacer\n    linea <- ""\n    Para col <- 1 Hasta fila Hacer\n        linea <- linea + "*"\n    FinPara\n    Escribir linea\nFinPara'))
    ], [W('Para … <- … Hasta … Hacer', 'Repite contando desde un valor hasta otro.', 'Para i <- 1 Hasta 10 Hacer'), W('Con Paso', 'Cuánto suma la variable en cada vuelta.', 'Con Paso 2'), W('FinPara', 'Cierra el Para.', 'FinPara')],
    [X('Hace una vuelta de menos o de más', 'Confundiste el inicio o el final (0 o 1, < o <=).', 'Cuenta las vueltas a mano con un caso pequeño.'), X('En el Dojo el Para descendente no entra', 'Sin «Con Paso», el Dojo suma 1. Algunos perfiles de PSeInt pueden deducir un paso negativo.', 'Especifica la dirección: Para i <- 5 Hasta 1 Con Paso -1 Hacer')], 'para'),

    C('arreglos', 'Arreglos (Dimension)', 'Guardar muchos datos en una sola variable y recorrerlos.', [
      S('Qué es un arreglo', ['Un arreglo es una fila de cajas con un solo nombre. Con Dimension dices cuántas cajas tiene. Cada caja se usa con su posición entre corchetes. Aquí la primera posición es 1; en PSeInt la base depende del perfil.'],
        E('Dimension notas[3]\nnotas[1] <- 7\nnotas[2] <- 9\nnotas[3] <- 5\nEscribir notas[2]')),
      S('Recorrer con Para', ['Para leer, mostrar o sumar todas las posiciones se usa un Para de 1 hasta el tamaño.'],
        E('Dimension a[4]\nsuma <- 0\nPara i <- 1 Hasta 4 Hacer\n    Leer a[i]\n    suma <- suma + a[i]\nFinPara\nEscribir "Suma: ", suma', '', [3, 8, 1, 4])),
      S('Buscar el mayor', ['Se supone que el primero es el mayor y se compara con los demás.'],
        E('Dimension a[5]\nPara i <- 1 Hasta 5 Hacer\n    Leer a[i]\nFinPara\nmayor <- a[1]\nPara i <- 2 Hasta 5 Hacer\n    Si a[i] > mayor Entonces\n        mayor <- a[i]\n    FinSi\nFinPara\nEscribir "Mayor: ", mayor', '', [4, 9, 2, 7, 5])),
      S('Matrices (dos dimensiones)', ['Una matriz es una tabla: filas y columnas. Dimension m[2,3] crea 2 filas de 3 columnas, y m[fila, columna] es una casilla. Se recorre con un Para dentro de otro.'],
        E('Dimension m[2,3]\nPara f <- 1 Hasta 2 Hacer\n    Para c <- 1 Hasta 3 Hacer\n        m[f,c] <- f * c\n        Escribir m[f,c], " " Sin Saltar\n    FinPara\n    Escribir ""\nFinPara')),
      S('Sumar cada fila', 'Reinicia el acumulador al empezar cada fila. Tras el ciclo interior, el acumulador contiene el total de una sola fila.',
        E('Definir m, fila, columna, suma Como Entero\nDimension m[2,3]\nPara fila <- 1 Hasta 2 Hacer\n    suma <- 0\n    Para columna <- 1 Hasta 3 Hacer\n        Leer m[fila,columna]\n        suma <- suma + m[fila,columna]\n    FinPara\n    Escribir "Fila ", fila, ": ", suma\nFinPara', '', [1, 2, 3, 4, 5, 6])),
      S('Matriz + Leer + Si: el ejercicio típico de clase', ['Se juntan tres cosas que ya sabes: dos Para recorren la matriz (i las filas, j las columnas), Leer guarda cada número en su casilla matriz[i,j] y un Si decide qué mostrar. El entero es par cuando MOD 2 da 0; cualquier otro resto indica que es impar.', 'El orden de cada vuelta es pedir el dato, guardarlo en matriz[i,j], evaluar la condición y mostrar el resultado. Escribe Entonces al final de la cabecera para que sea más fácil llevar el ejemplo a otro perfil.'],
        E('Algoritmo ParesEImpares\n    Definir matriz Como Entero\n    Definir i, j Como Entero\n    Dimension matriz[2,2]\n    Para i <- 1 Hasta 2 Hacer\n        Para j <- 1 Hasta 2 Hacer\n            Escribir "Ingrese un número:"\n            Leer matriz[i,j]\n            Si matriz[i,j] MOD 2 = 0 Entonces\n                Escribir matriz[i,j], " es par"\n            SiNo\n                Escribir matriz[i,j], " es impar"\n            FinSi\n        FinPara\n    FinPara\nFinAlgoritmo', 'Pruébalo con «Ver paso a paso»: verás cómo i y j cambian y en qué casilla cae cada número.', [4, 7, 10, 3])),
      S('Cómo te evalúan (rúbrica de 5 puntos)', ['1) Declaración y dimensionamiento: Definir las variables y Dimension con el tamaño correcto (matriz[2,2]). 2) Uso correcto de ciclos: dos Para, uno para las filas (i) y otro dentro para las columnas (j). 3) Almacenamiento de datos: Leer matriz[i,j] guarda cada dato en su casilla. 4) Uso correcto de condicionales: Si … SiNo solo cuando el ejercicio pide decidir algo. 5) Resultado y funcionamiento: el programa hace lo que pide el enunciado.', 'Los ejercicios de abajo se corrigen solos con esta misma rúbrica: te dicen qué punto cumples y cuál te falta.']),
      S('Para Cada', ['En los perfiles que admiten Para Cada, puedes recorrer un arreglo sin contar posiciones. El Dojo también admite el recorrido de una matriz fila por fila.', 'Usa un Para con índice cuando necesites la posición de una casilla o cuando el perfil de tu curso pida la sintaxis habitual con índices.'],
        E('Dimension a[4]\na[1] <- 3\na[2] <- 8\na[3] <- 1\na[4] <- 4\nsuma <- 0\nPara Cada x de a Hacer\n    suma <- suma + x\nFinPara\nEscribir "Suma: ", suma')),
      S('Buscar una posición', 'La búsqueda lineal compara cada posición con el dato buscado. El 0 señala ausencia en este ejemplo porque las posiciones válidas empiezan en 1.',
        E('Definir datos, i, pos, buscado Como Entero\nDimension datos[3]\nLeer datos[1], datos[2], datos[3], buscado\npos <- 0\nPara i <- 1 Hasta 3 Hacer\n    Si datos[i] = buscado Y pos = 0 Entonces\n        pos <- i\n    FinSi\nFinPara\nEscribir "Primera posición (0 si falta): ", pos', '', [8, 5, 5, 5])),
      S('Ordenar por selección', 'En cada vuelta selecciona la posición del menor valor de la parte pendiente. Usa una variable auxiliar para intercambiarlo con el primer dato de esa parte.',
        E('Definir datos, i, j, menor, aux Como Entero\nDimension datos[4]\nLeer datos[1], datos[2], datos[3], datos[4]\nPara i <- 1 Hasta 3 Hacer\n    menor <- i\n    Para j <- i + 1 Hasta 4 Hacer\n        Si datos[j] < datos[menor] Entonces\n            menor <- j\n        FinSi\n    FinPara\n    aux <- datos[i]\n    datos[i] <- datos[menor]\n    datos[menor] <- aux\nFinPara\nPara i <- 1 Hasta 4 Hacer\n    Escribir datos[i]\nFinPara', 'Prueba también con números repetidos y negativos.', [8, -2, 5, 5]))
    ], [W('Dimension nombre[n]', 'Crea un arreglo de n posiciones.', 'Dimension edades[10]'), W('Dimension m[f,c]', 'Crea una matriz de f filas y c columnas.', 'Dimension tabla[3,4]'), W('Para Cada x de a Hacer', 'Recorre las casillas en perfiles que admiten esta sintaxis.', 'Para Cada n de notas Hacer'), W('nombre[i]', 'La casilla en la posición i.', 'edades[1] <- 20'), W('índice', 'El número de posición dentro del arreglo.', 'a[i]')],
    [X('«Índice fuera de rango»', 'Usaste una posición que no existe.', 'Con base 1, recorre de 1 a n.'), X('Se usa el arreglo sin Dimension', 'Hay que crearlo antes.', 'Pon Dimension al principio.')], 'arreglos'),

    C('funciones', 'Funciones y SubProcesos', 'Partir el algoritmo en funciones que reciben datos y devuelven resultados.', [
      S('Función que devuelve un valor', ['Una función es un algoritmo pequeño con nombre que puedes usar muchas veces. Se escribe FUERA del Algoritmo, antes. La variable de antes del <- es la que se devuelve.'],
        E('Funcion r <- doble(n)\n    r <- n * 2\nFinFuncion\n\nAlgoritmo principal\n    Escribir doble(5)\n    Escribir doble(21)\nFinAlgoritmo')),
      S('Parámetros', ['Los datos que recibe van entre paréntesis, separados por comas. Al llamarla, pones los valores en el mismo orden.'],
        E('Funcion m <- mayor(a, b)\n    Si a > b Entonces\n        m <- a\n    SiNo\n        m <- b\n    FinSi\nFinFuncion\n\nAlgoritmo principal\n    Escribir mayor(4, 9)\nFinAlgoritmo')),
      S('SubProceso sin valor de retorno', ['Un SubProceso declarado sin variable de retorno realiza una acción, por ejemplo mostrar un saludo. También puedes declarar un SubProceso con variable de retorno.'],
        E('SubProceso saludar(nombre)\n    Escribir "Hola, ", nombre\nFinSubProceso\n\nAlgoritmo principal\n    saludar("Ana")\n    saludar("Leo")\nFinAlgoritmo')),
      S('Parámetros por referencia', 'Un parámetro escalar por referencia permite actualizar la variable del algoritmo que hizo la llamada. Pasa una variable como argumento para que haya dónde guardar el cambio.',
        E('Funcion suma <- Actualizar(total Por Referencia, cantidad)\n    total <- total + cantidad\n    suma <- total\nFinFuncion\n\nAlgoritmo Principal\n    Definir acumulado, nuevo Como Entero\n    acumulado <- 4\n    nuevo <- Actualizar(acumulado, 3)\n    Escribir nuevo, " / ", acumulado\nFinAlgoritmo'))
    ], [W('Funcion r <- nombre(parámetros)', 'Declara una función; r es lo que devuelve.', 'Funcion s <- suma(a, b)'), W('FinFuncion', 'Cierra la función.', 'FinFuncion'), W('SubProceso / FinSubProceso', 'Declara y cierra un subproceso.', 'SubProceso mostrar(x)'), W('Por Referencia', 'Permite modificar el dato original desde una función o subproceso.', 'SubProceso sumarUno(n Por Referencia)'), W('parámetro', 'Dato que recibe la función.', 'doble(n): n es el parámetro'), W('llamar', 'Usar la función escribiendo su nombre y los valores.', 'Escribir doble(3)')],
    [X('La función no devuelve nada', 'No asignaste valor a la variable de retorno.', 'Dentro, haz r <- … antes de FinFuncion.'), X('La función está dentro del Algoritmo', 'Las funciones van fuera, antes del Algoritmo.', 'Muévela arriba.')], 'funciones'),

    C('texto', 'Trabajar con texto', 'Medir, cortar, unir y transformar textos.', [
      S('Longitud y Subcadena', ['Longitud(s) cuenta los caracteres. Subcadena(s, desde, hasta) incluye las dos posiciones del trozo. Estos ejemplos usan índices desde 1, como el Dojo.'],
        E('s <- "programar"\nEscribir Longitud(s)\nEscribir Subcadena(s, 1, 3)')),
      S('Mayúsculas, minúsculas y unir', ['Mayusculas(s) y Minusculas(s) devuelven el texto transformado. Concatenar(a, b) une dos textos; la sintaxis flexible también puede admitir a + b.'],
        E('s <- "Hola"\nEscribir Mayusculas(s)\nEscribir Minusculas(s)\nEscribir Concatenar(s, " mundo")')),
      S('Recorrer letra a letra', ['Con un Para de 1 a Longitud(s) y Subcadena(s, i, i) obtienes cada letra.'],
        E('Leer s\nvocales <- 0\nPara i <- 1 Hasta Longitud(s) Hacer\n    l <- Subcadena(s, i, i)\n    Si l = "a" O l = "e" O l = "i" O l = "o" O l = "u" Entonces\n        vocales <- vocales + 1\n    FinSi\nFinPara\nEscribir "Vocales: ", vocales', '', ['murcielago'])),
      S('Números y textos', ['ConvertirANumero("7") pasa un texto a número; ConvertirATexto(7) hace lo contrario.'],
        E('Escribir ConvertirANumero("7") + 1\nEscribir Concatenar(ConvertirATexto(5), "0")'))
    ], [W('Longitud(s)', 'Número de caracteres de un texto.', 'Longitud("hola") (da 4)'), W('Subcadena(s, i, j)', 'Trozo del texto de la posición i a la j.', 'Subcadena("hola", 2, 3) (da "ol")'), W('Mayusculas(s) / Minusculas(s)', 'Pasa a mayúsculas o minúsculas.', 'Mayusculas("hola")'), W('Concatenar(a, b)', 'Une dos textos.', 'Concatenar("ho", "la")'), W('ConvertirANumero / ConvertirATexto', 'Convierte entre texto y número.', 'ConvertirANumero("12")')],
    [X('Subcadena saca otra cosa', 'Las posiciones empiezan en 1, no en 0.', 'La primera letra es Subcadena(s, 1, 1).'), X('No coincide una comparación de letras', 'Mayúsculas y minúsculas son distintas: "A" no es "a".', 'Pasa todo a minúsculas antes de comparar.')], 'texto'),

    C('errores', 'Errores típicos y chuleta para el examen', 'Saber leer los errores de PSeInt y repasar todo de un vistazo.', [
      S('Cómo leer un error', ['PSeInt marca la línea y explica el problema. Ve a esa línea (y a la anterior: a veces el error empieza antes). Los más comunes: falta un FinSi/FinMientras/FinPara, comillas sin cerrar, variable sin valor y Entonces o Hacer olvidados.']),
      S('Antes de entregar', ['1) Cada bloque cerrado (Si/FinSi, Mientras/FinMientras, Para/FinPara). 2) Mensajes antes de cada Leer. 3) Variables declaradas con Definir. 4) Prueba el algoritmo a mano con un ejemplo pequeño: ¿da lo que debe?'])
    ], [], [X('Falta Entonces', 'Todo Si lleva Entonces.', 'Si x > 0 Entonces'), X('Falta Hacer', 'Mientras y Para llevan Hacer.', 'Mientras i <= 5 Hacer'), X('= en vez de <- al asignar', 'PSeInt acepta los dos, pero en la evaluación usa <-.', 'x <- 5')], null)
  ],
  chuleta: [['Mostrar', 'Escribir "texto", variable'], ['Pedir un dato', 'Leer variable'], ['Declarar', 'Definir x Como Entero'], ['Guardar un valor', 'x <- 5'], ['Decidir', 'Si cond Entonces … SiNo … FinSi'], ['Elegir entre casos', 'Segun x Hacer 1: … De Otro Modo: … FinSegun'], ['Repetir mientras', 'Mientras cond Hacer … FinMientras'], ['Repetir al menos una vez', 'Repetir … Hasta Que cond'], ['Repetir n veces', 'Para i <- 1 Hasta n Hacer … FinPara'], ['Contar hacia atrás', 'Para i <- n Hasta 1 Con Paso -1 Hacer … FinPara'], ['Arreglo', 'Dimension a[n]   (posiciones 1..n)  ·  m[f,c]'], ['Recorrer un arreglo', 'Para Cada x de a Hacer … FinPara'], ['Limpiar la pantalla', 'Borrar Pantalla   ·   Esperar Tecla'], ['Resto / parte entera', 'a MOD b   ·   TRUNC(a / b)'], ['Función', 'Funcion r <- nombre(p) … FinFuncion'], ['Texto', 'Longitud(s) · Subcadena(s, i, j) · Mayusculas(s)'], ['Comentario', '// nota']]
};

/* ═══════════════════════════ Python ═══════════════════════════ */
const py = {
  lang: 'py', nombre: 'Python',
  intro: 'Python es uno de los lenguajes más usados del mundo: en inteligencia artificial, ciencia de datos, automatizar tareas y la web. Se lee casi como inglés y no lleva llaves ni puntos y coma: los bloques se marcan con la sangría (los espacios al principio de la línea).',
  capitulos: [
    C('empezar', 'Qué es Python y tu primer programa', 'Escribir y ejecutar un programa en Python y entender la sangría.', [
      S('Tu primer programa', ['En Python no hace falta ninguna estructura alrededor: un programa puede ser una sola línea. print muestra lo que le pongas entre paréntesis.'],
        E('print("Hola, mundo")')),
      S('Cómo se ejecuta', ['En tu PC: instala Python (python.org), guarda el archivo como programa.py y ejecútalo con python programa.py, o con el botón ▶ de VS Code. En el Dojo: «Ejecutar».']),
      S('La sangría', ['Python usa la sangría para saber qué va dentro de un if, un bucle o una función: 4 espacios. Si la sangría está mal, el programa da error. Es la regla más importante de Python.'],
        E('edad = 20\nif edad >= 18:\n    print("dentro del if")\nprint("fuera del if")', 'La línea con 4 espacios pertenece al if.')),
      S('Comentarios', ['Un comentario empieza con #. Python lo ignora.'],
        E('# esto es un comentario\nprint("Hola")  # y esto también'))
    ], [W('print()', 'Muestra en pantalla.', 'print("Hola")'), W('#', 'Comentario.', '# calcula el total'), W('sangría', '4 espacios al principio de la línea: marcan lo que va dentro de un bloque.', '    print(x)'), W(':', 'Los dos puntos abren un bloque (if, for, while, def).', 'if x > 0:')],
    [X('IndentationError', 'La sangría está mal: faltan o sobran espacios.', 'Usa siempre 4 espacios dentro de cada bloque.'), X('SyntaxError', 'Algo mal escrito: un paréntesis o unas comillas sin cerrar, o faltan los dos puntos.', 'Mira la línea que marca y la anterior.')], 'salida'),

    C('mostrar', 'Mostrar en pantalla: print', 'Mostrar textos y valores, juntos o en líneas separadas.', [
      S('print', ['Cada print muestra una línea. Entre comillas va el texto; sin comillas, Python calcula.'],
        E('print("3 + 4")\nprint(3 + 4)')),
      S('Varias cosas con comas', ['Si separas con comas, print pone un espacio entre cada cosa.'],
        E('print("Tengo", 3, "gatos")')),
      S('end y sep', ['end="" cambia lo que se pone al final (por defecto, un salto de línea). sep cambia el separador entre las cosas.'],
        E('print("Hola ", end="")\nprint("Ana")\nprint(1, 2, 3, sep="-")')),
      S('f-strings', ['Una f delante de las comillas permite meter variables entre llaves dentro del texto. Es la forma más cómoda.'],
        E('nombre = "Ana"\nedad = 20\nprint(f"{nombre} tiene {edad} años")'))
    ], [W('print(…)', 'Muestra y baja de línea.', 'print("Total:", total)'), W('end=""', 'Que print no baje de línea.', 'print("a", end="")'), W('sep="…"', 'Separador entre las cosas.', 'print(a, b, sep=", ")'), W('f"…{x}…"', 'Texto con variables dentro (f-string).', 'f"Hola {nombre}"')],
    [X('NameError al mostrar', 'Escribiste un texto sin comillas y Python lo tomó como variable.', 'print("hola"), no print(hola).'), X('Sale la variable entre llaves', 'Olvidaste la f delante de las comillas.', 'f"{x}" en vez de "{x}".')], 'salida'),

    C('variables', 'Variables y tipos', 'Guardar datos y conocer los tipos int, float, str y bool.', [
      S('Variables', ['Una variable se crea al darle valor con =. No hace falta declararla antes. Si le das otro valor, el anterior se pierde.'],
        E('edad = 20\nedad = 21\nprint(edad)')),
      S('Tipos', ['int: enteros (7). float: con decimales (7.5). str: textos ("Ana"). bool: True o False. type(x) te dice el tipo.'],
        E('print(type(7), type(7.5), type("Ana"), type(True))')),
      S('Cambiar usando el valor anterior', ['x = x + 1, o su atajo x += 1. También existen -=, *=, /=.'],
        E('puntos = 10\npuntos += 5\nprint(puntos)')),
      S('Nombres', ['Letras, números y guion bajo; sin espacios; no pueden empezar por número. La costumbre en Python es minúsculas con guion bajo: precio_final.'])
    ], [W('=', 'Asignación: guarda un valor en una variable.', 'x = 5'), W('int / float / str / bool', 'Los tipos básicos: entero, decimal, texto y lógico.', 'n = 3  # int'), W('True / False', 'Los dos valores lógicos (con mayúscula).', 'listo = False'), W('type(x)', 'Dice el tipo de un valor.', 'type(3.5)'), W('+= -= *=', 'Atajos para cambiar una variable usando su valor.', 'total += precio')],
    [X('NameError: name … is not defined', 'Usaste una variable antes de crearla o la escribiste distinto.', 'Revisa el nombre exacto (mayúsculas incluidas).'), X('true con minúscula', 'En Python es True y False, con mayúscula.', 'listo = True')], 'variables'),

    C('operaciones', 'Operaciones', 'Calcular con +, -, *, /, //, %, ** y funciones como round o abs.', [
      S('Operadores', ['+ - * como siempre. / devuelve un float. // redondea el cociente hacia abajo, por eso -7 // 2 da -4. % da el resto. ** es la potencia. Multiplicación y división van antes que suma y resta.'],
        E('print(7 / 2)\nprint(7 // 2, -7 // 2)\nprint(7 % 2)\nprint(2 ** 3)\nprint(2 + 3 * 4)')),
      S('Funciones útiles', ['round(x, n) redondea a n decimales; abs(x) es el valor absoluto; max y min dan el mayor y el menor.'],
        E('print(round(3.14159, 2))\nprint(abs(-5))\nprint(max(3, 9, 4), min(3, 9, 4))')),
      S('Texto y números', ['Con textos, + une y * repite. Pero no puedes sumar un texto con un número: hay que convertir con str().'],
        E('print("ja" * 3)\nprint("Tengo " + str(5) + " años")'))
    ], [W('/', 'División que devuelve un float.', '7 / 2 (da 3.5)'), W('//', 'División hacia abajo.', '-7 // 2 (da -4)'), W('%', 'Resto.', '17 % 5 (da 2)'), W('**', 'Potencia.', '2 ** 10'), W('round(x, n)', 'Redondea a n decimales.', 'round(2.567, 1)'), W('abs / max / min', 'Valor absoluto, mayor y menor.', 'max(a, b)'), W('str(x)', 'Convierte a texto.', 'str(5)')],
    [X('TypeError: can only concatenate str (not "int") to str', 'Intentaste sumar texto y número.', 'Convierte: "Edad: " + str(edad), o usa una f-string.'), X('Sale 3.0 en vez de 3', '/ siempre da float.', 'Usa // para división entera.')], 'operaciones'),

    C('leer', 'Pedir datos: input', 'Leer lo que escribe el usuario y convertirlo a número.', [
      S('input', ['input("mensaje") muestra el mensaje y espera a que el usuario escriba. SIEMPRE devuelve texto (str).'],
        E('nombre = input("¿Cómo te llamas? ")\nprint("Hola,", nombre)', '', ['Ana'])),
      S('Convertir a número', ['Para hacer cuentas, convierte: int(input()) para enteros y float(input()) para decimales.'],
        E('edad = int(input("Edad: "))\nprint("En 10 años tendrás", edad + 10)', '', [20])),
      S('Leer varios', ['Un input por dato, cada uno en su variable.'],
        E('a = int(input())\nb = int(input())\nprint("Suma:", a + b)', '', [4, 6]))
    ], [W('input("…")', 'Pide un dato; devuelve texto.', 'x = input("Dato: ")'), W('int(…)', 'Convierte a entero.', 'int("12")'), W('float(…)', 'Convierte a decimal.', 'float("2.5")')],
    [X('Suma "4" + "6" y sale 46', 'input devuelve texto: se unieron como textos.', 'Convierte con int(input()).'), X('ValueError: invalid literal for int()', 'El usuario escribió algo que no es un número.', 'Escribe un número, o usa float si lleva decimales.')], 'leer'),

    C('decisiones', 'Decisiones: if, elif, else', 'Elegir qué hacer con if, elif y else, y combinar condiciones.', [
      S('if y else', ['if condición: y debajo, con sangría, lo que se hace si se cumple. else: es el otro camino. Comparaciones: == igual, != distinto, <, >, <=, >=.'],
        E('n = int(input())\nif n % 2 == 0:\n    print("par")\nelse:\n    print("impar")', '', [7])),
      S('elif', ['elif («else if») encadena varias condiciones: se ejecuta solo la primera que se cumpla.'],
        E('nota = int(input())\nif nota >= 9:\n    print("sobresaliente")\nelif nota >= 5:\n    print("aprobado")\nelse:\n    print("suspendido")', '', [6])),
      S('and, or, not', ['and: las dos. or: alguna. not: lo contrario.'],
        E('edad = 15\nif edad >= 13 and edad <= 17:\n    print("adolescente")'))
    ], [W('if …:', 'Empieza una decisión.', 'if x > 0:'), W('elif …:', 'Otra condición si las anteriores no se cumplieron.', 'elif x == 0:'), W('else:', 'El camino si nada se cumplió.', 'else:'), W('== != < > <= >=', 'Comparaciones (== es comparar; = es asignar).', 'if a == b:'), W('and / or / not', 'Unir o invertir condiciones.', 'if a > 0 and b > 0:')],
    [X('SyntaxError en el if', 'Usaste = (asignar) en vez de == (comparar), o faltan los dos puntos.', 'if x == 5:'), X('IndentationError tras el if', 'Lo de dentro del if necesita 4 espacios.', 'Indenta el bloque.')], 'decisiones'),

    C('mientras', 'Repetir: while', 'Repetir mientras se cumpla una condición; contadores, acumuladores y break.', [
      S('while', ['Repite el bloque mientras la condición sea verdadera. Se comprueba antes de cada vuelta.'],
        E('i = 1\nwhile i <= 5:\n    print(i)\n    i += 1')),
      S('Contador y acumulador', ['Lee números hasta que escriban 0 y súmalos.'],
        E('suma = 0\nn = int(input())\nwhile n != 0:\n    suma += n\n    n = int(input())\nprint("Total:", suma)', '', [5, 3, 2, 0])),
      S('break y continue', ['break sale del bucle en el acto. continue salta a la siguiente vuelta. Un truco común: while True con un break dentro.'],
        E('while True:\n    n = int(input())\n    if n == 0:\n        break\n    print(n * 2)', '', [3, 5, 0]))
    ], [W('while …:', 'Repite mientras la condición sea verdadera.', 'while x < 10:'), W('break', 'Sale del bucle.', 'break'), W('continue', 'Pasa a la siguiente vuelta.', 'continue'), W('while True:', 'Bucle que solo termina con break.', 'while True:')],
    [X('El programa no termina', 'Bucle infinito: no cambias la variable de la condición.', 'Añade i += 1 (o lo que toque) dentro.'), X('El total sale mal', 'El acumulador empieza dentro del bucle.', 'Pon suma = 0 antes del while.')], 'mientras'),

    C('para', 'Repetir contando: for y range', 'Repetir un número de veces con for y range, y recorrer textos y listas.', [
      S('for con range', ['range(n) da los números de 0 a n-1. range(a, b) de a a b-1. range(a, b, paso) con saltos. ¡El final nunca se incluye!'],
        E('for i in range(1, 6):\n    print("Vuelta", i)')),
      S('Hacia atrás y de 2 en 2', ['Con un paso negativo cuentas hacia atrás.'],
        E('for i in range(10, -1, -2):\n    print(i)')),
      S('Recorrer un texto o una lista', ['for también recorre cada letra de un texto o cada elemento de una lista, sin range.'],
        E('for letra in "hola":\n    print(letra)')),
      S('Anidados', ['Un for dentro de otro.'],
        E('for fila in range(1, 4):\n    print("*" * fila)'))
    ], [W('for x in …:', 'Repite una vez por cada elemento.', 'for i in range(5):'), W('range(a, b, paso)', 'Números de a hasta b-1, saltando de paso en paso.', 'range(0, 10, 2)'), W('in', 'Recorre una secuencia (en for) o pregunta si algo está dentro.', '"a" in "casa"')],
    [X('Le falta la última vuelta', 'range no incluye el final.', 'Para llegar a n usa range(1, n + 1).'), X('No hace nada hacia atrás', 'range(5, 1) está vacío.', 'Usa paso negativo: range(5, 0, -1).')], 'para'),

    C('arreglos', 'Listas', 'Guardar muchos datos en una lista, recorrerla y usar sus métodos.', [
      S('Crear y usar', ['Una lista va entre corchetes. Las posiciones empiezan en 0. Con [-1] tomas el último.'],
        E('notas = [7, 9, 5]\nprint(notas[0])\nprint(notas[-1])\nprint(len(notas))')),
      S('Añadir y recorrer', ['append añade al final. Con for recorres todos los elementos.'],
        E('a = []\nfor i in range(4):\n    a.append(int(input()))\nprint("Suma:", sum(a))\nprint("Mayor:", max(a))', '', [3, 8, 1, 4])),
      S('Métodos y funciones útiles', ['sum, max, min, len, sorted (ordena), y métodos como append, remove o sort.'],
        E('a = [3, 1, 2]\na.append(9)\nprint(sorted(a))\nfor i, x in enumerate(a):\n    print(i, x)'))
    ], [W('[ … ]', 'Una lista.', 'colores = ["rojo", "azul"]'), W('lista[i]', 'El elemento en la posición i (desde 0).', 'colores[0]'), W('len(lista)', 'Cuántos elementos tiene.', 'len(colores)'), W('.append(x)', 'Añade x al final.', 'colores.append("verde")'), W('sum / max / min / sorted', 'Suma, mayor, menor y lista ordenada.', 'sorted(notas)'), W('enumerate', 'Recorre con la posición y el valor.', 'for i, x in enumerate(a):')],
    [X('IndexError: list index out of range', 'Pediste una posición que no existe.', 'Las posiciones van de 0 a len(a) - 1.'), X('Se salta el primero', 'Empezaste en 1 en vez de 0.', 'La primera posición es la 0.')], 'arreglos'),

    C('funciones', 'Funciones: def y return', 'Crear funciones con parámetros que devuelven resultados.', [
      S('def y return', ['def nombre(parámetros): define una función. return devuelve el resultado y termina la función.'],
        E('def doble(n):\n    return n * 2\n\nprint(doble(5))\nprint(doble(21))')),
      S('Varios parámetros y valores por defecto', ['Los parámetros van separados por comas; uno puede tener un valor por defecto.'],
        E('def saludo(nombre, saludo="Hola"):\n    return saludo + ", " + nombre\n\nprint(saludo("Ana"))\nprint(saludo("Leo", "Buenas"))')),
      S('return no es print', ['print solo muestra; return entrega el valor para usarlo después (sumarlo, guardarlo…). Una función sin return devuelve None.'],
        E('def area(b, h):\n    return b * h\n\ntotal = area(3, 4) + area(2, 5)\nprint(total)'))
    ], [W('def nombre(…):', 'Define una función.', 'def suma(a, b):'), W('return', 'Devuelve un valor y termina la función.', 'return a + b'), W('parámetro', 'Dato que recibe la función.', 'def f(x): x es el parámetro'), W('None', 'Lo que devuelve una función sin return.', 'print(f()) puede mostrar None')],
    [X('Sale None', 'La función usa print en vez de return.', 'Cambia print(x) por return x.'), X('NameError al llamar', 'Llamaste a la función antes de definirla.', 'Define la función arriba del todo.')], 'funciones'),

    C('texto', 'Trabajar con texto (str)', 'Medir, cortar, buscar y transformar textos.', [
      S('len y posiciones', ['len(s) da la longitud. s[0] es la primera letra; s[-1] la última. s[a:b] corta de a a b-1.'],
        E('s = "programar"\nprint(len(s))\nprint(s[0], s[-1])\nprint(s[0:3])\nprint(s[::-1])', 's[::-1] da el texto al revés.')),
      S('Métodos', ['upper, lower, replace, split, find, count… se escriben con punto detrás del texto.'],
        E('s = "Hola Mundo"\nprint(s.upper())\nprint(s.replace("o", "0"))\nprint(s.split())\nprint(s.count("o"))')),
      S('Recorrer letra a letra', ['Con for letra in s: recorres el texto letra por letra, sin necesidad de posiciones.'],
        E('s = input()\nvocales = 0\nfor l in s:\n    if l in "aeiou":\n        vocales += 1\nprint("Vocales:", vocales)', '', ['murcielago']))
    ], [W('len(s)', 'Longitud del texto.', 'len("hola")'), W('s[i] / s[a:b]', 'Una letra o un trozo (desde 0; el final no se incluye).', 's[1:3]'), W('.upper() / .lower()', 'Mayúsculas / minúsculas.', 's.upper()'), W('.replace(a, b)', 'Cambia a por b.', 's.replace(" ", "")'), W('.split()', 'Parte el texto en una lista de palabras.', '"a b".split()'), W('in', '¿Está dentro?', '"o" in s')],
    [X('TypeError: str object does not support item assignment', 'Los textos no se pueden cambiar letra a letra.', 'Crea un texto nuevo: s = s.replace(…).'), X('El corte no incluye la última letra', 's[a:b] llega hasta b-1.', 'Usa s[a:b+1].')], 'texto'),

    C('errores', 'Errores típicos y chuleta para el examen', 'Leer los errores de Python y repasar todo de un vistazo.', [
      S('Cómo leer un error', ['Python muestra «Traceback» y al final el tipo de error y la línea. Lo importante es la ÚLTIMA línea: NameError (nombre que no existe), TypeError (tipos que no encajan), IndentationError (sangría), SyntaxError (algo mal escrito), ValueError (valor que no se puede convertir), IndexError (posición que no existe).']),
      S('Antes de entregar', ['1) Sangría de 4 espacios en cada bloque. 2) Dos puntos al final de if, elif, else, for, while y def. 3) int() o float() en cada input que sea número. 4) == para comparar, = para asignar.'])
    ], [], [X('Olvidar los dos puntos', 'if, for, while, def y else terminan en :', 'if x > 0:'), X('Mezclar tabulador y espacios', 'Python se lía con la sangría.', 'Usa siempre 4 espacios.'), X('input sin convertir', 'input devuelve texto.', 'int(input())')], null)
  ],
  chuleta: [['Mostrar', 'print("texto", variable)  ·  print(f"{x}")'], ['Pedir un número', 'n = int(input("Mensaje: "))'], ['Guardar', 'x = 5   ·   x += 1'], ['Decidir', 'if …: / elif …: / else:'], ['Comparar', '==  !=  <  >  <=  >='], ['Unir condiciones', 'and  or  not'], ['Repetir mientras', 'while cond:'], ['Repetir n veces', 'for i in range(n):   (0 … n-1)'], ['Lista', 'a = [1, 2]  ·  a.append(3)  ·  a[0]  ·  len(a)'], ['División', '/ decimales  ·  // entera  ·  % resto  ·  ** potencia'], ['Función', 'def f(x):\n    return x * 2'], ['Texto', 'len(s) · s[0] · s[1:3] · s.upper() · s[::-1]'], ['Comentario', '# nota']]
};

/* ═══════════════════════════ C++ ═══════════════════════════ */
const cpp = {
  lang: 'cpp', nombre: 'C++',
  intro: 'C++ es un lenguaje rápido y potente: se usa en videojuegos, motores gráficos, sistemas y competiciones de programación. Es más estricto que Python: cada variable tiene un tipo que se declara, las instrucciones terminan en punto y coma y los bloques van entre llaves { }.',
  capitulos: [
    C('empezar', 'Qué es C++ y tu primer programa', 'Entender la estructura mínima de un programa en C++ y cómo se compila.', [
      S('La estructura mínima', ['Un programa de consola inicia su código principal en main. #include <iostream> declara las herramientas de entrada y salida. Puedes escribir std::cout o traer los nombres de std con using namespace std;. return 0; indica que el programa terminó correctamente.'],
        E('#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hola, mundo" << endl;\n    return 0;\n}')),
      S('Cómo se ejecuta', ['C++ se COMPILA: un programa como g++ traduce tu código a un ejecutable. En el Dojo puedes usar «Ejecutar» para interpretar los ejemplos y seguirlos paso a paso.', 'Cuando un ejemplo trae solo el cuerpo de main, el Dojo lo envuelve para ejecutarlo. Si lo llevas a un compilador, escribe el programa completo con sus cabeceras.']),
      S('Punto y coma, llaves y comentarios', ['Cada instrucción termina en ;. Las llaves { } agrupan instrucciones en bloques. Los comentarios empiezan con // (una línea) o van entre /* y */ (varias).'],
        E('// comentario de una línea\ncout << "Uno" << endl; /* comentario */\ncout << "Dos" << endl;'))
    ], [W('#include <iostream>', 'Trae cout y cin (mostrar y leer).', '#include <iostream>'), W('using namespace std;', 'Permite escribir cout en vez de std::cout.', 'using namespace std;'), W('int main() { … }', 'La función principal: el programa empieza aquí.', 'int main() {'), W('return 0;', 'Termina main indicando que todo fue bien.', 'return 0;'), W(';', 'Fin de cada instrucción.', 'int x = 5;'), W('{ }', 'Abren y cierran un bloque.', 'if (x > 0) { … }'), W('// y /* */', 'Comentarios.', '// nota')],
    [X('expected \';\' before …', 'Falta un punto y coma en la línea anterior.', 'Termina cada instrucción con ;.'), X('cout was not declared', 'Falta #include <iostream> o using namespace std;.', 'Pon las dos líneas al principio.')], 'salida'),

    C('mostrar', 'Mostrar en pantalla: cout', 'Mostrar textos y valores con cout, << y endl.', [
      S('cout y <<', ['cout es la pantalla y << «manda» cosas hacia ella. Puedes encadenar varios <<. endl baja de línea.'],
        E('cout << "Primera línea" << endl;\ncout << "Segunda línea" << endl;')),
      S('Texto o cuenta', ['Entre comillas, texto literal; sin comillas, se calcula.'],
        E('cout << "3 + 4" << endl;\ncout << 3 + 4 << endl;')),
      S('Varias cosas en una línea', ['C++ no pone espacios: los pones tú dentro de las comillas. Sin endl, lo siguiente sigue en la misma línea.'],
        E('cout << "Tengo " << 3 << " gatos" << endl;\ncout << "Hola ";\ncout << "Ana" << endl;')),
      S('Decimales', ['Para fijar cuántos decimales se muestran: fixed y setprecision(n), con #include <iomanip>.'],
        E('#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    cout << fixed << setprecision(2) << 3.14159 << endl;\n    return 0;\n}'))
    ], [W('cout', 'La salida por pantalla.', 'cout << "Hola";'), W('<<', 'Manda un valor a cout.', 'cout << x << endl;'), W('endl', 'Salto de línea (también vale "\\n").', 'cout << "a" << endl;'), W('fixed << setprecision(n)', 'Muestra n decimales (necesita <iomanip>).', 'cout << fixed << setprecision(1) << x;')],
    [X('Sale todo pegado', 'C++ no pone espacios ni saltos solo.', 'Pon espacios en las comillas y endl al final.'), X('Error con las comillas', 'Las comillas simples son para un solo carácter.', 'Texto con comillas dobles: "hola".')], 'salida'),

    C('variables', 'Variables y tipos', 'Declarar variables con su tipo: int, double, string, bool, char.', [
      S('Declarar', ['En C++ cada variable se declara con su tipo antes de usarla: int (enteros), double (decimales), string (textos), bool (true/false), char (un solo carácter).'],
        E('int edad = 20;\ndouble altura = 1.65;\nstring nombre = "Ana";\nbool listo = true;\ncout << nombre << " tiene " << edad << " años y mide " << altura << endl;')),
      S('Cambiar el valor', ['= asigna. Los atajos += -= *= /= y ++ (sumar 1) y -- (restar 1) son muy usados.'],
        E('int puntos = 10;\npuntos += 5;\npuntos++;\ncout << puntos << endl;')),
      S('Varias del mismo tipo', ['Puedes declarar varias en una línea, separadas por comas.'],
        E('int a = 3, b = 4;\ncout << a + b << endl;'))
    ], [W('int', 'Tipo entero.', 'int n = 5;'), W('double', 'Tipo con decimales.', 'double precio = 9.99;'), W('string', 'Tipo texto.', 'string s = "hola";'), W('bool', 'Verdadero (true) o falso (false).', 'bool ok = false;'), W('char', 'Un solo carácter, entre comillas simples.', "char letra = 'a';"), W('++ / --', 'Suma o resta 1.', 'i++;'), W('+= -= *= /=', 'Atajos para cambiar una variable.', 'total += precio;')],
    [X('was not declared in this scope', 'Usaste una variable sin declararla (o fuera del bloque donde se declaró).', 'Declárala con su tipo antes: int x;'), X('Variable sin inicializar', 'Una variable declarada sin valor tiene basura.', 'Dale valor al declararla: int suma = 0;')], 'variables'),

    C('operaciones', 'Operaciones', 'Calcular, entender la división entera y usar <cmath>.', [
      S('Operadores', ['+ - * / y % (resto). ¡Cuidado! Entre dos int, / es división ENTERA: 7 / 2 da 3. Para decimales, al menos uno debe ser double: 7.0 / 2 da 3.5.'],
        E('cout << 7 / 2 << endl;\ncout << 7.0 / 2 << endl;\ncout << 7 % 2 << endl;\ncout << 2 + 3 * 4 << endl;')),
      S('Funciones matemáticas', ['Con #include <cmath>: sqrt (raíz), pow (potencia), abs (valor absoluto).'],
        E('#include <iostream>\n#include <cmath>\nusing namespace std;\n\nint main() {\n    cout << sqrt(16) << " " << pow(2, 3) << " " << abs(-5) << endl;\n    return 0;\n}'))
    ], [W('/', 'División (entera si los dos son int).', '7 / 2 (da 3)'), W('%', 'Resto (solo con enteros).', '17 % 5 (da 2)'), W('sqrt / pow / abs', 'Raíz, potencia y valor absoluto (#include <cmath>).', 'pow(2, 10)'), W('static_cast<double>(x)', 'Convierte x a double para dividir con decimales.', 'static_cast<double>(a) / b')],
    [X('La media sale sin decimales', 'Dividiste dos int.', 'Usa double o static_cast<double>.'), X('pow o sqrt no se reconocen', 'Falta #include <cmath>.', 'Añádelo arriba.')], 'operaciones'),

    C('leer', 'Pedir datos: cin', 'Leer números y textos con cin y getline.', [
      S('cin y >>', ['cin es el teclado y >> guarda lo que escribe el usuario en la variable. La variable debe estar declarada con su tipo.'],
        E('int edad;\ncout << "Edad: ";\ncin >> edad;\ncout << "En 10 años tendrás " << edad + 10 << endl;', '', [20])),
      S('Varios datos', ['Puedes encadenar: cin >> a >> b;'],
        E('int a, b;\ncin >> a >> b;\ncout << "Suma: " << a + b << endl;', '', [4, 6])),
      S('Textos con espacios: getline', ['cin >> s lee solo hasta el primer espacio. Para una línea entera usa getline(cin, s).'],
        E('string nombre;\ngetline(cin, nombre);\ncout << "Hola, " << nombre << endl;', '', ['Ana María']))
    ], [W('cin', 'La entrada por teclado.', 'cin >> x;'), W('>>', 'Guarda lo leído en la variable.', 'cin >> a >> b;'), W('getline(cin, s)', 'Lee una línea entera (con espacios).', 'getline(cin, frase);')],
    [X('Solo lee la primera palabra', 'cin >> s se para en el espacio.', 'Usa getline(cin, s).'), X('Dejan de leerse datos tras una entrada inválida', 'En C++ compilado, cin queda en estado de error. El Dojo señala el dato inválido.', 'En el Dojo corrige la entrada. En C++ compilado puedes comprobar if (cin >> dato) antes de usar dato.')], 'leer'),

    C('decisiones', 'Decisiones: if, else, switch', 'Elegir con if, else if, else, operadores lógicos y switch.', [
      S('if y else', ['La condición va entre paréntesis y el bloque entre llaves. Comparaciones: == igual, != distinto, <, >, <=, >=.'],
        E('int n;\ncin >> n;\nif (n % 2 == 0) {\n    cout << "par" << endl;\n} else {\n    cout << "impar" << endl;\n}', '', [7])),
      S('else if', ['Encadena varias condiciones.'],
        E('int nota;\ncin >> nota;\nif (nota >= 9) {\n    cout << "sobresaliente" << endl;\n} else if (nota >= 5) {\n    cout << "aprobado" << endl;\n} else {\n    cout << "suspendido" << endl;\n}', '', [6])),
      S('&&, ||, !', ['&& es «y», || es «o», ! es «no».'],
        E('int edad = 15;\nif (edad >= 13 && edad <= 17) {\n    cout << "adolescente" << endl;\n}')),
      S('switch', ['Elige según el valor de un entero o un char. Cada case termina con break; default es para el resto.'],
        E('int opcion;\ncin >> opcion;\nswitch (opcion) {\n    case 1: cout << "Jugar" << endl; break;\n    case 2: cout << "Salir" << endl; break;\n    default: cout << "Opción no válida" << endl;\n}', '', [2]))
    ], [W('if (…) { }', 'Decisión.', 'if (x > 0) { … }'), W('else if / else', 'Otra condición / el resto.', '} else if (x == 0) {'), W('== != < > <= >=', 'Comparaciones.', 'if (a == b)'), W('&& || !', 'Y, o, no.', 'if (a > 0 && b > 0)'), W('switch / case / break / default', 'Elegir entre valores concretos.', 'switch (op) { case 1: …; break; }')],
    [X('Entra siempre en el if', 'Usaste = (asignar) en vez de == (comparar).', 'if (x == 5).'), X('En switch se ejecutan varios casos', 'Falta el break al final de cada case.', 'Termina cada case con break;.')], 'decisiones'),

    C('mientras', 'Repetir: while y do-while', 'Repetir con while y do-while; contadores y acumuladores.', [
      S('while', ['Repite mientras la condición sea verdadera; se comprueba antes de cada vuelta.'],
        E('int i = 1;\nwhile (i <= 5) {\n    cout << i << endl;\n    i++;\n}')),
      S('Acumular hasta un 0', ['Un ejemplo clásico de examen.'],
        E('int n, suma = 0;\ncin >> n;\nwhile (n != 0) {\n    suma += n;\n    cin >> n;\n}\ncout << "Total: " << suma << endl;', '', [5, 3, 2, 0])),
      S('do-while', ['Comprueba la condición al final: siempre hace al menos una vuelta. Lleva punto y coma tras el while.'],
        E('int i = 1;\ndo {\n    cout << i << endl;\n    i++;\n} while (i <= 3);'))
    ], [W('while (…) { }', 'Repite mientras se cumpla.', 'while (x < 10) { … }'), W('do { } while (…);', 'Repite al menos una vez.', 'do { … } while (n != 0);'), W('break / continue', 'Salir del bucle / saltar a la siguiente vuelta.', 'break;')],
    [X('No termina', 'La variable de la condición no cambia dentro.', 'Añade i++ (o lo que toque).'), X('Error tras do-while', 'Falta el ; después del while final.', '} while (cond);')], 'mientras'),

    C('para', 'Repetir contando: for', 'Repetir un número exacto de veces con for.', [
      S('for', ['for (inicio; condición; paso) { … }. Lo más común: for (int i = 1; i <= n; i++).'],
        E('for (int i = 1; i <= 5; i++) {\n    cout << "Vuelta " << i << endl;\n}')),
      S('Otros pasos', ['i += 2 para ir de 2 en 2; i-- para ir hacia atrás.'],
        E('for (int i = 10; i >= 0; i -= 2) {\n    cout << i << endl;\n}')),
      S('Tabla de multiplicar', ['Un clásico de evaluación.'],
        E('int n;\ncin >> n;\nfor (int i = 1; i <= 10; i++) {\n    cout << n << " x " << i << " = " << n * i << endl;\n}', '', [7])),
      S('Anidados', ['Un for dentro de otro.'],
        E('for (int fila = 1; fila <= 3; fila++) {\n    for (int col = 1; col <= fila; col++) {\n        cout << "*";\n    }\n    cout << endl;\n}'))
    ], [W('for (int i = a; i <= b; i++)', 'Repite desde a hasta b.', 'for (int i = 0; i < n; i++)'), W('i++ / i-- / i += 2', 'Cómo avanza la variable.', 'i += 2')],
    [X('Una vuelta de más o de menos', '< o <=, empezar en 0 o en 1.', 'Cuenta a mano con un caso pequeño.'), X('Bucle infinito hacia atrás', 'Usaste i++ cuando querías bajar.', 'i-- con i >= 0.')], 'para'),

    C('arreglos', 'Arreglos y vector', 'Guardar muchos datos con arreglos y con vector, y recorrerlos.', [
      S('Arreglos', ['int a[5]; crea 5 cajas de enteros. Las posiciones van de 0 a 4. El tamaño es fijo.'],
        E('int notas[3] = {7, 9, 5};\ncout << notas[0] << endl;\nint suma = 0;\nfor (int i = 0; i < 3; i++) {\n    suma += notas[i];\n}\ncout << "Suma: " << suma << endl;')),
      S('vector', ['vector (con #include <vector>) es como un arreglo que puede crecer: push_back añade al final y size() dice cuántos hay.'],
        E('#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> v;\n    for (int i = 0; i < 4; i++) {\n        int x;\n        cin >> x;\n        v.push_back(x);\n    }\n    int mayor = v[0];\n    for (int x : v) {\n        if (x > mayor) mayor = x;\n    }\n    cout << "Mayor: " << mayor << endl;\n    return 0;\n}', 'for (int x : v) recorre todos los elementos.', [3, 8, 1, 4]))
    ], [W('tipo nombre[n]', 'Arreglo de n elementos (posiciones 0 a n-1).', 'int a[10];'), W('vector<tipo>', 'Lista que crece (#include <vector>).', 'vector<int> v;'), W('.push_back(x)', 'Añade al final del vector.', 'v.push_back(5);'), W('.size()', 'Cuántos elementos tiene.', 'v.size()'), W('for (int x : v)', 'Recorre todos los elementos.', 'for (int x : v) cout << x;')],
    [X('Resultados raros o el programa se cae', 'Te saliste del arreglo (posición n o negativa).', 'Las posiciones van de 0 a n-1.'), X('vector no se reconoce', 'Falta #include <vector>.', 'Añádelo arriba.')], 'arreglos'),

    C('funciones', 'Funciones', 'Crear funciones con tipo de retorno, parámetros y void.', [
      S('Funciones que devuelven', ['Se escriben ANTES de main: tipo nombre(parámetros) { … return valor; }. El tipo dice qué devuelve.'],
        E('#include <iostream>\nusing namespace std;\n\nint doble(int n) {\n    return n * 2;\n}\n\nint main() {\n    cout << doble(5) << endl;\n    cout << doble(21) << endl;\n    return 0;\n}')),
      S('void', ['Una función void no devuelve nada; solo hace algo.'],
        E('#include <iostream>\nusing namespace std;\n\nvoid saludar(string nombre) {\n    cout << "Hola, " << nombre << endl;\n}\n\nint main() {\n    saludar("Ana");\n    saludar("Leo");\n    return 0;\n}')),
      S('Por referencia (&)', ['Normalmente la función recibe una COPIA. Con & recibe la variable original y puede cambiarla.'],
        E('#include <iostream>\nusing namespace std;\n\nvoid duplicar(int &x) {\n    x = x * 2;\n}\n\nint main() {\n    int n = 4;\n    duplicar(n);\n    cout << n << endl;\n    return 0;\n}'))
    ], [W('tipo nombre(parámetros)', 'Declara una función que devuelve ese tipo.', 'int suma(int a, int b)'), W('return', 'Devuelve el valor y termina la función.', 'return a + b;'), W('void', 'Función que no devuelve nada.', 'void mostrar(int x)'), W('&', 'Parámetro por referencia: cambia la variable original.', 'void f(int &x)')],
    [X('was not declared in this scope (al llamar)', 'La función está escrita después de main.', 'Escríbela antes de main.'), X('La variable no cambia tras llamar', 'Se pasó una copia.', 'Usa & en el parámetro.')], 'funciones'),

    C('texto', 'Trabajar con texto (string)', 'Medir, cortar, recorrer y transformar textos.', [
      S('length, [] y substr', ['s.length() da la longitud. s[i] es el carácter i (desde 0). s.substr(inicio, cantidad) saca un trozo.'],
        E('string s = "programar";\ncout << s.length() << endl;\ncout << s[0] << endl;\ncout << s.substr(0, 3) << endl;')),
      S('Unir y recorrer', ['+ une textos. Con un for recorres cada carácter.'],
        E('string s;\ncin >> s;\nint vocales = 0;\nfor (int i = 0; i < s.length(); i++) {\n    char l = s[i];\n    if (l == \'a\' || l == \'e\' || l == \'i\' || l == \'o\' || l == \'u\') vocales++;\n}\ncout << "Vocales: " << vocales << endl;', '', ['murcielago'])),
      S('Mayúsculas y al revés', ['toupper(c) pasa un carácter a mayúscula. Para darle la vuelta, recórrelo desde el final.'],
        E('string s = "hola", r = "";\nfor (int i = 0; i < s.length(); i++) s[i] = toupper(s[i]);\nfor (int i = s.length() - 1; i >= 0; i--) r += s[i];\ncout << s << " " << r << endl;'))
    ], [W('s.length()', 'Longitud del texto.', 's.length()'), W('s[i]', 'El carácter en la posición i (desde 0).', 's[0]'), W('s.substr(i, n)', 'Trozo de n caracteres desde i.', 's.substr(1, 2)'), W('+ / +=', 'Unir textos.', 's += "!";'), W('toupper / tolower', 'Mayúscula / minúscula de un carácter.', 'toupper(s[0])'), W("'a'", 'Un carácter va con comillas simples.', "if (c == 'a')")],
    [X('Comparar con "a" en vez de \'a\'', 's[i] es un char: se compara con comillas simples.', "s[i] == 'a'"), X('substr saca otra cosa', 'El segundo número es la CANTIDAD, no la posición final.', 's.substr(2, 3) = 3 caracteres desde la posición 2.')], 'texto'),

    C('errores', 'Errores típicos y chuleta para el examen', 'Leer los errores del compilador y repasar todo de un vistazo.', [
      S('Cómo leer un error', ['El compilador dice el archivo, la línea y el problema. Los más comunes: expected \';\' (falta punto y coma, normalmente en la línea anterior), was not declared in this scope (variable o función sin declarar), y llaves sin cerrar (el error aparece al final del archivo).']),
      S('Antes de entregar', ['1) #include y using namespace std; arriba. 2) ; al final de cada instrucción. 3) Llaves bien cerradas (indenta para verlo). 4) Variables declaradas con su tipo y con valor inicial. 5) == para comparar.'])
    ], [], [X('Olvidar return 0;', 'main debe terminar con return 0; (muchos profesores lo piden).', 'return 0; antes de la llave final.'), X('Dividir enteros esperando decimales', '7 / 2 es 3.', '7.0 / 2'), X('Llaves sin cerrar', 'El error sale al final y despista.', 'Indenta: cada { con su }.')], null)
  ],
  chuleta: [['Estructura', '#include <iostream>\nusing namespace std;\nint main() { … return 0; }'], ['Mostrar', 'cout << "texto" << x << endl;'], ['Pedir un dato', 'cin >> x;   ·   getline(cin, s);'], ['Declarar', 'int n = 0; double d; string s; bool b;'], ['Decidir', 'if (…) { … } else if (…) { … } else { … }'], ['Elegir entre casos', 'switch (x) { case 1: …; break; default: …; }'], ['Repetir mientras', 'while (cond) { … }   ·   do { … } while (cond);'], ['Repetir n veces', 'for (int i = 0; i < n; i++) { … }'], ['Arreglo / vector', 'int a[5];   ·   vector<int> v; v.push_back(x);'], ['División', '/ entera si los dos son int  ·  % resto'], ['Función', 'int f(int x) { return x * 2; }   (antes de main)'], ['Texto', 's.length() · s[i] · s.substr(i, n)'], ['Comentario', '// nota   ·   /* nota */']]
};

/* Ejercicios de matrices (2 × 2) como los de clase, con corrección automática y la rúbrica de 5 puntos.
   Cada prueba busca en lo que muestra el programa, en orden, ciertas palabras o números (no importa el resto
   del texto: los mensajes como «Ingrese un número» son libres). */
const MATRIZ_EJ = [
  { id: 'mat-mostrar', titulo: '1. Crear y mostrar una matriz', condicional: false,
    enunciado: 'Crea una matriz de 2 × 2. Pide cuatro números, guárdalos en la matriz y después muestra los cuatro valores en pantalla.',
    pista: 'Dos Para para leer y otros dos Para para mostrar.',
    pruebas: [{ entradas: ['15', '28', '37', '46'], buscar: ['15', '28', '37', '46'] }, { entradas: ['91', '5', '64', '30'], buscar: ['91', '5', '64', '30'] }],
    sol: 'Algoritmo MostrarMatriz\n    Definir numeros, i, j Como Entero\n    Dimension numeros[2,2]\n    Para i <- 1 Hasta 2 Hacer\n        Para j <- 1 Hasta 2 Hacer\n            Escribir "Ingrese un número:"\n            Leer numeros[i,j]\n        FinPara\n    FinPara\n    Para i <- 1 Hasta 2 Hacer\n        Para j <- 1 Hasta 2 Hacer\n            Escribir "Fila ", i, ", columna ", j, ": ", numeros[i,j]\n        FinPara\n    FinPara\nFinAlgoritmo' },
  { id: 'mat-sumar', titulo: '2. Sumar los elementos', condicional: false,
    enunciado: 'Crea una matriz de 2 × 2. Pide cuatro números, guárdalos y muestra la suma total.',
    pista: 'Una variable acumuladora que empieza en 0 y suma cada casilla: suma <- suma + numeros[i,j].',
    pruebas: [{ entradas: ['15', '28', '37', '46'], buscar: ['126'] }, { entradas: ['100', '250', '5', '45'], buscar: ['400'] }],
    sol: 'Algoritmo SumarMatriz\n    Definir numeros, i, j, suma Como Entero\n    Dimension numeros[2,2]\n    suma <- 0\n    Para i <- 1 Hasta 2 Hacer\n        Para j <- 1 Hasta 2 Hacer\n            Escribir "Ingrese un número:"\n            Leer numeros[i,j]\n            suma <- suma + numeros[i,j]\n        FinPara\n    FinPara\n    Escribir "La suma total es: ", suma\nFinAlgoritmo' },
  { id: 'mat-pares', titulo: '3. Identificar pares e impares', condicional: true, mod: true,
    enunciado: 'Crea una matriz de 2 × 2. Pide cuatro números y, para cada uno, muestra si es par o impar (por ejemplo: «4 es par»).',
    pista: 'Si numeros[i,j] MOD 2 = 0 Entonces … SiNo … FinSi',
    pruebas: [{ entradas: ['4', '7', '10', '3'], buscar: ['par', 'impar', 'par', 'impar'] }, { entradas: ['9', '2', '5', '8'], buscar: ['impar', 'par', 'impar', 'par'] }],
    sol: 'Algoritmo ParesEImpares\n    Definir matriz, i, j Como Entero\n    Dimension matriz[2,2]\n    Para i <- 1 Hasta 2 Hacer\n        Para j <- 1 Hasta 2 Hacer\n            Escribir "Ingrese un número:"\n            Leer matriz[i,j]\n            Si matriz[i,j] MOD 2 = 0 Entonces\n                Escribir matriz[i,j], " es par"\n            SiNo\n                Escribir matriz[i,j], " es impar"\n            FinSi\n        FinPara\n    FinPara\nFinAlgoritmo' },
  { id: 'mat-notas', titulo: '4. Clasificar calificaciones', condicional: true,
    enunciado: 'Crea una matriz de 2 × 2 para guardar cuatro notas. Para cada nota muestra «Aprobado» si es mayor o igual a 3.0, o «Reprobado» si es menor.',
    pista: 'Las notas llevan decimales: la matriz se define Como Real. Si nota >= 3.0 Entonces … SiNo … FinSi',
    pruebas: [{ entradas: ['3.5', '2.9', '3', '4.2'], buscar: ['Aprobado', 'Reprobado', 'Aprobado', 'Aprobado'] }, { entradas: ['1.5', '3.0', '2.99', '5'], buscar: ['Reprobado', 'Aprobado', 'Reprobado', 'Aprobado'] }],
    sol: 'Algoritmo Calificaciones\n    Definir notas Como Real\n    Definir i, j Como Entero\n    Dimension notas[2,2]\n    Para i <- 1 Hasta 2 Hacer\n        Para j <- 1 Hasta 2 Hacer\n            Escribir "Ingrese la nota:"\n            Leer notas[i,j]\n            Si notas[i,j] >= 3.0 Entonces\n                Escribir notas[i,j], ": Aprobado"\n            SiNo\n                Escribir notas[i,j], ": Reprobado"\n            FinSi\n        FinPara\n    FinPara\nFinAlgoritmo' }
];
ps.capitulos.find(c => c.id === 'arreglos').ejercicios = MATRIZ_EJ;
/* Ejercicios extra del capítulo personalizado: los «ejemplos cotidianos» de la presentación (edades,
   inventario y números), con condicionales anidados */
const MATRIZ_EXTRA = [
  { id: 'mat-edades', titulo: '5. Clasificar edades por rangos', condicional: true,
    enunciado: 'Crea una matriz de 2 × 2 con cuatro edades. Para cada una muestra «niño» si es menor de 13, «adolescente» si tiene de 13 a 17 y «adulto» si tiene 18 o más.',
    pista: 'Un Si dentro del SiNo de otro Si (anidado): Si edad < 13 Entonces … SiNo Si edad < 18 Entonces … SiNo … FinSi FinSi',
    pruebas: [{ entradas: ['8', '15', '30', '13'], buscar: ['niño', 'adolescente', 'adulto', 'adolescente'] }, { entradas: ['17', '18', '5', '70'], buscar: ['adolescente', 'adulto', 'niño', 'adulto'] }],
    sol: 'Algoritmo Edades\n    Definir edades, i, j Como Entero\n    Dimension edades[2,2]\n    Para i <- 1 Hasta 2 Hacer\n        Para j <- 1 Hasta 2 Hacer\n            Escribir "Ingrese una edad:"\n            Leer edades[i,j]\n            Si edades[i,j] < 13 Entonces\n                Escribir edades[i,j], ": niño"\n            SiNo\n                Si edades[i,j] < 18 Entonces\n                    Escribir edades[i,j], ": adolescente"\n                SiNo\n                    Escribir edades[i,j], ": adulto"\n                FinSi\n            FinSi\n        FinPara\n    FinPara\nFinAlgoritmo' },
  { id: 'mat-inventario', titulo: '6. Detectar cantidades bajas en un inventario', condicional: true,
    enunciado: 'Una tienda tiene 2 estantes con 2 productos cada uno: guarda las 4 cantidades en una matriz de 2 × 2. Para cada producto muestra «bajo» si quedan menos de 5 unidades o «suficiente» si quedan 5 o más.',
    pista: 'Si cantidades[i,j] < 5 Entonces … SiNo … FinSi',
    pruebas: [{ entradas: ['3', '12', '5', '0'], buscar: ['bajo', 'suficiente', 'suficiente', 'bajo'] }, { entradas: ['20', '4', '1', '9'], buscar: ['suficiente', 'bajo', 'bajo', 'suficiente'] }],
    sol: 'Algoritmo Inventario\n    Definir cantidades, i, j Como Entero\n    Dimension cantidades[2,2]\n    Para i <- 1 Hasta 2 Hacer\n        Para j <- 1 Hasta 2 Hacer\n            Escribir "Cantidad del estante ", i, ", producto ", j, ":"\n            Leer cantidades[i,j]\n            Si cantidades[i,j] < 5 Entonces\n                Escribir "Estante ", i, ", producto ", j, ": bajo"\n            SiNo\n                Escribir "Estante ", i, ", producto ", j, ": suficiente"\n            FinSi\n        FinPara\n    FinPara\nFinAlgoritmo' },
  { id: 'mat-signos', titulo: '7. Separar pares, impares y negativos', condicional: true, mod: true,
    enunciado: 'Crea una matriz de 2 × 2. Pide cuatro números y, para cada uno, muestra «negativo» si es menor que 0; si no, «par» o «impar».',
    pista: 'Primero se pregunta si es negativo; en el SiNo, otro Si con MOD 2 = 0.',
    pruebas: [{ entradas: ['-3', '4', '7', '0'], buscar: ['negativo', 'par', 'impar', 'par'] }, { entradas: ['10', '-8', '9', '-1'], buscar: ['par', 'negativo', 'impar', 'negativo'] }],
    sol: 'Algoritmo Numeros\n    Definir numeros, i, j Como Entero\n    Dimension numeros[2,2]\n    Para i <- 1 Hasta 2 Hacer\n        Para j <- 1 Hasta 2 Hacer\n            Escribir "Ingrese un número:"\n            Leer numeros[i,j]\n            Si numeros[i,j] < 0 Entonces\n                Escribir numeros[i,j], " es negativo"\n            SiNo\n                Si numeros[i,j] MOD 2 = 0 Entonces\n                    Escribir numeros[i,j], " es par"\n                SiNo\n                    Escribir numeros[i,j], " es impar"\n                FinSi\n            FinSi\n        FinPara\n    FinPara\nFinAlgoritmo' }
];

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* ¿Aparecen esas palabras o números, en ese orden, como palabras sueltas? («par» no vale dentro de «impar») */
function buscaEnOrden(texto, buscar) {
  let desde = 0;
  for (const b of buscar) {
    const re = new RegExp('(^|[^\\p{L}\\p{N}.])' + escRe(b) + '(?![\\p{L}\\p{N}])', 'giu'); re.lastIndex = desde;
    const m = re.exec(texto); if (!m) return false; desde = m.index + m[0].length;
  }
  return true;
}
/* Corrige un ejercicio de matrices: las pruebas y la rúbrica de clase (5 puntos, uno por criterio) */
function corrigeMatriz(ej, codigo, M) {
  const resultados = ej.pruebas.map(pr => {
    let r; try { r = M.correr(codigo, 'ps', pr.entradas); } catch (e) { r = { salida: '', error: { message: String(e.message || e), linea: 0 } }; }
    const salida = (r.salida || '').replace(/\n$/, '');
    return { ok: !r.error && buscaEnOrden(salida, pr.buscar), entradas: pr.entradas, esperado: pr.buscar.join('  …  '), salida, error: r.error };
  });
  const limpio = String(codigo || '').split('\n').map(l => l.replace(/"[^"]*"|'[^']*'/g, '""').replace(/\/\/.*$/, '')).join('\n');
  const tiene = re => re.test(limpio);
  const dimension = tiene(/\bdimension(ar)?\s+[\p{L}_][\p{L}\p{N}_]*\s*\[\s*2\s*,\s*2\s*\]/iu), definir = tiene(/\bdefinir\b/i);
  const fors = (limpio.match(/\bpara\s+[\p{L}_][\p{L}\p{N}_]*\s*(<-|=)/giu) || []).length;
  const leer = tiene(/\bleer\s+[\p{L}_][\p{L}\p{N}_]*\s*\[\s*[\p{L}_][\p{L}\p{N}_]*\s*,\s*[\p{L}_][\p{L}\p{N}_]*\s*\]/iu);
  const si = tiene(/\bsi\b/i) && tiene(/\bsino\b/i), mod = tiene(/\bmod\b|%/i);
  const funciona = resultados.every(x => x.ok);
  const rubrica = [
    { que: 'Declaración y dimensionamiento', ok: dimension && definir, nota: dimension && definir ? 'Definir y Dimension …[2,2]' : !dimension ? 'Falta Dimension con el tamaño 2 × 2, por ejemplo: Dimension numeros[2,2]' : 'Falta declarar las variables con Definir' },
    { que: 'Uso correcto de ciclos', ok: fors >= 2, nota: fors >= 2 ? 'Dos Para: filas (i) y columnas (j)' : 'Hacen falta dos Para, uno dentro del otro' },
    { que: 'Almacenamiento de datos', ok: leer, nota: leer ? 'Leer guarda cada dato en su casilla' : 'Guarda cada dato en su casilla con Leer matriz[i,j]' },
    ej.condicional
      ? { que: 'Uso correcto de condicionales', ok: si && (!ej.mod || mod), nota: !si ? 'Falta decidir con Si … SiNo … FinSi' : ej.mod && !mod ? 'Para saber si es par usa MOD 2' : 'Si … SiNo decide cada caso' }
      : { que: 'Uso correcto de condicionales', ok: true, nota: 'Este ejercicio no necesita decidir nada' },
    { que: 'Resultado y funcionamiento', ok: funciona, nota: funciona ? 'Hace lo que pide el enunciado' : 'Alguna prueba no da lo esperado (mira abajo)' }
  ];
  return { ok: funciona && rubrica.every(x => x.ok), resultados, rubrica, puntos: rubrica.filter(x => x.ok).length };
}

py.capitulos.push(
  nivel('intermedio', C('diccionarios', 'Diccionarios a fondo', 'Consultar, actualizar y recorrer datos por clave.', [
    S('Búsqueda con un valor por defecto', 'Cada clave identifica un valor. Usa los corchetes cuando la clave deba existir y get cuando su ausencia sea normal.',
      E('stock = {"pan": 3, "leche": 2}\nstock["pan"] += 1\nprint(stock["pan"], stock.get("arroz", 0))')),
    S('Recorrer claves y valores', 'items() entrega pares. El for puede descomponer cada par en dos variables. Recorre las entradas para mostrar un inventario.',
      E('stock = {"pan": 4, "leche": 2}\nfor producto, cantidad in stock.items():\n    print(producto, cantidad)')),
    S('Práctica de inventario', 'Añade arroz con cantidad 5, vende una unidad y muestra el total de las cantidades. Comprueba también una clave ausente.')
  ], [W('get', 'Devuelve el valor o un valor alternativo si la clave falta.', 'stock.get("arroz", 0)'), W('items', 'Permite recorrer las parejas clave y valor.', 'for k, v in stock.items():')],
  [X('KeyError al consultar una clave', 'La clave consultada no existe.', 'Comprueba clave in stock o usa get.'), X('TypeError con una lista como clave', 'Una lista se puede modificar.', 'Usa una tupla con elementos inmutables.')], 'arreglos')),
  nivel('intermedio', C('tuplas-conjuntos', 'Tuplas y conjuntos', 'Elegir entre una secuencia fija y una colección de elementos únicos.', [
    S('Agrupar valores con una tupla', 'La posición importa y los elementos no se pueden sustituir. Con un único elemento, escribe la coma final para formar una tupla.',
      E('punto = (3, 5)\nx, y = punto\nprint(x + y, (x,))')),
    S('Comparar colecciones', 'El conjunto elimina duplicados. Usa | para unir, & para obtener lo común y - para conservar solo lo que aparece a la izquierda.',
      E('a = {1, 2, 2}\nb = {2, 3}\na.add(4)\na.remove(1)\nprint(4 in a, sorted(a | b), sorted(a & b), sorted(a - b))')),
    S('Práctica de asistencia', 'Construye dos conjuntos con nombres, calcula quién asistió ambos días y muestra el resultado en orden alfabético.')
  ], [W('set()', 'Crea un conjunto vacío o convierte un iterable en conjunto.', 'set([2, 2, 3])'), W('in', 'Comprueba si el elemento pertenece al conjunto.', '2 in a')],
  [X('El vacío creado con {} no admite add', 'Las llaves vacías crean un diccionario.', 'Escribe set().'), X('remove produce KeyError', 'El elemento ya no está en el conjunto.', 'Usa discard cuando la ausencia sea normal.')], 'arreglos')),
  nivel('intermedio', C('excepciones', 'Errores y excepciones', 'Recuperarse de fallos previstos y limpiar el estado al salir.', [
    S('Captura específica', 'El bloque try contiene la conversión que puede fallar. except ValueError toma el control cuando el texto no representa un entero.',
      E('try:\n    edad = int(input())\nexcept ValueError:\n    print("Escribe un entero")\nelse:\n    print("Edad:", edad)\nfinally:\n    print("Intento terminado")', 'Cambia la entrada a 18 para recorrer else.', ['hola'])),
    S('Validar con raise', 'Una función puede señalar que no recibió un dato válido. Una clase derivada de Exception da a ese fallo un tipo propio.',
      E('class CupoError(Exception):\n    pass\n\ndef reservar(cupo):\n    if cupo <= 0:\n        raise CupoError("Sin cupo")\n    return cupo - 1\n\ntry:\n    reservar(0)\nexcept CupoError as error:\n    print(error)')),
    S('Práctica de validación', 'Pide dos enteros, divide el primero por el segundo y escribe mensajes distintos para ValueError y ZeroDivisionError.')
  ], [W('except', 'Captura una excepción del tipo indicado o de una subclase.', 'except ValueError as error:'), W('finally', 'Se ejecuta al salir del try, incluso cuando se propaga una excepción.', 'finally:')],
  [X('Una excepción inesperada queda oculta', 'Se capturan todos los tipos indiscriminadamente.', 'Captura solo el fallo que sabes tratar.'), X('else no ejecuta la limpieza si hay un error', 'else se ejecuta al completar normalmente el try.', 'Pon la limpieza en finally.')], 'leer')),
  nivel('intermedio', C('funciones-avanzadas', 'Funciones avanzadas', 'Combinar argumentos opcionales, funciones pequeñas y recursión.', [
    S('Argumentos por nombre y valores por defecto', 'Un valor por defecto permite omitir un argumento. El nombre deja claro qué opción se está cambiando.',
      E('def precio(base, unidades=1, descuento=0):\n    return base * unidades - descuento\n\nprint(precio(8), precio(8, descuento=3, unidades=4))')),
    S('Funciones de una expresión y llamadas recursivas', 'Una lambda devuelve el valor de su expresión. Una función recursiva separa el caso base de la llamada con un problema menor.',
      E('def producto(n):\n    if n <= 1:\n        return 1\n    return n * producto(n - 1)\n\ncalcula = lambda x: producto(x) + 1\nprint(calcula(4))')),
    S('Práctica de parámetros y recursión', 'Escribe una suma de enteros desde 1 hasta n con caso base 0. Añade una función que reciba el límite por nombre.')
  ], [W('lambda', 'Crea una función cuya expresión es el resultado.', 'lambda x: x * 2'), W('caso base', 'Devuelve un resultado sin volver a llamar a la función.', 'if n <= 1: return 1')],
  [X('El parámetro recibe dos valores', 'Lo pasaste por posición y por nombre.', 'Elige una forma para ese parámetro.'), X('Hay demasiadas llamadas', 'El argumento recursivo no se acerca al caso base.', 'Comprueba que cada llamada reduzca el problema.')], 'funciones')),
  nivel('intermedio', C('clases', 'Clases y objetos', 'Crear instancias con estado y operaciones propias.', [
    S('Inicializar el estado', '__init__ recibe la instancia y guarda los datos que cada objeto debe conservar. Dos instancias tienen atributos independientes.',
      E('class Cuenta:\n    def __init__(self, saldo):\n        self.saldo = saldo\n    def abonar(self, monto):\n        self.saldo += monto\n\na = Cuenta(10)\nb = Cuenta(1)\na.abonar(5)\nprint(a.saldo, b.saldo)')),
    S('Representación en texto', '__str__ devuelve el texto que print y str usan para mostrar el objeto. Incluye los datos que permitan reconocer el estado.',
      E('class Punto:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n    def __str__(self):\n        return f"({self.x}, {self.y})"\n\nprint(Punto(2, 7))')),
    S('Práctica de estado independiente', 'Crea dos contadores, aumenta uno dos veces y usa __str__ para mostrar sus valores finales.')
  ], [W('self', 'Nombre convencional del parámetro que recibe la instancia.', 'self.saldo'), W('__init__', 'Inicializa los atributos cuando se crea una instancia.', 'def __init__(self, saldo):')],
  [X('El método recibe un argumento de más', 'Falta el parámetro que recibe la instancia.', 'Añade self como primer parámetro.'), X('No aparece el atributo en la instancia', 'Asignaste a una variable local.', 'Escribe self.atributo = valor.')], 'funciones')),
  nivel('avanzado', C('herencia', 'Herencia y super()', 'Ampliar una clase y reutilizar el comportamiento heredado.', [
    S('Heredar una operación', 'La clase derivada puede usar los métodos de la base. Al definir otra versión con el mismo nombre, la instancia emplea la versión derivada.',
      E('class Aviso:\n    def mensaje(self):\n        return "Aviso"\n\nclass Urgente(Aviso):\n    def mensaje(self):\n        return super().mensaje() + ": urgente"\n\nprint(Urgente().mensaje())')),
    S('Inicializar la parte heredada', 'Cuando la clase derivada define __init__, puede llamar al inicializador de la base para establecer sus atributos antes de agregar otros.',
      E('class Persona:\n    def __init__(self, nombre):\n        self.nombre = nombre\n\nclass Alumno(Persona):\n    def __init__(self, nombre, curso):\n        super().__init__(nombre)\n        self.curso = curso\n\na = Alumno("Luz", "Python")\nprint(a.nombre, a.curso)')),
    S('Práctica de especialización', 'Define un aviso con destinatario y una subclase que añada prioridad al resultado de mensaje().')
  ], [W('class Derivada(Base)', 'Declara una clase que hereda de otra.', 'class Alumno(Persona):'), W('super()', 'Permite buscar métodos a partir de la clase base en una jerarquía simple.', 'super().__init__(nombre)')],
  [X('Falta un atributo heredado', 'El inicializador de la clase derivada omitió el de la base.', 'Llama a super().__init__ con sus argumentos.'), X('El método se llama sin parar', 'La versión derivada se llamó a sí misma.', 'Usa super().metodo() para ejecutar la versión base.')], 'funciones')),
  nivel('avanzado', C('orden-superior', 'Comprensiones y funciones de orden superior', 'Transformar colecciones y elegir criterios de ordenación.', [
    S('Transformar y filtrar', 'Una comprensión toma los elementos que cumplen el filtro y calcula un resultado por cada uno. Aquí se conservan los índices originales.',
      E('xs = [4, -3, 8]\nprint([(i, x * x) for i, x in enumerate(xs, start=1) if x > 0])')),
    S('Alinear y ordenar datos', 'zip produce parejas hasta agotar el iterable más corto. key transforma cada elemento en el criterio que sorted, min o max compara.',
      E('pares = list(zip(["Ana", "Luis", "Eva"], [7, 9, 8]))\npor_nota = lambda p: p[1]\nprint(sorted(pares, key=por_nota, reverse=True))\nprint(min(pares, key=por_nota), max(pares, key=por_nota))')),
    S('Práctica de clasificación', 'Combina ciudades con temperaturas, filtra temperaturas negativas y muestra la ciudad más fría con min.')
  ], [W('key', 'Función que calcula el criterio para un elemento.', 'key=lambda par: par[1]'), W('zip', 'Agrupa los elementos correspondientes de varios iterables.', 'zip(nombres, notas)')],
  [X('Faltan parejas al final', 'Una de las colecciones se acaba antes.', 'Comprueba sus longitudes o usa zip con strict=True.'), X('key recibe un número', 'Llamaste a la función al pasarla como argumento.', 'Pasa su nombre sin paréntesis.')], 'arreglos')),
  nivel('avanzado', C('algoritmos', 'Búsqueda binaria, ordenación y frecuencias', 'Reducir el espacio de búsqueda y resumir datos repetidos.', [
    S('Búsqueda binaria', 'En una lista ordenada se puede descartar media región en cada vuelta. Los límites lo y hi son inclusivos, de modo que todavía queda una posición cuando lo == hi.',
      E('def busca(xs, dato):\n    lo, hi = 0, len(xs) - 1\n    while lo <= hi:\n        medio = (lo + hi) // 2\n        if xs[medio] == dato:\n            return medio\n        if xs[medio] < dato:\n            lo = medio + 1\n        else:\n            hi = medio - 1\n    return -1\n\nxs = sorted([9, 4, 7, 2, 6])\nprint(busca(xs, 7), busca(xs, 3))')),
    S('Contar y presentar frecuencias', 'Cada aparición incrementa la entrada de su clave. Para presentar primero la más frecuente, ordena las parejas por su recuento.',
      E('f = {}\nfor palabra in ["rojo", "azul", "rojo"]:\n    f[palabra] = f.get(palabra, 0) + 1\nprint(sorted(f.items(), key=lambda p: p[1], reverse=True))')),
    S('Práctica de casos límite', 'Ensaya la búsqueda con una lista vacía, una sola posición y objetivos menores o mayores que todos los datos.')
  ], [W('búsqueda binaria', 'Descarta aproximadamente la mitad de la región en cada comparación.', '(lo + hi) // 2'), W('frecuencia', 'Número de apariciones de un elemento.', 'f[k] = f.get(k, 0) + 1')],
  [X('La búsqueda omite un elemento presente', 'Los datos no están ordenados como espera la búsqueda.', 'Ordena primero o recorre linealmente.'), X('La búsqueda repite indefinidamente el mismo intervalo', 'Un límite se quedó en medio.', 'Descarta medio con +1 o -1.')], 'mientras')),
  nivel('avanzado', C('proyecto-lecturas', 'Proyecto guiado: informe de lecturas', 'Validar registros, resumirlos por lector y ordenar un informe.', [
    S('1. Modelar y validar una lectura', 'Guarda lector y páginas en un objeto. Comprueba que las páginas sean positivas en el punto donde creas el registro.',
      E('class Lectura:\n    def __init__(self, lector, paginas):\n        if paginas <= 0:\n            raise ValueError("Páginas inválidas")\n        self.lector = lector\n        self.paginas = paginas\n\ntry:\n    print(Lectura("Eva", 25).paginas)\n    Lectura("Eva", 0)\nexcept ValueError as error:\n    print(error)')),
    S('2. Acumular y presentar el informe', 'Conserva un total por lector y recorre las parejas ordenadas de mayor a menor. En el proyecto, toma los datos de los objetos del primer paso.',
      E('registros = [("Eva", 25), ("Luis", 30), ("Eva", 10)]\ntotal = {}\nfor lector, paginas in registros:\n    total[lector] = total.get(lector, 0) + paginas\nfor lector, paginas in sorted(total.items(), key=lambda p: -p[1]):\n    print(lector, paginas)')),
    S('3. Práctica de integración', 'Combina los pasos. Crea al menos tres lecturas válidas y una inválida, omite la inválida y comprueba que dos lecturas de Eva suman 35 páginas.')
  ], [W('registro', 'Datos que describen una lectura individual.', 'Lectura("Eva", 25)'), W('acumulación', 'Combina varias lecturas en un total por persona.', 'total[lector] += paginas')],
  [X('Un dato inválido cancela todo el informe', 'La captura rodea el procesamiento entero.', 'Captura el error al crear cada lectura.'), X('Solo se muestra la lectura más reciente', 'La asignación sustituye el total previo.', 'Suma al total de la clave.')], 'arreglos'))
);

function ejemploCpp(cabeceras, definiciones, cuerpo) {
  return E(['iostream', ...cabeceras].map(n => '#include <' + n + '>').join('\n') +
    '\nusing namespace std;\n' + definiciones + '\nint main() {\n' +
    cuerpo.split('\n').map(l => '    ' + l).join('\n') + '\n}');
}
cpp.capitulos.push(
  nivel('intermedio', C('struct', 'Struct y registros', 'Agrupar datos relacionados y recorrer una colección de registros.', [
    S('Un tipo con varios campos', 'struct define un tipo. Los campos de este ejemplo son públicos y las llaves les dan valores en el orden de declaración.',
      ejemploCpp([], 'struct Punto { int x; int y; };', 'Punto p{1, 2};\np.x = 4;\ncout << p.x << ", " << p.y << endl;')),
    S('Un vector de registros', 'Cada elemento del vector conserva sus campos juntos. Una referencia const permite consultar el elemento sin copiarlo ni cambiarlo.',
      ejemploCpp(['vector', 'string'], 'struct Nota { string nombre; int puntos; };', 'vector<Nota> notas{{"Ana", 7}, {"Luis", 9}};\nfor (const Nota& n : notas) {\n    cout << n.nombre << " " << n.puntos << endl;\n}')),
    S('Práctica de registros', 'Crea un tipo Producto, guarda tres productos en un vector y muestra el nombre del que tenga mayor cantidad.')
  ], [W('struct', 'Declara un tipo cuyos miembros son públicos por defecto.', 'struct Punto { int x; int y; };'), W('inicialización agregada', 'Da valores a los campos de un agregado en su orden de declaración.', 'Punto p{1, 2};')],
  [X('Falta el punto y coma después del tipo', 'La llave solo cierra el cuerpo de la definición.', 'Escribe }; al final.'), X('Los campos reciben valores cruzados', 'Cambiaste el orden de los argumentos.', 'Compara la lista de valores con el orden de los campos.')], 'arreglos')),
  nivel('intermedio', C('punteros', 'Referencias y punteros', 'Compartir datos sin copiarlos y comprobar si una dirección es utilizable.', [
    S('Una referencia da otro nombre al mismo dato', 'El parámetro int& modifica la variable original del llamador. Un parámetro const int& puede leer ese mismo dato sin modificarlo.',
      ejemploCpp([], 'void duplica(int& n) { n *= 2; }\nint lee(const int& n) { return n; }', 'int x = 5;\nint& alias = x;\nduplica(alias);\ncout << lee(x) << endl;')),
    S('Un puntero guarda una dirección', '&dato obtiene la dirección. *p accede al dato y p->campo accede a un miembro. nullptr representa la ausencia de una dirección.',
      ejemploCpp([], 'struct Punto { int x; int y; };', 'Punto origen{1, 2};\nPunto* p = nullptr;\np = &origen;\nif (p != nullptr) p->x = 7;\nint* px = &origen.x;\n*px += 1;\ncout << origen.x << endl;')),
    S('Práctica de alias', 'Intercambia dos enteros con parámetros por referencia. Después prueba un puntero que puede ser nulo y consulta solo cuando tenga un destino válido.')
  ], [W('&dato', 'Obtiene la dirección de una variable o campo.', 'int* p = &x;'), W('*p', 'Accede al objeto apuntado.', '*p = 7;'), W('nullptr', 'Valor que indica que el puntero no apunta a ningún objeto.', 'int* p = nullptr;')],
  [X('El programa falla al usar *p', 'p era nullptr o el objeto ya no existe.', 'Comprueba el puntero y respeta la vida del objeto.'), X('Una referencia const no permite escribir', 'El parámetro concede acceso de lectura.', 'Usa una referencia modificable si la operación debe cambiar el dato.')], 'funciones')),
  nivel('intermedio', C('encapsulacion', 'Clases y encapsulación', 'Proteger el estado y exponer operaciones públicas que lo mantienen válido.', [
    S('Separar interfaz y estado', 'Los campos privados solo se usan desde operaciones autorizadas de la clase. El método público puede comprobar el valor antes de guardarlo.',
      ejemploCpp([], 'class Cuenta {\nprivate:\n    int saldo = 0;\npublic:\n    void abona(int monto) { if (monto > 0) saldo += monto; }\n    int total() const { return saldo; }\n};', 'Cuenta c;\nc.abona(8);\nc.abona(-2);\ncout << c.total() << endl;')),
    S('El objeto actual y las consultas const', 'this apunta a la instancia del método. Úsalo para distinguir el campo de un parámetro del mismo nombre. const al final del método permite llamarlo sobre un objeto const.',
      ejemploCpp([], 'class Nivel {\n    int valor = 0;\npublic:\n    void cambia(int valor) { this->valor = valor; }\n    int consulta() const { return this->valor; }\n};\nint lee(const Nivel& n) { return n.consulta(); }', 'Nivel n;\nn.cambia(3);\ncout << lee(n) << endl;')),
    S('Práctica de encapsulación', 'Implementa un contador con un campo privado y operaciones públicas para aumentar y consultar el total.')
  ], [W('private', 'Restringe el acceso a un miembro.', 'private: int saldo;'), W('public', 'Hace accesible un miembro desde fuera de la clase.', 'public: int total() const;'), W('this', 'Puntero al objeto que recibe la llamada.', 'this->valor')],
  [X('El campo es privado', 'La llamada intenta usarlo fuera de la clase.', 'Define o usa un método público.'), X('El método exige un objeto modificable', 'La consulta se declaró sin const.', 'Si solo lee el estado, añade const después de sus parámetros.')], 'funciones')),
  nivel('intermedio', C('constructores', 'Constructores y listas de inicialización', 'Crear objetos cuyos campos ya tienen valores válidos al entrar al constructor.', [
    S('Un constructor recibe el estado inicial', 'Tiene el nombre de la clase y carece de tipo de retorno. La lista después de los dos puntos inicializa miembros antes del cuerpo.',
      ejemploCpp([], 'class Medida {\n    int valor;\npublic:\n    Medida(int n) : valor(n) {}\n    int lee() const { return valor; }\n};', 'Medida m{12};\ncout << m.lee() << endl;')),
    S('Valores constantes y orden de declaración', 'Inicializa un campo const en su declaración o en la lista del constructor. Los miembros se inicializan en el orden en que fueron declarados.',
      ejemploCpp(['string'], 'class Ficha {\n    const int id;\n    string nombre;\npublic:\n    Ficha(int id, const string& nombre) : id(id), nombre(nombre) {}\n    void muestra() const { cout << id << " " << nombre << endl; }\n};', 'Ficha ficha(4, "Luz");\nficha.muestra();')),
    S('Práctica de inicialización', 'Define una clase Intervalo con dos extremos y un método que devuelva su longitud. Crea un intervalo de 3 a 8 y comprueba que mide 5.')
  ], [W('constructor', 'Inicializa la instancia al crearla.', 'Medida(int n) : valor(n) {}'), W('lista de inicialización', 'Especifica cómo se inicializan miembros antes del cuerpo.', ': id(id), nombre(nombre)')],
  [X('No se puede asignar el campo const', 'La asignación en el cuerpo ocurre después de inicializar los miembros.', 'Pon el valor en la lista de inicialización.'), X('El constructor recibe argumentos incorrectos', 'La declaración y la llamada tienen diferente número de argumentos.', 'Revisa la firma y el orden de los datos.')], 'funciones')),
  nivel('avanzado', C('vector-algoritmos', 'Vector a fondo y algoritmos', 'Manipular colecciones dinámicas y ordenar con criterios propios.', [
    S('Tamaño y rangos', 'push_back agrega al final y size cuenta los elementos. Los algoritmos reciben un rango que empieza en begin() y termina justo antes de end().',
      ejemploCpp(['vector', 'algorithm'], '', 'vector<int> xs{4, 1};\nxs.push_back(6);\nstd::sort(xs.begin(), xs.end());\nfor (int x : xs) cout << x << " ";\ncout << endl;')),
    S('Un comparador expresa qué va primero', 'La lambda recibe dos elementos y devuelve verdadero si el primero debe ir antes. Usa una comparación estricta, incluso cuando dos claves coincidan.',
      ejemploCpp(['vector', 'algorithm'], 'struct Tarea { int id; int prioridad; };', 'vector<Tarea> tareas{{1, 2}, {2, 5}};\nstd::sort(tareas.begin(), tareas.end(), [](const Tarea& a, const Tarea& b) {\n    return a.prioridad > b.prioridad;\n});\nfor (const Tarea& t : tareas) cout << t.id << endl;')),
    S('Práctica de ordenación', 'Ordena productos por cantidad descendente. Si las cantidades coinciden, usa el nombre ascendente como segundo criterio.')
  ], [W('begin() / end()', 'Delimitan un rango, con el extremo final excluido.', 'sort(v.begin(), v.end());'), W('[](...) { ... }', 'Expresión lambda con lista de captura vacía.', '[](int a, int b) { return a > b; }')],
  [X('El comparador dice que un elemento va antes de sí mismo', 'Se usó <= o >=.', 'Usa < o > y resuelve los empates con una segunda clave si hace falta.'), X('El rango mezcla dos vectores', 'begin y end se tomaron de objetos distintos.', 'Usa ambos extremos del mismo vector.')], 'arreglos')),
  nivel('avanzado', C('map-pair', 'Map y pair', 'Asociar claves con valores y recorrer las entradas en orden de clave.', [
    S('Actualizar y consultar', 'Los corchetes insertan una clave ausente con un valor inicial, como 0 para int. count y find consultan sin insertar.',
      ejemploCpp(['map', 'string'], '', 'map<string, int> stock;\nstock["pan"] += 3;\ncout << stock.count("leche") << endl;\nauto it = stock.find("pan");\nif (it != stock.end()) cout << it->second << endl;')),
    S('Parejas y desestructuración', 'pair expone first y second. Con C++17 puedes dar nombre a ambos componentes de la entrada y usar una referencia para cambiar su valor.',
      ejemploCpp(['map', 'string', 'utility'], '', 'pair<string, int> alta{"arroz", 4};\nmap<string, int> stock;\nstock[alta.first] = alta.second;\nstock["pan"] = 2;\nfor (auto& [k, v] : stock) { v += 1; }\nfor (const auto& par : stock) cout << par.first << " " << par.second << endl;')),
    S('Práctica de frecuencias', 'Cuenta las apariciones de palabras con map. Muestra el resultado por clave y usa find para consultar una palabra ausente.')
  ], [W('map<K, V>', 'Mapa ordenado de claves únicas y valores asociados.', 'map<string, int> stock;'), W('pair', 'Agrupa dos valores accesibles con first y second.', 'pair<string, int> alta{"arroz", 4};'), W('find', 'Devuelve un iterador a la entrada o end() si la clave falta.', 'stock.find("pan") != stock.end()')],
  [X('La consulta aumenta el número de entradas', 'Los corchetes insertan si falta la clave.', 'Usa find o count para consultar.'), X('No se permite cambiar first', 'La clave determina la posición de la entrada en el mapa.', 'Modifica second para actualizar el valor.')], 'arreglos')),
  nivel('avanzado', C('recursion', 'Recursión', 'Descomponer un problema, definir un caso base y leer la pila de llamadas.', [
    S('Reducir hasta el caso base', 'Cada llamada calcula un problema menor. El caso base termina sin hacer otra llamada. Observa cómo se multiplican los resultados al volver.',
      ejemploCpp([], 'int factorial(int n) {\n    if (n <= 1) return 1;\n    return n * factorial(n - 1);\n}', 'cout << factorial(5) << endl;')),
    S('Consultar un vector sin copiarlo en cada llamada', 'Pasa el vector por referencia const y cambia únicamente el índice. Usa un caso base que se compruebe antes de acceder al elemento.',
      ejemploCpp(['vector'], 'int suma(const vector<int>& v, int i) {\n    if (i == v.size()) return 0;\n    return v[i] + suma(v, i + 1);\n}', 'vector<int> v{3, 1, 4};\ncout << suma(v, 0) << endl;')),
    S('Práctica de casos base', 'Escribe una función recursiva que cuente los pares de un vector. Prueba un vector vacío, uno con un solo número y otro con seis.')
  ], [W('pila de llamadas', 'Registra las invocaciones que todavía no han terminado.', 'suma(v, i + 1)'), W('caso base', 'Resuelve directamente el problema más pequeño.', 'if (i == v.size()) return 0;')],
  [X('Se alcanza el límite de llamadas', 'El argumento no avanza hacia el caso base.', 'Comprueba qué cambia en cada llamada.'), X('Se accede fuera del vector', 'La comprobación ocurre después de leer v[i].', 'Comprueba primero que el índice esté dentro del rango.')], 'funciones')),
  nivel('avanzado', C('proyecto-inventario', 'Proyecto guiado: inventario de biblioteca', 'Modelar movimientos, acumular existencias y producir un informe ordenado.', [
    S('1. Modelar y acumular movimientos', 'Registra el título y la cantidad de cada movimiento. El mapa conserva las existencias acumuladas por título.',
      ejemploCpp(['vector', 'map', 'string'], 'struct Movimiento { string titulo; int cantidad; };', 'vector<Movimiento> movimientos{{"Sol", 4}, {"Luna", 2}, {"Sol", -1}};\nmap<string, int> total;\nfor (const auto& m : movimientos) total[m.titulo] += m.cantidad;\nfor (const auto& [titulo, cantidad] : total) cout << titulo << ": " << cantidad << endl;')),
    S('2. Preparar el informe por existencias', 'Copia las entradas a un vector de filas. Ordena las filas por cantidad descendente y por título ascendente cuando haya empate.',
      ejemploCpp(['vector', 'map', 'string', 'algorithm'], 'struct Fila { string titulo; int cantidad; };', 'map<string, int> total{{"Sol", 3}, {"Luna", 2}, {"Cielo", 3}};\nvector<Fila> filas;\nfor (const auto& [titulo, cantidad] : total) filas.push_back({titulo, cantidad});\nstd::sort(filas.begin(), filas.end(), [](const Fila& a, const Fila& b) {\n    if (a.cantidad == b.cantidad) return a.titulo < b.titulo;\n    return a.cantidad > b.cantidad;\n});\nfor (const auto& f : filas) cout << f.titulo << ": " << f.cantidad << endl;')),
    S('3. Práctica de integración', 'Une los pasos. Rechaza los préstamos que dejen existencias negativas y prueba el informe con dos títulos empatados y un título desconocido.')
  ], [W('movimiento', 'Alta o baja de ejemplares de un título.', 'Movimiento{"Sol", -1}'), W('desempate', 'Segundo criterio cuando el criterio principal coincide.', 'return a.titulo < b.titulo;')],
  [X('Se sobrescribe el total de un título', 'La asignación reemplaza los movimientos anteriores.', 'Acumula con +=.'), X('El informe conserva el orden alfabético del mapa', 'Se imprimieron sus entradas directamente.', 'Pasa las filas al vector y ordénalas con el comparador.')], 'arreglos'))
);

/* Guías de consola. Los ejemplos de lectura llevan código y salida de referencia para que la
   vista pueda mostrarlos sin enviarlos al intérprete del Dojo. */
const javaConsola = (codigo, funciones = '', lee = false) =>
  (lee ? 'import java.util.Scanner;\n\n' : '') + 'public class Main {\n' +
  (funciones ? funciones + '\n\n' : '') + '    public static void main(String[] args) {\n' +
  codigo.split('\n').map(linea => '        ' + linea).join('\n') + '\n    }\n}';
const csharpConsola = (codigo, funciones = '', lista = false) =>
  'using System;\n' + (lista ? 'using System.Collections.Generic;\n' : '') + '\nclass Program {\n' +
  (funciones ? funciones + '\n\n' : '') + '    static void Main() {\n' +
  codigo.split('\n').map(linea => '        ' + linea).join('\n') + '\n    }\n}';
const dartConsola = (codigo, funciones = '', lee = false) =>
  (lee ? "import 'dart:io';\n\n" : '') + (funciones ? funciones + '\n\n' : '') + 'void main() {\n' +
  codigo.split('\n').map(linea => '  ' + linea).join('\n') + '\n}';

const temasConsola = [
  ['empezar', 'Tu primer programa', 'Identificar dónde empieza el programa y mostrar un saludo.'],
  ['mostrar', 'Mostrar en pantalla', 'Mostrar resultados en una línea o en varias.'],
  ['variables', 'Variables y tipos', 'Guardar y modificar valores con un tipo adecuado.'],
  ['operaciones', 'Operaciones y división', 'Calcular con enteros, restos y decimales.'],
  ['leer', 'Pedir datos', 'Leer una línea y convertirla antes de calcular.'],
  ['decisiones', 'Decisiones', 'Elegir una respuesta y comprobar el punto de corte.'],
  ['mientras', 'Repetir mientras', 'Avanzar hacia una condición de salida.'],
  ['para', 'Repetir contando', 'Controlar inicio, final y paso de un recorrido.'],
  ['arreglos', 'Colecciones', 'Guardar una serie de valores y recorrerla.'],
  ['funciones', 'Funciones', 'Separar un cálculo y usar su resultado más de una vez.'],
  ['texto', 'Trabajar con texto', 'Consultar, transformar y comparar cadenas.'],
  ['errores', 'Errores y entradas inválidas', 'Distinguir un error de sintaxis de un dato inválido y manejarlo.']
];
function guiaConsola(lang, nombre, intro, lecciones) {
  const capitulos = temasConsola.map(([id, titulo, objetivo], i) => {
    const { pasos, codigo, salida, entradas, terminos, error, ejercicio } = lecciones[i];
    const ejemplo = { ...E(codigo, '', entradas), salida, ejecutable: false };
    return C(id, titulo, objetivo, [
      { ...S('Cómo se hace', pasos), ejemploEstatico: ejemplo },
      S('Comprueba lo aprendido', ejercicio)
    ], terminos.map(t => W(...t)), [X(...error)]);
  });
  const chuleta = capitulos.map(c => [c.titulo, c.palabras.map(p => p.ejemplo).join('\n')]);
  return { lang, nombre, intro, capitulos, chuleta, ejecutable: false };
}

const java = guiaConsola('java', 'Java',
  'Aprende desde cero con programas de consola. Para probarlos, usa un JDK 17 o posterior. Guarda cada ejemplo en Main.java y ejecuta java Main.java.', [
  {
    pasos: ['Java agrupa los métodos dentro de clases. El archivo Main.java contiene la clase pública Main.', 'El método main es el punto de entrada. static permite que Java lo llame sin crear un objeto y void indica que el método no devuelve un valor.'],
    codigo: javaConsola('// Este comentario no se ejecuta.\nSystem.out.println("Hola, Java");'), salida: 'Hola, Java',
    terminos: [['class', 'Declara una clase, que agrupa código.', 'public class Main { }'], ['main', 'Método que arranca el programa.', 'public static void main(String[] args)'], ['//', 'Comentario hasta el final de la línea.', '// Un saludo']],
    error: ['javac rechaza el nombre del archivo', 'Al compilar con javac, el nombre del archivo debe coincidir con el de la clase pública.', 'Para compilar public class Main, guarda el archivo como Main.java. Para los ejemplos de esta guía basta java Main.java.'],
    ejercicio: 'Cambia el saludo por tu nombre. Mantén igual la firma de main y vuelve a ejecutar el archivo.'
  },
  {
    pasos: ['System.out es la salida de consola. println muestra un valor y salta de línea. print deja el cursor en la misma línea.', 'Las comillas delimitan texto. Cuando combinas texto con una suma, agrupa la suma para que se calcule primero.'],
    codigo: javaConsola('System.out.print("Total: ");\nSystem.out.println(3 + 4);\nSystem.out.println("3 + 4");'), salida: 'Total: 7\n3 + 4',
    terminos: [['print', 'Muestra texto sin salto final.', 'System.out.print("Total: ");'], ['println', 'Muestra un valor y salta de línea.', 'System.out.println(7);']],
    error: ['Aparece Total: 34', 'El primer + ya convirtió la expresión en texto.', 'Usa "Total: " + (3 + 4).'],
    ejercicio: 'Imprime dos etiquetas con su valor, una por línea. En una etiqueta calcula el valor antes de unirlo al texto.'
  },
  {
    pasos: ['int guarda enteros, double permite fracciones y boolean representa true o false. String guarda texto.', 'Declara el tipo antes del nombre. Puedes reasignar una variable compatible. Marca con final un valor que debe conservarse.'],
    codigo: javaConsola('String nombre = "Ana";\nint puntos = 8;\nfinal int meta = 10;\npuntos += 2;\nboolean logro = puntos >= meta;\nSystem.out.println(nombre + ": " + logro);'), salida: 'Ana: true',
    terminos: [['int', 'Tipo entero de 32 bits con signo.', 'int puntos = 8;'], ['final', 'Impide reasignar la variable.', 'final int meta = 10;']],
    error: ['No se puede asignar 3.5 a int', '3.5 tiene parte decimal y es double.', 'Declara double para conservar la fracción.'],
    ejercicio: 'Guarda un saldo entero, añade 5 y calcula si alcanzó una meta. Repite con un saldo inicial que quede por debajo.'
  },
  {
    pasos: ['Con dos operandos enteros, / descarta la parte fraccionaria hacia cero. % da el resto de esa división.', 'Para obtener un decimal, convierte un operando a double antes de dividir. Usa paréntesis para agrupar.'],
    codigo: javaConsola('int total = 17, personas = 5;\nSystem.out.println(total / personas);\nSystem.out.println(total % personas);\nSystem.out.println((double) total / personas);'), salida: '3\n2\n3.4',
    terminos: [['%', 'Resto de la división.', '17 % 5'], ['(double)', 'Convierte un valor a double.', '(double) total / personas']],
    error: ['El resultado decimal ya perdió su fracción', 'La división se hizo con enteros antes de la conversión.', 'Convierte total antes de dividir.'],
    ejercicio: 'Reparte 23 fichas entre 4 personas. Comprueba el resultado con cociente por divisor más resto.'
  },
  {
    pasos: ['Scanner puede leer System.in. nextLine recoge los caracteres hasta el salto de línea y devuelve un String.', 'trim elimina espacios de los extremos. Integer.parseInt convierte el texto de un entero a int. En el capítulo de errores se maneja la entrada inválida.'],
    codigo: javaConsola('Scanner entrada = new Scanner(System.in);\nString nombre = entrada.nextLine();\nint edad = Integer.parseInt(entrada.nextLine().trim());\nSystem.out.println(nombre + " tendrá " + (edad + 1));', '', true), entradas: ['Luz', '19'], salida: 'Luz tendrá 20',
    terminos: [['nextLine()', 'Lee una línea de texto.', 'String nombre = entrada.nextLine();'], ['parseInt', 'Convierte texto a entero o lanza una excepción.', 'Integer.parseInt("19")']],
    error: ['nextLine devuelve una cadena vacía al mezclar lecturas', 'nextInt deja el salto de línea pendiente.', 'Lee con nextLine y convierte explícitamente.'],
    ejercicio: 'Lee dos enteros en líneas distintas. Muestra su suma. Prueba con 0 y con un valor negativo.'
  },
  {
    pasos: ['if ejecuta su bloque si la condición es true. else se ejecuta si es false.', 'En el ejemplo, una nota igual a 5 entra en la primera rama porque la comparación es inclusiva.'],
    codigo: javaConsola('int nota = 5;\nif (nota >= 5) {\n    System.out.println("Aprobado");\n} else {\n    System.out.println("Por reforzar");\n}'), salida: 'Aprobado',
    terminos: [['>=', 'Compara incluyendo el límite.', 'nota >= 5'], ['&&', 'Exige que ambas condiciones sean ciertas.', 'nota >= 0 && nota <= 10']],
    error: ['Con 5 dice Por reforzar', 'La condición nota > 5 excluye el 5.', 'Prueba con 4, 5 y 6 al elegir el operador.'],
    ejercicio: 'Añade una rama previa que rechace notas fuera de 0 a 10. Prueba el 0, el 10 y el 11.'
  },
  {
    pasos: ['while revisa su condición antes de cada vuelta. Si ya es falsa al comenzar, el bloque se ejecuta cero veces.', 'En cada vuelta se muestra el contador y después se reduce. Así la condición se volverá falsa.'],
    codigo: javaConsola('int quedan = 3;\nwhile (quedan > 0) {\n    System.out.println(quedan);\n    quedan--;\n}\nSystem.out.println("Listo");'), salida: '3\n2\n1\nListo',
    terminos: [['while', 'Repite mientras la condición se cumpla.', 'while (quedan > 0) { quedan--; }'], ['--', 'Resta una unidad.', 'quedan--;']],
    error: ['El conteo no termina', 'El contador se mantiene igual o crece.', 'Comprueba qué instrucción lo acerca a cero.'],
    ejercicio: 'Empieza en 0 y luego en 1. Comprueba cuántas veces aparece el número antes del mensaje final.'
  },
  {
    pasos: ['El for reúne inicio, condición y actualización. La condición se comprueba antes del cuerpo.', 'Aquí i empieza en 1. i <= 4 incluye el 4 y la actualización i++ permite llegar al siguiente valor.'],
    codigo: javaConsola('int suma = 0;\nfor (int i = 1; i <= 4; i++) {\n    suma += i;\n}\nSystem.out.println(suma);'), salida: '10',
    terminos: [['for', 'Organiza un recorrido contado.', 'for (int i = 0; i < 4; i++) { }'], ['+=', 'Suma al acumulador y guarda el resultado.', 'suma += i;']],
    error: ['El total parece quedarse corto', 'Una condición i < 4 excluye el último valor.', 'Usa <= cuando 4 sea un valor por incluir.'],
    ejercicio: 'Suma solo los pares de 2 a 8 cambiando el inicio y el paso del bucle.'
  },
  {
    pasos: ['Un arreglo int[] guarda una cantidad fija de enteros. El primer índice es 0 y el último es longitud menos uno.', 'El for mejorado entrega cada valor sin que tengas que calcular su índice. Usa un for con índice cuando necesites cambiar posiciones.'],
    codigo: javaConsola('int[] datos = {3, 1, 4};\nint suma = 0;\nfor (int valor : datos) {\n    suma += valor;\n}\nSystem.out.println(datos[0]);\nSystem.out.println(suma);'), salida: '3\n8',
    terminos: [['int[]', 'Declara un arreglo de enteros.', 'int[] datos = {3, 1, 4};'], ['length', 'Cantidad de posiciones del arreglo.', 'datos.length']],
    error: ['ArrayIndexOutOfBoundsException al acceder al último elemento', 'Se usó length como índice.', 'Comprueba que length sea positivo y usa length - 1.'],
    ejercicio: 'Recorre un arreglo de cuatro números y cuenta los positivos. Prueba también con el arreglo vacío.'
  },
  {
    pasos: ['Declara un método static dentro de Main para llamarlo desde main. Escribe el tipo de retorno antes del nombre.', 'Los parámetros reciben los datos. return devuelve el resultado al lugar que hizo la llamada.'],
    codigo: javaConsola('System.out.println(area(3, 4));\nSystem.out.println(area(0, 5));',
      '    static int area(int base, int altura) {\n        return base * altura;\n    }'), salida: '12\n0',
    terminos: [['parámetro', 'Variable que recibe un dato de la llamada.', 'static int area(int base, int altura)'], ['return', 'Devuelve el resultado y termina el método.', 'return base * altura;']],
    error: ['El método declarado int no compila', 'Un camino del método termina sin devolver un valor.', 'Añade return en todos los caminos.'],
    ejercicio: 'Escribe un método perimetro y llámalo para un rectángulo de 4 por 6 y otro de 3 por 3.'
  },
  {
    pasos: ['String no se modifica en el sitio. trim y toUpperCase devuelven otras cadenas.', 'equals compara el contenido de dos cadenas. El operador == compara si son el mismo objeto.'],
    codigo: javaConsola('String original = " sol ";\nString limpia = original.trim();\nSystem.out.println(limpia.toUpperCase(java.util.Locale.ROOT));\nSystem.out.println(limpia.equals("sol"));\nSystem.out.println(limpia.length());'), salida: 'SOL\ntrue\n3',
    terminos: [['equals', 'Compara el contenido de dos cadenas.', 'limpia.equals("sol")'], ['trim', 'Devuelve una cadena sin espacios simples en los extremos.', 'original.trim()']],
    error: ['Dos textos iguales parecen distintos', 'Se compararon las referencias con ==.', 'Usa equals para comprobar el contenido.'],
    ejercicio: 'Quita los espacios de dos entradas y compara su contenido. Prueba un caso idéntico y otro distinto.'
  },
  {
    pasos: ['La compilación detecta sintaxis inválida. Una excepción en ejecución puede ocurrir aunque el programa compile.', 'Captura NumberFormatException alrededor de la conversión. Maneja ese caso sin esconder errores de otras partes.'],
    codigo: javaConsola('Scanner entrada = new Scanner(System.in);\ntry {\n    int n = Integer.parseInt(entrada.nextLine().trim());\n    System.out.println(n * 2);\n} catch (NumberFormatException error) {\n    System.out.println("Escribe un entero");\n}', '', true), entradas: ['azul'], salida: 'Escribe un entero',
    terminos: [['try', 'Rodea la operación que puede fallar.', 'try { Integer.parseInt(texto); }'], ['catch', 'Maneja una excepción del tipo indicado.', 'catch (NumberFormatException error) { }']],
    error: ['Un texto inesperado termina el programa', 'parseInt lanzó NumberFormatException y nadie la manejó.', 'Define qué salida mostrar ante ese error de entrada.'],
    ejercicio: 'Prueba con 4, con «azul» y con una línea vacía. Verifica qué rama se ejecuta en cada caso.'
  }
]);

const csharp = guiaConsola('csharp', 'C#',
  'Aprende con programas de consola. Instalado el SDK de .NET 8 o posterior, crea un proyecto con dotnet new console, sustituye Program.cs por un ejemplo y usa dotnet run.', [
  {
    pasos: ['En esta guía usamos una clase Program y un método Main explícito. .NET comienza por ese método estático.', 'using System permite usar Console sin escribir el nombre completo System.Console. Los comentarios con // se leen en el código y no se ejecutan.'],
    codigo: csharpConsola('// Primer programa.\nConsole.WriteLine("Hola, C#");'), salida: 'Hola, C#',
    terminos: [['using System', 'Permite usar los nombres de ese espacio de nombres.', 'using System;'], ['Main', 'Método que arranca el programa.', 'static void Main()']],
    error: ['El proyecto conserva otro programa de inicio', 'Quedó código de nivel superior del proyecto inicial junto al Main del ejemplo.', 'Reemplaza el contenido completo de Program.cs.'],
    ejercicio: 'Cambia el saludo y añade una segunda línea con lo que quieres aprender.'
  },
  {
    pasos: ['WriteLine muestra y luego salta de línea. Write muestra sin saltar.', 'Una cadena con $ antes de las comillas acepta expresiones dentro de llaves. La expresión se evalúa y su resultado se incorpora a la salida.'],
    codigo: csharpConsola('Console.Write("Total: ");\nConsole.WriteLine(3 + 4);\nConsole.WriteLine($"El doble de 5 es {5 * 2}");'), salida: 'Total: 7\nEl doble de 5 es 10',
    terminos: [['Console.Write', 'Muestra texto sin salto final.', 'Console.Write("Total: ");'], ['$"..."', 'Interpola expresiones en una cadena.', '$"Total: {3 + 4}"']],
    error: ['Se ven las llaves y el nombre de la variable', 'La cadena carece del prefijo $.', 'Coloca $ inmediatamente antes de las comillas.'],
    ejercicio: 'Muestra una línea con dos números interpolados y una segunda línea con su suma.'
  },
  {
    pasos: ['int representa enteros, bool condiciones y string texto. El tipo string se escribe en minúscula en C#.', 'Una variable puede cambiar. const indica un valor conocido durante la compilación y que no se reasigna.'],
    codigo: csharpConsola('string nombre = "Ana";\nint puntos = 8;\nconst int meta = 10;\npuntos += 2;\nbool logro = puntos >= meta;\nConsole.WriteLine($"{nombre}: {(logro ? "sí" : "no")}");'), salida: 'Ana: sí',
    terminos: [['bool', 'Valor true o false.', 'bool logro = puntos >= meta;'], ['const', 'Declara un valor fijo en la compilación.', 'const int meta = 10;']],
    error: ['El compilador rechaza un valor «12» en una variable int', 'Las comillas crean texto.', 'Escribe 12 sin comillas si ya sabes el número.'],
    ejercicio: 'Declara un precio y una cantidad. Muestra el total y si supera un presupuesto fijo.'
  },
  {
    pasos: ['La división de enteros descarta la parte fraccionaria hacia cero. % calcula el resto.', 'Convierte un operando a double para dividir con decimales. El resultado usa el formato regional cuando se imprime sin especificar una cultura.'],
    codigo: csharpConsola('int total = 17, personas = 5;\nConsole.WriteLine(total / personas);\nConsole.WriteLine(total % personas);\nConsole.WriteLine(((double)total / personas).ToString(System.Globalization.CultureInfo.InvariantCulture));'), salida: '3\n2\n3.4',
    terminos: [['/', 'Divide según el tipo de sus operandos.', 'total / personas'], ['(double)', 'Convierte a coma flotante de doble precisión.', '(double)total / personas']],
    error: ['Guardar 17 / 5 en double produce 3', 'El cálculo de enteros se hizo antes de guardar el valor.', 'Convierte un operando antes de dividir.'],
    ejercicio: 'Calcula cuántas cajas de 6 botellas llenas con 29 botellas. Muestra también cuántas sobran.'
  },
  {
    pasos: ['Console.ReadLine recoge una línea. Devuelve null si ya no hay entrada.', 'int.TryParse intenta convertirla y devuelve true si pudo. out int n declara el lugar donde queda el valor convertido.'],
    codigo: csharpConsola('string? texto = Console.ReadLine();\nif (int.TryParse(texto, out int n)) {\n    Console.WriteLine(n * 2);\n} else {\n    Console.WriteLine("Escribe un entero");\n}'), entradas: ['12'], salida: '24',
    terminos: [['ReadLine()', 'Lee una línea o devuelve null al final de la entrada.', 'Console.ReadLine()'], ['out', 'Permite recibir un valor calculado por el método.', 'int.TryParse(texto, out int n)']],
    error: ['La aplicación usa el cero como si la conversión fuera válida', 'Se leyó el resultado sin verificar el bool de TryParse.', 'Usa n dentro de la rama de conversión correcta.'],
    ejercicio: 'Ejecuta el ejemplo con 0, -3 y «tres». Comprueba que solo el último recibe el mensaje de error.'
  },
  {
    pasos: ['if comprueba una condición booleana. else if añade otra posibilidad y else cubre lo restante.', 'Comprueba primero las notas inválidas. El valor 5 cumple >= 5.'],
    codigo: csharpConsola('int nota = 5;\nif (nota < 0 || nota > 10) {\n    Console.WriteLine("Nota inválida");\n} else if (nota >= 5) {\n    Console.WriteLine("Aprobado");\n} else {\n    Console.WriteLine("Por reforzar");\n}'), salida: 'Aprobado',
    terminos: [['else if', 'Prueba otra condición cuando la anterior fue falsa.', 'else if (nota >= 5) { }'], ['||', 'Basta con que una condición sea cierta.', 'nota < 0 || nota > 10']],
    error: ['11 aparece como aprobado', 'Se comprobó solo el umbral de aprobación.', 'Rechaza primero valores fuera de 0 a 10.'],
    ejercicio: 'Prueba con -1, 4, 5, 10 y 11. Anota cuál de las tres ramas atiende cada valor.'
  },
  {
    pasos: ['while repite su bloque mientras la condición sea verdadera. La condición se revisa antes de entrar.', 'Acumula el valor antes de reducirlo para incluir el número actual. Al llegar a 0, se imprime la suma.'],
    codigo: csharpConsola('int n = 4, suma = 0;\nwhile (n > 0) {\n    suma += n;\n    n--;\n}\nConsole.WriteLine(suma);'), salida: '10',
    terminos: [['while', 'Repite con la condición al principio.', 'while (n > 0) { n--; }'], ['n--', 'Disminuye n en una unidad.', 'n--;']],
    error: ['La suma no incluye el número inicial', 'Se decrementó antes de sumar.', 'Suma el valor actual antes de cambiarlo.'],
    ejercicio: 'Ejecuta con n igual a 0, 1 y 5. Anticipa el número de vueltas y la suma.'
  },
  {
    pasos: ['Usa un for cuando conoces el intervalo de índices. Declara el contador cerca de donde lo vas a usar.', 'i < 3 hace que el contador pase por 0, 1 y 2. Ese recorrido encaja con tres elementos indexados desde cero.'],
    codigo: csharpConsola('for (int i = 0; i < 3; i++) {\n    Console.WriteLine($"{i}: {i * i}");\n}'), salida: '0: 0\n1: 1\n2: 4',
    terminos: [['for', 'Organiza inicio, condición y paso.', 'for (int i = 0; i < 3; i++) { }'], ['i++', 'Incrementa el contador.', 'i++;']],
    error: ['Se imprimen cuatro líneas', 'i <= 3 incluye el 3.', 'Deja i < 3 para recorrer tres posiciones desde 0.'],
    ejercicio: 'Imprime los cuadrados de 1 a 5. Haz una segunda versión que recorra el intervalo al revés.'
  },
  {
    pasos: ['List<int> guarda enteros y puede crecer con Add. Un arreglo int[] tiene longitud fija.', 'foreach recorre sus valores en orden. Count devuelve la cantidad de elementos actuales de la lista.'],
    codigo: csharpConsola('var datos = new List<int> { 3, 1 };\ndatos.Add(4);\nint suma = 0;\nforeach (int valor in datos) {\n    suma += valor;\n}\nConsole.WriteLine($"{datos.Count}: {suma}");', '', true), salida: '3: 8',
    terminos: [['List<int>', 'Lista de enteros que puede crecer.', 'var datos = new List<int>();'], ['foreach', 'Recorre los elementos sin manejar índices.', 'foreach (int valor in datos) { }']],
    error: ['El recorrido se interrumpe al añadir un elemento', 'Se modificó el tamaño de la lista dentro de foreach.', 'Termina el recorrido antes de cambiar la lista.'],
    ejercicio: 'Añade un número negativo a una lista y cuenta cuántos números positivos quedan.'
  },
  {
    pasos: ['Un método puede calcular un resultado sin preguntar ni imprimir nada. Así puedes comprobarlo con entradas distintas.', 'El método del ejemplo recibe dos int y devuelve otro int. Main decide cómo mostrar el resultado.'],
    codigo: csharpConsola('Console.WriteLine(Area(3, 4));\nConsole.WriteLine(Area(0, 5));',
      '    static int Area(int ancho, int alto) {\n        return ancho * alto;\n    }'), salida: '12\n0',
    terminos: [['static', 'Permite llamar al método desde Main sin crear un objeto.', 'static int Area(int ancho, int alto)'], ['return', 'Devuelve un valor al código que llamó.', 'return ancho * alto;']],
    error: ['La llamada no coincide con el método', 'Falta un argumento o es de un tipo incompatible.', 'Compara la llamada con la firma y el orden de los parámetros.'],
    ejercicio: 'Añade un método Maximo que reciba dos enteros. Prueba valores iguales y dos negativos.'
  },
  {
    pasos: ['Trim devuelve el texto sin espacios en los extremos. ToUpperInvariant transforma a mayúsculas con reglas independientes de la configuración regional.', 'StringComparison.Ordinal compara caracteres de forma exacta. Usa OrdinalIgnoreCase cuando el contrato admita diferencias de mayúsculas.'],
    codigo: csharpConsola('string limpia = " sol ".Trim();\nConsole.WriteLine(limpia.ToUpperInvariant());\nConsole.WriteLine(string.Equals(limpia, "sol", StringComparison.Ordinal) ? "sí" : "no");\nConsole.WriteLine(limpia.Length);'), salida: 'SOL\nsí\n3',
    terminos: [['Trim()', 'Quita espacios de los extremos en el resultado.', '" sol ".Trim()'], ['Length', 'Longitud de la cadena en unidades UTF-16.', 'limpia.Length']],
    error: ['Trim no parece tener efecto', 'Las cadenas son inmutables y se ignoró el resultado.', 'Guarda el texto devuelto por Trim.'],
    ejercicio: 'Compara una palabra ingresada con una referencia, primero en modo exacto y luego ignorando mayúsculas.'
  },
  {
    pasos: ['Para datos ingresados por personas, valida sin excepción cuando puedas. Aquí se usa la excepción para mostrar cómo manejar texto rechazado por int.Parse.', 'FormatException señala un formato inválido. Un entero demasiado grande puede producir OverflowException.'],
    codigo: csharpConsola('string texto = Console.ReadLine() ?? "";\ntry {\n    Console.WriteLine(int.Parse(texto));\n} catch (FormatException) {\n    Console.WriteLine("Formato inválido");\n} catch (OverflowException) {\n    Console.WriteLine("Número fuera de rango");\n}'), entradas: ['sol'], salida: 'Formato inválido',
    terminos: [['??', 'Elige el valor de la derecha si el izquierdo es null.', 'Console.ReadLine() ?? ""'], ['catch', 'Maneja el tipo de excepción especificado.', 'catch (FormatException) { }']],
    error: ['Un número enorme termina el programa', 'Se capturó solo el formato inválido.', 'Maneja OverflowException o usa TryParse.'],
    ejercicio: 'Prueba con 8, «sol» y un entero de 20 cifras. Identifica qué salida corresponde a cada error.'
  }
]);

const dart = guiaConsola('dart', 'Dart',
  'Aprende con programas de consola en Dart 3 o posterior. Guarda cada ejercicio en un archivo como main.dart y usa dart run main.dart. Estos ejemplos de consola usan dart:io cuando leen entradas.', [
  {
    pasos: ['La ejecución comienza en main. void indica que la función no devuelve un valor.', 'Escribe las instrucciones entre llaves. Las comillas simples y dobles son válidas para el texto.'],
    codigo: dartConsola("// Este comentario no se ejecuta.\nprint('Hola, Dart');"), salida: 'Hola, Dart',
    terminos: [['void main()', 'Punto de entrada de un programa de consola.', 'void main() { }'], ['print', 'Muestra un valor y un salto de línea.', "print('Hola');"]],
    error: ['Dart no encuentra main', 'La función de entrada carece del nombre exacto o quedó dentro de otra función.', 'Declara void main() al nivel del archivo.'],
    ejercicio: 'Cambia el texto del ejemplo. Declara una segunda instrucción que imprima el nombre de tu ficha o curso.'
  },
  {
    pasos: ['print imprime un valor con salto de línea. stdout.write permite mostrar algo sin salto.', 'Con ${...} puedes incorporar el valor de una expresión en una cadena. Para una variable simple basta $nombre.'],
    codigo: dartConsola("stdout.write('Total: ');\nprint(3 + 4);\nprint('El doble de 5 es ${5 * 2}');", '', true), salida: 'Total: 7\nEl doble de 5 es 10',
    terminos: [['stdout.write', 'Muestra en consola sin añadir un salto.', "stdout.write('Total: ');"], ['${...}', 'Inserta el resultado de una expresión en el texto.', "'Total: ${3 + 4}'"]],
    error: ['stdout no está disponible', 'stdout pertenece a dart:io.', "Añade import 'dart:io'; al comienzo del archivo."],
    ejercicio: 'Crea un total interpolado y cambia los sumandos. Comprueba que la etiqueta y el resultado siguen en la misma línea.'
  },
  {
    pasos: ['int guarda enteros, double admite decimales y bool guarda true o false. String es texto.', 'var deja que Dart infiera el tipo, pero ese tipo sigue aplicándose al reasignar. final permite asignar una sola vez, incluso con un valor que solo se conoce al ejecutar. const exige que el valor se conozca al compilar.'],
    codigo: dartConsola("final nombre = 'Ana';\nvar puntos = 8;\nconst meta = 10;\npuntos += 2;\nbool logro = puntos >= meta;\nprint('$nombre: $logro');"), salida: 'Ana: true',
    terminos: [['var', 'Infiere el tipo a partir del valor inicial.', 'var puntos = 8;'], ['final', 'Impide asignar otro valor después.', "final nombre = 'Ana';"], ['const', 'Declara un valor fijo conocido en la compilación.', 'const meta = 10;']],
    error: ['Se intenta asignar texto a un entero inferido', 'var puntos = 8 infirió int.', 'Mantén el tipo o declara otra variable para el texto.'],
    ejercicio: 'Declara una variable para el precio y otra para la cantidad. Calcula el total y si supera una meta.'
  },
  {
    pasos: ['En Dart, / devuelve un double. ~/ divide y descarta la parte fraccionaria hacia cero.', 'El operador % obtiene el módulo. Los tres cálculos del ejemplo parten de los mismos dos enteros positivos.'],
    codigo: dartConsola("const total = 17, personas = 5;\nprint(total ~/ personas);\nprint(total % personas);\nprint(total / personas);"), salida: '3\n2\n3.4',
    terminos: [['~/', 'División con cociente entero.', '17 ~/ 5'], ['/', 'División con resultado double.', '17 / 5']],
    error: ['El compilador no deja guardar 17 / 5 en int', 'El resultado tiene tipo double.', 'Usa ~/ cuando el contrato pide el cociente entero.'],
    ejercicio: 'Reparte 23 unidades entre 4. Imprime cuánto recibe cada persona y cuánto queda.'
  },
  {
    pasos: ['stdin.readLineSync() lee una línea y devuelve String?. El signo ? indica que al terminar la entrada podría devolver null.', 'Usa ?? para disponer de un texto alternativo e int.tryParse para convertir. Un resultado null indica que la conversión falló.'],
    codigo: dartConsola("final texto = stdin.readLineSync() ?? '';\nfinal n = int.tryParse(texto.trim());\nif (n != null) {\n  print(n * 2);\n} else {\n  print('Escribe un entero');\n}", '', true), entradas: ['12'], salida: '24',
    terminos: [['String?', 'Texto que también admite null.', 'String? linea = stdin.readLineSync();'], ['int.tryParse', 'Convierte texto a int o devuelve null.', "int.tryParse('12')"]],
    error: ['No se puede multiplicar un int? sin comprobarlo', 'El posible null no es un entero.', 'Verifica n != null antes de usar n en el cálculo.'],
    ejercicio: 'Da como entrada -3, 0 y «tres». Comprueba que cero pasa la prueba de null.'
  },
  {
    pasos: ['if elige un bloque según una condición booleana. else cubre el resultado contrario.', 'Comprueba primero que la nota esté entre 0 y 10. Una nota exactamente igual a 5 se aprueba.'],
    codigo: dartConsola("const nota = 5;\nif (nota < 0 || nota > 10) {\n  print('Nota inválida');\n} else if (nota >= 5) {\n  print('Aprobado');\n} else {\n  print('Por reforzar');\n}"), salida: 'Aprobado',
    terminos: [['if', 'Ejecuta su bloque si la condición es true.', 'if (nota >= 5) { }'], ['||', 'Indica que al menos una condición debe cumplirse.', 'nota < 0 || nota > 10']],
    error: ['5 aparece como Por reforzar', 'La comparación > no incluye el punto de corte.', 'Usa >= para incluir el 5.'],
    ejercicio: 'Prueba cinco valores: -1, 4, 5, 10 y 11. Anota cuáles son rechazados.'
  },
  {
    pasos: ['while revisa la condición al comienzo de cada vuelta. El ejemplo reduce quedan para detenerse.', 'El mensaje final está fuera del bucle. Se imprime incluso si el contador empieza en cero.'],
    codigo: dartConsola("var quedan = 3;\nwhile (quedan > 0) {\n  print(quedan);\n  quedan--;\n}\nprint('Listo');"), salida: '3\n2\n1\nListo',
    terminos: [['while', 'Repite mientras su condición sea verdadera.', 'while (quedan > 0) { quedan--; }'], ['--', 'Resta una unidad.', 'quedan--;']],
    error: ['No termina nunca', 'La condición no cambia o el contador va en la dirección opuesta.', 'Verifica que disminuya y que la condición use > 0.'],
    ejercicio: 'Empieza en 0, 1 y 4. Después cambia el programa para acumular e imprimir una suma.'
  },
  {
    pasos: ['for es apropiado si sabes cómo contar las vueltas. Este for incluye los valores de 1 a 4.', 'Declara suma antes del bucle para que conserve el acumulado entre vueltas y esté disponible al final.'],
    codigo: dartConsola("var suma = 0;\nfor (var i = 1; i <= 4; i++) {\n  suma += i;\n}\nprint(suma);"), salida: '10',
    terminos: [['for', 'Agrupa los tres pasos del contador.', 'for (var i = 1; i <= 4; i++) { }'], ['+=', 'Agrega al valor que ya contiene una variable.', 'suma += i;']],
    error: ['Solo se conserva el último valor', 'El acumulador vuelve a declararse y empezar dentro de cada vuelta.', 'Decláralo antes del for.'],
    ejercicio: 'Suma los múltiplos de 3 entre 3 y 12. Usa un paso de 3 y confirma los cuatro valores incluidos.'
  },
  {
    pasos: ['List<int> conserva los valores en su orden. El primer índice es 0.', 'final fija la variable, pero una lista mutable admite add. El bucle for in recorre los elementos sin manejar índices.'],
    codigo: dartConsola("final datos = <int>[3, 1];\ndatos.add(4);\nvar suma = 0;\nfor (final valor in datos) {\n  suma += valor;\n}\nprint('${datos.length}: $suma');"), salida: '3: 8',
    terminos: [['<int>[]', 'Crea una lista de enteros.', 'final datos = <int>[];'], ['add', 'Añade un elemento a una lista que puede crecer.', 'datos.add(4);']],
    error: ['Intentar añadir a una lista const falla', 'Una lista const es inmutable.', 'Crea una lista mutable con un literal sin const.'],
    ejercicio: 'Guarda cuatro números y cuenta los que sean mayores que 0. Prueba con la lista vacía.'
  },
  {
    pasos: ['Una función puede declararse fuera de main. Los tipos de los parámetros y del retorno describen su contrato.', 'return entrega el valor al código que llama. Una misma función sirve para varias entradas.'],
    codigo: dartConsola("print(area(3, 4));\nprint(area(0, 5));", "int area(int ancho, int alto) {\n  return ancho * alto;\n}"), salida: '12\n0',
    terminos: [['int area(…)', 'Declara una función que devuelve un int.', 'int area(int ancho, int alto)'], ['return', 'Devuelve el valor al llamador.', 'return ancho * alto;']],
    error: ['No hay retorno en uno de los caminos', 'Una función int debe devolver un entero en todos los caminos normales.', 'Incluye un return después de la condición si hace falta.'],
    ejercicio: 'Escribe una función doble y otra que compruebe si un número es par. Llámalas con 0 y con -3.'
  },
  {
    pasos: ['Las cadenas no se modifican en el sitio. trim y toUpperCase devuelven nuevas cadenas.', '== compara el contenido de String. length cuenta unidades UTF-16. Para obtener el número de puntos de código usa runes.length.'],
    codigo: dartConsola("final limpia = ' sol '.trim();\nprint(limpia.toUpperCase());\nprint(limpia == 'sol');\nprint(limpia.length);"), salida: 'SOL\ntrue\n3',
    terminos: [['trim()', 'Elimina espacios en los extremos del resultado.', "' sol '.trim()"], ['==', 'Para cadenas, compara su contenido.', "limpia == 'sol'"]],
    error: ['Sigue apareciendo el texto anterior', 'Se ignoró la cadena devuelta por trim.', 'Guarda el resultado y usa esa variable al mostrarlo.'],
    ejercicio: 'Compara una entrada con una palabra de referencia. Añade una segunda comparación que normalice las mayúsculas.'
  },
  {
    pasos: ['int.parse lanza FormatException si el texto incumple el formato esperado. Un bloque on puede manejar esa excepción concreta.', 'En un programa interactivo, int.tryParse también permite manejar entradas inválidas mediante null. El ejemplo muestra la alternativa con excepción.'],
    codigo: dartConsola("final linea = stdin.readLineSync() ?? '';\ntry {\n  print(int.parse(linea.trim()));\n} on FormatException {\n  print('Escribe un entero');\n}", '', true), entradas: ['sol'], salida: 'Escribe un entero',
    terminos: [['try', 'Intenta el bloque que podría fallar.', 'try { int.parse(texto); }'], ['on FormatException', 'Atiende solo ese tipo de excepción.', 'on FormatException { }']],
    error: ['La aplicación termina al leer una palabra', 'El formato inválido lanzó una excepción sin manejar.', 'Usa tryParse o captura FormatException cerca de la conversión.'],
    ejercicio: 'Prueba con 42, con una línea vacía y con «sol». Cambia el ejemplo a tryParse y conserva la misma salida.'
  }
]);

const guias = { ps, py, cpp, java, csharp, dart };
const LANGS = ['ps', 'py', 'cpp'];
const LANGS_GUIAS = Object.keys(guias);
/* Para ejecutar un ejemplo: en C++, si no hay main, se completa (con los include que haga falta) */
function prepara(codigo, lang, D) { return lang === 'cpp' && !/\bmain\s*\(/.test(codigo) ? D.completo(codigo, 'cpp') : codigo; }
/* Todas las palabras de una guía, en orden alfabético, para el diccionario */
function diccionario(lang) {
  const g = guias[lang], out = [];
  g.capitulos.forEach(c => c.palabras.forEach(w => out.push(Object.assign({ capitulo: c.id, tituloCapitulo: c.titulo }, w))));
  return out.sort((a, b) => a.palabra.localeCompare(b.palabra, 'es'));
}
const Estudio = { guias, LANGS, LANGS_GUIAS, prepara, diccionario, corrigeMatriz, buscaEnOrden, MATRIZ_EJ, MATRIZ_EXTRA };
if (typeof module !== 'undefined' && module.exports) module.exports = Estudio; else raiz.Estudio = Estudio;
})(typeof window !== 'undefined' ? window : globalThis);
