-- Funções do banco (RPC) que o app chama pela fila: concluir tarefa, com pessoas de mentira no banco local.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(7);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@teste.invalid'),
  ('00000000-0000-4000-a000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bia@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid), pg_temp.sair() to authenticated;
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;

select pg_temp.entrar('00000000-0000-4000-a000-00000000000b');
select public.create_household('Casa B', 'Bia');
select pg_temp.sair();

select pg_temp.entrar('00000000-0000-4000-a000-00000000000a');
select public.create_household('Casa A', 'Ana');
with x as (insert into tasks (household_id, title, due_date) values (my_household(), 'Regar as plantas', current_date) returning id)
insert into ids select 'tarefa', id from x;
select pg_temp.sair();

-- Bia não conclui a tarefa da Casa A
select pg_temp.entrar('00000000-0000-4000-a000-00000000000b');
select throws_ok($$ select public.complete_task((select id from ids where nome = 'tarefa')) $$, 'P0001', 'tarefa não encontrada',
  'quem é de outra casa não conclui a tarefa');
select pg_temp.sair();

-- Ana conclui: a tarefa fica feita e a conclusão é dela
select pg_temp.entrar('00000000-0000-4000-a000-00000000000a');
select lives_ok($$ select public.complete_task((select id from ids where nome = 'tarefa')) $$, 'Ana conclui a própria tarefa');
select is((select status from tasks where id = (select id from ids where nome = 'tarefa')), 'done', 'a tarefa fica feita');
select is((select user_id from completions where task_id = (select id from ids where nome = 'tarefa')),
  '00000000-0000-4000-a000-00000000000a'::uuid, 'a conclusão fica no nome da Ana');
select throws_ok($$ select public.complete_task((select id from ids where nome = 'tarefa')) $$, 'P0001', 'tarefa já concluída',
  'concluir de novo não soma duas vezes');
select throws_ok($$ select public.complete_task((select id from ids where nome = 'tarefa'), p_by => array['00000000-0000-4000-a000-00000000000b'::uuid]) $$,
  'P0001', null, 'não dá para pôr alguém de fora como quem fez');
select pg_temp.sair();

-- Sem login
set local role anon;
select throws_ok($$ select public.complete_task(gen_random_uuid()) $$, '42501', null, 'anon não conclui tarefa');
reset role;

select * from finish();
rollback;
