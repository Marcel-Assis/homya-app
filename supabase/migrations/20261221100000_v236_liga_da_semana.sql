-- v236: a Liga da semana (Gus, 21/12/2026, thread "Melhorar a retenção do Homya", print C, DEC-M-207). A Liga estava parada:
-- em dezembro só 8 casas concluíram tarefas, 17 de 22 pessoas no Bronze, e a disputa do mês não lembrava ninguém de voltar. Agora:
--   * a temporada é a SEMANA (segunda a domingo, horário de São Paulo); o fechamento roda na segunda às 00:05 (03:05 UTC);
--   * grupos de até 5 casas da mesma liga e do mesmo tamanho (quem mora sozinho só com quem mora sozinho);
--   * num grupo de 4 ou 5 casas sobem as 2 primeiras (com ponto) e desce a última (nunca abaixo do Bronze); com 3, sobe a primeira;
--     com menos de 3, sobe quem fizer a marca da semana (private.liga_marcas_semana), e ninguém desce;
--   * tudo dá ponto na Liga: tarefa (como antes), conta paga (10 pts, até 3 por dia) e hábito registrado (5 pts por hábito, até 4
--     por dia); compra já pontuava pela "Ida ao mercado". O teto do dia segue em 60 pts por pessoa;
--   * a casa que pontua entra sozinha no grupo da semana (antes só entrava ao abrir a página da Liga).
-- Os pontos novos valem SÓ para a Liga (private.liga_pontos): pontos de prêmios, harmonia, ranking de pessoas e o resto continuam em
-- valid_points como sempre. As colunas mes/month das tabelas da liga passam a guardar o início da temporada (a segunda-feira).
-- Desfazer: as funções como na v212/v227, o agendamento 16 de volta para '5 3 1 * *' e drop de liga_marcas_semana, liga_pontos,
-- liga_placar e da coluna private.liga_grupos.solo.

-- a segunda-feira da semana em São Paulo
create or replace function public.season_start_sp()
returns date language sql stable set search_path = public as $$
  select date_trunc('week', now() at time zone 'America/Sao_Paulo')::date
$$;
revoke all on function public.season_start_sp() from public, anon;
grant execute on function public.season_start_sp() to authenticated, service_role;

-- a marca de cada liga em pontos por morador na semana (a do mês dividida por 4)
create or replace function private.liga_marcas_semana()
returns integer[] language sql immutable set search_path = public as $$ select array[0, 10, 25, 45, 70, 100, 135, 175, 215, 250] $$;
revoke all on function private.liga_marcas_semana() from public, anon, authenticated;

-- os pontos da Liga de cada pessoa por dia: as tarefas (house_valid_points, como sempre), as contas pagas e os hábitos registrados
create or replace function private.liga_pontos(p_house uuid, p_from date, p_to date)
returns table (user_id uuid, day date, pts integer)
language sql stable security definer set search_path = public as $$
  with t as (
    select v.user_id, v.day, v.pts from private.house_valid_points(p_house, p_from, p_to) v
  ), c as (
    -- conta paga por quem pagou, no dia em que pagou (não conta a conta "só eu" de outra pessoa nem a deixada no mês)
    select bp.paid_by as user_id, bp.paid_on as day, least(3, count(*)) * 10 as pts
    from bill_payments bp join bills b on b.id = bp.bill_id
    where bp.household_id = p_house and bp.paid and bp.paid_by is not null and not coalesce(bp.left_unpaid, false)
      and bp.paid_on >= p_from and bp.paid_on < p_to and (not b.private or b.created_by = bp.paid_by)
    group by 1, 2
  ), h as (
    -- hábito registrado: um por hábito por dia, até 4 (o que é registrado é só o fato de ter feito, nunca o que foi)
    select e.user_id, e.on_day as day, least(4, count(distinct e.goal_id)) * 5 as pts
    from goal_entries e
    where e.household_id = p_house and e.user_id is not null and e.on_day >= p_from and e.on_day < p_to
    group by 1, 2
  ), tudo as (select * from t union all select * from c union all select * from h)
  select x.user_id, x.day, least(60, sum(x.pts))::int from tudo x
  join members m on m.user_id = x.user_id and m.household_id = p_house
  group by 1, 2
$$;
revoke all on function private.liga_pontos(uuid, date, date) from public, anon, authenticated, service_role;

