-- v196: a pessoa vê quanto já usou dos pedidos da IA no mês (Gus, 04/12/2026: "pra ele saber se pode pedir algo antes ou não").
-- Só lê: as mesmas contas da v195 (pedidos ok, invalida ou em andamento; limite do plano mais o pacote extra do mês), sem reservar nada.
-- Só o servidor (homya-mcp, rota /chat com {uso:true}) chama, com o id de quem entrou.
create or replace function public.assistente_ia_uso(p_owner uuid, p_gratis integer, p_plus integer)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'usados', (select count(*)::int from private.ai_usage
                 where owner_id = p_owner and em >= date_trunc('month', now()) and resultado in ('ok', 'invalida', 'reservado')),
    'limite', (case when private.plus_de(p_owner) then p_plus else p_gratis end)
              + (select coalesce(sum(quantidade), 0)::int from private.ai_pedidos_extra
                   where owner_id = p_owner and mes = date_trunc('month', now())::date),
    'plus', private.plus_de(p_owner))
$$;
revoke all on function public.assistente_ia_uso(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.assistente_ia_uso(uuid, integer, integer) to service_role;
