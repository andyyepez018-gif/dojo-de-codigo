# Resumen de la sesión del 1-12-2026

Lo que hablamos, hicimos y decidimos hoy sobre el Dojo de código. No se escribió código ni se publicó nada.

## 1. Lo que se hizo

| Qué | Dónde | Estado |
| --- | --- | --- |
| Lista de decisiones abiertas del panel del instructor | `COLABORACION.md` (al final) | Commit local `b9004ac`, **sin subir** |
| Diseño de aprendizaje personalizado, escrito por Codex en 3 versiones | `docs-tecnicos/rangos-personalizados.md` | **Sin commit**, espera tu aprobación |
| Aviso de datos marcado como decidido | `COLABORACION.md` y `rangos-personalizados.md` | **Sin commit** |
| Este resumen | `docs-tecnicos/resumen-sesion-2026-12-01.md` | **Sin commit** |

`main` va **2 commits por delante** de GitHub y no se publicó nada. Para ahorrar cuota de Claude, los documentos de diseño los escribió Codex; Claude preparó los encargos y los revisó.

## 2. Panel del instructor

- Al retomarlo se vio que el aviso de datos que aceptan los alumnos dice «nadie más que tú puede ver tu progreso». Mostrarle el avance al instructor lo incumplía.
- Decidiste **no construir el panel todavía** y dejar las decisiones en una lista para pensarlas.
- Situación de esa lista (`COLABORACION.md`):
  1. **Aviso de datos: DECIDIDO.** Se cambia el texto: el instructor de la ficha y los compañeros pueden ver el perfil y el avance; el correo no. Como nadie ha usado la app, no hay que pedir que lo vuelvan a aceptar.
  2. Cómo alguien se vuelve instructor: **abierta**. Recomendación: lo das de alta tú con una línea SQL en Supabase.
  3. Qué ve el instructor de cada alumno: **abierta**.
  4. Si puede descargar la lista de la ficha: **abierta**. Recomendación: más adelante.
  5. Qué va primero para el jueves 3-12: **abierta**. Recomendación: la guía de una página.

## 3. Aprendizaje personalizado: cómo evolucionó

**Pedido:** cada aprendiz marca los lenguajes que le asignó el instructor. La escalera de rangos tiene que funcionar con cualquier combinación, respetando la regla «si tienes el rango, sabes hacer lo que dice su nombre; sin farmeo».

1. **Versión 1 (Codex):** 13 rangos generales con nombres de capacidad («Resuelve problemas con bucles»). Se demuestran en cualquier lenguaje. Por lenguaje, insignias aparte; 1.000 puntos por rango; migración que guardaba el rango anterior como histórico.
2. **Tus cambios:**
   - nombres de rango con la capacidad como descripción;
   - **HTML, CSS y PSeInt son herramientas, no lenguajes:** dan insignias y reconocen el progreso, pero no influyen en el rango;
   - **la migración no importa**, porque nadie ha usado la app.
3. **Versión 2 (Codex):** aplicó lo anterior y propuso nombres de oficio para los rangos 8 a 13 (Integrador, Depurador, Probador, Revisor, Especialista).
4. **Análisis de Claude:**
   - Las capacidades y su orden de Codex están bien.
   - Rechacé sus nombres: «Probador» en el rango 10 suena más bajo que «Programador avanzado» en el 7, y tú ya habías decidido que senior, arquitecto y élite cierran la escalera.
   - Propuse títulos que suben como una carrera.
   - Propuse repartir los puntos por requisito, para que el avance se vea cada semana.
   - Propuse trabajar por fases.
   - Propuse bajar el peso de Inglés y Habla al 60/25/15 y usar el promedio de los lenguajes para una tabla justa.
5. **Tu decisión final:** cada lenguaje tiene su nivel. El perfil muestra en qué nivel va el aprendiz en cada lenguaje. **El rango general y el ranking se archivan.** Los compañeros se ven los perfiles entre ellos, sin ranking.
6. **Versión 3 (Codex):** el documento actual.

## 4. Lo decidido

