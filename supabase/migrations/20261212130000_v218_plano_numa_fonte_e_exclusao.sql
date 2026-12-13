-- v218: três correções do P2 da avaliação crítica (Gus, 12/12/2026, "pode avançar numa thread com os itens do P2").
--
-- 1) Uma fonte só de plano. O Plus mora em user_plans desde 25/10 (e vale para a casa toda desde 05/12); households.plan e
--    households.plan_until ficaram de sobra ("free" nas 34 casas, conferido em 12/12) e confundiam consulta, painel e suporte.
--    Saem as duas colunas, o gatilho protect_plan (que só protegia essas colunas), a regra households_plan_check e a função
--    admin_support_plan (gravava o plano antigo da casa e o painel já não a chamava). O admin_support passa a mostrar o plano
--    que vale de verdade: o de user_plans de quem mora na casa (o Plus Casa de qualquer morador, ou o Só Eu de quem pediu).
--    Nada mais lê essas colunas (conferido em 12/12: funções de public e private, gatilhos, views e o código do app e das funções).
--
-- 2) Exclusão completa de quem está em várias casas (IA-006). Antes, a função account saía de cada casa numa chamada separada:
--    se uma falhasse no meio, a pessoa ficava fora de algumas casas e com a conta ainda de pé. Agora excluir_dados_da_conta faz
--    tudo numa transação só (sai de todas as casas, apaga a casa que fica vazia, passa a responsabilidade ao morador mais antigo,
--    apaga avisos e preferências): ou vai tudo, ou nada. Só a função account chama (service_role); o login é apagado depois,
--    e repetir a exclusão termina o que faltou.
--
-- 3) Revisão das funções com permissão elevada (avisos do Supabase). Conferido em 12/12: as admin_* checam is_app_admin; nenhuma
--    é chamável sem login; as que recebem uma casa ou uma pessoa conferem auth.uid(). Três auxiliares de private (plus_de,
--    pontos_da_surpresa, anuncios_ligados) eram chamáveis por qualquer pessoa logada e diziam se OUTRA pessoa tem o Plus: só
--    funções do próprio banco as usam, então o app perde o acesso direto.

-- 1) uma fonte só de plano
create or replace function public.admin_support(p_code text)
 returns json
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare s support_codes; h uuid; p user_plans;
begin
  if not is_app_admin() then raise exception 'acesso negado'; end if;
  select * into s from support_codes where code = upper(btrim(p_code)) and expires_at > now();
  if s.code is null then raise exception 'código inválido ou vencido'; end if;
  h := s.household_id;
  -- o plano que vale (user_plans, a única fonte): o de quem pediu, ou o Plus Casa de alguém da casa
  select up.* into p from user_plans up
   where (up.lifetime or up.until is null or up.until > now())
     and (up.user_id = s.user_id or (up.casa and up.user_id in (select user_id from members where household_id = h)))
   order by (up.user_id = s.user_id) desc, up.lifetime desc, up.until desc nulls first
   limit 1;
  return json_build_object(
    'code', s.code, 'expires_at', s.expires_at,
    'house', (select json_build_object('created', created_at::date, 'solo', coalesce(lives_alone, false), 'league', league) from households where id = h),
    'plan', case when p.user_id is null then null else json_build_object('tier', 'plus', 'casa', p.casa, 'source', p.source, 'until', p.until,
      'lifetime', p.lifetime, 'teste', p.teste, 'requester', p.user_id = s.user_id) end,
    'counts', json_build_object(
      'members', (select count(*) from members where household_id = h),
      'tasks_open', (select count(*) from tasks where household_id = h and status = 'open'),
      'done30', (select count(*) from completions where household_id = h and completed_at > now() - interval '30 days'),
      'shop_items', (select count(*) from shopping_items where household_id = h),
      'purchases', (select count(*) from purchases where household_id = h),
      'bills', (select count(*) from bills where household_id = h and active),
      'posts', (select count(*) from house_posts where household_id = h)),
    'people', (select json_agg(json_build_object('n', rn, 'requester', p2.user_id = s.user_id, 'role', coalesce(p2.role, 'admin'),
        'v', o.props->>'v', 'platform', o.props->>'platform', 'installed', (o.props->>'installed')::boolean, 'q', (o.props->>'q')::int, 'last_open', o.created_at,
        'push', exists (select 1 from push_subscriptions ps where ps.user_id = p2.user_id)) order by rn)
      from (select m.*, row_number() over (order by m.created_at) rn from members m where m.household_id = h) p2
      left join lateral (select props, created_at from usage_events e where e.user_id = p2.user_id and e.name = 'open' order by created_at desc limit 1) o on true),
    'errors', (select coalesce(json_agg(json_build_object('message', m, 'v', v, 'n', n, 'last', l) order by l desc), '[]'::json) from (
        select left(message, 200) m, app_version v, count(*) n, max(created_at) l from client_errors
        where user_id in (select user_id from members where household_id = h) and created_at > now() - interval '14 days' group by 1, 2 order by 4 desc limit 20) e));
end $function$;

drop function if exists public.admin_support_plan(text, text, integer);
drop trigger if exists protect_plan on public.households;
drop function if exists public.protect_plan();
alter table public.households drop constraint if exists households_plan_check;
alter table public.households drop column if exists plan_until;
alter table public.households drop column if exists plan;

-- 2) exclusão completa numa transação só (IA-006)
create or replace function public.excluir_dados_da_conta(p_user uuid)
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare h uuid; n int; saiu int := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'acesso negado'; end if;
  if p_user is null then raise exception 'pessoa inválida'; end if;
  -- uma exclusão por vez para a mesma pessoa (dois toques seguidos não se atropelam)
  perform pg_advisory_xact_lock(hashtextextended('excluir-conta:' || p_user::text, 0));
  for h in select household_id from members where user_id = p_user order by created_at for update loop
    delete from members where user_id = p_user and household_id = h;
    saiu := saiu + 1;
    select count(*) into n from members where household_id = h;
    if n = 0 then
      delete from households where id = h;
    elsif not exists (select 1 from members where household_id = h and role = 'admin') then
      -- saiu o último responsável: o morador mais antigo assume (como em leave_household)
      update members set role = 'admin', perms = '{}'::jsonb
       where household_id = h
         and user_id = (select user_id from members where household_id = h order by created_at, user_id limit 1);
    end if;
    -- o que era dela de fazer ou pagar fica sem dono (a casa vê e redistribui), como em remover_morador
    update tasks set assigned_to = null where household_id = h and assigned_to = p_user;
    update bills set assigned_to = null where household_id = h and assigned_to = p_user;
  end loop;
  delete from push_subscriptions where user_id = p_user;
  delete from user_state where user_id = p_user;
  return saiu;
end $function$;
revoke all on function public.excluir_dados_da_conta(uuid) from public, anon, authenticated;
grant execute on function public.excluir_dados_da_conta(uuid) to service_role;

-- 3) auxiliares de private: só as funções do banco chamam
revoke all on function private.plus_de(uuid) from public, anon, authenticated;
revoke all on function private.pontos_da_surpresa(uuid) from public, anon, authenticated;
revoke all on function private.anuncios_ligados() from public, anon, authenticated;
