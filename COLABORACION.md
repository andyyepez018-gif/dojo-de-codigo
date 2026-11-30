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