-- o placar da semana: a média de pontos de quem pontuou, mais os pontos de teste do admin (nunca abaixo de zero)
create or replace function private.liga_placar(p_from date, p_to date, p_extra uuid default null)
returns table (household_id uuid, pts integer, active integer, members integer)
language sql stable security definer set search_path = public as $$
  with hs0 as (
    select distinct c.household_id from completions c
     where c.completed_at >= (p_from::timestamp at time zone 'America/Sao_Paulo') and c.completed_at < (p_to::timestamp at time zone 'America/Sao_Paulo') and not c.private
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

-- quantas sobem e quantas descem num grupo de n casas na liga lg: 4 ou 5 casas, 2 sobem e 1 desce; 3 casas, 1 sobe; menos, pela marca
create or replace function private.liga_vagas(n int, lg smallint)
returns table (sobem int, descem int)
language sql immutable set search_path = public as $$
  select case when n >= 4 then 2 when n = 3 then 1 else 0 end,
         case when n >= 4 and lg > 0 then 1 else 0 end
$$;

-- o tamanho da casa no grupo: quem mora sozinho (uma pessoa, ou marcou que mora sozinho) só disputa com quem mora sozinho
alter table private.liga_grupos add column if not exists solo boolean not null default false;
drop index if exists private.liga_grupos_grupo;
create index if not exists liga_grupos_grupo on private.liga_grupos (mes, league, solo, grp);

create or replace function private.liga_grupo_da_casa(p_h uuid, p_mes date)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_lg smallint; v_solo boolean; g int;
begin
  select grp into g from private.liga_grupos where mes = p_mes and household_id = p_h;
  if g is not null then return g; end if;
  select league, coalesce(lives_alone, false) or (select count(*) from members m where m.household_id = p_h) <= 1
    into v_lg, v_solo from households where id = p_h;
  perform pg_advisory_xact_lock(hashtext('liga_grupos'), v_lg);
  select lg.grp into g from private.liga_grupos lg
   where lg.mes = p_mes and lg.league = v_lg and lg.solo = v_solo group by lg.grp having count(*) < 5 order by lg.grp limit 1;
  if g is null then
    -- o número do grupo é único na liga (os de quem mora sozinho e os das casas maiores não se misturam)
    select coalesce(max(lg.grp), 0) + 1 into g from private.liga_grupos lg where lg.mes = p_mes and lg.league = v_lg;
  end if;
  insert into private.liga_grupos (mes, household_id, league, grp, solo) values (p_mes, p_h, v_lg, g, v_solo) on conflict do nothing;
  return g;
end $$;
revoke all on function private.liga_grupo_da_casa(uuid, date) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.house_ranking()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); v_m date := season_start_sp(); v_end date; pub boolean; v_lg smallint; mypts int; mypos int; n int;
        g int; v_up int := 0; v_down int := 0; res json;
begin
  if h is null then return null; end if;
  v_end := v_m + 7;
  select rank_public, league into pub, v_lg from households where id = h;
  -- a semana que passou fecha antes de a casa entrar num grupo da semana nova (senão entraria com a liga antiga, antes do agendamento)
  if not exists (select 1 from private.liga_fechada where mes = v_m - 7)
     and exists (select 1 from private.liga_grupos where mes = v_m - 7) then
    perform public.close_house_month();
    select league into v_lg from households where id = h;
  end if;
  -- as casas públicas que já pontuaram na semana entram nos grupos sem precisar abrir a Liga (a disputa se mexe sozinha)
  perform private.liga_grupo_da_casa(b.household_id, v_m)
     from private.liga_placar(v_m, v_end) b join households x on x.id = b.household_id
    where x.rank_public and b.pts > 0 and not exists (select 1 from private.liga_grupos lg where lg.mes = v_m and lg.household_id = b.household_id);
  if pub then g := private.liga_grupo_da_casa(h, v_m); end if;
  drop table if exists _mb;
  create temp table _mb on commit drop as
    select x.id as household_id, coalesce(b.pts, 0) as pts, coalesce(b.active, 0) as active,
           coalesce(b.members, (select count(*) from members m where m.household_id = x.id))::int as members
    from households x
    left join private.liga_placar(v_m, v_end, h) b on b.household_id = x.id
    where x.id = h
       or (pub and x.rank_public and exists (select 1 from private.liga_grupos lg where lg.mes = v_m and lg.league = v_lg and lg.grp = g and lg.household_id = x.id));
  select b.pts into mypts from _mb b where b.household_id = h;
  drop table if exists _mr;
  create temp table _mr on commit drop as
    select row_number() over (order by b.pts desc, b.active desc, x.created_at) as pos, b.*
    from _mb b join households x on x.id = b.household_id;
  select pos into mypos from _mr where household_id = h;
  n := (select count(*) from _mr);
  select v.sobem, v.descem into v_up, v_down from private.liga_vagas(n, v_lg) v;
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

