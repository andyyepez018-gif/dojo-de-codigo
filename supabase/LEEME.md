# Cuentas de los aprendices con Supabase (gratis)

El Dojo puede pedir **entrar o crear cuenta** (correo, contraseña, nombre y ficha del SENA) y guardar
el progreso de cada aprendiz en una base de datos de **Supabase**, en su plan gratuito. Mientras
`cuenta.js` no tenga la dirección y la clave pública del proyecto, las cuentas están apagadas y el
Dojo funciona como siempre.

Solo se usa en la **app instalable** (GitHub Pages). Dentro de Claude no se pide login: ahí ya
identifica a cada persona su cuenta de Claude.

## Pasos (una sola vez)

1. Entra en <https://supabase.com> y crea una cuenta gratis (puedes usar «Continue with GitHub»).
2. **New project**: nombre `dojo-de-codigo`, región **South America (São Paulo)** y una contraseña
   para la base de datos (guárdala tú; el Dojo no la necesita). Espera un par de minutos.
3. **SQL Editor → New query**: pega todo `supabase/esquema.sql` y pulsa **Run**. Debe decir «Success».
4. **Authentication → Sign In / Providers → Email**: desactiva **Confirm email**. El correo gratuito
   de Supabase solo puede escribir a los miembros del proyecto, así que tus compañeros no recibirían
   el correo de confirmación. (Si algún día configuras un correo propio gratis, por ejemplo Brevo,
   se puede volver a activar, y también «olvidé mi contraseña».)
5. **Authentication → URL Configuration → Site URL**: `https://andyyepez018-gif.github.io/dojo-de-codigo/`
6. **Project Settings → API** (o **Data API**): copia la **Project URL** (`https://xxxx.supabase.co`)
   y la clave **anon / public**. Esas dos se ponen en `CONFIG` dentro de `cuenta.js`.
   **Nunca** compartas ni pongas en la app la clave `service_role`: esa sí es secreta.

## Seguridad

- Las contraseñas las guarda Supabase cifradas; el Dojo nunca las guarda.
- Las reglas de `esquema.sql` (Row Level Security) hacen que cada aprendiz solo pueda leer y cambiar
  su propio perfil y su propio progreso. La clave «anon» es pública a propósito.
- Cada aprendiz puede borrar su cuenta y todos sus datos desde Plan → «Tu cuenta».
- El registro pide aceptar el aviso de tratamiento de datos (Ley 1581 de 2012).

## Ver los registrados

Supabase → **Table Editor → perfiles**: nombre, ficha y correo de cada aprendiz.

## Panel del instructor y compañeros de ficha (versión 2.2)

Esto lo ejecuta **Andy**, una sola vez. Mientras no se ejecute, la app funciona igual: simplemente no
muestra «Tu ficha» ni el panel.

### 1. Ejecutar el SQL nuevo

1. Supabase → **SQL Editor → New query**.
2. Pega **todo** `supabase/esquema.sql` (se puede ejecutar de nuevo sin romper nada) y pulsa **Run**.
   Debe decir «Success».
3. Qué cambia: `perfiles` gana la columna **rol** (`aprendiz` por defecto o `instructor`), y nacen las
   tablas `codigos_instructor` e `instructor_fichas` y las funciones `crear_codigo_instructor`,
   `canjear_codigo_instructor`, `panel_instructor` y `mis_companeros`.
4. Nadie puede cambiarse el rol desde la app. Ni los instructores ven correos ni proyectos.
5. Después escribe «SQL ejecutado» en `MENSAJES.md`.

### 2. Dar acceso a un instructor (cada vez que haga falta)

1. En el **SQL Editor** ejecuta, con la(s) ficha(s) que verá esa persona:

   ```sql
   select public.crear_codigo_instructor(array['2834567']);
   ```

   Para varias fichas: `array['2834567','2834568']`. Devuelve un código de 12 letras y números.
2. Entrégaselo al instructor. Él crea su cuenta en el Dojo como cualquier aprendiz, va a **Plan →
   «¿Eres instructor?»**, escribe el código y pulsa «Usar código».
3. El código **sirve una sola vez**. Después la cuenta queda como instructor y aparece «Panel del instructor».

### 3. Ver quién es quién

**Table Editor → perfiles → columna `rol`**. Códigos y si ya se usaron: **codigos_instructor**
(`usado_por` y `usado_en`). Para quitar a un instructor:
`update public.perfiles set rol = 'aprendiz' where correo = 'correo@ejemplo.com';`
