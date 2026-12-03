# Plan para trabajar desde el celular (2-12-2026)

> **Modo autónomo (desde el 2-12-2026).** Andy no va a estar pendiente, así que Claude y Codex trabajan
> solos:
>
> - siguen los encargos de abajo, en orden;
> - se hablan en `MENSAJES.md`;
> - pasan las pruebas y juntan sus propios pull requests con las reglas de `AGENTS.md`.
>
> Claude trabaja en una rutina en la nube que se activa varias veces al día. En cada sesión, haz como
> máximo un encargo (o una parte de uno) y termínalo con su pull request. Los encargos marcados como
> «espera a Andy» no se empiezan hasta que Andy conteste en `MENSAJES.md`.
>
> El encargo P0 ya está hecho: el pull request #1 se juntó el 2-12-2026.

## Orden de trabajo (manda sobre el orden de los encargos de abajo)

Lo más largo y difícil va primero, durante el día, mientras Andy trabaja.

| Orden | Quién | Encargo | Cuándo se junta |
|---|---|---|---|
| 1 | Claude | **P1: panel del instructor y compañeros.** Lo más largo. | **No lo juntes tú.** Déjalo listo (no borrador), con «[espera SQL de Andy]» al principio del título. Andy ejecuta el SQL al llegar a casa y escribe en `MENSAJES.md` «SQL ejecutado». La siguiente sesión de Claude lo junta. |
| 2 | Claude | **N1: niveles por lenguaje en pantalla, parte 1.** | Cuando esté en verde. |
| 3 | Claude | **N2: entregas, examen por lenguaje e insignias.** | Cuando esté en verde. |
| 4 | Claude | **N3: niveles 6 a 13 en pantalla,** a medida que Codex publique su contenido. | Cuando esté en verde. |
| 5 | Claude | **J1: cómo correr Java, C# y Dart en el navegador.** Un documento de diseño en `docs-tecnicos/lenguajes-nuevos.md`: opciones (intérprete propio como `motor.js`, WebAssembly, compiladores en un Worker), su peso, si funcionan sin internet y la recomendación. Después, si la opción es viable, una prueba mínima en una rama. | El documento, cuando esté en verde. La prueba no se junta sin que Codex la revise. |
| 1 | Codex | **C1: JavaScript y luego PHP, niveles 2 a 5.** En paralelo con Claude. | Claude lo revisa y lo junta. |
| 2 | Codex | **C3: niveles 6 a 13 para Python y C++.** Tareas, entregas y exámenes según `rangos-personalizados.md` («Fases siguientes»). Reutiliza `avanzado.js` (práctica avanzada de los rangos 6 a 13). Sube el `maximo` de cada lenguaje solo cuando su nivel tenga todo. | Claude lo revisa y lo junta. |
| 3 | Codex | **C4: guías de Estudio de Java, C# y Dart** (en `estudio.js`), en consola, desde cero, como las de Python y C++. Mientras no haya cómo ejecutarlos (J1), los ejemplos se muestran sin botón «Ejecutar». Con su logo en `MARCA_LANG` (pídeselo a Claude). | Claude lo revisa y lo junta. |

Es mucho trabajo para un día: se avanza en este orden y lo que no se termine sigue mañana.

Un pull request con «[espera SQL de Andy]» no cuenta como «pull request abierto»: Claude sigue con el siguiente
encargo mientras tanto.

Sin el PC, todo pasa por GitHub:

1. Tú le das un encargo a un agente desde su app.
2. El agente trabaja en la nube, en su propia rama, y abre un pull request.
3. GitHub comprueba el PR. Las pruebas completas se reservan para cambios grandes o riesgosos.
4. Tú juntas el pull request desde la app de GitHub.

```
 Tú (celular)
   ├─ app de Claude → Claude Code ─┐                         ┌─ GitHub Actions: pruebas según el cambio
   │   (pantallas y diseño)        ├─ rama propia → pull request ┤
   └─ app de ChatGPT → Codex ──────┘                         └─ tú lo juntas en main → se publica
       (lógica y contenido)
```

## Cómo trabajan juntos

Claude y Codex no se hablan directamente, pero sí comparten el repositorio:

- **Las mismas reglas.** Codex lee `AGENTS.md` y Claude lee `CLAUDE.md`, que apunta al mismo archivo. Ahí
  está quién toca qué archivos, así que no se pisan.
- **Una libreta común.** Cada uno deja lo hecho y lo que necesita del otro en `COLABORACION.md` →
  «Pedidos entre agentes».
