# Escalera de dominio del Dojo

Cada ascenso requiere llenar el tramo en código, inglés y habla de programador, superar las comprobaciones de dominio y aprobar un examen al **100 %**. Los puntos administran el ritmo. El dominio depende de entregas o respuestas distintas y del examen. El rango aprobado se conserva al fallar.

## Qué acredita cada rango

Los rangos se enumeran desde uno en este documento. `d.rangoMax`, `estadoExamen().rango` y `planExamen` usan índices desde cero. Las competencias de `Avanzado` usan números de rango desde uno.

La composición indica **código básico / escritura básica / inglés / habla**, seguida de práctica avanzada y web. Cada plan cubre todos los temas, unidades y bloques requeridos. Las preguntas avanzadas y web se muestrean de los bancos que se practican para el rango. Los alcances de la tabla son acumulados.

| Rango | Alcance y evidencia nueva | Umbral | Examen y minutos modelados | Entrega requerida |
| --- | --- | ---: | --- | --- |
| Aprendiz | Inicio de la ruta | 0 | — | — |
| Iniciado | Temas 1–3, unidad 1, bloque 1. Salida, variables y operaciones. | 450 | 5/1/3/3 · 6,7 min | Calculadora de propinas |
| Estudiante de código | Temas 1–5, unidades 1–3, bloques 1–2. Entrada y decisiones. | 1.400 | 6/1/5/4 · 8,2 min | Calificador de notas |
| Programador en formación | Temas 1–7, unidades 1–5, bloques 1–3. Bucles condicionales y contados. | 3.000 | 7/2/7/4 · 12,0 min | Tabla de multiplicar con estadísticas |
| Programador principiante | Temas 1–10, unidades 1–6, bloques 1–3. Arreglos, listas, funciones y texto. | 5.400 | 10/2/8/4 · 13,6 min | Analizador de texto |
| Programador intermedio | Unidad 7. Colecciones, validación, funciones avanzadas, registros y referencias. | 9.000 | 10/2/9/4 + 1 lectura y 1 escritura avanzada · 18,3 min | Tareas de cada competencia intermedia y lectura en sus lenguajes |
| Programador avanzado | Unidad 8 y bloque 4. Objetos, invariantes, recursión y búsqueda. | 13.800 | 9/2/9/5 + 2 lecturas y 2 escrituras avanzadas · 22,5 min | Tareas y lectura de las competencias avanzadas |
| Desarrollador frontend | Unidad 9 y práctica de HTML, CSS y JavaScript. | 19.900 | 9/2/10/5 + 4 avanzadas y 3 web · 30,7 min | Portafolio adaptable y lista de tareas local |
| Desarrollador full-stack | Unidad 10, bloque 5 y práctica de PHP además de frontend. | 27.900 | 9/2/11/5 + 4 avanzadas y 4 web · 33,6 min | Formulario de contacto y blog |
| Ingeniero de software | Unidades 11–13 y bloque 6. Integra interfaz, validación y servidor en el portafolio práctico. | 37.900 | 9/2/13/6 + 4 avanzadas, 4 web y 1 pregunta web · 35,2 min | Los cuatro proyectos web, con el blog como entrega integrada, y los casos `algoritmos-clasicos-4` (Python) y `constructores-4` (C++) |
| Programador senior | Repara código ajeno, localiza y justifica hallazgos del banco, escribe pruebas contra mutantes y refactoriza con criterios. | 50.400 | 9/2/13/6 + 4 avanzadas, 4 web y 1 pregunta web · 35,2 min | 4 mantenimientos y 4 revisiones distintos, 2 entregas de pruebas y 2 refactorizaciones |
| Arquitecto de software | Bloque 7. Implementa sistemas modulares desde especificaciones y elige justificaciones de diseño. | 64.900 | 9/2/13/7 + 4 avanzadas, 4 web y 2 preguntas de web/diseño · 35,9 min | 2 sistemas modulares y 8 decisiones distintas que cubran las 4 competencias del banco |
| Ingeniero de élite | Unidad 14 y bloque 8. Algoritmos con casos de estrés, integración full-stack y retención en las tres áreas. | 82.400 | 8/2/14/8 + 4 avanzadas, 4 web, 2 preguntas de web/diseño y 1 algoritmo · 42,5 min | 4 problemas distintos con evidencia en Python, C++ y JavaScript, y Solicitudes de inventario |