-- o fechamento da semana (o nome ficou close_house_month para o agendamento e o app; p_month = a segunda-feira da semana)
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
           case when b.grp is not null then row_number() over (partition by b.lg0, b.grp order by b.pts desc, b.active desc, b.created_at) end as pos,
           case when b.grp is not null then count(*) over (partition by b.lg0, b.grp) end as casas
    from base b;

  insert into house_seasons (household_id, month, league, pos, houses, pts, mvp, mvp_pts)
  select f.household_id, v_m, f.lg0, f.pos, f.casas, f.pts, t.user_id, t.s
  from _mf f
  left join lateral (select v.user_id, sum(v.pts)::int as s from private.liga_pontos(f.household_id, v_m, v_end) v
                     group by v.user_id order by sum(v.pts) desc limit 1) t on true
  where f.pts > 0 or f.grp is not null
  on conflict (household_id, month) do nothing;
  get diagnostics n = row_count;

  -- o pódio do grupo (com 3 casas ou mais): as molduras e faixas de pódio de sempre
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

  -- sobe e desce (só no fechamento da semana que acabou de passar, uma vez): grupo de 3 ou mais pela posição; senão, pela marca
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

-- testar a Liga pelo painel do admin, agora na semana
CREATE OR REPLACE FUNCTION public.admin_liga_pontos(p_pts integer, p_motivo text DEFAULT NULL::text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare h uuid;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  h := my_household();
  if h is null then raise exception 'você não está numa casa'; end if;
  if p_pts is null or p_pts = 0 or p_pts < -1000 or p_pts > 1000 then raise exception 'use de -1000 a 1000 pontos'; end if;
  insert into private.liga_pontos_teste (household_id, mes, pts, admin_id, motivo)
  values (h, season_start_sp(), p_pts, auth.uid(), left(p_motivo, 200));
  insert into admin_log (admin_id, action, detail, created_at)
  values (auth.uid(), 'liga_pontos', jsonb_build_object('casa', h, 'pts', p_pts, 'motivo', left(p_motivo, 200)), now());
end $function$;

CREATE OR REPLACE FUNCTION public.admin_liga()
 RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare h uuid; v_m date := season_start_sp(); rk json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  h := my_household();
  if h is null then raise exception 'você não está numa casa'; end if;
  rk := house_ranking();
  return json_build_object(
    'casa', (select name from households where id = h),
    'league', (select league from households where id = h),
    'publica', (select rank_public from households where id = h),
    'pts', rk->'pts', 'pos', (select (r->>'pos')::int from json_array_elements(rk->'rows') r where (r->>'me')::boolean limit 1),
    'casas', rk->'houses', 'up', rk->'up', 'down', rk->'down', 'marks', private.liga_marcas_semana(),
    'teste', coalesce((select sum(t.pts) from private.liga_pontos_teste t where t.household_id = h and t.mes = v_m), 0)::int,
    'hist', coalesce((select json_agg(json_build_object('em', l.created_at, 'acao', l.action, 'd', l.detail) order by l.created_at desc)
              from (select * from admin_log l where l.action in ('liga_pontos', 'liga_mudar', 'liga_zerar') and l.detail->>'casa' = h::text
                    order by l.created_at desc limit 10) l), '[]'::json));
end $function$;

CREATE OR REPLACE FUNCTION public.admin_liga_mudar(p_liga integer)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare h uuid; v_lg smallint;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  h := my_household();
  if h is null then raise exception 'você não está numa casa'; end if;
  if p_liga is null or p_liga < 0 or p_liga > 9 then raise exception 'liga inválida'; end if;
  select league into v_lg from households where id = h;
  if v_lg = p_liga then return; end if;
  update households set league = p_liga, league_since = season_start_sp(), league_best = greatest(league_best, p_liga::smallint),
         league_reached = case when p_liga > v_lg then league_reached || jsonb_build_object(p_liga::text, season_start_sp()) else league_reached end
   where id = h;
  -- o grupo da semana era da liga antiga: sai dele e entra num da liga nova na próxima vez que a Liga abrir
  delete from private.liga_grupos where mes = season_start_sp() and household_id = h;
  insert into admin_log (admin_id, action, detail, created_at)
  values (auth.uid(), 'liga_mudar', jsonb_build_object('casa', h, 'de', v_lg, 'para', p_liga), now());
end $function$;

CREATE OR REPLACE FUNCTION public.admin_liga_zerar()
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare h uuid; n int;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  h := my_household();
  if h is null then raise exception 'você não está numa casa'; end if;
  delete from private.liga_pontos_teste where household_id = h and mes = season_start_sp();
  get diagnostics n = row_count;
  insert into admin_log (admin_id, action, detail, created_at)
  values (auth.uid(), 'liga_zerar', jsonb_build_object('casa', h, 'apagados', n), now());
  return n;
end $function$;

-- o fechamento passa a rodar toda segunda às 00:05 de São Paulo (03:05 UTC)
do $$ begin
  perform cron.alter_job(j.jobid, schedule => '5 3 * * 1') from cron.job j where j.command ilike '%close_house_month%';
end $$;
