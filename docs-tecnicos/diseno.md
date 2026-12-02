# Rediseño visual y de navegación (rama `diseno`)

Estado: **paso 2**. El dueño aprobó la propuesta del paso 1 el 1-12-2026. Lo que se hizo en el paso 2 está
en la sección final, «Paso 2: lo que se aplicó».

## Referencias

| Referencia | Qué se toma |
|---|---|
| [Geist (Vercel)](https://vercel.com/geist/introduction) | Contención: neutros, bordes finos en vez de sombras, un solo acento y la mono para el código. |
| [Primer (GitHub)](https://primer.style/product/getting-started/foundations/color-usage/) | Migas «Producto › Sección › Página» para saber siempre dónde estás, y colores nombrados por su función (fondo, borde, texto, acento, bien, mal). |
| [Exercism](https://exercism.org/tracks/python) | Cada lenguaje con su marca, en una cabecera de sección con subpestañas. Es una app de aprender a programar que se ve profesional sin adornos. |

## Tokens (`:root` en `index.html`)

- **Neutros (claro / oscuro):**

  | Token | Claro | Oscuro |
  |---|---|---|
  | `--papel` | `#F5F6F8` | `#0C1018` |
  | `--superficie` | `#FFFFFF` | `#141924` |
  | `--hundido` | `#EFF1F4` | `#10141D` |
  | `--linea` | `#E1E4EA` | `#252C3A` |
  | `--linea-fuerte` | `#C9CED8` | `#364052` |
  | `--tinta` | `#141A26` | `#E8EBF1` |
  | `--tinta-2` | `#465064` | `#AAB2C2` |
  | `--tinta-3` | `#5C6578` | `#8E97A9` |

- **Acento único:** el índigo del sello, `--ai` (`#2B4C9B` en claro y `#93ACF5` en oscuro). Se usa para lo
  que se puede tocar y para lo activo. El ámbar `--kihada` queda solo para puntos y racha. `--bien` y
  `--mal` son solo para resultados.
- **Escala de texto:** `--t-xs` 12 · `--t-sm` 13,5 · `--t-base` 15 · `--t-md` 17 · `--t-lg` 20 ·
  `--t-xl` 26 · `--t-2xl` 32.
- **Espacios:** `--e1` a `--e7`, que valen 4 · 8 · 12 · 16 · 24 · 32 · 48.
- **Radios:**
  - `--r-s` 6: insignias y marcas.
  - `--r` 8: botones y campos.
  - `--r-g` 12: tarjetas.
  - Las pastillas redondas quedan solo para filtros (`.chip`).
- **Sombras:** `--sombra` es casi nada; `--sombra-flota` es para menús, diálogos y avisos.
- **Fuentes:** son las mismas y siguen siendo locales. Zen Kaku Gothic New queda solo para los `h1` y la
  marca. Los `h2` y `h3` pasan a IBM Plex Sans 600, porque a 16–18 px la Zen Kaku se veía ancha y poco
  nítida junto al texto en Plex.
- **Contraste:** se comprobaron 43 pares de tokens (texto sobre fondo, en los dos temas, más el blanco sobre
  las marcas de lenguaje). Todos pasan AA (4,5:1) y axe-core da 0 infracciones.

## Piezas nuevas (`ui.js`)

- `U.cabezaVista({ migas, titulo, desc, marca, extra })`: cabecera de pantalla sobre el fondo, sin tarjeta.
- `U.migas(lista, actual)`: «Estudio › Guía de Python › Capítulo 3». Cada nivel se puede tocar.
- `U.marcaLang(l, 'grande')`: la marca de color de cada lenguaje (PS, Py, C++, HTML, CSS, JS, PHP).

## Qué cambió en las tres pantallas

- **Hoy:**
  - La portada deja de ser un bloque índigo y pasa a ser una superficie con el acento en los botones de tiempo.
  - En el móvil, los tres tiempos se muestran como una lista legible.
  - «Siguiente paso» lleva una raya de acento.
  - Las cuatro cifras del día van en una sola tira con separadores.
- **Estudio:**
  - Arriba va la cabecera «Estudio», y después lo principal: los lenguajes, cada uno con su marca y su barra
    de capítulos.
  - Abajo, «Otras formas de estudiar»: cómo armar un programa, la práctica avanzada y el capítulo
    personalizado. Antes estos iban primero y empujaban los lenguajes hacia abajo.
  - Todas las subpantallas llevan migas en lugar de un único «← volver».
- **Laboratorio:**
  - Cabecera con la marca del lenguaje. «Qué entiende» queda plegado.
  - Pestañas de lenguaje subrayadas, cada una con su marca.
  - El editor lleva su barra de botones pegada arriba.
  - En PC (≥ 1100 px), la consola va al lado del editor y no debajo.
  - En el modo ejercicio, las migas muestran «Laboratorio › Tema N: … › Ejercicio 2».
- **Barra lateral:** con poca altura, «Plegar el menú» y el pie ya no se montan uno sobre otro.

## Problemas de navegación encontrados

**Medidos en el navegador** (375 × 812 y 1280 × 800):

1. **Ruta:** al abrir un tema de la lista (el 8.º), la lección se pinta pero la pantalla sigue abajo. El
   título queda 1074 px por encima de lo visible y parece que no pasó nada. Causa: `abrirTema` →
   `PINTA.ruta()` sin desplazar.
2. **Laboratorio, en el móvil:** al pulsar «Ejecutar», la consola empieza en el px 939 de una pantalla de 812,
   así que el resultado no se ve.
3. **Proyectos (IDE), en el móvil:** al pulsar «Ejecutar», el panel de la consola empieza en el px 1003 de 812,
   también fuera de la pantalla. Esto se midió en la versión actual, la 2.0.0.
4. **Laboratorio, «Paso a paso»:** la vista cambia, pero conserva el desplazamiento que había (300 px) y no
   mueve el foco.
5. **Botón atrás:**
   - Ruta (tema abierto) → atrás sale a Hoy.
   - Inglés (unidad abierta) → atrás sale a Hoy.
   - En Estudio sí funciona: capítulo → guía.
   - Recorrido completo probado: Hoy → Estudio → guía → capítulo → atrás (guía) → atrás (Hoy).
6. **Estudio desde el menú:** abre la última guía (por ejemplo «Guía de Python») y no la portada de Estudio.
   Las propias pruebas e2e lo esquivan pulsando «← Elegir lenguaje» justo después.
7. **Foco:** al abrir algo dentro de una sección, el foco se queda en `<body>`. Quien usa teclado o lector de
   pantalla pierde el sitio.

**Leídos en el código** (sin medir todavía):

8. En el móvil, la cabecera no dice en qué sección estás: solo muestra el sello. Ruta, Inglés, Habla y Plan
   viven en «Más».
9. Los capítulos largos (el personalizado mide 15 750 px en PC) no tienen un índice que quede a la vista.
10. Habla e Inglés solo desplazan al ejercicio siguiente por debajo de 900 px. Examen, Práctica avanzada y los
    ejercicios web sí suben arriba.

**Propuesta para el paso 2:**
- Una función común `abreEnVista()`: sube arriba (o lleva hasta lo que se abrió), mueve el foco al título
  nuevo y lo resalta un momento.
- Historial (`pushState`) en Ruta, Inglés, Habla, Laboratorio y Perfil, como el que ya tiene Estudio.
- Al ejecutar en el móvil, llevar la pantalla hasta la consola.
- Que el menú «Estudio» abra la portada de Estudio.
- Migas en todas las secciones.
- El nombre de la sección en la cabecera del móvil.

## Pruebas

- Pruebas unitarias: las 15 suites están en verde, con 0 fallos:

  | Suite | Bien |
  |---|---:|
  | motor | 192 |
  | pseint | 152 |
  | contenido | 9945 |
  | soluciones | 91 |
  | escribir | 444 |
  | estudio | 734 |
  | web | 848 |
  | armar | 107 |
  | cuenta | 28 |
  | ingles | 16860 |
  | habla | 3016 |
  | nucleo | 1416 |
  | ide | 92 |
  | ejecutor-web | 35 |
  | avanzado | 5724 |
- `node pruebas/accesibilidad.js`: 0 infracciones (1 bien, 0 mal), igual que la versión actual.
- **Pendiente para el paso 2:** `e2e.js`, `claude.js`, `avanzado-e2e.js` y `web-e2e.js` pulsan
  «← Elegir lenguaje» y «← Guía de PSeInt», que ahora son las migas «Estudio» y «Guía de PSeInt». Hay que
  actualizar esos selectores sin quitar comprobaciones.
- Capturas:
  - Antes, en `capturas/diseno/antes/`: Hoy, Estudio, capítulo, Laboratorio y Proyectos; PC y móvil; claro y
    oscuro.
  - Después, en `capturas/diseno/despues/`.

## Paso 2: lo que se aplicó

### Navegación (`app.js`)

- **Lo que se abre queda a la vista.** Cada sección dice qué pantalla muestra (`CLAVE`). Cuando la pantalla
  cambia dentro de la sección (un tema, una unidad, un capítulo, el paso a paso, un ejercicio):
  - la página sube al principio;
  - el foco pasa al título;
  - la cabecera se ilumina un momento (`.recien`, sin animación si se pidió movimiento reducido).

  Si la pantalla se vuelve a pintar justo después, como el paso a paso, que carga en dos tiempos, el foco
  vuelve al título.
- **El botón atrás vuelve dentro de la sección** en Ruta, Inglés, Habla y Laboratorio (`FOTO`, con
  `pushState` y `popstate`). Estudio ya lo hacía. Solo se restauran las pantallas que se pueden
  reconstruir; las prácticas en curso vuelven a la portada de su sección.
- **Al ejecutar en el móvil, la pantalla baja hasta la consola.** Pasa en el Laboratorio (pantallas de menos
  de 1100 px) y en Proyectos (menos de 900 px). El desplazamiento es inmediato, porque el suave no avanzaba
  en el navegador emulado.
- **«Estudio» en el menú abre la portada de Estudio.**
- **La cabecera del móvil muestra el nombre de la sección.** En pantallas de 420 px o menos se oculta el
  nombre del rango para que quepa.
- **Migas en todas las subpantallas:**
  - Estudio (guía, capítulo, chuleta, diccionario, prueba, armar, guiado, avanzado y ejercicios web);
  - Ruta (tema y lección de colores);
  - Inglés (práctica, unidad, conversación y conversación libre);
  - Habla (práctica y bloque);
  - Laboratorio (ejercicio);
  - Práctica avanzada (ejercicio).

  Se conservan dos botones de acción: «← Volver al editor» en el paso a paso y «← Volver al examen» en el
  proyecto.

Medido en el navegador a 375 × 812:

| Qué | Resultado |
|---|---|
| Ruta: abrir un tema | El título queda arriba, con el foco |
| Ruta: atrás | Vuelve a la lista, en el punto donde estabas |
| Ruta: adelante | Vuelve al tema |
| Inglés: unidad → atrás | Vuelve a la portada de Inglés |
| Menú «Estudio» | Abre la portada de Estudio |
| Laboratorio: «Ejecutar» | Consola visible en el px 514 de 812 |
| Laboratorio: paso a paso | Foco en el título |
| Laboratorio: paso a paso → atrás | Vuelve al editor |
| Proyectos: «Ejecutar» | Panel visible en el px 332 de 812 |

### Estilo en el resto de la app

- Las presentaciones de Ruta, Inglés, Habla y Plan van sobre el fondo, sin caja (`.presentacion`,
  `.portada-en`, `.portada-habla`).
- Los títulos que reciben el foco no muestran recuadro.

### Pruebas e2e actualizadas (sin quitar comprobaciones)

- `e2e.js`, `claude.js`, `avanzado-e2e.js` y `web-e2e.js`:
  - «← Inglés» pasa a ser las migas «Inglés»;
  - «← Guía de PSeInt» pasa a ser las migas «Guía de PSeInt»;
  - el clic en «← Elegir lenguaje» desaparece, porque el menú ya abre la portada, y se sustituye por esperar a
    los lenguajes;
  - `h2.etiqueta` pasa a ser `h2.titulo-grupo-vista`.

### Resultado de las pruebas (paso 2, tras el último cambio del historial)

Se pasó todo lo que corre en CI:

- **`python construir.py`:** 15 de 15 suites unitarias, con 39 684 comprobaciones y 0 fallos. `docs/` quedó
  montado con la huella `bc1db5deae`.
- **`node pruebas/simulacion-rangos.js`:** sale bien (código 0).
- **`node pruebas/ejecutor-web.test.js --navegador`:** 36 bien, 0 mal.
- **En el navegador:** 336 comprobaciones y 0 fallos.

  | Suite | Bien |
  |---|---:|
  | e2e | 186 |
  | ide-e2e | 36 |
  | web-e2e | 20 |
  | avanzado-e2e | 17 |
  | perfil-e2e | 13 |
  | nube-e2e | 11 |
  | sin-internet | 5 |
  | pestanas | 3 |
  | claude | 22 |
  | accesibilidad | 1 (0 infracciones con axe-core) |

Estas pruebas se pasaron contra `docs/` servido en el puerto 8773, con copias de las pruebas apuntadas a ese
puerto, para no usar el 8770 de la otra sesión.

En una pasada del paso 1, axe marcó una vez el color de `.codigo .marcada` en un tipo de reto que sale al azar.
Es una regla anterior al rediseño y no volvió a salir.

### Historial: reglas para que «atrás» nunca se quede en la misma pantalla

- **Pantallas que se reconstruyen y pantallas de paso.** Cada pantalla tiene una «llave» que dice qué pantalla
  se reconstruye con ella. Las pantallas de paso (prácticas, conversación, paso a paso) llevan `~`.
- **Subir a la pantalla de debajo** (con las migas o con «volver») hace `history.back()`, en vez de apilar
  otra copia.
- **Desde una pantalla de paso**, ir a otra sustituye esa entrada del historial.

Comprobado en el navegador:

- Inglés: practicar ↔ portada dos veces, y luego atrás → Hoy.
- Inglés: unidad → práctica de la unidad → portada, y luego atrás → unidad → portada → Hoy.
- Ruta y Habla: lo mismo.
- Laboratorio: ejercicio en Python → pestaña HTML, y luego atrás → el ejercicio en Python → el tema de Ruta.
