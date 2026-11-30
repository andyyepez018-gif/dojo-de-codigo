# Escalera de dominio del Dojo

Cada ascenso requiere llenar el tramo en código, inglés y habla de programador, superar las comprobaciones de dominio y aprobar un examen al **100 %**. Los puntos administran el ritmo. El dominio depende de entregas o respuestas distintas y del examen. El rango aprobado se conserva al fallar.

## Qué acredita cada rango

Los rangos se enumeran desde uno en este documento. `d.rangoMax`, `estadoExamen().rango` y `planExamen` usan índices desde cero. Las competencias de `Avanzado` usan números de rango desde uno.

La composición indica **código básico / escritura básica / inglés / habla**, seguida de los demás ítems. Los alcances de dominio son acumulados. El examen conserva una muestra de rangos anteriores y dedica al menos la mitad de sus preguntas técnicas al contenido nuevo. En cada área lingüística aparecen todas las unidades o bloques nuevos y una muestra de los anteriores que caben en el cupo.

| Rango | Alcance y evidencia nueva | Umbral | Examen y minutos modelados | Entrega requerida |
| --- | --- | ---: | --- | --- |
| Aprendiz | Inicio de la ruta | 0 | — | — |
| Iniciado | Temas 1–3, unidad 1, bloque 1. Salida, variables y operaciones. | 450 | 5/1/3/3 · 17 min | Calculadora de propinas |
| Estudiante de código | Temas 1–5, unidades 1–3, bloques 1–2. Entrada y decisiones. | 1.400 | 7/1/4/3 · 20,5 min | Calificador de notas |
| Programador en formación | Temas 1–7, unidades 1–5, bloques 1–3. Bucles condicionales y contados. | 3.000 | 8/2/5/4 · 29,5 min | Tabla de multiplicar con estadísticas |
| Programador principiante | Temas 1–10, unidades 1–6, bloques 1–3. Arreglos, listas, funciones y texto. | 5.400 | 12/2/6/3 · 33,5 min | Analizador de texto |
| Programador intermedio | Unidad 7. Colecciones, validación, funciones avanzadas, registros y referencias. | 9.000 | 3/1/4/3 + 3 lecturas y 1 escritura intermedias · 26 min | Tareas de cada competencia intermedia y lectura en sus lenguajes |
| Programador avanzado | Unidad 8 y bloque 4. Objetos, invariantes, recursión y búsqueda. | 13.800 | 2/0/4/3 + 4 lecturas y 2 escrituras, repartidas entre los bancos intermedio y avanzado · 28 min | Tareas y lectura de las competencias avanzadas |
| Desarrollador frontend | Unidad 9 y práctica de HTML, CSS y JavaScript. | 19.900 | 1/0/4/3 + 1 lectura, 1 escritura avanzada y 3 ejercicios frontend · 35 min | Portafolio adaptable y lista de tareas local |
| Desarrollador full-stack | Unidad 10, bloque 5 y práctica de PHP además de frontend. | 27.900 | 1/0/4/3 + 1 lectura, 1 ejercicio JS, 2 ejercicios PHP y 1 pregunta PHP · 29 min | Formulario de contacto y blog |
| Ingeniero de software | Unidades 11–13 y bloque 6. Integra interfaz, validación y servidor en el portafolio práctico. | 37.900 | 1/0/5/4 + 4 ejercicios web, 1 escritura avanzada y 2 lecturas. Cuatro ítems abordan integración y validación · 44 min | Los cuatro proyectos web, con el blog como entrega integrada, y `algoritmos-clasicos-4` (Python) y `constructores-4` (C++) |
| Programador senior | Repara código ajeno, localiza y justifica hallazgos del banco, escribe pruebas contra mutantes y refactoriza con criterios. | 50.400 | 2/0/4/3 + 6 revisiones, 2 lecturas, 1 ejercicio PHP y 1 pregunta JS · 25 min | 4 mantenimientos y 4 revisiones distintos, 2 entregas de pruebas y 2 refactorizaciones |
| Arquitecto de software | Bloque 7. Implementa sistemas modulares desde especificaciones y elige justificaciones de diseño. | 64.900 | 1/0/4/4 + 6 decisiones de diseño, 2 revisiones, 1 lectura, 1 ejercicio JS y 1 pregunta PHP · 25,5 min | 2 sistemas modulares y 8 decisiones distintas que cubran las 4 competencias del banco |
| Ingeniero de élite | Unidad 14 y bloque 8. Algoritmos con casos de estrés, integración full-stack y retención en las tres áreas. | 82.400 | 0/0/4/4 + 3 algoritmos, 1 decisión de diseño, 1 revisión y 1 ejercicio PHP · 53 min | 4 problemas distintos con evidencia en Python, C++ y JavaScript, y Solicitudes de inventario |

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
- `planExamen` mantiene los tipos existentes y devuelve `lectura {id, lang, seed}`, `escribe-av {tarea, lang}`, `web {ejercicio}`, `test {fuente, id}` y `algoritmo {id, lang}`. La fuente `revision` se busca en `Avanzado.revisionExamen`, `diseno` en `Avanzado.cuestionario` y `web-eval` en `Web.evaluaciones`. El banco de revisión tiene 24 ítems en Python, JavaScript y PHP. El examen senior extrae tres casos reproducibles y tres observaciones de revisión, con al menos una de seguridad. Las pruebas ejecutan cada opción de entrada contra el contrato para verificar que sólo una revela el defecto. `registraExamen` exige el recuento exacto por área, totales coherentes y especificaciones conocidas para reconstruir el repaso.
- `duracionExamen(plan)` devuelve minutos estimados. Cuenta 1 por ítem breve, 1,5 para completar u ordenar, 5 para escritura básica, 7 para escritura avanzada, 6 para práctica web y 12 para un algoritmo. La tabla registra máximos de 50 semillas por rango, con 60 minutos como límite. Las entregas largas de mantenimiento, diseño y full-stack se corrigen fuera del examen.

