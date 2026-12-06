-- v199: o revezamento que espera quem entra (v197) conta só quem ainda mora na casa (Gus 06/12/2026, ok na thread
-- "Criar boas-vindas inspiradas no Bevel"). Antes, quem saiu continuava na vez e ocupava lugar no limite de 6.
create or replace function private.revezar_com_quem_entrou()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  t record;
  r jsonb;
begin
  perform set_config('casa.recorrente', '1', true);
  for t in
    select id, opts, coalesce(assigned_to, created_by) as dono
      from public.tasks
     where household_id = new.household_id and status = 'open'
       and opts ? 'rj' and not private and recurrence_days is not null
       and coalesce(assigned_to, created_by) is not null
     for update  -- trava a tarefa: duas entradas ao mesmo tempo não se apagam
  loop
    -- a vez atual, sem quem já saiu da casa (a ordem fica)
    select coalesce(jsonb_agg(x.v order by x.i), '[]'::jsonb) into r
      from jsonb_array_elements_text(coalesce(t.opts -> 'r', jsonb_build_array(t.dono::text))) with ordinality as x(v, i)
     where exists (select 1 from public.members m where m.household_id = new.household_id and m.user_id::text = x.v)
       and x.v <> new.user_id::text;
    if jsonb_array_length(r) between 1 and 5 then
      update public.tasks set opts = t.opts || jsonb_build_object('r', r || to_jsonb(new.user_id::text)) where id = t.id;
    end if;
  end loop;
  perform set_config('casa.recorrente', '', true);
  return null;
end $$;
revoke all on function private.revezar_com_quem_entrou() from public, anon, authenticated;
