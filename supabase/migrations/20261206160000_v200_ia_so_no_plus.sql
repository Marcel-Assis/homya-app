-- v200: a IA do Homya só no Plus (Gus, 06/12/2026: "pode abrir a IA pra todos os usuarios, mas só no plus, coloque essa trava pra nao
-- extrapolar meu orçamento com os usos de 7 dias gratis"). O Grátis passa a ter 0 pedidos (o servidor manda p_gratis = 0) e quem está
-- só no período grátis da loja tem uma cota própria (p_teste), contada nos últimos 7 dias, para o teste não render mais que uma vez.
-- user_plans.teste: o webhook do RevenueCat marca quando a compra é o período grátis (period_type TRIAL); a renovação paga desmarca.
alter table public.user_plans add column if not exists teste boolean not null default false;

-- No teste: a casa tem Plus, mas todo Plus que a cobre é de teste (um assinante pagante ou o Plus do admin cobre a casa inteira).
create or replace function private.teste_de(p_user uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select private.plus_de(p_user) and not exists (
    select 1 from user_plans up
    where up.tier in ('plus', 'max') and (up.lifetime or up.until is null or up.until > now()) and not up.teste
      and (up.user_id = p_user
           or up.user_id in (select o.user_id from members o
                              where o.household_id in (select m.household_id from members m where m.user_id = p_user)))
  )
$$;
revoke all on function private.teste_de(uuid) from public, anon, authenticated;

-- a de 6 argumentos sai: com a nova (p_teste tem padrão) as duas ficariam ambíguas na chamada do servidor
drop function if exists public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text);
create function public.assistente_ia_reservar_pedido(p_owner uuid, p_maximo bigint, p_teto_global bigint, p_gratis integer, p_plus integer, p_modelo text, p_teste integer default 20)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_mes timestamptz := date_trunc('month', now());
  v_global bigint; v_usados integer; v_extra integer; v_plus boolean; v_teste boolean; v_limite integer; v_id bigint; v_grupo uuid[]; v_desde timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext('homya.ai_usage'));
  v_plus := private.plus_de(p_owner);
  v_teste := v_plus and private.teste_de(p_owner);
  v_grupo := private.grupo_da_ia(p_owner);
  select coalesce(sum(quantidade), 0)::int into v_extra from private.ai_pedidos_extra
    where owner_id = any(v_grupo) and mes = v_mes::date;
  v_limite := (case when v_teste then p_teste when v_plus then p_plus else p_gratis end) + v_extra;
  v_desde := case when v_teste then now() - interval '7 days' else v_mes end;
  select count(*)::int into v_usados from private.ai_usage
    where owner_id = any(v_grupo) and em >= v_desde and resultado in ('ok', 'invalida', 'reservado');
  select coalesce(sum(custo_micro), 0) into v_global from private.ai_usage where em >= v_mes;

  if v_global + p_maximo > p_teto_global or v_usados >= v_limite then
    insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, 0, 'limite');
    return jsonb_build_object('id', null, 'usados', v_usados, 'limite', v_limite, 'plus', v_plus, 'teste', v_teste,
      'motivo', case when v_global + p_maximo > p_teto_global then 'geral' else 'pessoa' end);
  end if;
  insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, p_maximo, 'reservado')
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'usados', v_usados + 1, 'limite', v_limite, 'plus', v_plus, 'teste', v_teste, 'motivo', null);
end $$;
revoke all on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer) from public, anon, authenticated;
grant execute on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer) to service_role;

drop function if exists public.assistente_ia_uso(uuid, integer, integer);
create function public.assistente_ia_uso(p_owner uuid, p_gratis integer, p_plus integer, p_teste integer default 20)
returns jsonb language sql stable security definer set search_path to '' as $$
  with q as (select private.plus_de(p_owner) as plus, private.plus_de(p_owner) and private.teste_de(p_owner) as teste, private.grupo_da_ia(p_owner) as grupo)
  select jsonb_build_object(
    'usados', (select count(*)::int from private.ai_usage
                 where owner_id = any(q.grupo) and resultado in ('ok', 'invalida', 'reservado')
                   and em >= case when q.teste then now() - interval '7 days' else date_trunc('month', now()) end),
    'limite', (case when q.teste then p_teste when q.plus then p_plus else p_gratis end)
              + (select coalesce(sum(quantidade), 0)::int from private.ai_pedidos_extra
                   where owner_id = any(q.grupo) and mes = date_trunc('month', now())::date),
    'plus', q.plus,
    'teste', q.teste)
  from q
$$;
revoke all on function public.assistente_ia_uso(uuid, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.assistente_ia_uso(uuid, integer, integer, integer) to service_role;
