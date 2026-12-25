-- v242 (Gus, 25/12/2026, DEC-M-244): a Liga é um ranking só com todas as casas; o quarto de cima sobe e o de baixo desce. Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(7);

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
select ('00000000-0000-4000-a242-00000000000' || i)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'r' || i || '@teste.invalid'
from generate_series(1, 7) i;
insert into casas (n, u) select i, ('00000000-0000-4000-a242-00000000000' || i)::uuid from generate_series(1, 7) i;

do $$
declare c record;
begin
  for c in select * from casas order by n loop
    perform pg_temp.entrar(c.u);
    update casas set id = (public.create_household('Casa ' || c.n, 'P' || c.n)).id where n = c.n;
    reset role;
  end loop;
end $$;
update households set rank_public = true, league = 0 where id in (select id from casas);
update households set league = 1 where id in (select id from casas where n in (2, 6));
-- as 7 casas usaram o app nesta semana
insert into completions (household_id, user_id, title, points, completed_at, private)
select id, u, 'Lavar a louça', 10, (season_start_sp()::timestamp + interval '12 hours') at time zone 'America/Sao_Paulo', false from casas;

select is((select sobem from private.liga_vagas(7, 1::smallint)), 2, 'com 7 casas, sobem 2');
select is((select descem from private.liga_vagas(7, 1::smallint)), 2, 'com 7 casas, descem 2');
select is((select descem from private.liga_vagas(7, 0::smallint)), 0, 'quem está no Bronze não desce');
select is((select sobem + descem from private.liga_vagas(2, 1::smallint)), 0, 'com menos de 3 casas, vale a marca');

do $$ begin perform pg_temp.entrar((select u from casas where n = 1)); insert into rk values (1, public.house_ranking()); reset role; end $$;

select is((select count(distinct grp)::int from private.liga_grupos where mes = season_start_sp() and household_id in (select id from casas)), 1,
          'as 7 casas ficam no mesmo ranking (antes, grupos de 5 deixavam 2 de fora)');
select is((select (r->>'houses')::int from rk where n = 1), 7, 'o ranking mostra as 7 casas');
select is((select (r->>'down')::int from rk where n = 1), 2, 'a zona de descida tem o quarto de baixo, mesmo com a última no Bronze');

select * from finish();
rollback;
