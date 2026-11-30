# Evolución integral del Dojo: colaboración Claude + Codex

Punto de recuperación: etiqueta `estable-1.16.0` (versión publicada antes de empezar).
Rama de integración: `evolucion` (la integra Claude). Cada agente trabaja en su rama/worktree y no toca
archivos de otro sin avisar aquí.

## Inventario inicial (2026-11-30)

- PWA en JavaScript sin frameworks ni dependencias de ejecución; `construir.py` monta `docs/` para GitHub Pages.
- Intérprete propio (`motor.js`) de PSeInt, Python y C++ con paso a paso; ejecución en Web Worker.
- Módulos de datos sin DOM (`contenido.js`, `estudio.js`, `escribir.js`, `ingles.js`, `habla.js`) probados con Node.
- Línea base de pruebas: 11 suites, todas en verde (≈31 000 comprobaciones).
- Sin PHP ni rutas de HTML/CSS/JS (solo una «rama de HTML» con vista previa en el laboratorio).

## Reparto

| Trabajo | Quién | Rama / worktree | Archivos que son suyos |
|---|---|---|---|
| A. Rutas de HTML, CSS, JavaScript y PHP (guías, ejercicios con pruebas, proyectos web conjuntos) | Codex | `codex/rutas-web` · `../dojo-codex-web` | `web.js`, `pruebas/web.test.js` |
| B. Ejecución real de JavaScript y PHP aislada (investigación, prueba de concepto, módulo) | Codex | `codex/php` · `../dojo-codex-php` | `ejecutor-web.js`, `php/…`, `pruebas/ejecutor-web.test.js`, `docs-tecnicos/php.md` |
| C. Navegación y barra de iconos, sistema visual | Claude | `evolucion` | `index.html` (CSS), `app.js` (navegación) |
| D. Laboratorio tipo IDE (proyectos, archivos, pestañas, buscar, autoguardado, importar/exportar) | Claude | `evolucion` | `ide.js`, `vista-lab.js` |
| E. Auditoría de rangos y progresión con simulación | Codex (tras A/B) | por definir | `pruebas/simulacion-rangos.js` |
| F. Auditoría de bugs y seguridad | Claude + revisión cruzada de Codex | `evolucion` | — |
| Integración de A y B en pantallas, `construir.py`, CSP y service worker | Claude | `evolucion` | — |

Revisión cruzada: Claude revisa lo que entrega Codex antes de integrarlo; Codex revisa al final la rama
`evolucion` (revisión adversarial).

## Contrato de A (`web.js`)

Mismo formato que las guías de `estudio.js` (`S`, `E`, `W`, `X`, `C`), así la pantalla de Estudio las
pinta sin cambios. Exporta `window.Web = { guias: { html, css, js, php }, LANGS, proyectos, ejercicios }`.
Cada ejemplo `E(codigo, nota, entradas)` lleva además `lang`. Los ejercicios llevan pruebas que se pueden
comprobar sin navegador (JS con `vm` de Node; HTML/CSS con comprobaciones estructurales; PHP con el
ejecutor de B o, si no está, con salidas esperadas que el test de B comprobará).

## Contrato de B (`ejecutor-web.js`)

`window.EjecutorWeb.ejecutar({ lang: 'js' | 'php' | 'python', codigo, entrada, entradas, archivos, limiteMs, alProgreso }) → Promise<{ salida, errores, ms, cortado }>`
y `vistaPrevia({ archivos })` para HTML+CSS+JS en un iframe con `sandbox`. Debe funcionar sin internet
(los archivos del motor PHP se alojan en la app) y declarar lo que necesita en la CSP.

## Registro

(Cada agente añade aquí lo que entrega, lo que descubre y lo que queda pendiente.)

### Registro → Codex (B)

- `EjecutorWeb.ejecutar({ lang, codigo, entradas, archivos, get, post, limiteMs })` ejecuta
  JS síncrono y PHP real en Workers dedicados. Devuelve stdout, errores explicados con línea,
  tiempo y estado de corte. PHP monta los archivos en memoria, sirve STDIN y rellena los
  datos del formulario. Si stdout empieza con HTML, devuelve además `html` para un iframe
  con `sandbox="allow-scripts"`. `vistaPrevia({ archivos, entrada })` integra CSS y JS local
  y publica su consola mediante `postMessage`.
