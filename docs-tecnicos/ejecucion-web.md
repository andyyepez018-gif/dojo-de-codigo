# Ejecución web en el Dojo

## API disponible

- `EjecutorWeb.ejecutar({ lang: 'js', codigo, entradas = [], limiteMs = 5000 })` resuelve a
  `{ salida, errores, ms, cortado }`. Los errores traen `mensaje` y, si el motor la identifica,
  `linea` contando desde 1. La consola añade un salto de línea por llamada y conserva hasta
  65 536 caracteres. `prompt()` devuelve cada entrada como texto y luego `null`. El límite incluye
  la inicialización. Esta versión ejecuta ejercicios síncronos.
- `EjecutorWeb.vistaPrevia({ archivos, entrada = 'index.html' })` devuelve un `srcdoc` para
  un `iframe` con `sandbox="allow-scripts"`. Resuelve rutas relativas de hojas CSS y scripts
  clásicos desde el archivo de entrada. Los scripts se ejecutan secuencialmente después de que
  se analiza el HTML. Los módulos, los atributos de evento y las importaciones de CSS quedan
  fuera del subconjunto admitido.
- La vista envía `{ canal: 'dojo-vista-previa', tipo: 'consola', valor: { nivel, texto } }`
  mediante `postMessage`. El anfitrión comprueba `evento.source === iframe.contentWindow`
  y presenta `valor.texto` con `textContent`. Los mensajes son texto producido por el alumno.
- `EjecutorWeb.ejecutar({ lang: 'php', codigo, entrada, entradas = [], archivos = {}, get = {}, post = {}, limiteMs = 5000, alProgreso })`
  ejecuta un archivo PHP con las etiquetas habituales y admite mezclar PHP con HTML. Los
  archivos del proyecto se montan en `/proyecto`. Si `entrada` coincide con un archivo,
  se ejecuta desde el directorio que lo contiene. En los demás casos se ejecuta `codigo`.
  Cada entrada UTF-8 termina en un salto de
  línea y se puede leer desde `STDIN` con `fgets` o `readline`. `get` y `post` son mapas
  de valores JSON que rellenan `$_GET`, `$_POST` y `$_REQUEST` para los ejercicios de formularios.
  `salida` conserva el stdout. Cuando este empieza con marcado HTML, el resultado también trae
  `html`, un `srcdoc` listo para un iframe con `sandbox="allow-scripts"`. Los diagnósticos de
  stderr llevan la línea que reporta PHP y una explicación en español. Los errores de
  archivos del proyecto también traen `archivo` con la ruta relativa. `$_SERVER` incluye
  `REQUEST_METHOD` (POST si `post` contiene campos), `QUERY_STRING`, `SCRIPT_NAME`, `PHP_SELF`,
  `REQUEST_URI`, `HTTP_HOST` y `SERVER_NAME`. El host simulado es `localhost`.
- `EjecutorWeb.precargaPHP()` prepara PHP en segundo plano y resuelve a `true` si está
  listo. Una ejecución solicitada durante la precarga espera al mismo hilo. `alProgreso`
  recibe «Preparando PHP…». `ms` mide el tiempo total desde la llamada a `ejecutar`.

## Aislamiento y CSP

JavaScript corre en un Worker dedicado creado por un iframe oculto de origen opaco. Este origen
separa la ejecución del almacenamiento de la app. El Worker carece de DOM y la CSP interior
bloquea conexiones e importaciones de scripts. Cuando vence el plazo, el iframe termina el Worker
y el anfitrión retira el iframe. En Node se prueba el código de ejecución en un Worker con un
contexto VM sin objetos de Node ni callbacks del anfitrión. Esa ruta es un arnés de pruebas.

La vista previa permite estilos en línea e imágenes `data:`. La CSP bloquea recursos externos,
conexiones, formularios y marcos anidados. El sandbox impide acceso al DOM o almacenamiento
de la app, ventanas emergentes y navegación del padre. El navegador todavía puede permitir que
la vista navegue su propio iframe, por ejemplo al seguir un enlace. El plazo del ejecutor JS
corresponde al Worker. Los scripts de la vista previa se ejecutan en el hilo del documento.

El montaje añade `blob:` a `worker-src` y `script-src`, y un hash SHA-256 a `script-src`. El
iframe hereda esa política y aplica además su propia política más restrictiva. El hash autoriza
el arranque fijo, `blob:` permite crear el Worker opaco y reproducir los scripts de la vista
sin activar `unsafe-eval` ni permitir scripts en línea arbitrarios en la página. Los dos scripts
se copian y entran en la precaché. La integración carga primero `trabajador-web.js` y luego
`ejecutor-web.js`, y regenera `docs/` junto con los cambios de interfaz.

