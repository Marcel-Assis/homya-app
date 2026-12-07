-- v203: a semana com a IA (DEC-M-054). Só quem deu o ok entra; o texto é só da pessoa; o teto do mês para; objetivo inválido recusa.
-- Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(15);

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
select is(public.semana_ia_gasto_mes(), 500::bigint, 'o gasto do mês soma o que já foi gravado');

-- 5. (v204) contas pagas: só as que a pessoa vê no app (a privada de outro morador não conta)
insert into public.households (id, name) values ('00000000-0000-4000-a000-0000000000c5', 'Casa da semana');
insert into public.members (user_id, household_id, display_name) values
  ('00000000-0000-4000-a000-0000000000a1', '00000000-0000-4000-a000-0000000000c5', 'Um'),
  ('00000000-0000-4000-a000-0000000000a2', '00000000-0000-4000-a000-0000000000c5', 'Dois');
insert into public.bills (id, household_id, title, due_day, private, created_by) values
  ('00000000-0000-4000-a000-0000000000b1', '00000000-0000-4000-a000-0000000000c5', 'Luz', 10, false, '00000000-0000-4000-a000-0000000000a2'),
  ('00000000-0000-4000-a000-0000000000b2', '00000000-0000-4000-a000-0000000000c5', 'Só minha', 10, true, '00000000-0000-4000-a000-0000000000a2');
insert into public.bill_payments (household_id, bill_id, month, amount, paid, paid_on) values
  ('00000000-0000-4000-a000-0000000000c5', '00000000-0000-4000-a000-0000000000b1', '2026-12-01', 100, true, '2026-12-08'),
  ('00000000-0000-4000-a000-0000000000c5', '00000000-0000-4000-a000-0000000000b2', '2026-12-01', 50, true, '2026-12-08');
select is((private.resumo_da_semana('00000000-0000-4000-a000-0000000000a1', '2026-12-07') ->> 'contas_pagas')::int, 1, 'a conta privada de outro não entra');
select is((private.resumo_da_semana('00000000-0000-4000-a000-0000000000a2', '2026-12-07') ->> 'contas_pagas')::int, 2, 'a sua conta privada entra');

-- 6. (v204) resposta cobrada sem texto: grava null e o custo conta; só Plus filtra
select lives_ok($$ select public.semana_ia_gravar('00000000-0000-4000-a000-0000000000a1', '2026-12-07', null, false, 300) $$, 'grava a semana sem texto');
select is(public.semana_ia_gasto_mes(), 800::bigint, 'o custo da resposta sem texto conta no teto');
select is((select count(*)::int from public.semana_ia_alvos('2026-12-14', 1000000, 500, true)), 0, 'só Plus: o Grátis não entra');

select * from finish();
