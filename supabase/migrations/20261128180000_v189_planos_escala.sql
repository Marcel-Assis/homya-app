-- Candidato v189. Validação isolada antes de integrar e aplicar.
create table public.personal_plan_schedule_links (
  plan_id uuid not null,
  owner_id uuid not null,
  source_id uuid,
  timezone text not null,
  type_map jsonb not null default '{}'::jsonb,
  version integer not null check(version>0),
  updated_at timestamptz not null default now(),
  primary key(plan_id,owner_id),
  foreign key(plan_id,owner_id) references public.personal_plans(id,owner_id) on delete cascade,
  check(jsonb_typeof(type_map)='object' and octet_length(type_map::text)<=16384),
  check(source_id is not null or type_map='{}'::jsonb)
);
alter table public.personal_plan_schedule_links enable row level security;
revoke all on public.personal_plan_schedule_links from public,anon,authenticated;
grant select on public.personal_plan_schedule_links to authenticated;
create policy personal_plan_schedule_links_read_own on public.personal_plan_schedule_links for select to authenticated using ((select auth.uid())=owner_id);
-- source_id intencionalmente não possui FK: exclusão da rotina preserva vínculo e
-- permite detectar fonte indisponível, sem apagar programa ou histórico.

create function private.personal_plan_project_schedule(doc jsonb,cfg jsonb,mapping jsonb,link_zone text,effective_day date)
returns jsonb language plpgsql stable security invoker set search_path=pg_catalog as $$
declare
  p jsonb:=doc->'plan'; e jsonb; anchor date; ids jsonb; cycle jsonb:='[]'::jsonb; item jsonb; id text; target text;
  missing jsonb:='[]'::jsonb; i int; n int;
