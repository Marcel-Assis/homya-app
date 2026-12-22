-- v238 (Marcel, 21-22/12/2026): o grupo da Liga junta todas as ligas e todos os tamanhos de casa, as casas que usaram o app nos últimos
-- 14 dias entram já na segunda e, numa casa de uma pessoa, a tarefa "só eu" conta. Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(8);

create function pg_temp.entrar(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true),
         set_config('request.headers', '', true),
         set_config('role', 'authenticated', true);
$$;
grant execute on function pg_temp.entrar(uuid) to authenticated;
create temp table casas (n int primary key, u uuid, id uuid);
grant all on casas to authenticated;
create temp table rk (n int primary key, r json);
grant all on rk to authenticated;

insert into auth.users (id, instance_id, aud, role, email)
select ('00000000-0000-4000-a238-00000000000' || i)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'l' || i || '@teste.invalid'
from generate_series(1, 5) i;
insert into casas (n, u) select i, ('00000000-0000-4000-a238-00000000000' || i)::uuid from generate_series(1, 5) i;

do $$
declare c record;
begin
  for c in select * from casas where n <= 4 order by n loop
    perform pg_temp.entrar(c.u);
    update casas set id = (public.create_household('Casa ' || c.n, 'P' || c.n)).id where n = c.n;
    reset role;
  end loop;
end $$;
-- a pessoa 5 mora na casa 4: a casa 4 tem 2 pessoas
insert into members (household_id, user_id, display_name, role) select id, (select u from casas where n = 5), 'P5', 'admin' from casas where n = 4;
-- casa 1: Bronze; casa 2: Ouro; casa 3: Bronze, sem usar o app; casa 4: duas pessoas
update households set rank_public = true, league = 0 where id in (select id from casas);
update households set league = 2 where id = (select id from casas where n = 2);

-- casa 1 (uma pessoa) concluiu uma tarefa "só eu" nesta semana; casa 4 (duas pessoas) também
insert into completions (household_id, user_id, title, points, completed_at, private)
select id, u, 'Lavar a louça', 10, (season_start_sp()::timestamp + interval '12 hours') at time zone 'America/Sao_Paulo', true from casas where n in (1, 4);
-- casa 2 usou o app na semana passada, mas ainda não nesta
insert into completions (household_id, user_id, title, points, completed_at, private)
select id, u, 'Regar as plantas', 10, (season_start_sp()::timestamp - interval '3 days') at time zone 'America/Sao_Paulo', false from casas where n = 2;

select is((select pts from private.liga_placar(season_start_sp(), season_start_sp() + 7) where household_id = (select id from casas where n = 1)), 10,
          'na casa de uma pessoa, a tarefa "só eu" dá ponto na Liga');
select is((select pts from private.liga_placar(season_start_sp(), season_start_sp() + 7) where household_id = (select id from casas where n = 4)), null,
          'na casa com mais gente, a tarefa "só eu" continua fora');

do $$ begin perform pg_temp.entrar((select u from casas where n = 1)); insert into rk values (1, public.house_ranking()); reset role; end $$;

select is((select grp from private.liga_grupos where mes = season_start_sp() and household_id = (select id from casas where n = 2)),
          (select grp from private.liga_grupos where mes = season_start_sp() and household_id = (select id from casas where n = 1)),
          'a casa do Ouro disputa no mesmo grupo da casa do Bronze');
select ok(exists (select 1 from private.liga_grupos where mes = season_start_sp() and household_id = (select id from casas where n = 2)),
          'quem usou o app nos últimos 14 dias entra no grupo já na segunda, sem pontos na semana');
select ok(not exists (select 1 from private.liga_grupos where mes = season_start_sp() and household_id = (select id from casas where n = 3)),
          'quem não usou o app fica fora até pontuar');
select is((select (r->>'houses')::int from rk where n = 1), 3, 'o ranking da casa 1 mostra as 3 casas do grupo');
select is((select (r->'rows'->0->>'id')::uuid from rk where n = 1), (select id from casas where n = 1), 'a casa 1, com ponto, lidera');
select is((select grp from private.liga_grupos where mes = season_start_sp() and household_id = (select id from casas where n = 4)),
          (select grp from private.liga_grupos where mes = season_start_sp() and household_id = (select id from casas where n = 1)),
          'a casa de 2 pessoas disputa no mesmo grupo de quem mora sozinho');

select * from finish();
rollback;
