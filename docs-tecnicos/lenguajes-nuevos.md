# Cómo correr Java, C# y Dart en el navegador (J1)

Encargo J1 de `docs-tecnicos/plan-celular.md`. Este documento compara las formas de ejecutar Java, C# y Dart dentro del
Dojo y recomienda una. No cambia la app: es la base para decidir antes de escribir código.

Escrito el 3-12-2026. Las cifras que no se midieron aquí van marcadas como «sin medir».

## Lo que tiene que cumplir

Lo que ya cumplen Python, C++ y PSeInt en el Dojo, y que cualquier opción nueva debe respetar:

1. **Sin servidor.** GitHub Pages sirve archivos estáticos. No hay dónde compilar.
2. **Sin internet después de la primera carga.** La app es una PWA: el service worker guarda en caché lo que usa
   (`docs/sw.js`). Nada puede depender de un CDN de terceros.
3. **En un celular de gama media.** Los aprendices usan sobre todo el celular, a veces con datos móviles.
4. **Con la CSP de la app.** Se permite `wasm-unsafe-eval` para WebAssembly, pero no `eval` de JavaScript
   (`docs-tecnicos/ejecucion-web.md`).
5. **Con un límite de tiempo.** Un bucle infinito no puede colgar la pestaña: el programa corre en un Worker que se
   puede cortar, o en un intérprete que cuenta pasos.
6. **Para lo que se enseña.** Programas de consola: leer datos, mostrar resultados, condiciones, bucles, funciones,
   listas, cadenas y, en niveles altos, clases. No hace falta la biblioteca estándar entera.
7. **Lo que da el Dojo encima de ejecutar:** errores en español con su línea, «Ver paso a paso» (la traza de variables)
   y corrección automática de los retos y las tareas (`Escritos.corrige`).

El punto 7 pesa mucho: hoy los retos, las tareas y el paso a paso de Python, C++ y PSeInt salen de `motor.js`, un
intérprete propio. CPython (Pyodide) solo se usa en el Laboratorio y para confirmar la corrección de Python.

## Las opciones

### A. Ampliar el intérprete propio (`motor.js`)

`motor.js` (unos 198 KB sin comprimir) ya lee tres lenguajes con su propio analizador y los ejecuta con el mismo
intérprete. C++ ya trae lo que comparten Java, C# y Dart: llaves, `;`, tipos declarados, `for` de tres partes,
`switch`, `++`, clases sencillas. Haría falta, por lenguaje, un analizador nuevo que produzca el mismo árbol, y la
biblioteca mínima de consola:

| Lenguaje | Entrada y salida | Lo que hay que añadir al intérprete |
|---|---|---|
| Java | `System.out.println/print/printf`, `Scanner` (`nextInt`, `nextLine`…) | `String` como objeto (`length()`, `charAt`, `equals`), `ArrayList`, `HashMap`, división entera, `static` |
| C# | `Console.WriteLine/Write/ReadLine`, `int.Parse` | interpolación `$"…{x}"`, `List<T>`, `Dictionary`, propiedades `{ get; set; }`, `foreach` |
| Dart | `print`, `stdin.readLineSync()` | `var`/`final`, interpolación `'$x'`, listas y mapas literales, `?` y `!` de null safety, parámetros con nombre |

**No basta con analizadores nuevos: el ejecutor también cambia.** Java, C# y Dart no se comportan como C++ en cosas
básicas, y hoy `motor.js` las resuelve a la manera de C++ (lo vio Codex al revisar este documento):

| Qué | Hoy en `motor.js` | Java | C# | Dart |
|---|---|---|---|---|
| texto + número (`"Suma: " + 5`) | error (`Maquina.opBin`) | concatena | concatena | error: hace falta `'$x'` o `toString()` |
| `/` entre enteros | trunca (salvo Python y PSeInt) | trunca | trunca | da `double`; la división entera es `~/` |
| cómo se muestra un booleano | `1`/`0` (`textoDe`, como C++) | `true`/`false` | `True`/`False` | `true`/`false` |
| `==` entre textos | compara el contenido | compara referencias (hay que usar `equals`) | compara el contenido | compara el contenido |

