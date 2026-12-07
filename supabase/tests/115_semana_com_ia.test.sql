-- v203: a semana com a IA (DEC-M-054). Só quem deu o ok entra; o texto é só da pessoa; o teto do mês para; objetivo inválido recusa.
-- Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(9);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'semana1@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'semana2@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
create function pg_temp.sair() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
grant execute on function pg_temp.entrar(uuid), pg_temp.sair() to authenticated;

-- 1. o ok e os objetivos
select pg_temp.entrar('00000000-0000-4000-a000-0000000000a1');
select lives_ok($$ select public.set_semana_ia(true, array['contas', 'cuidar']) $$, 'liga a semana com os objetivos');
select throws_ok($$ select public.set_semana_ia(true, array['dominar o mundo']) $$, '23514', null, 'objetivo fora da lista recusa');
select throws_ok($$ select * from private.semana_pref $$, '42501', null, 'o app não lê as preferências direto');
select pg_temp.sair();

-- 2. só quem deu o ok entra nos alvos
select pg_temp.entrar('00000000-0000-4000-a000-0000000000a2');
select public.set_semana_ia(false);
select pg_temp.sair();
select is((select count(*)::int from public.semana_ia_alvos('2026-11-30', 1000000)), 1, 'só quem ligou recebe');
select is((select objetivos from public.semana_ia_alvos('2026-11-30', 1000000)), array['contas', 'cuidar'], 'vão os objetivos');
select ok((select resumo ? 'tarefas_feitas' from public.semana_ia_alvos('2026-11-30', 1000000)), 'vai o resumo em números');

-- 3. gravou: sai dos alvos; o texto é só da pessoa
select public.semana_ia_gravar('00000000-0000-4000-a000-0000000000a1', '2026-11-30', '{"resumo":"ok"}', false, 500);
select is((select count(*)::int from public.semana_ia_alvos('2026-11-30', 1000000)), 0, 'quem já tem a semana não entra de novo');
select pg_temp.entrar('00000000-0000-4000-a000-0000000000a2');
select is((select count(*)::int from public.semanas_ia), 0, 'outra pessoa não lê o texto');
select pg_temp.sair();

-- 4. o teto do mês para tudo
select is((select count(*)::int from public.semana_ia_alvos('2026-12-07', 400)), 0, 'passou do teto, ninguém recebe');

select * from finish();
