-- IA-085: recibo privado da conclusão. Não alterar a RPC antiga.
create table private.task_completion_requests (
  owner_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  household_id uuid not null,
  request_hash bytea not null,
  completion_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, request_id)
);
alter table private.task_completion_requests enable row level security;
revoke all on private.task_completion_requests from public, anon, authenticated;

create function private.complete_task_once(p_request uuid,p_household uuid,p_task_id uuid,p_today date,p_by uuid[],p_day date,p_done_at timestamptz)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  uid uuid:=auth.uid();
  h bytea;
  receipt private.task_completion_requests%rowtype;
  c public.completions%rowtype;
begin
  if uid is null or p_request is null or p_household is null or p_task_id is null
     or not exists(select 1 from auth.users where id=uid)
     or public.my_household() is distinct from p_household
     or not exists(select 1 from public.members where household_id=p_household and user_id=uid) then
    raise exception 'Conta ou casa inválida.' using errcode='42501';
  end if;
  h:=sha256(convert_to(jsonb_build_array(p_household,p_task_id,p_today,p_by,p_day,p_done_at)::text,'UTF8'));
  perform pg_advisory_xact_lock(hashtextextended('task-completion:'||uid::text,0));
  select * into receipt from private.task_completion_requests where owner_id=uid and request_id=p_request;
  if found then
    if receipt.request_hash<>h or receipt.household_id<>p_household then
      raise exception 'Identificador de operação já utilizado.' using errcode='22023';
    end if;
    -- Não repetir o efeito após desfazer, excluir ou revogar acesso.
    if not exists(select 1 from public.completions x where x.id=receipt.completion_id and x.household_id=p_household
      and (not x.private or x.user_id=uid)) then
      raise exception 'A conclusão mudou. Atualize a tarefa.' using errcode='40001';
    end if;
    return jsonb_build_object('id',receipt.completion_id);
  end if;
  -- A função original valida tarefa, quem fez, prazo, recorrência e pontos.
  c:=public.complete_task(p_task_id,p_today,p_by,p_day,p_done_at);
  if c.id is null or c.household_id is distinct from p_household then
    raise exception 'Conclusão inválida.' using errcode='40001';
  end if;
  insert into private.task_completion_requests(owner_id,request_id,household_id,request_hash,completion_id)
  values(uid,p_request,p_household,h,c.id);
  return jsonb_build_object('id',c.id);
end;
$$;
revoke all on function private.complete_task_once(uuid,uuid,uuid,date,uuid[],date,timestamptz) from public,anon,authenticated;
grant execute on function private.complete_task_once(uuid,uuid,uuid,date,uuid[],date,timestamptz) to authenticated;
create function public.complete_task_once(p_request uuid,p_household uuid,p_task_id uuid,p_today date default current_date,p_by uuid[] default null,p_day date default null,p_done_at timestamptz default null)
returns jsonb language sql security invoker set search_path=pg_catalog as $$
  select private.complete_task_once(p_request,p_household,p_task_id,p_today,p_by,p_day,p_done_at)
$$;
revoke all on function public.complete_task_once(uuid,uuid,uuid,date,uuid[],date,timestamptz) from public,anon,authenticated;
grant execute on function public.complete_task_once(uuid,uuid,uuid,date,uuid[],date,timestamptz) to authenticated;
