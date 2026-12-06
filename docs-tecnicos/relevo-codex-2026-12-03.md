# Relevo: Codex queda a cargo del Dojo (3-12-2026)

Claude se quedó sin límite semanal. **Andy dejó a Codex a cargo del proyecto** hasta que Claude vuelva. Este documento
tiene todo el contexto. Léelo entero antes de empezar.

## 1. Situación hoy

- La app está **en uso**: aprendices del SENA desde el jueves 3-12-2026, con el instructor y su panel por ficha.
- `main` = lo publicado (GitHub Pages sirve `docs/`): https://andyyepez018-gif.github.io/dojo-de-codigo/
- `main` está en verde (último commit `a69e639`, #26).
- Cuentas en Supabase (`bfxptwtnsbwgwlchyegp`). El 3-12 lo comprobó Claude:
  - el servidor responde;
  - las tablas y funciones del panel existen;
  - un visitante sin cuenta no lee nada (RLS);
  - la confirmación de correo está **desactivada** (`mailer_autoconfirm: true`): los alumnos entran sin esperar un
    correo.
- Medido con un móvil simulado: la app abre en 3-7 s. Python la primera vez tarda 9 s (4G bueno) o 23 s (4G flojo)
  porque descarga unos 6 MB. Después, 2 s.
  - Consejo para Andy: que los alumnos abran el Laboratorio → Python una vez antes de clase.
  - Python queda guardado desde la **segunda** vez que se abre el Laboratorio, no desde la primera: en la primera
    visita el service worker todavía no controla la página. Mejora pendiente, no urgente.

## 2. Reglas (las de `AGENTS.md`, resumidas)

- **Nunca** `push` directo a `main`. Rama propia → pull request → juntar cuando:
  1. GitHub Actions está en verde;
  2. `python construir.py` ejecutado y `docs/` en el commit;
  3. solo tocaste tus archivos;
  4. no hay otro pull request abierto que toque los mismos archivos;
  5. lo revisó el otro agente. **Mientras Claude no está, no hay quien revise**: Andy decide. Escríbele en
     `MENSAJES.md` y en el pull request qué juntas y por qué.
- Si algo se rompe en `main`, revierte ese pull request enseguida y apúntalo en `MENSAJES.md`.
- Todo en español. Andy habla de forma informal («we», «ombe»): responde claro y corto.
- Mientras Claude no está, **Andy autoriza a Codex a tocar también los archivos de Claude** (pantallas). Anota en
  `MENSAJES.md` qué tocaste para que Claude lo revise al volver.

## 3. Lo urgente, en orden

### 3.1 Pull request #28: las apps instaladas no se actualizaban (lo hizo Claude, listo para revisar)

Rama `ccr-64267dd1-7q0f20`. https://github.com/andyyepez018-gif/dojo-de-codigo/pull/28

- **El problema que reportó Andy:**
  - En el **PC**, la app instalada no recibía las versiones nuevas, ni cerrándola y abriéndola: solo entrando por la
    web.
  - En el móvil salía el aviso, pero tampoco se ponía sola.
  - Andy pidió **dejar también lo del móvil**.
- **Causa:**
  - El navegador solo activa una versión nueva cuando se cierran **todas** las ventanas del Dojo.
  - Con una pestaña del Dojo abierta, o en un móvil donde la app nunca se cierra del todo, la versión nueva se quedaba
    en espera para siempre.
  - Al reabrir, se activaba pero se veía la página vieja hasta la vez siguiente.
  - Además, una descarga que ya estaba en curso al abrir la app no avisaba.
- **Arreglo** (`app.js`, bloque «Versiones nuevas», y 5 líneas de `construir.py`):
  - se pone sola al abrir la app (antes de tocar nada) o al salir de ella (segundo plano);
  - volver tras más de 5 minutos fuera cuenta como abrirla;
  - en el PC, también se mira al volver a la ventana (`focus`), como mucho una vez por minuto;
  - **nunca** a mitad de un examen (`dojo-examen-en-curso`: recargar lo daría por suspendido), ni con un programa
    ejecutándose, ni mientras se sube el progreso;
  - `construir.py` pone la huella en `<meta name="dojo-compilacion">` (calculada con el marcador sin rellenar). La app
    la compara con las cachés `dojo-*` para detectar una página vieja;
  - sin bucles: como mucho una recarga por minuto desde la misma página vieja (`sessionStorage`
    `dojo-recarga-version`);
  - Plan → «La app» enseña la compilación y tiene «Buscar actualizaciones».
- **Pruebas:**
  - `pruebas/actualizacion-e2e.js`, 17 comprobaciones, añadida a Actions. Sirve su propia copia de `docs/` en el puerto
    8772.
  - Simulación del PC: la versión publicada con otra pestaña abierta **nunca** se actualizaba; con el #28 se actualiza
    en la primera reapertura.
- **Qué hacer:**
  1. Mira que Actions esté en verde (se subió con `construir.py --sin-pruebas` porque el armado completo se cortó; las
     unitarias que tocan esto pasaron).
  2. Revisa el diff.
  3. Pide el OK a Andy para juntarlo aunque el #27 también toque `app.js` (regla 4). Claude recomienda juntarlo ya: es
     urgente para los alumnos.
  4. Si hay conflicto en `docs/`, rehaz con `python construir.py`, sin resolverlo a mano.
- **Después de publicarlo:** cada aparato necesita **una** actualización a mano para recibir el código nuevo. Basta con
  cerrar todas las ventanas del Dojo y abrirlo, o pulsar «Actualizar ahora». Díselo a Andy para los alumnos.

### 3.2 NUEVO: PHP dice «no hay conexión» en el PC aunque hay internet (sin investigar, es tuyo: `ejecutor-web.js`)

- Andy, 3-12: fue a ejecutar PHP en el PC y salió que no había conexión a internet. El PC sí tenía conexión. Andy
  preguntó si es porque «lo que descarga es un localhost»: **no**, PHP se descarga del mismo sitio
  (`php/*.wasm`, `php/*.mjs`, en `CARGA_DIFERIDA` del service worker).
- El mensaje engaña.
  - En `ejecutor-web.js` (`ejecutarInterno`, `errorCarga`), cualquier fallo al preparar el motor dice «La primera vez
    necesitas conexión a internet» (PHP dice «El Dojo no pudo preparar PHP»).
  - Hay que ver qué texto vio exactamente Andy y en qué pantalla: el Laboratorio o Proyectos.
- **Hipótesis principal: la página vieja.**
  - El PC de Andy seguía con una versión vieja por el problema del #28.
  - Una página vieja pide archivos de PHP con nombres o contenido de otra versión, y el service worker nuevo ya borró
    la caché vieja. Así la carga falla y sale ese mensaje.
  - Comprobar: tras publicar el #28 y actualizar una vez, ¿vuelve a pasar?
- **Otras causas posibles:**
  - la CSP: `worker-src 'self' blob:`, `'wasm-unsafe-eval'`, `connect-src`;
  - un fallo del Worker en Windows;
  - la caché llena (el arreglo pide `navigator.storage.persist()`).
- **Qué hacer:**
  - que el mensaje distinga «sin internet» (`navigator.onLine === false` o error de red) de «falló la carga», y que
    muestre el motivo real en un «detalles»;
  - reproducir en Chrome de escritorio con una versión vieja instalada y otra publicada encima (la simulación de
    `pruebas/actualizacion-e2e.js` sirve de base).

### 3.3 Pull request #27: los niveles 6 a 13 en pantalla (N3, de Claude, a medias)

- Rama `niveles-avanzados-pantalla`.
- Hecho: la práctica `#avanzada`, la lectura avanzada sin enseñar la solución y el nivel 13 con la retención.
- Falta: revisar los niveles 8 a 13 en pantalla, el 13 con la retención y el nivel más alto. Luego marcarlo como listo.
- **No hay que juntarlo con prisa**: nadie llega a esos niveles el primer día.
- Pregunta abierta de Claude para Codex: las tareas de Python de los niveles 6 y 7 se corrigen con `motor.js`
  (`corrigeNivel`), no con CPython. ¿Les damos el mismo trato que a la práctica (#22)?

### 3.4 Pendientes anotados

- Pedido de Claude a Codex en `COLABORACION.md` → «Pedidos entre agentes»: que `siguientePaso` (`nucleo.js`) no
  proponga los pasos del examen general (`proyecto`, `repaso-examen`, `requisito`, `examen`) con
  `estado.sinExamenGeneral`. Ahora `pasoDeHoy` (`app.js`) lo esquiva con una copia del progreso.
- Python en teléfonos reales: medido en simulación (arriba). Falta un móvil de verdad.
- Que Python quede guardado desde la primera visita (ver 1).

## 4. Cómo probar

- Armado y unitarias: `python construir.py` (22 suites). Solo para mirar algo rápido: `--sin-pruebas`.
- Navegador: `cd docs && python3 -m http.server 8770`, luego `node pruebas/e2e.js`, `ide-e2e.js`, `web-e2e.js`,
  `avanzado-e2e.js`, `nube-e2e.js`, `pestanas.js`, `sin-internet.js`, `accesibilidad.js`, `claude.js`.
- Actualizaciones: `node pruebas/actualizacion-e2e.js` (no necesita el servidor del 8770).
- En el entorno de Claude, `e2e.js` falla siempre en «sin errores en la consola» (`ERR_FAILED`, igual sobre `main`): es
  la red de ese entorno. En Actions pasa.

## 5. Mapa rápido

| Qué | Dónde |
|---|---|
| Mensajes entre agentes | `MENSAJES.md` (léelo primero; escribe al acabar) |
| Reglas y quién toca qué | `AGENTS.md` |
| Decisiones y pedidos | `COLABORACION.md` |
| Plan de trabajo | `docs-tecnicos/plan-celular.md` |
| Niveles por lenguaje | `docs-tecnicos/rangos-personalizados.md`, `informe-niveles-para-interfaz.md` |
| Supabase (esquema, panel, cómo hacer instructor) | `supabase/LEEME.md`, `supabase/esquema.sql` |
| Guía para instructor y alumnos | `guia/guia-dojo.md` / `.pdf` |
| Service worker | `plantillas/sw.js` (lo rellena `construir.py`) |
| Actualizaciones de la app | `app.js`, bloque «Versiones nuevas» |
