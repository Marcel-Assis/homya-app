-- v212: a Liga em grupos de 20 casas, com subida e descida no fim do mês (Gus, 11/12/2026, thread "Definir a estratégia comercial
-- do Plus", cartão "Grupos de 20, sobe e desce"; DEC-M-083). Antes: um ranking só de até 100 casas, a liga subia pelas marcas de
-- pontos durante o mês e todas voltavam ao Bronze no dia 1 (v169/v175). Agora:
--   * no mês, cada casa pública disputa num grupo de até 20 casas da MESMA liga (entra no grupo ao abrir a liga pela 1ª vez no mês);
--   * a liga não muda durante o mês: no fechamento, as 5 primeiras do grupo sobem uma liga (com ponto no mês) e as 5 últimas descem
--     uma (nunca abaixo do Bronze); ninguém volta ao Bronze no dia 1;
--   * grupo pequeno (menos de 5 casas, ou a casa fora do ranking): sobe quem fizer no mês a marca da próxima liga, e ninguém desce.
-- Os grupos ficam em private.liga_grupos (fora do alcance do app); league_groups (o modelo semanal antigo) não é usado.

create table if not exists private.liga_grupos (
  mes date not null,
  household_id uuid not null references public.households (id) on delete cascade,
  league smallint not null,
  grp integer not null,
  primary key (mes, household_id)
);
create index if not exists liga_grupos_grupo on private.liga_grupos (mes, league, grp);
revoke all on table private.liga_grupos from public, anon, authenticated;
-- o mês cuja subida e descida já foi feita (o fechamento pode rodar de novo sem mexer duas vezes)
create table if not exists private.liga_fechada (mes date primary key, em timestamptz not null default now());
revoke all on table private.liga_fechada from public, anon, authenticated;

-- quantas sobem e quantas descem num grupo de n casas na liga lg (5 e 5 num grupo cheio; menos de 5 casas: só pela marca, sem descer)
create or replace function private.liga_vagas(n int, lg smallint)
returns table (sobem int, descem int)
language sql immutable set search_path = public as $$
  select case when n < 5 then 0 else least(5, ceil(n / 4.0)::int) end,
         case when n < 5 or lg <= 0 then 0 else least(5, floor(n / 4.0)::int) end
$$;

-- o grupo da casa no mês: o primeiro grupo da liga dela com vaga, ou um grupo novo
create or replace function private.liga_grupo_da_casa(p_h uuid, p_mes date)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_lg smallint; g int;
begin
  select grp into g from private.liga_grupos where mes = p_mes and household_id = p_h;
  if g is not null then return g; end if;
  select league into v_lg from households where id = p_h;
  perform pg_advisory_xact_lock(hashtext('liga_grupos'), v_lg);
  select lg.grp into g from private.liga_grupos lg
   where lg.mes = p_mes and lg.league = v_lg group by lg.grp having count(*) < 20 order by lg.grp limit 1;
  if g is null then
    select coalesce(max(lg.grp), 0) + 1 into g from private.liga_grupos lg where lg.mes = p_mes and lg.league = v_lg;
  end if;
  insert into private.liga_grupos (mes, household_id, league, grp) values (p_mes, p_h, v_lg, g) on conflict do nothing;
  return g;
end $$;
revoke all on function private.liga_grupo_da_casa(uuid, date) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.house_ranking()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h uuid := my_household(); v_m date := month_start_sp(); v_end date; pub boolean; v_lg smallint; mypts int; mypos int; n int;
        g int; v_up int := 0; v_down int := 0; res json;
begin
  if h is null then return null; end if;
  v_end := (v_m + interval '1 month')::date;
  select rank_public, league into pub, v_lg from households where id = h;
  -- o mês que passou fecha antes de a casa entrar num grupo do mês novo (senão ela entraria com a liga antiga, antes do cron das 03:05 UTC)
  if not exists (select 1 from private.liga_fechada where mes = (v_m - interval '1 month')::date)
     and exists (select 1 from private.liga_grupos where mes = (v_m - interval '1 month')::date) then
    perform public.close_house_month();
    select league into v_lg from households where id = h;
  end if;
  if pub then g := private.liga_grupo_da_casa(h, v_m); end if;
  drop table if exists _mb;
  -- as casas do grupo (a sua sempre; as outras só se continuam públicas), com os pontos do mês (0 sem ponto)
  create temp table _mb on commit drop as
    select x.id as household_id, coalesce(b.pts, 0) as pts, coalesce(b.active, 0) as active,
           coalesce(b.members, (select count(*) from members m where m.household_id = x.id))::int as members
    from households x
    left join private.month_board(v_m, v_end, h) b on b.household_id = x.id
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
    'ws', v_m, 'ends_at', (v_end::timestamp at time zone 'America/Sao_Paulo'), 'league', v_lg, 'pts', mypts, 'marks', league_marks(),
    'best', (select greatest(v_lg, league_best) from households where id = h), 'since', (select league_since from households where id = h),
    'public', pub, 'up', v_up, 'down', v_down, 'mix', null, 'grupos', true,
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

CREATE OR REPLACE FUNCTION public.close_house_month(p_month date DEFAULT NULL::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_m date := coalesce(p_month, (month_start_sp() - interval '1 month')::date); v_end date; n int; marcas int[] := league_marks();
begin
  v_end := (v_m + interval '1 month')::date;
  drop table if exists _mf;
  -- cada casa com ponto no mês ou num grupo do mês: o grupo, os pontos e a posição dentro do grupo
  create temp table _mf on commit drop as
    with base as (
      select x.id as household_id, x.league as lg0, x.created_at, g.grp, coalesce(b.pts, 0) as pts, coalesce(b.active, 0) as active
      from households x
      -- os mesmos participantes do ranking: quem saiu do ranking público no mês não conta no grupo
      left join private.liga_grupos g on g.mes = v_m and g.household_id = x.id and x.rank_public
      left join private.month_board(v_m, v_end) b on b.household_id = x.id
      where g.grp is not null or b.pts > 0
    )
    select b.*,
           case when b.grp is not null then row_number() over (partition by b.lg0, b.grp order by b.pts desc, b.active desc, b.created_at) end as pos,
           case when b.grp is not null then count(*) over (partition by b.lg0, b.grp) end as casas
    from base b;

  insert into house_seasons (household_id, month, league, pos, houses, pts, mvp, mvp_pts)
  select f.household_id, v_m, f.lg0, f.pos, f.casas, f.pts, t.user_id, t.s
  from _mf f
  left join lateral (select v.user_id, sum(v.pts)::int as s from private.house_valid_points(f.household_id, v_m, v_end) v
                     group by v.user_id order by sum(v.pts) desc limit 1) t on true
  where f.pts > 0 or f.grp is not null
  on conflict (household_id, month) do nothing;
  get diagnostics n = row_count;

  -- o pódio do grupo no mês (com 3 casas ou mais): as molduras e faixas de pódio de sempre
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
     and (select count(*) from house_seasons x where x.household_id = s.household_id and x.league = 9 and x.month >= (v_m - interval '2 months')::date) >= 3
  on conflict do nothing;

  -- sobe e desce (só no fechamento do mês que acabou de passar, uma vez): grupo de 5 ou mais pela posição; senão, pela marca
  if v_m = (month_start_sp() - interval '1 month')::date and not exists (select 1 from private.liga_fechada where mes = v_m) then
    insert into private.liga_fechada (mes) values (v_m);
    with mov as (
      select f.household_id, f.lg0,
             case
               when f.casas >= 5 and f.pos <= v.sobem and f.pts > 0 then least(9, f.lg0 + 1)
               when f.casas >= 5 and f.pos > f.casas - v.descem then greatest(0, f.lg0 - 1)
               when coalesce(f.casas, 0) < 5 and f.lg0 < 9 and f.pts >= marcas[f.lg0 + 2] then f.lg0 + 1
               else f.lg0
             end::smallint as lg1
      from _mf f cross join lateral private.liga_vagas(coalesce(f.casas, 0)::int, f.lg0) v
    )
    update households x set league = m.lg1, league_since = month_start_sp(), league_best = greatest(x.league_best, m.lg1),
           league_reached = case when m.lg1 > m.lg0 then x.league_reached || jsonb_build_object(m.lg1::text, month_start_sp()) else x.league_reached end
      from mov m where m.household_id = x.id and m.lg1 <> m.lg0;
  end if;
  return n;
end $function$
;
