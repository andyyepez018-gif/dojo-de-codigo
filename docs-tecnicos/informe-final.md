# Informe final · Dojo de código 2.0.0

Rama `evolucion` (subida a GitHub, **sin publicar** en `main`). Punto de partida: etiqueta `estable-1.16.0`.
Trabajo hecho por Claude y Codex. El reparto, los hallazgos y los encargos completos están en `COLABORACION.md`.

## Estado inicial → final

| | 1.16.0 | 2.0.0 |
|---|---|---|
| Lenguajes que se enseñan | PSeInt, Python, C++ (primer curso) | + nivel intermedio y avanzado en Python y C++; HTML, CSS, JavaScript y PHP |
| Capítulos de guía | 36 | 100 (PSeInt 12, Python 21, C++ 20, HTML 10, CSS 11, JS 14, PHP 12) |
| Laboratorio | Un archivo, motor propio | + IDE de proyectos: CodeMirror 6, archivos y carpetas, ZIP, JS/PHP 8.4/CPython reales, pruebas, guardado en la cuenta |
| Rangos | 10 (los altos solo exigían el primer curso) | 13, cada uno exige lo que dice su nombre; los de maestría (senior, arquitecto, élite) al final |
| Pruebas automáticas | 11 suites, ~31 000 comprobaciones; e2e 188 | 15 suites, 39 682 comprobaciones; 7 baterías de navegador (e2e 187, IDE 36, web 20, avanzado 17, nube 11, pestañas 3, sin internet 5) + accesibilidad |

## Lenguaje y arquitectura

Se conserva **JavaScript sin frameworks como PWA**, y se añaden motores reales en WebAssembly y Workers que
solo se cargan al usarlos: PHP 8.4 con php-wasm (Apache-2.0), CPython 3.14 con Pyodide (MPL-2.0) y CodeMirror 6.
Se descartaron React/Vue, las apps nativas y la ejecución en un servidor (justificación y mediciones en
`arquitectura.md` y `ejecucion-web.md`). C++ sigue con el motor del Dojo: un compilador real en el navegador
pesa decenas de MB.

## Rangos (prioridad del dueño)

- Escalera de 13 rangos decidida con el dueño. Cada «Sabe…» va ligado a comprobaciones (`verifica`). El
  dominio se mide con ítems distintos y acierto reciente. Élite exige además retener lo aprendido semanas después.
- Exámenes: al menos el 50 % de las preguntas técnicas tratan lo propio del rango, verificado de forma
  independiente en 40 semillas por rango. Ningún examen pasa de 53 minutos estimados.
- Antifarmeo: 19 abusos reproducidos y cerrados. En la simulación, el perfil que farmea, el de 50 % de
  acierto, el que no estudia inglés y el que solo hace web se quedan en Aprendiz. Con millones de puntos el
  examen sigue cerrado. El alumno constante (20 min/día) llega a Ingeniero de software en 387 días y a élite en 830.
- Migración: cada usuario se coloca en el rango que sus exámenes antiguos acreditaron de verdad.

## Fallos encontrados y corregidos (selección)

- **Grave, también en 1.16.0 publicada:** con cuenta, la app quedaba en blanco al recargar. La sesión de
  estudio y la de la cuenta compartían clave. Parche `hotfix/1.16.1` preparado en `C:\Users\Admin\dojo-estable`
  (e2e 188/188), **pendiente de publicar**.
- Pérdida de datos con dos pestañas (reproducida en 1.16.0: 120 puntos → 0).
- Revisión final de Codex, 8 hallazgos corregidos:
  - cerrar sesión con una subida fallida perdía el progreso;
  - cambiar de cuenta borraba proyectos sin subir;
  - otra pestaña podía colar el progreso de otra cuenta;
  - la integración full-stack aceptaba páginas que no ejecutan;
  - un PHP con error fatal aprobaba si antes imprimía la respuesta;
  - doble envío en el repaso del examen;
  - subidas de proyectos perdidas y un borrado que resucitaba;
  - el ZIP confiaba en el tamaño declarado de cada archivo.
- Más: «escribir pruebas» se daba por superado sin pruebas; los pasos web no contaban; Ctrl+P abría
  «Imprimir»; 4 fallos de accesibilidad; el `for` con desempaquetado anidado en el motor; textos que prometían
  puntos inexistentes.

## Datos del usuario

Progreso, logros, ejercicios web, capítulos leídos y **proyectos del laboratorio** se guardan en la cuenta
(Supabase, con RLS: cada alumno solo ve lo suyo). La tabla `proyectos` está **aplicada en el Supabase del
proyecto**. El aparato hace de caché y de copia sin internet, con un almacén por cuenta.

## Rendimiento (Chromium, sin caché, mediana de 9)

| | 1.16.0 | 2.0.0 |
|---|---:|---:|
| Hasta pintar «Hoy» | 761 ms | 773 ms |
| Transferido al cargar | 932 KB | 1 452 KB |
| Precaché sin internet | 1 129 KB | 1 647 KB |
| Diferido (solo al usarlo) | — | editor ~0,9 MB · PHP 13,6 MB · Python ~13 MB |

## Limitaciones pendientes y recomendaciones

1. **Sin servidor no hay rango infalsificable:** quien manipule el cliente (copias JSON, consola) puede
   fabricar su progreso. Con el uso normal de la app no se puede. Si algún día hay clasificaciones o
   certificados, la corrección tiene que hacerse en un servidor.
2. Cargar `web.js` y `avanzado.js` solo al entrar en Estudio o en la práctica avanzada (−~190 KB al arrancar).
3. La integración full-stack no comprueba los códigos HTTP (el ejecutor PHP no los expone) ni envía el
   formulario en un navegador.
4. C++ sin compilador real; PHP sin red ni bases de datos externas.
5. Dividir `app.js` en pantallas y añadir `// @ts-check` a los módulos sin DOM.
6. Publicar `hotfix/1.16.1` ya, y la 2.0.0 cuando el dueño la revise.
