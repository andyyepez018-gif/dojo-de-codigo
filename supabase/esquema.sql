-- Dojo de código · base de datos en Supabase (plan gratuito)
-- Cómo usarlo: Supabase → tu proyecto → SQL Editor → New query → pega todo esto → Run.
-- Se puede ejecutar más de una vez sin romper nada.
--
-- Qué crea:
--   perfiles  → nombre, ficha del SENA y correo de cada aprendiz (uno por cuenta)
--   progreso  → el progreso completo del Dojo de cada aprendiz (puntos, rango, retos, inglés…)
--   proyectos → los proyectos del laboratorio de cada aprendiz
--   resumenes, fichas, ficha_instructores, ficha_aprendices y codigos_instructor → el panel del instructor y los compañeros de ficha
-- Seguridad: cada persona SOLO puede leer y cambiar sus propias filas (Row Level Security). Lo único que se ve
-- de otros es el resumen del avance: los compañeros de la misma ficha y sus instructores (ver al final).
-- Las contraseñas no están aquí: las guarda Supabase cifradas en su sistema de cuentas.

-- ── Perfiles ──
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (char_length(btrim(nombre)) between 2 and 80),
  ficha text not null check (ficha ~ '^[0-9]{4,10}$'),
  correo text not null,
  acepta_datos boolean not null default false,
  creado timestamptz not null default now()
);

-- ── Progreso (un documento por aprendiz) ──
create table if not exists public.progreso (
  id uuid primary key references auth.users (id) on delete cascade,
  datos jsonb not null default '{}'::jsonb,
  actualizado bigint not null default 0,
  modificado timestamptz not null default now(),
  constraint progreso_tamano check (pg_column_size(datos) < 500000)
);

alter table public.perfiles enable row level security;
alter table public.progreso enable row level security;

-- Permisos exactos para la app (sirve aunque el proyecto NO dé acceso automático a las tablas nuevas):
-- los visitantes sin cuenta (anon) no tocan nada; los que entraron (authenticated) solo lo necesario,
-- y las reglas de abajo (RLS) los limitan a SU fila.
grant usage on schema public to anon, authenticated;
revoke all on public.perfiles, public.progreso from anon;
-- El perfil propio se lee entero, pero solo se pueden cambiar el nombre, la ficha y el aviso de datos: el rol
-- (aprendiz o instructor) lo pone únicamente un código de instructor (más abajo).
revoke update on public.perfiles from authenticated;
grant select on public.perfiles to authenticated;
grant update (nombre, ficha, acepta_datos) on public.perfiles to authenticated;
grant select, insert, update on public.progreso to authenticated;

drop policy if exists "perfil propio: ver" on public.perfiles;
drop policy if exists "perfil propio: cambiar" on public.perfiles;
create policy "perfil propio: ver" on public.perfiles for select to authenticated using ((select auth.uid()) = id);
create policy "perfil propio: cambiar" on public.perfiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "progreso propio: ver" on public.progreso;
drop policy if exists "progreso propio: crear" on public.progreso;
drop policy if exists "progreso propio: cambiar" on public.progreso;
create policy "progreso propio: ver" on public.progreso for select to authenticated using ((select auth.uid()) = id);
create policy "progreso propio: crear" on public.progreso for insert to authenticated with check ((select auth.uid()) = id);
create policy "progreso propio: cambiar" on public.progreso for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- ── Al registrarse, se crea su perfil con lo que escribió (nombre, ficha y si aceptó el aviso de datos) ──
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre, ficha, correo, acepta_datos)
  values (new.id,
          btrim(coalesce(new.raw_user_meta_data ->> 'nombre', '')),
          btrim(coalesce(new.raw_user_meta_data ->> 'ficha', '')),
          new.email,
          coalesce((new.raw_user_meta_data ->> 'acepta_datos')::boolean, false));
  return new;
end $$;
drop trigger if exists al_registrarse on auth.users;
create trigger al_registrarse after insert on auth.users for each row execute function public.crear_perfil();