## Migración y límite del guardado offline

El esquema v4 migra la escalera anterior por cobertura y por los proyectos básicos equivalentes. Los índices de llegada para los antiguos índices 0–9 son **0 / 0 / 1 / 1 / 2 / 2 / 3 / 3 / 3 / 4** cuando el historial y los proyectos respaldan toda esa cobertura. Un aprobado parcial histórico queda en el archivo, pero no acredita la cobertura completa. Los rangos adquiridos sólo por puntos conservan su historial de actividad y el saldo original en `puntosEscaleraAnterior`.

`avisoEscalera` se crea una vez durante la migración con `{ de, a }`. El consumidor puede eliminarlo tras mostrarlo y guardar el progreso. Los intentos y los proyectos anteriores quedan archivados. Los pasos equivalentes se mapean por proyecto, y el saldo sobre el umbral antiguo se reparte dentro del nuevo tramo. El estado se vuelve a validar al importar incluso después del cambio de escalera.

El historial reconstruye ascensos consecutivos. Los aprobados E2 conservan su validez con el tamaño histórico de examen. Los intentos nuevos se validan con los cupos E3. Los guardados con evidencia incongruente se sanean. El dispositivo sigue siendo el origen de las notas y de las fechas, por lo que una copia íntegramente fabricada puede imitar datos válidos. La comparación verificable entre personas requeriría una fuente de resultados autenticada.

## Curva medida

`node pruebas/simulacion-rangos.js` ejecuta los registradores, los cerrojos de dominio, los planes y los ascensos del núcleo con un reloj controlado y semillas fijas. Imprime umbrales, saltos, cocientes, XP neto por fuente y probabilidades de examen. Los saltos van de **450** a **17.500 XP** y nunca disminuyen. En cada examen se simulan respuestas independientes. La práctica eleva el acierto en los perfiles de aprendizaje. Las entregas se simulan con su duración y su veredicto, mientras las suites de contenido prueban los verificadores y los programas reales.

