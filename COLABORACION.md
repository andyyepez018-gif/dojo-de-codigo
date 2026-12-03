# Evolución integral del Dojo: colaboración Claude + Codex

Punto de recuperación: etiqueta `estable-1.16.0` (versión publicada antes de empezar).
Rama de integración: `evolucion` (la integra Claude). Cada agente trabaja en su rama/worktree y no toca
archivos de otro sin avisar aquí.

## Inventario inicial (2026-11-30)

- PWA en JavaScript sin frameworks ni dependencias de ejecución; `construir.py` monta `docs/` para GitHub Pages.
- Intérprete propio (`motor.js`) de PSeInt y C++ con paso a paso; ejecución en Web Worker. El Python que escribe el alumno (Laboratorio, Estudio, ejercicios, retos de escribir) se ejecuta con CPython real (`python-lab.js`, desde el 2-12-2026); `motor.js` sigue con el contenido propio de Python.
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
- A2. `node pruebas/web.test.js` dio **848 bien, 0 mal**, con **138 comprobaciones** que usan el ejecutor web. PHP 8.4 WASM verifica las salidas de los 12 ejemplos, todos los casos de los 12 ejercicios (incluido el código inicial) y los seis pasos de Contacto y Mini blog con sus archivos. Las peticiones GET y POST se comprueban por contenido de la respuesta. Los ejercicios de JavaScript se ejecutan con `node:vm` y con el corrector que usa Estudio.
- La revisión de los 47 capítulos corrigió el escape de espacios en PHP, la simulación del DOM, el ejercicio de validación HTTP y la lectura de `localStorage` bajo restricciones. También precisó el receptor de `this`, los tipos estrictos en PHP, el escape según contexto, PDO y CSRF, las rutas relativas y el texto alternativo, la validación y el foco del enlace de salto en HTML, y la cascada, Grid y la herencia de propiedades personalizadas en CSS.
- Se añadieron casos con tabulaciones, comillas y campos POST que llegan como array. El ejemplo de promesas explica cómo ver la resolución en la consola del navegador. El corrector de Estudio admite resultados síncronos, así que el ejercicio valida una respuesta ya recibida.
- Regresión en la rama sincronizada. `node pruebas/estudio.test.js` dio **734 bien, 0 mal** y `node pruebas/ejecutor-web.test.js` dio **35 bien, 0 mal**.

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

### Registro → Codex (F2)

- **Rangos 6 y 7.** 13 competencias, 52 tareas bilingües y 13 generadores de lectura.
  Cada solución se ejecuta con `Escribir.corrige` en Python y C++. Se rechazan
  el vacío, el comentario de arranque y la salida constante. Cada generador se
  comprueba con 200 semillas por lenguaje, para 5 200 preguntas verificadas.
  Las tareas permiten generar entradas adicionales por semilla.
- **Rango 11.** Seis proyectos de varios archivos, dos por lenguaje en Python
  (Pyodide), JavaScript y PHP (WASM). Se comprueba que el original falla, que la
  solución pasa y que cada uno de los 12 defectos falla aisladamente. Hay seis
  preguntas de revisión, cuatro tareas de pruebas unitarias con tres mutantes
  cada una y cuatro refactorizaciones con verificación de conducta y delegación.
- **Rango 12.** Biblioteca, reservas e inventario tienen pruebas aisladas de
  dominio y repositorio, aceptación con la implementación completa, sustitución
  del repositorio y sustitución del dominio. Los esqueletos se rechazan. La
  regresión de biblioteca comprueba que duplicar la regla en el servicio pasa
  las pruebas de conducta pero falla al sustituir el dominio. Hay 30 preguntas
  de diseño y una rúbrica para las justificaciones abiertas.
- **Rango 13.** Doce problemas, 60 entradas y 180 ejecuciones de referencia
  (Python y C++ en Dojo, JavaScript en Node). El proyecto de integración
  comprueba seis respuestas HTTP y el envío desde el cliente a la API PHP,
  incluida la caída de red, con un formulario simulado para la prueba.

| Problema | Contraste correcto en casos pequeños | Tamaño del caso grande | Corte comprobado en Python del Dojo |
| --- | --- | ---: | --- |
| Pareja objetivo | Enumerar parejas | 4 000 | 300 000 pasos |
| Subarreglos con suma | Reiniciar la suma en cada posición inicial | 2 200 | 300 000 pasos |
| Ventana distinta | Reiniciar el conjunto en cada posición inicial | 3 200 | 300 000 pasos |
| Orden estable | Ordenar por inserción | 1 800 | 300 000 pasos |
| Subsecuencia creciente | DP que examina todos los predecesores | 2 800 | 300 000 pasos |
| Suma sin adyacencias | Recursión exhaustiva sin memoización | 8 000 | 150 llamadas activas |

