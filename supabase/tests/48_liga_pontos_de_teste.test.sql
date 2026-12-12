-- v227: o admin testa a Liga pelo painel (DEC-M-129): dá e tira pontos de Liga do mês, muda a liga da própria casa e desfaz.
-- O que se confere: só admin usa (quem não é recebe "acesso negado" do banco), mexe só na casa do admin, os pontos entram na
-- conta da Liga (nunca abaixo de zero), mudar a liga tira a casa do grupo antigo e tudo vai para o admin_log.
-- Pessoas de mentira, banco local descartável, tudo numa transação que se desfaz. Nenhum dado real.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(14);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a227-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','adm@teste.invalid'),
  ('00000000-0000-4000-a227-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','bia@teste.invalid');
insert into app_admins (user_id, created_at) values ('00000000-0000-4000-a227-000000000001', now());

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;
create temp table ids (nome text primary key, id uuid);
grant all on ids to authenticated;
create temp table res (n int primary key, r json);
grant all on res to authenticated;

select pg_temp.entrar('00000000-0000-4000-a227-000000000001');
insert into ids select 'adm', (public.create_household('Casa do admin', 'Adm')).id;
select pg_temp.entrar('00000000-0000-4000-a227-000000000002');
insert into ids select 'bia', (public.create_household('Casa da Bia', 'Bia')).id;

-- quem não é admin: o banco recusa tudo
select throws_ok($$select public.admin_liga_pontos(100)$$, 'P0001', 'acesso negado', 'quem não é admin não dá pontos');
select throws_ok($$select public.admin_liga_mudar(3)$$, 'P0001', 'acesso negado', 'quem não é admin não muda a liga');
select throws_ok($$select public.admin_liga()$$, 'P0001', 'acesso negado', 'quem não é admin não vê o teste da Liga');
select throws_ok($$select public.admin_liga_zerar()$$, 'P0001', 'acesso negado', 'quem não é admin não desfaz');

-- o admin dá 150 pontos e tira 30: a Liga conta 120
select pg_temp.entrar('00000000-0000-4000-a227-000000000001');
select lives_ok($$select public.admin_liga_pontos(150, 'testar subir')$$, 'o admin dá 150 pontos');
select public.admin_liga_pontos(-30);
select throws_ok($$select public.admin_liga_pontos(5000)$$, 'P0001', 'use de -1000 a 1000 pontos', 'mais de 1000 de uma vez, não');
insert into res values (1, public.admin_liga());
select is((select (r->>'pts')::int from res where n = 1), 120, 'a Liga do mês soma os pontos de teste');
select is((select (r->>'teste')::int from res where n = 1), 120, 'o painel mostra os pontos de teste do mês');

-- tirar mais do que tem não deixa a casa negativa
select public.admin_liga_pontos(-500);
insert into res values (2, public.admin_liga());
select is((select (r->>'pts')::int from res where n = 2), 0, 'a Liga nunca fica abaixo de zero');

-- mudar a liga: sobe na hora, guarda a subida e sai do grupo da liga antiga
select public.admin_liga_mudar(4);
reset role;
select is((select league::int from households where id = (select id from ids where nome = 'adm')), 4, 'a casa do admin vai para a liga escolhida');
select ok((select league_reached ? '4' from households where id = (select id from ids where nome = 'adm')), 'a subida fica guardada');
select is((select league::int from households where id = (select id from ids where nome = 'bia')), 0, 'a casa de outra pessoa não muda');

-- desfazer apaga os pontos de teste do mês
select pg_temp.entrar('00000000-0000-4000-a227-000000000001');
select is(public.admin_liga_zerar(), 3, 'desfazer apaga os 3 lançamentos do mês');
reset role;
select is((select count(*)::int from admin_log where admin_id = '00000000-0000-4000-a227-000000000001'
           and action in ('liga_pontos', 'liga_mudar', 'liga_zerar')), 5, 'tudo fica no histórico do admin');

select * from finish();
rollback;
