-- v194: cota de pedidos da IA do Homya (Gus, 04/12/2026, DEC-M-029).
-- Grátis: 10 pedidos por mês; Plus: 400. Pacote extra de +100 (R$ 4,90) fica preparado: a tabela private.ai_pedidos_extra
-- soma ao limite do mês, mas ainda não há cobrança (só o admin grava, pelo SQL). Um teto geral em custo pausa a IA
-- antes de passar do orçamento do Gus. Ao bater qualquer limite, o chat avisa e o resto do app segue igual.
-- Um "pedido" é uma mensagem ao chat que chegou à IA (ok, invalida ou em andamento); falha do servidor não conta.
-- A função antiga (assistente_ia_reservar, por custo) fica até a função homya-mcp nova estar no ar.

create table if not exists private.ai_pedidos_extra (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  mes date not null check (mes = date_trunc('month', mes)::date),
  quantidade integer not null check (quantidade between 1 and 1000),
  origem text not null check (origem in ('compra', 'cortesia')),
  criado_em timestamptz not null default now()
);
create index if not exists ai_pedidos_extra_dono_mes on private.ai_pedidos_extra (owner_id, mes);
alter table private.ai_pedidos_extra enable row level security;
revoke all on private.ai_pedidos_extra from public, anon, authenticated;

create index if not exists ai_usage_dono_em on private.ai_usage (owner_id, em);

create or replace function public.assistente_ia_reservar_pedido(p_owner uuid, p_maximo bigint, p_teto_global bigint,
  p_gratis integer, p_plus integer, p_modelo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_mes timestamptz := date_trunc('month', now());
  v_global bigint; v_usados integer; v_extra integer; v_plus boolean; v_limite integer; v_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext('homya.ai_usage'));
  v_plus := private.plus_de(p_owner);
  select coalesce(sum(quantidade), 0)::int into v_extra from private.ai_pedidos_extra
    where owner_id = p_owner and mes = v_mes::date;
  v_limite := (case when v_plus then p_plus else p_gratis end) + v_extra;
  select count(*)::int into v_usados from private.ai_usage
    where owner_id = p_owner and em >= v_mes and resultado in ('ok', 'invalida', 'reservado');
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