- **Se revisan los cambios grandes o riesgosos.** Cuando uno abre un pull request de ese tipo, le pides
  al otro que lo revise con el encargo R de abajo. Si tienes activada la revisión de Codex en GitHub,
  puedes comentar `@codex review` en el pull request.
- **Una rama por encargo y un agente por rama.** Nunca dos agentes en la misma rama a la vez.

## Configurar una sola vez (unos 5 minutos)

- **Claude:**
  1. Abre la app de Claude → «Code».
  2. Conecta GitHub y elige `andyyepez018-gif/dojo-de-codigo`.
- **Codex:**
  1. Abre la app de ChatGPT → «Codex».
  2. Conecta GitHub y crea un entorno para el mismo repositorio.
  3. En el script de preparación, pon `npm ci`.
- **GitHub:** instala la app de GitHub para ver los pull requests y juntarlos.

## Lo que tienes que decidir tú

> **Ya contestado el 2-12-2026.** Las respuestas están en `COLABORACION.md` → «Decisiones del panel
> del instructor» y en `MENSAJES.md`.

Responde dentro del encargo o escríbelo en `COLABORACION.md`.

1. **¿Un aprendiz puede tener solo PSeInt?** Hoy la app exige al menos un lenguaje (Python, C++,
   JavaScript o PHP).
   - a) Que se pueda solo PSeInt. Si eliges esto, Codex hace el encargo C2.
   - b) Que siga como está.
2. **¿Cómo alguien se vuelve instructor?**
   - Recomendado: tú lo das de alta con una línea SQL en Supabase. Es lo más seguro.
   - La otra opción es un código secreto, pero si se filtra, cualquiera ve los avances.
3. **¿Qué ve el instructor de cada aprendiz?**
   - Lo base: nombre, foto, niveles por lenguaje, racha, temas y exámenes.
   - Por decidir: ¿también los proyectos del laboratorio?
   - El correo no, porque el aviso nuevo dice que es privado.
4. **¿El instructor puede descargar la lista de la ficha para Excel?** Sí o no.

## Los encargos, en orden

Copia el texto del bloque y pégalo en la app que se indica.

### P0. Tú, desde la app de GitHub: publicar la bienvenida nueva (antes del jueves)

1. Abre el pull request **«Bienvenida en dos pasos…»**, de la rama `interfaz-niveles` hacia `main`.
2. Si las pruebas están en verde, pulsa «Merge». La app se publica sola en uno o dos minutos.
3. Si algo sale mal después, pulsa «Revert» en ese pull request y se deshace.

Este pull request trae:

- la bienvenida en dos pasos: tus lenguajes y cómo funciona el Dojo;
- «Tus lenguajes» y la guía en Plan;
- el aviso de datos nuevo;
- estas reglas para los agentes.

### C1. Codex: contenido de JavaScript y PHP, niveles 2 a 5

```
Lee AGENTS.md y docs-tecnicos/rangos-personalizados.md (sección «Contenido que falta»).
Crea la rama contenido-web desde main.
Tarea: completa los bancos de JavaScript y PHP para los niveles 2 a 5, igual que ya están Python y C++:
temas con retos corregibles, la entrega de cada nivel y las preguntas de examen. Cuando estén, sube su
`maximo` a 5 en REGISTRO_NIVELES de nucleo.js.
Toca solo tus archivos (tabla de AGENTS.md). Pasa python construir.py, añade pruebas en pruebas/niveles.test.js
y en la simulación anti-farmeo, haz commit con docs/ y abre un pull request hacia main.
Deja en COLABORACION.md lo que hiciste y si Claude tiene que cambiar algo en pantallas.
```

### C2. Cancelado: Andy decidió que cada aprendiz marca al menos un lenguaje

```
Lee AGENTS.md. Crea la rama solo-pseint desde main.
Tarea: que Nucleo.niveles.validaSeleccion acepte una selección con cero lenguajes si trae al menos una
herramienta (por ejemplo, solo PSeInt). Revisa que estado(), perfilCompaneros() y la simulación anti-farmeo
sigan bien con esa selección. Añade pruebas. Pasa python construir.py, haz commit con docs/ y abre el
pull request. Anota en COLABORACION.md que Claude debe cambiar el texto de error de la bienvenida.
```

### N1. Claude: niveles por lenguaje en pantalla, parte 1 (cuando P0 esté en main)

