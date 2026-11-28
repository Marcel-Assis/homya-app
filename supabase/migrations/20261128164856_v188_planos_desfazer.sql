-- Candidato v188: validar em banco descartável antes de gerar migração.
-- Última operação da conta: metadado opaco, sem conteúdo do programa.
create table private.personal_plan_last_request (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  request_id uuid not null
);
alter table private.personal_plan_last_request enable row level security;
revoke all on private.personal_plan_last_request from public,anon,authenticated;

create function private.personal_plan_note_request()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  insert into private.personal_plan_last_request(owner_id,request_id) values(new.owner_id,new.request_id)
  on conflict(owner_id) do update set request_id=excluded.request_id;
  return new;
end;
$$;
revoke all on function private.personal_plan_note_request() from public,anon,authenticated;
create trigger personal_plan_note_request after insert on private.personal_plan_ops
for each row execute function private.personal_plan_note_request();

-- Compare-and-set do valor atual + compensação estritamente da última operação
-- confirmada nesta conta (qualquer operação posterior invalida Desfazer).
-- Não guarda valores anteriores em tabela adicional; apenas o hash no ledger existente.
create function private.personal_plan_compare_record(
  p_owner uuid,p_request uuid,p_plan uuid,p_revision integer,p_action text,p_payload jsonb,p_before jsonb,p_undo_of uuid
) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  uid uuid:=auth.uid(); h bytea; old_h bytea; answer jsonb;
  d date; period date; sid uuid; s public.personal_plan_series%rowtype;
  actual jsonb; desired jsonb; original_action text; original_payload jsonb; previous_hash bytea;
begin
  if uid is null or p_owner is distinct from uid or not exists(select 1 from auth.users where id=uid) then
    raise exception 'Conta inválida.' using errcode='42501';
  end if;
  p_before:=coalesce(p_before,'null'::jsonb);
  if p_request is null or p_plan is null or p_revision is null or p_revision<1 or p_action is null
    or p_action not in ('activity','record','clear-record') or jsonb_typeof(p_payload) is distinct from 'object'
    or octet_length(p_payload::text)>4096 or octet_length(p_before::text)>128
    or coalesce(p_payload->>'day','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'Operação inválida.' using errcode='22023';
  end if;
  begin d:=(p_payload->>'day')::date; exception when others then raise exception 'Data inválida.' using errcode='22023'; end;
  perform pg_advisory_xact_lock(hashtextextended('personal-plan:'||uid::text,0));
  h:=sha256(convert_to(jsonb_build_array('cas-v1',p_plan,p_revision,p_action,p_payload,p_before,p_undo_of)::text,'UTF8'));
  select request_hash,response into old_h,answer from private.personal_plan_ops where owner_id=uid and request_id=p_request;
  if found then
    if old_h<>h then raise exception 'Identificador de operação já utilizado.' using errcode='22023'; end if;
    return answer;
  end if;
  if not exists(select 1 from public.personal_plans where id=p_plan and owner_id=uid) then raise exception 'Plano não encontrado.' using errcode='42501'; end if;
  if p_action='activity' then
    if jsonb_typeof(p_before) is distinct from 'boolean' or jsonb_typeof(p_payload->'done') is distinct from 'boolean' then
      raise exception 'Estado inválido.' using errcode='22023';
    end if;
    actual:=to_jsonb(exists(select 1 from public.personal_plan_activity_entries x where x.plan_id=p_plan and x.owner_id=uid and x.activity_id=p_payload->>'activity' and x.on_day=d));
    desired:=p_payload->'done';
    original_action:='activity';
    original_payload:=jsonb_build_object('activity',p_payload->>'activity','day',p_payload->>'day','done',p_before);
  else
    if jsonb_typeof(p_before) not in ('number','null') or (p_action='record' and jsonb_typeof(p_payload->'value') is distinct from 'number') then
      raise exception 'Estado inválido.' using errcode='22023';
    end if;
    begin sid:=(p_payload->>'series')::uuid; exception when others then raise exception 'Indicador inválido.' using errcode='22023'; end;
    select * into s from public.personal_plan_series where id=sid and plan_id=p_plan and owner_id=uid;
    if not found then raise exception 'Indicador não disponível.' using errcode='42501'; end if;
    period:=case when s.frequency='weekly' then d-(extract(isodow from d)::int-1) else d end;
    select to_jsonb(x.value) into actual from public.personal_plan_entries x where x.plan_id=p_plan and x.owner_id=uid and x.series_id=sid and x.period_start=period;
    actual:=coalesce(actual,'null'::jsonb);
    desired:=case when p_action='record' then p_payload->'value' else 'null'::jsonb end;
    original_action:=case when p_before='null'::jsonb then 'clear-record' else 'record' end;
    original_payload:=jsonb_build_object('series',p_payload->>'series','day',p_payload->>'day');
    if original_action='record' then original_payload:=original_payload||jsonb_build_object('value',p_before); end if;
  end if;
  if actual is distinct from p_before then raise exception 'O registro mudou. Atualize.' using errcode='40001'; end if;
  if p_undo_of is not null then
    if not exists(select 1 from private.personal_plan_last_request x where x.owner_id=uid and x.request_id=p_undo_of) then
      raise exception 'Outra operação foi realizada. Atualize.' using errcode='40001';
    end if;
    previous_hash:=sha256(convert_to(jsonb_build_array('cas-v1',p_plan,p_revision,original_action,original_payload,desired,null::uuid)::text,'UTF8'));
    if not exists(select 1 from private.personal_plan_ops x where x.owner_id=uid and x.request_id=p_undo_of and x.request_hash=previous_hash and x.created_at>=statement_timestamp()-interval '10 minutes') then
      raise exception 'Não é possível desfazer esta operação.' using errcode='40001';
    end if;
  end if;
  -- Reutiliza o validador, proteção de revisão, vínculos, atividade pulada,
  -- limites e idempotência do RPC vigente; não cria caminho alternativo de escrita.
  answer:=public.personal_plan_mutate(p_owner,p_request,p_plan,p_action,p_revision,p_payload);
  update private.personal_plan_ops set request_hash=h where owner_id=uid and request_id=p_request;
  return answer;
end;
$$;
revoke all on function private.personal_plan_compare_record(uuid,uuid,uuid,integer,text,jsonb,jsonb,uuid) from public,anon,authenticated;
grant execute on function private.personal_plan_compare_record(uuid,uuid,uuid,integer,text,jsonb,jsonb,uuid) to authenticated;
create function public.personal_plan_compare_record(p_owner uuid,p_request uuid,p_plan uuid,p_revision integer,p_action text,p_payload jsonb,p_before jsonb,p_undo_of uuid)
returns jsonb language sql security invoker set search_path=pg_catalog as $$
  select private.personal_plan_compare_record(p_owner,p_request,p_plan,p_revision,p_action,p_payload,p_before,p_undo_of)
$$;
revoke all on function public.personal_plan_compare_record(uuid,uuid,uuid,integer,text,jsonb,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.personal_plan_compare_record(uuid,uuid,uuid,integer,text,jsonb,jsonb,uuid) to authenticated;
