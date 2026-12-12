-- v224: fazer um hábito junto (DEC-M-121). Ana convida Bia para a Corrida; Caio, de outra casa, não entra nem vê.
-- O que se confere: só o dono convida, só alguém da casa, nada de ciclo/humor, a outra pessoa nunca lê os registros nem o hábito
-- (que segue Só eu), o resumo aceita só as chaves curtas, a força é uma por dia e só os dois veem a dupla.
-- Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(20);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a224-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','ana@teste.invalid'),
  ('00000000-0000-4000-a224-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','bia@teste.invalid'),
  ('00000000-0000-4000-a224-000000000003','00000000-0000-0000-0000-000000000000','authenticated','authenticated','caio@teste.invalid');

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;

-- Ana cria a casa e Bia entra; Caio tem a casa dele
select pg_temp.entrar('00000000-0000-4000-a224-000000000001');
insert into ids select 'casa', (public.create_household('Casa', 'Ana')).id;
reset role;
create temp table codigo as select invite_code from households where id = (select id from ids where nome = 'casa');
grant select on codigo to authenticated;
select pg_temp.entrar('00000000-0000-4000-a224-000000000002');
select public.join_household((select invite_code from codigo), 'Bia');
select pg_temp.entrar('00000000-0000-4000-a224-000000000003');
select public.create_household('Outra', 'Caio');

-- os hábitos (Só eu): a Corrida da Ana, o Humor da Ana e a Corrida da Bia, com um registro com anotação
reset role;
select set_config('request.jwt.claims', '', true);
insert into goals (id, household_id, created_by, title, kind, target, period, private, contrib, contributors, status) values
  ('22400000-0000-4000-a224-0000000000a1', (select id from ids where nome = 'casa'), '00000000-0000-4000-a224-000000000001', 'Corrida', 'run', 15, 'week', true, 'me', '{}', 'active'),
  ('22400000-0000-4000-a224-0000000000a2', (select id from ids where nome = 'casa'), '00000000-0000-4000-a224-000000000001', 'Humor', 'mood', null, 'day', true, 'me', '{}', 'active'),
  ('22400000-0000-4000-a224-0000000000b1', (select id from ids where nome = 'casa'), '00000000-0000-4000-a224-000000000002', 'Corrida', 'run', 10, 'week', true, 'me', '{}', 'active');
insert into goal_entries (goal_id, household_id, user_id, amount, note, on_day) values
  ('22400000-0000-4000-a224-0000000000a1', (select id from ids where nome = 'casa'), '00000000-0000-4000-a224-000000000001', 5, 'joelho doendo', current_date);

-- 1) convidar
select pg_temp.entrar('00000000-0000-4000-a224-000000000002');
select throws_ok($$ select public.dupla_convidar('22400000-0000-4000-a224-0000000000a1', '00000000-0000-4000-a224-000000000001') $$,
  'P0001', 'escolha um hábito seu', 'só o dono convida');
select pg_temp.entrar('00000000-0000-4000-a224-000000000001');
select throws_ok($$ select public.dupla_convidar('22400000-0000-4000-a224-0000000000a2', '00000000-0000-4000-a224-000000000002') $$,
  'P0001', 'este hábito não dá para fazer junto', 'humor (dado de saúde) não entra');
select throws_ok($$ select public.dupla_convidar('22400000-0000-4000-a224-0000000000a1', '00000000-0000-4000-a224-000000000003') $$,
  'P0001', 'escolha alguém da casa', 'quem não mora na casa não entra');
select throws_ok($$ select public.dupla_convidar('22400000-0000-4000-a224-0000000000a1', '00000000-0000-4000-a224-000000000001') $$,
  'P0001', 'escolha alguém da casa', 'nem a própria pessoa');
insert into ids select 'dupla', (public.dupla_convidar('22400000-0000-4000-a224-0000000000a1', '00000000-0000-4000-a224-000000000002')).id;
select is((select status from habit_duos where id = (select id from ids where nome = 'dupla')), 'open', 'o convite nasce aberto');
select throws_ok($$ select public.dupla_convidar('22400000-0000-4000-a224-0000000000a1', '00000000-0000-4000-a224-000000000002') $$,
  'P0001', 'este hábito já é feito junto', 'um convite por hábito');
select throws_ok($$ insert into habit_duos (household_id, created_by, partner, goal_a, kind, title)
  values (my_household(), auth.uid(), '00000000-0000-4000-a224-000000000002', '22400000-0000-4000-a224-0000000000a1', 'run', 'x') $$,
  '42501', null, 'ninguém grava direto na tabela');

-- 2) Bia vê o convite, mas não o hábito nem os registros da Ana
select pg_temp.entrar('00000000-0000-4000-a224-000000000002');
select is((select count(*)::int from habit_duos), 1, 'Bia vê o convite');
select is((select count(*)::int from goals where id = '22400000-0000-4000-a224-0000000000a1'), 0, 'o hábito da Ana segue Só eu');
select is((select count(*)::int from goal_entries where goal_id = '22400000-0000-4000-a224-0000000000a1'), 0, 'os registros (e a anotação) da Ana não aparecem');
select throws_ok($$ select public.dupla_responder((select id from ids where nome = 'dupla'), true, '22400000-0000-4000-a224-0000000000a2') $$,
  'P0001', 'escolha um hábito seu do mesmo tipo', 'aceita só com um hábito dela do mesmo tipo');
select is((public.dupla_responder((select id from ids where nome = 'dupla'), true, '22400000-0000-4000-a224-0000000000b1')).status, 'active', 'Bia aceita com a Corrida dela');

-- 3) o resumo: só as chaves curtas, cada um no seu lado
select throws_ok($$ select public.dupla_mostrar((select id from ids where nome = 'dupla'), '{"p":0.6,"nota":"joelho doendo"}') $$,
  'P0001', 'resumo inválido', 'chave fora da lista é recusada');
select throws_ok($$ select public.dupla_mostrar((select id from ids where nome = 'dupla'), '{"d":"abc"}') $$,
  'P0001', 'resumo inválido', 'os dias só com 0, 1 e -');
select lives_ok($$ select public.dupla_mostrar((select id from ids where nome = 'dupla'), '{"p":0.6,"t":"6 de 10 km","e":"2 km a mais que na semana passada","d":"1101---","h":1,"q":"2026-12-10"}') $$, 'grava o próprio resumo');
select is((select view_b->>'t' from habit_duos where id = (select id from ids where nome = 'dupla')), '6 de 10 km', 'no lado da Bia');

-- 4) a força: uma vez por dia
select is(public.dupla_forca((select id from ids where nome = 'dupla')), true, 'dá força');
select is(public.dupla_forca((select id from ids where nome = 'dupla')), false, 'de novo no mesmo dia, não');

-- 5) Caio, de outra casa, não vê a dupla; sair não apaga os hábitos
select pg_temp.entrar('00000000-0000-4000-a224-000000000003');
select is((select count(*)::int from habit_duos), 0, 'quem é de fora não vê a dupla');
select pg_temp.entrar('00000000-0000-4000-a224-000000000002');
select is((public.dupla_sair((select id from ids where nome = 'dupla'))).status, 'left', 'Bia sai da dupla; os hábitos ficam');

select * from finish();
rollback;
