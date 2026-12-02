# Auditoría de lenguajes del Dojo

2 de diciembre de 2026 · Rama lab-auditoria

El corpus compara la salida completa y comprueba la categoría y la línea de los
diagnósticos. En el motor propio, ErrorDojo distingue sintaxis, ejecución, limitación,
recursos y fallos internos. La categoría limitacion identifica una capacidad que falta
en el Dojo. La línea se numera desde 1. Ante un bloque o literal sin cerrar, se
señala la apertura cuando se puede identificar.

El motor propio reconoce un subconjunto. Un diagnóstico nuevo de limitación
identifica las formas cubiertas en esta auditoría. Todavía pueden quedar formas
válidas fuera del subconjunto que caigan en un diagnóstico general del lector.
La categoría se puede consultar al llamar motor.js. El Worker del paso a paso
serializa el mensaje, la pista y la línea, así que la interfaz actual muestra
la explicación de la limitación a través del mensaje.

## C++

Motor propio con paso a paso. Las pruebas ejecutan programas completos C++17 con
main. El corpus también tiene una salida de referencia escrita a mano para cada
programa que el Dojo aún no ejecuta.

Se compilaron los 14 programas con MSVC 14.51, con /std:c++17 y /EHsc.
Los 14 ejecutables dieron la salida prevista. La comparación normalizó solo
los finales de línea de Windows.

| Programa | Resultado en el Dojo |
| --- | --- |
| Variables, cin, cout, if y for | Suma los pares hasta 8 y muestra 20. |
| Struct, vector de registros, referencias, string y map | Modifica los registros por referencia y recorre las claves en orden. |
| Clase, constructor y recursión | Calcula 3 a la cuarta potencia. |
| sort, reverse y comparador lambda | Ordena el vector con los iteradores de inicio y fin. |
| getline(cin >> ws, texto), fixed, setprecision y setw | Consume el espacio del flujo antes de getline y conserva el ancho y los decimales. |
| Sobrecarga de funciones | Limitación en la línea 3. La tabla del motor conserva una función por nombre. |
| Herencia | Limitación en la línea 4, donde empieza la lista de bases. Los objetos del motor no tienen clases base C++. |
| Métodos virtuales | Limitación en la línea 3. No hay despacho virtual. |
| Plantillas | Limitación en la línea 2. El lector no instancia tipos ni funciones genéricas. |
| find de algorithm | Limitación en la línea 7. Existe un adaptador para sort y reverse, y faltan otros algoritmos de la biblioteca. |
| Lambda con captura | Limitación en la línea 5. Las lambdas C++ del motor no guardan variables capturadas. |
| Excepciones | Limitación en la línea 5. La máquina no implementa try, throw y catch de C++. |
| Macros | Limitación en la línea 2. Antes se saltaban todas las directivas, incluida la definición de la macro. |
| printf | Limitación en la línea 2. C++ puede usar esta función de cstdio. El Dojo no implementa su formateador. |

La corrección de getline usa el mismo búfer que cin. Antes, el motor exigía
literalmente cin como primer argumento, impidiendo usar la expresión cin >> ws.
Se comprobó también que un punto y coma ausente señala la línea de la instrucción
y que un nombre sin declarar sigue siendo un error del programa.

Los iteradores de map probados permiten consultar find y end y leer second con
la flecha. Los iteradores de vector probados sirven para sort y reverse. Todavía
faltan el incremento y la desreferencia general de iteradores. Las cabeceras
de sistema entre ángulos se aceptan como parte del fuente. El motor usa sus
propias funciones y tipos, y no abre ni comprueba esas cabeceras.

### Opciones para ejecutar C++ de verdad