PHP usa un Worker blob del mismo origen para heredar la CSP. `wasm-unsafe-eval` autoriza compilar
el binario WebAssembly. Se mantiene bloqueado `eval` de JavaScript. El bootstrap carga solo el
script de la app y los módulos vendorizados. El adaptador deshabilita el puente Vrzno, sus
funciones, los sockets y el acceso a URLs de PHP. En el hilo, `fetch` admite solo el binario
local y el recurso vacío interno del loader. `XMLHttpRequest` y `WebSocket` quedan deshabilitados.
El plazo `limiteMs` empieza cuando el Worker indica que la instancia PHP está lista. La
inicialización tiene un plazo propio de 90 segundos y un mensaje que explica que el primer
uso requiere internet. Al vencer cualquiera de los plazos, se termina el Worker y la próxima
ejecución crea otro. Un hilo ocioso conserva los módulos y bytes del WASM. Cada programa
obtiene una instancia nueva con un sistema de archivos en memoria independiente.

## Selección del runtime de PHP

| Familia y metadatos instalados | Worker y distribución estática | Mantenimiento |
| --- | --- | --- |
| Sean Morris, `php-wasm@0.2.0`, Apache-2.0 o GPL-2.0-only, PHP 8.4.1 en la variante elegida | Se puede servir el loader ESM y su único WASM. El paquete anuncia `PhpWorker`, pero la distribución instalada carece de los archivos `php8.*-worker.mjs` que ese adaptador importa. El Dojo ejecuta `PhpBase` y `php8.4-web.mjs` en el Worker, con dos referencias vacías para que el loader inicialice su tabla de destinos de DOM. No hay extensiones descargables. | La matriz del proyecto documenta PHP 8.0–8.5. El punto de partida de esta variante, PHP 8.4.1, tiene parches de mantenimiento posteriores. |
| WordPress Playground, `@php-wasm/{node-8-4,web-8-4,universal}@3.1.67`, GPL-2.0-or-later, PHP 8.4.28 | Tiene soporte documentado para Workers y carga estática ESM. Los binarios Asyncify y JSPI son alternativas. El paquete universal suma dependencias para la API de peticiones y FS. | La distribución instalada tiene un PHP 8.4 más reciente. |

