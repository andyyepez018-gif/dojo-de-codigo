# Informe técnico: auditoría y renovación del Laboratorio

2 de diciembre de 2026. Rama `laboratorio`, en la carpeta `C:\Users\Admin\dojo-lab`, que sale de `diseno` (`f425e8d`). Trabajo de Claude y Codex, con revisión cruzada. No se ha subido ni publicado nada.

## 1. Resumen

**La causa de fondo.** En el Laboratorio, Python no se ejecutaba con Python. Lo ejecutaba el intérprete propio del Dojo (`motor.js`), que entiende solo una parte del lenguaje. Cuando el código usaba algo que ese intérprete no conocía, el error decía que el código del alumno estaba mal escrito. El Dojo ya traía CPython real (Pyodide), pero solo lo usaba en «Proyectos».

**Lo que se hizo:**
- **Python real en todas partes donde el alumno escribe Python.** El Laboratorio, sus ejercicios, el laboratorio libre de Estudio y los retos de «escribe el programa» usan ahora **CPython 3.14 real**, con:
  - `input()` en vivo;
  - paso a paso con Python real;
  - errores explicados en español, con su línea exacta;
  - la diferencia entre «error tuyo» y «límite del laboratorio».
- **Un intérprete del Dojo más honesto.** Sigue haciendo falta para PSeInt y C++, y para el contenido de los retos. Codex le enseñó lo que faltaba y, sobre todo, a decir «esto es un límite del Dojo, tu código puede estar bien» en vez de culpar al alumno.
- **Un laboratorio nuevo por fuera:**
  - editor profesional (CodeMirror);
  - consola con estado y colores;
  - separador ajustable y pantalla completa;
  - dibujo con `turtle`.

Las cifras de las pruebas están en la sección 9.

## 2. Causa real de cada incidente

Se reprodujeron los 7 incidentes con el intérprete viejo y con CPython: `pruebas/programas/incidentes.js` y `pruebas/programas/calculadora_cientifica.py`.

