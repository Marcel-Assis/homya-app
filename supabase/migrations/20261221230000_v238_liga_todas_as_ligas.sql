-- v238: a Liga começa para todo mundo na segunda (Marcel, 21/12/2026, thread "Corrigir entrada das casas na liga"):
-- "todos os elos disputam entre si independente do ranking, não precisa ter mais casas no bronze pra liga começar".
-- Na primeira semana da v236 a casa de uma pessoa do Marcel ficou sozinha no grupo ("nenhuma outra casa do grupo pontuou") e sem pontos.
-- Três causas, três mudanças:
--   * o grupo era da mesma liga e do mesmo tamanho: com poucas casas, cada liga virava um grupo de 1. Agora o grupo junta TODAS as casas,
--     de todas as ligas e de todos os tamanhos (Marcel, 22/12: "Junte todas as casas"; a média é por morador, então casa de 1 e de 5 se
--     comparam). Cada casa sobe ou desce a partir da própria liga. A coluna solo continua gravada, só para consulta;
--   * só entrava no grupo quem já tinha pontuado na semana, então na segunda a casa ficava sozinha. Agora entram também as casas públicas
--     que usaram o app nos últimos 14 dias (tarefa, conta paga ou hábito), na ordem da liga (as de liga parecida ficam juntas);
--   * a tarefa "só eu" não contava. Numa casa de uma pessoa tudo é dela: agora conta na Liga (só a Liga: meta, prêmios e o resto ficam
--     como antes). Numa casa com mais gente o "só eu" continua fora, como sempre.
-- Desfazer: as funções como na v236/v237 (liga_pontos da v237) e drop de private.liga_tarefas.

-- as tarefas da Liga: as mesmas regras de house_valid_points (2 por título por dia, 3 rápidas por dia, até 60 pts), mais a tarefa
-- "só eu" quando a casa tem uma pessoa só
create or replace function private.liga_tarefas(p_house uuid, p_from date, p_to date)
returns table (user_id uuid, day date, pts integer)
language sql stable security definer set search_path = public as $$
  with um as (select count(*) <= 1 as so from members m where m.household_id = p_house),
  c as (
    select c.user_id, c.points, c.title, (c.completed_at at time zone 'America/Sao_Paulo')::date as day,
           row_number() over (partition by c.user_id, (c.completed_at at time zone 'America/Sao_Paulo')::date, lower(c.title) order by c.completed_at) as rn,
           c.task_id, t.created_at as t_created, c.completed_at
    from completions c left join tasks t on t.id = c.task_id
    where c.household_id = p_house
      and c.completed_at >= (p_from::timestamp at time zone 'America/Sao_Paulo') and c.completed_at < (p_to::timestamp at time zone 'America/Sao_Paulo')
      and (not c.private or (select so from um))
  ), marc as (
    select *, (task_id is null and title in ('Ida ao mercado', 'Missão em dupla'))
              or (t_created is not null and completed_at - t_created >= interval '10 minutes') as folgada
    from c where rn <= 2
  ), num as (
    select *, case when folgada then 0 else row_number() over (partition by user_id, day, folgada order by completed_at) end as qn
    from marc
  ), ok as (select * from num where folgada or qn <= 3)
  select user_id, day, least(60, sum(points))::int from ok group by user_id, day
$$;
revoke all on function private.liga_tarefas(uuid, date, date) from public, anon, authenticated, service_role;

-- os pontos da Liga (como na v237), com as tarefas de liga_tarefas
create or replace function private.liga_pontos(p_house uuid, p_from date, p_to date)
returns table (user_id uuid, day date, pts integer)
language sql stable security definer set search_path = public as $$
  with t as (
    select v.user_id, v.day, v.pts from private.liga_tarefas(p_house, p_from, p_to) v
  ), c as (
    select bp.paid_by as user_id, bp.paid_on as day, least(3, count(*)) * 10 as pts
    from bill_payments bp join bills b on b.id = bp.bill_id
    where bp.household_id = p_house and bp.paid and bp.paid_by is not null and not coalesce(bp.left_unpaid, false)
      and bp.paid_on >= p_from and bp.paid_on < p_to and (not b.private or b.created_by = bp.paid_by)
    group by 1, 2
  ), h as (
    select e.user_id, e.on_day as day, least(4, count(distinct e.goal_id)) * 5 as pts
    from goal_entries e join goals g on g.id = e.goal_id
    where e.household_id = p_house and e.user_id is not null and e.on_day >= p_from and e.on_day < p_to
      and g.kind not in ('save', 'debt', 'mood', 'cycle', 'weight', 'number') and coalesce(e.amount, 0) > 0
    group by 1, 2
  ), tudo as (select * from t union all select * from c union all select * from h)
  select x.user_id, x.day, least(60, sum(x.pts))::int from tudo x
  join members m on m.user_id = x.user_id and m.household_id = p_house
  group by 1, 2
