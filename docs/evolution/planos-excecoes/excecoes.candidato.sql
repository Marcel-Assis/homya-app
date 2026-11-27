-- Candidato v186: somente banco descartável.
create table public.personal_plan_day_overrides (
  plan_id uuid not null,
  owner_id uuid not null,
  revision integer not null,
  activity_id text not null check(activity_id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$'),
  on_day date not null,
  version integer not null check(version>0),
  active boolean not null,
  time_of_day text check(time_of_day is null or time_of_day ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  duration_minutes integer check(duration_minutes is null or duration_minutes between 1 and 1440),
  updated_at timestamptz not null default now(),
  primary key(plan_id,owner_id,activity_id,on_day),
  foreign key(plan_id,owner_id,revision) references public.personal_plan_revisions(plan_id,owner_id,revision) on delete cascade,
  check(active or (time_of_day is null and duration_minutes is null))
);
create index personal_plan_day_overrides_owner_day on public.personal_plan_day_overrides(owner_id,plan_id,on_day);
alter table public.personal_plan_day_overrides enable row level security;
revoke all on public.personal_plan_day_overrides from public,anon,authenticated;
grant select on public.personal_plan_day_overrides to authenticated;
create policy personal_plan_day_overrides_own on public.personal_plan_day_overrides for select to authenticated using ((select auth.uid())=owner_id);

create function private.personal_plan_day_override(p_owner uuid,p_request uuid,p_plan uuid,p_revision integer,p_day date,p_activity text,p_version integer,p_active boolean,p_time text,p_duration integer)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  uid uuid:=auth.uid(); h bytea; old_h bytea; answer jsonb;
  root public.personal_plans%rowtype; rev public.personal_plan_revisions%rowtype; old_row public.personal_plan_day_overrides%rowtype;
  model jsonb; act jsonb; day_number int; offset_day int; type_id text; v int;
begin
  if uid is null or p_owner is distinct from uid or not exists(select 1 from auth.users where id=uid) then raise exception 'Conta inválida.' using errcode='42501'; end if;
  if p_request is null or p_plan is null or p_revision is null or p_revision<1 or p_day is null or p_version is null or p_version<0 or p_active is null
    or coalesce(p_activity,'') !~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$'
    or (p_time is not null and p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
    or (p_duration is not null and p_duration not between 1 and 1440)
    or (not p_active and (p_time is not null or p_duration is not null)) then raise exception 'Alteração inválida.' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('personal-plan:'||uid::text,0));
  select * into root from public.personal_plans where id=p_plan and owner_id=uid for update;
  if not found then raise exception 'Plano não encontrado.' using errcode='42501'; end if;
  h:=sha256(convert_to(jsonb_build_array('day-override-v1',p_plan,p_revision,p_day,p_activity,p_version,p_active,p_time,p_duration)::text,'UTF8'));
  select request_hash,response into old_h,answer from private.personal_plan_ops where owner_id=uid and request_id=p_request;
  if found then
    if old_h<>h then raise exception 'Identificador de operação já utilizado.' using errcode='22023'; end if;
    return answer;
  end if;
  if (select count(*) from private.personal_plan_ops where owner_id=uid and created_at>now()-interval '1 day')>=1000 then raise exception 'Limite temporário de operações.' using errcode='22023'; end if;
  if root.status<>'active' then raise exception 'Plano não está ativo.' using errcode='22023'; end if;
  select * into rev from public.personal_plan_revisions where plan_id=p_plan and owner_id=uid and effective_on<=p_day order by effective_on desc,revision desc limit 1;
  if not found or rev.revision<>p_revision then raise exception 'Revisão do dia mudou. Atualize.' using errcode='40001'; end if;
  model:=rev.document->'plan';
  day_number:=p_day-(model->>'startDate')::date+1;
  if p_day<>(statement_timestamp() at time zone (model->>'timezone'))::date or day_number<1 or day_number>(model->>'durationDays')::int then raise exception 'Somente o dia atual pode ser alterado.' using errcode='22023'; end if;
  select a into act from jsonb_array_elements(model->'activities') a where a->>'id'=p_activity;
  offset_day:=p_day-(model->>'cycleAnchorDate')::date;
  type_id:=model->'cycle'->>(((offset_day%jsonb_array_length(model->'cycle'))+jsonb_array_length(model->'cycle'))%jsonb_array_length(model->'cycle'));
  if act is null or (act->>'requiresClearance')::boolean or day_number<(act->>'fromDay')::int or day_number>(act->>'toDay')::int or (jsonb_array_length(act->'dayTypeIds')>0 and not (act->'dayTypeIds' ? type_id)) then raise exception 'Atividade não disponível.' using errcode='22023'; end if;
  select * into old_row from public.personal_plan_day_overrides where plan_id=p_plan and owner_id=uid and activity_id=p_activity and on_day=p_day for update;
  if coalesce(old_row.version,0)<>p_version then raise exception 'Alteração do dia mudou. Atualize.' using errcode='40001'; end if;
  if not p_active and old_row.version is null then raise exception 'Não há alteração para restaurar.' using errcode='22023'; end if;
  v:=p_version+1;
  insert into public.personal_plan_day_overrides(plan_id,owner_id,revision,activity_id,on_day,version,active,time_of_day,duration_minutes)
    values(p_plan,uid,p_revision,p_activity,p_day,v,p_active,p_time,p_duration)
    on conflict(plan_id,owner_id,activity_id,on_day) do update set revision=excluded.revision,version=excluded.version,active=excluded.active,time_of_day=excluded.time_of_day,duration_minutes=excluded.duration_minutes,updated_at=now();
  answer:=jsonb_build_object('id',p_plan,'day',p_day,'activity',p_activity,'version',v,'active',p_active);
  insert into private.personal_plan_ops(owner_id,request_id,request_hash,response) values(uid,p_request,h,answer);
  return answer;
end;
$$;
revoke all on function private.personal_plan_day_override(uuid,uuid,uuid,integer,date,text,integer,boolean,text,integer) from public,anon,authenticated;
grant execute on function private.personal_plan_day_override(uuid,uuid,uuid,integer,date,text,integer,boolean,text,integer) to authenticated;
create function public.personal_plan_day_override(p_owner uuid,p_request uuid,p_plan uuid,p_revision integer,p_day date,p_activity text,p_version integer,p_active boolean,p_time text,p_duration integer)
returns jsonb language sql security invoker set search_path=pg_catalog as $$
  select private.personal_plan_day_override(p_owner,p_request,p_plan,p_revision,p_day,p_activity,p_version,p_active,p_time,p_duration)
$$;
revoke all on function public.personal_plan_day_override(uuid,uuid,uuid,integer,date,text,integer,boolean,text,integer) from public,anon,authenticated;
grant execute on function public.personal_plan_day_override(uuid,uuid,uuid,integer,date,text,integer,boolean,text,integer) to authenticated;
