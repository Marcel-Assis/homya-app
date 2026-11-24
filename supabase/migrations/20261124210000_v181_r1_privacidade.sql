-- v181 (R1, segurança e privacidade, 24/11/2026). Precisa do ok do Gus ou do Marcel para ir a produção (AGENTS.md).
-- Só muda regra; não mexe em nenhuma linha de dados.
--
-- 1. IA-035: no ranking entre casas, quem se tirou do ranking (user_state.rank_public = false) não aparece mais na lista de
--    moradores nem nas fotos de outra casa (house_detail e house_ranking). Na própria casa, nada muda.
-- 2. F-023: as duas funções sem search_path fixo (aviso do Supabase) ganham search_path.
-- 4. IA-020/IA-050 também no banco (revisão do Codex no PR #231; AGENTS.md: regra do banco nunca fica só no app): dieta, humor,
--    ciclo, parar de e jejum são sempre "Só eu" ao gravar, mesmo vindo de uma versão antiga do app que mande private = false.
--    O gatilho corrige em vez de recusar, para a versão antiga não perder a gravação. Linhas antigas só mudam quando alguém as grava.
-- 3. Endurecimento: anon e authenticated perdem TRUNCATE (passa por cima do RLS), TRIGGER, REFERENCES e MAINTAIN nas tabelas do
--    app. Nenhum deles é usado pela API (o PostgREST só faz select, insert, update e delete); o service_role continua igual.

-- 1 -------------------------------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.house_detail(p_id uuid)
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
                from members m where m.household_id = x.id and (m.role <> 'dependent' or coalesce((m.perms->>'global_rank')::boolean, false))
                  and (x.id = my_household() or coalesce((select s.rank_public from user_state s where s.user_id = m.user_id), true)))
  ) end
  from (select 1) d left join households x on x.id = p_id
$function$
;

CREATE OR REPLACE FUNCTION public.house_ranking()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  select b.pts into mypts from _mb b where b.household_id = h;
  select league into v_lg from households where id = h;
  drop table if exists _mr;
  -- um ranking só: quem tem ponto no mês, e a sua casa mesmo sem ponto
  create temp table _mr on commit drop as
    select rank() over (order by b.pts desc, b.active desc) as pos, b.* from _mb b where b.pts > 0 or b.household_id = h;
  select pos into mypos from _mr where household_id = h;
  n := (select count(*) from _mr);
  select json_build_object(
    'ws', v_m, 'ends_at', (v_end::timestamp at time zone 'America/Sao_Paulo'), 'league', v_lg, 'pts', mypts, 'marks', league_marks(),
    'best', (select greatest(v_lg, league_best) from households where id = h), 'since', (select league_since from households where id = h),
    'public', pub, 'up', 0, 'down', 0, 'mix', null,
    'reached', (select league_reached from households where id = h),
    'rows', coalesce((select json_agg(z order by z.pos, z.name) from (
        select m.pos, x.id, x.name, x.avatar, x.frame, x.house_title as title, x.harmony, greatest(m.lg, x.league)::smallint as lg, m.pts, m.active, m.members, x.id = h as me,
               (select json_agg(a.avatar) from (select mm.avatar from members mm where mm.household_id = x.id and (mm.role <> 'dependent' or coalesce((mm.perms->>'global_rank')::boolean, false))
                 and (x.id = h or coalesce((select s.rank_public from user_state s where s.user_id = mm.user_id), true)) order by mm.created_at limit 4) a) as avatars
        from _mr m join households x on x.id = m.household_id
        where m.pos <= 100 or x.id = h
        order by m.pos limit 101) z), '[]'::json),
    'houses', n
  ) into res;
  return res;
end $function$
;

-- 2 -------------------------------------------------------------------------------------------------------------------------
alter function public.league_marks() set search_path = public;
alter function private.videos_de_hoje(public.user_state) set search_path = public;

-- 3 -------------------------------------------------------------------------------------------------------------------------
do $$
declare t record;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('r', 'p') loop
    execute format('revoke truncate, trigger, references, maintain on table public.%I from anon, authenticated', t.relname);
  end loop;
end $$;

-- 4 -------------------------------------------------------------------------------------------------------------------------
create or replace function private.saude_so_eu()
 returns trigger
 language plpgsql
 set search_path to 'public'
as $function$
begin
  -- os mesmos tipos de SO_EU_SEMPRE (src/dados/regras/habitos/form.ts)
  if new.kind in ('diet', 'mood', 'cycle', 'quit', 'fast') then new.private := true; end if;
  return new;
end $function$;
revoke all on function private.saude_so_eu() from public, anon, authenticated;
drop trigger if exists goals_saude_so_eu on public.goals;
create trigger goals_saude_so_eu before insert or update of kind, private on public.goals
  for each row execute function private.saude_so_eu();
