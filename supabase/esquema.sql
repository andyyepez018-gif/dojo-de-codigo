-- Dojo de código · base de datos en Supabase (plan gratuito)
-- Cómo usarlo: Supabase → tu proyecto → SQL Editor → New query → pega todo esto → Run.
-- Se puede ejecutar más de una vez sin romper nada.
--
-- Qué crea:
--   perfiles  → nombre, ficha del SENA y correo de cada aprendiz (uno por cuenta)
--   progreso  → el progreso completo del Dojo de cada aprendiz (puntos, rango, retos, inglés…)
--   proyectos → los proyectos del laboratorio de cada aprendiz
--   resumenes, fichas_instructor y codigos_instructor → el panel del instructor y los compañeros de ficha
-- Seguridad: cada persona SOLO puede leer y cambiar sus propias filas (Row Level Security). Lo único que se ve
-- de otros es el resumen del avance: los compañeros de la misma ficha y el instructor de esa ficha (ver al final).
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
--   · Nadie lee las tablas de otros directamente: solo con las funciones de abajo, que comprueban la ficha y el rol.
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
revoke all on function public.mi_rol() from public, anon;
grant execute on function public.mi_rol() to authenticated;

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

-- ── Las fichas de cada instructor (al canjear el código se añade la suya; desde el panel puede añadir más) ──
create table if not exists public.fichas_instructor (
  instructor uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ficha text not null check (ficha ~ '^[0-9]{4,10}$'),
  creado timestamptz not null default now(),
  primary key (instructor, ficha)
);
alter table public.fichas_instructor enable row level security;
revoke all on public.fichas_instructor from anon;
grant select, insert, delete on public.fichas_instructor to authenticated;
drop policy if exists "fichas propias: ver" on public.fichas_instructor;
drop policy if exists "fichas propias: crear" on public.fichas_instructor;
drop policy if exists "fichas propias: borrar" on public.fichas_instructor;
create policy "fichas propias: ver" on public.fichas_instructor for select to authenticated using ((select auth.uid()) = instructor);
create policy "fichas propias: crear" on public.fichas_instructor for insert to authenticated with check ((select auth.uid()) = instructor and (select public.mi_rol()) = 'instructor');
create policy "fichas propias: borrar" on public.fichas_instructor for delete to authenticated using ((select auth.uid()) = instructor);
-- Máximo 30 fichas por instructor
create or replace function public.limite_fichas() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.fichas_instructor where instructor = new.instructor) >= 30 then
    raise exception 'Máximo 30 fichas por instructor' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists fichas_limite on public.fichas_instructor;
create trigger fichas_limite before insert on public.fichas_instructor for each row execute function public.limite_fichas();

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

-- Canjear un código desde la app: si vale y no se ha usado, la cuenta pasa a instructor, el código queda
-- gastado y la ficha de su perfil queda como su primera ficha. Devuelve true o false.
create or replace function public.canjear_codigo_instructor(clave text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare limpio text := upper(regexp_replace(coalesce(clave, ''), '[^0-9A-Za-z]', '', 'g'));
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  if (select public.mi_rol()) = 'instructor' then return true; end if;   -- ya lo es: no gasta el código
  update public.codigos_instructor c set usado = now(), usado_por = auth.uid()
    where c.codigo = limpio and c.usado is null;
  if not found then return false; end if;
  update public.perfiles set rol = 'instructor' where id = auth.uid();
  insert into public.fichas_instructor (instructor, ficha)
    select p.id, p.ficha from public.perfiles p where p.id = auth.uid()
    on conflict do nothing;
  return true;
end $$;
revoke all on function public.canjear_codigo_instructor(text) from public, anon;
grant execute on function public.canjear_codigo_instructor(text) to authenticated;

-- ── Lo que ve cada uno ──
-- Aprendiz: los compañeros de su misma ficha (sin él), en orden alfabético, solo la parte «companeros».
create or replace function public.companeros_de_mi_ficha() returns table (nombre text, resumen jsonb)
language sql stable security definer set search_path = '' as $$
  select p.nombre, coalesce(r.companeros, '{}'::jsonb)
  from public.perfiles yo
  join public.perfiles p on p.ficha = yo.ficha and p.id <> yo.id and p.rol = 'aprendiz'
  left join public.resumenes r on r.id = p.id
  where yo.id = auth.uid()
  order by p.nombre
  limit 300;
$$;
revoke all on function public.companeros_de_mi_ficha() from public, anon;
grant execute on function public.companeros_de_mi_ficha() to authenticated;

-- Instructor: sus fichas y cuántos aprendices tiene cada una.
create or replace function public.mis_fichas() returns table (ficha text, aprendices bigint)
language sql stable security definer set search_path = '' as $$
  select f.ficha, (select count(*) from public.perfiles p where p.ficha = f.ficha and p.rol = 'aprendiz')
  from public.fichas_instructor f
  where f.instructor = auth.uid() and (select public.mi_rol()) = 'instructor'
  order by f.ficha;
$$;
revoke all on function public.mis_fichas() from public, anon;
grant execute on function public.mis_fichas() to authenticated;

-- Instructor: los aprendices de UNA de sus fichas, con las dos partes del resumen. Nunca el correo.
create or replace function public.aprendices_de_ficha(numero text) returns table (nombre text, companeros jsonb, instructor jsonb, actualizado timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.nombre, coalesce(r.companeros, '{}'::jsonb), coalesce(r.instructor, '{}'::jsonb), r.actualizado
  from public.perfiles p
  left join public.resumenes r on r.id = p.id
  where p.ficha = numero and p.rol = 'aprendiz'
    and (select public.mi_rol()) = 'instructor'
    and exists (select 1 from public.fichas_instructor f where f.instructor = auth.uid() and f.ficha = numero)
  order by p.nombre
  limit 300;
$$;
revoke all on function public.aprendices_de_ficha(text) from public, anon;
grant execute on function public.aprendices_de_ficha(text) to authenticated;
