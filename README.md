# Dojo de código

App para aprender a programar desde cero hasta nivel profesional: **PSeInt, Python, C++, HTML, CSS,
JavaScript y PHP**, inglés para programar y la forma de hablar del oficio. Tiene retos cortos para los ratos
libres, guías completas por niveles, un **laboratorio de proyectos tipo IDE** que ejecuta de verdad
JavaScript, PHP 8.4 y Python (CPython) en el propio dispositivo, y **13 rangos** que solo se alcanzan
demostrando lo que dice su nombre. Se instala en el móvil y en el PC, funciona sin internet y se actualiza sola.

**App:** https://andyyepez018-gif.github.io/dojo-de-codigo/

## Qué hace

- **Estudio:** guías completas por niveles (desde cero, intermedio y avanzado), con ejemplos que se ejecutan
  ahí mismo, palabras explicadas, errores típicos, diccionario, chuleta y práctica.
  - Programación: PSeInt (12 capítulos), Python (21) y C++ (20), con clases, excepciones, estructuras de
    datos, punteros, `map` y algoritmos.
  - Desarrollo web: HTML (10), CSS (11), JavaScript (14) y PHP (12), con 48 ejercicios corregidos
    ejecutando el código, 60 preguntas de evaluación y 4 proyectos guiados de varios archivos.
- **Práctica avanzada (rangos 6 a 13):** tareas intermedias y avanzadas en Python y C++, lectura de código,
  proyectos ajenos con fallos reales que hay que arreglar, escribir pruebas que detecten versiones defectuosas,
  refactorizar sin cambiar el comportamiento, diseño de sistemas modulares con pruebas ocultas, decisiones de
  diseño, algoritmos en tres lenguajes e integración full-stack (interfaz + API PHP).
- **Laboratorio:** el editor rápido de siempre (con paso a paso y errores explicados) y **Proyectos**:
  - Editor CodeMirror 6 con colores, autocompletado, errores al escribir, buscar y reemplazar, formateo y atajos.
  - Explorador de archivos y carpetas, pestañas, plantillas, importar y exportar `.zip`, y abrir por nombre (Ctrl+P).
  - Ejecución real y aislada: vista previa web en un marco aislado, JavaScript en un Worker, PHP 8.4
    (php-wasm) y Python completo (Pyodide) o el Python del Dojo. Consola con datos de entrada, `$_GET`/`$_POST`
    y pruebas automáticas.
  - Autoguardado, recuperación si la app se cierra de golpe y **copia en la cuenta** (Supabase), que se
    sincroniza entre aparatos.
- **Retos** de varias clases (qué muestra, completar, ordenar, encontrar el error, traducir, escribir desde
  cero), generados con números nuevos cada vez y con repaso espaciado.
- **Inglés para programar** (14 unidades del A1 al B2 técnico, con voz y micrófono) y **Habla de programador**
  (8 bloques de términos y situaciones de trabajo).
- **Rangos:** 13, en tres tramos.
  - Aprendizaje: Aprendiz, Iniciado, Estudiante de código, Programador en formación y Programador principiante.
  - Profesional: Programador intermedio, Programador avanzado, Desarrollador frontend, Desarrollador
    full-stack e Ingeniero de software.
  - Maestría: Programador senior, Arquitecto de software e Ingeniero de élite.

  Los puntos solo abren el examen. Para subir hay que **dominar** lo que entra (ejercicios distintos y acierto
  reciente, no repetir lo mismo), terminar el proyecto o las entregas del rango y aprobar un examen sin ayuda
  y sin un solo fallo. Ese examen se centra en lo propio del rango y repasa lo anterior. Cada «Sabe…» de un
  rango está ligado a una comprobación (`nucleo.js`) y una simulación de perfiles verifica que farmear no sube.

## Cómo está hecha

JavaScript sin frameworks, como PWA, con módulos de lógica sin DOM probados con Node. Los motores reales se
ejecutan en WebAssembly o en Workers y solo se descargan al usarlos. La decisión y sus mediciones están en
`docs-tecnicos/arquitectura.md`.

| Archivo | Qué es |
|---|---|
| `motor.js` | Intérprete del Dojo (PSeInt, C++ y el contenido propio de Python), con paso a paso y errores en español. |
| `python-lab.js`, `trabajador-python.js`, `diagnostico-python.js` | Python real (CPython en Pyodide) del Laboratorio: `input()` en vivo, paso a paso y errores explicados. |
| `editor-lab.js`, `lienzo-lab.js`, `python/dojo-turtle.py` | Editor CodeMirror del Laboratorio y `turtle` en el navegador. |
| `nucleo.js` | Progreso, puntos, 13 rangos, exámenes, dominio, repaso espaciado, migraciones. |
| `contenido.js`, `escribir.js`, `estudio.js`, `web.js`, `avanzado.js` | Contenido y bancos evaluables. |
| `ingles.js`, `habla.js`, `voz.js` | Inglés para programar y habla de programador. |
| `ide.js`, `vista-proyectos.js` | Laboratorio de proyectos: lógica (ZIP, sincronía…) y pantalla. |
| `ejecutor.js`, `trabajador.js` | El motor del Dojo en un Worker. |
| `ejecutor-web.js`, `trabajador-web.js`, `php/`, `python/` | JavaScript, PHP 8.4 y CPython aislados. |
| `vista-*.js`, `examen-extra.js`, `app.js`, `ui.js`, `index.html` | Las pantallas. |
| `cuenta.js`, `supabase/esquema.sql` | Cuentas, progreso y proyectos en Supabase, con RLS. |
| `vendor/` (de `herramientas/editor`) | CodeMirror 6 y js-beautify empaquetados (MIT). |
| `docs/` | La app montada para GitHub Pages; la genera `construir.py`. |

## Pruebas

```
node pruebas/<suite>.test.js     # motor, pseint, contenido, soluciones, escribir, estudio, web, armar, cuenta,
                                 # ingles, habla, nucleo, ide, ejecutor-web, avanzado
node pruebas/simulacion-rangos.js
# en un navegador (Playwright), con docs/ servido en el puerto 8770:
node pruebas/e2e.js · ide-e2e.js · web-e2e.js · avanzado-e2e.js · nube-e2e.js · pestanas.js · sin-internet.js
node pruebas/accesibilidad.js    # axe-core (npm install --no-save axe-core)
```

GitHub Actions valida cada PR hacia `main`. La documentación y las correcciones pequeñas de texto
tienen una comprobación rápida. Los cambios grandes o riesgosos también ejecutan las suites y el navegador.

## Publicar una versión nueva

1. Crear una rama y seguir la validación de [AGENTS.md](AGENTS.md) según el tipo de cambio.
2. Si cambian los archivos de la app, regenerar `docs/` e incluirlo en el PR.
3. Juntar el PR en `main` cuando cumpla las reglas. Las apps instaladas ven «Hay una versión nueva».
4. Si cambia `supabase/esquema.sql`, ejecutar la parte nueva en el SQL Editor de Supabase.
