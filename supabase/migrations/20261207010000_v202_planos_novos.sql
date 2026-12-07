-- v202: os planos novos do Plus (Gus, 06/12/2026, DEC-M-052; cartão das 20:32Z "Sim, como proposto").
-- 1. Plus Casa e Plus Só Eu: user_plans.casa diz se o plano cobre a casa toda (Casa) ou só quem assinou (Só Eu). O que já existe
--    fica como Casa (padrão true), então nada muda para quem já tem o Plus.
-- 2. A cota da IA: Casa 300 por mês para a casa; Só Eu 100 só da pessoa (p_eu); presente 10 pedidos em 14 dias (p_teste);
--    Grátis 3 pedidos de boas-vindas, uma vez só (p_gratis, contados desde sempre).
-- 3. A busca na web vale 3 pedidos: ai_usage.pedidos (1 por padrão) e assistente_ia_reconciliar(..., p_pedidos).
-- 4. O presente de 14 dias sem cartão (abrir_presente): uma vez por pessoa e por casa, Plus Casa com a cota do teste.
-- 5. O pacote +50 pedidos comprado na loja (ia_somar_pacote, só a função revenuecat chama), sem contar o mesmo evento duas vezes.
-- Desfazer: voltar plus_de/grupo_da_ia/teste_de/reservar/uso/reconciliar para v197, v200 e v201; as colunas novas podem ficar.

alter table public.user_plans add column if not exists casa boolean not null default true;
alter table public.user_plans drop constraint if exists user_plans_source_check;
alter table public.user_plans add constraint user_plans_source_check check (source = any (array['admin', 'play', 'apple', 'web', 'presente']));
alter table private.ai_usage add column if not exists pedidos smallint not null default 1 check (pedidos between 1 and 10);
alter table private.ai_pedidos_extra add column if not exists evento text;
create unique index if not exists ai_pedidos_extra_evento on private.ai_pedidos_extra (evento) where evento is not null;

create table if not exists private.presentes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  household_id uuid,
  em timestamptz not null default now()
);
alter table private.presentes enable row level security;
revoke all on private.presentes from public, anon, authenticated;

-- quem tem o Plus: o plano da própria pessoa (Casa ou Só Eu) ou o Plus Casa de alguém que divide a casa com ela
create or replace function private.plus_de(p_user uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from user_plans up
    where up.tier in ('plus', 'max') and (up.lifetime or up.until is null or up.until > now())
      and (up.user_id = p_user
           or (up.casa and up.user_id in (select o.user_id from members o
                                           where o.household_id in (select m.household_id from members m where m.user_id = p_user))))
  )
$$;

-- coberto por um Plus Casa (o da pessoa ou o de quem mora com ela): a cota é da casa
create or replace function private.plus_casa_de(p_user uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (
    select 1 from user_plans up
    where up.tier in ('plus', 'max') and up.casa and (up.lifetime or up.until is null or up.until > now())
      and (up.user_id = p_user
           or up.user_id in (select o.user_id from members o
                              where o.household_id in (select m.household_id from members m where m.user_id = p_user)))
  )
$$;
revoke all on function private.plus_casa_de(uuid) from public, anon, authenticated;

-- quem soma no mesmo pacote: no Plus Casa, a pessoa e quem divide a casa com ela; no Só Eu e no Grátis, só ela
create or replace function private.grupo_da_ia(p_owner uuid)
returns uuid[] language sql stable security definer set search_path to 'public' as $$
  select case when private.plus_casa_de(p_owner) then
    array(select distinct x from (
      select p_owner as x
      union select o.user_id from members o where o.household_id in (select m.household_id from members m where m.user_id = p_owner)
    ) g)
  else array[p_owner] end
$$;
revoke all on function private.grupo_da_ia(uuid) from public, anon, authenticated;

-- no teste: todo Plus que cobre a pessoa é o período grátis da loja ou o presente
create or replace function private.teste_de(p_user uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select private.plus_de(p_user) and not exists (
    select 1 from user_plans up
    where up.tier in ('plus', 'max') and (up.lifetime or up.until is null or up.until > now())
      and not (up.teste and up.source in ('apple', 'play', 'presente') and not up.lifetime)
      and (up.user_id = p_user
           or (up.casa and up.user_id in (select o.user_id from members o
                                           where o.household_id in (select m.household_id from members m where m.user_id = p_user))))
  )
$$;
revoke all on function private.teste_de(uuid) from public, anon, authenticated;

-- a cota de uma pessoa: limite, desde quando conta e se é Plus/teste (o mesmo para reservar e para ler)
create or replace function private.cota_da_ia(p_owner uuid, p_gratis integer, p_plus integer, p_teste integer, p_eu integer)
returns table (plus boolean, teste boolean, limite integer, desde timestamptz, grupo uuid[])
language plpgsql stable security definer set search_path to 'public' as $$
declare v_plus boolean; v_teste boolean; v_casa boolean; v_extra integer; v_grupo uuid[];
begin
  v_plus := private.plus_de(p_owner);
  v_teste := v_plus and private.teste_de(p_owner);
  v_casa := v_plus and private.plus_casa_de(p_owner);
  v_grupo := private.grupo_da_ia(p_owner);
  select coalesce(sum(e.quantidade), 0)::int into v_extra from private.ai_pedidos_extra e
    where e.owner_id = any(v_grupo) and e.mes = date_trunc('month', now())::date;
  return query select v_plus, v_teste,
    (case when v_teste then p_teste when v_casa then p_plus when v_plus then p_eu else p_gratis end) + v_extra,
    case when v_teste then now() - interval '14 days' when v_plus then date_trunc('month', now()) else '-infinity'::timestamptz end,
    v_grupo;
end $$;
revoke all on function private.cota_da_ia(uuid, integer, integer, integer, integer) from public, anon, authenticated;

drop function if exists public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer);
create function public.assistente_ia_reservar_pedido(p_owner uuid, p_maximo bigint, p_teto_global bigint, p_gratis integer, p_plus integer,
  p_modelo text, p_teste integer default 10, p_eu integer default 100)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_global bigint; v_usados integer; v_id bigint; q record;
begin
  perform pg_advisory_xact_lock(hashtext('homya.ai_usage'));
  select * into q from private.cota_da_ia(p_owner, p_gratis, p_plus, p_teste, p_eu);
  select coalesce(sum(u.pedidos), 0)::int into v_usados from private.ai_usage u
    where u.owner_id = any(q.grupo) and u.em >= q.desde and u.resultado in ('ok', 'invalida', 'reservado');
  select coalesce(sum(u.custo_micro), 0) into v_global from private.ai_usage u where u.em >= date_trunc('month', now());

  if v_global + p_maximo > p_teto_global or v_usados >= q.limite then
    insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, 0, 'limite');
    return jsonb_build_object('id', null, 'usados', v_usados, 'limite', q.limite, 'plus', q.plus, 'teste', q.teste,
      'motivo', case when v_global + p_maximo > p_teto_global then 'geral' else 'pessoa' end);
  end if;
  insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, p_maximo, 'reservado')
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'usados', v_usados + 1, 'limite', q.limite, 'plus', q.plus, 'teste', q.teste, 'motivo', null);
end $$;
revoke all on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer) from public, anon, authenticated;
grant execute on function public.assistente_ia_reservar_pedido(uuid, bigint, bigint, integer, integer, text, integer, integer) to service_role;