$$;
revoke all on function private.liga_pontos(uuid, date, date) from public, anon, authenticated, service_role;

-- o placar da semana (como na v236): a casa de uma pessoa entra também pela tarefa "só eu"
create or replace function private.liga_placar(p_from date, p_to date, p_extra uuid default null)
returns table (household_id uuid, pts integer, active integer, members integer)
language sql stable security definer set search_path = public as $$
  with hs0 as (
    select distinct c.household_id from completions c
     where c.completed_at >= (p_from::timestamp at time zone 'America/Sao_Paulo') and c.completed_at < (p_to::timestamp at time zone 'America/Sao_Paulo')
       and (not c.private or (select count(*) from members m where m.household_id = c.household_id) <= 1)
    union select bp.household_id from bill_payments bp where bp.paid and bp.paid_on >= p_from and bp.paid_on < p_to
    union select e.household_id from goal_entries e where e.on_day >= p_from and e.on_day < p_to
  ), vp as (
    select hs0.household_id, v.user_id, sum(v.pts) as pts
    from hs0 cross join lateral private.liga_pontos(hs0.household_id, p_from, p_to) v
    group by 1, 2
  ), bt as (
    select t.household_id, sum(t.pts) as pts from private.liga_pontos_teste t
    where t.mes >= p_from and t.mes < p_to group by 1
  ), hs as (select distinct vp.household_id from vp union select bt.household_id from bt union select p_extra where p_extra is not null)
  select hs.household_id,
         greatest(0, coalesce(round(sum(vp.pts)::numeric / nullif(count(vp.user_id), 0)), 0)
                     + coalesce((select bt.pts from bt where bt.household_id = hs.household_id), 0))::int,
         count(vp.user_id)::int,
         (select count(*) from members m where m.household_id = hs.household_id)::int
  from hs left join vp on vp.household_id = hs.household_id
  group by hs.household_id
$$;
revoke all on function private.liga_placar(date, date, uuid) from public, anon, authenticated, service_role;

-- o grupo da casa na semana: de todas as ligas e de todos os tamanhos; o número do grupo é único na semana
create or replace function private.liga_grupo_da_casa(p_h uuid, p_mes date)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_lg smallint; v_solo boolean; g int;
begin
  select grp into g from private.liga_grupos where mes = p_mes and household_id = p_h;
  if g is not null then return g; end if;
  select league, coalesce(lives_alone, false) or (select count(*) from members m where m.household_id = p_h) <= 1
    into v_lg, v_solo from households where id = p_h;
  perform pg_advisory_xact_lock(hashtext('liga_grupos'), 0);
  select lg.grp into g from private.liga_grupos lg
   where lg.mes = p_mes group by lg.grp having count(*) < 5 order by lg.grp limit 1;
  if g is null then
    select coalesce(max(lg.grp), 0) + 1 into g from private.liga_grupos lg where lg.mes = p_mes;
  end if;
  insert into private.liga_grupos (mes, household_id, league, grp, solo) values (p_mes, p_h, v_lg, g, v_solo) on conflict do nothing;
  return g;
end $$;
revoke all on function private.liga_grupo_da_casa(uuid, date) from public, anon, authenticated;
create index if not exists liga_grupos_semana on private.liga_grupos (mes, grp);

