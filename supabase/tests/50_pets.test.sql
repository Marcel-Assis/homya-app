-- v229: os pets da casa (pets, expenses.pet_id, opts.pet nas tarefas). Banco descartável, nenhum dado de produção.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(15);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a229-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','ana@teste.invalid'),
  ('00000000-0000-4000-a229-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','bia@teste.invalid'),
  ('00000000-0000-4000-a229-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','caio@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;
create temp table ids (nome text primary key, id uuid, txt text);
grant all on ids to authenticated;

-- Ana cria a casa A, Bia entra nela; Caio tem a casa C
select pg_temp.entrar('00000000-0000-4000-a229-000000000001');
insert into ids (nome, id) select 'casaA', (public.create_household('Casa A', 'Ana')).id;
reset role;
insert into ids (nome, txt) select 'codigoA', invite_code from households where id = (select id from ids where nome = 'casaA');
select pg_temp.entrar('00000000-0000-4000-a229-000000000002');
select public.join_household((select txt from ids where nome = 'codigoA'), 'Bia');
select pg_temp.entrar('00000000-0000-4000-a229-000000000003');
insert into ids (nome, id) select 'casaC', (public.create_household('Casa C', 'Caio')).id;

-- Ana cadastra a Mel (da casa) e o Thor (só dela)
select pg_temp.entrar('00000000-0000-4000-a229-000000000001');
select lives_ok($$insert into pets (id, household_id, name, kind, weight, food_name, food_days, food_since, food_price)
  values ('22900000-0000-4000-a229-000000000001', my_household(), 'Mel', 'cao', 12, 'Ração da Mel 10 kg', 30, current_date - 26, 129)$$,
  'cadastra a Mel com a ração');
select lives_ok($$insert into pets (id, household_id, name, kind, private) values ('22900000-0000-4000-a229-000000000002', my_household(), 'Thor', 'gato', true)$$,
  'cadastra o Thor só dela');
select throws_ok($$insert into pets (household_id, name, kind) values (my_household(), 'Nemo', 'tubarao')$$, '23514', null, 'só os tipos conhecidos');

-- a vacina de todo ano: um cuidado que se repete a cada 365 dias, com o pet em opts.pet
select lives_ok($$insert into tasks (id, household_id, title, due_date, recurrence_days, created_by, opts)
  values ('22900000-0000-4000-a229-000000000011', my_household(), 'Vacina V10 da Mel', current_date, 365, auth.uid(), '{"pet": {"p": "22900000-0000-4000-a229-000000000001", "k": "vacina"}}')$$,
  'cuidado de todo ano vira tarefa');
select throws_ok($$insert into tasks (household_id, title, due_date, recurrence_days, created_by) values (my_household(), 'Demais', current_date, 400, auth.uid())$$,
  '23514', null, 'repetir vai até 366 dias');
select throws_ok($$insert into tasks (household_id, title, due_date, created_by, opts) values (my_household(), 'Banho', current_date, auth.uid(), '{"pet": {"p": "22900000-0000-4000-a229-000000000001", "k": "tosa"}}')$$,
  '23514', null, 'só os tipos de cuidado conhecidos');
-- feita, a vacina volta daqui a um ano com o pet
select lives_ok($$select public.complete_task('22900000-0000-4000-a229-000000000011')$$, 'marca a vacina feita');
reset role;
select is((select due_date - current_date from tasks where status = 'open' and opts->'pet'->>'p' = '22900000-0000-4000-a229-000000000001'), 365, 'a próxima vacina fica para daqui a um ano, com o pet');

-- o gasto do pet
select pg_temp.entrar('00000000-0000-4000-a229-000000000001');
select lives_ok($$insert into expenses (household_id, user_id, title, amount, category, day, pet_id)
  values (my_household(), auth.uid(), 'Vacina V10 · Mel', 120, '🐶 Pet', current_date, '22900000-0000-4000-a229-000000000001')$$, 'anota o gasto da vacina na Mel');

-- Bia vê a Mel, não o Thor; não aponta gasto nem cuidado para o Thor
select pg_temp.entrar('00000000-0000-4000-a229-000000000002');
select is((select count(*)::int from pets), 1, 'Bia vê só o pet da casa');
select throws_ok($$insert into expenses (household_id, user_id, title, amount, day, pet_id) values (my_household(), auth.uid(), 'Areia', 30, current_date, '22900000-0000-4000-a229-000000000002')$$,
  '23503', null, 'não aponta gasto para o pet só de outra pessoa');

select pg_temp.entrar('00000000-0000-4000-a229-000000000001');
select throws_ok($$update pets set private = true where id = '22900000-0000-4000-a229-000000000001'$$, '23514', null, 'quem vê o pet não muda depois de criado');

-- Caio, de outra casa, não vê nem aponta para a Mel
select pg_temp.entrar('00000000-0000-4000-a229-000000000003');
select is((select count(*)::int from pets), 0, 'outra casa não vê os pets');
select throws_ok($$insert into tasks (household_id, title, due_date, created_by, opts) values (my_household(), 'Banho', current_date, auth.uid(), '{"pet": {"p": "22900000-0000-4000-a229-000000000001"}}')$$,
  '23503', null, 'outra casa não aponta cuidado para a Mel');

-- Bia apaga a Mel: os cuidados abertos saem (mesmo os que a Ana criou), o gasto fica sem o pet
select pg_temp.entrar('00000000-0000-4000-a229-000000000002');
delete from pets where id = '22900000-0000-4000-a229-000000000001';
reset role;
select is((select count(*)::int from tasks where status = 'open' and opts ? 'pet') + (select count(*)::int from expenses where pet_id is not null), 0,
  'apagar o pet tira os cuidados abertos e solta o gasto');

select * from finish();
rollback;
