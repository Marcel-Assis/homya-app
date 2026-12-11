-- v212: a Liga em grupos de até 20 casas da mesma liga; no fechamento sobem as primeiras (com ponto) e descem as últimas,
-- sem voltar ao Bronze. Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(9);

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
from generate_series(1, 6) i;
insert into casas (n, u) select i, ('00000000-0000-4000-a212-00000000000' || i)::uuid from generate_series(1, 6) i;

do $$
declare c record;
begin
  for c in select * from casas order by n loop
    perform pg_temp.entrar(c.u);
    update casas set id = (public.create_household('Casa ' || c.n, 'P' || c.n)).id where n = c.n;
    reset role;
  end loop;
end $$;
update households set rank_public = true, league = 3 where id in (select id from casas);

do $$
declare c record;
begin
  for c in select * from casas order by n loop
    perform pg_temp.entrar(c.u);
    insert into rk values (c.n, public.house_ranking());
    reset role;
  end loop;
end $$;

select is((select count(distinct grp)::int from private.liga_grupos where household_id in (select id from casas)), 1, 'as 6 casas da mesma liga caem no mesmo grupo');
select is((select (r->>'houses')::int from rk where n = 6), 6, 'o ranking mostra as 6 casas do grupo');
select is((select (r->>'up')::int from rk where n = 6), 2, 'num grupo de 6, sobem 2');
select is((select (r->>'down')::int from rk where n = 6), 1, 'num grupo de 6, desce 1');
select is((select count(*)::int from households where id in (select id from casas) and league = 3), 6, 'a liga não muda durante o mês');

-- o fechamento do mês passado: ninguém pontuou, então ninguém sobe; a última desce uma liga
update private.liga_grupos set mes = (month_start_sp() - interval '1 month')::date where household_id in (select id from casas);
select lives_ok($$select public.close_house_month()$$, 'fecha o mês');
select is((select count(*)::int from households where id in (select id from casas) and league = 2), 1, 'a última do grupo desce para a liga de baixo');
select is((select count(*)::int from households where id in (select id from casas) and league = 0), 0, 'ninguém volta ao Bronze');
select public.close_house_month();
select is((select count(*)::int from households where id in (select id from casas) and league = 2), 1, 'fechar de novo não desce outra vez');

select * from finish();
rollback;
