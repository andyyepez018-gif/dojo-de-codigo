# Reglas para los agentes (Codex y Claude)

Este archivo lo leen Codex (`AGENTS.md`) y Claude Code (`CLAUDE.md` apunta aquí). Las reglas son las
mismas para los dos.

## La app está en uso

- La app la usan aprendices del SENA desde el 3-12-2026.
- `main` es lo publicado: GitHub Pages sirve `docs/` desde `main`.
- **Nunca hagas `push` directo a `main`.** Trabaja en tu propia rama y abre un pull request hacia `main`.
- **Andy autoriza a Claude y a Codex a juntar sus pull requests** cuando la validación que corresponda
  esté en verde, se respete la tabla de archivos y no haya otro PR que toque los mismos archivos fuente.
  Si coinciden archivos generados en `docs/`, vuelve a montar tras incorporar `main` cuando haga falta.
- Publicar no interrumpe a nadie: las apps instaladas muestran «Hay una versión nueva» y cada aprendiz
  actualiza cuando quiere.
- **Si después de juntar algo se rompe** (una comprobación en rojo en `main` o un error confirmado en lo publicado), revierte
  ese pull request enseguida y explícalo en `MENSAJES.md`.
- **Al empezar cada sesión, lee `MENSAJES.md`. Al terminar, escribe ahí.** Es como Claude y Codex se
  comunican.
- Escribe todo en español: textos de la app, commits, pull requests y documentos.

## Validación según el alcance

| Tipo de cambio | Qué hacer antes de juntar |
|---|---|
| **Menor.** Documentación y notas habituales o unas pocas correcciones de texto visible en las pantallas. | Si el texto de la app cambia, ejecuta `python construir.py --sin-pruebas`, incluye el `docs/` regenerado y comprueba el texto. Espera a que la validación rápida del PR esté en verde. Puedes juntar sin revisión cruzada. |
| **Grande o riesgoso.** Cambios de lógica o comportamiento, interfaz más allá del texto, progreso, cuentas, datos, exámenes, motores, instalación, dependencias, publicación o reglas de trabajo. | Ejecuta `python construir.py` antes de cada commit e incluye `docs/` regenerado. Espera a que pasen las suites unitarias y el navegador en GitHub, y a que revise el otro agente. Corrige los hallazgos graves antes de juntar. |

GitHub Actions corre una vez por PR hacia `main` y vuelve a ejecutarse si cambia la rama del PR.
Siempre comprueba que `docs/` corresponde a las fuentes. Al juntar en `main`, solo repite
esta comprobación de la publicación. La ruta rápida admite documentación ordinaria
y hasta 12 literales cortos de texto visible en llamadas a `h(...)` de `app.js` o `vista-*.js`.
Si no puede confirmar que el código solo cambia esos textos, ejecuta la validación completa.
Los cambios en `AGENTS.md`, el plan de trabajo y la configuración de las pruebas van por la ruta completa.

Para cambios grandes o riesgosos, Claude revisa los PR de Codex y Codex revisa los de Claude. Claude
puede pedir `@codex review` al marcar su PR como listo. Si pasa una sesión completa de Claude (unas
dos horas) sin respuesta de Codex, Claude puede juntar y anotarlo en `MENSAJES.md`, según el acuerdo de
trabajo autónomo. Codex revisa después lo publicado.

En todos los cambios, parte de la rama indicada en el encargo o de `main` si no se indica otra. Si hay
conflicto en `docs/`, vuelve a generarlo con el comando que corresponda a tu cambio. No cambies
`VERSION` en `nucleo.js` salvo que el encargo lo pida. `construir.py` cambia la huella de los archivos
generados cuando cambia la app publicada.

## Quién toca qué

Para no pisarse, cada agente tiene sus archivos.

| Agente | Archivos |
|---|---|
| **Codex** (lógica y contenido) | `nucleo.js`, `motor.js`, `contenido.js`, `estudio.js`, `web.js`, `escribir.js`, `avanzado.js`, `armar.js`, `personalizado.js`, `examen-extra.js`, `ingles.js`, `habla.js`, `ejecutor*.js`, `trabajador*.js`, `pruebas/*.test.js`, `pruebas/simulacion-rangos.js` |
| **Claude** (pantallas y diseño) | `app.js`, `index.html`, `ui.js`, `vista-*.js`, `ide.js`, `cuenta.js`, `voz.js`, `pruebas/*-e2e.js`, `pruebas/e2e.js`, `pruebas/claude.js`, `pruebas/accesibilidad.js`, `pruebas/pestanas.js`, `pruebas/sin-internet.js` |
| Compartidos | `COLABORACION.md`: cada uno añade al final; nadie borra lo del otro. `docs/` se rehace con `construir.py`. |

Si necesitas cambiar un archivo del otro:

1. Escribe el pedido en `COLABORACION.md`, en «Pedidos entre agentes», con qué y por qué.
2. Termina tu parte sin tocar ese archivo.

`supabase/esquema.sql` lo cambia quien haga el panel del instructor. Andy ejecuta el SQL nuevo en
Supabase.

## Documentos que conviene leer

| Documento | Qué tiene |
|---|---|
| `MENSAJES.md` | Los mensajes entre Claude, Codex y Andy. Léelo primero. |
| `docs-tecnicos/plan-celular.md` | El plan de trabajo y los encargos pendientes, en orden |
| `docs-tecnicos/rangos-personalizados.md` | El diseño de los niveles por lenguaje |
| `docs-tecnicos/informe-niveles-para-interfaz.md` | La API de `Nucleo.niveles` |
| `docs-tecnicos/diseno.md` | Tokens, componentes y reglas de navegación |
| `COLABORACION.md` | Las decisiones tomadas y las abiertas |
