-- R1 (segurança e privacidade): isolamento entre pessoas e casas, revogação, dados particulares, Storage e RPCs.
-- Pessoas de mentira, banco local descartável, tudo dentro de uma transação que se desfaz. Nenhum dado real.
-- O x-casa forjado (IA-086) e o RLS básico entre casas estão em 10_rls_casas; aqui fica o que o R1 acrescentou.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(42);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@teste.invalid'),
  ('00000000-0000-4000-a000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bia@teste.invalid'),
  ('00000000-0000-4000-a000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'caio@teste.invalid'),
  ('00000000-0000-4000-a000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'davi@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid), pg_temp.sair() to authenticated;
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;
grant select on ids to anon;

-- Ana cria a Casa A (com dieta particular, dieta da casa e foto); Bia cria a Casa B; Caio e Davi entram na Casa A.
select pg_temp.entrar('00000000-0000-4000-a000-00000000000a');
insert into ids select 'casaA', (public.create_household('Casa A', 'Ana')).id;
insert into goals (household_id, title, kind, private, cfg) values
  (my_household(), 'Dieta', 'diet', true, '{"body": {"kg": 70}}'),
  (my_household(), 'Dieta antiga', 'diet', false, '{"body": {"kg": 71}}');
insert into tasks (household_id, title, due_date, private, created_by) values (my_household(), 'consulta', current_date, true, auth.uid());
select pg_temp.sair();
insert into storage.objects (bucket_id, name, owner_id) values ('avatars', '00000000-0000-4000-a000-00000000000a/1.jpg', '00000000-0000-4000-a000-00000000000a');

select pg_temp.entrar('00000000-0000-4000-a000-00000000000b');
insert into ids select 'casaB', (public.create_household('Casa B', 'Bia')).id;
select pg_temp.sair();

create temp table convite as select invite_code from households h join ids on ids.id = h.id and ids.nome = 'casaA';
grant select on convite to authenticated;
select pg_temp.entrar('00000000-0000-4000-a000-00000000000c');
select public.join_household((select invite_code from convite), 'Caio');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a000-00000000000d');
select public.join_household((select invite_code from convite), 'Davi');
select pg_temp.sair();

-- 1. Permissões por coluna (pendência do R0: a linha de base não as tinha; produção tem desde antes de 24/11)
select ok(has_column_privilege('authenticated', 'public.members', 'display_name', 'UPDATE'), 'members: authenticated muda o próprio apelido');
select ok(not has_column_privilege('authenticated', 'public.members', 'role', 'UPDATE'), 'members: ninguém muda o próprio nível pela tabela');
select ok(not has_column_privilege('authenticated', 'public.members', 'perms', 'UPDATE'), 'members: ninguém muda as próprias permissões pela tabela');
select ok(has_column_privilege('authenticated', 'public.households', 'rank_public', 'UPDATE'), 'households: o ranking se liga pela tabela');
select ok(not has_column_privilege('authenticated', 'public.households', 'invite_code', 'UPDATE'), 'households: o código de convite não se troca pela tabela');
select ok(not has_column_privilege('authenticated', 'public.households', 'plan', 'UPDATE'), 'households: o plano não se troca pela tabela');

-- 2. Quem entra pelo convite é responsável (padrão da casa); a Ana deixa o Davi como dependente, e ele não sobe de nível
select pg_temp.entrar('00000000-0000-4000-a000-00000000000a');
select lives_ok($$ select public.set_member_access('00000000-0000-4000-a000-00000000000d', 'dependent', '{}') $$, 'Ana deixa o Davi como dependente');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a000-00000000000d');
select throws_ok($$ update members set role = 'admin' where user_id = auth.uid() $$, '42501', null, 'Davi não vira responsável pela tabela');
select throws_ok($$ select public.set_member_access('00000000-0000-4000-a000-00000000000d', 'admin', '{}') $$,
  'P0001', 'só um responsável pode mudar o acesso', 'Davi não se promove pela função');
select throws_ok($$ update households set rank_public = true $$, 'P0001', 'só um responsável pode mudar as configurações da casa',
  'Davi não põe a casa no ranking');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a000-00000000000c');
select lives_ok($$ update members set display_name = 'Caião' where user_id = auth.uid() $$, 'Caio muda o próprio apelido');
select lives_ok($$ update members set display_name = 'intruso' where user_id = '00000000-0000-4000-a000-00000000000a' $$, 'update no apelido da Ana roda');
select pg_temp.sair();
select is((select display_name from members where user_id = '00000000-0000-4000-a000-00000000000a'), 'Ana', '...mas não alcança a linha da Ana');

-- 3. Dados particulares: a dieta "Só eu" (IA-020) e a tarefa particular não aparecem para quem mora junto
select pg_temp.entrar('00000000-0000-4000-a000-00000000000c');
select is((select count(*)::int from goals where title = 'Dieta'), 0, 'Caio não vê a dieta particular da Ana');
select is((select count(*)::int from goals where title = 'Dieta antiga'), 0,
  'a dieta gravada com private = false (versão antiga do app) vira "Só eu" no banco (IA-020, v181)');
select is((select count(*)::int from tasks where title = 'consulta'), 0, 'Caio não vê a tarefa particular da Ana');
select is((select count(*)::int from goal_entries g join goals x on x.id = g.goal_id where x.title = 'Dieta'), 0, 'nem os registros dela');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a000-00000000000a');
select lives_ok($$ update goals set private = false where title = 'Dieta' $$, 'a Ana tenta mostrar a dieta à casa');
select ok((select private from goals where title = 'Dieta'), '...e o banco mantém "Só eu"');
select pg_temp.sair();

-- 4. Storage: a foto da Ana só para quem mora com ela; ninguém grava na pasta dos outros
select pg_temp.entrar('00000000-0000-4000-a000-00000000000c');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 1, 'Caio (mora junto) vê a foto da Ana');
select throws_ok($$ insert into storage.objects (bucket_id, name, owner_id) values ('avatars', '00000000-0000-4000-a000-00000000000a/x.jpg', auth.uid()) $$,
  '42501', null, 'Caio não grava na pasta da Ana');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a000-00000000000b');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 0, 'Bia (outra casa) não vê a foto da Ana');
