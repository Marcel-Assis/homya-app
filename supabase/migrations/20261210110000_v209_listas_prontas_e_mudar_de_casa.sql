-- v209: listas prontas (vazias) e levar para outra casa, tirar morador (Gus 10/12/2026, retornos do teste da Mya, aprovado 11:05Z)
-- 1) shop_lists: a lista de Compras existe mesmo sem item; quem entra ganha Farmácia (da casa) e Pessoal (só a pessoa)
-- 2) remover_morador: só um responsável tira alguém (não a si mesmo)
-- 3) mudar_de_casa: mover (com o histórico) ou copiar (do zero) tarefa, conta, hábito ou lista para outra casa onde a pessoa mora

-- 1) Listas prontas: a lista passa a existir mesmo sem item (antes, só existia enquanto tinha um item em shop_others)
create table public.shop_lists (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  private boolean not null default false,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz
);
-- o nome não repete na casa; a lista "só minha" não repete para a mesma pessoa
create unique index shop_lists_nome on public.shop_lists (household_id, lower(name), coalesce(case when private then created_by end, '00000000-0000-0000-0000-000000000000'::uuid));
alter table public.shop_lists enable row level security;
create policy slists_select on public.shop_lists for select to authenticated
  using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())));
create policy slists_insert on public.shop_lists for insert to authenticated
  with check (household_id = (select my_household()) and created_by = (select auth.uid()));
create policy slists_update on public.shop_lists for update to authenticated
  using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())));
create policy slists_delete on public.shop_lists for delete to authenticated
  using (household_id = (select my_household()) and (not private or created_by = (select auth.uid())));
create policy slists_dep_ins on public.shop_lists as restrictive for insert to public with check (my_perm('shop'));
create policy slists_dep_upd on public.shop_lists as restrictive for update to public using (my_perm('shop'));
create policy slists_dep_del on public.shop_lists as restrictive for delete to public using (my_perm('shop'));
revoke all on public.shop_lists from public, anon, authenticated; -- sem TRUNCATE para os papéis do app (F-023)
grant select, insert, update, delete on public.shop_lists to authenticated;
grant all on public.shop_lists to service_role;
create trigger guard_writes before insert on public.shop_lists for each row execute function private.guard_writes();
create trigger guard_changes before delete or update on public.shop_lists for each row execute function private.guard_changes();
create trigger rev_ins after insert on public.shop_lists referencing new table as nt for each statement execute function private.bump_rev();
create trigger rev_upd after update on public.shop_lists referencing new table as nt for each statement execute function private.bump_rev();
create trigger rev_del after delete on public.shop_lists referencing old table as ot for each statement execute function private.bump_rev();
create trigger zz_stamp_updated before update on public.shop_lists for each row execute function private.stamp_updated();

-- quem entra numa casa ganha "Farmácia" (da casa, uma só) e a sua "Pessoal" (só a pessoa vê). O Mercado é a lista principal, que já existe.
create or replace function private.listas_prontas() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  insert into shop_lists (household_id, name, private, created_by) values (new.household_id, 'Farmácia', false, new.user_id) on conflict do nothing;
  insert into shop_lists (household_id, name, private, created_by) values (new.household_id, 'Pessoal', true, new.user_id) on conflict do nothing;
  return null;
end $$;
create trigger members_listas_prontas after insert on public.members for each row execute function private.listas_prontas();

-- as casas e moradores de hoje também ganham (sem repetir uma lista que já tem item com esse nome)
insert into public.shop_lists (household_id, name, private, created_by)
  select distinct on (m.household_id) m.household_id, 'Farmácia', false, m.user_id from public.members m order by m.household_id, m.created_at
  on conflict do nothing;
insert into public.shop_lists (household_id, name, private, created_by)
  select m.household_id, 'Pessoal', true, m.user_id from public.members m
  on conflict do nothing;

-- 2) Tirar alguém da casa: só um responsável da casa (role admin, o padrão de quem não é dependente), nunca a si mesmo (para isso há "Sair da casa")
create or replace function public.remover_morador(p_casa uuid, p_pessoa uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if auth.uid() is null then raise exception 'entre na sua conta'; end if;
  if p_pessoa = auth.uid() then raise exception 'para sair, use Sair da casa'; end if;
  if not exists (select 1 from members where household_id = p_casa and user_id = auth.uid() and role = 'admin') then
    raise exception 'só um responsável da casa tira alguém';
  end if;
  delete from members where household_id = p_casa and user_id = p_pessoa;
  if not found then raise exception 'essa pessoa não está na casa'; end if;
  update user_state set household_id = null where user_id = p_pessoa and household_id = p_casa;
  -- o que era dela de fazer ou pagar fica sem dono (a casa vê e redistribui)
  update tasks set assigned_to = null where household_id = p_casa and assigned_to = p_pessoa;
  update bills set assigned_to = null where household_id = p_casa and assigned_to = p_pessoa;
end $$;
revoke all on function public.remover_morador(uuid, uuid) from public, anon;
grant execute on function public.remover_morador(uuid, uuid) to authenticated;

-- 3) Mover ou copiar para outra casa (a pessoa precisa morar nas duas; tarefa, conta e hábito só se ela pode mexer neles).
--    Mover leva o histórico junto (feitas, pagamentos, registros); copiar cria um novo, sem histórico.
--    Quem fazia ou pagava e não mora na casa de destino fica sem dono.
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
      update shop_others set household_id = p_destino where household_id = v_origem and list = btrim(p_lista) and (not private or created_by = auth.uid());
      delete from shop_lists where household_id = v_origem and lower(name) = lower(btrim(p_lista)) and (not private or created_by = auth.uid());
    end if;
    v_novo := null;
  end if;
  return v_novo;
end $$;
revoke all on function public.mudar_de_casa(text, uuid, text, uuid, boolean) from public, anon;
grant execute on function public.mudar_de_casa(text, uuid, text, uuid, boolean) to authenticated;