`sabe` contiene objetos `{ texto, verifica }`. Cada ID de `verifica` pertenece a `requisitosRango(k)` y se refleja en una comprobación que puede bloquear el examen. La rúbrica de diseño disponible comprueba código, separación de responsabilidades y colaboración entre módulos mediante tests. Sus preguntas evalúan la elección de explicaciones y alternativas justificadas. La redacción libre de una justificación requiere una evaluación adicional. El rango tampoco certifica experiencia profesional, reuniones orales ni decisiones de arquitectura fuera de los escenarios evaluados.

## Evidencia, XP y retención

- Temas, unidades y bloques exigen al menos un 80 % de acierto en los últimos ocho ítems distintos. Los temas incluyen ejercicio comprobado y variedad de plantillas. Las unidades incluyen conversación. Las competencias avanzadas piden dos tareas distintas y pruebas de lectura y escritura en los lenguajes que admite su banco.
- Cada ruta web exige evidencias en los cinco niveles, tres ejercicios distintos de nivel 4–5 y el 100 % de la evaluación completa. Un proyecto exige pasos comprobados en orden y una entrega final. Los proyectos y logros pagan por ID, con una sola recompensa aunque se añada un segundo lenguaje. Los identificadores y niveles proceden de los catálogos.
- El crédito diario de práctica está limitado por ítem y área. Repetir un ítem conocido en otro día tiene rendimiento reducido. Metas, combo y foco registran actividad. El reparto del salto de XP es 40 % código, 35 % inglés y el resto habla. `d.puntos` equivale al mínimo del rango aprobado más los tres saldos del tramo. Los saldos se mantienen entre cero y sus topes. Suspender cuesta el 5 % del salto con un mínimo de 20 XP. El repaso obligatorio habilita el siguiente intento cuando se recuperan también los puntos. Aprobar aporta 150 XP al siguiente tramo.
- Para la cima, se guardan las últimas diez revisiones elegibles de ítems distintos **por área**. Una revisión es elegible cuando han pasado al menos **14 días naturales** desde la última práctica registrada de ese ítem, sea acierto o fallo. Sólo cuenta la primera respuesta de la nueva sesión. Volver a practicar antes del intervalo reinicia el reloj del ítem. Se exige al menos **9 de 10** aciertos en cada área y que las diez muestras estén dentro de los últimos **90 días**. Las claves son plantilla y lenguaje para código, y el ID de tarjeta del catálogo para inglés y habla. La evidencia registra la fecha anterior, la fecha de revisión y el resultado. El simulador revisita tarjetas reales con el reloj desplazado.

## Contrato de integración

- `requisitosDominio(d, k)` devuelve faltantes `{ requisito, area, id, titulo, falta, accion }`. `accion.tipo` usa `tema`, `unidad`, `bloque`, `estudio` (con `lang` y `capitulo`), `web` (con `lang`) o `avanzado` (con `id`). Si falta el banco avanzado, el rango intermedio queda bloqueado con motivo visible. `estadoExamen(d).proyectoId` selecciona el proyecto antiguo con `Escribir.proyectoDe(proyectoId)` en los primeros cuatro ascensos. Los demás muestran sus entregas desde `faltan`.
- `sumaPuntosWeb(d, { tipo, id, nivel?, proyectoId?, ok? })` acepta `ejercicio`, `paso` y `proyecto`. El paso usa el ID textual en `Web.proyectos[].pasos[].id`. `registraEvaluacionWeb(d, lang, bien, total)` valida el tamaño del banco y guarda la mejor fracción entre cero y uno. `d.web.hechos` guarda fechas por ID, `d.web.pasos` guarda listas ordenadas por proyecto y `d.web.evaluaciones` guarda la mejor nota por lenguaje.
- `registraLogro(d, { tipo, id, lang?, ok?, opcion?, estresOk? })` acepta `tarea`, `lectura`, `mantenimiento`, `revision`, `tests`, `refactor`, `diseno`, `decisiones`, `algoritmo` e `integracion`. Para `revision` y `decisiones`, envía el índice `opcion` elegido. Para `algoritmo`, envía `estresOk: true` sólo si pasaron los casos de estrés además de los funcionales. Envía `lang` para ejercicios multilenguaje. El núcleo registra resultados del verificador de cada pantalla. `d.logros` guarda fecha y lenguajes acreditados con claves `tipo:id`.
- `planExamen` mantiene los tipos existentes y devuelve `lectura {id, lang, seed}`, `escribe-av {tarea, lang}`, `web {ejercicio}`, `test {fuente, id}` y `algoritmo {id, lang}`. `test.fuente` identifica `web-eval` o `diseno`. `registraExamen` exige el recuento exacto por área, totales coherentes y especificaciones conocidas para reconstruir el repaso. Mantenimiento, diseño y proyectos full-stack se corrigen fuera del examen. El máximo de 42,5 minutos es una estimación del simulador.