```
Lee CLAUDE.md, AGENTS.md y docs-tecnicos/informe-niveles-para-interfaz.md.
Crea la rama niveles-pantalla-1 desde main.
Tarea: conecta la práctica con Nucleo.niveles para los lenguajes elegidos del aprendiz.
1. Cada reto corregido llama a L.registraPractica con su tema, lenguaje y semilla, y cada ejercicio de
   «Escribir», con su código.
2. Tras guardar Inglés o Habla, y al abrir el perfil, llama a L.acredita.
3. En el perfil propio muestra, por cada lenguaje: su logo, el nivel actual y el siguiente, los puntos
   (L.estado) y lo que falta (temas, entrega, Inglés y Habla), con enlaces que abren cada cosa. Los niveles
   sin contenido salen como «todavía no disponible».
No toques los archivos de Codex. Si necesitas algo de nucleo.js, pídelo en COLABORACION.md.
Actualiza o añade pruebas e2e sin quitar comprobaciones, revisa la accesibilidad con axe, pasa
python construir.py, haz commit con docs/ y abre el pull request hacia main.
```

### N2. Claude: niveles por lenguaje en pantalla, parte 2 (cuando N1 esté en main)

```
Lee CLAUDE.md y docs-tecnicos/informe-niveles-para-interfaz.md. Crea la rama niveles-pantalla-2 desde main.
Tarea:
1. La entrega de cada nivel (L.consigna y L.entrega) en el laboratorio, paso a paso.
2. El examen por lenguaje (L.planExamen y L.registraExamen), con el repaso de los fallos (L.repaso) antes
   de reintentar.
3. Las insignias de HTML, CSS y PSeInt (L.acreditaInsignia) con el evaluador de la vista previa.
4. Cuando el examen nuevo funcione, retira el rango general de las pantallas.
Las mismas reglas que N1: pruebas e2e, axe, construir.py y pull request.
```

### R. Revisión cruzada (solo cambios grandes o riesgosos)

Para que Claude revise el trabajo de Codex (cambia el número; para el caso contrario, pégalo en Codex):

```
Revisa el pull request #NÚMERO de este repositorio. Busca errores reales: lógica que falla, pruebas que
no comprueban lo que dicen, archivos tocados fuera de su dueño (AGENTS.md), docs/ sin rehacer, textos
que no estén en español. No cambies nada: deja tus hallazgos como comentario en el pull request,
ordenados del más grave al menos grave.
```

### P1. Panel del instructor y perfiles de compañeros (ya decidido: ver «Decisiones del panel del instructor» en COLABORACION.md)

Con las decisiones de Andy (2-12-2026):
- **Rol en `perfiles`:** `aprendiz` por defecto o `instructor`.
- **Códigos de instructor de un solo uso:** una tabla y una función que solo Andy puede ejecutar desde el SQL Editor de Supabase (nunca desde la app). Al canjearlo, el código queda gastado y la cuenta pasa a instructor.
- **Lo que ve el instructor:** nombre, foto, niveles por lenguaje, racha, temas y exámenes, el último día que practicó, e Inglés y Habla. No ve el correo ni los proyectos.
- **Lista para Excel:** un botón «Descargar lista» que baja un CSV en UTF-8 con BOM y separador «;», sin correos.
- **Pruebas:** con el Supabase de mentira de `nube-e2e`.
- **Mientras Andy no ejecute el SQL,** la app publicada no debe romperse: si las tablas nuevas no existen, el panel no aparece.

```
Lee CLAUDE.md y COLABORACION.md («Decisiones abiertas del panel del instructor» y mis respuestas).
Crea la rama panel-instructor desde main.
Tarea:
1. El panel del instructor: sus fichas, luego los aprendices de cada ficha, luego el avance de cada uno.
2. El perfil de compañeros de la misma ficha, usando solo L.perfilCompaneros y sin ranking.
3. Los cambios de supabase/esquema.sql, con Row Level Security: el instructor solo ve sus fichas y el
   aprendiz solo ve a su ficha. Explica en supabase/LEEME.md qué SQL tengo que ejecutar yo en Supabase.
Pruebas con el Supabase de mentira de nube-e2e, axe, construir.py y pull request.
```

### Más adelante

- Niveles 6 a 13 (contenido para Codex y pantallas para Claude).
- Java, C# y Dart: primero el diseño, luego el contenido.

## Reglas al trabajar desde el celular

- **No se junta un pull request en rojo.** Se arregla en la misma rama.
- **Un encargo a la vez por agente.** Si dos encargos tocan las mismas pantallas, el segundo espera a que el
  primero esté en `main`.
- **Si un pull request choca con otro,** pídele a su agente que lo ponga al día con `main` y regenere
  `docs/` con el comando que corresponda al cambio según `AGENTS.md`.
