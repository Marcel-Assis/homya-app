-- v205: dar o Plus pelo painel do admin (pedido do Marcel, 07/12/2026; thread "Melhorar o painel de admin no computador").
-- 1. admin_dar_plus: o admin escolhe Plus Casa (vale para quem mora com a pessoa) ou Plus Só Eu, e o prazo (dias, até uma data
--    ou para sempre). Tira o "teste": quem estava no presente de 14 dias e ganha o Plus do admin passa a ter a cota cheia.
-- 2. admin_set_user_plan (o botão antigo) também tira o teste; antes, dar o Plus a quem estava no presente deixava a cota de 10.
-- 3. admin_dar_pedidos: pedidos da IA de cortesia, somados ao mês (como o pacote +50 da loja, origem 'cortesia').
-- 4. admin_planos: quem tem plano, com nome, e-mail, casa, se é Casa ou Só Eu, origem e os pedidos da IA do mês.
-- 5. admin_pessoa_plano: a ficha de uma pessoa no painel (plano, quem cobre, cota da IA, presente, histórico do admin).
-- As cotas (3 Grátis, 300 Casa, 10 presente, 100 Só Eu) são as de supabase/functions/homya-mcp/chat.ts (PEDIDOS_*).
-- Desfazer: drop das 4 funções novas e admin_set_user_plan como na linha de base.

create or replace function public.admin_set_user_plan(p_user uuid, p_tier text, p_days integer default null, p_lifetime boolean default false,
  p_note text default null)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if p_tier not in ('free', 'plus', 'max') then raise exception 'plano inválido'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'pessoa não encontrada'; end if;
  if p_tier = 'free' then
    delete from user_plans where user_id = p_user;
  else
    insert into user_plans (user_id, tier, until, lifetime, source, note, granted_by, updated_at, teste)
    values (p_user, p_tier, case when not coalesce(p_lifetime, false) and coalesce(p_days, 0) > 0 then now() + make_interval(days => p_days) end,
            coalesce(p_lifetime, false), 'admin', left(p_note, 200), auth.uid(), now(), false)
    on conflict (user_id) do update set tier = excluded.tier, until = excluded.until, lifetime = excluded.lifetime, source = 'admin',
      note = excluded.note, granted_by = excluded.granted_by, updated_at = now(), teste = false;
  end if;
  insert into admin_log (admin_id, action, detail, created_at)
  values (auth.uid(), 'user_plan', jsonb_build_object('user', p_user, 'tier', p_tier, 'days', p_days, 'lifetime', coalesce(p_lifetime, false), 'note', left(p_note, 200)), now());
end $$;

create or replace function public.admin_dar_plus(p_user uuid, p_casa boolean default true, p_days integer default null, p_ate date default null,
  p_lifetime boolean default false, p_note text default null)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_ate timestamptz;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'pessoa não encontrada'; end if;
  if p_ate is not null and p_ate <= (now() at time zone 'America/Sao_Paulo')::date then raise exception 'a data precisa ser depois de hoje'; end if;
  if p_days is not null and (p_days < 1 or p_days > 3650) then raise exception 'prazo inválido'; end if;
  v_ate := case when coalesce(p_lifetime, false) then null
                when p_ate is not null then (p_ate + 1)::timestamp at time zone 'America/Sao_Paulo' -- vale o dia todo
                when p_days is not null then now() + make_interval(days => p_days) end;
  insert into user_plans (user_id, tier, until, lifetime, source, note, granted_by, updated_at, teste, casa)
  values (p_user, 'plus', v_ate, coalesce(p_lifetime, false), 'admin', left(p_note, 200), auth.uid(), now(), false, coalesce(p_casa, true))
  on conflict (user_id) do update set tier = 'plus', until = excluded.until, lifetime = excluded.lifetime, source = 'admin',
    note = excluded.note, granted_by = excluded.granted_by, updated_at = now(), teste = false, casa = excluded.casa;
  insert into admin_log (admin_id, action, detail, created_at)
  values (auth.uid(), 'user_plan', jsonb_build_object('user', p_user, 'tier', 'plus', 'casa', coalesce(p_casa, true), 'days', p_days,
    'ate', p_ate, 'lifetime', coalesce(p_lifetime, false), 'note', left(p_note, 200)), now());
end $$;
revoke all on function public.admin_dar_plus(uuid, boolean, integer, date, boolean, text) from public, anon;
grant execute on function public.admin_dar_plus(uuid, boolean, integer, date, boolean, text) to authenticated;

