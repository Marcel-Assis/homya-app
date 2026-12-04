-- v191 (Homya 2): registro do que a IA conectada fez. Flag deny-by-default, só a própria pessoa, guarda as 200 mais recentes.
-- Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(11);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000000c1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'h2@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000d2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'semflag@teste.invalid');

create function pg_temp.entrar(u uuid, flag boolean) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated',
           'app_metadata', json_build_object('homya_2', flag),
           'user_metadata', json_build_object('homya_2', true))::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid, boolean), pg_temp.sair() to authenticated;

-- 1. Sem a flag (mesmo com user_metadata, que a pessoa edita), não grava
select pg_temp.entrar('00000000-0000-4000-a000-0000000000d2', false);
select ok(not private.h2_liberado(), 'sem flag em app_metadata: não liberado (user_metadata não conta)');
select throws_ok($$ insert into public.h2_registro(cliente, bloco, resumo) values ('c1', 'criar_tarefa', 'x') $$, '42501', null, 'sem flag: não grava');
select pg_temp.sair();

-- 2. Com a flag: grava em nome próprio, nunca no de outra pessoa
select pg_temp.entrar('00000000-0000-4000-a000-0000000000c1', true);
select ok(private.h2_liberado(), 'com flag: liberado');
select lives_ok($$ insert into public.h2_registro(cliente, bloco, resumo, alvo) values ('c1', 'criar_tarefa', 'Criou a tarefa', 'tasks') $$, 'com flag: grava');
select is((select owner_id from public.h2_registro limit 1), '00000000-0000-4000-a000-0000000000c1'::uuid, 'o dono é quem gravou');
select throws_ok($$ insert into public.h2_registro(owner_id, cliente, bloco, resumo) values ('00000000-0000-4000-a000-0000000000d2', 'c1', 'anotar', 'x') $$, '42501', null, 'não grava em nome de outra pessoa');
select throws_ok($$ insert into public.h2_registro(cliente, bloco, resumo) values ('c1', 'Bloco Estranho', 'x') $$, '23514', null, 'bloco fora do formato recusa');
select throws_ok($$ update public.h2_registro set resumo = 'mudado' $$, '42501', null, 'ninguém edita o registro');

-- 3. Guarda as 200 mais recentes e descarta a mais antiga
insert into public.h2_registro(cliente, bloco, resumo, created_at)
  select 'c1', 'anotar', 'n' || g, now() - make_interval(mins => 500 - g) from generate_series(1, 205) g;
select is((select count(*)::int from public.h2_registro), 200, 'fica com 200');
select pg_temp.sair();

-- 4. Outra pessoa não vê nada; a dona apaga o próprio registro mesmo sem a flag
select pg_temp.entrar('00000000-0000-4000-a000-0000000000d2', false);
select is((select count(*)::int from public.h2_registro), 0, 'outra pessoa não vê o registro');
select pg_temp.sair();
select pg_temp.entrar('00000000-0000-4000-a000-0000000000c1', false);
delete from public.h2_registro;
select is((select count(*)::int from public.h2_registro), 0, 'a dona apaga o próprio registro sem a flag');
select pg_temp.sair();

select * from finish();
rollback;
