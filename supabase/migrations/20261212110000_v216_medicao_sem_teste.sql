-- v216: medição sem contas de teste (P0 da avaliação crítica, Gus 12/12/2026).
-- 1) private.contas_teste: as contas que o admin marca como "de teste" no painel (Pessoas › Conta de teste). Os 2 admins
--    (app_admins) já contam como teste. Nada some do app dessas pessoas: só sai das contas do painel.
-- 2) admin_marcar_teste(p_user, p_teste) e admin_contas_teste(): marcar e ler a lista, só admin.
-- 3) admin_funil ganha p_com_teste (padrão: sem as contas de teste e de admin) e o indicador principal, semana a semana:
--    casas com 2 ou mais moradores que marcaram conta paga (d_pagou), em que os dois usaram (d_juntos) e as duas coisas (d_ambos).
-- Só leitura e uma tabela nova pequena; nenhuma check constraint de tabela existente muda.
-- Desfazer: drop function public.admin_marcar_teste(uuid, boolean); drop function public.admin_contas_teste();
--   drop function public.admin_funil(integer, boolean); a v207 de novo; drop table private.contas_teste.

create table if not exists private.contas_teste (
  user_id uuid primary key references auth.users (id) on delete cascade,
  em timestamptz not null default now(),
  por uuid
);
alter table private.contas_teste enable row level security;
revoke all on table private.contas_teste from public, anon, authenticated;

create or replace function public.admin_marcar_teste(p_user uuid, p_teste boolean)
returns boolean language plpgsql security definer set search_path to 'public', 'auth' as $$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if p_user is null or not exists (select 1 from auth.users where id = p_user) then raise exception 'pessoa não encontrada'; end if;
  if coalesce(p_teste, false) then
    insert into private.contas_teste (user_id, por) values (p_user, auth.uid()) on conflict (user_id) do nothing;
  else
    delete from private.contas_teste where user_id = p_user;
  end if;
  return coalesce(p_teste, false);
end $$;
revoke all on function public.admin_marcar_teste(uuid, boolean) from public, anon;
grant execute on function public.admin_marcar_teste(uuid, boolean) to authenticated;

create or replace function public.admin_contas_teste()
returns json language plpgsql stable security definer set search_path to 'public', 'auth' as $$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  return json_build_object(
    'teste', coalesce((select json_agg(user_id) from private.contas_teste), '[]'::json),
    'admins', coalesce((select json_agg(user_id) from public.app_admins), '[]'::json));
end $$;
revoke all on function public.admin_contas_teste() from public, anon;
grant execute on function public.admin_contas_teste() to authenticated;

