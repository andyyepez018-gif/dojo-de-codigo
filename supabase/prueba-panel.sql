-- Prueba del SQL del panel del instructor (supabase/esquema.sql) en un PostgreSQL local, sin Supabase.
-- No se ejecuta en Supabase: imita lo mínimo de Supabase (el esquema «auth», auth.uid() y los roles «anon» y
-- «authenticated») y comprueba quién puede ver y cambiar qué.
--
-- Uso, desde la raíz del repositorio, en una base de datos VACÍA:
--   createdb prueba_dojo && psql -v ON_ERROR_STOP=1 -q -d prueba_dojo -f supabase/prueba-panel.sql
-- Si algo falla, se detiene con el error. Si todo va bien, termina con «Prueba del panel: todo bien».

-- ── Lo mínimo de Supabase ──
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('prueba.yo', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;

\i supabase/esquema.sql
\i supabase/esquema.sql
-- (dos veces: el esquema se puede ejecutar más de una vez)

-- ── Las cuentas ──
-- Todos escriben la ficha 2834567 al registrarse; Eva no es de esa ficha, solo escribió el número.
insert into auth.users values
  ('00000000-0000-4000-8000-00000000000a', 'ana@correo.com',   '{"nombre":"Ana Torres","ficha":"2834567","acepta_datos":true}'),
  ('00000000-0000-4000-8000-00000000000b', 'beto@correo.com',  '{"nombre":"Beto Díaz","ficha":"2834567","acepta_datos":true}'),
  ('00000000-0000-4000-8000-00000000000c', 'fede@correo.com',  '{"nombre":"Fede Ríos","ficha":"2834567","acepta_datos":true}'),
  ('00000000-0000-4000-8000-00000000000e', 'eva@correo.com',   '{"nombre":"Eva Intrusa","ficha":"2834567","acepta_datos":true}'),
  ('00000000-0000-4000-8000-0000000000f1', 'luis@correo.com',  '{"nombre":"Profe Luis","ficha":"2834567","acepta_datos":true}'),
  ('00000000-0000-4000-8000-0000000000f2', 'otro@correo.com',  '{"nombre":"Profe Otro","ficha":"2834567","acepta_datos":true}');
select set_config('prueba.cod1', public.generar_codigo_instructor(), false);
select set_config('prueba.cod2', public.generar_codigo_instructor(), false);

\set ana  'select set_config(''prueba.yo'', ''00000000-0000-4000-8000-00000000000a'', false);'
\set beto 'select set_config(''prueba.yo'', ''00000000-0000-4000-8000-00000000000b'', false);'
\set fede 'select set_config(''prueba.yo'', ''00000000-0000-4000-8000-00000000000c'', false);'
\set eva  'select set_config(''prueba.yo'', ''00000000-0000-4000-8000-00000000000e'', false);'
\set luis 'select set_config(''prueba.yo'', ''00000000-0000-4000-8000-0000000000f1'', false);'
\set otro 'select set_config(''prueba.yo'', ''00000000-0000-4000-8000-0000000000f2'', false);'
\o /dev/null
set role authenticated;

-- 1. Escribir el número de la ficha al registrarse NO da acceso a nadie
:ana
do $$ begin
  assert (select count(*) from public.companeros_de_mi_ficha()) = 0, 'Ana ve compañeros sin haber entrado con el código';
  assert (select public.mi_panel()) = '{"rol": "aprendiz", "ficha": null}'::jsonb, 'mi_panel de Ana: ' || (select public.mi_panel())::text;
end $$;

-- 2. Un aprendiz no puede leer ni escribir las tablas del panel, ni cambiar su rol, ni crear fichas
do $$ begin
  begin perform 1 from public.fichas; raise exception 'Ana leyó «fichas»'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.ficha_aprendices; raise exception 'Ana leyó «ficha_aprendices»'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.codigos_instructor; raise exception 'Ana leyó los códigos'; exception when insufficient_privilege then null; end;
  begin insert into public.ficha_aprendices (aprendiz, ficha) values (auth.uid(), gen_random_uuid()); raise exception 'Ana se metió en una ficha a mano'; exception when insufficient_privilege then null; end;
  begin update public.perfiles set rol = 'instructor' where id = auth.uid(); raise exception 'Ana se hizo instructora'; exception when insufficient_privilege then null; end;
  begin perform public.crear_ficha('2834567'); raise exception 'Ana creó una ficha'; exception when invalid_parameter_value then null; end;
  begin perform public.generar_codigo_instructor(); raise exception 'Ana generó un código'; exception when insufficient_privilege then null; end;
  begin perform public.mi_rol(); raise exception 'mi_rol se puede llamar desde la app'; exception when insufficient_privilege then null; end;
  assert public.canjear_codigo_instructor('AAAA-BBBB-CCCC') = false, 'un código inventado valió';
  -- puede cambiar su nombre y su ficha (eso no da acceso a nada)
  update public.perfiles set ficha = '9999999' where id = auth.uid();
end $$;

-- 3. Los instructores: el código sirve una sola vez
:luis
do $$ begin
  assert public.canjear_codigo_instructor(lower(current_setting('prueba.cod1'))) = true, 'Luis no pudo canjear su código';
  assert public.canjear_codigo_instructor(current_setting('prueba.cod1')) = true, 'ya es instructor: debe seguir diciendo true';
  assert (select public.mi_panel() ->> 'rol') = 'instructor', 'Luis no quedó como instructor';
  assert (select count(*) from public.mis_fichas()) = 0, 'Luis tiene fichas que no creó';
end $$;
select set_config('prueba.ficha', public.crear_ficha('2834567')::text, false);
select set_config('prueba.codigo', (select codigo from public.mis_fichas()), false);
select set_config('prueba.codigo_instr', (select codigo_instructores from public.mis_fichas()), false);
do $$ begin
  assert current_setting('prueba.codigo') ~ '^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$', 'código de aprendices raro: ' || current_setting('prueba.codigo');
  assert current_setting('prueba.codigo_instr') ~ '^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$', 'código para instructores raro: ' || current_setting('prueba.codigo_instr');
end $$;
:otro
do $$ begin
  assert public.canjear_codigo_instructor(current_setting('prueba.cod1')) = false, 'un código gastado valió otra vez';
  assert public.canjear_codigo_instructor(current_setting('prueba.cod2')) = true, 'el segundo código no valió';
end $$;
select set_config('prueba.ficha_otro', public.crear_ficha('2834567')::text, false);
select set_config('prueba.codigo_otro', (select codigo from public.mis_fichas()), false);
-- Fede entra en la ficha del otro instructor: tiene el mismo número, pero es otro grupo
:fede
do $$ begin assert public.unirme_a_ficha(current_setting('prueba.codigo_otro')) = '2834567', 'Fede no pudo entrar'; end $$;

-- 4. Los aprendices entran en la ficha con su código
:ana
do $$ begin assert public.unirme_a_ficha(lower(current_setting('prueba.codigo'))) = '2834567', 'Ana no pudo entrar con el código'; end $$;
:beto
do $$ begin assert public.unirme_a_ficha(replace(current_setting('prueba.codigo'), '-', ' ')) = '2834567', 'Beto no pudo entrar con el código'; end $$;
insert into public.resumenes (id, companeros, instructor) values (auth.uid(), '{"lenguajes":[{"id":"python","nivel":3}]}', '{"racha":4}');
:ana
do $$ begin
  assert (select array_agg(nombre) from public.companeros_de_mi_ficha()) = array['Beto Díaz'], 'Ana debía ver solo a Beto (ni a Eva ni a Fede, de otro grupo con el mismo número)';
  assert (select resumen -> 'lenguajes' -> 0 ->> 'nivel' from public.companeros_de_mi_ficha()) = '3', 'el resumen de Beto no llega';
  assert (select public.mi_panel() ->> 'ficha') = '2834567', 'mi_panel de Ana no dice su ficha';
  -- Ana no puede escribir el resumen de Beto ni leerlo directamente
  begin insert into public.resumenes (id) values ('00000000-0000-4000-8000-00000000000b'); raise exception 'Ana escribió el resumen de Beto'; exception when insufficient_privilege then null; end;
  assert (select count(*) from public.resumenes) = 0, 'Ana lee resúmenes ajenos directamente';
  -- y no ve los datos del instructor
  assert (select count(*) from public.aprendices_de_ficha(current_setting('prueba.ficha')::uuid)) = 0, 'Ana ve el panel del instructor';
end $$;
:eva
do $$ begin
  assert (select count(*) from public.companeros_de_mi_ficha()) = 0, 'Eva ve a la ficha solo por escribir su número';
  assert public.unirme_a_ficha('ZZZZ-ZZZZ') is null, 'un código de ficha inventado valió';
  -- un aprendiz con el código para instructores no consigue nada
  begin perform public.compartir_ficha(current_setting('prueba.codigo_instr')); raise exception 'Eva usó el código para instructores'; exception when invalid_parameter_value then null; end;
  assert public.unirme_a_ficha(current_setting('prueba.codigo_instr')) is null, 'el código para instructores sirvió como código de aprendiz';
  assert (select count(*) from public.companeros_de_mi_ficha()) = 0, 'Eva entró en la ficha con el código para instructores';
end $$;

-- 5. Cada instructor ve solo sus fichas
:luis
do $$ declare r record; begin
  assert (select array_agg(nombre order by nombre) from public.aprendices_de_ficha(current_setting('prueba.ficha')::uuid)) = array['Ana Torres', 'Beto Díaz'], 'Luis no ve a Ana y a Beto';
  select * into r from public.aprendices_de_ficha(current_setting('prueba.ficha')::uuid) where nombre = 'Beto Díaz';
  assert r.instructor ->> 'racha' = '4', 'Luis no ve la racha de Beto';
  assert (select aprendices from public.mis_fichas()) = 2, 'mis_fichas no cuenta 2 aprendices';
  assert (select count(*) from public.aprendices_de_ficha(current_setting('prueba.ficha_otro')::uuid)) = 0, 'Luis ve la ficha del otro instructor';
end $$;
:otro
do $$ begin
  -- el otro instructor creó una ficha con el MISMO número, pero no ve a los aprendices de la de Luis
  assert (select array_agg(nombre) from public.aprendices_de_ficha(current_setting('prueba.ficha_otro')::uuid)) = array['Fede Ríos'], 'el otro instructor debía ver solo a Fede (no a quien escribió el mismo número)';
  assert (select count(*) from public.aprendices_de_ficha(current_setting('prueba.ficha')::uuid)) = 0, 'el otro instructor ve la ficha de Luis';
  begin perform public.nuevo_codigo_ficha(current_setting('prueba.ficha')::uuid); raise exception 'cambió el código de una ficha ajena'; exception when invalid_parameter_value then null; end;
  begin perform public.sacar_de_ficha(current_setting('prueba.ficha')::uuid, '00000000-0000-4000-8000-00000000000a'); raise exception 'sacó a alguien de una ficha ajena'; exception when invalid_parameter_value then null; end;
  begin perform public.nuevo_codigo_instructores(current_setting('prueba.ficha')::uuid); raise exception 'cambió el código para instructores de una ficha ajena'; exception when invalid_parameter_value then null; end;
end $$;

-- 6. Cambiar el código y sacar a alguien
:luis
select set_config('prueba.codigo_viejo', current_setting('prueba.codigo'), false);
select set_config('prueba.codigo', public.nuevo_codigo_ficha(current_setting('prueba.ficha')::uuid), false);
do $$ begin
  assert current_setting('prueba.codigo') <> current_setting('prueba.codigo_viejo'), 'el código no cambió';
  perform public.sacar_de_ficha(current_setting('prueba.ficha')::uuid, '00000000-0000-4000-8000-00000000000b');
  assert (select array_agg(nombre) from public.aprendices_de_ficha(current_setting('prueba.ficha')::uuid)) = array['Ana Torres'], 'Beto sigue en la ficha';
end $$;
:eva
do $$ begin assert public.unirme_a_ficha(current_setting('prueba.codigo_viejo')) is null, 'el código viejo sigue valiendo'; end $$;
:beto
do $$ begin assert (select count(*) from public.companeros_de_mi_ficha()) = 0, 'Beto, fuera de la ficha, sigue viendo compañeros'; end $$;

-- 7. Otro instructor comparte la ficha con el código para instructores (el de los aprendices no le sirve);
--    al irse los dos, la ficha desaparece
:otro
do $$ begin
  -- un instructor con el código de los aprendices no consigue nada
  begin perform public.unirme_a_ficha(current_setting('prueba.codigo')); raise exception 'un instructor entró con el código de los aprendices'; exception when invalid_parameter_value then null; end;
  assert public.compartir_ficha(current_setting('prueba.codigo')) is null, 'el código de los aprendices sirvió para compartir la ficha';
  assert (select count(*) from public.aprendices_de_ficha(current_setting('prueba.ficha')::uuid)) = 0, 'con el código de los aprendices, el otro instructor ve la ficha';
  assert (select count(*) from public.mis_fichas() where id = current_setting('prueba.ficha')::uuid) = 0, 'con el código de los aprendices, la ficha sale en mis_fichas';
end $$;
-- Luis cambia el código para instructores: el viejo deja de servir
:luis
select set_config('prueba.codigo_instr_viejo', current_setting('prueba.codigo_instr'), false);
select set_config('prueba.codigo_instr', public.nuevo_codigo_instructores(current_setting('prueba.ficha')::uuid), false);
do $$ begin
  assert current_setting('prueba.codigo_instr') <> current_setting('prueba.codigo_instr_viejo'), 'el código para instructores no cambió';
  assert (select codigo_instructores from public.mis_fichas() where id = current_setting('prueba.ficha')::uuid) = current_setting('prueba.codigo_instr'), 'mis_fichas no da el código nuevo';
  assert (select codigo from public.mis_fichas() where id = current_setting('prueba.ficha')::uuid) = current_setting('prueba.codigo'), 'cambiar el de instructores cambió el de aprendices';
end $$;
:otro
do $$ begin
  assert public.compartir_ficha(current_setting('prueba.codigo_instr_viejo')) is null, 'el código para instructores viejo sigue valiendo';
  assert public.compartir_ficha(lower(current_setting('prueba.codigo_instr'))) = '2834567', 'el otro instructor no pudo compartir la ficha';
  assert (select array_agg(nombre) from public.aprendices_de_ficha(current_setting('prueba.ficha')::uuid)) = array['Ana Torres'], 'el instructor que comparte no ve a Ana';
  assert (select count(*) from public.companeros_de_mi_ficha()) = 0, 'un instructor sale como compañero';
end $$;
:ana
do $$ begin assert (select count(*) from public.companeros_de_mi_ficha()) = 0, 'los instructores salen entre los compañeros de Ana'; end $$;
:luis
do $$ begin perform public.dejar_ficha(current_setting('prueba.ficha')::uuid); assert (select count(*) from public.mis_fichas()) = 0, 'Luis sigue con la ficha'; end $$;
:otro
do $$ begin
  assert (select count(*) from public.aprendices_de_ficha(current_setting('prueba.ficha')::uuid)) = 1, 'al irse Luis, el otro instructor perdió la ficha';
  perform public.dejar_ficha(current_setting('prueba.ficha')::uuid);
end $$;
:ana
do $$ begin assert (select public.mi_panel() ->> 'ficha') is null, 'la ficha sin instructores sigue existiendo'; end $$;

-- 8. Un aprendiz que pasa a instructor sale de su ficha
reset role;
select set_config('prueba.cod3', public.generar_codigo_instructor(), false);
set role authenticated;
:beto
do $$ begin
  assert public.unirme_a_ficha(current_setting('prueba.codigo_otro')) = '2834567', 'Beto no entró en la ficha del otro instructor';
  assert public.canjear_codigo_instructor(current_setting('prueba.cod3')) = true, 'Beto no pudo canjear';
  assert (select public.mi_panel() ->> 'ficha') is null, 'Beto, ya instructor, sigue como aprendiz de una ficha';
  -- con el rol de instructor y solo el código de aprendiz de esa ficha, no ve nada de ella
  begin perform public.unirme_a_ficha(current_setting('prueba.codigo_otro')); raise exception 'Beto, instructor, usó el código de aprendiz'; exception when invalid_parameter_value then null; end;
  assert public.compartir_ficha(current_setting('prueba.codigo_otro')) is null, 'el código de aprendiz le sirvió a Beto para compartir la ficha';
  assert (select count(*) from public.mis_fichas()) = 0, 'Beto tiene fichas sin el código para instructores';
  assert (select count(*) from public.aprendices_de_ficha(current_setting('prueba.ficha_otro')::uuid)) = 0, 'Beto ve a los aprendices de la ficha';
  begin perform public.sacar_de_ficha(current_setting('prueba.ficha_otro')::uuid, '00000000-0000-4000-8000-00000000000c'); raise exception 'Beto sacó a Fede'; exception when invalid_parameter_value then null; end;
  begin perform public.nuevo_codigo_ficha(current_setting('prueba.ficha_otro')::uuid); raise exception 'Beto cambió el código'; exception when invalid_parameter_value then null; end;
end $$;

-- 9. Sin cuenta (anon) no se llama a nada
reset role;
set role anon;
do $$ begin
  begin perform public.mi_panel(); raise exception 'anon llamó a mi_panel'; exception when insufficient_privilege then null; end;
  begin perform public.unirme_a_ficha('ABCD-EFGH'); raise exception 'anon llamó a unirme_a_ficha'; exception when insufficient_privilege then null; end;
  begin perform public.compartir_ficha('ABCDE-FGHJK'); raise exception 'anon llamó a compartir_ficha'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.resumenes; raise exception 'anon leyó resúmenes'; exception when insufficient_privilege then null; end;
end $$;
reset role;
\o
select 'Prueba del panel: todo bien' as resultado;