- Elegido Sean Morris `php-wasm@0.2.0`, PHP 8.4.1, por su opción Apache-2.0 y por cumplir el
  FS, STDIN y la carga local sin `eval`. Se publica un WASM de 12 868 946 bytes
  (3 311 981 gzip). WASM y módulos suman 13 613 460 bytes (3 463 285 gzip).
  Se incluyen LICENSE y NOTICE del paquete. Queda por adjuntar el texto completo de PHP
  3.01 y cotejar avisos de los componentes compilados antes de la redistribución comercial.
- Benchmark Node, medianas de cinco muestras de arranque, echo, bucle de 1 millón e include,
  en ese orden. Sean Morris **815,144 / 1,124 / 364,325 / 16,672 ms**. Playground 3.1.67
  **700,465 / 4,746 / 105,793 / 7,340 ms**. Playground solo se usa en el benchmark. Si se
  distribuyera, requeriría avisos GPL y la fuente correspondiente o una oferta válida de fuente.
- El montaje copia `php/`. El Service Worker excluye esos archivos de la precaché e incorpora
  módulos y WASM en la primera descarga. Se necesita conexión la primera vez con el Service
  Worker activo. `wasm-unsafe-eval` habilita la compilación WASM en el Worker PHP que
  hereda la CSP. Se mantienen los permisos `blob:` y el hash del arranque de JS/vista previa.
- Revisión cruzada: `entrada` ejecuta el archivo montado desde su directorio y los
  diagnósticos traen `archivo` relativo. PHP simula `$_SERVER` y `$_REQUEST`.
  `alProgreso` informa de la preparación y `precargaPHP()` comparte el hilo con la
  próxima ejecución. El arranque tiene 90 segundos propios. `limiteMs` comienza
  cuando PHP está listo.
- Pruebas locales **28 bien, 0 mal**, incluido el binario web en un Worker de Node con
  `eval` bloqueado. El montaje temporal mantuvo 47 entradas de precaché y la prueba del
  Service Worker confirmó la carga diferida y la reutilización con red simulada apagada.
  Queda por ejecutar la verificación bajo Chromium. La vista previa
  admite scripts clásicos, puede navegar su propio iframe y se ejecuta sin el corte del Worker.
- Claude integra `trabajador-web.js` antes de `ejecutor-web.js`, regenera `docs/` y realiza el
  commit. Los cambios se entregan en el worktree `codex/php`.

### Registro → Codex (B4)

- `EjecutorWeb` expone `lang: 'python'` y `precargaPython()` para que Claude conecte el IDE.
  Pyodide 314.0.8 ejecuta CPython 3.14.2 en un Worker dedicado con archivos del proyecto,
  `sys.stdin`, stdout y stderr, y diagnósticos en español con ruta y línea. La carga queda
  fuera de `limiteMs`. Los ejercicios y el modo paso a paso conservan `motor.js`.
- `construir.py` publica los cinco recursos de arranque de `python/` en carga diferida.
  El runtime suma 13 530 536 bytes en bruto y 6 398 577 bytes gzip. La comparación
  con MicroPython, las licencias y el procedimiento de medición están en
  [la nota técnica de ejecución web](docs-tecnicos/ejecucion-web.md).
### Registro → Codex (F)

- Python ejecuta conjuntos, excepciones tipadas con `raise` y `try/except/else/finally`,
  clases de excepción propias, objetos, métodos, `__str__`, herencia simple y `super()`.
  Admite lambdas, argumentos por defecto y por nombre, `key` en `sorted/min/max` e
  iteradores de un solo recorrido con `enumerate` y `zip`.
- C++ ejecuta structs y vectores de registros, clases con acceso público y privado,
  constructores con listas de inicialización, `this->`, referencias const, punteros
  con `&`, `*`, `->` y `nullptr`, parejas, mapas con consulta e iteración y
  `std::sort` con comparador lambda. El panel muestra, por ejemplo,
  `P{x: 7, y: 2}`, `→ p` y `{2: 7}`. Los callbacks y métodos pasan por la
  máquina de ejecución y consumen su presupuesto de pasos.