create or replace function public.admin_dar_pedidos(p_user uuid, p_quantidade integer, p_note text default null)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'pessoa não encontrada'; end if;
  if p_quantidade is null or p_quantidade < 1 or p_quantidade > 500 then raise exception 'quantidade inválida'; end if;
  insert into private.ai_pedidos_extra (owner_id, mes, quantidade, origem)
  values (p_user, date_trunc('month', now())::date, p_quantidade, 'cortesia');
  insert into admin_log (admin_id, action, detail, created_at)
  values (auth.uid(), 'ia_pedidos', jsonb_build_object('user', p_user, 'quantidade', p_quantidade, 'note', left(p_note, 200)), now());
end $$;
revoke all on function public.admin_dar_pedidos(uuid, integer, text) from public, anon;
grant execute on function public.admin_dar_pedidos(uuid, integer, text) to authenticated;

-- os pedidos da IA de uma pessoa neste período (mesma conta do chat: assistente_ia_uso)
create or replace function private.admin_ia_uso(p_user uuid)
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'usados', (select coalesce(sum(u.pedidos), 0)::int from private.ai_usage u
                 where u.owner_id = any(q.grupo) and u.em >= q.desde and u.resultado in ('ok', 'invalida', 'reservado')),
    'limite', q.limite, 'plus', q.plus, 'teste', q.teste)
  from private.cota_da_ia(p_user, 3, 300, 10, 100) q
$$;
revoke all on function private.admin_ia_uso(uuid) from public, anon, authenticated;

create or replace function public.admin_planos()
returns json language plpgsql stable security definer set search_path to 'public', 'auth' as $$
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  return coalesce((
    select json_agg(json_build_object('u', p.user_id, 'n', hm.display_name, 'a', hm.avatar, 'e', u.email, 'h', hm.house, 'hs', hm.size,
      'tier', p.tier, 'casa', p.casa, 'teste', p.teste, 'src', p.source, 'ate', p.until, 'life', p.lifetime, 'note', p.note, 'em', p.updated_at,
      'ia', private.admin_ia_uso(p.user_id)) order by p.updated_at desc)
    from user_plans p join auth.users u on u.id = p.user_id
    left join lateral (
      select m.display_name, m.avatar, h.name as house, (select count(*) from members x where x.household_id = m.household_id) as size
      from members m join households h on h.id = m.household_id where m.user_id = p.user_id order by m.created_at limit 1
    ) hm on true), '[]'::json);
end $$;
revoke all on function public.admin_planos() from public, anon;
grant execute on function public.admin_planos() to authenticated;

create or replace function public.admin_pessoa_plano(p_user uuid)
returns json language plpgsql stable security definer set search_path to 'public', 'auth' as $$
declare r json;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  select json_build_object(
    'u', u.id, 'e', u.email, 'j', u.created_at, 'n', hm.display_name, 'a', hm.avatar, 'h', hm.house, 'hs', hm.size,
    'plano', (select json_build_object('tier', p.tier, 'casa', p.casa, 'teste', p.teste, 'src', p.source, 'ate', p.until, 'life', p.lifetime,
                'note', p.note, 'em', p.updated_at) from user_plans p where p.user_id = u.id),
    -- coberto pelo Plus Casa de quem mora junto (sem plano próprio)
    'coberto', (select json_build_object('n', o.display_name, 'ate', up.until, 'life', up.lifetime) from user_plans up
                join members o on o.user_id = up.user_id
                where up.user_id <> u.id and up.casa and up.tier in ('plus', 'max') and (up.lifetime or up.until is null or up.until > now())
                  and o.household_id in (select m.household_id from members m where m.user_id = u.id) limit 1),
    'ia', private.admin_ia_uso(u.id),
    'extra', (select coalesce(sum(e.quantidade), 0) from private.ai_pedidos_extra e where e.owner_id = u.id and e.mes = date_trunc('month', now())::date),
    'presente', (select pr.em from private.presentes pr where pr.user_id = u.id),
    'hist', coalesce((select json_agg(json_build_object('em', l.created_at, 'acao', l.action, 'd', l.detail) order by l.created_at desc)
              from (select * from admin_log l where l.action in ('user_plan', 'ia_pedidos') and l.detail->>'user' = u.id::text
                    order by l.created_at desc limit 10) l), '[]'::json))
  into r
  from auth.users u
  left join lateral (
    select m.display_name, m.avatar, h.name as house, (select count(*) from members x where x.household_id = m.household_id) as size
    from members m join households h on h.id = m.household_id where m.user_id = u.id order by m.created_at limit 1
  ) hm on true
  where u.id = p_user;
  if r is null then raise exception 'pessoa não encontrada'; end if;
  return r;
end $$;
revoke all on function public.admin_pessoa_plano(uuid) from public, anon;
grant execute on function public.admin_pessoa_plano(uuid) to authenticated;
