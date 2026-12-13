-- v221: as ideias da Mya no celular. A chave "Ideias da Mya" (set_push_cat 'mya') e o número de Finanças guardado para o aviso
-- (mya_guardar_financas). Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(8);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000000d1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mia@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000d2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teo@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid), pg_temp.sair() to authenticated;

-- 1. A chave: desligar põe 'mya' em push_off, ligar tira; outra categoria segue recusada
select pg_temp.entrar('00000000-0000-4000-a000-0000000000d1');
select lives_ok($$ select public.set_push_cat('mya', false) $$, 'desliga as ideias da Mya');
select pg_temp.sair();
select ok((select 'mya' = any(push_off) from user_state where user_id = '00000000-0000-4000-a000-0000000000d1'), 'mya em push_off');
select pg_temp.entrar('00000000-0000-4000-a000-0000000000d1');
select lives_ok($$ select public.set_push_cat('mya', true) $$, 'liga de novo');
select throws_ok($$ select public.set_push_cat('qualquer', false) $$, 'P0001', 'tipo inválido', 'só as categorias da tela');

-- 2. O número de Finanças: só o da própria pessoa, pequeno e com o mês
select lives_ok($$ select public.mya_guardar_financas('{"mes":"2026-12","limite":{"cat":"Mercado","gasto":520,"limite":600},"falta":null}') $$, 'guarda o do mês');
select throws_ok($$ select public.mya_guardar_financas('{"limite":null}') $$, 'P0001', 'dados inválidos', 'sem o mês é recusado');
select pg_temp.sair();
select is((select mya_fin->'limite'->>'cat' from user_state where user_id = '00000000-0000-4000-a000-0000000000d1'), 'Mercado', 'ficou guardado na pessoa');
select is((select count(*)::int from user_state where user_id = '00000000-0000-4000-a000-0000000000d2' and mya_fin is not null), 0, 'não grava em outra pessoa');

select * from finish();
rollback;