El objetivo a **20 min/día** es alcanzar Ingeniería de software entre **360–550 días** y la cima entre **720–1100 días**. Los recorridos de sesiones cortas reservan tiempo de varios días para sentadas de examen más largas. En la etapa final se separan tarjetas de práctica para respetar su intervalo de retención incluso cuando hay mucho tiempo diario. Estos son resultados condicionados al modelo, no medidas de alumnos reales.

| Rango alcanzado | Constante, 20 min, 70 % inicial | Intensivo, 120 min, 85 % inicial | Pausa y vuelta, 20 min | Granjero / sin inglés / acierto fijo 50 % / solo web |
| --- | ---: | ---: | ---: | ---: |
| Aprendiz | 0 | 0 | 0 | 0 |
| Iniciado | 12 | 8 | 12 | — |
| Estudiante de código | 23 | 15 | 23 | — |
| Programador en formación | 45 | 22 | 45 | — |
| Programador principiante | 77 | 31 | 131 | — |
| Programador intermedio | 112 | 62 | 171 | — |
| Programador avanzado | 155 | 88 | 209 | — |
| Desarrollador frontend | 206 | 119 | 261 | — |
| Desarrollador full-stack | 297 | 150 | 333 | — |
| Ingeniero de software | 387 | 188 | 424 | — |
| Programador senior | 528 | 240 | 541 | — |
| Arquitecto de software | 666 | 300 | 695 | — |
| Ingeniero de élite | 830 | 371 | 859 | — |

El horizonte es de **1100 días**. El constante llega al rango 10 en el día **387** y al 13 en el **830**. Aprueba el último examen con una probabilidad modelada del **67,346 %** en ese intento y termina con **10/10** repasos válidos por área. El intensivo alcanza ambos rangos en los días **188** y **371**. El perfil de acierto fijo suspende sus **97** intentos del examen inicial, con una probabilidad de **0,024 %** en cada uno. El granjero, el perfil sin inglés y el perfil que completa todo Web ni siquiera abren el primero.

## Correspondencia de pruebas E1 → E3

La revisión usa `git diff c00a862~1 c00a862 -- pruebas/nucleo.test.js`. Cada fila identifica una aserción retirada o modificada. Las filas parametrizadas representan todas las ejecuciones que cubría la misma llamada. Las referencias R1–R54 son las etiquetas nuevas de `pruebas/nucleo.test.js`.

