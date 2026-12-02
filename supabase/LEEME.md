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

## Panel del instructor y compañeros de ficha (diciembre de 2026)

Con esto, cada aprendiz ve a los compañeros de su ficha y el instructor ve el avance de los aprendices de sus
fichas. **Mientras no hagas el paso 1, la app funciona como antes y no muestra nada de esto.**

### 1. Ejecutar el SQL nuevo (una sola vez)

1. Supabase → tu proyecto → **SQL Editor → New query**.
2. Pega **todo** `supabase/esquema.sql` (el archivo entero, no solo el final) y pulsa **Run**. Debe decir
   «Success». Se puede ejecutar más de una vez sin romper nada: no borra cuentas ni progreso.
3. Escribe en `MENSAJES.md` «SQL ejecutado» para que Claude publique el panel.

Qué crea:

- En `perfiles`, la columna **`rol`**: `aprendiz` (todos) o `instructor`. Nadie puede cambiar su propio rol desde
  la app: solo un código de instructor.
- **`resumenes`**: el resumen del avance que la app de cada aprendiz sube al guardar. Tiene dos partes:
  - `companeros`: nombre, niveles por lenguaje, insignias, Inglés y Habla. Es lo único que ven sus compañeros.
  - `instructor`: foto pequeña, racha, último día que practicó, temas y exámenes. Solo lo ve el instructor de
    su ficha.

  Nunca lleva el correo ni los proyectos del laboratorio.
- **`fichas_instructor`**: las fichas de cada instructor (máximo 30).
- **`codigos_instructor`**: los códigos de un solo uso. Desde la app nadie puede leerlos.

### 2. Dar de alta a un instructor

1. El instructor crea su cuenta en la app como cualquier aprendiz, con el número de **su** ficha.
2. Tú generas un código en el **SQL Editor**:

   ```sql
   select public.generar_codigo_instructor();
   ```

   Sale algo como `9F3A-12B7-C0DE`. Cada vez que lo ejecutas sale uno nuevo. Solo funciona desde el SQL
   Editor: la app no puede generar códigos.
3. Pásale el código al instructor por un canal privado (por ejemplo, WhatsApp a él solo).
4. El instructor entra en la app → **Plan → Tu cuenta → «¿Eres instructor? Usa tu código»**, lo escribe y
   pulsa «Usar el código». Su cuenta pasa a instructor, el código queda gastado y su ficha aparece en su panel.
   Desde el panel puede añadir más fichas.

### 3. Consultas útiles (en el SQL Editor)

Quién es instructor y quién aprendiz:

```sql
select nombre, ficha, rol from public.perfiles order by rol desc, ficha, nombre;
```

Los códigos y quién los usó:

```sql
select c.codigo, c.creado, c.usado, p.nombre as usado_por
from public.codigos_instructor c left join public.perfiles p on p.id = c.usado_por
order by c.creado desc;
```

Anular un código que aún no se usó (cambia el código por el tuyo, sin guiones):

```sql
delete from public.codigos_instructor where codigo = '9F3A12B7C0DE' and usado is null;
```

Quitarle el rol de instructor a alguien (cambia el nombre):

```sql
update public.perfiles set rol = 'aprendiz' where nombre = 'Nombre del instructor';
```

En cuanto deja de ser instructor, deja de ver las fichas.

### Seguridad del panel

- Cada aprendiz solo puede escribir su propio resumen.
- Los compañeros y el instructor no leen las tablas: usan funciones de la base de datos que comprueban la
  ficha y el rol en cada consulta.
  - `companeros_de_mi_ficha()`: los aprendices de **tu misma ficha**, solo la parte `companeros`.
  - `mis_fichas()` y `aprendices_de_ficha(numero)`: solo para instructores, y solo de **sus** fichas.
- Ninguna de esas funciones devuelve correos.