begin
  if p->>'timezone' is distinct from link_zone then return jsonb_build_object('estado','fuso-diferente'); end if;
  if jsonb_typeof(cfg) is distinct from 'object' or cfg->'v' is distinct from '1'::jsonb
     or jsonb_typeof(cfg->'escalas') is distinct from 'array' or jsonb_typeof(cfg->'tipos') is distinct from 'array'
     or jsonb_typeof(mapping) is distinct from 'object' or effective_day is null then return jsonb_build_object('estado','escala-invalida'); end if;
  if exists(select 1 from jsonb_array_elements(cfg->'escalas') x where coalesce(x->>'desde','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
    or (select count(*)<>count(distinct x->>'desde') from jsonb_array_elements(cfg->'escalas') x) then return jsonb_build_object('estado','escala-invalida'); end if;
  select x into e from jsonb_array_elements(cfg->'escalas') x where x->>'desde'<=to_char(effective_day,'YYYY-MM-DD') order by x->>'desde' desc limit 1;
  if not found then return jsonb_build_object('estado','sem-escala'); end if;
  begin anchor:=(e->>'desde')::date; exception when others then return jsonb_build_object('estado','escala-invalida'); end;
  if to_char(anchor,'YYYY-MM-DD')<>e->>'desde' then return jsonb_build_object('estado','escala-invalida'); end if;
  if jsonb_typeof(e->'semana')='array' and jsonb_array_length(e->'semana')=7 then
    ids:='[]'::jsonb;
    for i in 0..6 loop ids:=ids||jsonb_build_array(e->'semana'->((extract(dow from anchor)::int+i)%7)); end loop;
  elsif jsonb_typeof(e->'ciclo')='array' then ids:=e->'ciclo';
  else return jsonb_build_object('estado','escala-invalida'); end if;
  n:=jsonb_array_length(ids);
  if n<1 or n>366 then return jsonb_build_object('estado','escala-invalida'); end if;
  for item in select value from jsonb_array_elements(ids) loop
    if jsonb_typeof(item)<>'string' then return jsonb_build_object('estado','escala-invalida'); end if;
    id:=item#>>'{}';
    if id='' or (id<>'livre' and not exists(select 1 from jsonb_array_elements(cfg->'tipos') t where t->>'id'=id)) then return jsonb_build_object('estado','escala-invalida'); end if;
    target:=mapping->>id;
    if jsonb_typeof(mapping->id) is distinct from 'string' or not exists(select 1 from jsonb_array_elements(p->'dayTypes') t where t->>'id'=target) then
      if not (missing ? id) then missing:=missing||jsonb_build_array(id); end if;
    else cycle:=cycle||jsonb_build_array(target); end if;
  end loop;
  if jsonb_array_length(missing)>0 then return jsonb_build_object('estado','tipos-sem-vinculo','ids',missing); end if;
  if p->'cycle'=cycle and p->>'cycleAnchorDate'=e->>'desde' then return jsonb_build_object('estado','igual'); end if;
  return jsonb_build_object('estado','atualizar','document',jsonb_set(jsonb_set(doc,'{plan,cycle}',cycle),'{plan,cycleAnchorDate}',to_jsonb(e->>'desde')));
end;
$$;
revoke all on function private.personal_plan_project_schedule(jsonb,jsonb,jsonb,text,date) from public,anon,authenticated;

-- Vincular/desvincular explicitamente e reconciliar sob o lock usado por todas
-- as operações privadas. Usa revisão prospectiva existente, não escreve histórico.
create function private.personal_plan_schedule_link(p_owner uuid,p_request uuid,p_plan uuid,p_revision integer,p_version integer,p_mode text,p_source uuid,p_mapping jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  uid uuid:=auth.uid(); h bytea; old_h bytea; answer jsonb; projection jsonb; result jsonb;
  root public.personal_plans%rowtype; rev public.personal_plan_revisions%rowtype;
  link public.personal_plan_schedule_links%rowtype; source public.goals%rowtype;
  zone text; effective_day date; source_id uuid; mapping jsonb; v int;
begin
  if uid is null or p_owner is distinct from uid or not exists(select 1 from auth.users where id=uid) then raise exception 'Conta inválida.' using errcode='42501'; end if;
  if p_request is null or p_plan is null or p_revision is null or p_revision<1 or p_version is null or p_version<0
    or p_mode is null or p_mode not in ('link','sync','unlink')
    or jsonb_typeof(p_mapping) is distinct from 'object' or octet_length(p_mapping::text)>16384
    or (p_mode='link' and p_source is null) or (p_mode<>'link' and (p_source is not null or p_mapping<>'{}'::jsonb)) then
    raise exception 'Vínculo inválido.' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('personal-plan:'||uid::text,0));
  h:=sha256(convert_to(jsonb_build_array('schedule-v1',p_plan,p_revision,p_version,p_mode,p_source,p_mapping)::text,'UTF8'));
  select request_hash,response into old_h,answer from private.personal_plan_ops where owner_id=uid and request_id=p_request;
  if found then
    if old_h<>h then raise exception 'Identificador de operação já utilizado.' using errcode='22023'; end if;
    return answer;
  end if;
  if (select count(*) from private.personal_plan_ops where owner_id=uid and created_at>now()-interval '1 day')>=1000 then raise exception 'Limite temporário de operações.' using errcode='22023'; end if;
  select * into root from public.personal_plans where id=p_plan and owner_id=uid for update;
  if not found then raise exception 'Plano não encontrado.' using errcode='42501'; end if;
  if root.current_revision<>p_revision then raise exception 'Plano mudou. Atualize.' using errcode='40001'; end if;
  select * into link from public.personal_plan_schedule_links where plan_id=p_plan and owner_id=uid for update;
  v:=coalesce(link.version,0);
  if v<>p_version then raise exception 'Vínculo mudou. Atualize.' using errcode='40001'; end if;
  select * into rev from public.personal_plan_revisions where plan_id=p_plan and owner_id=uid and revision=p_revision;
  zone:=rev.document->'plan'->>'timezone';
  if p_mode='unlink' then
    if link.source_id is null then raise exception 'Não há vínculo ativo.' using errcode='22023'; end if;
    update public.personal_plan_schedule_links set source_id=null,type_map='{}',version=v+1,updated_at=now() where plan_id=p_plan and owner_id=uid;
    answer:=jsonb_build_object('estado','desvinculado','version',v+1,'revision',p_revision);
  else
    if root.status<>'active' then raise exception 'Plano não está ativo.' using errcode='22023'; end if;
    source_id:=case when p_mode='link' then p_source else link.source_id end;
    mapping:=case when p_mode='link' then p_mapping else link.type_map end;
    if source_id is null then raise exception 'Não há vínculo ativo.' using errcode='22023'; end if;
    select * into source from public.goals g where g.id=source_id and g.created_by=uid and g.private and g.contrib='me' and g.kind='rotina' and g.status='active' for share;
    if not found then
      if p_mode='link' then raise exception 'Rotina indisponível.' using errcode='42501'; end if;
      answer:=jsonb_build_object('estado','fonte-indisponivel','version',v,'revision',p_revision);
    else
      effective_day:=(statement_timestamp() at time zone zone)::date+1;
      if rev.effective_on>effective_day then
        projection:=jsonb_build_object('estado','aguardar-revisao');
      else
        projection:=private.personal_plan_project_schedule(rev.document,source.cfg,mapping,case when p_mode='link' then zone else link.timezone end,effective_day);
      end if;
      if p_mode='link' then
        if projection->>'estado' not in ('igual','atualizar') then raise exception 'Confira os tipos e a escala.' using errcode='22023'; end if;
        if (select count(*) from jsonb_each(mapping))>256 or exists(select 1 from jsonb_each(mapping) m where jsonb_typeof(m.value)<>'string'
          or (m.key<>'livre' and not exists(select 1 from jsonb_array_elements(source.cfg->'tipos') t where t->>'id'=m.key))
          or not exists(select 1 from jsonb_array_elements(rev.document->'plan'->'dayTypes') t where t->>'id'=m.value#>>'{}')) then raise exception 'Correspondência inválida.' using errcode='22023'; end if;
        insert into public.personal_plan_schedule_links(plan_id,owner_id,source_id,timezone,type_map,version)
          values(p_plan,uid,source_id,zone,mapping,v+1) on conflict(plan_id,owner_id) do update set source_id=excluded.source_id,timezone=excluded.timezone,type_map=excluded.type_map,version=excluded.version,updated_at=now();
        v:=v+1;
      end if;
      if projection->>'estado'='atualizar' then
        result:=public.personal_plan_mutate(p_owner,p_request,p_plan,'edit',p_revision,projection->'document');
        answer:=jsonb_build_object('estado','atualizado','version',v,'revision',result->'revision','effectiveOn',result->'effectiveOn');
      else
        answer:=jsonb_build_object('estado',projection->>'estado','version',v,'revision',p_revision);
      end if;
    end if;
  end if;
  insert into private.personal_plan_ops(owner_id,request_id,request_hash,response) values(uid,p_request,h,answer)
    on conflict(owner_id,request_id) do update set request_hash=excluded.request_hash,response=excluded.response;
  return answer;
end;
$$;
revoke all on function private.personal_plan_schedule_link(uuid,uuid,uuid,integer,integer,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function private.personal_plan_schedule_link(uuid,uuid,uuid,integer,integer,text,uuid,jsonb) to authenticated;
create function public.personal_plan_schedule_link(p_owner uuid,p_request uuid,p_plan uuid,p_revision integer,p_version integer,p_mode text,p_source uuid,p_mapping jsonb)
returns jsonb language sql security invoker set search_path=pg_catalog as $$
  select private.personal_plan_schedule_link(p_owner,p_request,p_plan,p_revision,p_version,p_mode,p_source,p_mapping)
$$;
revoke all on function public.personal_plan_schedule_link(uuid,uuid,uuid,integer,integer,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.personal_plan_schedule_link(uuid,uuid,uuid,integer,integer,text,uuid,jsonb) to authenticated;
