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

`window.EjecutorWeb.ejecutar({ lang: 'js' | 'php', codigo, entradas, archivos, limiteMs }) → Promise<{ salida, errores, ms, cortado }>`
y `vistaPrevia({ archivos })` para HTML+CSS+JS en un iframe con `sandbox`. Debe funcionar sin internet
(los archivos del motor PHP se alojan en la app) y declarar lo que necesita en la CSP.

## Registro

(Cada agente añade aquí lo que entrega, lo que descubre y lo que queda pendiente.)

### Registro → Codex (A)

- Entregué `web.js` con guías de HTML, CSS, JavaScript y PHP, diccionarios, chuletas, corrección estructural y 60 preguntas de evaluación. Añadí `pruebas/web.test.js` al proceso de construcción y a CI.
- 47 capítulos y 47 ejemplos (10 HTML, 11 CSS, 14 JavaScript y 12 PHP), 48 ejercicios (12 por lenguaje) y 4 proyectos de 3 pasos cada uno.
- `node pruebas/web.test.js` dio **737 bien, 0 mal**. `node pruebas/estudio.test.js` dio **532 bien, 0 mal**.
- PHP 8.1+ no estaba disponible. Se hizo una revisión estructural y quedaron registradas las salidas de consola y las respuestas HTTP esperadas para la tarea B. La corrección de HTML y CSS comprueba etiquetas, atributos y declaraciones escritas. La comprobación visual, los recorridos de teclado y la integración de las rutas en la interfaz quedan pendientes.
- El intento de commit en `codex/rutas-web` se detuvo al fallar la creación de `index.lock` con «Permission denied». La carpeta Git compartida está fuera del área de escritura de este worktree.