-- ── «Borrar mi cuenta»: cada aprendiz puede borrar la suya (y con ella su perfil y su progreso) ──
create or replace function public.borrar_mi_cuenta() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;

-- ── Proyectos del laboratorio (versión 2.0): cada proyecto del IDE, para no perderlo al cambiar de aparato ──
-- «borrado» deja una marca para que el borrado llegue también a los otros aparatos del aprendiz.
-- Límite de tamaño por proyecto: 3 MB (los proyectos más grandes se quedan solo en el aparato).
create table if not exists public.proyectos (
  usuario uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  nombre text not null check (char_length(nombre) between 1 and 80),
  datos jsonb not null default '{}'::jsonb,
  modificado bigint not null default 0,
  borrado boolean not null default false,
  actualizado timestamptz not null default now(),
  primary key (usuario, id),
  constraint proyectos_tamano check (pg_column_size(datos) < 3000000)
);
alter table public.proyectos enable row level security;
revoke all on public.proyectos from anon;
grant select, insert, update, delete on public.proyectos to authenticated;
drop policy if exists "proyectos propios: ver" on public.proyectos;
drop policy if exists "proyectos propios: crear" on public.proyectos;
drop policy if exists "proyectos propios: cambiar" on public.proyectos;
drop policy if exists "proyectos propios: borrar" on public.proyectos;
create policy "proyectos propios: ver" on public.proyectos for select to authenticated using ((select auth.uid()) = usuario);
create policy "proyectos propios: crear" on public.proyectos for insert to authenticated with check ((select auth.uid()) = usuario);
create policy "proyectos propios: cambiar" on public.proyectos for update to authenticated using ((select auth.uid()) = usuario) with check ((select auth.uid()) = usuario);
create policy "proyectos propios: borrar" on public.proyectos for delete to authenticated using ((select auth.uid()) = usuario);
-- Máximo 200 proyectos por aprendiz (evita que una cuenta llene la base de datos gratuita)
create or replace function public.limite_proyectos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- En un «upsert» este disparador también salta cuando la fila ya existe (y se va a actualizar): eso no cuenta
  if not exists (select 1 from public.proyectos where usuario = new.usuario and id = new.id)
     and (select count(*) from public.proyectos where usuario = new.usuario and not borrado) >= 200 then
    raise exception 'Máximo 200 proyectos por cuenta' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists proyectos_limite on public.proyectos;
create trigger proyectos_limite before insert on public.proyectos for each row execute function public.limite_proyectos();

-- ══ Panel del instructor y compañeros de ficha (diciembre de 2026) ══
-- Quién ve qué:
--   · Cada aprendiz publica un RESUMEN de su avance (no su progreso completo, ni su correo, ni sus proyectos).
--   · Sus compañeros de la misma ficha ven solo la parte «companeros»: nombre, niveles por lenguaje, insignias,
--     Inglés y Habla. Sin ranking.
--   · El instructor de esa ficha ve además la parte «instructor»: foto, racha, último día que practicó, temas y
--     exámenes.
-- Quién es de qué ficha NO sale del número que cada uno escribe al registrarse (eso lo puede poner cualquiera):
--   · El instructor crea la ficha en su panel y el Dojo le da un CÓDIGO DE FICHA (como K7PM-2QXA).
--   · El aprendiz entra en la ficha escribiendo ese código. Solo así ve a sus compañeros y su instructor lo ve a él.
--   · Otro instructor de la misma ficha la comparte con OTRO código, el «código para instructores» (10 letras y
--     números), que solo ve el instructor en su panel. El código de los aprendices nunca da acceso de instructor.
--   · El instructor puede cambiar cada código (el viejo deja de servir) y sacar a alguien de la ficha.
-- Nadie lee estas tablas directamente: solo con las funciones de abajo, que comprueban la ficha y el rol.
-- Si este bloque aún no se ha ejecutado, la app no muestra nada de esto y sigue funcionando como antes.

-- ── Rol de cada cuenta: aprendiz (todos al registrarse) o instructor (solo con un código de Andy) ──
alter table public.perfiles add column if not exists rol text not null default 'aprendiz';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'perfiles_rol') then
    alter table public.perfiles add constraint perfiles_rol check (rol in ('aprendiz', 'instructor'));
  end if;