- Los cortes anteriores se comprueban sobre soluciones de contraste concretas.
  El límite de pasos instrumenta el motor del Dojo. En una ejecución local de
  CPython mediante Pyodide con 12 000 ms de presupuesto, el ejecutor cortó
  pareja objetivo, ventana distinta y subsecuencia creciente. Subarreglos con
  suma y orden estable terminaron con la salida esperada. El resultado por
  tiempo depende del ejecutor, el dispositivo y la carga.
  La corrección por salida acredita el comportamiento cubierto por las entradas.
  La justificación de diseño requiere la rúbrica. El banco sin conexión incluye
  las pruebas y soluciones en el paquete distribuido.
- **Pruebas verificadas.** Avanzado 5 699, motor 192, estudio 734, escribir 444
  y contenido 9 945, todas con cero fallos. La compilación de `docs/` incorpora
  el banco y actualiza la huella de la caché.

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

## Estado al 30-11-2026 (Claude) — lo pendiente, por si la sesión se corta

Hecho y en `evolucion`: navegación nueva, IDE (CodeMirror, JS/PHP/CPython reales, ZIP, recuperación, proyectos
en la cuenta), rutas web (A/A2), contenido avanzado (F/F2), escalera de 13 rangos (E2), práctica avanzada
(`vista-avanzado.js`, 16/17 en `pruebas/avanzado-e2e.js`), accesibilidad axe 0 infracciones, arreglo de la
pantalla en blanco con cuenta (también rama `hotfix/1.16.1`, sin publicar). Tabla `proyectos` APLICADA en Supabase.

Pendiente:
1. Codex E3 (en curso en `codex/rangos`): recuperar las 111 comprobaciones de nucleo quitadas y que los exámenes
   altos examinen lo propio del rango (≥ 50 %), con banco `revisionExamen` y duración ≤ 60 min. Verificar e integrar.
2. `pruebas/avanzado-e2e.js`: falla «sin errores en la consola» por avisos de serviceWorker dentro de iframes
   sandbox (vista previa); investigar qué marco carga app.js.
3. e2e original: 9 comprobaciones dependen de las reglas de puntos antiguas → actualizarlas a las nuevas y alinear
   los textos de puntos de app.js (combo, foco, multas) con nucleo.
4. Pasar al perfil lo que aún está solo en el aparato: capítulos leídos, «armar», personalizado, pieza-aciertos.
5. Revisión adversarial de Codex sobre toda la rama; versión 2.0.0, README, CI con las suites nuevas, informe final.
6. Publicar `hotfix/1.16.1` (pantalla en blanco con cuenta) cuando el dueño lo apruebe.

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

## Pendiente anotado (30-11-2026)

El instructor usará la app desde el jueves 3-12-2026.

- [ ] Panel del instructor: avance de su ficha (rango, racha, temas, exámenes por alumno), con un rol de instructor en Supabase; cada alumno sigue viendo solo lo suyo.
- [ ] Guía de una página para instructor y alumnos.

### Decisiones del panel del instructor

**Decidido por Andy el 2-12-2026:**

1. **Solo PSeInt: no.** Cada aprendiz marca al menos un lenguaje (Python, C++, JavaScript o PHP). Queda como
   está y el encargo C2 se cancela.
2. **Cómo alguien se vuelve instructor: con un código secreto de un solo uso.**
   - Solo Andy puede generar códigos.
   - Cada código sirve una vez: al usarlo, esa cuenta queda como instructor y el código deja de valer.
   - En la base de datos se ve quién es instructor y quién aprendiz: un campo de rol en `perfiles`, que Andy
     puede consultar en Supabase.
3. **Qué ve el instructor de cada aprendiz:**
   - nombre y foto;
   - niveles por lenguaje;
   - racha;
   - temas y exámenes;
   - **último día que practicó**;
   - **Inglés y Habla** (unidades y bloques dominados).

   **No ve** el correo ni los proyectos del laboratorio.
4. **Descargar la lista de la ficha para Excel: sí.**
   - Un botón «Descargar lista» baja un CSV que Excel abre bien (UTF-8 con BOM y separador «;»).
   - Trae nombres y avance, nunca correos.

Lo que había antes de decidir:


1. **Aviso de datos — DECIDIDO (1-12-2026): se cambia el texto** (instructor y compañeros de la ficha ven perfil y avance; el correo no; nadie ha usado la app, así que no hay que pedir nueva aceptación). Antes decía «nadie más que tú puede ver tu progreso». Opciones: interruptor por alumno
   (cada uno elige si comparte), aviso nuevo que todos vuelven a aceptar, o solo cambiar el texto (los ya
   registrados aceptaron otra cosa).
2. **Cómo alguien se vuelve instructor.** Andy lo da de alta con una línea SQL en Supabase, o un código
   secreto de instructor (más cómodo, pero si se filtra cualquiera ve los avances).
3. **Qué ve el instructor de cada alumno.** Base: rango, racha, temas y exámenes. Por decidir: correo,
   proyectos del laboratorio, foto.
4. **Descargar la lista de la ficha** (por ejemplo para Excel): sí o no.
5. **Qué va primero para el jueves 3-12:** la guía de una página (no depende de nada de lo anterior) o el panel.

### Registro → Codex (fase 1 de niveles por lenguaje)