-- quem usou o app nos últimos 14 dias (tarefa, conta paga ou hábito): entra no grupo já na segunda
create or replace function private.liga_ativa(p_h uuid, p_desde date)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from completions c where c.household_id = p_h and c.completed_at >= (p_desde::timestamp at time zone 'America/Sao_Paulo'))
      or exists (select 1 from bill_payments bp where bp.household_id = p_h and bp.paid and bp.paid_on >= p_desde)
      or exists (select 1 from goal_entries e where e.household_id = p_h and e.on_day >= p_desde)
$$;
revoke all on function private.liga_ativa(uuid, date) from public, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.house_ranking()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); v_m date := season_start_sp(); v_end date; pub boolean; v_lg smallint; mypts int; mypos int; n int;
        g int; v_up int := 0; v_down int := 0; v_ult smallint; res json;
begin
  if h is null then return null; end if;
  v_end := v_m + 7;
  select rank_public, league into pub, v_lg from households where id = h;
  if not exists (select 1 from private.liga_fechada where mes = v_m - 7)
     and exists (select 1 from private.liga_grupos where mes = v_m - 7) then
    perform public.close_house_month();
    select league into v_lg from households where id = h;
  end if;
  -- as casas públicas que pontuaram na semana ou usaram o app nos últimos 14 dias entram nos grupos sem precisar abrir a Liga,
  -- das ligas mais altas para as mais baixas (assim as de liga parecida ficam no mesmo grupo)
  perform private.liga_grupo_da_casa(z.id, v_m) from (
    select x.id from households x
     where x.rank_public and not exists (select 1 from private.liga_grupos lg where lg.mes = v_m and lg.household_id = x.id)
       and (x.id in (select b.household_id from private.liga_placar(v_m, v_end) b where b.pts > 0) or private.liga_ativa(x.id, v_m - 14))
     order by x.league desc, x.created_at) z;
  if pub then g := private.liga_grupo_da_casa(h, v_m); end if;
  drop table if exists _mb;
  create temp table _mb on commit drop as
    select x.id as household_id, coalesce(b.pts, 0) as pts, coalesce(b.active, 0) as active,
           coalesce(b.members, (select count(*) from members m where m.household_id = x.id))::int as members
    from households x
    left join private.liga_placar(v_m, v_end, h) b on b.household_id = x.id
    where x.id = h
       or (pub and x.rank_public and exists (select 1 from private.liga_grupos lg where lg.mes = v_m and lg.grp = g and lg.household_id = x.id));
  select b.pts into mypts from _mb b where b.household_id = h;
  drop table if exists _mr;
  create temp table _mr on commit drop as
    select row_number() over (order by b.pts desc, b.active desc, x.created_at) as pos, b.*
    from _mb b join households x on x.id = b.household_id;
  select pos into mypos from _mr where household_id = h;
  n := (select count(*) from _mr);
  -- desce a última, se ela não estiver no Bronze (cada casa desce a partir da própria liga)
  select x.league into v_ult from _mr m join households x on x.id = m.household_id where m.pos = n;
  select v.sobem, v.descem into v_up, v_down from private.liga_vagas(n, coalesce(v_ult, 0)::smallint) v;
  select json_build_object(
    'ws', v_m, 'ends_at', (v_end::timestamp at time zone 'America/Sao_Paulo'), 'league', v_lg, 'pts', mypts, 'marks', private.liga_marcas_semana(),
    'best', (select greatest(v_lg, league_best) from households where id = h), 'since', (select league_since from households where id = h),
    'public', pub, 'up', v_up, 'down', v_down, 'mix', null, 'grupos', true, 'semana', true,
    'reached', (select league_reached from households where id = h),
    'rows', coalesce((select json_agg(z order by z.pos) from (
        select m.pos, x.id, x.name, x.avatar, x.frame, x.house_title as title, x.harmony, x.league::smallint as lg, m.pts, m.active, m.members, x.id = h as me,
               (select json_agg(a.avatar) from (select mm.avatar from members mm where mm.household_id = x.id and (mm.role <> 'dependent' or coalesce((mm.perms->>'global_rank')::boolean, false))
                 and (x.id = h or coalesce((select s.rank_public from user_state s where s.user_id = mm.user_id), true)) order by mm.created_at limit 4) a) as avatars
        from _mr m join households x on x.id = m.household_id
        order by m.pos) z), '[]'::json),
    'houses', n
  ) into res;
  return res;