end $$;

create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.rol from public.perfiles p where p.id = auth.uid()), 'aprendiz');
$$;
revoke all on function public.mi_rol() from public, anon, authenticated;

-- ── Resumen del avance de cada aprendiz (lo escribe su propia app al guardar el progreso) ──
create table if not exists public.resumenes (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  companeros jsonb not null default '{}'::jsonb,
  instructor jsonb not null default '{}'::jsonb,
  actualizado timestamptz not null default now(),
  constraint resumenes_tamano check (pg_column_size(companeros) + pg_column_size(instructor) < 100000)
);
alter table public.resumenes enable row level security;
revoke all on public.resumenes from anon;
grant select, insert, update on public.resumenes to authenticated;
drop policy if exists "resumen propio: ver" on public.resumenes;
drop policy if exists "resumen propio: crear" on public.resumenes;
drop policy if exists "resumen propio: cambiar" on public.resumenes;
create policy "resumen propio: ver" on public.resumenes for select to authenticated using ((select auth.uid()) = id);
create policy "resumen propio: crear" on public.resumenes for insert to authenticated with check ((select auth.uid()) = id);
create policy "resumen propio: cambiar" on public.resumenes for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Códigos al azar con letras y números que no se confunden (sin I, O, 0 ni 1): 8 para los aprendices de una ficha y
-- 10 para los instructores que la comparten
drop function if exists public.codigo_al_azar();
create or replace function public.codigo_al_azar(largo int) returns text
language plpgsql volatile set search_path = '' as $$
declare
  letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  b bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  i int; r text := '';
begin
  foreach i in array (array[0, 1, 2, 3, 4, 5, 9, 10, 11, 12])[1:least(greatest(largo, 1), 10)] loop   -- bytes al azar del uuid (no los de versión y variante)
    r := r || substr(letras, (get_byte(b, i) % 32) + 1, 1);
  end loop;
  return r;
end $$;
revoke all on function public.codigo_al_azar(int) from public, anon, authenticated;

-- ── Las fichas, sus instructores y sus aprendices ──
-- Desde la app nadie toca estas tablas directamente (ni leer ni escribir): todo pasa por las funciones de abajo.
create table if not exists public.fichas (
  id uuid primary key default gen_random_uuid(),
  numero text not null check (numero ~ '^[0-9]{4,10}$'),
  codigo text not null unique check (codigo ~ '^[A-HJ-NP-Z2-9]{8}$'),
  codigo_instructores text not null unique check (codigo_instructores ~ '^[A-HJ-NP-Z2-9]{10}$'),
  creada timestamptz not null default now()
);
-- (por si la tabla ya existía sin el código para instructores)
alter table public.fichas add column if not exists codigo_instructores text unique check (codigo_instructores ~ '^[A-HJ-NP-Z2-9]{10}$');
update public.fichas set codigo_instructores = public.codigo_al_azar(10) where codigo_instructores is null;
alter table public.fichas alter column codigo_instructores set not null;
create table if not exists public.ficha_instructores (
  ficha uuid not null references public.fichas (id) on delete cascade,
  instructor uuid not null references auth.users (id) on delete cascade,
  primary key (ficha, instructor)
);
create index if not exists ficha_instructores_instructor on public.ficha_instructores (instructor);
-- Cada aprendiz está en una sola ficha a la vez
create table if not exists public.ficha_aprendices (
  aprendiz uuid primary key references auth.users (id) on delete cascade,
  ficha uuid not null references public.fichas (id) on delete cascade,
  unido timestamptz not null default now()
);
create index if not exists ficha_aprendices_ficha on public.ficha_aprendices (ficha);
alter table public.fichas enable row level security;
alter table public.ficha_instructores enable row level security;
alter table public.ficha_aprendices enable row level security;
revoke all on public.fichas, public.ficha_instructores, public.ficha_aprendices from anon, authenticated;