drop function if exists public.assistente_ia_uso(uuid, integer, integer, integer);
create function public.assistente_ia_uso(p_owner uuid, p_gratis integer, p_plus integer, p_teste integer default 10, p_eu integer default 100)
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'usados', (select coalesce(sum(u.pedidos), 0)::int from private.ai_usage u
                 where u.owner_id = any(q.grupo) and u.em >= q.desde and u.resultado in ('ok', 'invalida', 'reservado')),
    'limite', q.limite, 'plus', q.plus, 'teste', q.teste)
  from private.cota_da_ia(p_owner, p_gratis, p_plus, p_teste, p_eu) q
$$;
revoke all on function public.assistente_ia_uso(uuid, integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.assistente_ia_uso(uuid, integer, integer, integer, integer) to service_role;

-- acerta o custo e quantos pedidos valeu (a busca na web vale 3)
drop function if exists public.assistente_ia_reconciliar(bigint, integer, integer, bigint, integer, text);
create function public.assistente_ia_reconciliar(p_id bigint, p_tokens_in integer, p_tokens_out integer, p_custo bigint, p_latencia integer,
  p_resultado text, p_pedidos integer default 1)
returns void language sql security definer set search_path = '' as $$
  update private.ai_usage set tokens_in = p_tokens_in, tokens_out = p_tokens_out, custo_micro = p_custo,
    latencia_ms = p_latencia, resultado = p_resultado, pedidos = greatest(1, least(10, p_pedidos))
  where id = p_id and resultado = 'reservado'
$$;
revoke all on function public.assistente_ia_reconciliar(bigint, integer, integer, bigint, integer, text, integer) from public, anon, authenticated;
grant execute on function public.assistente_ia_reconciliar(bigint, integer, integer, bigint, integer, text, integer) to service_role;

-- o presente de 14 dias: quem nunca teve presente (nem ninguém das casas dela) e não tem Plus ganha o Plus Casa no teste
create or replace function public.abrir_presente()
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_uid uuid := auth.uid(); v_casa uuid; v_ate timestamptz := now() + interval '14 days';
begin
  if v_uid is null then raise exception 'sem login' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('homya.presente'));
  if private.plus_de(v_uid) then return jsonb_build_object('ok', false, 'motivo', 'ja_tem_plus'); end if;
  if exists (select 1 from private.presentes p where p.user_id = v_uid
             or p.household_id in (select m.household_id from public.members m where m.user_id = v_uid)) then
    return jsonb_build_object('ok', false, 'motivo', 'ja_usou');
  end if;
  select m.household_id into v_casa from public.members m where m.user_id = v_uid limit 1;
  insert into private.presentes(user_id, household_id) values (v_uid, v_casa);
  insert into public.user_plans(user_id, tier, until, lifetime, source, teste, casa, note, updated_at)
    values (v_uid, 'plus', v_ate, false, 'presente', true, true, 'presente de 14 dias', now())
    on conflict (user_id) do update set tier = 'plus', until = v_ate, lifetime = false, source = 'presente', teste = true, casa = true,
      note = 'presente de 14 dias', updated_at = now()
    where not public.user_plans.lifetime and public.user_plans.until is not null and public.user_plans.until <= now();
  return jsonb_build_object('ok', true, 'ate', v_ate);
end $$;
revoke all on function public.abrir_presente() from public, anon;
grant execute on function public.abrir_presente() to authenticated;

-- o pacote +50 da loja (função revenuecat, evento NON_RENEWING_PURCHASE): soma no mês, uma vez por evento
create or replace function public.ia_somar_pacote(p_owner uuid, p_evento text, p_quantidade integer default 50)
returns boolean language plpgsql security definer set search_path to '' as $$
begin
  insert into private.ai_pedidos_extra(owner_id, mes, quantidade, origem, evento)
    values (p_owner, date_trunc('month', now())::date, p_quantidade, 'compra', p_evento)
    on conflict (evento) where evento is not null do nothing;
  return found;
end $$;
revoke all on function public.ia_somar_pacote(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.ia_somar_pacote(uuid, text, integer) to service_role;
