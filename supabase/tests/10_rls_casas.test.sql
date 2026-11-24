-- Isolamento entre casas (RLS), com pessoas de mentira no banco local descartável. Nenhum dado real.
-- Cobre IA-086: o cabeçalho x-casa só escolhe a casa; quem autoriza é a política.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(14);

-- Pessoas de teste (ids fixos, só existem nesta transação)
insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@teste.invalid'),
  ('00000000-0000-4000-a000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bia@teste.invalid'),
  ('00000000-0000-4000-a000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'caio@teste.invalid');

-- Entra como alguém (o mesmo que o PostgREST faz com o JWT)
create function pg_temp.entrar(u uuid, casa uuid default null) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', coalesce(json_build_object('x-casa', casa)::text, ''), true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true), set_config('request.headers', '', true);
$$;
grant execute on function pg_temp.entrar(uuid, uuid), pg_temp.sair() to authenticated;
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;

-- Ana cria a Casa A, Bia cria a Casa B
select pg_temp.entrar('00000000-0000-4000-a000-00000000000a');
insert into ids select 'casaA', (public.create_household('Casa A', 'Ana')).id;
insert into tasks (household_id, title, due_date) values (my_household(), 'Lavar a louça', current_date);
insert into notes (household_id, created_by, body, private) values (my_household(), auth.uid(), 'só minha', true);
select pg_temp.sair();

select pg_temp.entrar('00000000-0000-4000-a000-00000000000b');
insert into ids select 'casaB', (public.create_household('Casa B', 'Bia')).id;

select is((select count(*)::int from households), 1, 'Bia só vê a própria casa');
select is((select count(*)::int from tasks), 0, 'Bia não vê as tarefas da Casa A');
select is((select count(*)::int from members), 1, 'Bia só vê quem mora com ela');
select throws_ok(
  $$ insert into tasks (household_id, title, due_date) select id, 'intrusa', current_date from ids where nome = 'casaA' $$,
  '42501', null, 'Bia não cria tarefa na Casa A');
select lives_ok($$ update tasks set title = 'mexida' $$, 'update sem filtro roda');
select pg_temp.sair();
select is((select title from tasks where household_id = (select id from ids where nome = 'casaA')), 'Lavar a louça',
  'o update da Bia não alcançou a Casa A');

-- x-casa apontando para a casa dos outros não troca a casa (IA-086)
select pg_temp.entrar('00000000-0000-4000-a000-00000000000b', (select id from ids where nome = 'casaA'));
select is(my_household(), (select id from ids where nome = 'casaB'), 'x-casa de outra casa é ignorado');
select is((select count(*)::int from tasks), 0, 'com x-casa forjado, Bia continua sem ver a Casa A');
select pg_temp.sair();

-- Caio entra na Casa A pelo convite: vê a tarefa, não vê a anotação particular da Ana
-- o código só quem mora vê: o teste o lê como servidor
create temp table convite as select invite_code from households h join ids on ids.id = h.id and ids.nome = 'casaA';
grant select on convite to authenticated;
select pg_temp.entrar('00000000-0000-4000-a000-00000000000c');
select isnt(public.join_household((select invite_code from convite), 'Caio'), null,
  'Caio entra na Casa A com o código');
select is((select count(*)::int from tasks), 1, 'Caio vê a tarefa da casa');
select is((select count(*)::int from notes), 0, 'Caio não vê a anotação particular da Ana');
select pg_temp.sair();

-- Código errado não entra e conta tentativa
select pg_temp.entrar('00000000-0000-4000-a000-00000000000b');
select is(public.join_household('ZZZZZZ', 'Bia'), null, 'código errado não entra');
select pg_temp.sair();

-- Sem login (anon)
set local role anon;
select throws_ok($$ select public.create_household('x', 'y') $$, '42501', null, 'anon não cria casa');
select throws_ok($$ select count(*) from tasks $$, '42501', null, 'anon não lê tarefas (a política exige my_household, que anon não executa)');
reset role;

select * from finish();
rollback;
