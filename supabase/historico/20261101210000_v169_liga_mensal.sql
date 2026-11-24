-- v169: liga mensal (Gus, 01/11). Só no banco do app novo (homya-app).
-- Antes: a liga era semanal e por grupo; só subia quem terminava entre os primeiros, uma liga por semana, e só com 3 casas
-- ou mais no grupo (9 semanas, no mínimo, até a Lenda).
-- Agora: a temporada é o mês. A liga sai da média de pontos válidos por morador que pontuou no mês (a mesma conta do
-- ranking: valid_points, até 60 pts por pessoa por dia). Passou da marca, sobe na hora; ninguém cai durante o mês.
-- Funciona com uma casa só. No dia 1 à 0h (São Paulo), close_house_month guarda o mês em house_seasons, dá os prêmios
-- e volta todas as casas para o Bronze. A moldura de cada liga (lgN) continua pela league_best, que nunca cai.
-- Marcas: Bronze 0 · Prata 40 · Ouro 100 · Esmeralda 180 · Safira 280 · Rubi 400 · Ametista 540 · Diamante 700 ·
-- Obsidiana 850 · Lenda 1000 (as mesmas em src/dados/regras/ligas.ts, MARCAS).

alter table public.households add column if not exists league_reached jsonb not null default '{}'::jsonb;

-- o fechamento de cada mês, por casa
create table if not exists public.house_seasons (
  household_id uuid not null references public.households(id) on delete cascade,
  month date not null,
  league smallint not null,
  pos int,
  houses int,
  pts int not null,
  mvp uuid,
  mvp_pts int,
  created_at timestamptz not null default now(),
  primary key (household_id, month)
);
alter table public.house_seasons enable row level security;
drop policy if exists house_seasons_select on public.house_seasons;
create policy house_seasons_select on public.house_seasons for select to authenticated using (household_id = (select my_household()));
grant select on public.house_seasons to authenticated;

create or replace function public.month_start_sp() returns date
language sql stable set search_path to 'public' as $$
  select date_trunc('month', now() at time zone 'America/Sao_Paulo')::date
$$;

create or replace function public.league_marks() returns int[]
language sql immutable as $$ select array[0, 40, 100, 180, 280, 400, 540, 700, 850, 1000] $$;

create or replace function public.league_of_pts(p int) returns smallint
language sql immutable set search_path to 'public' as $$
  select (coalesce((select max(i) from generate_subscripts(league_marks(), 1) i where (league_marks())[i] <= coalesce(p, 0)), 1) - 1)::smallint
$$;

-- média por morador (só quem pontuou) de cada casa com ponto no período; p_extra entra mesmo com 0
create or replace function private.month_board(p_from date, p_to date, p_extra uuid default null)
returns table(household_id uuid, pts int, active int, members int)
language sql stable security definer set search_path to 'public' as $$
  with vp as (
    select v.household_id, v.user_id, sum(v.pts) as pts
    from valid_points(p_from, p_to) v join members m on m.user_id = v.user_id and m.household_id = v.household_id
    group by 1, 2
  ), hs as (select distinct vp.household_id from vp union select p_extra where p_extra is not null)
  select hs.household_id, coalesce(round(sum(vp.pts)::numeric / nullif(count(vp.user_id), 0)), 0)::int, count(vp.user_id)::int,
         (select count(*) from members m where m.household_id = hs.household_id)::int
  from hs left join vp on vp.household_id = hs.household_id
  group by hs.household_id
$$;
revoke all on function private.month_board(date, date, uuid) from public, anon, authenticated;

-- sobe a casa até a liga dada (nunca desce): guarda o dia em que chegou a cada liga do mês
create or replace function private.raise_league(p_h uuid, p_lg smallint) returns void
language plpgsql security definer set search_path to 'public' as $$
declare cur smallint; d date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select league into cur from households where id = p_h for update;
  if cur is null or p_lg <= cur then return; end if;
  update households set league = p_lg, league_since = d, league_best = greatest(league_best, p_lg),
         league_reached = league_reached || (select jsonb_object_agg(i::text, d) from generate_series(cur + 1, p_lg) i)
   where id = p_h;
end $$;
revoke all on function private.raise_league(uuid, smallint) from public, anon, authenticated;

