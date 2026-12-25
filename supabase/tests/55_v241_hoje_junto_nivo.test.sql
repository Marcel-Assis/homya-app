-- v241 Hoje junto com o Nivo: a lista do Nivo e a ligação são só da pessoa; a marca do Homya vale até o Nivo pegar. Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(14);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-b241-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','nivo-a@teste.invalid'),
  ('00000000-0000-4000-b241-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','nivo-b@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;

select pg_temp.entrar('00000000-0000-4000-b241-000000000001');
select throws_ok($$ select public.nivo_trocar_hoje('2026-12-25', '[]') $$, 'P0002', null, 'sem ligar, a lista é recusada');
select is(public.nivo_ligar(null), 'homya', 'ligar começa com o Homya como principal');
select is(public.nivo_ligar('nivo'), 'nivo', 'ligar com a escolha');
select is(public.nivo_ligar(null), 'nivo', 'ligar de novo não muda a escolha');
select is(public.nivo_trocar_hoje('2026-12-25', '[{"id":"a","titulo":"Ler 10 páginas","area":"Leitura","tipo":"habito"},{"id":"b","titulo":"Ouvir o áudio","minutos":15,"tipo":"passo"}]'), 2, 'guarda a lista do dia');
select throws_ok($$ select public.nivo_trocar_hoje('2026-12-25', '[{"id":"x","titulo":"y","tipo":"outro"}]') $$, '23514', null, 'tipo fora da lista é recusado');
select throws_ok($$ insert into public.nivo_hoje (user_id, id, dia, titulo, tipo) values (auth.uid(), 'z', '2026-12-25', 'z', 'passo') $$, '42501', null, 'ninguém grava direto na tabela');
select lives_ok($$ select public.nivo_marcar('a', true) $$, 'o Homya marca');
select public.nivo_trocar_hoje('2026-12-25', '[{"id":"a","titulo":"Ler 10 páginas","tipo":"habito","feito":false},{"id":"b","titulo":"Ouvir o áudio","tipo":"passo"}]');
select is((select feito from public.nivo_hoje where id = 'a'), true, 'a marca do Homya vale até o Nivo pegar');
select results_eq($$ select id, feito from public.nivo_pegar_mudancas() $$, $$ values ('a'::text, true) $$, 'o Nivo pega o que mudou no Homya');
select is((select count(*)::int from public.nivo_pegar_mudancas()), 0, 'e depois de pegar não vem de novo');

select pg_temp.entrar('00000000-0000-4000-b241-000000000002');
select is((select count(*)::int from public.nivo_hoje) + (select count(*)::int from public.nivo_ligacao), 0, 'outra pessoa não vê nada');
select public.nivo_marcar('a', false);

select pg_temp.entrar('00000000-0000-4000-b241-000000000001');
select is((select feito from public.nivo_hoje where id = 'a'), true, 'outra pessoa não marca o que é seu');
select public.nivo_desligar();
select is((select count(*)::int from public.nivo_hoje) + (select count(*)::int from public.nivo_ligacao), 0, 'desligar apaga a ligação e a lista');

select * from finish();
rollback;