| Aserción anterior | Aserción actual o motivo de obsolescencia |
| --- | --- |
| normaliza | Se mantiene «normaliza …» con v4. |
| puntos: aciertos por plantilla, ejercicio y cinturón | Se mantiene la prueba homónima, calculada desde el umbral vigente. |
| variar idioma y formato de una sola plantilla no demuestra variedad | Se mantiene la prueba homónima con la ventana de ocho ítems. |
| diez rangos, de Aprendiz a Ingeniero de élite | R1. Se verifican los trece rangos vigentes. |
| mínimos crecientes | «salto creciente y examen al 100 %», para los doce ascensos. |
| rango con 0 puntos | R1 |
| rango máximo | R1 |
| faltan y progreso | R1 |
| topes del rango 2: 120 / 105 / 75 | R2. El primer tramo tiene 180 / 158 / 112 XP. |
| los topes de cada tramo suman lo que separa un rango del siguiente | R2 |
| un mismo ítem de inglés solo paga una vez por día | R3 |
| el tope diario limita la práctica de inglés | R4 |
| solo con inglés no se llega al examen: el inglés se para en su tope (105) | R5. El tope de inglés vigente es 158 XP. |
| el primer fallo del ítem resta aunque la parte esté llena | R6 |
| el tope por ítem y día sigue activo tras exportar | R7 |
| el código guarda sitio para el proyecto (la mitad de su parte) | R8 |
| el estado de las partes | R8 |
| los puntos siempre cuadran: mínimo del rango + las tres partes | R8 y las migraciones de cada rango |
| progreso de antes: los puntos de más se recortan al tope del tramo y se reparten | R10 |
| progreso de antes en el rango 3: lo que pasa de su mínimo se reparte 40/35/25 | R10 |
| un tramo que no cuadra con los puntos se repara | R9 |
| un tramo bueno se conserva | R9 |
| con inglés y habla llenos pero sin código ni proyecto, el examen no se abre | R13 |
| un paso mal en un área sin saldo no resta de las otras | R13 |
| cada paso bien +40 | R14 |
| terminar el proyecto llena el código hasta su tope (120) | R14. El tope inicial de código vigente es 180 XP. |
| con los puntos y el proyecto, pero sin dominar los temas, el examen sigue cerrado | R15 |
| dice qué falta dominar: 2 temas, 1 unidad y 1 bloque | R15. El primer ascenso pide tres temas. |
| el siguiente paso no manda al proyecto si ya está hecho | R15 |
| dominando lo que entra, el examen se abre | R16 |
| repetir un paso ya hecho no da puntos | R14 |
| llenar la última parte abre el examen y conserva el rango aprobado | R17 |
| equivocarse resta 5 y corta el combo | R18 |
| repetir acierto con la misma plantilla no devuelve puntos | R18 |
| un acierto nuevo recupera hasta el tope | R18 |
| una respuesta no basta y no modifica el examen actual | R19 |
| un examen futuro y un resultado sin desglose no se aceptan | R19 |
| suspender descuenta la multa del tramo y no sube | R21 |
| suspender exige recuperar puntos y repasar fallos | R21 |
| reintento inmediato se rechaza sin registrar intento | R22 |
| índices inexistentes o negativos no pagan ni eliminan preguntas | R22 |
| repasar mal conserva la pregunta sin deuda | R23 |
| repasar bien quita una pregunta sin generar puntos | R23 |
| al recuperar puntos tras el repaso vuelve a abrirse el examen | R24 |
| con 11 de 12 se suspende | R21 |
| abandonar un examen abierto aplica multa y deja todo para repasar | R20 |
| todos los exámenes piden el 100 % | R27 |
| aprobar sube y da +150 | R25 |
| el premio empieza el tramo siguiente, repartido entre las tres partes | R25 |
| el mismo examen aprobado no se puede volver a registrar | R25 |
| el ascenso v3 sobrevive a la exportación | R25 en v4 y las diez pruebas de migración v3 |
| el historial retiene los ascensos cuando se llena de suspensos | R26 |
| la multa usa el 5 % del salto con mínimo de 20 | R27 |
| en el último rango los fallos respetan el mínimo y no hay tramo | R28 |
| v2 conserva rango aprobado y sanea deuda al migrar | R11. La cobertura aprobada determina el rango equivalente. |
| un aprobado legítimo de la época de notas parciales se conserva incluso al volver a cargar | R12 |
| fallar con código vacío conserva rango y el saldo de inglés | R28 |
| v1 anterior a los exámenes conserva rango por puntos y el legado sobrevive a exportar | Obsoleta desde E2. El saldo anterior a los exámenes se archiva y no certifica dominio. «un rango previo por puntos no certifica cobertura» lo verifica. |
| v3 ignora rangoMax suelto, saltos en historial y aprobaciones parciales | R12 y «ni un rango aislado ni un legado sin respaldo ni un salto dan ascensos». |
| v2 corrupto y progreso sin versión no conceden rango | R12 |
| cada rango dice qué debe saber (código, inglés y habla) | «afirmaciones verificables en …». Cada afirmación referencia requisitos reales. El número fijo de tres afirmaciones es obsoleto. |
| el repaso guardado se limpia al normalizar | R29 |
| cada rango (2 a 10) tiene examen, cada vez más grande y exigente | Se verifican existencia, umbrales, foco y 100 %. Crecimiento del número de preguntas obsoleto porque se reserva tiempo para ítems prácticos. |
| el último examen cubre todo: 10 temas, todas las unidades y todos los bloques | R54 conserva la cobertura de dominio. Muestrear todos los cursos en un único examen es obsoleto con el límite de duración E3. |
| examen por rango y disponibilidad de voz: hay que escribir código desde cero (una o dos tareas) de los temas que entran | «plan, foco y duración …» exige escritura básica en el primer curso y comprueba el foco en los altos. La escritura básica en cada examen superior es obsoleta por el muestreo técnico. |
| examen por rango y disponibilidad de voz: preguntas de código, inglés y habla | «plan, foco y duración …» verifica composición, cupos, ambos idiomas y técnica por semilla. |
| examen por rango y disponibilidad de voz: entra todo lo de ese rango y nada de más | «plan, foco y duración …» y «cada pregunta se puede generar …». La cobertura exhaustiva del examen superior es obsoleta por el límite de tiempo. |
| examen por rango y disponibilidad de voz: lo más nuevo del rango siempre entra | «plan, foco y duración …» comprueba cobertura de lo nuevo por catálogos. |
| examen por rango y disponibilidad de voz: escuchar solo si hay voz; nunca hablar | «plan, foco y duración …» alterna con y sin voz. |
| examen por rango y disponibilidad de voz: todas las preguntas se generan | «cada pregunta se puede generar …», para las 50 semillas. |
| Habla empieza en el bloque 1 | R31 |
| acierto de habla +8 | R32 |
| fallo de habla −4 y vuelve a repasarse | R32 |
| dominar un bloque pasa al siguiente | R33 |
| fallar un ejercicio del laboratorio resta 5 | R34 |
| un turno de conversación no entendido resta 2 | R34 |
| escribir bien vale 15 | R35 |
| completar una línea vale como un reto y alternar tipo no duplica el premio | R35 |
| escribir mal resta 5 | R35 |
| normaliza escritos y proyectos | R36 |
| el código de progreso lleva habla y exámenes | R33 y R25 |
| los puntos nunca bajan de 0 ni admiten valores no finitos | R37 |
| un día guardado sin puntos (de antes de los puntos) queda en 0, no en −1.000.000.000 | R38 |
| el día guarda los puntos netos | R37 |
| la meta conserva el aviso sin dar XP por volumen | R39 |
| empieza en la unidad 1 | R40 |
| acierto de inglés +8 | R41 |
| fallo de inglés −4 y vuelve a la caja 0 | R41 |
| pronunciar casi bien sirve como práctica sin sumar XP | R42 |
| pronunciar mal resta tras un casi que no penalizó | R42 |
| el mismo fallo de pronunciación solo penaliza una vez por día | R42 |
| pronunciar bien +12 | R42 |
| retos de la unidad dominados, falta conversar | R43 |
| una conversación a medias no cuenta | R43 |
| conversar domina la unidad: +40 y +100 | R43 |
| otra conversación practica pero no paga | R43 |
| la actividad de inglés sigue contabilizando repeticiones | R43 |
| repaso de inglés pendiente | R44 |
| no repasa unidades que aún no tocan | R44 |
| normaliza el inglés | R45 |
| el código de progreso lleva el inglés y los rangos | R46 |
| tras la meta de retos, toca inglés | R47 |
| la racha cuenta los días de inglés | R47 |
| otro día vuelve a pagar el ítem con rendimiento decreciente | R48 |
| la importación descarta claves de tarjeta ajenas al catálogo | R45 |
| web paga por dificultad y solo en código | R49 |
| web paga cada paso y proyecto una vez | R50 y R51 para paso y proyecto |
| web conserva el id pagado al cambiar de nivel y recargar | R51, R52 y «persisten los pasos, fechas, evaluaciones y logros» |
| cambiar el tipo no duplica un id de web | R52 |
| web rechaza nivel, tipo e id inválidos | R52 |
| web respeta reserva del proyecto de ascenso | R53 |