| Opción | Descarga y funcionamiento sin conexión | Riesgos y costo |
| --- | --- | --- |
| Clang y LLD en WebAssembly | La demo wasm-clang publica unos 57,6 MB de archivos en bruto entre compilador, enlazador, sysroot y sistema de archivos en memoria. Faltó medir la transferencia comprimida y el rendimiento. Con recursos locales y precargados o guardados en caché, el diseño puede funcionar sin conexión después de la primera descarga. | Carga inicial, RAM en móviles y mantenimiento del compilador y las bibliotecas. El compilador y el programa tendrían que tener límites de tiempo y memoria en Workers. La salida de WASM requiere un entorno de ejecución para la consola. |
| Compilación en servidor | El cliente enviaría el fuente y recibiría diagnósticos y salida. No descargaría el compilador y dependería de una conexión. El peso dependería del programa y del protocolo. | Infraestructura, latencia y manejo de datos del alumno. Requiere aislamiento del proceso, cuotas y control de archivos y red. |
| Subconjunto actual | Motor.js, que también contiene Python y PSeInt, pesó 197 735 bytes en el árbol de trabajo y 52 915 bytes con gzip. Funciona con los recursos de la PWA en caché. | Conserva el paso a paso propio. La compatibilidad depende del alcance del lector, los tipos y las funciones implementadas. |

