-- v197: o Plus vale para a casa toda (Gus, 05/12/2026, cartão "R$ 19,90, 500 pedidos da casa").
-- 1. private.plus_de(p_user) passa a ser verdade também para quem divide alguma casa com quem assinou. Tudo o que já pergunta
--    plus_de (os limites do Grátis no banco, a cota da IA) libera a casa inteira sem mudar mais nada.
-- 2. A cota da IA no Plus é da casa: os pedidos de todos que dividem a casa com quem assinou somam no mesmo pacote (500, que a
--    função homya-mcp passa em p_plus). No Grátis, cada pessoa segue com os seus (5). O pacote extra comprado soma no grupo.
-- Nada é apagado; desfazer = voltar as três funções para a versão da linha de base e da v195/v196.

create or replace function private.plus_de(p_user uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from user_plans up
    where up.tier in ('plus', 'max') and (up.lifetime or up.until is null or up.until > now())
      and (up.user_id = p_user
           or up.user_id in (select o.user_id from members o
                              where o.household_id in (select m.household_id from members m where m.user_id = p_user)))
  )
$$;

-- quem soma no mesmo pacote de pedidos: no Plus, a pessoa e todos que dividem alguma casa com ela; no Grátis, só ela
create or replace function private.grupo_da_ia(p_owner uuid)
returns uuid[] language sql stable security definer set search_path to 'public' as $$
  select case when private.plus_de(p_owner) then
    array(select distinct x from (
      select p_owner as x
      union select o.user_id from members o where o.household_id in (select m.household_id from members m where m.user_id = p_owner)
    ) g)
  else array[p_owner] end
$$;
revoke all on function private.grupo_da_ia(uuid) from public, anon, authenticated;

create or replace function public.assistente_ia_reservar_pedido(p_owner uuid, p_maximo bigint, p_teto_global bigint,
  p_gratis integer, p_plus integer, p_modelo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_mes timestamptz := date_trunc('month', now());
  v_global bigint; v_usados integer; v_extra integer; v_plus boolean; v_limite integer; v_id bigint; v_grupo uuid[];
begin
  perform pg_advisory_xact_lock(hashtext('homya.ai_usage'));
  v_plus := private.plus_de(p_owner);
  v_grupo := private.grupo_da_ia(p_owner);
  select coalesce(sum(quantidade), 0)::int into v_extra from private.ai_pedidos_extra
    where owner_id = any(v_grupo) and mes = v_mes::date;
  v_limite := (case when v_plus then p_plus else p_gratis end) + v_extra;
  select count(*)::int into v_usados from private.ai_usage
    where owner_id = any(v_grupo) and em >= v_mes and resultado in ('ok', 'invalida', 'reservado');
  select coalesce(sum(custo_micro), 0) into v_global from private.ai_usage where em >= v_mes;

  if v_global + p_maximo > p_teto_global or v_usados >= v_limite then
    insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, 0, 'limite');
    return jsonb_build_object('id', null, 'usados', v_usados, 'limite', v_limite, 'plus', v_plus,
      'motivo', case when v_global + p_maximo > p_teto_global then 'geral' else 'pessoa' end);
  end if;
  insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, p_maximo, 'reservado')
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'usados', v_usados + 1, 'limite', v_limite, 'plus', v_plus, 'motivo', null);
end $$;
revoke all on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text) from public, anon, authenticated;
grant execute on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text) to service_role;

create or replace function public.assistente_ia_uso(p_owner uuid, p_gratis integer, p_plus integer)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'usados', (select count(*)::int from private.ai_usage
                 where owner_id = any(private.grupo_da_ia(p_owner)) and em >= date_trunc('month', now()) and resultado in ('ok', 'invalida', 'reservado')),
    'limite', (case when private.plus_de(p_owner) then p_plus else p_gratis end)
              + (select coalesce(sum(quantidade), 0)::int from private.ai_pedidos_extra
                   where owner_id = any(private.grupo_da_ia(p_owner)) and mes = date_trunc('month', now())::date),
    'plus', private.plus_de(p_owner))
$$;
revoke all on function public.assistente_ia_uso(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.assistente_ia_uso(uuid, integer, integer) to service_role;