-- o ranking do mês: a liga da casa pelos pontos e as casas da mesma liga (até 20, em volta da sua)
create or replace function public.house_ranking() returns json
language plpgsql security definer set search_path to 'public' as $$
declare h uuid := my_household(); v_m date := month_start_sp(); v_end date; pub boolean; v_lg smallint; mypts int; mypos int; n int; r record; res json;
begin
  if h is null then return null; end if;
  v_end := (v_m + interval '1 month')::date;
  select rank_public into pub from households where id = h;
  drop table if exists _mb;
  create temp table _mb on commit drop as
    select b.household_id, b.pts, b.active, b.members, league_of_pts(b.pts) as lg
    from private.month_board(v_m, v_end, h) b join households x on x.id = b.household_id
    where x.id = h or (pub and x.rank_public);
  for r in select household_id, lg from _mb loop perform private.raise_league(r.household_id, r.lg); end loop;
  select b.pts, b.lg into mypts, v_lg from _mb b where b.household_id = h;
  drop table if exists _mr;
  create temp table _mr on commit drop as
    select rank() over (order by b.pts desc, b.active desc) as pos, b.* from _mb b where b.lg = v_lg;
  select pos into mypos from _mr where household_id = h;
  n := (select count(*) from _mr);
  select json_build_object(
    'ws', v_m, 'ends_at', (v_end::timestamp at time zone 'America/Sao_Paulo'), 'league', v_lg, 'pts', mypts, 'marks', league_marks(),
    'best', (select greatest(v_lg, league_best) from households where id = h), 'since', (select league_since from households where id = h),
    'public', pub, 'up', 0, 'down', 0, 'mix', null,
    'reached', (select league_reached from households where id = h),
    'rows', coalesce((select json_agg(z order by z.pos, z.name) from (
        select m.pos, x.id, x.name, x.avatar, x.frame, x.house_title as title, x.harmony, m.lg, m.pts, m.active, m.members, x.id = h as me,
               (select json_agg(a.avatar) from (select avatar from members where household_id = x.id and (role <> 'dependent' or coalesce((perms->>'global_rank')::boolean, false)) order by created_at limit 4) a) as avatars
        from _mr m join households x on x.id = m.household_id
        order by abs(m.pos - mypos), m.pos limit 20) z), '[]'::json),
    'houses', n
  ) into res;
  return res;
end $$;
revoke all on function public.house_ranking() from public, anon;
grant execute on function public.house_ranking() to authenticated;

-- fecha o mês (dia 1 à 0h05 de São Paulo): guarda a liga, o lugar e o destaque de cada casa, dá os prêmios e volta todas
-- as casas para o Bronze. p_month: o mês que fecha (o padrão é o anterior)
create or replace function public.close_house_month(p_month date default null) returns integer
language plpgsql security definer set search_path to 'public' as $$
declare v_m date := coalesce(p_month, (month_start_sp() - interval '1 month')::date); v_end date; n int;
begin
  v_end := (v_m + interval '1 month')::date;
  drop table if exists _mf;
  create temp table _mf on commit drop as
    select b.household_id, b.pts, b.active, league_of_pts(b.pts) as lg, x.rank_public as pub
    from private.month_board(v_m, v_end) b join households x on x.id = b.household_id where b.pts > 0;
  insert into house_seasons (household_id, month, league, pos, houses, pts, mvp, mvp_pts)
  select f.household_id, v_m, f.lg,
         case when f.pub then rank() over (partition by f.lg, f.pub order by f.pts desc, f.active desc) end,
         case when f.pub then count(*) over (partition by f.lg, f.pub) end,
         f.pts, t.user_id, t.s
  from _mf f
  left join lateral (select v.user_id, sum(v.pts)::int as s from private.house_valid_points(f.household_id, v_m, v_end) v
                     group by v.user_id order by sum(v.pts) desc limit 1) t on true
  on conflict (household_id, month) do nothing;
  get diagnostics n = row_count;

  -- o pódio da liga no mês (com 3 casas ou mais na mesma liga): as molduras e faixas de pódio de sempre
  insert into house_unlocks (household_id, item)
  select s.household_id, i.item from house_seasons s
  cross join lateral (values ('frame:bronze', 3), ('banner:sunset', 3), ('banner:jade', 3), ('title:top3', 3), ('frame:silver', 2), ('frame:gold', 1), ('banner:gold', 1), ('title:champ', 1)) as i(item, maxpos)
  where s.month = v_m and s.houses >= 3 and s.pos <= i.maxpos
  on conflict do nothing;
  -- chegou à Esmeralda no mês: a faixa Oceano
  insert into house_unlocks (household_id, item)
  select s.household_id, 'banner:ocean' from house_seasons s where s.month = v_m and s.league >= 3 on conflict do nothing;
  -- 3 pódios: Aurora
  insert into house_unlocks (household_id, item)
  select s.household_id, i.item from house_seasons s cross join (values ('frame:aurora'), ('banner:aurora')) as i(item)
  where s.month = v_m and (select count(*) from house_seasons x where x.household_id = s.household_id and x.pos <= 3 and x.houses >= 3) >= 3
  on conflict do nothing;
  -- Lenda no mês: a moldura Lenda; Lenda 3 meses seguidos: Dinastia
  insert into house_unlocks (household_id, item)
  select s.household_id, 'frame:legend' from house_seasons s where s.month = v_m and s.league = 9 on conflict do nothing;
  insert into house_unlocks (household_id, item)
  select s.household_id, 'title:dynasty' from house_seasons s where s.month = v_m and s.league = 9
     and (select count(*) from house_seasons x where x.household_id = s.household_id and x.league = 9 and x.month >= (v_m - interval '2 months')::date) >= 3
  on conflict do nothing;

  -- temporada nova: todas no Bronze (só quando fecha o mês que acabou de passar)
  if v_m = (month_start_sp() - interval '1 month')::date then
    update households set league = 0, league_since = month_start_sp(), league_reached = '{}'::jsonb
     where league <> 0 or league_reached <> '{}'::jsonb;
  end if;
  return n;
