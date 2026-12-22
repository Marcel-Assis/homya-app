-- v239 (Gus 22/12/2026, thread "Revisar o produto e a experiência mobile", ok das 00:48Z ao lote de confiança): a reserva da Mya guarda o peso.
--  Antes, a reserva contava 1 pedido e a busca na web fechava em 3 (v202): com saldo 1, duas conversas ao mesmo tempo eram autorizadas e
--  o saldo ia a -2 (simulação em project-files/revisao-produto/cota-simulacao.txt). Agora a reserva já pede o peso que pode gastar
--  (p_pedidos: 3 quando a busca está ligada): se não couber, reserva 1 e avisa que é sem busca (o app responde sem a web); se nem 1
--  couber, para como antes. O acerto nunca passa do que foi reservado, então o saldo não fica negativo.
begin;

drop function if exists public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer, bigint, bigint);
create function public.assistente_ia_reservar_pedido(p_owner uuid, p_maximo bigint, p_teto_global bigint, p_gratis integer, p_plus integer,
  p_modelo text, p_teste integer default 10, p_eu integer default 100, p_teto_casa bigint default null, p_teto_pagantes bigint default null,
  p_pedidos integer default 1)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_cofre bigint; v_casa bigint; v_usados integer; v_id bigint; q record; v_motivo text; v_presente boolean; v_peso integer;
begin
  perform pg_advisory_xact_lock(hashtext('homya.ai_usage'));
  select * into q from private.cota_da_ia(p_owner, p_gratis, p_plus, p_teste, p_eu);
  v_presente := coalesce(q.teste, false) or not coalesce(q.plus, false);
  -- a reserva em aberto conta pelo peso dela (coluna pedidos), como o que já foi acertado
  select coalesce(sum(u.pedidos), 0)::int into v_usados from private.ai_usage u
    where u.owner_id = any(q.grupo) and u.em >= q.desde and u.resultado in ('ok', 'invalida', 'reservado');
  select coalesce(sum(u.custo_micro), 0) into v_cofre from private.ai_usage u
    where u.em >= date_trunc('month', now()) and u.presente = v_presente;
  select coalesce(sum(u.custo_micro), 0) into v_casa from private.ai_usage u
    where u.owner_id = any(q.grupo) and u.em >= date_trunc('month', now());
  -- o peso pedido cabe? se não, 1 (sem busca); se nem 1, para
  v_peso := greatest(1, least(10, coalesce(p_pedidos, 1)));
  if v_usados + v_peso > q.limite then v_peso := 1; end if;

  v_motivo := case
    when v_presente and v_cofre + p_maximo > p_teto_global then 'geral'
    when not v_presente and p_teto_pagantes is not null and v_cofre + p_maximo > p_teto_pagantes then 'geral'
    when p_teto_casa is not null and v_casa + p_maximo > p_teto_casa then 'casa'
    when v_usados + v_peso > q.limite then 'pessoa'
  end;
  if v_motivo is not null then
    insert into private.ai_usage(owner_id, modelo, custo_micro, resultado, presente) values (p_owner, p_modelo, 0, 'limite', v_presente);
    return jsonb_build_object('id', null, 'usados', v_usados, 'limite', q.limite, 'plus', q.plus, 'teste', q.teste, 'motivo', v_motivo, 'pedidos', 0);
  end if;
  insert into private.ai_usage(owner_id, modelo, custo_micro, resultado, presente, pedidos) values (p_owner, p_modelo, p_maximo, 'reservado', v_presente, v_peso)
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'usados', v_usados + 1, 'limite', q.limite, 'plus', q.plus, 'teste', q.teste, 'motivo', null, 'pedidos', v_peso);
end $$;
revoke all on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer, bigint, bigint, integer) from public, anon, authenticated;
grant execute on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer, bigint, bigint, integer) to service_role;

-- o acerto nunca passa do peso reservado (entre a migração e a publicação da função, a busca de uma reserva antiga conta 1: a casa nunca paga a mais)
create or replace function public.assistente_ia_reconciliar(p_id bigint, p_tokens_in integer, p_tokens_out integer, p_custo bigint, p_latencia integer,
  p_resultado text, p_pedidos integer default 1)
returns void language sql security definer set search_path = '' as $$
  update private.ai_usage set tokens_in = p_tokens_in, tokens_out = p_tokens_out, custo_micro = p_custo,
    latencia_ms = p_latencia, resultado = p_resultado,
    pedidos = greatest(1, least(10, p_pedidos, pedidos))
  where id = p_id and resultado = 'reservado'
$$;
revoke all on function public.assistente_ia_reconciliar(bigint, integer, integer, bigint, integer, text, integer) from public, anon, authenticated;
grant execute on function public.assistente_ia_reconciliar(bigint, integer, integer, bigint, integer, text, integer) to service_role;

-- (a linha em supabase_migrations.schema_migrations vai só na cópia para colar no SQL Editor: aqui o CLI do Supabase grava sozinho)

commit;
