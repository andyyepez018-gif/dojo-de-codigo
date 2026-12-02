# Evaluación tecnológica y decisión de arquitectura

Fecha: 30 de noviembre de 2026. Autores: Claude (evaluación y mediciones de carga) y Codex (ejecución web y
benchmarks de PHP, ver `ejecucion-web.md`).

## Punto de partida

- PWA en JavaScript sin frameworks ni paso de compilación: unos 930 KB de código propio en 24 archivos,
  publicada como archivos estáticos en GitHub Pages y también como página dentro de Claude.
- Intérprete propio (`motor.js`) de PSeInt y C++ con paso a paso y errores en español (distingue error del alumno y límite del Dojo). El Python del alumno usa CPython real (`python-lab.js` + `trabajador-python.js`); ver [informe-laboratorio.md](informe-laboratorio.md).
- Módulos de datos sin DOM probados con Node: unas 31 000 comprobaciones antes de empezar.
- Progreso local (localStorage) o en Supabase (con RLS) para quien tiene cuenta.

## Qué necesita el producto

1. Funcionar **sin internet** y **sin servidores propios** que ejecuten código: el coste por alumno debe tender
   a cero y la ejecución no debe exponer infraestructura.
2. Cargar rápido en móviles modestos.
3. Ejecutar de verdad cada lenguaje que se enseña, aislado de los datos del alumno.
4. Un núcleo pedagógico (paso a paso, errores explicados) que ningún intérprete general ofrece.
5. Mantenerse con un equipo pequeño (personas y agentes) y con pruebas automáticas fuertes.

## Alternativas evaluadas

| Opción | Ventajas | Inconvenientes para este producto | Decisión |
|---|---|---|---|
| **Seguir con JS sin frameworks + PWA** (actual) | Carga mínima, sin dependencias de ejecución, offline, misma base para la web y para Claude, pruebas en Node sin DOM. | Hay que mantener a mano la interfaz y la coherencia de estado. | **Se conserva** y se optimiza. |
| Migrar a React/Vue/Svelte + bundler | Componentes y estado declarativo. | Reescribir ~930 KB sin beneficio funcional; añade paso de compilación y dependencias; no mejora la ejecución de código ni lo pedagógico. Coste alto, riesgo alto. | Descartada. |
| TypeScript completo | Tipos. | Exige compilación. | Descartada por ahora; ver recomendación de `// @ts-check` con JSDoc (sin compilar). |
| App nativa (Flutter, Kotlin/Swift) | Acceso a APIs del sistema. | Pierde la versión web y la de Claude; dos tiendas; los runtimes de lenguajes siguen siendo WASM o servidor. | Descartada. |
| Ejecutar código en un servidor (Judge0, Piston, contenedores) | Cualquier lenguaje y versión. | Requiere infraestructura de pago, aislamiento serio de código hostil, no funciona sin internet y envía el código del alumno fuera. | Descartada. |
| **Ejecutar en el navegador con WebAssembly/Workers** | Real, aislado por el navegador, offline tras la primera descarga, coste de servidor cero. | Descargas grandes la primera vez (se mitiga con carga diferida y caché). | **Adoptada** como solución híbrida. |

## Arquitectura resultante (híbrida)

- **Interfaz y lógica:** JavaScript sin frameworks, como antes. Módulos nuevos con la misma separación
  (lógica sin DOM probada con Node + pantalla): `ide.js` / `vista-proyectos.js`.
- **Motor pedagógico propio** (`motor.js`): se mantiene para retos, ejercicios, paso a paso y errores
  explicados en PSeInt, Python y C++. Además, ahora detecta errores **mientras se escribe** en el IDE.
- **Motores reales en WebAssembly/Workers**, cargados solo cuando hacen falta y guardados en caché al primer uso:
  - JavaScript: Worker dentro de un iframe de origen opaco (sin acceso a la página ni a sus datos).
  - PHP 8.4: `php-wasm` 0.2.0 (Apache-2.0). Se descartó WordPress Playground por su licencia GPL, aunque en
    el benchmark de Node era más rápido en bucles (106 frente a 364 ms en 1e6 iteraciones).
  - Python completo (CPython vía Pyodide): en integración, ver `ejecucion-web.md`.
  - HTML/CSS/JS de proyectos: vista previa en iframe `sandbox` sin `allow-same-origin`, con su propia CSP.
- **Editor profesional:** CodeMirror 6 (MIT) empaquetado en `vendor/editor.js` con esbuild (receta en
  `herramientas/editor`), cargado al abrir los proyectos. Si no carga, hay un área de texto de respaldo.
- **CSP de la app publicada:** `script-src 'self' blob: <hash del arranque> 'wasm-unsafe-eval'`. Se añadieron
  `blob:` y `'wasm-unsafe-eval'`, que son los mínimos para Workers aislados y WebAssembly. No se permite
  `unsafe-eval` ni scripts en línea arbitrarios.

## Mediciones (antes → después)

Medido con `pruebas/rendimiento.js` (Chromium, sin caché ni Service Worker, mediana de 9 cargas, servidor local
sin compresión):

| Métrica | 1.16.0 | Ahora |
|---|---:|---:|
| Tiempo hasta pintar «Hoy» | 761 ms | 728 ms |
| Transferido en la carga inicial | 932,5 KB | 1 064,4 KB |
| Peticiones | 25 | 29 |
| Memoria JS tras cargar | 2,95 MB | 3,02 MB |
| Tiempo de script | 98 ms | 94 ms |
| Precaché para usar sin internet | 1 129 KB (45 archivos) | 1 260 KB (49 archivos) |
| Descarga diferida (solo al usar) | — | Editor ~0,9 MB; PHP 13,6 MB (3,5 MB gzip) |

La primera versión del IDE precacheaba el editor (2 156 KB). Se pasó a caché diferida y se comprobó en
`pruebas/sin-internet.js` que el editor y PHP siguen funcionando sin conexión después del primer uso.

## Límites conocidos

- **C++ completo** (compilador real) no está en el navegador. Clang en WebAssembly pesa decenas de MB y
  compila despacio en móviles. C++ se ejecuta con el motor pedagógico, que cubre lo de un primer curso.
  Es una línea futura con carga diferida.
- No hay terminal del sistema operativo. La «consola» ejecuta programas y lee datos de entrada, pero no da
  un shell, porque no hay sistema operativo que exponer en un navegador. Sí son reales la ejecución, la
  entrada, la salida, los errores y el corte de bucles infinitos.
- En PHP no hay red ni base de datos externa. PDO con MySQL no puede conectarse; los ejemplos usan SQLite
  en memoria si el runtime lo trae (ver `ejecucion-web.md`).
- El progreso se calcula en el cliente: alguien con conocimientos puede falsear su propio rango. No afecta a
  otros usuarios porque no hay clasificaciones compartidas. Si algún día las hay, la validación tendrá que
  hacerse en el servidor.

## Recomendaciones

1. Añadir `// @ts-check` y tipos JSDoc a los módulos sin DOM y pasar `tsc --noEmit` en CI: tipos sin paso de compilación.
2. Dividir `app.js` (145 KB) en vistas, como ya se hizo con Estudio, Inglés, Habla, Examen y Proyectos.
3. Servir con compresión (GitHub Pages ya usa gzip) y medir en un móvil real con red lenta.