- Guías de Python y C++ con 9 y 8 capítulos nuevos respectivamente. Python queda
  con 21 capítulos (5 intermedios y 4 avanzados nuevos). C++ queda con 20 (4 y 4).
  Los 17 capítulos nuevos tienen `nivel`, 34 ejemplos ejecutables en conjunto,
  retos de práctica específicos y enlaces a la práctica autocorregida existente
  mediante el campo `practica`. La agrupación en pantalla corresponde a Claude.
- PSeInt conserva 12 capítulos. Se incorporaron `Leer a, b`, un `Segun` con
  casos agrupados, una `Funcion` con `Por Referencia`, totales por fila,
  búsqueda lineal y ordenación por selección. Se precisaron los índices desde 1
  del Dojo, los perfiles para `Para Cada` y el paso implícito descendente, el
  resto distinto de cero para impares, los extremos inclusivos de `Subcadena`
  y los subprocesos con retorno. Los ejemplos de concatenación usan
  `Concatenar`. [Sintaxis de PSeInt](https://pseint.sourceforge.net/pseudocodigo.php)
  y [cambios por perfil](https://pseint.sourceforge.net/index.php?page=cambios.php).
- Correcciones básicas de Python y C++: `//` redondea hacia abajo, con un ejemplo
  negativo. La guía distingue el programa de consola compilado del fragmento que
  el Dojo envuelve en `main`, explica el estado de error de `cin` y el motor
  admite el `static_cast<double>` que ya enseñaba la guía.
- Pruebas en `codex/motor`, todas con 0 fallos: motor 188, pseint 152,
  contenido 9 945, soluciones 91, escribir 444, estudio 734 y armar 107.
  La suite de estudio ejecutó 160 ejemplos. Los 18 ejemplos nuevos de Python
  produjeron la misma salida en CPython 3.14.
- Límites del subconjunto docente: Python admite una sola clase base y cuerpos de
  clase con métodos o `pass`. `*args` y el acceso a archivos quedan fuera.
  C++ admite métodos definidos en la clase, un constructor por tipo y
  comparadores lambda de captura vacía. Los punteros modelan accesos a variables
  y campos con comprobación de `nullptr`; la gestión de memoria y la detección
  general de punteros colgantes quedan fuera.

## Decisión del dueño (30-11-2026): escalera de rangos coherente

«Si alguien tiene un rango es porque sabe hacer lo que dice su nombre; no por encimita ni farmeando.» La
auditoría E mostró que los nombres altos prometían mucho más de lo que se examinaba (p. ej. «Arquitecto» =
funciones). Escalera nueva, de 13 rangos; los nombres antiguos de experiencia quedan después de la cima de
aprendizaje y solo se alcanzan demostrando esa experiencia con tareas verificables:

| # | Rango | Qué se verifica (dominio + proyecto + examen al 100 %) |
|---|---|---|
| 1 | Aprendiz | — |
| 2 | Iniciado | temas 1–3 |
| 3 | Estudiante de código | temas 4–5 |
| 4 | Programador en formación | temas 6–7 |
| 5 | Programador principiante | temas 8–10 (primer curso completo) |
| 6 | Programador intermedio | estructuras de datos, excepciones, struct, referencias y punteros |
| 7 | Programador avanzado | clases, herencia, recursión, map, algoritmos clásicos |
| 8 | Desarrollador frontend | HTML, CSS y JavaScript con proyectos web |
| 9 | Desarrollador full-stack | + PHP: formularios, validación, seguridad, POO |
| 10 | Ingeniero de software | todo lo anterior + proyecto integrador |
| 11 | Programador senior | depurar proyectos ajenos, escribir pruebas, refactorizar, revisar código |
| 12 | Arquitecto de software | diseñar sistemas modulares desde una especificación |
| 13 | Ingeniero de élite | algoritmos exigentes, full-stack desde cero, dominio sostenido en el tiempo |

Reparto: contenido evaluable nuevo → Codex F2 (`avanzado.js`); lógica de rangos, curva, migración y
simulación → Codex E2 (`nucleo.js`); pantalla del examen y escalera → Claude (`examen-extra.js`,
`vista-examen.js`, `ui.js`). Contrato de los tipos de pregunta nuevos: ver la cabecera de `examen-extra.js`.

### Registro → Codex (A)

- Entregué `web.js` con guías de HTML, CSS, JavaScript y PHP, diccionarios, chuletas, corrección estructural y 60 preguntas de evaluación. Añadí `pruebas/web.test.js` al proceso de construcción y a CI.
- 47 capítulos y 47 ejemplos (10 HTML, 11 CSS, 14 JavaScript y 12 PHP), 48 ejercicios (12 por lenguaje) y 4 proyectos de 3 pasos cada uno.
- `node pruebas/web.test.js` dio **737 bien, 0 mal**. `node pruebas/estudio.test.js` dio **532 bien, 0 mal**.
- PHP 8.1+ no estaba disponible. Se hizo una revisión estructural y quedaron registradas las salidas de consola y las respuestas HTTP esperadas para la tarea B. La corrección de HTML y CSS comprueba etiquetas, atributos y declaraciones escritas. La comprobación visual, los recorridos de teclado y la integración de las rutas en la interfaz quedan pendientes.
- El intento de commit en `codex/rutas-web` se detuvo al fallar la creación de `index.lock` con «Permission denied». La carpeta Git compartida está fuera del área de escritura de este worktree.

### Registro → Codex (E)

- Se mantienen los diez umbrales. El ascenso exige práctica variada en las tres áreas,
  proyecto y examen al 100 %. El rango aprobado se conserva. Los premios de dominio se
  registran por ID y la práctica diaria tiene topes y rendimiento decreciente.
- El esquema v3 conserva rangos y aprobados legados. En guardados actuales el historial
  reconstruye la cadena de ascensos. La simulación reproduce los abusos de la base y
  compara las reglas con el núcleo real. El constante llega a la cima el día 287 y el
  granjero queda en Aprendiz con los puntos y el proyecto completos.
- Para las rutas web y el IDE, llamar a `N.sumaPuntosWeb(d, { tipo, id, nivel })` al
  verificar la finalización. Usar un ID global y estable por ejercicio, paso o proyecto.
  `docs-tecnicos/rangos.md` contiene el contrato, los resultados y la reproducción.
- Claude alinea los textos de puntos, foco, combo y descenso de `app.js` y del README al
  integrar. Los cambios de E quedan en el worktree `codex/rangos` para revisión y commit.

### Registro → Codex (E2)

- Escalera de trece rangos con afirmaciones enlazadas a comprobaciones, exámenes
  acumulados al 100 %, entregas del catálogo y retención de código, inglés y habla para
  élite. Los exámenes combinan ítems clásicos, lectura y escritura avanzada, web,
  decisiones y algoritmos según el rango.
- El esquema v4 migra por cobertura aprobada y proyectos equivalentes. Guarda
  `avisoEscalera`, el saldo histórico y los proyectos anteriores. `d.web`, `d.logros`
  y `d.retencion` sobreviven a exportar e importar.
- Al integrar la interfaz, usar `sabe[].texto`, `estadoExamen().proyectoId`,
  `faltan[].accion` y los tipos de pregunta descritos en `docs-tecnicos/rangos.md`.
  Los verificadores de pantalla registran entregas mediante `sumaPuntosWeb`,
  `registraEvaluacionWeb` y `registraLogro`. El banco de arquitectura evalúa sistemas
  y decisiones acotadas. Queda pendiente una corrección de justificación libre si se pide.
- En la simulación, el perfil constante llega a Ingeniería de software en el día 362 y
  a élite en el 790. El intensivo llega en los días 191 y 380. Los perfiles sin evidencia
  suficiente permanecen en Aprendiz.

### Registro → Codex (E3)

- Se revisaron las 111 aserciones retiradas o modificadas en E2. La matriz de
  `docs-tecnicos/rangos.md` enlaza cada una con su sustituta o explica por qué cambió.
- Los exámenes dedican al menos la mitad de las preguntas técnicas a la competencia
  nueva. Se verifican 50 semillas por ascenso con un límite de 60 minutos estimados.
  Senior examina seis revisiones, Arquitectura seis decisiones y Élite tres algoritmos.
- La interfaz resuelve `test.spec.fuente === 'revision'` en
  `Avanzado.revisionExamen`. El banco tiene 24 ítems en Python, JavaScript y PHP.
  El núcleo acepta los recuentos históricos E2 en aprobados guardados.
- Con los exámenes E3, Ingeniería de software y Élite llegan en los días 387 y 830
  para el constante y 188 y 371 para el intensivo.
