-- v209: listas prontas, tirar morador e levar para outra casa. Banco descartável, nenhum dado de produção.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(17);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a209-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','ana@teste.invalid'),
  ('00000000-0000-4000-a209-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','bia@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;

-- Ana cria a casa A e a casa B; Bia entra na A
select pg_temp.entrar('00000000-0000-4000-a209-000000000001');
insert into ids select 'casaB', (public.create_household('Casa B', 'Ana')).id;
insert into ids select 'casaA', (public.create_household('Casa A', 'Ana')).id;
reset role;
insert into ids select 'codigoA', null; update ids set nome = 'codigoA:' || (select invite_code from households where id = (select id from ids where nome = 'casaA')) where nome = 'codigoA';
select pg_temp.entrar('00000000-0000-4000-a209-000000000002');
select public.join_household((select substr(nome, 9) from ids where nome like 'codigoA:%'), 'Bia');

-- 1) listas prontas
select is((select count(*)::int from shop_lists where household_id = (select id from ids where nome = 'casaA') and name = 'Farmácia'), 1,
  'a casa tem uma Farmácia só, mesmo com duas pessoas');
select is((select count(*)::int from shop_lists where household_id = (select id from ids where nome = 'casaA') and name = 'Pessoal'), 1,
  'Bia vê só a sua Pessoal (a da Ana é só dela)');
select pg_temp.entrar('00000000-0000-4000-a209-000000000001');
select is((select count(*)::int from shop_lists where name = 'Pessoal' and private), 1, 'Ana também vê só a dela');
select lives_ok($$insert into shop_lists (household_id, name) values (my_household(), 'Pet')$$, 'cria lista vazia');
select throws_ok($$insert into shop_lists (household_id, name) values (my_household(), 'pet')$$, '23505', null, 'não repete o nome na casa');

-- 3) levar para outra casa (Ana está com a casa A aberta)
insert into tasks (id, household_id, title, due_date, created_by, assigned_to)
  values ('20900000-0000-4000-a209-000000000001', my_household(), 'Lavar o banheiro', current_date, auth.uid(), '00000000-0000-4000-a209-000000000002');
reset role;
insert into completions (household_id, task_id, user_id, title, points)
  values ((select id from ids where nome = 'casaA'), '20900000-0000-4000-a209-000000000001', '00000000-0000-4000-a209-000000000001', 'Lavar o banheiro', 1);
select pg_temp.entrar('00000000-0000-4000-a209-000000000001');
select is(public.mudar_de_casa('tarefa', '20900000-0000-4000-a209-000000000001', null, (select id from ids where nome = 'casaB'), true) is not null, true, 'copiar devolve o id novo');
select is((select count(*)::int from tasks where title = 'Lavar o banheiro'), 1, 'a cópia não aparece na casa aberta (RLS)');
select public.mudar_de_casa('tarefa', '20900000-0000-4000-a209-000000000001', null, (select id from ids where nome = 'casaB'), false);
reset role;
select is((select household_id from tasks where id = '20900000-0000-4000-a209-000000000001'), (select id from ids where nome = 'casaB'), 'mover troca a casa');
select is((select assigned_to from tasks where id = '20900000-0000-4000-a209-000000000001'), null, 'Bia não mora na B: fica sem dono');
select is((select household_id from completions where task_id = '20900000-0000-4000-a209-000000000001'), (select id from ids where nome = 'casaB'), 'o histórico vai junto');
select is((select count(*)::int from tasks where household_id = (select id from ids where nome = 'casaB') and title = 'Lavar o banheiro'), 2, 'a B tem a cópia e a movida');

-- Bia não mora na B nem move o que não criou
select pg_temp.entrar('00000000-0000-4000-a209-000000000002');
insert into tasks (id, household_id, title, due_date, created_by) values ('20900000-0000-4000-a209-000000000002', my_household(), 'Regar', current_date, '00000000-0000-4000-a209-000000000001');
select throws_ok($$select public.mudar_de_casa('tarefa', '20900000-0000-4000-a209-000000000002', null, (select id from ids where nome = 'casaB'), true)$$,
  'você não mora na casa de destino', 'só para casa onde a pessoa mora');

-- lista: mover os itens e o nome
select pg_temp.entrar('00000000-0000-4000-a209-000000000001');
insert into shop_others (household_id, list, title, created_by) values (my_household(), 'Pet', 'Ração', auth.uid());
select public.mudar_de_casa('lista', null, 'Pet', (select id from ids where nome = 'casaB'), false);
reset role;
select is((select household_id from shop_others where title = 'Ração'), (select id from ids where nome = 'casaB'), 'os itens da lista vão para a outra casa');
select is((select count(*)::int from shop_lists where name = 'Pet' and household_id = (select id from ids where nome = 'casaA')), 0, 'o nome sai da casa de origem');

-- 2) tirar morador: quem é dependente (criança) não tira; um adulto (admin) tira
reset role;
update members set role = 'dependent' where user_id = '00000000-0000-4000-a209-000000000002';
select pg_temp.entrar('00000000-0000-4000-a209-000000000002');
select throws_ok($$select public.remover_morador((select id from ids where nome = 'casaA'), '00000000-0000-4000-a209-000000000001')$$,
  'só um responsável da casa tira alguém', 'quem não é responsável não tira ninguém');
select pg_temp.entrar('00000000-0000-4000-a209-000000000001');
select throws_ok($$select public.remover_morador((select id from ids where nome = 'casaA'), '00000000-0000-4000-a209-000000000001')$$,
  'para sair, use Sair da casa', 'não tira a si mesmo');
select public.remover_morador((select id from ids where nome = 'casaA'), '00000000-0000-4000-a209-000000000002');
reset role;
select is((select count(*)::int from members where household_id = (select id from ids where nome = 'casaA')), 1, 'Bia saiu da casa');

select * from finish();
rollback;
