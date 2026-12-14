-- v234: a receita completa (recipes.info). Banco descartável, nenhum dado de produção.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(9);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a234-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','ana234@teste.invalid'),
  ('00000000-0000-4000-a234-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','bia234@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;
create temp table ids (nome text primary key, id uuid, txt text);
grant all on ids to authenticated;

select pg_temp.entrar('00000000-0000-4000-a234-000000000001');
insert into ids (nome, id) select 'casa', (public.create_household('Casa', 'Ana')).id;
reset role;
insert into ids (nome, txt) select 'codigo', invite_code from households where id = (select id from ids where nome = 'casa');
select pg_temp.entrar('00000000-0000-4000-a234-000000000002');
select public.join_household((select txt from ids where nome = 'codigo'), 'Bia');

select pg_temp.entrar('00000000-0000-4000-a234-000000000001');
select lives_ok($$insert into recipes (id, household_id, title, items) values ('23400000-0000-4000-a234-000000000001', my_household(), 'Lasanha', array['500 g de massa'])$$, 'a receita de antes nasce com info vazio');
select is((select info from recipes where id = '23400000-0000-4000-a234-000000000001'), '{}'::jsonb, 'info começa como {}');
select lives_ok($$update recipes set info = '{"cat":["massa"],"dif":2,"foto":"https://exemplo.com/l.jpg","ing":[{"id":"a1","l":"500 g de massa","nota":"grano duro"}],"pas":[{"id":"p1","t":"Asse","min":40,"temp":"200 °C"}]}'
  where id = '23400000-0000-4000-a234-000000000001'$$, 'guarda categorias, dificuldade, foto por link e o detalhe de ingrediente e passo');
select throws_ok($$update recipes set info = '{"foto":"http://exemplo.com/l.jpg"}' where id = '23400000-0000-4000-a234-000000000001'$$, '23514', null, 'foto só por https');
select throws_ok($$update recipes set info = '{"cat":["a","b","c","d","e","f","g","h","i"]}' where id = '23400000-0000-4000-a234-000000000001'$$, '23514', null, 'até 8 categorias');
select throws_ok($$update recipes set info = '"texto"' where id = '23400000-0000-4000-a234-000000000001'$$, '23514', null, 'info é sempre um objeto');
select throws_ok($$update recipes set info = jsonb_build_object('notas', repeat('x', 20001)) where id = '23400000-0000-4000-a234-000000000001'$$, '23514', null, 'até 20 mil bytes');

-- Bia, da mesma casa, marca a favorita dela (a receita é da casa)
select pg_temp.entrar('00000000-0000-4000-a234-000000000002');
select lives_ok($$update recipes set info = info || '{"fav":["00000000-0000-4000-a234-000000000002"]}' where id = '23400000-0000-4000-a234-000000000001'$$, 'quem mora na casa marca a favorita');
reset role;
select is((select info->'fav'->>0 from recipes where id = '23400000-0000-4000-a234-000000000001'), '00000000-0000-4000-a234-000000000002', 'a favorita ficou guardada');

select * from finish();
rollback;