La suma usa los tamaños publicados de los cuatro archivos de la demo. Esta
auditoría no integró ni ejecutó la demo. [Descripción de wasm-clang](https://github.com/binji/wasm-clang) ·
[Clang](https://github.com/binji/wasm-clang/blob/master/clang) ·
[LLD](https://github.com/binji/wasm-clang/blob/master/lld) ·
[Sysroot](https://github.com/binji/wasm-clang/blob/master/sysroot.tar) ·
[Memfs](https://github.com/binji/wasm-clang/blob/master/memfs)

## PSeInt

Motor propio con paso a paso y arreglos desde 1. El corpus recorre Proceso y
Algoritmo, Definir, Leer, Escribir, Sin Saltar, Si/Sino, Segun, Mientras, Repetir,
Para con paso, Dimension, SubProceso por referencia, Funcion, Subcadena, Longitud,
Mayusculas, Concatenar, Raiz, Trunc y Abs. Las salidas corresponden al perfil de
índices del Dojo.

El lector antes exigía comas entre los datos de Leer y las expresiones de
Escribir, y una flecha o igual al iniciar Para. Ahora acepta los datos separados
por espacios y Para … Desde. Las comparaciones coloquiales como Es Mayor Que
siguen fuera del lector y se informan como limitación en la línea de la condición
Si. Esperar se reconoce como una instrucción sin efecto en el motor actual.
Se probó contra las reglas y ejemplos públicos de sintaxis flexible. La ejecución
se hizo con el Dojo. [Ejemplo flexible de PSeInt](https://pseint.sourceforge.net/index.php?cual=Coloquial&mode=flexible&page=ejemplos.php)

## Python paso a paso

Retos, Estudio y evaluaciones usan el intérprete propio. Los proyectos con
Python completo usan CPython en Pyodide. Esta auditoría cambia el intérprete
propio. La integración de Python del Laboratorio va en la rama de Claude.

- El escáner reconocía una sola comilla como delimitador y rechazaba saltos de
  línea dentro del texto. Ahora reconoce las dos clases de comilla triple, los
  prefijos raw y las líneas que atraviesa cada literal. Se probaron textos con
  sangría, comillas dentro del texto, f-strings sencillas y escapes literales.
- El lector de argumentos esperaba una expresión después de cada coma. Ahora
  permite * y ** en las llamadas, y el enlace de parámetros separa posiciones,
  nombres y argumentos restantes. También se probaron listas, diccionarios y
  asignaciones con desempaquetado.
- import se descartaba y from guardaba solo nombres sueltos. Ahora registran
  valores en el ámbito de la importación y aplican los alias. Hay partes de math
  y random. Los módulos conocidos de la biblioteca estándar que faltan, como
  ast y operator, dan limitación en el import. Un nombre que el modo no conoce
  da ModuleNotFoundError. El intérprete propio no tiene el sistema de archivos
  ni el buscador de módulos de un proyecto CPython.
- map y filter llaman lambdas, funciones del usuario y funciones integradas
  al solicitar el siguiente elemento. Se comprobó que el programa puede consumir
  parte del iterador en un for y luego continuar con list.
- El corpus tiene un caso por módulo ausente, miembro ausente, argumento duplicado
  y comillas sin cerrar. También verifica que un error posterior a un literal
  multilínea conserve su línea.

El entorno completo sigue siendo necesario para usar ast.Add, archivos con open,
async, with y otros módulos. La calculadora científica del incidente usa ast y
queda fuera del paso a paso. Las anotaciones en definiciones se leen sin evaluar
su significado. La cobertura de la gramática, métodos y tipos sigue siendo parcial.
Los 8 programas con salida del corpus también se ejecutaron con CPython 3.14.7.
Las salidas completas coincidieron.

## JavaScript, PHP y vista previa

**JavaScript.** En Proyectos corre el motor JS del navegador en un Worker creado
desde un iframe aislado. Las pruebas de consola usan V8 en un Worker de Node con
un contexto vm. Se verificaron clases, try/catch, prompt, readline, await y
diagnósticos después de un await. La envoltura anterior era síncrona y publicaba
el fin sin esperar promesas. La nueva envoltura espera la ejecución y convierte la
ubicación del Worker a la línea original. Se conserva el archivo de entrada si se
ejecuta desde el proyecto. readline y prompt leen de la misma cola.

Los módulos ES de varios archivos quedan pendientes. El Worker usa un script
clásico generado en memoria y no tiene un cargador de los archivos del proyecto.
Los errores de módulo probados dan limitación. La línea se incluye cuando el
motor de JavaScript la informa, por ejemplo, con SyntaxError, ReferenceError
y Error con pila.

**PHP.** Proyectos corre PHP 8.4 en WebAssembly. Se verificaron funciones, clases,
arreglos asociativos, include con __DIR__, fgets(STDIN), sprintf y json_encode.
El error sintáctico de un include señaló la línea 3 de src/ayuda.php. Un fallo
al montar un archivo se clasifica como interno, igual que un fallo al preparar
el motor. Los errores y advertencias de PHP conservan su archivo y línea cuando
el runtime los entrega.

El ejemplo de seguridad agotó el plazo de 8 segundos de la suite web. En una
ejecución instrumentada, PHP reportó bcrypt con costo 12 y los dos cálculos
tardaron 12,94 segundos antes de confirmar la salida Válida. La misma prueba
usa ahora un plazo de 45 segundos y compara la salida completa. El plazo de
Proyectos sigue dependiendo de la opción que envía su pantalla. En este equipo
el ejemplo puede dar un diagnóstico de recursos al llegar al plazo habitual.

**HTML y CSS.** La vista previa carga HTML en un iframe aislado, incrusta las
hojas CSS locales y ejecuta los scripts clásicos locales y en línea. La prueba
verifica rutas relativas, un parámetro de consulta en un script y el mapeo de
líneas en el canal de consola. Antes el arranque solo reenviaba console.log y
otros métodos de consola. Ahora reenvía también errores de scripts y rechazos
de promesas sin capturar. La vista avisa si encuentra un script de tipo module.
Faltan la resolución de recursos encadenados por CSS mediante url o @import y
las semánticas propias de async y defer. El arnés de Node comprueba las
transformaciones y simula los eventos del iframe. Chromium quedó pendiente
por spawn EPERM al iniciar y EACCES al abrir el servidor en el puerto 8773.

## Verificación automatizada

Se ejecutaron las suites de la lista PRUEBAS con Node 24.21.0, además de la
simulación de rangos. Cada número es el conteo que imprime la suite.

| Suite | Bien | Fallos |
| --- | ---: | ---: |
| motor | 192 | 0 |
| pseint | 152 | 0 |
| contenido | 9 945 | 0 |
| soluciones | 91 | 0 |
| escribir | 444 | 0 |
| estudio | 734 | 0 |
| web | 848 | 0 |
| armar | 107 | 0 |
| cuenta | 28 | 0 |
| ingles | 16 860 | 0 |
| habla | 3 016 | 0 |
| nucleo | 1 416 | 0 |
| ide | 92 | 0 |
| ejecutor-web | 35 | 0 |
| avanzado | 5 724 | 0 |
| niveles | La suite no imprime total | 0 |
| compat-cpp | 16 | 0 |
| compat-pseint | 9 | 0 |
| compat-motor-py | 17 | 0 |
| compat-web | 9 | 0 |

Simulación de rangos sin fallos. Se verificaron 13 rangos, 7 perfiles y
120 configuraciones del sistema de niveles. El perfil constante llegó al
rango 10 en 387 días activos y al rango 13 en 830.
