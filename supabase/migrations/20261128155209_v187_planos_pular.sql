-- CANDIDATO, NÃO APLICAR EM PRODUÇÃO. Gerar migration via CLI antes de integrar.
-- Reutiliza RLS, chave por ocorrência e versão do v186. Pular é independente do horário.
alter table public.personal_plan_day_overrides add column skipped boolean not null default false;

create function private.personal_plan_set_skipped(p_owner uuid,p_request uuid,p_plan uuid,p_revision integer,p_day date,p_activity text,p_version integer,p_skipped boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  uid uuid:=auth.uid(); h bytea; old_h bytea; answer jsonb;
  root public.personal_plans%rowtype; rev public.personal_plan_revisions%rowtype;
  old_row public.personal_plan_day_overrides%rowtype;
  model jsonb; act jsonb; day_number int; offset_day int; type_id text;
begin
  if uid is null or p_owner is distinct from uid or not exists(select 1 from auth.users where id=uid) then raise exception 'Conta inválida.' using errcode='42501'; end if;
  if p_request is null or p_plan is null or p_revision is null or p_revision<1 or p_day is null or p_version is null or p_version<0 or p_skipped is null
    or coalesce(p_activity,'') !~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$' then raise exception 'Alteração inválida.' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('personal-plan:'||uid::text,0));
  select * into root from public.personal_plans where id=p_plan and owner_id=uid for update;
  if not found then raise exception 'Plano não encontrado.' using errcode='42501'; end if;
  h:=sha256(convert_to(jsonb_build_array('skip-v1',p_plan,p_revision,p_day,p_activity,p_version,p_skipped)::text,'UTF8'));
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
  if act is null or act->>'recordMode' is distinct from 'done' or (act->>'requiresClearance')::boolean or day_number<(act->>'fromDay')::int or day_number>(act->>'toDay')::int or (jsonb_array_length(act->'dayTypeIds')>0 and not (act->'dayTypeIds' ? type_id)) then raise exception 'Atividade não disponível.' using errcode='22023'; end if;
  select * into old_row from public.personal_plan_day_overrides where plan_id=p_plan and owner_id=uid and activity_id=p_activity and on_day=p_day for update;
  if coalesce(old_row.version,0)<>p_version then raise exception 'Alteração do dia mudou. Atualize.' using errcode='40001'; end if;
  if coalesce(old_row.skipped,false)=p_skipped then raise exception 'Estado já alterado. Atualize.' using errcode='40001'; end if;
  if p_skipped and exists(select 1 from public.personal_plan_activity_entries x where x.plan_id=p_plan and x.owner_id=uid and x.activity_id=p_activity and x.on_day=p_day) then raise exception 'Desmarque antes de pular.' using errcode='22023'; end if;
  insert into public.personal_plan_day_overrides(plan_id,owner_id,revision,activity_id,on_day,version,active,time_of_day,duration_minutes,skipped)
    values(p_plan,uid,p_revision,p_activity,p_day,p_version+1,false,null,null,p_skipped)
    on conflict(plan_id,owner_id,activity_id,on_day) do update set revision=excluded.revision,version=excluded.version,skipped=excluded.skipped,updated_at=now();
  answer:=jsonb_build_object('id',p_plan,'day',p_day,'activity',p_activity,'version',p_version+1,'skipped',p_skipped);
  insert into private.personal_plan_ops(owner_id,request_id,request_hash,response) values(uid,p_request,h,answer);
  return answer;
end;
$$;
revoke all on function private.personal_plan_set_skipped(uuid,uuid,uuid,integer,date,text,integer,boolean) from public,anon,authenticated;
grant execute on function private.personal_plan_set_skipped(uuid,uuid,uuid,integer,date,text,integer,boolean) to authenticated;
create function public.personal_plan_set_skipped(p_owner uuid,p_request uuid,p_plan uuid,p_revision integer,p_day date,p_activity text,p_version integer,p_skipped boolean)
returns jsonb language sql security invoker set search_path=pg_catalog as $$
  select private.personal_plan_set_skipped(p_owner,p_request,p_plan,p_revision,p_day,p_activity,p_version,p_skipped)
$$;
revoke all on function public.personal_plan_set_skipped(uuid,uuid,uuid,integer,date,text,integer,boolean) from public,anon,authenticated;
grant execute on function public.personal_plan_set_skipped(uuid,uuid,uuid,integer,date,text,integer,boolean) to authenticated;

-- Proteção também para clientes antigos: não permitem concluir ocorrência pulada.
create function private.personal_plan_guard_skipped()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('personal-plan:'||new.owner_id::text,0));
  if exists(select 1 from public.personal_plan_day_overrides o where o.plan_id=new.plan_id and o.owner_id=new.owner_id and o.activity_id=new.activity_id and o.on_day=new.on_day and o.skipped) then
    raise exception 'Restaure a atividade antes de concluir.' using errcode='22023';
  end if;
  return new;
