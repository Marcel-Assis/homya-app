-- v197: as boas-vindas novas (Gus, 05/12/2026, thread "Criar boas-vindas inspiradas no Bevel"; ok à migração no mesmo pedido).
-- 1) "Como você conheceu o Homya?": opcional, uma resposta por pessoa, em private.como_conheceu. Só a set_como_conheceu grava (com o id de
--    quem entrou); o app não lê de volta, o admin lê por SQL. Nenhum dado além da opção e da hora.
-- 2) "Revezando entre vocês": quem cria a casa ainda está sozinho(a), e o rodízio (opts.r) pede de 2 a 6 pessoas. A tarefa nasce com
--    opts.rj (revezar com quem entrar) e, quando alguém entra na casa, o banco põe a pessoa no fim da vez de cada tarefa assim.
--    A regra mora aqui, não no app: vale para o convite pelo link, pelo código e para quem entrar daqui a meses.

create table private.como_conheceu (
  user_id uuid primary key references auth.users (id) on delete cascade,
  resposta text not null check (resposta in ('indicacao', 'instagram', 'tiktok', 'youtube', 'google', 'loja', 'outro')),
  em timestamptz not null default now()
);
revoke all on table private.como_conheceu from public, anon, authenticated;

create or replace function public.set_como_conheceu(p_resposta text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'não autenticado'; end if;
  insert into private.como_conheceu (user_id, resposta) values (auth.uid(), p_resposta)
    on conflict (user_id) do update set resposta = excluded.resposta, em = now();
end $$;
revoke all on function public.set_como_conheceu(text) from public, anon;
grant execute on function public.set_como_conheceu(text) to authenticated;

-- opts.rj: só true (a mesma função da linha de base, com a chave nova)
CREATE OR REPLACE FUNCTION public.task_opts_ok(o jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select o is null or (
    jsonb_typeof(o) = 'object' and length(o::text) <= 400
    and not exists (select 1 from jsonb_object_keys(o) k where k not in ('w', 'n', 'm', 'fix', 'ad', 'r', 'f', 'e', 'a', 'a2', 'c', 'b', 'in', 'rem', 'rj'))
    and not (o ? 'w' and o ? 'm')
    and (not o ? 'w' or (jsonb_typeof(o->'w') = 'array' and jsonb_array_length(o->'w') between 1 and 7
      and not exists (select 1 from jsonb_array_elements(o->'w') e where jsonb_typeof(e) <> 'number' or e::text !~ '^[0-6]$')
      and (select count(distinct e::text) from jsonb_array_elements(o->'w') e) = jsonb_array_length(o->'w')))
    and (not o ? 'n' or (o ? 'w' and jsonb_typeof(o->'n') = 'number' and (o->>'n') ~ '^[1-4]$'))
    and (not o ? 'm' or (jsonb_typeof(o->'m') = 'number' and (o->>'m') ~ '^-?[0-9]{1,2}$' and (o->>'m')::int between -1 and 31 and (o->>'m')::int <> 0))
    and (not o ? 'fix' or (jsonb_typeof(o->'fix') = 'boolean' and not o ? 'w' and not o ? 'm'))
    and (not o ? 'ad' or (o->'ad' = 'true'::jsonb and not o ? 'w' and not o ? 'm' and not o ? 'fix'))
    and (not o ? 'f' or jsonb_typeof(o->'f') = 'boolean')
    and (not o ? 'r' or (jsonb_typeof(o->'r') = 'array' and jsonb_array_length(o->'r') between 2 and 6
      and not exists (select 1 from jsonb_array_elements(o->'r') e where jsonb_typeof(e) <> 'string' or (e #>> '{}') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
      and (select count(distinct e::text) from jsonb_array_elements(o->'r') e) = jsonb_array_length(o->'r')))
    and (not o ? 'e' or (jsonb_typeof(o->'e') = 'string' and (o->>'e') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'))
    and (not o ? 'a' or (jsonb_typeof(o->'a') = 'number' and (o->>'a') ~ '^[0-9]{1,5}$' and (o->>'a')::int <= 10080))
    and (not o ? 'a2' or (jsonb_typeof(o->'a2') = 'number' and (o->>'a2') ~ '^[0-9]{1,5}$' and (o->>'a2')::int <= 10080))
    and (not o ? 'c' or (jsonb_typeof(o->'c') = 'string' and (o->>'c') ~ '^[a-z0-9]{1,12}$'))
    and (not o ? 'b' or o->'b' = 'true'::jsonb)
    and (not o ? 'rj' or o->'rj' = 'true'::jsonb)
    and (not o ? 'in' or (jsonb_typeof(o->'in') = 'string' and (o->>'in') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))
    and not (o ? 'b' and o ? 'in')
    -- v179: o remédio
    and (not o ? 'rem' or (jsonb_typeof(o->'rem') = 'object'
      and not exists (select 1 from jsonb_object_keys(o->'rem') k where k not in ('g', 's', 'd', 'i'))
      and jsonb_typeof(o->'rem'->'g') = 'string' and (o->'rem'->>'g') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      and (not o->'rem' ? 's' or (jsonb_typeof(o->'rem'->'s') = 'string' and char_length(o->'rem'->>'s') <= 40))
      and (not o->'rem' ? 'd' or (jsonb_typeof(o->'rem'->'d') = 'string' and char_length(o->'rem'->>'d') <= 40))
      and (not o->'rem' ? 'i' or (o->'rem'->>'i') in ('jejum', 'antes', 'junto', 'depois'))))
  )
$function$
;

-- quem entra na casa vai para o fim da vez das tarefas que revezam com quem entrar (até 6 pessoas, sem repetir ninguém).
-- A primeira da vez é quem está com a tarefa (ou quem criou). Muda só opts.r: o guard_task_owner deixa por casa.recorrente.
create or replace function private.revezar_com_quem_entrou()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('casa.recorrente', '1', true);
  update public.tasks t
     set opts = t.opts || jsonb_build_object('r',
           coalesce(t.opts -> 'r', jsonb_build_array(coalesce(t.assigned_to, t.created_by)::text)) || to_jsonb(new.user_id::text))
   where t.household_id = new.household_id and t.status = 'open'
     and t.opts ? 'rj' and not t.private and t.recurrence_days is not null
     and coalesce(t.assigned_to, t.created_by) is not null
     and coalesce(t.assigned_to, t.created_by) <> new.user_id
     and not coalesce(t.opts -> 'r', '[]'::jsonb) ? new.user_id::text
     and coalesce(jsonb_array_length(t.opts -> 'r'), 1) < 6;
  perform set_config('casa.recorrente', '', true);
  return null;
end $$;
revoke all on function private.revezar_com_quem_entrou() from public, anon, authenticated;

create trigger members_revezar after insert on public.members
  for each row execute function private.revezar_com_quem_entrou();