end $function$
;

-- o fechamento da semana (como na v236), com o grupo de todas as ligas: a posição é no grupo, e cada casa sobe ou desce da própria liga
CREATE OR REPLACE FUNCTION public.close_house_month(p_month date DEFAULT NULL::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_m date := coalesce(p_month, season_start_sp() - 7); v_end date; n int; marcas int[] := private.liga_marcas_semana();
begin
  v_end := v_m + 7;
  drop table if exists _mf;
  create temp table _mf on commit drop as
    with base as (
      select x.id as household_id, x.league as lg0, x.created_at, g.grp, coalesce(b.pts, 0) as pts, coalesce(b.active, 0) as active
      from households x
      left join private.liga_grupos g on g.mes = v_m and g.household_id = x.id and x.rank_public
      left join private.liga_placar(v_m, v_end) b on b.household_id = x.id
      where g.grp is not null or b.pts > 0
    )
    select b.*,
           case when b.grp is not null then row_number() over (partition by b.grp order by b.pts desc, b.active desc, b.created_at) end as pos,
           case when b.grp is not null then count(*) over (partition by b.grp) end as casas
    from base b;

  insert into house_seasons (household_id, month, league, pos, houses, pts, mvp, mvp_pts)
  select f.household_id, v_m, f.lg0, f.pos, f.casas, f.pts, t.user_id, t.s
  from _mf f
  left join lateral (select v.user_id, sum(v.pts)::int as s from private.liga_pontos(f.household_id, v_m, v_end) v
                     group by v.user_id order by sum(v.pts) desc limit 1) t on true
  where f.pts > 0 or f.grp is not null
  on conflict (household_id, month) do nothing;
  get diagnostics n = row_count;

  insert into house_unlocks (household_id, item)
  select s.household_id, i.item from house_seasons s
  cross join lateral (values ('frame:bronze', 3), ('banner:sunset', 3), ('banner:jade', 3), ('title:top3', 3), ('frame:silver', 2), ('frame:gold', 1), ('banner:gold', 1), ('title:champ', 1)) as i(item, maxpos)
  where s.month = v_m and s.houses >= 3 and s.pos <= i.maxpos
  on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select s.household_id, 'banner:ocean' from house_seasons s where s.month = v_m and s.league >= 3 on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select s.household_id, i.item from house_seasons s cross join (values ('frame:aurora'), ('banner:aurora')) as i(item)
  where s.month = v_m and (select count(*) from house_seasons x where x.household_id = s.household_id and x.pos <= 3 and x.houses >= 3) >= 3
  on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select s.household_id, 'frame:legend' from house_seasons s where s.month = v_m and s.league = 9 on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select s.household_id, 'title:dynasty' from house_seasons s where s.month = v_m and s.league = 9
     and (select count(*) from house_seasons x where x.household_id = s.household_id and x.league = 9 and x.month >= v_m - 14) >= 3
  on conflict do nothing;

  if v_m = season_start_sp() - 7 and not exists (select 1 from private.liga_fechada where mes = v_m) then
    insert into private.liga_fechada (mes) values (v_m);
    with mov as (
      select f.household_id, f.lg0,
             case
               when f.casas >= 3 and f.pos <= v.sobem and f.pts > 0 then least(9, f.lg0 + 1)
               when f.casas >= 3 and f.pos > f.casas - v.descem then greatest(0, f.lg0 - 1)
               when coalesce(f.casas, 0) < 3 and f.lg0 < 9 and f.pts >= marcas[f.lg0 + 2] then f.lg0 + 1
               else f.lg0
             end::smallint as lg1
      from _mf f cross join lateral private.liga_vagas(coalesce(f.casas, 0)::int, f.lg0) v
    )
    update households x set league = m.lg1, league_since = season_start_sp(), league_best = greatest(x.league_best, m.lg1),
           league_reached = case when m.lg1 > m.lg0 then x.league_reached || jsonb_build_object(m.lg1::text, season_start_sp()) else x.league_reached end
      from mov m where m.household_id = x.id and m.lg1 <> m.lg0;
  end if;
  return n;
end $function$
;