end;
$$;
revoke all on function private.personal_plan_guard_skipped() from public,anon,authenticated;
create trigger personal_plan_guard_skipped before insert or update on public.personal_plan_activity_entries
for each row execute function private.personal_plan_guard_skipped();

create or replace function public.personal_plan_claim_reminders()
returns table(owner_id uuid,reminder_kind text) language plpgsql security invoker set search_path=pg_catalog as $$
declare
  c record; logday date:=(statement_timestamp() at time zone 'America/Sao_Paulo')::date;
  claimed text; sent_users uuid[]:='{}'::uuid[];
  instant timestamptz:=statement_timestamp();
begin
  for c in
    with active as (
      select s.owner_id,s.plan_id,s.activity_enabled,s.checkin_time,s.updated_at,r.revision,r.document->'plan' model,
        (instant at time zone (r.document->'plan'->>'timezone'))::date dia,
        r.document->'plan'->>'timezone' tz,coalesce(u.push_cap,4) cap,
        coalesce(u.quiet_from,22) qf,coalesce(u.quiet_to,7) qt
      from public.personal_plan_reminder_settings s
      join public.personal_plans p on p.id=s.plan_id and p.owner_id=s.owner_id and p.status='active'
      left join public.user_state u on u.user_id=s.owner_id
      join lateral (
        select rev.revision,rev.document from public.personal_plan_revisions rev
        where rev.plan_id=s.plan_id and rev.owner_id=s.owner_id and rev.effective_on<=(instant at time zone (rev.document->'plan'->>'timezone'))::date
        order by rev.effective_on desc,rev.revision desc limit 1
      ) r on true
      where (s.activity_enabled or s.checkin_time is not null) and coalesce(u.nudges,true)
        and not ('lembretes'=any(coalesce(u.push_off,'{}'::text[])))
        and exists(select 1 from public.push_subscriptions ps where ps.user_id=s.owner_id)
    ), eligible as (
      select a.*,dia-(model->>'startDate')::date+1 as n,
        model->'cycle'->>((((dia-(model->>'cycleAnchorDate')::date)%jsonb_array_length(model->'cycle'))+jsonb_array_length(model->'cycle'))%jsonb_array_length(model->'cycle')) as day_type
      from active a
      where extract(hour from instant at time zone tz)>=greatest(qt,7)
        and extract(hour from instant at time zone tz)<least(qf,22)
        and dia>=(model->>'startDate')::date
        and (model->>'durationDays' is null or dia-(model->>'startDate')::date+1<=(model->>'durationDays')::int)
    ), due as (
      select e.owner_id,e.plan_id,e.dia,e.tz,e.cap,e.updated_at,e.revision,coalesce(o.version,0) override_version,'activity'::text tipo,a->>'id' item,
        (e.dia + (case when o.active then o.time_of_day else a->>'time' end)::time) at time zone e.tz as due_at
      from eligible e
      cross join lateral jsonb_array_elements(e.model->'activities') a
      left join public.personal_plan_day_overrides o on o.plan_id=e.plan_id and o.owner_id=e.owner_id and o.revision=e.revision and o.on_day=e.dia and o.activity_id=a->>'id'
      where not coalesce(o.skipped,false) and e.activity_enabled and a->>'reminder'='true' and a->>'requiresClearance'='false'
        and e.n>=(a->>'fromDay')::int and (a->>'toDay' is null or e.n<=(a->>'toDay')::int)
        and (jsonb_array_length(a->'dayTypeIds')=0 or (a->'dayTypeIds') ? e.day_type)
        and not exists(select 1 from public.personal_plan_activity_entries x where x.plan_id=e.plan_id and x.owner_id=e.owner_id and x.activity_id=a->>'id' and x.on_day=e.dia)
      union all
      select e.owner_id,e.plan_id,e.dia,e.tz,e.cap,e.updated_at,e.revision,0,'checkin','', (e.dia+e.checkin_time::time) at time zone e.tz
      from eligible e where e.checkin_time is not null and e.model->>'checkInFrequency' in ('daily','weekly')
        and (e.model->>'checkInFrequency'='daily' or extract(isodow from e.dia)=7)
    )
    select d.*, 'pp:'||encode(sha256(convert_to(jsonb_build_array(d.plan_id,d.dia,d.tipo,d.item)::text,'UTF8')),'hex') as claim
    from due d where d.due_at<=instant and d.due_at>instant-interval '10 minutes' and d.due_at>=d.updated_at
    order by d.due_at,d.owner_id,d.plan_id,d.tipo,d.item limit 1000
  loop
    if c.owner_id=any(sent_users) then continue; end if;
    if not pg_try_advisory_xact_lock(hashtextextended('personal-plan:'||c.owner_id::text,0)) then continue; end if;
    -- Revalida opt-in, atividade do plano e preferência global após lock.
    if not exists(select 1 from public.personal_plan_reminder_settings s join public.personal_plans p on p.id=s.plan_id and p.owner_id=s.owner_id
      left join public.user_state u on u.user_id=s.owner_id where s.plan_id=c.plan_id and s.owner_id=c.owner_id and p.status='active' and s.updated_at=c.updated_at
      and coalesce(u.nudges,true) and not ('lembretes'=any(coalesce(u.push_off,'{}'::text[])))
      and extract(hour from instant at time zone c.tz)>=greatest(coalesce(u.quiet_to,7),7)
      and extract(hour from instant at time zone c.tz)<least(coalesce(u.quiet_from,22),22)
      and (case when c.tipo='activity' then s.activity_enabled else s.checkin_time is not null end)) then continue; end if;
    if not exists(select 1 from public.personal_plan_revisions r where r.plan_id=c.plan_id and r.owner_id=c.owner_id and r.revision=c.revision and r.effective_on<=c.dia and not exists(select 1 from public.personal_plan_revisions n where n.plan_id=r.plan_id and n.owner_id=r.owner_id and n.effective_on<=c.dia and (n.effective_on,n.revision)>(r.effective_on,r.revision))) then continue; end if;
    if c.tipo='activity' and exists(select 1 from public.personal_plan_day_overrides o where o.plan_id=c.plan_id and o.owner_id=c.owner_id and o.activity_id=c.item and o.on_day=c.dia and o.revision=c.revision and o.skipped) then continue; end if;
    if c.tipo='activity' and coalesce((select o.version from public.personal_plan_day_overrides o where o.plan_id=c.plan_id and o.owner_id=c.owner_id and o.activity_id=c.item and o.on_day=c.dia and o.revision=c.revision),0)<>c.override_version then continue; end if;
    if c.tipo='activity' and exists(select 1 from public.personal_plan_activity_entries x where x.plan_id=c.plan_id and x.owner_id=c.owner_id and x.activity_id=c.item and x.on_day=c.dia) then continue; end if;
    if (select count(*) from public.push_log l where l.user_id=c.owner_id and l.day=logday and not l.kind like 'w:%')>=coalesce((select u.push_cap from public.user_state u where u.user_id=c.owner_id),4) then continue; end if;
    if exists(select 1 from public.push_log l where l.user_id=c.owner_id and l.kind like 'pp:%' and l.sent_at>instant-interval '4 minutes') then continue; end if;
    if exists(select 1 from public.push_log l where l.user_id=c.owner_id and l.kind=c.claim and l.day between logday-1 and logday) then continue; end if;
    claimed:=null;
    insert into public.push_log(user_id,kind,day,sent_at) values(c.owner_id,c.claim,logday,instant)
      on conflict(user_id,kind,day) do nothing returning kind into claimed;
    if claimed is not null then
      sent_users:=array_append(sent_users,c.owner_id);
      owner_id:=c.owner_id;reminder_kind:=c.tipo;return next;
    end if;
  end loop;
end;
$$;
revoke all on function public.personal_plan_claim_reminders() from public,anon,authenticated;
grant execute on function public.personal_plan_claim_reminders() to service_role;