-- ¿Es instructor de esa ficha la cuenta que pregunta?
create or replace function public.instruyo(cual uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.mi_rol() = 'instructor'
     and exists (select 1 from public.ficha_instructores i where i.ficha = cual and i.instructor = auth.uid());
$$;
revoke all on function public.instruyo(uuid) from public, anon, authenticated;

-- ── Códigos de instructor: los genera solo Andy (SQL Editor) y cada uno sirve una vez ──
-- Nadie los puede leer desde la app: la tabla no tiene permisos para «anon» ni «authenticated».
create table if not exists public.codigos_instructor (
  codigo text primary key check (codigo ~ '^[0-9A-F]{12}$'),
  creado timestamptz not null default now(),
  usado timestamptz,
  usado_por uuid references auth.users (id) on delete set null
);
alter table public.codigos_instructor enable row level security;
revoke all on public.codigos_instructor from anon, authenticated;

-- Genera un código nuevo y lo devuelve como XXXX-XXXX-XXXX. Uso (solo en el SQL Editor):
--   select public.generar_codigo_instructor();
create or replace function public.generar_codigo_instructor() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare c text;
begin
  c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  insert into public.codigos_instructor (codigo) values (c);
  return substr(c, 1, 4) || '-' || substr(c, 5, 4) || '-' || substr(c, 9, 4);
end $$;
revoke all on function public.generar_codigo_instructor() from public, anon, authenticated;

-- Canjear un código de instructor desde la app: si vale y no se ha usado, la cuenta pasa a instructor y el
-- código queda gastado. Si estaba en una ficha como aprendiz, sale de ella. Devuelve true o false.
create or replace function public.canjear_codigo_instructor(clave text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare limpio text := upper(regexp_replace(coalesce(clave, ''), '[^0-9A-Za-z]', '', 'g'));
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  if public.mi_rol() = 'instructor' then return true; end if;   -- ya lo es: no gasta el código
  update public.codigos_instructor c set usado = now(), usado_por = auth.uid()
    where c.codigo = limpio and c.usado is null;
  if not found then return false; end if;
  update public.perfiles set rol = 'instructor' where id = auth.uid();
  delete from public.ficha_aprendices where aprendiz = auth.uid();
  return true;
end $$;
revoke all on function public.canjear_codigo_instructor(text) from public, anon;
grant execute on function public.canjear_codigo_instructor(text) to authenticated;

-- ── Lo que usa la app ──
-- Al entrar: el rol de la cuenta y, si es aprendiz, el número de la ficha en la que está (o null).
create or replace function public.mi_panel() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('rol', public.mi_rol(),
    'ficha', (select f.numero from public.ficha_aprendices a join public.fichas f on f.id = a.ficha where a.aprendiz = auth.uid()));
$$;
revoke all on function public.mi_panel() from public, anon;
grant execute on function public.mi_panel() to authenticated;

-- Instructor: crea una ficha nueva (con su código) y queda como su instructor. Devuelve su id.
create or replace function public.crear_ficha(num text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare n text := btrim(coalesce(num, '')); nueva uuid;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  if public.mi_rol() <> 'instructor' then raise exception 'Solo los instructores crean fichas.' using errcode = '22023'; end if;
  if n !~ '^[0-9]{4,10}$' then raise exception 'La ficha son solo números (entre 4 y 10 cifras).' using errcode = '22023'; end if;
  if (select count(*) from public.ficha_instructores i where i.instructor = auth.uid()) >= 30 then
    raise exception 'Máximo 30 fichas por instructor.' using errcode = 'P0001';
  end if;
  loop
    begin
      insert into public.fichas (numero, codigo, codigo_instructores) values (n, public.codigo_al_azar(8), public.codigo_al_azar(10)) returning id into nueva;
      exit;
    exception when unique_violation then null;   -- el código ya existía: se prueba otro
    end;
  end loop;
  insert into public.ficha_instructores (ficha, instructor) values (nueva, auth.uid());
  return nueva;
end $$;
revoke all on function public.crear_ficha(text) from public, anon;
grant execute on function public.crear_ficha(text) to authenticated;

-- Aprendiz: con el código de la ficha entra en ella (y sale de la que tuviera). Devuelve el número de la ficha, o
-- null si el código no existe. Un instructor no puede usarlo: el código de los aprendices no da acceso de instructor.
create or replace function public.unirme_a_ficha(clave text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare limpio text := upper(regexp_replace(coalesce(clave, ''), '[^0-9A-Za-z]', '', 'g')); cual uuid; n text;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  if public.mi_rol() = 'instructor' then
    raise exception 'Ese es el código para los aprendices. Para compartir la ficha, usa el código para instructores.' using errcode = '22023';
  end if;
  select f.id, f.numero into cual, n from public.fichas f where f.codigo = limpio;
  if cual is null then return null; end if;
  insert into public.ficha_aprendices (aprendiz, ficha) values (auth.uid(), cual)
    on conflict (aprendiz) do update set ficha = excluded.ficha, unido = now();
  update public.perfiles set ficha = n where id = auth.uid();
  return n;
end $$;
revoke all on function public.unirme_a_ficha(text) from public, anon;
grant execute on function public.unirme_a_ficha(text) to authenticated;

-- Instructor: con el código para instructores de una ficha, la comparte con quien la creó. Devuelve el número de la
-- ficha, o null si el código no existe.
create or replace function public.compartir_ficha(clave text) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare limpio text := upper(regexp_replace(coalesce(clave, ''), '[^0-9A-Za-z]', '', 'g')); cual uuid; n text;
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  if public.mi_rol() <> 'instructor' then raise exception 'Solo los instructores comparten fichas.' using errcode = '22023'; end if;
  select f.id, f.numero into cual, n from public.fichas f where f.codigo_instructores = limpio;
  if cual is null then return null; end if;
  if not exists (select 1 from public.ficha_instructores i where i.ficha = cual and i.instructor = auth.uid())
     and (select count(*) from public.ficha_instructores i where i.instructor = auth.uid()) >= 30 then
    raise exception 'Máximo 30 fichas por instructor.' using errcode = 'P0001';
  end if;
  insert into public.ficha_instructores (ficha, instructor) values (cual, auth.uid()) on conflict do nothing;
  return n;
end $$;
revoke all on function public.compartir_ficha(text) from public, anon;
grant execute on function public.compartir_ficha(text) to authenticated;

-- Aprendiz: salir de su ficha
create or replace function public.salir_de_mi_ficha() returns void
language sql volatile security definer set search_path = '' as $$
  delete from public.ficha_aprendices where aprendiz = auth.uid();
$$;
revoke all on function public.salir_de_mi_ficha() from public, anon;
grant execute on function public.salir_de_mi_ficha() to authenticated;

-- Aprendiz: los compañeros de su ficha (sin él), en orden alfabético, solo la parte «companeros».
create or replace function public.companeros_de_mi_ficha() returns table (nombre text, resumen jsonb)
language sql stable security definer set search_path = '' as $$
  select p.nombre, coalesce(r.companeros, '{}'::jsonb)
  from public.ficha_aprendices yo
  join public.ficha_aprendices o on o.ficha = yo.ficha and o.aprendiz <> yo.aprendiz
  join public.perfiles p on p.id = o.aprendiz and p.rol = 'aprendiz'
  left join public.resumenes r on r.id = o.aprendiz
  where yo.aprendiz = auth.uid() and public.mi_rol() = 'aprendiz'
  order by p.nombre
  limit 300;
$$;
revoke all on function public.companeros_de_mi_ficha() from public, anon;
grant execute on function public.companeros_de_mi_ficha() to authenticated;

-- Instructor: sus fichas, con el código para sus aprendices, el código para otros instructores y cuántos aprendices
-- hay en cada una.
drop function if exists public.mis_fichas();
create or replace function public.mis_fichas() returns table (id uuid, numero text, codigo text, codigo_instructores text, aprendices bigint)
language sql stable security definer set search_path = '' as $$
  select f.id, f.numero, substr(f.codigo, 1, 4) || '-' || substr(f.codigo, 5, 4),
         substr(f.codigo_instructores, 1, 5) || '-' || substr(f.codigo_instructores, 6, 5),
         (select count(*) from public.ficha_aprendices a join public.perfiles p on p.id = a.aprendiz and p.rol = 'aprendiz' where a.ficha = f.id)
  from public.ficha_instructores i
  join public.fichas f on f.id = i.ficha
  where i.instructor = auth.uid() and public.mi_rol() = 'instructor'
  order by f.numero, f.creada;
$$;
revoke all on function public.mis_fichas() from public, anon;
grant execute on function public.mis_fichas() to authenticated;

-- Instructor: los aprendices de UNA de sus fichas, con las dos partes del resumen. Nunca el correo.
create or replace function public.aprendices_de_ficha(cual uuid) returns table (id uuid, nombre text, companeros jsonb, instructor jsonb, actualizado timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nombre, coalesce(r.companeros, '{}'::jsonb), coalesce(r.instructor, '{}'::jsonb), r.actualizado
  from public.ficha_aprendices a
  join public.perfiles p on p.id = a.aprendiz and p.rol = 'aprendiz'
  left join public.resumenes r on r.id = a.aprendiz
  where a.ficha = cual and public.instruyo(cual)
  order by p.nombre
  limit 300;
$$;
revoke all on function public.aprendices_de_ficha(uuid) from public, anon;
grant execute on function public.aprendices_de_ficha(uuid) to authenticated;

-- Instructor: cambia el código de una de sus fichas (el viejo deja de servir; quien ya entró sigue dentro).
create or replace function public.nuevo_codigo_ficha(cual uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare c text;
begin
  if not public.instruyo(cual) then raise exception 'No es una de tus fichas.' using errcode = '22023'; end if;
  loop
    begin
      update public.fichas set codigo = public.codigo_al_azar(8) where id = cual returning codigo into c;
      exit;
    exception when unique_violation then null;
    end;
  end loop;
  return substr(c, 1, 4) || '-' || substr(c, 5, 4);
end $$;
revoke all on function public.nuevo_codigo_ficha(uuid) from public, anon;
grant execute on function public.nuevo_codigo_ficha(uuid) to authenticated;

-- Instructor: cambia el código para instructores de una de sus fichas (quien ya la comparte, sigue con ella).
create or replace function public.nuevo_codigo_instructores(cual uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare c text;
begin
  if not public.instruyo(cual) then raise exception 'No es una de tus fichas.' using errcode = '22023'; end if;
  loop
    begin
      update public.fichas set codigo_instructores = public.codigo_al_azar(10) where id = cual returning codigo_instructores into c;
      exit;
    exception when unique_violation then null;
    end;
  end loop;
  return substr(c, 1, 5) || '-' || substr(c, 6, 5);
end $$;
revoke all on function public.nuevo_codigo_instructores(uuid) from public, anon;
grant execute on function public.nuevo_codigo_instructores(uuid) to authenticated;

-- Instructor: saca a un aprendiz de una de sus fichas (por ejemplo, si alguien entró con un código que no era suyo).
create or replace function public.sacar_de_ficha(cual uuid, quien uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.instruyo(cual) then raise exception 'No es una de tus fichas.' using errcode = '22023'; end if;
  delete from public.ficha_aprendices where aprendiz = quien and ficha = cual;
end $$;
revoke all on function public.sacar_de_ficha(uuid, uuid) from public, anon;
grant execute on function public.sacar_de_ficha(uuid, uuid) to authenticated;

-- Instructor: deja una ficha. Si no le queda ningún instructor, la ficha se borra (sus aprendices salen de ella).
create or replace function public.dejar_ficha(cual uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  delete from public.ficha_instructores where ficha = cual and instructor = auth.uid();
  if found and not exists (select 1 from public.ficha_instructores i where i.ficha = cual) then
    delete from public.fichas where id = cual;
  end if;
end $$;
revoke all on function public.dejar_ficha(uuid) from public, anon;
grant execute on function public.dejar_ficha(uuid) to authenticated;
