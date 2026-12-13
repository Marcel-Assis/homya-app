-- v228: cardápio da semana (recipes e meals). Banco descartável, nenhum dado de produção.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(12);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a228-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','ana@teste.invalid'),
  ('00000000-0000-4000-a228-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','bia@teste.invalid'),
  ('00000000-0000-4000-a228-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','caio@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;
create temp table ids (nome text primary key, id uuid, txt text);
grant all on ids to authenticated;

-- Ana cria a casa A, Bia entra nela; Caio tem a casa C
select pg_temp.entrar('00000000-0000-4000-a228-000000000001');
insert into ids (nome, id) select 'casaA', (public.create_household('Casa A', 'Ana')).id;
reset role;
insert into ids (nome, txt) select 'codigoA', invite_code from households where id = (select id from ids where nome = 'casaA');
select pg_temp.entrar('00000000-0000-4000-a228-000000000002');
select public.join_household((select txt from ids where nome = 'codigoA'), 'Bia');
select pg_temp.entrar('00000000-0000-4000-a228-000000000003');
insert into ids (nome, id) select 'casaC', (public.create_household('Casa C', 'Caio')).id;

-- Ana salva uma receita da casa e uma só dela
select pg_temp.entrar('00000000-0000-4000-a228-000000000001');
select lives_ok($$insert into recipes (id, household_id, title, items, servings, kcal)
  values ('22800000-0000-4000-a228-000000000001', my_household(), 'Strogonoff de frango', array['600 g de peito de frango', '1 creme de leite'], 4, 520)$$,
  'salva a receita da casa');
select lives_ok($$insert into recipes (id, household_id, title, private)
  values ('22800000-0000-4000-a228-000000000002', my_household(), 'Bolo da vó', true)$$, 'salva a receita só dela');
select throws_ok($$insert into recipes (household_id, title, items) values (my_household(), 'Grande', array_fill('x'::text, array[41]))$$,
  '23514', null, 'até 40 linhas no que vai');
select lives_ok($$insert into meals (id, household_id, day, title, recipe_id, cook)
  values ('22800000-0000-4000-a228-000000000011', my_household(), current_date, 'Strogonoff de frango', '22800000-0000-4000-a228-000000000001', auth.uid())$$,
  'põe a receita no jantar de hoje');
select throws_ok($$insert into meals (household_id, day, meal, title) values (my_household(), current_date, 'ceia', 'Peru')$$,
  '23514', null, 'só café, almoço, jantar ou lanche');

-- Bia vê a da casa, não a só da Ana; marca que comeram
select pg_temp.entrar('00000000-0000-4000-a228-000000000002');
select is((select count(*)::int from recipes), 1, 'Bia vê só a receita da casa');
select lives_ok($$update meals set eaten = true where id = '22800000-0000-4000-a228-000000000011'$$, 'Bia marca que comeram');
reset role;
select is((select eaten from meals where id = '22800000-0000-4000-a228-000000000011'), true, 'ficou marcado');
select pg_temp.entrar('00000000-0000-4000-a228-000000000002');
update recipes set title = 'Mudou' where id = '22800000-0000-4000-a228-000000000002';
reset role;
select is((select title from recipes where id = '22800000-0000-4000-a228-000000000002'), 'Bolo da vó', 'Bia não muda a só da Ana');

-- Bia não aponta o dia para a receita só da Ana
select pg_temp.entrar('00000000-0000-4000-a228-000000000002');
select throws_ok($$insert into meals (household_id, day, title, recipe_id) values (my_household(), current_date, 'Bolo', '22800000-0000-4000-a228-000000000002')$$,
  '23503', null, 'não usa a receita só de outra pessoa');

-- Caio, de outra casa, não vê nem grava na casa A
select pg_temp.entrar('00000000-0000-4000-a228-000000000003');
select is((select count(*)::int from recipes) + (select count(*)::int from meals), 0, 'outra casa não vê nada');
select throws_ok($$insert into recipes (household_id, title) values ((select id from ids where nome = 'casaA'), 'Invasão')$$,
  '42501', null, 'outra casa não grava');

select * from finish();
rollback;
