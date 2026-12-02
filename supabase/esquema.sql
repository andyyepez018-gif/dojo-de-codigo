-- Dojo de código · base de datos en Supabase (plan gratuito)
-- Cómo usarlo: Supabase → tu proyecto → SQL Editor → New query → pega todo esto → Run.
-- Se puede ejecutar más de una vez sin romper nada.
--
-- Qué crea:
--   perfiles  → nombre, ficha del SENA y correo de cada aprendiz (uno por cuenta)
--   progreso  → el progreso completo del Dojo de cada aprendiz (puntos, rango, retos, inglés…)
-- Seguridad: cada persona SOLO puede leer y cambiar sus propias filas (Row Level Security).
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
grant select, update on public.perfiles to authenticated;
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

-- ═══════════════════════════════════════════════════════════════════════════════════════════════
-- Panel del instructor y compañeros de ficha (versión 2.2). Se puede ejecutar más de una vez.
-- Mientras NO ejecutes esto, la app funciona igual: simplemente no muestra el panel ni la ficha.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════

-- ── Rol de cada cuenta: «aprendiz» (por defecto) o «instructor». Se ve en Table Editor → perfiles → rol ──
alter table public.perfiles add column if not exists rol text not null default 'aprendiz';
alter table public.perfiles drop constraint if exists perfiles_rol_valido;
alter table public.perfiles add constraint perfiles_rol_valido check (rol in ('aprendiz', 'instructor'));
-- Nadie puede cambiarse el rol desde la app: solo se puede cambiar nombre, ficha y aceptación de datos
revoke update on public.perfiles from authenticated;
grant update (nombre, ficha, acepta_datos) on public.perfiles to authenticated;

-- ── Códigos de instructor (de un solo uso). Solo se manejan desde el SQL Editor: la app no los puede leer ──
create table if not exists public.codigos_instructor (
  codigo text primary key check (char_length(codigo) between 8 and 40),
  fichas text[] not null check (cardinality(fichas) > 0),
  creado timestamptz not null default now(),
  usado_por uuid references auth.users (id) on delete set null,
  usado_en timestamptz
);
alter table public.codigos_instructor enable row level security;
revoke all on public.codigos_instructor from anon, authenticated;

-- ── Fichas de cada instructor (se llenan solas al canjear el código) ──
create table if not exists public.instructor_fichas (
  usuario uuid not null references auth.users (id) on delete cascade,
  ficha text not null check (ficha ~ '^[0-9]{4,10}$'),
  primary key (usuario, ficha)
);
alter table public.instructor_fichas enable row level security;
revoke all on public.instructor_fichas from anon;
grant select on public.instructor_fichas to authenticated;
drop policy if exists "fichas propias: ver" on public.instructor_fichas;
create policy "fichas propias: ver" on public.instructor_fichas for select to authenticated using ((select auth.uid()) = usuario);

-- ── Crear un código (SOLO Andy, en el SQL Editor):  select public.crear_codigo_instructor(array['2834567']);
--    Devuelve el código (12 letras y números). Sirve una sola vez y da acceso a las fichas que pongas. ──
create or replace function public.crear_codigo_instructor(p_fichas text[]) returns text
language plpgsql security definer set search_path = '' as $$
declare v_codigo text;
begin
  v_codigo := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  insert into public.codigos_instructor (codigo, fichas) values (v_codigo, p_fichas);
  return v_codigo;
end $$;
revoke all on function public.crear_codigo_instructor(text[]) from public, anon, authenticated;

-- ── Canjear un código (lo hace la persona desde la app, en Plan) ──
create or replace function public.canjear_codigo_instructor(p_codigo text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_fichas text[];
begin
  if auth.uid() is null then raise exception 'sin sesión'; end if;
  update public.codigos_instructor set usado_por = auth.uid(), usado_en = now()
   where codigo = upper(btrim(coalesce(p_codigo, ''))) and usado_en is null
   returning fichas into v_fichas;
  if v_fichas is null then raise exception 'Código no válido o ya usado' using errcode = 'P0001'; end if;
  update public.perfiles set rol = 'instructor' where id = auth.uid();
  insert into public.instructor_fichas (usuario, ficha) select auth.uid(), unnest(v_fichas) on conflict do nothing;
end $$;
revoke all on function public.canjear_codigo_instructor(text) from public, anon;
grant execute on function public.canjear_codigo_instructor(text) to authenticated;

-- ── Lo único del progreso que se comparte: nunca el correo ni los proyectos del laboratorio ──
create or replace function public.resumen_progreso(d jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('perfil', d -> 'perfil', 'niveles', d -> 'niveles', 'dias', d -> 'dias',
    'examenes', d -> 'examenes', 'ingles', d -> 'ingles', 'jerga', d -> 'jerga', 'ejercicios', d -> 'ejercicios',
    'web', d -> 'web', 'puntos', d -> 'puntos', 'logros', d -> 'logros'));
$$;
revoke all on function public.resumen_progreso(jsonb) from public, anon;
grant execute on function public.resumen_progreso(jsonb) to authenticated;

-- ── Panel del instructor: los aprendices de SUS fichas (quien no es instructor recibe un error) ──
create or replace function public.panel_instructor() returns table (id uuid, nombre text, ficha text, datos jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.perfiles where perfiles.id = auth.uid() and rol = 'instructor') then
    raise exception 'No eres instructor' using errcode = '42501';
  end if;
  return query
    select p.id, p.nombre, p.ficha, public.resumen_progreso(coalesce(g.datos, '{}'::jsonb))
      from public.perfiles p
      join public.instructor_fichas f on f.ficha = p.ficha and f.usuario = auth.uid()
      left join public.progreso g on g.id = p.id
     where p.rol = 'aprendiz' and p.acepta_datos
     order by p.ficha, p.nombre;
end $$;
revoke all on function public.panel_instructor() from public, anon;
grant execute on function public.panel_instructor() to authenticated;

-- ── Compañeros: los aprendices de TU ficha (sin ti). Sin correo, sin proyectos ──
create or replace function public.mis_companeros() returns table (id uuid, nombre text, ficha text, datos jsonb)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nombre, p.ficha, public.resumen_progreso(coalesce(g.datos, '{}'::jsonb))
    from public.perfiles p
    left join public.progreso g on g.id = p.id
   where p.ficha = (select y.ficha from public.perfiles y where y.id = auth.uid())
     and p.id <> auth.uid() and p.rol = 'aprendiz' and p.acepta_datos
   order by p.nombre;
$$;
revoke all on function public.mis_companeros() from public, anon;
grant execute on function public.mis_companeros() to authenticated;
