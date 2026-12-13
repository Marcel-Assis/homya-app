-- v231 (Gus 13/12/2026, DEC-M-166; C-05 da estratégia comercial de 11/12): os dois cofres da Mya.
--  O teto geral do mês (p_teto_global, US$ 4) passa a valer só para o cofre do presente de 14 dias (e do Grátis): muita gente no
--  presente nunca para a Mya de quem paga. Quem paga tem o cofre dele, sem o teto geral, só com o teto da casa (v215) e um freio de
--  segurança alto e opcional (p_teto_pagantes; null = sem freio). Cada pedido grava de que cofre saiu (ai_usage.presente).
--  O alarme dos 20% da receita fica no painel do admin (aba Funil), que já soma o custo por plano e a receita das lojas.
begin;

alter table private.ai_usage add column if not exists presente boolean not null default false;
create index if not exists ai_usage_cofre_mes on private.ai_usage (presente, em);

drop function if exists public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer, bigint);
create function public.assistente_ia_reservar_pedido(p_owner uuid, p_maximo bigint, p_teto_global bigint, p_gratis integer, p_plus integer,
  p_modelo text, p_teste integer default 10, p_eu integer default 100, p_teto_casa bigint default null, p_teto_pagantes bigint default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_cofre bigint; v_casa bigint; v_usados integer; v_id bigint; q record; v_motivo text; v_presente boolean;
begin
  perform pg_advisory_xact_lock(hashtext('homya.ai_usage'));
  select * into q from private.cota_da_ia(p_owner, p_gratis, p_plus, p_teste, p_eu);
  -- o cofre do presente: quem está no presente de 14 dias ou não tem o Plus; o resto é de quem paga (ou ganhou do admin)
  v_presente := coalesce(q.teste, false) or not coalesce(q.plus, false);
  select coalesce(sum(u.pedidos), 0)::int into v_usados from private.ai_usage u
    where u.owner_id = any(q.grupo) and u.em >= q.desde and u.resultado in ('ok', 'invalida', 'reservado');
  select coalesce(sum(u.custo_micro), 0) into v_cofre from private.ai_usage u
    where u.em >= date_trunc('month', now()) and u.presente = v_presente;
  select coalesce(sum(u.custo_micro), 0) into v_casa from private.ai_usage u
    where u.owner_id = any(q.grupo) and u.em >= date_trunc('month', now());

  v_motivo := case
    when v_presente and v_cofre + p_maximo > p_teto_global then 'geral'
    when not v_presente and p_teto_pagantes is not null and v_cofre + p_maximo > p_teto_pagantes then 'geral'
    when p_teto_casa is not null and v_casa + p_maximo > p_teto_casa then 'casa'
    when v_usados >= q.limite then 'pessoa'
  end;
  if v_motivo is not null then
    insert into private.ai_usage(owner_id, modelo, custo_micro, resultado, presente) values (p_owner, p_modelo, 0, 'limite', v_presente);
    return jsonb_build_object('id', null, 'usados', v_usados, 'limite', q.limite, 'plus', q.plus, 'teste', q.teste, 'motivo', v_motivo);
  end if;
  insert into private.ai_usage(owner_id, modelo, custo_micro, resultado, presente) values (p_owner, p_modelo, p_maximo, 'reservado', v_presente)
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'usados', v_usados + 1, 'limite', q.limite, 'plus', q.plus, 'teste', q.teste, 'motivo', null);
end $$;
revoke all on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer, bigint, bigint) from public, anon, authenticated;
grant execute on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer, bigint, bigint) to service_role;

-- (a linha em supabase_migrations.schema_migrations vai só na cópia para colar no SQL Editor: aqui o CLI do Supabase grava sozinho)

commit;
