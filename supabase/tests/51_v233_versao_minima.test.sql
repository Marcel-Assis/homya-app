-- v233: a versão mínima do app instalado (app_config.versao_minima), mudada só pelo admin, lida por todos. Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(8);
insert into auth.users(id, instance_id, aud, role, email) values
('00000000-0000-4000-b233-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin-v233@teste.invalid'),
('00000000-0000-4000-b233-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'comum-v233@teste.invalid');
insert into app_admins(user_id) values ('00000000-0000-4000-b233-000000000001');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-b233-000000000002', 'role', 'authenticated')::text, true);
set local role authenticated;
select throws_ok($q$select admin_set_config('versao_minima', '{"android": 30}')$q$, 'acesso negado', 'conta comum não muda a versão mínima');

reset role;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-4000-b233-000000000001', 'role', 'authenticated')::text, true);
set local role authenticated;
select lives_ok($q$select admin_set_config('versao_minima', '{"android": 23, "ios": null}')$q$, 'admin põe o build mínimo do Android');
select throws_ok($q$select admin_set_config('versao_minima', '{"android": "23"}')$q$, 'versão mínima inválida (use o número do build, ex.: 23)', 'texto no lugar do número é recusado');
select throws_ok($q$select admin_set_config('versao_minima', '{"android": 2.5}')$q$, 'versão mínima inválida (use o número do build, ex.: 23)', 'número quebrado é recusado');
select throws_ok($q$select admin_set_config('versao_minima', '{"web": 3}')$q$, 'versão mínima inválida (use o número do build, ex.: 23)', 'só android e ios');
select throws_ok($q$select admin_set_config('versao_minima', '{"android": 0}')$q$, 'versão mínima inválida (use o número do build, ex.: 23)', 'zero é recusado');

reset role;
set local role anon;
select is((select value->>'android' from app_config where key = 'versao_minima'), '23', 'sem login lê a versão mínima (a tela aparece antes de entrar)');
reset role;
select is((select count(*)::int from admin_log where action = 'config' and detail->>'key' = 'versao_minima'), 1, 'a mudança fica no registro do admin');

select * from finish();
rollback;