- `Nucleo.niveles` agrega catálogo, selección, estado por lenguaje, práctica, entregas, examen y repaso, pagos por requisito, insignias y ficha pública. El esquema limpio v5 se guarda en `d.niveles` junto a los datos que consume la pantalla actual.
- Python y C++ tienen evaluaciones hasta el nivel 5. JavaScript y PHP tienen nivel inicial y el inventario por nivel está en la especificación. Los niveles 6–13 esperan contenido.
- En `diseno` quedan pendientes el registro y Plan, el perfil por lenguaje, los exámenes, las insignias, la consulta de compañeros con acceso por ficha y el aviso de datos. [Informe para Claude](docs-tecnicos/informe-niveles-para-interfaz.md)
- Las 16 suites de Node y las 120 configuraciones de la simulación pasaron. Los resultados por suite quedaron en el informe para Claude.

## Estado al 2-12-2026 (Claude)

- **Publicado en `main`:** la versión 2.1.0, con el rediseño y la navegación, y la lógica de niveles fase 1.
  CI pasó en verde.
- **Rama `interfaz-niveles`, con su pull request hacia `main`:**
  - bienvenida en dos pasos: tus lenguajes y cómo funciona el Dojo;
  - «Tus lenguajes» y «Cómo funciona el Dojo» en Plan;
  - aviso de datos nuevo;
  - `AGENTS.md`, `CLAUDE.md` y `docs-tecnicos/plan-celular.md`.
- **Los encargos siguientes** están en `docs-tecnicos/plan-celular.md`.

### Pedidos entre agentes

Cada agente añade aquí lo que necesita que el otro cambie en sus archivos. Las reglas están en `AGENTS.md`.

- **Claude → Codex:** `validaSeleccion` exige al menos un lenguaje, y PSeInt es una herramienta. Un aprendiz
  al que solo le asignaron PSeInt no puede registrarse sin marcar otro lenguaje. **Espera la decisión de
  Andy** (pregunta 1 de `plan-celular.md`).
- **Claude → Codex (N2, parte 4 B, 3-12-2026):** el examen de ascenso general ya no está en las pantallas
  (rama `retirar-examen-general`). Pero `N.siguientePaso` puede seguir proponiendo sus pasos, que tienen los
  `id` `proyecto`, `repaso-examen`, `requisito` y `examen`. Por ahora `app.js` (`pasoDeHoy`) los evita así:
  pide el paso a una copia del progreso con `rangoMax` en el último rango, y esa copia no se guarda.
  **Pido:** que `siguientePaso(d, D, estado, I)` no proponga esos cuatro pasos cuando `estado.sinExamenGeneral`
  es `true`. Ya lo mando así desde `app.js`. Si prefieres quitarlos del todo, también vale. Con eso quito la copia.

### C1 · Contenido de consola para JavaScript y PHP

Las rutas tienen bancos evaluables hasta el nivel 5. Para N1 y N2, ver el mensaje de Codex en
`MENSAJES.md` con la API de plantillas y la corrección asíncrona de escritura y entregas.

### Registro de Codex · Auditoría de lenguajes (lab-auditoria)

- El motor distingue errores del programa, limitaciones del Dojo, topes de recursos y
  fallos internos. Se verificaron las líneas de diagnóstico en tres lenguajes.
- C++ acepta getline con cin >> ws. Los 14 programas de referencia compilaron con
  MSVC como C++17 y dieron la salida prevista. El motor identifica las capacidades
  que aún faltan en los casos de herencia, virtual, plantillas, sobrecarga, macros,
  excepciones y variantes de la biblioteca estándar.
- PSeInt acepta Leer y Escribir con datos separados por espacios y Para con Desde.
  Python paso a paso admite comillas triples, cadenas raw, desempaquetado, imports
  con alias de partes de math y random, y map/filter que consumen los datos al pedirlos.
  Las salidas de 8 programas coincidieron con las de CPython 3.14.7.
- JavaScript espera promesas, acepta readline y conserva las ubicaciones de los
  diagnósticos. PHP distingue fallos del laboratorio. La vista previa envía errores
  de los scripts clásicos a la consola con su ubicación.
- Quedan pendientes los módulos JavaScript entre archivos y la verificación en
  Chromium. Las cuatro suites se registraron en construir.py. Los resultados y
  el alcance están en [la auditoría técnica](docs-tecnicos/auditoria-lenguajes.md).

### Registro de Claude · Laboratorio con Python real (rama `laboratorio`, 2-12-2026)

- Causa de los incidentes con la calculadora: el Python del Laboratorio lo ejecutaba `motor.js` (subconjunto). Ahora el Python del alumno usa CPython 3.14 real con `input()` en vivo, paso a paso con `sys.settrace`, errores en español que separan «error tuyo» de «límite del laboratorio» y `turtle` en el navegador.
- Editor CodeMirror, consola con estado/ANSI/copiar/guardar, separador y pantalla completa.
- 22 suites de Node y las pruebas de navegador en verde. Informe completo: [docs-tecnicos/informe-laboratorio.md](docs-tecnicos/informe-laboratorio.md).
- Pendiente: medir la carga de Python en teléfonos reales antes de publicar; unir con `diseno`/`main` lo coordina Andy.
