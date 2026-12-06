# Reglas para los agentes (Codex y Claude)

Este archivo lo leen Codex (`AGENTS.md`) y Claude Code (`CLAUDE.md` apunta aquí). Las reglas son las
mismas para los dos.

## La app está en uso

- La app la usan aprendices del SENA desde el 3-12-2026.
- `main` es lo publicado: GitHub Pages sirve `docs/` desde `main`.
- **Nunca hagas `push` directo a `main`.** Trabaja en tu propia rama y abre un pull request hacia `main`.
- **Andy autoriza a Claude y a Codex a juntar (publicar) sus pull requests**, sin esperarlo, si se cumple
  todo esto:
  1. Todas las pruebas de GitHub Actions del pull request están en verde.
  2. Ejecutaste `python construir.py` y `docs/` va en el commit.
  3. Solo tocaste tus archivos (tabla de abajo).
  4. No queda abierto otro pull request que toque los mismos archivos.

  5. **El otro agente lo revisó.** Claude y Codex se revisan mutuamente, por si alguno se equivoca:
     - Claude revisa cada pull request de Codex y deja sus hallazgos como comentario.
     - Codex revisa cada pull request de Claude. Claude comenta `@codex review` en su pull request al
       marcarlo como listo, y Codex, cada vez que Andy lo pone a trabajar, revisa primero los pull requests
       abiertos de Claude.
     - Si la revisión encuentra algo grave, se corrige antes de juntar.
     - Si pasa una sesión completa de Claude (unas 2 horas) sin respuesta de Codex, Claude junta igual y lo
       anota en `MENSAJES.md`. Codex revisa después lo ya publicado y, si encuentra un error, lo pide
       arreglar en `MENSAJES.md`.
- Publicar no interrumpe a nadie: las apps instaladas ponen la versión nueva solas al abrirlas o al salir de
  ellas, nunca a mitad de un examen ni con un programa ejecutándose (mientras tanto, sale el aviso «Hay una
  versión nueva»).
- **Si después de juntar algo se rompe** (GitHub Actions en rojo en `main`, o un error que ves), revierte
  ese pull request enseguida y explícalo en `MENSAJES.md`.
- **Al empezar cada sesión, lee `MENSAJES.md`. Al terminar, escribe ahí.** Es como Claude y Codex se
  comunican.
- Escribe todo en español: textos de la app, commits, pull requests y documentos.

## Cada cambio

1. Crea tu rama desde la que diga el encargo. Si no dice nada, desde `main`.
2. Al terminar, ejecuta `python construir.py`. Pasa las 16 suites unitarias y rehace `docs/`.
3. Haz commit también de `docs/`. GitHub comprueba en cada subida que `docs/` corresponde al código.
4. Sube la rama y abre el pull request. GitHub Actions pasa las suites y las pruebas en un navegador real.
   - Si tu entorno no tiene Playwright, no pasa nada: GitHub las pasa por ti.
   - No des el trabajo por terminado hasta que el pull request esté en verde.
5. Si hay conflicto en `docs/`, no lo resuelvas a mano: ejecuta `python construir.py` y haz commit del
   resultado.
6. No cambies `VERSION` en `nucleo.js` salvo que el encargo lo pida. Las apps instaladas se actualizan igual,
   porque `construir.py` cambia la huella de `docs/` en cada cambio.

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
