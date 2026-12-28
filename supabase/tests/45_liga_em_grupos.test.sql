-- v212 + v236 (DEC-M-207) + v242 (DEC-M-244): a Liga da semana num ranking só com todas as casas (antes, grupos de até 5); tudo dá ponto (tarefa,
-- conta paga, hábito); no fechamento da semana sobe o quarto de cima (com ponto) e desce o de baixo, sem voltar ao Bronze. Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(15);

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
select ('00000000-0000-4000-a212-00000000000' || i)::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'c' || i || '@teste.invalid'
from generate_series(1, 7) i;
insert into casas (n, u) select i, ('00000000-0000-4000-a212-00000000000' || i)::uuid from generate_series(1, 7) i;

do $$
declare c record;
begin
  for c in select * from casas where n <= 6 order by n loop
    perform pg_temp.entrar(c.u);
    update casas set id = (public.create_household('Casa ' || c.n, 'P' || c.n)).id where n = c.n;
    reset role;
  end loop;
end $$;
-- a pessoa 7 mora na casa 6: a casa 6 tem 2 pessoas (desde a v238 disputa com as de uma pessoa; desde a v242, no mesmo ranking)
insert into members (household_id, user_id, display_name, role) select id, (select u from casas where n = 7), 'P7', 'admin' from casas where n = 6;
update households set rank_public = true, league = 3 where id in (select id from casas);

-- pontos da semana: a casa 1 pagou duas contas, a casa 2 uma; as duas registraram um hábito, que desde 28/12/2026 não dá ponto (v240, DEC-M-228)
insert into bills (household_id, title, amount, due_day, recurring, active, private, variable, created_by)
select c.id, t, 100, 10, true, true, false, false, c.u from casas c cross join unnest(array['Luz', 'Água']) t where c.n = 1
union all select id, 'Luz', 100, 10, true, true, false, false, u from casas where n = 2;
insert into bill_payments (household_id, bill_id, month, amount, paid, paid_by, paid_on)
select c.id, b.id, date_trunc('month', current_date)::date, 100, true, c.u, season_start_sp() from casas c join bills b on b.household_id = c.id where c.n in (1, 2);
insert into goals (household_id, created_by, title, kind, private) select id, u, 'Água', 'habit', true from casas where n in (1, 2);
insert into goal_entries (goal_id, household_id, user_id, amount, on_day)
select g.id, g.household_id, g.created_by, 1, season_start_sp() from goals g where g.household_id in (select id from casas where n in (1, 2));

select is((select pts from private.liga_placar(season_start_sp(), season_start_sp() + 7) where household_id = (select id from casas where n = 1)), 20,
          'cada conta paga dá 10 pontos na Liga; o hábito não dá mais (v240)');
select is((select pts from private.liga_placar(season_start_sp(), season_start_sp() + 7) where household_id = (select id from casas where n = 2)), 10,
          'o hábito "só eu" não soma (o Homya é só da casa)');
-- dinheiro guardado num objetivo também não dá ponto (v237)
insert into goals (household_id, created_by, title, kind, private) select id, u, 'Viagem', 'save', false from casas where n = 2;
insert into goal_entries (goal_id, household_id, user_id, amount, on_day)
select g.id, g.household_id, g.created_by, 50, season_start_sp() from goals g where g.kind = 'save' and g.household_id = (select id from casas where n = 2);
select is((select pts from private.liga_placar(season_start_sp(), season_start_sp() + 7) where household_id = (select id from casas where n = 2)), 10,
          'guardar dinheiro num objetivo não dá ponto');

-- só a casa 3 abre a Liga: as casas que pontuaram (1 e 2) entram sozinhas no grupo da semana
do $$ begin perform pg_temp.entrar((select u from casas where n = 3)); insert into rk values (3, public.house_ranking()); reset role; end $$;
select is((select count(*)::int from private.liga_grupos where mes = season_start_sp() and household_id in (select id from casas where n in (1, 2))), 2,
          'quem pontuou entra no grupo sem abrir a Liga');

do $$
declare c record;
begin
  for c in select * from casas where n <= 6 and n <> 3 order by n loop
    perform pg_temp.entrar(c.u);
    insert into rk values (c.n, public.house_ranking());
    reset role;
  end loop;
end $$;

select is((select count(*)::int from private.liga_grupos where mes = season_start_sp() and solo and household_id in (select id from casas)), 5,
          'as 5 casas de uma pessoa entram primeiro (pontuaram ou abriram antes)');
select is((select count(distinct grp)::int from private.liga_grupos where mes = season_start_sp() and solo and household_id in (select id from casas)), 1,
          'num grupo só');
select is((select grp from private.liga_grupos where mes = season_start_sp() and household_id = (select id from casas where n = 6)),
            (select grp from private.liga_grupos where mes = season_start_sp() and household_id = (select id from casas where n = 1)),
            'a 6ª casa entra no mesmo ranking (v242: sem limite de 5)');
select is((select (r->>'houses')::int from rk where n = 6), 6, 'o ranking mostra as 6 casas');
select is((select (r->>'up')::int from rk where n = 6), 2, 'com 6 casas, sobe o quarto de cima (2)');
select is((select (r->>'down')::int from rk where n = 6), 2, 'com 6 casas, desce o quarto de baixo (2)');
select ok((select (r->>'semana')::boolean from rk where n = 5), 'o ranking diz que a temporada é a semana');
select is((select (r->'rows'->0->>'id')::uuid from rk where n = 1), (select id from casas where n = 1), 'a casa com mais pontos lidera');

-- o fechamento da semana passada: sobem as 2 primeiras com ponto, descem as 2 últimas
update private.liga_grupos set mes = season_start_sp() - 7 where household_id in (select id from casas);
update bill_payments set paid_on = season_start_sp() - 7 where household_id in (select id from casas);
update goal_entries set on_day = season_start_sp() - 7 where household_id in (select id from casas);
select lives_ok($$select public.close_house_month()$$, 'fecha a semana');
select is((select count(*)::int from households where id in (select id from casas where n in (1, 2)) and league = 4), 2, 'as 2 primeiras sobem');
select public.close_house_month();
select is((select count(*)::int from households where id in (select id from casas) and league = 2), 2, 'as 2 últimas descem uma vez só, mesmo fechando de novo');

select * from finish();
rollback;