Así que cada lenguaje necesita, además de su analizador, sus reglas de operaciones y de cómo se muestran los valores, y
**pruebas de conformidad por lenguaje**: los programas de ejemplo de `estudio.js` con la salida que daría el compilador
de verdad, como ya hacen `compat-cpp.test.js` y `compat-motor-py.test.js` para C++ y Python.

- **Peso:** del orden de decenas de KB por lenguaje (estimado, sin medir), dentro de `motor.js`.
- **Sin internet:** sí, como hoy.
- **Celular:** igual que Python y C++ hoy: arranca al instante.
- **Paso a paso, errores en español y corrección:** sí, gratis, porque usa el mismo intérprete.
- **Contra:** es un subconjunto. Un programa con algo que no esté (genéricos propios, hilos, `interface` compleja,
  `async` de Dart) falla con «El Dojo todavía no entiende…» (`limitacion` en `motor.js`), como ya pasa con
  C++. Hay que mantener tres analizadores más.

### B. Compiladores reales en WebAssembly, en un Worker

| Lenguaje | Proyecto | Licencia | Peso | Sin internet | Notas |
|---|---|---|---|---|---|
| Java | [teavm-javac](https://github.com/konsoletyper/teavm-javac): el `javac` de OpenJDK compilado con TeaVM, en un solo módulo WASM | Apache-2.0 (OpenJDK: GPLv2 con excepción de Classpath) | sin medir; hay que servir además las bibliotecas de clases del SDK y de TeaVM | sí, si servimos nosotros esos archivos (el ejemplo los baja de teavm.org) | compila a WASM y luego lo ejecuta: dos pasos, varios segundos en un celular (sin medir) |
| Java | [CheerpJ](https://cheerpj.com/licensing/): una JVM completa en el navegador | comercial | grande | **no**: el plan gratuito solo funciona desde su CDN; alojarlo nosotros es de pago | descartado por la licencia y por el CDN |
| C# | Roslyn sobre .NET en WebAssembly (Blazor), como [DotNetLab](https://github.com/jjonescz/DotNetLab) | MIT | un «hola mundo» de Blazor ya ronda los 11 MB ([fuente](https://byteiota.com/netwasm-csharp-webassembly/)); con Roslyn, bastante más (sin medir) | sí, como PWA | el más pesado; necesita el SDK de .NET para montarlo |
| Dart | [dart_eval](https://pub.dev/packages/dart_eval): compilador a bytecode e intérprete escritos en Dart, compilados a JavaScript | BSD-3 | sin medir | sí | dice pasar las pruebas del lenguaje de Dart 3; su velocidad es «parecida a Python». `stdin` no está documentado |

- **A favor:** mucho más del lenguaje que un subconjunto propio, y los mensajes del compilador de verdad. **Pero no
  todo** (lo vio Codex):
  - [dart_eval](https://pub.dev/packages/dart_eval) avisa de que algunas semánticas y partes de la biblioteca estándar
    están incompletas, y de que no hace todas las comprobaciones del analizador de Dart;
  - [TeaVM](https://teavm.org/docs/intro/overview.html) no admite reflexión, cargadores de clases ni JNI: tener `javac`
    entero no quita esos límites al ejecutar el resultado;
  - Roslyn con .NET es el más completo de los tres, y el más pesado.

  Por eso B no es una salida garantizada para cualquier programa avanzado: antes de usarlo, hay que probar con él los
  programas de los niveles que lo necesiten.
- **En contra:**
  - pesos de varios MB a decenas de MB, como Pyodide o más;
  - en inglés: habría que traducir los errores más comunes, como se hizo con PHP;
  - sin paso a paso;
  - la corrección de retos tendría que esperar a que cargue, como pasa con Python en el Laboratorio;
  - cada uno necesita su propia cadena de montaje (Java 21 para teavm-javac, el SDK de .NET, el SDK de Dart), que
    hoy `construir.py` no tiene.

### C. Traducir a JavaScript y ejecutarlo en el Worker de JavaScript

Convertir el programa del alumno a JavaScript y usar el ejecutor que ya existe (`EjecutorWeb`, con su límite de
tiempo). Es ligero, pero hace falta el mismo analizador que en A sin ganar el paso a paso ni los errores en español:
es A con menos ventajas. Descartado.

### D. Un servidor que compile

Contradice el punto 1 y deja sin práctica a quien no tiene datos. Descartado.

## Recomendación

**A para los retos, las tareas, el Estudio y el paso a paso. B solo más adelante, para el Laboratorio, y solo para
el lenguaje que lo pida.**

1. **Primero A, lenguaje por lenguaje: Java, luego C#, luego Dart.** Java primero porque es el más parecido a C++ y el que
   más se usa en los programas de desarrollo de software (si Andy prefiere otro orden, se cambia). El subconjunto de los niveles 1 a 5 (variables, condiciones, bucles, funciones, listas, cadenas) cabe en el
   intérprete actual con su analizador y sus reglas propias (la tabla de la opción A), porque es casi el de C++. Así los tres lenguajes tienen desde el primer día lo mismo que
   Python y C++: Estudio con «Ejecutar», retos, paso a paso y corrección, sin descargas y sin internet.
2. **B después, si hace falta,** cuando los niveles altos pidan clases e interfaces de verdad. El orden sería:
   - Dart con dart_eval, por licencia y peso;
   - Java con teavm-javac, sirviendo nosotros las bibliotecas de clases;
   - C# el último, por el peso de .NET.

   Cada uno se cargaría como Pyodide: al abrir el Laboratorio en ese lenguaje, en un Worker, con su aviso
   «Preparando Java…» y guardado en la caché del service worker.
3. **CheerpJ no:** sin pagar, depende de su CDN y no funciona sin internet.

### Quién hace qué

- **Codex** (es su archivo): los analizadores de Java, C# y Dart en `motor.js`, y el contenido en `estudio.js` (encargo
  C4).
- **Claude:** las pantallas. El selector de lenguaje del Laboratorio y de Estudio, el logo en `MARCA_LANG` (`ui.js`),
  el botón «Ejecutar» cuando el lenguaje ya corra, y las pruebas del navegador.
- Mientras A no esté, los ejemplos de C4 se muestran sin «Ejecutar», como dice el plan.

## La prueba mínima

El plan pide una prueba mínima «si la opción es viable». La opción recomendada (A) vive en `motor.js`, que es de Codex,
así que la prueba la hace él: un analizador de Java que ejecute, en el intérprete actual,

```java
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        int suma = 0;
        for (int i = 1; i <= n; i++) {
            if (i % 2 == 0) suma += i;
        }
        System.out.println("La suma de los pares es " + suma);
    }
}
```

con su traza de paso a paso, un error en español con su línea («falta `;`») y una prueba en `pruebas/motor.test.js`.
El programa ya obliga a resolver la primera fila de la tabla: `"La suma de los pares es " + suma` concatena texto y
número.
Claude prepara después la pantalla para mostrarlo en el Laboratorio.

Para B no se hace prueba ahora: queda para cuando los niveles altos de Java, C# o Dart la necesiten. Entonces habrá que
medir el peso real comprimido y el tiempo de arranque en un celular, como se hizo con PHP en `ejecucion-web.md`.

## Fuentes

- [teavm-javac](https://github.com/konsoletyper/teavm-javac): javac y TeaVM en un módulo WebAssembly.
- [TeaVM: qué admite](https://teavm.org/docs/intro/overview.html).
- [Licencias de CheerpJ](https://cheerpj.com/licensing/): el plan gratuito no incluye alojarlo uno mismo.
- [dart_eval](https://pub.dev/packages/dart_eval): intérprete de Dart escrito en Dart.
- [DotNetLab](https://github.com/jjonescz/DotNetLab): Roslyn en el navegador con Blazor.
- [Tamaño de .NET en WebAssembly](https://byteiota.com/netwasm-csharp-webassembly/).
- [Herramientas de Blazor WebAssembly](https://learn.microsoft.com/aspnet/core/blazor/webassembly-build-tools-and-aot).
