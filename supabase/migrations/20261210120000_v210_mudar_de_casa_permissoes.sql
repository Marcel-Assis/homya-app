-- v210: mudar_de_casa segue as permissões de quem é dependente nas duas casas, só move lista com itens da própria pessoa
-- e avisa a casa de origem (revisão do Codex no PR #433, 10/12/2026)

-- a mesma regra de my_perm e is_house_admin, mas para uma casa escolhida (my_perm olha só a casa aberta)
create or replace function private.perm_em(p_casa uuid, p_key text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select coalesce((select case when m.role is distinct from 'dependent' then true
    else coalesce((m.perms ->> p_key)::boolean, p_key in ('shop', 'own_tasks', 'mural')) end
    from members m where m.user_id = auth.uid() and m.household_id = p_casa), false)
$$;
create or replace function private.admin_em(p_casa uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from members where user_id = auth.uid() and household_id = p_casa and role = 'admin')
$$;
revoke all on function private.perm_em(uuid, text) from public, anon, authenticated;
revoke all on function private.admin_em(uuid) from public, anon, authenticated;

create or replace function public.mudar_de_casa(p_tipo text, p_id uuid, p_lista text, p_destino uuid, p_copiar boolean) returns uuid
language plpgsql security definer set search_path to 'public' as $$
declare v_origem uuid; v_novo uuid := gen_random_uuid(); v_dono uuid; v_priv boolean;
  mora_dest boolean := exists (select 1 from members where household_id = p_destino and user_id = auth.uid());
begin
  if auth.uid() is null then raise exception 'entre na sua conta'; end if;
  if not mora_dest then raise exception 'você não mora na casa de destino'; end if;
  if p_tipo = 'tarefa' then
    select household_id, created_by, private into v_origem, v_dono, v_priv from tasks where id = p_id;
  elsif p_tipo = 'conta' then
    select household_id, created_by, private into v_origem, v_dono, v_priv from bills where id = p_id;
  elsif p_tipo = 'habito' then
    select household_id, created_by, private into v_origem, v_dono, v_priv from goals where id = p_id and kind not in ('save', 'debt');
  elsif p_tipo = 'lista' then
    v_origem := my_household(); v_dono := auth.uid(); v_priv := false;
  else raise exception 'tipo inválido';
  end if;
  if v_origem is null or not exists (select 1 from members where household_id = v_origem and user_id = auth.uid()) then raise exception 'não encontrado'; end if;
  if v_origem = p_destino then raise exception 'já está nessa casa'; end if;
  -- a mesma regra do app: só quem criou muda (DEC "quem mexe"); o "só eu" de outra pessoa nem aparece
  if v_dono is distinct from auth.uid() and (v_priv or not p_copiar) then raise exception 'só quem criou pode mover'; end if;
  -- as permissões de quem é dependente valem nas duas casas (as mesmas das políticas: bills_dep_*, sothers_dep_*, guard_dep_tasks)
  if p_tipo = 'tarefa' and not ((private.perm_em(v_origem, 'own_tasks') or private.perm_em(v_origem, 'edit_tasks'))
      and (private.perm_em(p_destino, 'own_tasks') or private.perm_em(p_destino, 'edit_tasks'))) then
    raise exception 'sem permissão para mexer nas tarefas';
  elsif p_tipo = 'conta' and not (private.perm_em(v_origem, 'bills') and private.admin_em(p_destino) and (p_copiar or private.admin_em(v_origem))) then
    raise exception 'só um responsável mexe nas contas';
  elsif p_tipo = 'lista' and not (private.perm_em(v_origem, 'shop') and private.perm_em(p_destino, 'shop')) then
    raise exception 'sem permissão para mexer nas compras';
  end if;

  if p_tipo = 'tarefa' then
    if p_copiar then
      insert into tasks select (jsonb_populate_record(null::tasks, to_jsonb(t) || jsonb_build_object(
        'id', v_novo, 'household_id', p_destino, 'created_by', auth.uid(), 'created_at', now(), 'status', 'open', 'completed_by', null, 'completed_at', null,
        'assigned_to', case when exists (select 1 from members where household_id = p_destino and user_id = t.assigned_to) then t.assigned_to end,
        'timer_started_at', null, 'timer_secs', 0, 'timer_by', null, 'reminded_at', null, 'reminded2_at', null))).* from tasks t where t.id = p_id;
    else
      update tasks set household_id = p_destino,
        assigned_to = case when exists (select 1 from members where household_id = p_destino and user_id = assigned_to) then assigned_to end
        where id = p_id;
      update completions set household_id = p_destino where task_id = p_id;
      delete from house_votes where task_id = p_id;
      v_novo := p_id;
    end if;
  elsif p_tipo = 'conta' then
    if p_copiar then
      insert into bills select (jsonb_populate_record(null::bills, to_jsonb(b) || jsonb_build_object(
        'id', v_novo, 'household_id', p_destino, 'created_by', auth.uid(), 'created_at', now(), 'amount_hist', null, 'split', null, 'pocket', null,
        'assigned_to', case when exists (select 1 from members where household_id = p_destino and user_id = b.assigned_to) then b.assigned_to end))).* from bills b where b.id = p_id;
    else
      update bills set household_id = p_destino, split = null, pocket = null,
        assigned_to = case when exists (select 1 from members where household_id = p_destino and user_id = assigned_to) then assigned_to end
        where id = p_id;
      update bill_payments set household_id = p_destino where bill_id = p_id;
      delete from bill_shares where bill_id = p_id;
      v_novo := p_id;
    end if;
  elsif p_tipo = 'habito' then
    if p_copiar then
      insert into goals select (jsonb_populate_record(null::goals, to_jsonb(g) || jsonb_build_object(
        'id', v_novo, 'household_id', p_destino, 'created_by', auth.uid(), 'created_at', now(), 'status', 'active', 'done_at', null, 'bill_id', null,
        'contributors', array[auth.uid()]))).* from goals g where g.id = p_id;
    else
      update goals set household_id = p_destino, bill_id = null, contributors = array[auth.uid()] where id = p_id;
      update goal_entries set household_id = p_destino where goal_id = p_id;
      v_novo := p_id;
    end if;
  else -- lista: os itens que a pessoa vê, com o nome da lista
    if coalesce(btrim(p_lista), '') = '' then raise exception 'diga o nome da lista'; end if;
    insert into shop_lists (household_id, name, private, created_by) values (p_destino, btrim(p_lista), false, auth.uid()) on conflict do nothing;
    if p_copiar then
      insert into shop_others select (jsonb_populate_record(null::shop_others, to_jsonb(o) || jsonb_build_object(
        'id', gen_random_uuid(), 'household_id', p_destino, 'created_by', auth.uid(), 'created_at', now(), 'done', false, 'done_at', null))).*
        from shop_others o where o.household_id = v_origem and o.list = btrim(p_lista) and (not o.private or o.created_by = auth.uid()) and not o.done;
    else
      -- só quem criou move (como tarefa e conta): se a lista tem item de outra pessoa, dá para copiar, não mover
      if exists (select 1 from shop_others where household_id = v_origem and list = btrim(p_lista) and not private and created_by is distinct from auth.uid()) then
        raise exception 'a lista tem itens de outra pessoa: dá para copiar, não mover';
      end if;
      update shop_others set household_id = p_destino where household_id = v_origem and list = btrim(p_lista) and created_by = auth.uid();
      delete from shop_lists where household_id = v_origem and lower(name) = lower(btrim(p_lista)) and created_by = auth.uid();
    end if;
    v_novo := null;
  end if;
  -- a casa de origem também relê o que mudou (o UPDATE só avisa a casa nova)
  if not p_copiar then
    insert into private.house_rev (household_id, tbl)
      select v_origem, t from unnest(case p_tipo when 'tarefa' then array['tasks', 'completions'] when 'conta' then array['bills', 'bill_payments']
        when 'habito' then array['goals', 'goal_entries'] else array['shop_others'] end) t
      on conflict (household_id, tbl) do update set rev = private.house_rev.rev + 1;
  end if;
  return v_novo;
end $$;
revoke all on function public.mudar_de_casa(text, uuid, text, uuid, boolean) from public, anon;
grant execute on function public.mudar_de_casa(text, uuid, text, uuid, boolean) to authenticated;
