-- v242: a Liga volta a ser um ranking só, com todas as casas (Gus, 25/12/2026, thread "Corrigir o aviso e o placar da Liga", DEC-M-244).
-- "só está aparecendo uma casa, de outra pessoa solo, é pra competir e aparecer todas, de todos os elos". Na semana de 21/12 havia 7 casas
-- ativas: os grupos de até 5 (v238) ficaram 5 + 2, e a casa do Gus caiu no grupo de 2. Agora:
--   * todas as casas públicas que pontuaram na semana ou usaram o app nos últimos 14 dias ficam num ranking só (grupo 1 da semana);
--   * no domingo à noite, o quarto de cima sobe uma liga (com ponto) e o quarto de baixo desce uma (arredondado, pelo menos 1;
--     nunca abaixo do Bronze); com menos de 3 casas, sobe quem fizer a marca da semana e ninguém desce (como antes);
--   * a semana em andamento junta os grupos que já existiam.
-- Pontos, marcas, prêmios e o resto da v238 ficam como estão.
-- Desfazer: private.liga_vagas e private.liga_grupo_da_casa como na v236/v238 e house_ranking como na v238.

-- quantas sobem e quantas descem num ranking de n casas: o quarto de cima e o quarto de baixo (pelo menos 1); menos de 3, pela marca
create or replace function private.liga_vagas(n int, lg smallint)
returns table (sobem int, descem int)
language sql immutable set search_path = public as $$
  select case when n >= 3 then greatest(1, round(n / 4.0))::int else 0 end,
         case when n >= 3 and lg > 0 then greatest(1, round(n / 4.0))::int else 0 end
$$;

-- todas as casas da semana no mesmo grupo (1)
create or replace function private.liga_grupo_da_casa(p_h uuid, p_mes date)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_lg smallint; v_solo boolean;
begin
  if exists (select 1 from private.liga_grupos where mes = p_mes and household_id = p_h) then return 1; end if;
  select league, coalesce(lives_alone, false) or (select count(*) from members m where m.household_id = p_h) <= 1
    into v_lg, v_solo from households where id = p_h;
  insert into private.liga_grupos (mes, household_id, league, grp, solo) values (p_mes, p_h, v_lg, 1, v_solo) on conflict do nothing;
  return 1;
end $$;
revoke all on function private.liga_grupo_da_casa(uuid, date) from public, anon, authenticated;

-- a semana em andamento: os grupos viram um só
update private.liga_grupos set grp = 1 where mes = public.season_start_sp() and grp <> 1;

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
  -- o quarto de baixo desce (cada casa desce a partir da própria liga; quem está no Bronze fica)
  select v.sobem, v.descem into v_up, v_down from private.liga_vagas(n, 1::smallint) v;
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