end $$;
revoke all on function public.close_house_month(date) from public, anon, authenticated;

-- a casa vista de fora: as medalhas contam também os pódios do mês; "last" passa a ser o último mês
create or replace function public.house_detail(p_id uuid) returns json
language sql stable security definer set search_path to 'public' as $$
  select case when x.id is null or not (x.rank_public or x.id = my_household()) or auth.uid() is null then null else json_build_object(
    'name', x.name, 'avatar', x.avatar, 'frame', x.frame, 'banner', x.banner, 'title', x.house_title, 'harmony', x.harmony, 'league', x.league, 'since', x.created_at,
    'gold', (select count(*) from house_trophies t where t.household_id = x.id and t.pos = 1 and t.houses >= 3) + (select count(*) from house_seasons s where s.household_id = x.id and s.pos = 1 and s.houses >= 3),
    'silver', (select count(*) from house_trophies t where t.household_id = x.id and t.pos = 2 and t.houses >= 3) + (select count(*) from house_seasons s where s.household_id = x.id and s.pos = 2 and s.houses >= 3),
    'bronze', (select count(*) from house_trophies t where t.household_id = x.id and t.pos = 3 and t.houses >= 3) + (select count(*) from house_seasons s where s.household_id = x.id and s.pos = 3 and s.houses >= 3),
    'hits', (select count(*) from house_trophies t where t.household_id = x.id and t.hit),
    'last', (select json_build_object('ws', s.month, 'pos', s.pos, 'league', s.league, 'houses', s.houses) from house_seasons s where s.household_id = x.id order by s.month desc limit 1),
    'best_month', (select max(s.league) from house_seasons s where s.household_id = x.id),
    'members', (select json_agg(json_build_object('name', m.display_name, 'avatar', m.avatar, 'title', m.title, 'border', m.border,
                 'total', (select coalesce(sum(points), 0) from completions c where c.household_id = x.id and c.user_id = m.user_id)) order by m.created_at)
                from members m where m.household_id = x.id and (m.role <> 'dependent' or coalesce((m.perms->>'global_rank')::boolean, false)))
  ) end
  from (select 1) d left join households x on x.id = p_id
$$;

-- a semana não mexe mais na liga: o job semanal fica só com o ranking das pessoas; o mês fecha no dia 1
select cron.schedule('casa-ranking-semanal', '5 3 * * 1', $$select close_person_week();$$);
select cron.schedule('homya-liga-mensal', '5 3 1 * *', $$select close_house_month();$$);

-- vale já em novembro: a temporada começa hoje, com a liga pelos pontos do mês
update households set league = 0, league_since = month_start_sp(), league_reached = '{}'::jsonb;
do $mig$
declare r record;
begin
  for r in select b.household_id, league_of_pts(b.pts) as lg from private.month_board(month_start_sp(), (month_start_sp() + interval '1 month')::date) b loop
    perform private.raise_league(r.household_id, r.lg);
  end loop;
end $mig$;
