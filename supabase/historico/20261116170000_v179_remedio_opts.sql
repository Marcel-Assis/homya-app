-- v179: o remédio (Criar › Remédio, PRs #212 e #217) grava a marca opts.rem nas tarefas, e o banco recusava
-- ("violates check constraint tasks_opts_ok"): a chave 'rem' não estava na lista. O app punha o remédio na tela,
-- o banco recusava e a releitura tirava. Aqui a chave entra, conferida:
--   rem = { g: id do remédio (uuid), s: dose de sempre, d: dose deste horário (até 40 letras), i: como tomar }
create or replace function public.task_opts_ok(o jsonb)
 returns boolean
 language sql
 immutable
 set search_path to 'public'
as $function$
  select o is null or (
    jsonb_typeof(o) = 'object' and length(o::text) <= 400
    and not exists (select 1 from jsonb_object_keys(o) k where k not in ('w', 'n', 'm', 'fix', 'ad', 'r', 'f', 'e', 'a', 'a2', 'c', 'b', 'in', 'rem'))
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
$function$;