- **Nivel 1–13 por cada lenguaje de programación.** Hoy son Python, C++, JavaScript y PHP; más adelante Java, C# y Dart. Cada nivel se demuestra en ese lenguaje con dominio, entregas y examen. Inglés y Habla son requisito mínimo para subir.
- **Nombres de los niveles,** iguales en todos los lenguajes; la capacidad va como descripción:

  | # | Nombre | Descripción |
  | ---: | --- | --- |
  | 1 | Aprendiz | Empieza su ruta |
  | 2 | Iniciado | Cálculos con variables |
  | 3 | Estudiante de código | Entradas y decisiones |
  | 4 | Programador en formación | Bucles |
  | 5 | Programador principiante | Funciones, colecciones y texto |
  | 6 | Programador intermedio | Modelar datos y validar reglas |
  | 7 | Programador avanzado | Algoritmos: búsqueda, ordenación, recursión |
  | 8 | Desarrollador de aplicaciones | Programa completo desde una especificación |
  | 9 | Desarrollador profesional | Arregla fallos en código ajeno sin romper lo demás |
  | 10 | Ingeniero de software | Escribe pruebas que detectan fallos |
  | 11 | Programador senior | Revisa y refactoriza código |
  | 12 | Arquitecto de software | Diseña sistemas por módulos |
  | 13 | Ingeniero de élite | Eficiencia y no olvida lo aprendido |

- **HTML, CSS y PSeInt son herramientas:** dan insignias y su progreso se ve, pero no cuentan para ningún nivel. **Frontend** y **Full-stack** son insignias.
- **Inglés para programar y Habla de programador** siguen siendo obligatorios para todos.
- **Perfil propio:** el nivel en cada lenguaje, las herramientas, las insignias, Inglés y Habla.
- **Perfil visible para los compañeros de la ficha:** nombre, lenguajes, nivel en cada uno, herramientas, insignias, Inglés y Habla. No hay tabla ni posiciones.
- **Lo que solo ve el alumno** (propuesta de Codex, revísala): el correo, los puntos detallados, las notas y respuestas de los exámenes, las entregas y las grabaciones de voz.
- **Puntos:** 500 por nivel dentro de cada lenguaje, repartidos entre sus requisitos y pagados una sola vez. Solo sirven para el progreso propio; no se comparan entre alumnos.
- **Aviso de datos:** se cambia el texto (ver punto 2).
- **Migración:** esquema limpio v5, sin conservar rangos viejos.
- **Fases:** la fase 1 son los niveles 1 a 5 en los 4 lenguajes, elegir lenguajes y herramientas al registrarse, y las insignias de las herramientas. Lo demás se publica cuando esté listo.
- **Forma de trabajar:** los encargos grandes los hace Codex para ahorrar cuota de Claude.

## 5. Archivado (no se borra, se retoma más adelante)

- **Rango general:** el del mejor lenguaje.
- **Ranking de la ficha:** puntos = promedio de los lenguajes asignados (60 %) + Inglés (25 %) + Habla (15 %), con un máximo de 10.000 igual para todos. Con el promedio, marcar lenguajes de más baja el promedio en vez de dar puntos. El hueco es marcar de menos, y se tapa con que el instructor lo revise en el panel. Alternativa: el mejor lenguaje cuenta al 100 % y cada extra suma un 25 %, pero entonces el instructor tiene que confirmar los lenguajes.
- **Validación en el servidor:** hoy los puntos se calculan en el aparato y se pueden falsificar. Para una clasificación oficial haría falta comprobarlos en el servidor o que los revise el instructor.

## 6. Lo que falta por decidir

1. Aprobar `rangos-personalizados.md` y guardarlo en un commit.
2. Cómo se reparten los 500 puntos de cada nivel. Codex recomienda el mismo reparto en todos los lenguajes.
3. Para la insignia Full-stack, si basta con guardar los datos en el aparato. Codex recomienda que sí, con una prueba de guardar y recuperar.
4. Qué datos ven los compañeros (revisar la propuesta del punto 4).
5. Las 4 decisiones que quedan del panel del instructor (punto 2).
6. Si se hace la guía de una página para el jueves 3-12.

## 7. Contenido que falta (lo más grande)

- **JavaScript y PHP** necesitan la ruta básica completa como lenguajes: 10 temas evaluables, unos 20 ejercicios, 40 plantillas de retos y 4 proyectos cada uno.
- **Python y C++** ya tienen la base. Les falta completar y calibrar lo avanzado: a C++ le faltan depuración, pruebas, refactorización y diseño.
- **Java, C# y Dart** no tienen nada todavía: ni motor ni contenido.
- El detalle está en `docs-tecnicos/rangos-personalizados.md`, sección «Contenido que falta».