[Manifiesto de Sean Morris](https://raw.githubusercontent.com/seanmorris/php-wasm/master/packages/php-wasm/package.json)
· [Instalación y carga local](https://php-wasm.seanmorr.is/getting-started/install-and-include.html)
· [Metadatos npm de Playground para Node](https://www.npmjs.com/package/@php-wasm/node-8-4)
· [Arquitectura de paquetes de Playground](https://developer.wordpress.org/playground/developers/architecture/php-wasm-packages/)

Se eligió Sean Morris por la opción Apache-2.0, el menor peso y el soporte de FS y STDIN
verificado en el Worker de pruebas, con `eval` bloqueado. La distribución incluye
`php/LICENSE` y `php/NOTICE` originales. El binario incorpora también PHP, cuyo aviso y
enlace al texto PHP 3.01 están en `php/NOTICE-PHP`. Para cerrar la revisión de redistribución
comercial falta adjuntar el texto completo de PHP 3.01 y cotejar los avisos de los demás
componentes compilados. Playground queda como dependencia de desarrollo para el benchmark.
Si se distribuyera como alternativa, su GPL exige conservar los avisos y proporcionar el
código fuente correspondiente o cumplir mediante una oferta de fuente donde la licencia lo
permita. [Licencia del PHP incorporado](https://raw.githubusercontent.com/php/php-src/php-8.4.1/LICENSE)

## Tamaño y caché offline

Bytes del artefacto publicado y gzip por archivo con `node:zlib.gzipSync` y opciones por defecto.

| Archivo de Sean Morris | Bytes | Gzip |
| --- | ---: | ---: |
| `6733ae879e026f8b36961884052b87de4def4e15.wasm` | 12 868 946 | 3 311 981 |
| `php8.4-web.mjs` | 716 676 | 143 116 |
| `PhpBase.mjs` | 16 928 | 4 676 |
| `fsOps.mjs` | 5 450 | 1 423 |
| `resolveDependencies.mjs` | 3 089 | 1 038 |
| `OutputBuffer.mjs` | 1 939 | 774 |
| `_Event.mjs` | 432 | 277 |
| **Total transferible** | **13 613 460** | **3 463 285** |

El loader web de PHP 8.4 referencia solo ese WASM. El binario tiene SHA-256
`7da04fb61f9be008c79eb1eee385dab5ed3d3702f7bed07dd65fd82ba3bf3729`. El loader pide
`libxml2.so` como dependencia opcional. `PhpBase` la redirige a un recurso vacío local,
sin petición de red. Las variantes para otros PHP y los wrappers de navegador o Node
quedan fuera de `php/`.

Como referencia, el WASM Asyncify de Playground pesa 19 989 670 bytes y 7 757 392 en gzip.
Su loader directo pesa 271 852 y 61 521 bytes respectivamente. La variante JSPI tiene
19 982 466 / 7 784 794 bytes de WASM y 322 930 / 71 079 bytes de loader. Estas cifras
de Playground excluyen los módulos de la API universal y extensiones opcionales.

El instalador de la PWA excluye PHP de la precaché por su peso. El Service Worker guarda los
módulos y el WASM en su caché versionada cuando se solicitan por primera vez. PHP funciona
offline después de una carga satisfactoria con el Service Worker activo. Una instalación
que nunca cargó PHP necesita conexión para estrenarlo. Los archivos de PHP cuentan para la
huella de versión de la PWA.

## Benchmark y verificación

`node pruebas/ejecutor-web.test.js --benchmark` mide cinco Workers nuevos por familia.
El arranque va desde antes de importar hasta que termina `echo PHP_VERSION` y excluye
la creación del hilo. Las otras mediciones usan el motor caliente y excluyen la escritura
de los archivos del ejemplo de `include`. El bucle suma los enteros de 0 a 999 999.
Medianas en milisegundos en Node v24.21.0, Windows x64, AMD Ryzen 3 3250U.

| Runtime Node | Arranque frío | Echo | Bucle de 1 millón | Include de dos archivos |
| --- | ---: | ---: | ---: | ---: |
| `php-wasm@0.2.0`, PHP 8.4.1 | 815,144 | 1,124 | 364,325 | 16,672 |
| Playground 3.1.67, PHP 8.4.28 | 700,465 | 4,746 | 105,793 | 7,340 |

`node pruebas/ejecutor-web.test.js` produjo **28 bien, 0 mal**. La prueba del loader web
ejecuta los módulos publicados en un Worker de Node con `eval` bloqueado, comprueba include
y STDIN, y constata una sola descarga local en dos ejecuciones. La prueba de plazo verifica
que el bucle empieza antes de interrumpirlo y que otra ejecución puede arrancar. Una señal
de listo retrasada verifica que la carga queda fuera del plazo y que la precarga comparte
el mismo hilo con la ejecución. El modo
`--navegador` verifica el Worker y la CSP efectiva con Playwright sobre la salida del montaje.
El montaje temporal mantuvo 47 entradas de precaché. Una prueba del Service Worker generado
con red simulada confirmó que el WASM tuvo una descarga y que la segunda solicitud se
resolvió solo desde caché. La ejecución local de Chromium sigue limitada por el entorno
administrado.

## Python de proyectos

`EjecutorWeb.ejecutar({ lang: 'python', codigo, entrada, archivos = {}, entradas = [],
limiteMs = 5000, alProgreso })` usa CPython 3.14.2 con Pyodide 314.0.8. Los ejercicios
didácticos y su ejecución paso a paso siguen usando `motor.js`.

Los archivos se montan en memoria bajo `/proyecto`. Si `entrada` coincide con un archivo,
se ejecuta su contenido y su directorio es el directorio de trabajo. Si se proporciona
`codigo` directamente, el directorio de trabajo es `/proyecto`. Los dos directorios
están disponibles en la ruta de importación, por lo que el programa puede importar módulos
del proyecto y leer sus archivos con `open()`. Cada elemento de `entradas` aporta una
línea a `sys.stdin`, que devuelve EOF al agotarse. Stdout y stderr intercalados se recogen
en `salida` hasta el límite habitual de 65 536 caracteres.

Los errores de Python traen `mensaje` y, cuando el traceback los identifica, `archivo`
relativo al proyecto y `linea` desde 1. Para errores de ejecución se usa el último
marco del proyecto. Para errores de sintaxis se usa la ubicación que reporta el
compilador, incluso al importar otro archivo. `alProgreso` recibe «Preparando Python…» y
`precargaPython()` puede preparar y dejar listo un Worker antes de la primera ejecución.
El arranque dispone de 90 segundos propios. El plazo de ejecución empieza al recibir
la señal de listo. Al finalizar o vencer el plazo se termina el Worker, de modo que la
siguiente ejecución parte con archivos y estado nuevos.

El Worker de módulo creado desde un blob hereda la CSP con `wasm-unsafe-eval`. Carga los módulos del mismo origen
y el adaptador restringe su `fetch` a los recursos locales de Pyodide. El objeto `js`
de Python se configura sin los globales del Worker. El Worker separa el cálculo del hilo
de interfaz y comparte el origen de la app. La integración está pensada para código de
los proyectos del usuario. La distribución incluye la biblioteca estándar del port WASM y
los módulos del proyecto. La instalación de paquetes por red, incluido `micropip`, queda
fuera de la integración. El Service Worker excluye `python/` de la precaché y guarda los
cinco recursos de arranque al solicitarlos. Tras esa primera carga con el Service Worker
activo, el runtime arranca sin conexión ni CDN.

## Selección del runtime de Python

| Runtime medido | Licencia y redistribución comercial | Compatibilidad |
| --- | --- | --- |
| `pyodide@314.0.8`, CPython 3.14.2 | MPL-2.0 permite redistribución comercial. Se conservan las licencias y se indica cómo obtener la fuente correspondiente de los archivos MPL distribuidos en forma ejecutable. CPython lleva su propia licencia. | CPython con biblioteca estándar para WebAssembly. Node y Workers web admitidos. Los cinco archivos se sirven localmente y se pueden guardar en caché. |
| `@micropython/micropython-webassembly-browser@1.30.0-preview.323`, variante normal | MIT permite redistribución comercial con aviso de copyright y licencia. | Motor y biblioteca reducidos. El módulo carga un WASM adyacente, por lo que se puede servir y cachear localmente. Se probó en un Worker de Node con la generación dinámica de JavaScript bloqueada. |

Se eligió Pyodide porque ejecuta CPython y cubre los programas de proyectos que requieren
`dataclasses` y otros módulos ausentes en el build medido de MicroPython. En el sondeo de
imports, ambos cargaron `json`, `pathlib` y `asyncio`. Pyodide también cargó
`dataclasses`, `statistics`, `sqlite3`, `decimal`, `ssl`, `socket`, `threading`
y `multiprocessing`. Poder importar esos módulos no implica que el navegador ofrezca
TLS, sockets nativos, procesos o hilos de CPython. La biblioteca de Pyodide tiene
limitaciones específicas de WebAssembly. [Compatibilidad de Pyodide](https://pyodide.org/en/stable/usage/wasm-constraints.html)
· [Licencia MPL y redistribución](https://www.mozilla.org/en-US/MPL/2.0/FAQ/)
· [Port WebAssembly de MicroPython](https://github.com/micropython/micropython/tree/master/ports/webassembly)
· [Licencia MIT de MicroPython](https://github.com/micropython/micropython/blob/master/LICENSE)

Bytes de los archivos que carga cada runtime, sin licencias ni mapas de fuente. Gzip
es la suma de los tamaños por archivo con `node:zlib.gzipSync` y opciones por defecto.

| Runtime y archivo | Bytes | Gzip |
| --- | ---: | ---: |
| Pyodide `pyodide.mjs` | 17 758 | 7 121 |
| Pyodide `pyodide.asm.mjs` | 1 250 259 | 261 261 |
| Pyodide `pyodide.asm.wasm` | 9 597 892 | 3 600 730 |
| Pyodide `pyodide-lock.json` | 119 077 | 25 716 |
| Pyodide `python_stdlib.zip` | 2 545 550 | 2 503 749 |
| **Total Pyodide** | **13 530 536** | **6 398 577** |
| MicroPython `micropython.mjs` | 112 173 | 31 892 |
| MicroPython `micropython.wasm` | 428 586 | 193 234 |
| **Total MicroPython** | **540 759** | **225 126** |

Medianas de cinco Workers nuevos por runtime, Node v24.21.0 en Windows x64 y AMD
Ryzen 3 3250U, con `--disallow-code-generation-from-strings`. Se midió el arranque
desde antes de `import()` hasta después de ejecutar `import sys; sys.version`,
sin incluir la creación del Worker. El bucle caliente suma de 0 a 999 999 con
`for i in range(1_000_000): total += i` y comprueba que el resultado sea
499 999 500 000. Las medidas se tomaron mientras se ejecutaban pruebas del repositorio.

| Runtime Node | Arranque frío (ms) | Bucle de 1 millón (ms) |
| --- | ---: | ---: |
| Pyodide 314.0.8 | 14 812,616 | 1 480,554 |
| MicroPython 1.30.0-preview.323 | 119,128 | 1 614,186 |

El origen de los archivos y las licencias se recogen en
[`python/NOTICE`](../python/NOTICE). [Distribución mínima de Pyodide](https://pyodide.org/en/stable/usage/downloading-and-deploying.html)

`node pruebas/ejecutor-web.test.js` dio **35 bien, 0 mal**, con siete casos nuevos
de Python. El montaje temporal dejó 49 entradas de precaché. Con red simulada,
el Service Worker guardó los cinco recursos de Python al pedirlos por primera vez
y los devolvió desde caché con la red apagada. Un arnés de Node simuló un Worker de
módulo, ejecutó la ruta de carga web con `eval` bloqueado y comprobó que sus tres
solicitudes por `fetch` se limitaran a los archivos locales. La comprobación opcional
de CSP en Chromium intentó arrancar Chrome y quedó bloqueada por `spawn EPERM`.