## Migración y límite del guardado offline

El esquema v4 migra la escalera anterior por cobertura y por los proyectos básicos equivalentes. Los índices de llegada para los antiguos índices 0–9 son **0 / 0 / 1 / 1 / 2 / 2 / 3 / 3 / 3 / 4** cuando el historial y los proyectos respaldan toda esa cobertura. Un aprobado parcial histórico queda en el archivo, pero no acredita la cobertura completa. Los rangos adquiridos sólo por puntos conservan su historial de actividad y el saldo original en `puntosEscaleraAnterior`.

`avisoEscalera` se crea una vez durante la migración con `{ de, a }`. El consumidor puede eliminarlo tras mostrarlo y guardar el progreso. Los intentos y los proyectos anteriores quedan archivados. Los pasos equivalentes se mapean por proyecto, y el saldo sobre el umbral antiguo se reparte dentro del nuevo tramo. El estado se vuelve a validar al importar incluso después del cambio de escalera.

El historial nuevo reconstruye ascensos consecutivos. Los guardados con evidencia incongruente se sanean. El dispositivo sigue siendo el origen de las notas y de las fechas, por lo que una copia íntegramente fabricada puede imitar datos válidos. La comparación verificable entre personas requeriría una fuente de resultados autenticada.

## Curva medida

`node pruebas/simulacion-rangos.js` ejecuta los registradores, los cerrojos de dominio, los planes y los ascensos del núcleo con un reloj controlado y semillas fijas. Imprime umbrales, saltos, cocientes, XP neto por fuente y probabilidades de examen. Los saltos van de **450** a **17.500 XP** y nunca disminuyen. En cada examen se simulan respuestas independientes. La práctica eleva el acierto en los perfiles de aprendizaje. Las entregas se simulan con su duración y su veredicto, mientras las suites de contenido prueban los verificadores y los programas reales.

El objetivo a **20 min/día** es alcanzar Ingeniería de software entre **360–550 días** y la cima entre **720–1100 días**. Los recorridos de sesiones cortas reservan tiempo de varios días para sentadas de examen más largas. En la etapa final se separan tarjetas de práctica para respetar su intervalo de retención incluso cuando hay mucho tiempo diario. Estos son resultados condicionados al modelo, no medidas de alumnos reales.

| Rango alcanzado | Constante, 20 min, 70 % inicial | Intensivo, 120 min, 85 % inicial | Pausa y vuelta, 20 min | Granjero / sin inglés / acierto fijo 50 % / solo web |
| --- | ---: | ---: | ---: | ---: |
| Aprendiz | 0 | 0 | 0 | 0 |
| Iniciado | 10 | 8 | 10 | — |
| Estudiante de código | 18 | 15 | 18 | — |
| Programador en formación | 39 | 24 | 39 | — |
| Programador principiante | 59 | 33 | 59 | — |
| Programador intermedio | 101 | 65 | 174 | — |
| Programador avanzado | 139 | 91 | 213 | — |
| Desarrollador frontend | 196 | 121 | 283 | — |
| Desarrollador full-stack | 273 | 153 | 354 | — |
| Ingeniero de software | 362 | 191 | 450 | — |
| Programador senior | 488 | 246 | 570 | — |
| Arquitecto de software | 625 | 309 | 725 | — |
| Ingeniero de élite | 790 | 380 | 913 | — |

El horizonte es de **1100 días**. El constante llega al rango 10 en el día **362** y al 13 en el **790**. Aprueba el último examen con una probabilidad modelada del **45,988 %** en ese intento y termina con **10/10** repasos válidos por área. El intensivo alcanza ambos rangos en los días **191** y **380**. El perfil de acierto fijo suspende sus **105** intentos del examen inicial, con una probabilidad de **0,024 %** en cada uno. El granjero, el perfil sin inglés y el perfil que completa todo Web ni siquiera abren el primero.
