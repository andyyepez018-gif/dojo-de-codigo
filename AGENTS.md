# Reglas para los agentes (Codex y Claude)

Este archivo lo leen Codex (`AGENTS.md`) y Claude Code (`CLAUDE.md` apunta aquí). Las reglas son las
mismas para los dos.

## La app está en uso

- La app la usan aprendices del SENA desde el 3-12-2026.
- `main` es lo publicado: GitHub Pages sirve `docs/` desde `main`.
- **Nunca subas a `main`.** Trabaja en tu propia rama y abre un pull request hacia `main`. Solo Andy los
  junta.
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
| `docs-tecnicos/plan-celular.md` | El plan de trabajo y los encargos pendientes |
| `docs-tecnicos/rangos-personalizados.md` | El diseño de los niveles por lenguaje |
| `docs-tecnicos/informe-niveles-para-interfaz.md` | La API de `Nucleo.niveles` |
| `docs-tecnicos/diseno.md` | Tokens, componentes y reglas de navegación |
| `COLABORACION.md` | Las decisiones tomadas y las abiertas |
