-- v210: mudar_de_casa segue as permissões de dependente nas duas casas, só move lista só da pessoa e avisa a casa de origem. Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(8);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a210-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','ana@teste.invalid'),
  ('00000000-0000-4000-a210-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','bia@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;

-- Ana cria a B e a A; Bia entra nas duas; Bia é dependente na A
select pg_temp.entrar('00000000-0000-4000-a210-000000000001');
insert into ids select 'casaB', (public.create_household('Casa B', 'Ana')).id;
insert into ids select 'casaA', (public.create_household('Casa A', 'Ana')).id;
reset role;
create temp table codigos as select id, invite_code from households where id in (select id from ids);
grant all on codigos to authenticated;
select pg_temp.entrar('00000000-0000-4000-a210-000000000002');
select public.join_household((select invite_code from codigos where id = (select id from ids where nome = 'casaB')), 'Bia');
select public.join_household((select invite_code from codigos where id = (select id from ids where nome = 'casaA')), 'Bia');
reset role;
update members set role = 'dependent', perms = '{"shop": false, "bills": true}'
  where user_id = '00000000-0000-4000-a210-000000000002' and household_id = (select id from ids where nome = 'casaA');
insert into bills (id, household_id, title, amount, due_day, created_by)
  values ('21000000-0000-4000-a210-000000000001', (select id from ids where nome = 'casaA'), 'Luz', 100, 10, '00000000-0000-4000-a210-000000000002');
insert into shop_others (household_id, list, title, created_by) values
  ((select id from ids where nome = 'casaA'), 'Pet', 'Ração', '00000000-0000-4000-a210-000000000002');

-- Bia (dependente na A, com a A aberta)
select pg_temp.entrar('00000000-0000-4000-a210-000000000002');
select throws_ok($$select public.mudar_de_casa('conta', '21000000-0000-4000-a210-000000000001', null, (select id from ids where nome = 'casaB'), false)$$,
  'só um responsável mexe nas contas', 'dependente não tira a conta da casa');
select throws_ok($$select public.mudar_de_casa('lista', null, 'Pet', (select id from ids where nome = 'casaB'), true)$$,
  'sem permissão para mexer nas compras', 'sem Compras na origem, não leva a lista');
select lives_ok($$select public.mudar_de_casa('conta', '21000000-0000-4000-a210-000000000001', null, (select id from ids where nome = 'casaB'), true)$$,
  'copiar a conta que ela vê para a casa onde é responsável');

-- Ana (responsável) não move a lista com item da Bia, mas copia; move a sua
select pg_temp.entrar('00000000-0000-4000-a210-000000000001');
select throws_ok($$select public.mudar_de_casa('lista', null, 'Pet', (select id from ids where nome = 'casaB'), false)$$,
  'a lista tem itens de outra pessoa: dá para copiar, não mover', 'só move lista com itens próprios');
select lives_ok($$select public.mudar_de_casa('lista', null, 'Pet', (select id from ids where nome = 'casaB'), true)$$, 'copiar pode');
reset role;
create temp table rev_antes as select tbl, rev from private.house_rev where household_id = (select id from ids where nome = 'casaA');
grant all on rev_antes to authenticated;
select pg_temp.entrar('00000000-0000-4000-a210-000000000001');
insert into tasks (id, household_id, title, due_date, created_by) values ('21000000-0000-4000-a210-000000000002', my_household(), 'Regar', current_date, auth.uid());
reset role;
delete from rev_antes; insert into rev_antes select tbl, rev from private.house_rev where household_id = (select id from ids where nome = 'casaA');
select pg_temp.entrar('00000000-0000-4000-a210-000000000001');
select lives_ok($$select public.mudar_de_casa('tarefa', '21000000-0000-4000-a210-000000000002', null, (select id from ids where nome = 'casaB'), false)$$, 'mover a própria tarefa');
reset role;
select ok((select rev from private.house_rev where household_id = (select id from ids where nome = 'casaA') and tbl = 'tasks')
  > (select rev from rev_antes where tbl = 'tasks'), 'a casa de origem relê as tarefas');
select is((select household_id from shop_others where title = 'Ração' and created_by = '00000000-0000-4000-a210-000000000002'),
  (select id from ids where nome = 'casaA'), 'o item da Bia ficou na A');

select * from finish();
rollback;
