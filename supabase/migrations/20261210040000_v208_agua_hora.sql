-- v208: a hora de cada copo de água (Gus 10/12/2026, lote 2 das análises dos hábitos, DEC-M-065).
-- goal_day_add ganha p_min (o minuto do dia no aparelho, 0 a 1439, opcional): somar guarda o minuto em info.h, tirar apaga
-- o último. Fica no máximo com os 30 mais novos (o info tem o limite de 1 KB). Sem p_min, nada muda: o app antigo segue igual.
-- Desfazer: a goal_day_add da linha de base (5 argumentos) de novo, com drop da de 6.

drop function if exists public.goal_day_add(uuid, date, numeric, uuid, uuid);

create or replace function public.goal_day_add(p_goal uuid, p_day date, p_delta numeric, p_id uuid default null::uuid, p_op uuid default null::uuid, p_min integer default null)
 returns goal_entries
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare g goals; e goal_entries; v numeric; h jsonb;
begin
  if auth.uid() is null then raise exception 'entre na sua conta'; end if;
  if p_delta is null or abs(p_delta) > 100000 then raise exception 'valor inválido'; end if;
  if p_day is null or p_day not between current_date - 7 and current_date + 1 then raise exception 'dia inválido'; end if;
  if p_min is not null and p_min not between 0 and 1439 then raise exception 'hora inválida'; end if;
  select * into g from goals where id = p_goal and household_id = my_household();
  if g.id is null or (g.private and g.created_by <> auth.uid()) or not goal_can_add(g.id) then raise exception 'objetivo não encontrado'; end if;
  perform pg_advisory_xact_lock(hashtext(p_goal::text || auth.uid()::text || p_day::text)); -- dois aparelhos ao mesmo tempo: um de cada vez
  select * into e from goal_entries where goal_id = p_goal and user_id = auth.uid() and on_day = p_day order by created_at limit 1 for update;
  if private.op_seen(p_op) then return e; end if; -- reenvio do mesmo toque: já somou
  if e.id is null then
    if p_delta <= 0 then return null; end if;
    insert into goal_entries (id, goal_id, household_id, user_id, amount, on_day, info)
    values (coalesce(p_id, gen_random_uuid()), p_goal, g.household_id, auth.uid(), p_delta, p_day,
      case when p_min is null then null else jsonb_build_object('h', jsonb_build_array(p_min)) end)
    on conflict (id) do nothing returning * into e;
    return e;
  end if;
  v := e.amount + p_delta;
  if v <= 0 then delete from goal_entries where id = e.id; return null; end if;
  h := case when jsonb_typeof(e.info->'h') = 'array' then e.info->'h' else '[]'::jsonb end;
  if p_delta > 0 and p_min is not null then
    h := h || to_jsonb(p_min);
    if jsonb_array_length(h) > 30 then h := h - 0; end if; -- descarta o mais antigo
  elsif p_delta < 0 and jsonb_array_length(h) > 0 then
    h := h - (-1); -- tirar um copo apaga a última hora
  end if;
  update goal_entries set amount = v,
    info = case when jsonb_array_length(h) = 0 then nullif(coalesce(e.info, '{}'::jsonb) - 'h', '{}'::jsonb)
                else coalesce(e.info, '{}'::jsonb) || jsonb_build_object('h', h) end
  where id = e.id returning * into e;
  return e;
end $function$;

revoke all on function public.goal_day_add(uuid, date, numeric, uuid, uuid, integer) from public, anon, authenticated, service_role;
grant execute on function public.goal_day_add(uuid, date, numeric, uuid, uuid, integer) to authenticated;
grant execute on function public.goal_day_add(uuid, date, numeric, uuid, uuid, integer) to service_role;