| # | Incidente | Causa comprobada | Estado |
| --- | --- | --- | --- |
| 1 | «Falta cerrar las comillas» con comillas triples | El escáner de `motor.js` solo conocía comillas simples de una línea. Tampoco entendía las cadenas `r"..."` ni el `\` al final de línea. No tenía que ver con el paréntesis. | Corregido: CPython real. El intérprete del Dojo ya entiende comillas triples y cadenas `r"..."` (Codex). |
| 2 | «No esperaba «*» aquí» en `f(*argumentos)` | El lector de argumentos de `motor.js` no aceptaba `*` ni `**`. | Corregido: CPython real. El intérprete del Dojo ya acepta `*args` y `**kwargs` (Codex). |
| 3 | «La línea dentro del if necesita sangría» | **No era culpa del laboratorio.** Se probaron 11 variantes de sangría (tabuladores, CRLF, líneas en blanco, comentarios, continuaciones) y el intérprete coincidió con CPython en todas. El código regenerado tenía la sangría rota de verdad, y CPython también lo rechaza. La sospecha principal es el **pegado desde un chat**: los chats meten espacios duros (U+00A0) que parecen espacios normales. | El editor cambia esos espacios invisibles por espacios normales al pegar. CodeMirror los muestra resaltados. El diagnóstico los explica. |
| 4 | NameError con `import ast` | `motor.js` **ignoraba** las sentencias `import`: no registraba el módulo, así que `ast` no existía. Un módulo que no existe tampoco daba error. | Corregido: CPython real tiene toda la biblioteca estándar. En el intérprete del Dojo, `import` ya registra los módulos que tiene, da ModuleNotFoundError real y marca `ast` y `operator` como límite del Dojo. |
| 5 | Hubo que quitar `math`, `ast`, `lambda`, `*args`… | Consecuencia de los incidentes 1, 2 y 4. Además, `map` y `filter` no existían en el intérprete. | La calculadora científica **original completa** pasa como prueba de aceptación, con la misma salida que CPython oficial. |
| 6 | La versión simplificada funcionó | Usaba solo lo que el intérprete entendía. | Se mantiene como prueba de regresión. Ahora se comprueba con CPython. |
| 7 | Consola pobre | Era un `<div>` de texto plano: no había salida de error separada ni colores, y el editor era un cuadro de texto. | Renovada (sección 6). La salida del programa no se cambia: los colores salen solo si el programa los pide con códigos ANSI. |

## 3. Problemas adicionales descubiertos

- **El mismo fallo estaba en más pantallas.** Estudio (laboratorio libre), «Comprobar ejercicio» y los retos «Escríbelo tú» también corrían el Python del alumno con el intérprete propio. Un programa válido podía dar «no pasa» y **restar puntos**. Ahora todos usan CPython.
- **Proyectos marcaba en rojo Python válido.** Su editor revisaba la sintaxis de Python con el intérprete del Dojo, mientras que al ejecutar usaba CPython. Ahora revisa con CPython, o con el árbol de sintaxis del editor si Python aún no ha cargado.
- **JavaScript en Proyectos no esperaba `await`.** Daba por terminado el programa antes de tiempo. Lo corrigió Codex.
- **La vista previa web no mandaba a la consola los errores de sus scripts.** Lo corrigió Codex.
- **El ejemplo de bcrypt en PHP pasaba del plazo de 8 segundos** de la suite web: tarda unos 13 s en ese equipo. Codex subió el plazo de la prueba. En Proyectos puede salir un aviso de recursos.
- **Lo que enseñan los retos es correcto.** Se compararon 46 plantillas de retos de Python con muchas semillas contra CPython real, más las 47 soluciones de «escribe el programa». Todas coinciden: el contenido no enseña salidas falsas.
- **Fugas entre ejecuciones de Python**, encontradas al probar casos límite: los archivos que creaba un programa seguían ahí en la siguiente ejecución. Corregido. También se restauran los módulos, `builtins`, el límite de recursión, `sys.path` y la carpeta de trabajo.

## 4. Arquitectura anterior y resultante

**Antes:**

```
Editor (textarea) → ejecutor.js → trabajador.js (Worker) → motor.js (intérprete propio de PSeInt/Python/C++)
Proyectos → ejecutor-web.js → trabajador-web.js → Pyodide / php-wasm / JS en iframe aislado
```

**Ahora:**

```
Python del Laboratorio, Estudio, ejercicios y retos de escribir
  editor-lab.js (CodeMirror) → python-lab.js (página) → trabajador-python.js (Worker de módulo, CPython 3.14 en Pyodide)
                                    │                              ├─ arnés: stdout/stderr/stdin propios, input() en vivo
                                    │                              ├─ sys.settrace → paso a paso
                                    │                              ├─ limpieza del intérprete entre ejecuciones
                                    │                              └─ turtle (python/dojo-turtle.py) → eventos de dibujo
                                    ├─ diagnostico-python.js (errores de CPython en español, alumno vs. laboratorio)
                                    └─ lienzo-lab.js (dibujo de turtle en un canvas)