drop function if exists public.admin_funil(integer);
create or replace function public.admin_funil(p_days integer default 30, p_com_teste boolean default false)
returns json language plpgsql stable security definer set search_path to 'public', 'auth' as $$
declare
  d int := greatest(7, least(coalesce(p_days, 30), 90));
  t0 date := (now() at time zone 'America/Sao_Paulo')::date;
  w0 date := date_trunc('week', (now() at time zone 'America/Sao_Paulo')::date)::date; -- segunda-feira desta semana
  ini timestamptz := now() - make_interval(days => d);
  -- contas de teste e de admin ficam de fora, a não ser que o painel peça (v216)
  tst uuid[] := case when coalesce(p_com_teste, false) then '{}'::uuid[]
    else array(select user_id from private.contas_teste union select user_id from public.app_admins) end;
  -- casa de teste: todos os moradores são contas de teste ou de admin
  ct uuid[] := case when coalesce(p_com_teste, false) then '{}'::uuid[]
    else array(select household_id from members group by household_id having bool_and(user_id = any(array(select user_id from private.contas_teste union select user_id from public.app_admins)))) end;
  r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  with
  -- eventos do app no período (e os 120 dias de trás que a métrica semanal e as casas novas precisam)
  ev as (select user_id, household_id, name, created_at,
      coalesce(props->>'a', '') a,
      case when props->>'b' ~ '^[a-z_]{2,40}$' then props->>'b' else 'outro' end b,
      case when props->>'e' ~ '^[a-z_]{2,30}$' then props->>'e' else 'outra' end e,
      case when props->>'r' ~ '^[a-z_/()-]{1,40}$' then props->>'r' else 'outra' end rr,
      case when props->>'n' ~ '^[0-9]{1,2}$' then least(greatest((props->>'n')::int, 1), 20) else 1 end q
    from usage_events where name in ('ia', 'bv', 'invite', 'push_on', 'aviso') and created_at >= now() - interval '120 days'
      and not coalesce(user_id = any(tst), false) and not coalesce(household_id = any(ct), false)),
  -- necessidade resolvida (a métrica central da estratégia)
  nr0 as (
    select household_id h, coalesce(updated_at, created_at) t, 'conta' k, 1 q from bill_payments where paid and coalesce(updated_at, created_at) >= now() - interval '120 days'
    union all select household_id, completed_at, 'tarefa', 1 from completions where not coalesce(private, false) and completed_at >= now() - interval '120 days'
    union all select household_id, created_at, 'compra', 1 from purchases where created_at >= now() - interval '120 days'
    union all select household_id, created_at, 'ia', q from ev where name = 'ia' and a = 'aplicou' and household_id is not null),
  nr as (select * from nr0 where not coalesce(h = any(ct), false)),
  -- dias em que a casa usou (abrir o app conta)
  ad as (select household_id h, (created_at at time zone 'America/Sao_Paulo')::date dd from usage_events
      where household_id is not null and created_at >= now() - interval '120 days' and not coalesce(household_id = any(ct), false) and not coalesce(user_id = any(tst), false)
    union select h, (t at time zone 'America/Sao_Paulo')::date from nr),
  -- quem paga: compra das lojas ou plano das lojas
  pago as (select u from (select distinct user_id u from store_events where env = 'PRODUCTION' and (type = 'INITIAL_PURCHASE' and period is distinct from 'TRIAL' or conv or type = 'NON_RENEWING_PURCHASE')
    union select user_id from user_plans where source in ('apple', 'play', 'web') and not teste) x where not coalesce(u = any(tst), false)), -- o teste grátis da loja não é pagamento
  -- casas criadas no período
  hx as (select h.id, h.created_at hc, (h.created_at at time zone 'America/Sao_Paulo')::date hd, coalesce(h.lives_alone, false) la,
      extract(epoch from now() - h.created_at) / 86400 idade,
      (select min(nr.t) from nr where nr.h = h.id and nr.t >= h.created_at) prim,
      (select m.created_at from members m where m.household_id = h.id order by m.created_at offset 1 limit 1) j2,
      exists (select 1 from ev where ev.household_id = h.id and ev.name = 'invite') conv,
      exists (select 1 from private.presentes p where p.household_id = h.id) pres,
      exists (select 1 from members m join pago on pago.u = m.user_id where m.household_id = h.id) pag
    from households h where h.created_at >= ini and not coalesce(h.id = any(ct), false)),
  hy as (select hx.*, exists (select 1 from ad where ad.h = hx.id and ad.dd between hx.hd + 7 and hx.hd + 13) r7 from hx),
  -- 8 semanas, a atual incluída
  wk as (select generate_series(w0 - 49, w0, interval '7 days')::date w),
  -- uso da IA: o plano de hoje de quem pediu
  ia as (select owner_id u, sum(pedidos) ped, sum(custo_micro) micro from private.ai_usage
    where em >= ini and resultado in ('ok', 'invalida', 'falha') and not coalesce(owner_id = any(tst), false) group by owner_id),
  iac as (select ia.*, case
      when up.source in ('apple', 'play', 'web') and (up.lifetime or up.until > now()) then case when up.casa then 'casa' else 'eu' end
      when up.source = 'presente' and up.until > now() then 'presente'
      when up.source = 'admin' and up.tier in ('plus', 'max') and (up.lifetime or up.until is null or up.until > now()) then 'cortesia'
      when private.plus_de(ia.u) then 'coberto'
      else 'gratis' end c
    from ia left join user_plans up on up.user_id = ia.u),
  se as (select * from store_events where env = 'PRODUCTION' and at >= ini and not coalesce(user_id = any(tst), false)),
  pr as (select p.user_id, p.household_id, p.em,
      exists (select 1 from nr where nr.h = p.household_id and nr.t between p.em and p.em + interval '14 days') ativ,
      exists (select 1 from pago where pago.u = p.user_id or pago.u in (select m.user_id from members m where m.household_id = p.household_id)) pag
    from private.presentes p where p.em >= ini and not coalesce(p.user_id = any(tst), false)),
  -- o indicador principal da avaliação (12/12/2026): casas com 2 ou mais moradores (sem contar teste e admin) que marcaram
  -- conta paga na semana, e em quantas os dois usaram o app
  m2 as (select household_id h from members where not coalesce(user_id = any(tst), false) group by household_id having count(*) >= 2),
  uw as (select household_id h, date_trunc('week', (created_at at time zone 'America/Sao_Paulo'))::date w, count(distinct user_id) n
    from usage_events where household_id in (select h from m2) and not coalesce(user_id = any(tst), false) and created_at >= w0 - 56
    group by 1, 2),
  pw as (select distinct h, date_trunc('week', (t at time zone 'America/Sao_Paulo'))::date w from nr where k = 'conta' and h in (select h from m2))
  select json_build_object(
    'days', d,
    -- a métrica central, semana a semana
    'semanas', (select coalesce(json_agg(json_build_object('w', wk.w,
        'casas', admin_k3((select count(distinct ad.h) from ad where ad.dd between wk.w and wk.w + 6)),
        'conta', (select coalesce(sum(q), 0) from nr where nr.k = 'conta' and (nr.t at time zone 'America/Sao_Paulo')::date between wk.w and wk.w + 6),
        'tarefa', (select coalesce(sum(q), 0) from nr where nr.k = 'tarefa' and (nr.t at time zone 'America/Sao_Paulo')::date between wk.w and wk.w + 6),
        'compra', (select coalesce(sum(q), 0) from nr where nr.k = 'compra' and (nr.t at time zone 'America/Sao_Paulo')::date between wk.w and wk.w + 6),
        'ia', (select coalesce(sum(q), 0) from nr where nr.k = 'ia' and (nr.t at time zone 'America/Sao_Paulo')::date between wk.w and wk.w + 6),
        'd_casas', admin_k3((select count(*) from m2)),
        'd_pagou', admin_k3((select count(*) from pw where pw.w = wk.w)),
        'd_juntos', admin_k3((select count(*) from uw where uw.w = wk.w and uw.n >= 2)),
        'd_ambos', admin_k3((select count(*) from pw join uw on uw.h = pw.h and uw.w = pw.w where pw.w = wk.w and uw.n >= 2)),
        'atual', wk.w = w0) order by wk.w), '[]'::json) from wk),
    -- quantas contas ficaram de fora (teste e admin)
    'sem_teste', not coalesce(p_com_teste, false),
    'excluidas', cardinality(tst),
    -- o caminho da casa nova (base = casas com idade para medir cada etapa)
    'casas', (select json_build_object(
        'n', admin_k3(count(*)),
        'b1', admin_k3(count(*) filter (where idade >= 1)), 'res24', admin_k3(count(*) filter (where idade >= 1 and prim < hc + interval '1 day')),
        'b7', admin_k3(count(*) filter (where idade >= 7)), 'res7', admin_k3(count(*) filter (where idade >= 7 and prim < hc + interval '7 days')),
        'h_res', (select round((percentile_cont(0.5) within group (order by extract(epoch from prim - hc) / 3600))::numeric, 1) from hy where prim is not null),
        'conv', admin_k3(count(*) filter (where conv)),
        'junto_b7', admin_k3(count(*) filter (where idade >= 7 and not la)), 'dois7', admin_k3(count(*) filter (where idade >= 7 and not la and j2 < hc + interval '7 days')),
        'b14', admin_k3(count(*) filter (where idade >= 14)), 'r7', admin_k3(count(*) filter (where idade >= 14 and r7)),
        'pres', admin_k3(count(*) filter (where pres)), 'pag', admin_k3(count(*) filter (where pag)))
      from hy),
    -- boas-vindas: pessoas diferentes que chegaram a cada etapa
    'bv', (select coalesce(json_agg(json_build_object('e', e, 'n', admin_k3(n)) order by n desc), '[]'::json)
      from (select e, count(distinct user_id) n from ev where name = 'bv' and created_at >= ini group by e) x),
    -- propostas da IA
    'ia', json_build_object(
      'acoes', (select coalesce(json_object_agg(a, json_build_object('q', q, 'p', admin_k3(p))), '{}'::json)
        from (select a, sum(q) q, count(distinct user_id) p from ev where name = 'ia' and created_at >= ini
              and a in ('mostrou', 'aplicou', 'editou', 'desfez', 'dispensou') group by a) x),
      'blocos', (select coalesce(json_agg(json_build_object('b', b, 'q', q) order by q desc), '[]'::json)
        from (select b, sum(q) q from ev where name = 'ia' and a = 'aplicou' and created_at >= ini group by b order by 2 desc limit 10) x),
      'desfeitos', (select coalesce(json_agg(json_build_object('b', b, 'q', q) order by q desc), '[]'::json)
        from (select b, sum(q) q from ev where name = 'ia' and a = 'desfez' and created_at >= ini group by b order by 2 desc limit 5) x),
      'planos', (select coalesce(json_agg(json_build_object('c', c, 'p', admin_k3(p), 'ped', ped, 'usd', round(micro / 1000000.0, 2)) order by micro desc), '[]'::json)
        from (select c, count(*) p, sum(ped) ped, sum(micro) micro from iac group by c) x),
      'usd', (select round(coalesce(sum(micro), 0) / 1000000.0, 2) from ia),
      'pedidos', (select coalesce(sum(ped), 0) from ia)),
    -- o presente de 14 dias
    'presente', (select json_build_object(
        'n', admin_k3(count(*)), 'ativo', admin_k3(count(*) filter (where em > now() - interval '14 days')),
        'fim', admin_k3(count(*) filter (where em <= now() - interval '14 days')),
        'ativ', admin_k3(count(*) filter (where ativ)), 'pag', admin_k3(count(*) filter (where pag)),
        'fim_pag', admin_k3(count(*) filter (where em <= now() - interval '14 days' and pag)),
        'ativ_fim', admin_k3(count(*) filter (where em <= now() - interval '14 days' and ativ)),
        'ativ_pag', admin_k3(count(*) filter (where em <= now() - interval '14 days' and ativ and pag)))
      from pr),
    -- receita por plano (produto da loja)
    'receita', json_build_object(
      'produtos', (select coalesce(json_agg(json_build_object('p', p, 'cur', cur, 'novas', novas, 'testes', testes, 'renov', renov, 'cancel', cancel, 'v', v, 'usd', usd) order by v desc nulls last), '[]'::json)
        from (select coalesce(product, '?') p, coalesce(currency, '?') cur,
            count(*) filter (where type = 'INITIAL_PURCHASE' and period is distinct from 'TRIAL' or conv or type = 'NON_RENEWING_PURCHASE') novas,
            count(*) filter (where type = 'INITIAL_PURCHASE' and period = 'TRIAL') testes,
            count(*) filter (where type = 'RENEWAL') renov, count(*) filter (where type = 'CANCELLATION') cancel,
            round(sum(price) filter (where price > 0 and type in ('INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE', 'PRODUCT_CHANGE')), 2) v,
            round(sum(price_usd) filter (where price_usd > 0 and type in ('INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE', 'PRODUCT_CHANGE')), 2) usd
          from se group by 1, 2) x),
      'casa', admin_k3((select count(*) from user_plans where source in ('apple', 'play', 'web') and casa and (lifetime or until > now()) and not coalesce(user_id = any(tst), false))),
      'eu', admin_k3((select count(*) from user_plans where source in ('apple', 'play', 'web') and not casa and (lifetime or until > now()) and not coalesce(user_id = any(tst), false))),
      'sandbox', (select count(*) from store_events where env is distinct from 'PRODUCTION' and at >= ini),
      'eventos', (select count(*) from store_events)),
    -- avisos: quem ligou, enviados e tocados
    'avisos', json_build_object(
      'ligaram', admin_k3((select count(distinct user_id) from ev where name = 'push_on' and created_at >= ini)),
      'enviados', (select count(*) from push_log where sent_at >= ini and not coalesce(user_id = any(tst), false)),
      'tipos', (select coalesce(json_agg(json_build_object('k', k, 'n', n) order by n desc), '[]'::json)
        from (select regexp_replace(kind, '[#@:-].*$', '') k, count(*) n from push_log where sent_at >= ini and not coalesce(user_id = any(tst), false) group by 1 order by 2 desc limit 12) x),
      'tocados', (select count(*) from ev where name = 'aviso' and created_at >= ini),
      'pessoas', admin_k3((select count(distinct user_id) from ev where name = 'aviso' and created_at >= ini)),
      'destinos', (select coalesce(json_agg(json_build_object('r', rr, 'n', n) order by n desc), '[]'::json)
        from (select rr, count(*) n from ev where name = 'aviso' and created_at >= ini group by 1 order by 2 desc limit 8) x))
  ) into r;
  return r;
end $$;
revoke all on function public.admin_funil(integer, boolean) from public, anon;
grant execute on function public.admin_funil(integer, boolean) to authenticated;
