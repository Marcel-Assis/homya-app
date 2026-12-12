-- v227: testar a Liga pelo painel do admin (Gus, 12/12/2026, thread "Dar pontos de Liga a mim mesmo pelo painel"; DEC-M-129).
-- O admin pode, só na casa dele (a casa aberta na conta dele):
--   1. dar ou tirar pontos de Liga do mês (de -1000 a +1000 de cada vez), para ver a posição no grupo mudar;
--   2. pôr a casa em outra liga agora (Bronze a Lenda), para ver o escudo, a moldura e a subida ou descida sem esperar o dia 1;
--   3. desfazer os pontos de teste do mês.
-- Os pontos de teste ficam em private.liga_pontos_teste (fora do alcance do app) e entram só na conta da Liga
-- (private.month_board): somam à média da casa no mês, nunca abaixo de zero. Não viram pontos de prêmios, moedas nem ranking de pessoas.
-- Toda função checa is_app_admin() no banco e grava no admin_log (liga_pontos, liga_mudar, liga_zerar).
-- Desfazer: month_board como na linha de base, drop das 4 funções admin_liga_* e da tabela private.liga_pontos_teste.

create table if not exists private.liga_pontos_teste (
  id bigint generated always as identity primary key,
  household_id uuid not null references public.households (id) on delete cascade,
  mes date not null,
  pts integer not null check (pts between -1000 and 1000 and pts <> 0),
  admin_id uuid not null,
  motivo text,
  em timestamptz not null default now()
);
create index if not exists liga_pontos_teste_mes on private.liga_pontos_teste (mes, household_id);
revoke all on table private.liga_pontos_teste from public, anon, authenticated;

-- a conta da Liga no mês: a média de pontos de quem pontuou, mais os pontos de teste do admin (nunca abaixo de zero)
CREATE OR REPLACE FUNCTION private.month_board(p_from date, p_to date, p_extra uuid DEFAULT NULL::uuid)
 RETURNS TABLE(household_id uuid, pts integer, active integer, members integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with vp as (
    select v.household_id, v.user_id, sum(v.pts) as pts
    from valid_points(p_from, p_to) v join members m on m.user_id = v.user_id and m.household_id = v.household_id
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
$function$
;
revoke all on function private.month_board(date, date, uuid) from public, anon, authenticated, service_role;

-- o que o painel mostra: a liga da casa do admin, os pontos do mês, os pontos de teste e a posição no grupo
create or replace function public.admin_liga()
returns json language plpgsql security definer set search_path to 'public' as $$
declare h uuid; v_m date := month_start_sp(); rk json;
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
    'casas', rk->'houses', 'up', rk->'up', 'down', rk->'down', 'marks', league_marks(),
    'teste', coalesce((select sum(t.pts) from private.liga_pontos_teste t where t.household_id = h and t.mes = v_m), 0)::int,
    'hist', coalesce((select json_agg(json_build_object('em', l.created_at, 'acao', l.action, 'd', l.detail) order by l.created_at desc)
              from (select * from admin_log l where l.action in ('liga_pontos', 'liga_mudar', 'liga_zerar') and l.detail->>'casa' = h::text
                    order by l.created_at desc limit 10) l), '[]'::json));
end $$;
revoke all on function public.admin_liga() from public, anon;
grant execute on function public.admin_liga() to authenticated;

-- dar (ou tirar, com número negativo) pontos de Liga do mês à casa do admin
create or replace function public.admin_liga_pontos(p_pts integer, p_motivo text default null)
returns void language plpgsql security definer set search_path to 'public' as $$
declare h uuid;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  h := my_household();
  if h is null then raise exception 'você não está numa casa'; end if;
  if p_pts is null or p_pts = 0 or p_pts < -1000 or p_pts > 1000 then raise exception 'use de -1000 a 1000 pontos'; end if;
  insert into private.liga_pontos_teste (household_id, mes, pts, admin_id, motivo)
  values (h, month_start_sp(), p_pts, auth.uid(), left(p_motivo, 200));
  insert into admin_log (admin_id, action, detail, created_at)
  values (auth.uid(), 'liga_pontos', jsonb_build_object('casa', h, 'pts', p_pts, 'motivo', left(p_motivo, 200)), now());
end $$;
revoke all on function public.admin_liga_pontos(integer, text) from public, anon;
grant execute on function public.admin_liga_pontos(integer, text) to authenticated;

-- pôr a casa do admin noutra liga agora (0 = Bronze ... 9 = Lenda); ela entra num grupo da liga nova no mês
create or replace function public.admin_liga_mudar(p_liga integer)
returns void language plpgsql security definer set search_path to 'public' as $$
declare h uuid; v_lg smallint;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  h := my_household();
  if h is null then raise exception 'você não está numa casa'; end if;
  if p_liga is null or p_liga < 0 or p_liga > 9 then raise exception 'liga inválida'; end if;
  select league into v_lg from households where id = h;
  if v_lg = p_liga then return; end if;
  update households set league = p_liga, league_since = month_start_sp(), league_best = greatest(league_best, p_liga::smallint),
         league_reached = case when p_liga > v_lg then league_reached || jsonb_build_object(p_liga::text, month_start_sp()) else league_reached end
   where id = h;
  -- o grupo do mês era da liga antiga: sai dele e entra num da liga nova na próxima vez que a Liga abrir
  delete from private.liga_grupos where mes = month_start_sp() and household_id = h;
  insert into admin_log (admin_id, action, detail, created_at)
  values (auth.uid(), 'liga_mudar', jsonb_build_object('casa', h, 'de', v_lg, 'para', p_liga), now());
end $$;
revoke all on function public.admin_liga_mudar(integer) from public, anon;
grant execute on function public.admin_liga_mudar(integer) to authenticated;

-- desfazer: apaga os pontos de teste do mês da casa do admin
create or replace function public.admin_liga_zerar()
returns integer language plpgsql security definer set search_path to 'public' as $$
declare h uuid; n int;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  h := my_household();
  if h is null then raise exception 'você não está numa casa'; end if;
  delete from private.liga_pontos_teste where household_id = h and mes = month_start_sp();
  get diagnostics n = row_count;
  insert into admin_log (admin_id, action, detail, created_at)
  values (auth.uid(), 'liga_zerar', jsonb_build_object('casa', h, 'apagados', n), now());
  return n;
end $$;
revoke all on function public.admin_liga_zerar() from public, anon;
grant execute on function public.admin_liga_zerar() to authenticated;