PSeInt y C++ del Laboratorio → igual que antes (motor.js), con errores tipificados: sintaxis / ejecucion / limitacion / recursos / interno
Retos «¿qué muestra?», Estudio (ejemplos propios), exámenes de contenido propio → motor.js (contenido controlado, verificado contra CPython)
Proyectos → igual que antes; su editor revisa Python con CPython
```

**Las decisiones de diseño:**

- **Un hilo con Python cargado, reutilizado y limpiado.** Arrancar Pyodide cuesta unos 9 s y ejecutar en un hilo ya listo, unos 50 ms. Al terminar cada programa, el arnés deja Python como recién cargado. «Detener», un fallo interno o un exceso de recursos cierran el hilo y se carga otro.
- **`input()` en vivo con JSPI** (`WebAssembly.Suspending` y `pyodide.ffi.run_sync`). El programa se pausa de verdad hasta que el alumno escribe. Funciona en Chrome/Edge 137+ y Node 24.
  - **Sin JSPI** (por ejemplo, Safari): el programa se repite desde el principio con los datos ya escritos y la misma semilla de `random`. La consola se ve igual. Un programa que use la hora podría mostrar valores distintos al repetirse.
- **Ejecuciones en fila.** Comprobar un ejercicio, el paso a paso y la revisión mientras se escribe nunca se pisan.

## 5. Tecnologías evaluadas

| Opción | Compatibilidad | Peso y arranque | Sin conexión | Decisión |
| --- | --- | --- | --- | --- |
| Seguir ampliando `motor.js` para Python | Siempre parcial: cada función de Python hay que reescribirla. | 53 KB gzip, instantáneo | Sí | **Descartada para Python completo.** Se mantiene para el paso a paso de PSeInt y C++ y para el contenido propio. |
| **CPython en Pyodide** (ya incluido en el Dojo) | Python 3.14 real, con la biblioteca estándar | 6,4 MB gzip la primera vez; unos 9 s al arrancar cada sesión | Sí, después de la primera vez (comprobado) | **Adoptada.** |
| MicroPython en WebAssembly | Subconjunto: sin `ast` ni gran parte de la biblioteca estándar | 0,2 MB | Sí | Descartada: repite el problema del subconjunto. |
| Servidor con Python | Total | Sin descarga | **No** | Descartada: sin conexión no funciona, cuesta dinero y obliga a manejar datos del alumno. |
| C++ real: Clang+LLD en WebAssembly | C++ real | Unos 58 MB sin comprimir | Sí, después de la primera vez | Evaluada por Codex, **no integrada** (sección 11). |

## 6. Mejoras visuales y de experiencia

Todas viven dentro del diseño del Dojo y no cambian la salida de los programas.

**Editor CodeMirror** (`editor-lab.js`), el mismo de Proyectos, que ya estaba en `vendor/`:
- resaltado, autocompletado, plegado de bloques y Ctrl+F para buscar y reemplazar;
- parejas de paréntesis, Ctrl+/ para comentar y Tab/Shift+Tab para sangrar;
- caracteres invisibles visibles;
- errores subrayados mientras se escribe, revisados con CPython en Python y con el intérprete del Dojo en PSeInt y C++;
- el error de una ejecución se marca en su línea y columna, y el cursor va ahí;
- tamaño de letra con A−/A+ o Ctrl+=/Ctrl+−, que se recuerda.

**Consola:**
- un estado visible: «Preparando Python…», «Ejecutando…», «Esperando un dato», «Terminó bien · 0,2 s», «Terminó con un error», «Límite del laboratorio»;
- salida de error (stderr) en rojo y colores ANSI cuando el programa los usa;
- botones Limpiar, Copiar y Guardar (.txt);
- el texto que escribe el usuario se distingue del resto;
- Ctrl+D marca el fin de la entrada (EOF);
- tras 8 s sin terminar avisa «¿bucle infinito? pulsa Detener».

**Errores:**
- una caja que dice si el problema es «Error de sintaxis / al ejecutar / faltan datos» o «Límite del laboratorio: tu código puede estar bien»;
- la explicación y una pista;
- el mensaje original de Python, desplegable.

**Disposición:**
- separador arrastrable entre el editor y la consola (también con las flechas del teclado), que se recuerda;
- pantalla completa (⛶, Esc para salir);
- en el móvil, la consola va debajo del editor.

**Proyectos visuales en Python:** `import turtle` funciona (sección 7).

**Atajos:** Ctrl+Enter ejecuta, Ctrl+F busca, Ctrl+/ comenta.

## 7. Proyectos visuales

- **Python:** no se puede tener `tkinter` (ventanas de escritorio) ni `pygame` en el navegador. Se implementó **`turtle` con la API estándar de Python** (`python/dojo-turtle.py`):
  - `Turtle`, `Screen`, `forward`, `left`, `circle`, `goto`, `color`, `begin_fill`/`end_fill`, `write`, `dot`, `speed`, `tracer`, `colormode`, `Vec2D`…;
  - la misma geometría que CPython: el rumbo y la posición coinciden;
  - se dibuja animado en un lienzo encima de la consola y se guarda como PNG.

  Un programa de turtle del libro de texto funciona sin cambios. Si el alumno importa `tkinter`, el laboratorio le dice que es un límite y le sugiere `turtle`.
- **HTML, CSS y JS:** las páginas completas, con vista previa aislada, consola y errores de script, ya están en Proyectos. Codex mejoró el envío de errores de la vista previa. La rama HTML del Laboratorio sigue siendo una vista sin scripts, a propósito, para sus lecciones.
- **Evaluado y no hecho todavía:** `matplotlib` y `numpy`, que existen para Pyodide. Añaden unos 15 MB y habría que servirlos desde el Dojo para que funcionen sin conexión.

## 8. Compatibilidad real por lenguaje

| Lenguaje | Cómo se ejecuta | Qué funciona | Límites conocidos |
| --- | --- | --- | --- |
| **Python** (Laboratorio, Estudio, ejercicios, retos de escribir, Proyectos) | **CPython 3.14.2 real** (Pyodide 314.0.8) | Todo el lenguaje y la biblioteca estándar, comprobado: `ast`, `math`, `operator`, `json`, `re`, `datetime`, `fractions`, `decimal`, `statistics`, `sqlite3`, `dataclasses`, `asyncio` (con JSPI), `match`/`case`, generadores, decoradores, clases, archivos en una carpeta temporal y `turtle`. | **No funciona en el navegador** (el diagnóstico lo dice como límite del laboratorio): `tkinter`, procesos (`subprocess`), hilos (`threading`), red, `pip` y bibliotecas externas (`numpy`, `pygame`…), y objetos de más de unos 2 000 millones de elementos (memoria de 32 bits). Sin JSPI, `input()` repite el programa. |
| **Python** (retos «¿qué muestra?», ejemplos de Estudio, exámenes propios) | Intérprete del Dojo | El contenido propio, verificado contra CPython (552 comparaciones). | Si un alumno lleva a esas pantallas código propio que el intérprete no entiende, sale como «límite del Dojo». |
| **PSeInt** | Intérprete del Dojo (es su implementación) | La sintaxis flexible: `Proceso`/`Algoritmo`, `Leer`/`Escribir` con o sin comas, `Para … Desde`, `Segun`, `Repetir`, arreglos, `SubProceso` por referencia y funciones de texto y matemáticas. | Las comparaciones coloquiales (`Es Mayor Que`) salen como límite. |
| **C++** | Intérprete del Dojo (no hay compilador en el navegador) | Variables, `cin`/`cout`, `getline(cin >> ws)`, `iomanip`, `struct`, `vector`, `string`, `map`, referencias, clases, recursión, `sort`/`reverse` y lambdas sin captura. Comprobado con MSVC C++17. | **Salen como límite del Dojo:** herencia, `virtual`, plantillas, sobrecarga, excepciones, macros, `printf`, lambdas con captura y la mayor parte de `<algorithm>`. |
| **JavaScript** (Proyectos) | Motor JS real del navegador en un Worker aislado | Clases, `async`/`await` (ya espera), `try`/`catch`, `prompt` y `readline`. | Los módulos ES entre archivos no funcionan todavía (salen como límite). |
| **PHP** (Proyectos) | PHP 8.4 real en WebAssembly | Funciones, clases, arreglos asociativos, `include`, `fgets(STDIN)`, `sprintf`, JSON y `GET`/`POST` simulados. | Sin extensiones descargables; el bcrypt de costo 12 es lento. |
| **HTML/CSS** | Navegador real en un iframe aislado | Vista previa, CSS y JS locales, errores de script en la consola. | `url()` e `@import` encadenados en CSS no se resuelven; `async`/`defer` no tienen su semántica propia. |

## 9. Resultados de las pruebas

Cada resultado salió de ejecutar las pruebas en esta rama.

**Las 22 suites de Node** pasan con `python construir.py`. Son unas 40 000 comprobaciones, entre ellas:

| Suite | Resultado |
| --- | --- |
| python-lab | 60 bien |
| retos-cpython | 343 bien (6 semillas por plantilla; con 12 semillas, 552 bien, 0 mal) |
| compat-cpp | 16 bien |
| compat-pseint | 9 bien |
| compat-motor-py | 17 bien |
| compat-web | 9 bien |

`python-lab` cubre:
- los 7 incidentes;
- la calculadora completa, con datos preparados y en vivo;
- el fin de la entrada (EOF);
- el modo sin JSPI;
- 13 diagnósticos;
- el paso a paso;
- el aislamiento;
- Detener;
- `turtle`;
- `asyncio`, `threading` y la memoria.

El resto de suites siguen igual que antes y todas pasan, entre ellas motor, pseint, contenido, estudio, web, ingles, habla, nucleo, ide, avanzado y niveles.

**Navegador** (Playwright con Chromium, puerto 8770):

| Prueba | Resultado |
| --- | --- |
| `pruebas/lab-python-e2e.js` (nueva) | 28 bien |
| `pruebas/e2e.js` (adaptada al editor nuevo) | 186 bien |
| `ide-e2e` | 36 bien |
| `web-e2e` | 20 bien |
| `avanzado-e2e` | 17 bien |
| accesibilidad (axe) | sin violaciones |
| sin-internet | 5 bien |
| pestañas | 3 bien |

`lab-python-e2e` cubre:
- la calculadora original con `input()` en vivo;
- los errores honestos;
- la prueba obligatoria del encargo;
- ANSI, A+, pantalla completa y el separador;
- «¿Quisiste decir print?»;
- Detener;
- el paso a paso;
- el pegado con espacios duros;
- `turtle` en el lienzo;
- **Python sin internet**.

**Comparación con CPython oficial** (`python -X utf8` en el PC): los incidentes y la calculadora dan una salida idéntica a la del Laboratorio.

## 10. Rendimiento

Medido con `pruebas/lab-rendimiento.js`: Chromium sin ventana, en el PC de desarrollo.

| Medida | Tiempo |
| --- | ---: |
| Cargar Python (primera vez o siguientes) | ~8,9 s |
| `print("hola")` con el hilo ya listo | 50–130 ms |
| Programa con 3 datos de entrada | 46 ms |
| Calculadora científica, 12 operaciones | 48 ms |
| Suma de cuadrados hasta 2 millones | 1,4 s |
| 20 000 líneas de salida (ejecutar y pintar) | 1,5 s |
| Paso a paso de 3 000 pasos | 1,5 s |

- **Memoria:** la de la página no crece tras 30 ejecuciones (5,4 → 5,3 MB). El hilo de Python ocupa unas decenas de MB aparte.
- **Interfaz:** nunca se congela. Python corre en otro hilo y la prueba principal comprueba que la página responde durante un bucle infinito.
- **Comparación con el intérprete viejo:** era instantáneo, pero no era Python. El coste nuevo es la carga inicial de unos 9 s por sesión. Para que no se note, Python se precarga al abrir el Laboratorio, el laboratorio libre o un reto de escribir en Python. En el móvil la carga será más lenta: no se midió en un teléfono real.

## 11. Limitaciones y riesgos pendientes

1. **La carga de Python en teléfonos lentos.** No se ha medido en un teléfono real; esa medición va antes de publicar. Mejora posible: las «instantáneas de memoria» de Pyodide (experimentales).
2. **Navegadores sin JSPI** (Safari y Firefox según su versión): `input()` funciona repitiendo el programa. Un programa no determinista, por ejemplo con la hora, puede mostrar algo distinto al repetirse.
3. **C++ sigue siendo un subconjunto.** Ahora es honesto, pero no ejecuta C++ completo. La opción real es Clang en WebAssembly (unos 58 MB) en un hilo aparte, solo bajo demanda.
4. **Los programas del alumno pueden alcanzar el objeto de Pyodide** (`import pyodide_js`) dentro de su propio hilo. Riesgo bajo:
   - es su propio código en su propio navegador;
   - la política de seguridad de la página limita la red a la app y a Supabase;
   - la página solo acepta del hilo mensajes de texto y dibujo, que pinta como texto.

   No se bloqueó porque `asyncio` lo necesita.
5. **Proyectos usa otra copia de Pyodide** (en `ejecutor-web.js`), con datos de entrada preparados en vez de `input()` en vivo y sin `turtle`. Unificarlo con `python-lab.js` es el siguiente paso natural.
6. **La rama sale de `diseno`, no de `main`.** Juntarla la coordina Andy. Hay archivos en común con el rediseño: `app.js`, `index.html` y `ui.js`.

## 12. Archivos modificados

- **Nuevos:**
  - `python-lab.js`, `trabajador-python.js`, `diagnostico-python.js`, `editor-lab.js`, `lienzo-lab.js`, `python/dojo-turtle.py`;
  - las pruebas `pruebas/python-lab.test.js`, `pruebas/retos-cpython.test.js`, `pruebas/lab-python-e2e.js`, `pruebas/lab-rendimiento.js` y `pruebas/programas/`;
  - este informe.
- **De Claude:**
  - `app.js` (Laboratorio, retos de escribir, tutor);
  - `vista-estudio.js`, `vista-proyectos.js` (revisión de Python con CPython);
  - `ui.js` (pegado), `trabajador.js` (tipo de error);
  - `index.html` (scripts y estilos), `construir.py` (scripts, pruebas, caché de `.py`);
  - `pruebas/e2e.js`.
- **De Codex** (commit `f580f8f`):
  - `motor.js`, `ejecutor-web.js`, `trabajador-web.js`;
  - las suites `compat-*`;
  - `docs-tecnicos/auditoria-lenguajes.md` y `COLABORACION.md`.

## 12 bis. Revisión cruzada (Codex revisó lo de Claude)

Codex revisó el trabajo de Claude sin cambiar archivos y encontró 13 fallos, casi todos comprobados ejecutándolos. **Se corrigieron los 13.** Los 7 de Python tienen una prueba de regresión en `python-lab.test.js`.

| Gravedad | Hallazgo | Corrección |
| --- | --- | --- |
| Alta | Comprobar un ejercicio y cambiar de ejercicio o de lenguaje mientras se corregía podía acreditar el ejercicio equivocado. | El resultado se aplica al ejercicio y al lenguaje que se comprobaron, y solo si siguen abiertos. No se puede comprobar dos veces a la vez. |
| Alta | Un bucle infinito en Estudio, al comprobar o en el paso a paso bloqueaba la fila de Python. El programa podía además capturar el corte de los 3 000 pasos. | Tope de tiempo cuando nadie puede pulsar Detener: 10 s para ejecutar y 20 s para el paso a paso. Al vencer, se cierra el hilo y se carga otro. |
| Alta | `os.environ`, `sys.meta_path` y similares pasaban de un programa al siguiente. | Se restauran `os.environ`, `sys.meta_path`, `sys.path_hooks` y la caché de importadores, además de lo que ya se restauraba. |
| Media | Una precarga que fallaba podía olvidar un hilo sano y dejar hilos vivos. | Solo se olvida el hilo que falló, y se cierra. Una carga que vence también cierra su hilo. |
| Media | Si una ejecución empezaba mientras se revisaba la sintaxis, el resultado de la revisión se perdía. | `addEventListener` en vez de `onmessage`: las dos escuchas conviven. |
| Media | Sin JSPI, lo impreso antes de la pregunta puede cambiar al repetir el programa. | Documentado como límite (sección 11). `random` sigue fijo. |
| Media | `sys.exit("fallo")` contaba como final bueno y podía aprobar una prueba. | Termina con error, como en CPython (código 1). |
| Media | El paso a paso llamaba al `__repr__` del alumno: podía imprimir o cambiar datos. | Los objetos de las clases del alumno se muestran como `<Clase>`, sin ejecutar su código. |
| Media | `sys.stdout.buffer` no existía y el error culpaba al alumno. | Añadido. |
| Media | Sin conexión, la corrección con el intérprete del Dojo no se avisaba, y el tutor creía que se usó CPython. | Aviso en ejercicios, retos y Estudio. En Ejecutar, el aviso va en la zona de avisos. El tutor sabe qué motor se usó. |
| Media | Al pegar se cambiaban espacios duros dentro de textos y se rompían emojis unidos (ZWJ). | Solo se tocan los espacios duros de la sangría. Los caracteres de unión de los emojis se respetan. |
| Baja | `turtle.bgcolor()` borraba lo dibujado. | El fondo va en el marco: no tapa los trazos. La imagen PNG lo incluye. |
| Baja | Un lector de pantalla podía volver a leer toda la consola en cada actualización. | Se anuncia solo el texto nuevo, en una región aparte. |

## 13. Recomendaciones

1. **Antes de publicar:**
   - probar en dos o tres teléfonos reales del SENA (Android con Chrome) y medir la carga de Python;
   - con Andy, decidir si se acepta esa carga o se prueba la instantánea de memoria de Pyodide.
2. **Unificar Proyectos con `python-lab.js`:** `input()` en vivo, `turtle` y una sola copia de Python en memoria.
3. **C++ real:** prototipo de Clang+LLD en WebAssembly, con descarga bajo demanda y opcional. Mientras tanto, mostrar «Qué entiende» con la lista de límites.
4. **`matplotlib` local** (unos 15 MB, bajo demanda) para gráficos matemáticos.
5. **Llevar la caja de errores honesta a las demás pantallas** que ejecutan código: los retos de escribir y Estudio todavía muestran el error en una línea simple.