select is((select count(*)::int from storage.objects where bucket_id = 'backups'), 0, 'ninguém do app vê o balde de backups');
select pg_temp.sair();

-- 5. RPCs com id dos outros: recusam
select pg_temp.entrar('00000000-0000-4000-a000-00000000000b');
select throws_ok(format($$ select public.switch_household(%L) $$, (select id from ids where nome = 'casaA')), 'P0001', 'você não faz parte dessa casa', 'Bia não troca para a Casa A');
select throws_ok(format($$ select public.set_house_notify(%L, false) $$, (select id from ids where nome = 'casaA')), 'P0001', 'você não faz parte dessa casa', 'Bia não mexe nos avisos da Casa A');
select throws_ok(format($$ select public.leave_household(%L) $$, (select id from ids where nome = 'casaA')), 'P0001', 'você não faz parte dessa casa', 'Bia não tira ninguém da Casa A');
select ok(public.house_detail((select id from ids where nome = 'casaA')) is null, 'Bia não vê o detalhe da Casa A (fora do ranking)');
select throws_ok(format($$ select public.set_completion_minutes(%L, 5) $$, gen_random_uuid()), 'P0001', 'conclusão não encontrada', 'id inventado não acha nada');
select pg_temp.sair();

-- 6. Ranking entre casas (IA-035): só aparece quem não se tirou do ranking
update households set rank_public = true where id in (select id from ids);
update user_state set rank_public = false where user_id = '00000000-0000-4000-a000-00000000000c';
select pg_temp.entrar('00000000-0000-4000-a000-00000000000b');
select is(json_array_length(public.house_detail((select id from ids where nome = 'casaA'))->'members'), 1,
  'no detalhe da Casa A, a Bia vê só a Ana: o Caio se tirou do ranking e o Davi é dependente');
select ok(public.house_detail((select id from ids where nome = 'casaA'))::text not like '%Caião%', 'o apelido do Caio não vai junto');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a000-00000000000a');
select is(json_array_length(public.house_detail((select id from ids where nome = 'casaA'))->'members'), 2,
  'na própria casa a Ana vê o Caio também (o dependente fica de fora, como antes)');
select pg_temp.sair();

-- 7. Revogação: Caio sai da Casa A e perde tudo dela na hora (tabelas, foto e RPCs)
select pg_temp.entrar('00000000-0000-4000-a000-00000000000c');
select is(public.leave_household((select id from ids where nome = 'casaA')), 2, 'Caio sai da Casa A');
select is(my_household(), null, 'sem casa depois de sair');
select is((select count(*)::int from tasks), 0, 'não vê mais as tarefas');
select is((select count(*)::int from members), 0, 'não vê mais quem mora lá');
select is((select count(*)::int from goals), 0, 'não vê mais os hábitos da casa');
select is((select count(*)::int from storage.objects where bucket_id = 'avatars'), 0, 'não vê mais a foto da Ana');
select throws_ok(format($$ insert into tasks (household_id, title, due_date) values (%L, 'depois de sair', current_date) $$, (select id from ids where nome = 'casaA')),
  '42501', null, 'não cria nada na casa de onde saiu');
select throws_ok(format($$ select public.switch_household(%L) $$, (select id from ids where nome = 'casaA')), 'P0001', 'você não faz parte dessa casa', 'não volta a abrir a casa');
select pg_temp.sair();

-- 8. Endurecimento (F-023): papéis do app sem TRUNCATE (passa por cima do RLS) e funções com search_path fixo
select ok(not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and (has_table_privilege('authenticated', c.oid, 'TRUNCATE') or has_table_privilege('anon', c.oid, 'TRUNCATE'))),
  'anon e authenticated não têm TRUNCATE em nenhuma tabela do app');
select ok(not exists (
  select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'private') and p.prokind = 'f'
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
    and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')),
  'toda função do app tem search_path fixo');

-- 9. Sem login: nada
set local role anon;
select throws_ok(format($$ select public.house_detail(%L) $$, (select id from ids where nome = 'casaA')), '42501', null, 'anon não lê o detalhe de casa');
reset role;

select * from finish();
rollback;
