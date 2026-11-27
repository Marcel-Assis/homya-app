-- CANDIDATO PARA REVISÃO LOCAL. Não executar em produção.
-- Base aditiva, sem API de escrita, sem dados reais; gerar migration oficial após revisão.
-- Depende de auth.users; proprietário da conta, nunca da casa.
create table public.personal_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft','active','paused','archived')),
  current_revision integer not null default 1 check (current_revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create index personal_plans_owner_idx on public.personal_plans(owner_id, updated_at desc);

create table public.personal_plan_revisions (
  plan_id uuid not null,
  owner_id uuid not null,
  revision integer not null check (revision > 0),
  effective_on date not null,
  document jsonb not null,
  created_at timestamptz not null default now(),
  primary key (plan_id, owner_id, revision),
  foreign key (plan_id, owner_id) references public.personal_plans(id, owner_id) on delete cascade,
  check (jsonb_typeof(document) = 'object'),
  check (octet_length(document::text) <= 262144),
  check ((document ->> 'format' = 'homya.personal-plan' and document -> 'version' = '1'::jsonb
    and jsonb_typeof(document -> 'plan') = 'object') is true)
);
-- FK diferida: criar plano e revisão juntos; nunca apontar para revisão inexistente.
alter table public.personal_plans add constraint personal_plans_revision_fk
  foreign key (id, owner_id, current_revision)
  references public.personal_plan_revisions(plan_id, owner_id, revision)
  deferrable initially deferred;
create index personal_plan_revisions_effective_idx on public.personal_plan_revisions(plan_id, owner_id, effective_on desc, revision desc);

create table public.personal_plan_series (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,
  owner_id uuid not null,
  metric_id text not null check (metric_id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$'),
  introduced_revision integer not null,
  retired_revision integer,
  kind text not null check (kind in ('rating','quantity','duration','count')),
  unit text not null check (length(btrim(unit)) between 1 and 40),
  min_value numeric not null,
  max_value numeric,
  direction text not null check (direction in ('higher','lower','neutral')),
  low_label text not null,
  high_label text not null,
  frequency text not null check (frequency in ('daily','weekly')),
  foreign key (plan_id, owner_id, introduced_revision) references public.personal_plan_revisions(plan_id, owner_id, revision) on delete cascade,
  foreign key (plan_id, owner_id, retired_revision) references public.personal_plan_revisions(plan_id, owner_id, revision),
  unique (id, plan_id, owner_id),
  unique (plan_id, owner_id, metric_id, introduced_revision),
  check (retired_revision is null or retired_revision > introduced_revision),
  check (min_value not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)),
  check (max_value is null or (max_value not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric) and max_value >= min_value)),
  check (kind <> 'rating' or (max_value > min_value and length(btrim(low_label)) > 0 and length(btrim(high_label)) > 0) is true),
  check (length(low_label) <= 160 and length(high_label) <= 160)
);
create unique index personal_plan_series_active_idx on public.personal_plan_series(plan_id, owner_id, metric_id) where retired_revision is null;

-- Uma observação agregada por série e período. Eventos de quantidade ficam para extensão explícita.
create table public.personal_plan_entries (
  series_id uuid not null,
  plan_id uuid not null,
  owner_id uuid not null,
  revision integer not null,
  period_start date not null,
  value numeric not null check (value not in ('NaN'::numeric,'Infinity'::numeric,'-Infinity'::numeric)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (series_id, period_start),
  foreign key (series_id, plan_id, owner_id) references public.personal_plan_series(id, plan_id, owner_id) on delete cascade,
  foreign key (plan_id, owner_id, revision) references public.personal_plan_revisions(plan_id, owner_id, revision) on delete cascade
);
create index personal_plan_entries_owner_idx on public.personal_plan_entries(owner_id, plan_id, period_start desc);

-- Defesa em profundidade: somente SELECT de conta própria; nenhuma escrita pelo cliente
-- até implementar e testar as operações transacionais e o validador completo no servidor.
alter table public.personal_plans enable row level security;
alter table public.personal_plan_revisions enable row level security;
alter table public.personal_plan_series enable row level security;
alter table public.personal_plan_entries enable row level security;

revoke all on public.personal_plans, public.personal_plan_revisions,
  public.personal_plan_series, public.personal_plan_entries from public, anon, authenticated;
grant select on public.personal_plans, public.personal_plan_revisions,
  public.personal_plan_series, public.personal_plan_entries to authenticated;

create policy personal_plans_read_own on public.personal_plans for select to authenticated using ((select auth.uid()) = owner_id);
create policy personal_plan_revisions_read_own on public.personal_plan_revisions for select to authenticated using ((select auth.uid()) = owner_id);
create policy personal_plan_series_read_own on public.personal_plan_series for select to authenticated using ((select auth.uid()) = owner_id);
create policy personal_plan_entries_read_own on public.personal_plan_entries for select to authenticated using ((select auth.uid()) = owner_id);

-- Não adicionar à publicação realtime da casa. Não registrar conteúdo em logs.
-- Pendente antes de qualquer aplicação: verificar grants herdados, cascatas de exclusão,
-- autorização de RPC, validação semântica completa, limites, revisão efetiva e idempotência.

-- CANDIDATO: aplicar somente no banco descartável junto ao schema-base.
create extension if not exists pg_jsonschema with schema extensions;
create table private.personal_plan_ops (
  owner_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  request_hash bytea not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key(owner_id,request_id)
);
alter table private.personal_plan_ops enable row level security;
revoke all on private.personal_plan_ops from public, anon, authenticated;
create index personal_plan_ops_owner_time_idx on private.personal_plan_ops(owner_id,created_at desc);

create table public.personal_plan_activity_entries (
  plan_id uuid not null, owner_id uuid not null, revision integer not null,
  activity_id text not null check(activity_id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$'),
  on_day date not null, created_at timestamptz not null default now(),
  primary key(plan_id,owner_id,activity_id,on_day),
  foreign key(plan_id,owner_id,revision) references public.personal_plan_revisions(plan_id,owner_id,revision) on delete cascade
);
alter table public.personal_plan_activity_entries enable row level security;
revoke all on public.personal_plan_activity_entries from public, anon, authenticated;
grant select on public.personal_plan_activity_entries to authenticated;
create policy personal_plan_activity_entries_read_own on public.personal_plan_activity_entries for select to authenticated using ((select auth.uid())=owner_id);
create index personal_plan_activity_entries_owner_day_idx on public.personal_plan_activity_entries(owner_id,plan_id,on_day desc);

create function private.personal_plan_assert_document(doc jsonb) returns void
language plpgsql security invoker set search_path=pg_catalog as $$
declare p jsonb; x jsonb; k text; n int; lo numeric; hi numeric; target numeric; types text[]; metrics text[]; d date;
begin
  if doc is null or octet_length(doc::text)>262144 or not coalesce(extensions.jsonb_matches_schema($schema${"type":"object","additionalProperties":false,"required":["format","version","plan"],"properties":{"format":{"enum":["homya.personal-plan"]},"version":{"enum":[1]},"plan":{"type":"object","additionalProperties":false,"required":["id","name","description","durationDays","startDate","timezone","recoveryMode","dayTypes","cycle","cycleAnchorDate","phases","activities","metrics","checkInFrequency"],"properties":{"id":{"type":"string","pattern":"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$"},"name":{"type":"string","maxLength":160,"minLength":1,"pattern":"\\S"},"description":{"type":"string","maxLength":4000},"durationDays":{"anyOf":[{"type":"integer","minimum":1,"maximum":3650},{"type":"null"}]},"startDate":{"type":"string","pattern":"^[0-9]{4}-[0-9]{2}-[0-9]{2}$"},"timezone":{"type":"string","maxLength":80,"pattern":"^[A-Za-z][A-Za-z0-9_+/-]*$"},"recoveryMode":{"type":"boolean"},"dayTypes":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["id","name"],"properties":{"id":{"type":"string","pattern":"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$"},"name":{"type":"string","maxLength":160,"minLength":1,"pattern":"\\S"}}},"maxItems":32,"minItems":1,"uniqueItems":false},"cycle":{"type":"array","items":{"type":"string","pattern":"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$"},"maxItems":366,"minItems":1,"uniqueItems":false},"cycleAnchorDate":{"type":"string","pattern":"^[0-9]{4}-[0-9]{2}-[0-9]{2}$"},"phases":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["id","name","fromDay","toDay"],"properties":{"id":{"type":"string","pattern":"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$"},"name":{"type":"string","maxLength":160,"minLength":1,"pattern":"\\S"},"fromDay":{"type":"integer","minimum":1,"maximum":3650},"toDay":{"type":"integer","minimum":1,"maximum":3650}}},"maxItems":64,"minItems":0,"uniqueItems":false},"activities":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["id","name","dayTypeIds","time","durationMinutes","fromDay","toDay","instructions","recordMode","metricId","target","unit","optional","requiresClearance","reminder","references"],"properties":{"id":{"type":"string","pattern":"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$"},"name":{"type":"string","maxLength":160,"minLength":1,"pattern":"\\S"},"dayTypeIds":{"type":"array","items":{"type":"string","pattern":"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$"},"maxItems":32,"minItems":0,"uniqueItems":true},"time":{"anyOf":[{"type":"string","pattern":"^([01][0-9]|2[0-3]):[0-5][0-9]$"},{"type":"null"}]},"durationMinutes":{"anyOf":[{"type":"integer","minimum":1,"maximum":1440},{"type":"null"}]},"fromDay":{"type":"integer","minimum":1,"maximum":3650},"toDay":{"anyOf":[{"type":"integer","minimum":1,"maximum":3650},{"type":"null"}]},"instructions":{"type":"string","maxLength":4000},"recordMode":{"enum":["none","done","quantity","minutes","link"]},"metricId":{"anyOf":[{"type":"string","pattern":"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$"},{"type":"null"}]},"target":{"anyOf":[{"type":"number","minimum":-1000000000000000,"maximum":1000000000000000},{"type":"null"}]},"unit":{"anyOf":[{"type":"string","maxLength":40,"minLength":1,"pattern":"\\S"},{"type":"null"}]},"optional":{"type":"boolean"},"requiresClearance":{"type":"boolean"},"reminder":{"type":"boolean"},"references":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["title","url"],"properties":{"title":{"type":"string","maxLength":160,"minLength":1,"pattern":"\\S"},"url":{"type":"string","maxLength":2048,"pattern":"^https://[^/@\\s\\\\?#]+(?:[/?#][^\\s\\\\]*)?$"}}},"maxItems":16,"minItems":0,"uniqueItems":false}}},"maxItems":256,"minItems":0,"uniqueItems":false},"metrics":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["id","name","kind","unit","min","max","direction","frequency","lowLabel","highLabel","target"],"properties":{"id":{"type":"string","pattern":"^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$"},"name":{"type":"string","maxLength":160,"minLength":1,"pattern":"\\S"},"kind":{"enum":["rating","quantity","duration","count"]},"unit":{"type":"string","maxLength":40,"minLength":1,"pattern":"\\S"},"min":{"type":"number","minimum":-1000000000000000,"maximum":1000000000000000},"max":{"anyOf":[{"type":"number","minimum":-1000000000000000,"maximum":1000000000000000},{"type":"null"}]},"direction":{"enum":["higher","lower","neutral"]},"frequency":{"enum":["daily","weekly"]},"lowLabel":{"type":"string","maxLength":160},"highLabel":{"type":"string","maxLength":160},"target":{"anyOf":[{"type":"number","minimum":-1000000000000000,"maximum":1000000000000000},{"type":"null"}]}}},"maxItems":128,"minItems":0,"uniqueItems":false},"checkInFrequency":{"enum":["daily","weekly","off"]}}}}}$schema$::json,doc),false) then raise exception 'Modelo inválido'; end if;
  p:=doc->'plan';
  foreach k in array array['startDate','cycleAnchorDate'] loop
    d:=(p->>k)::date;
    if (p->>k) like '0000-%' or to_char(d,'YYYY-MM-DD')<>p->>k then raise exception 'Data inválida'; end if;
  end loop;
  if not exists(select 1 from pg_timezone_names z where z.name=p->>'timezone') then raise exception 'Fuso inválido'; end if;
  n:=(p->>'durationDays')::int;
  foreach k in array array['dayTypes','phases','activities','metrics'] loop
    if (select count(*)<>count(distinct a->>'id') from jsonb_array_elements(p->k) a) then raise exception 'ID repetido'; end if;
  end loop;
  select array_agg(a->>'id') into types from jsonb_array_elements(p->'dayTypes') a;
  select coalesce(array_agg(a->>'id'),'{}'::text[]) into metrics from jsonb_array_elements(p->'metrics') a;
  if exists(select 1 from jsonb_array_elements_text(p->'cycle') a where not a=any(types)) then raise exception 'Ciclo inválido'; end if;
  for x in select value from jsonb_array_elements(p->'phases') loop
    if (x->>'fromDay')::int>(x->>'toDay')::int or (x->>'toDay')::int>n then raise exception 'Fase inválida'; end if;
  end loop;
  for x in select value from jsonb_array_elements(p->'metrics') loop
    lo:=(x->>'min')::numeric; hi:=(x->>'max')::numeric; target:=(x->>'target')::numeric;
    if hi<lo or target<lo or target>hi then raise exception 'Faixa inválida'; end if;
    if x->>'kind'='rating' and (hi is null or hi<=lo or btrim(x->>'lowLabel')='' or btrim(x->>'highLabel')='') then raise exception 'Escala inválida'; end if;
    if x->>'kind' in ('count','duration') and lo<0 then raise exception 'Mínimo inválido'; end if;
    if x->>'kind'='count' and (lo<>trunc(lo) or hi<>trunc(hi) or target<>trunc(target)) then raise exception 'Contagem inválida'; end if;
  end loop;
  for x in select value from jsonb_array_elements(p->'activities') loop
    if (x->>'toDay')::int<(x->>'fromDay')::int or (x->>'fromDay')::int>n or (x->>'toDay')::int>n then raise exception 'Atividade inválida'; end if;
    if exists(select 1 from jsonb_array_elements_text(x->'dayTypeIds') a where not a=any(types)) then raise exception 'Tipo inválido'; end if;
    if x->>'metricId' is not null and not (x->>'metricId')=any(metrics) then raise exception 'Vínculo inválido'; end if;
  end loop;
exception when others then raise exception 'Modelo de plano inválido. Confira os campos.' using errcode='22023';
end;
$$;
revoke all on function private.personal_plan_assert_document(jsonb) from public,anon,authenticated;

-- Conta esperada + ledger de idempotência. Nenhum payload bruto no ledger.
create function private.personal_plan_mutate(p_owner uuid,p_request uuid,p_plan uuid,p_action text,p_expected integer,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  uid uuid:=auth.uid(); h bytea; old_h bytea; answer jsonb;
  root public.personal_plans%rowtype; rev public.personal_plan_revisions%rowtype; ser public.personal_plan_series%rowtype;
  model jsonb; act jsonb; day date; period date; eff date; next_rev int; day_number int; offset_day int; type_id text; val numeric; sid uuid; desired text; keys text[];
begin
  if uid is null or p_owner is distinct from uid or not exists(select 1 from auth.users u where u.id=uid) then raise exception 'Conta inválida.' using errcode='42501'; end if;
  if p_request is null or p_plan is null or p_expected is null or p_expected<0 or p_action is null or p_action not in ('create','edit','status','record','clear-record','activity','delete') or p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>262144 then raise exception 'Operação inválida.' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('personal-plan:'||uid::text,0));
  h:=sha256(convert_to(jsonb_build_array(p_plan,p_action,p_expected,p_payload)::text,'UTF8'));
  select request_hash,response into old_h,answer from private.personal_plan_ops where owner_id=uid and request_id=p_request;
  if found then
    if old_h<>h then raise exception 'Identificador de operação já utilizado.' using errcode='22023'; end if;
    return answer;
  end if;
  if (select count(*) from private.personal_plan_ops where owner_id=uid and created_at>now()-interval '1 day')>=1000 then raise exception 'Limite temporário de operações.' using errcode='22023'; end if;
  select * into root from public.personal_plans where id=p_plan and owner_id=uid for update;
  if p_action='create' then
    if p_expected<>0 or found then raise exception 'Plano já existente.' using errcode='22023'; end if;
    if (select count(*) from public.personal_plans where owner_id=uid)>=200 then raise exception 'Limite técnico de planos.' using errcode='22023'; end if;
    perform private.personal_plan_assert_document(p_payload);
    model:=p_payload->'plan'; next_rev:=1; eff:=(model->>'startDate')::date;
    insert into public.personal_plans(id,owner_id,status,current_revision) values(p_plan,uid,'active',1);
  else
    if not found then raise exception 'Plano não encontrado.' using errcode='42501'; end if;
    if p_action in ('edit','status','delete') and root.current_revision<>p_expected then raise exception 'Plano alterado. Atualize.' using errcode='40001'; end if;
    if p_action='edit' then
      if root.status='archived' or root.current_revision>=3650 then raise exception 'Plano não pode ser alterado.' using errcode='22023'; end if;
      perform private.personal_plan_assert_document(p_payload); model:=p_payload->'plan';
      select * into rev from public.personal_plan_revisions where plan_id=p_plan and owner_id=uid and revision=root.current_revision;
      if model->>'id'<>rev.document->'plan'->>'id' then raise exception 'Identidade do modelo mudou.' using errcode='22023'; end if;
      eff:=greatest((statement_timestamp() at time zone (rev.document->'plan'->>'timezone'))::date+1,(statement_timestamp() at time zone (model->>'timezone'))::date+1,rev.effective_on);
      next_rev:=root.current_revision+1;
    end if;
  end if;
  if p_action in ('create','edit') then
    insert into public.personal_plan_revisions(plan_id,owner_id,revision,effective_on,document) values(p_plan,uid,next_rev,eff,p_payload);
    update public.personal_plan_series s set retired_revision=next_rev
      where s.plan_id=p_plan and s.owner_id=uid and s.retired_revision is null and not exists(
        select 1 from jsonb_array_elements(model->'metrics') m where m->>'id'=s.metric_id and m->>'kind'=s.kind and m->>'unit'=s.unit
        and (m->>'min')::numeric=s.min_value and (m->>'max')::numeric is not distinct from s.max_value
        and m->>'direction'=s.direction and m->>'lowLabel'=s.low_label and m->>'highLabel'=s.high_label and m->>'frequency'=s.frequency
        and (p_action='create' or model->>'timezone'=rev.document->'plan'->>'timezone'));
    insert into public.personal_plan_series(plan_id,owner_id,metric_id,introduced_revision,kind,unit,min_value,max_value,direction,low_label,high_label,frequency)
      select p_plan,uid,m->>'id',next_rev,m->>'kind',m->>'unit',(m->>'min')::numeric,(m->>'max')::numeric,m->>'direction',m->>'lowLabel',m->>'highLabel',m->>'frequency'
      from jsonb_array_elements(model->'metrics') m where not exists(select 1 from public.personal_plan_series s where s.plan_id=p_plan and s.owner_id=uid and s.metric_id=m->>'id' and s.retired_revision is null);
    update public.personal_plans set current_revision=next_rev,updated_at=now() where id=p_plan and owner_id=uid;
    answer:=jsonb_build_object('id',p_plan,'revision',next_rev,'effectiveOn',eff);
  elsif p_action='status' then
    select array_agg(k order by k) into keys from jsonb_object_keys(p_payload) k;
    desired:=p_payload->>'to';
    if keys is distinct from array['from','to']::text[] or p_payload->>'from' is distinct from root.status or desired is null or desired not in ('active','paused','archived') then raise exception 'Estado do plano mudou.' using errcode='22023'; end if;
    update public.personal_plans set status=desired,updated_at=now() where id=p_plan and owner_id=uid;
    answer:=jsonb_build_object('id',p_plan,'status',desired);
  elsif p_action='delete' then
    if p_payload is distinct from '{"confirm":true}'::jsonb then raise exception 'Confirme a exclusão.' using errcode='22023'; end if;
    delete from public.personal_plans where id=p_plan and owner_id=uid;
    answer:=jsonb_build_object('id',p_plan,'deleted',true);
  else
    select array_agg(k order by k) into keys from jsonb_object_keys(p_payload) k;
    if root.status<>'active' then raise exception 'Plano não está ativo.' using errcode='22023'; end if;
    if coalesce(p_payload->>'day','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or p_payload->>'day' like '0000-%' then raise exception 'Data inválida.' using errcode='22023'; end if;
    begin day:=(p_payload->>'day')::date; exception when others then raise exception 'Data inválida.' using errcode='22023'; end;
    select * into rev from public.personal_plan_revisions where plan_id=p_plan and owner_id=uid and effective_on<=day order by effective_on desc,revision desc limit 1;
    if not found or rev.revision<>p_expected then raise exception 'Revisão do dia mudou. Atualize.' using errcode='40001'; end if;
    model:=rev.document->'plan'; day_number:=day-(model->>'startDate')::date+1;
    if day>(statement_timestamp() at time zone (model->>'timezone'))::date or day_number<1 or day_number>(model->>'durationDays')::int then raise exception 'Dia fora do plano.' using errcode='22023'; end if;
    if p_action='activity' then
      if keys is distinct from array['activity','day','done']::text[] or jsonb_typeof(p_payload->'done')<>'boolean' then raise exception 'Registro inválido.' using errcode='22023'; end if;
      select a into act from jsonb_array_elements(model->'activities') a where a->>'id'=p_payload->>'activity';
      offset_day:=day-(model->>'cycleAnchorDate')::date;
      type_id:=model->'cycle'->>(((offset_day%jsonb_array_length(model->'cycle'))+jsonb_array_length(model->'cycle'))%jsonb_array_length(model->'cycle'));
      if act is null or act->>'recordMode'<>'done' or (act->>'requiresClearance')::boolean or day_number<(act->>'fromDay')::int or day_number>(act->>'toDay')::int or (jsonb_array_length(act->'dayTypeIds')>0 and not (act->'dayTypeIds' ? type_id)) then raise exception 'Atividade não disponível.' using errcode='22023'; end if;
      if (p_payload->>'done')::boolean then
        insert into public.personal_plan_activity_entries(plan_id,owner_id,revision,activity_id,on_day) values(p_plan,uid,rev.revision,act->>'id',day) on conflict do nothing;
      else delete from public.personal_plan_activity_entries where plan_id=p_plan and owner_id=uid and activity_id=act->>'id' and on_day=day;
      end if;
      answer:=jsonb_build_object('id',p_plan,'done',(p_payload->>'done')::boolean);
    else
      if (p_action='record' and keys is distinct from array['day','series','value']::text[]) or (p_action='clear-record' and keys is distinct from array['day','series']::text[]) then raise exception 'Registro inválido.' using errcode='22023'; end if;
      begin sid:=(p_payload->>'series')::uuid; exception when others then raise exception 'Indicador inválido.' using errcode='22023'; end;
      select * into ser from public.personal_plan_series where id=sid and plan_id=p_plan and owner_id=uid and introduced_revision<=rev.revision and (retired_revision is null or retired_revision>rev.revision);
      if not found then raise exception 'Indicador não disponível.' using errcode='42501'; end if;
      period:=case when ser.frequency='weekly' then day-(extract(isodow from day)::int-1) else day end;
      if p_action='record' then
        if jsonb_typeof(p_payload->'value') is distinct from 'number' then raise exception 'Valor inválido.' using errcode='22023'; end if;
        val:=(p_payload->>'value')::numeric;
        if val<ser.min_value or val>ser.max_value or abs(val)>1e15 or (ser.kind='count' and val<>trunc(val)) then raise exception 'Valor fora da escala.' using errcode='22023'; end if;
        insert into public.personal_plan_entries(series_id,plan_id,owner_id,revision,period_start,value) values(sid,p_plan,uid,rev.revision,period,val)
          on conflict(series_id,period_start) do update set value=excluded.value,revision=excluded.revision,updated_at=now();
      else delete from public.personal_plan_entries where series_id=sid and plan_id=p_plan and owner_id=uid and period_start=period;
      end if;
      answer:=jsonb_build_object('id',p_plan,'series',sid,'period',period);
    end if;
  end if;
  insert into private.personal_plan_ops(owner_id,request_id,request_hash,response) values(uid,p_request,h,answer);
  return answer;
end;
$$;
revoke all on function private.personal_plan_mutate(uuid,uuid,uuid,text,integer,jsonb) from public,anon,authenticated;
grant execute on function private.personal_plan_mutate(uuid,uuid,uuid,text,integer,jsonb) to authenticated;
create function public.personal_plan_mutate(p_owner uuid,p_request uuid,p_plan uuid,p_action text,p_expected integer,p_payload jsonb)
returns jsonb language sql security invoker set search_path=pg_catalog as $$
  select private.personal_plan_mutate(p_owner,p_request,p_plan,p_action,p_expected,p_payload)
$$;
revoke all on function public.personal_plan_mutate(uuid,uuid,uuid,text,integer,jsonb) from public,anon,authenticated;
grant execute on function public.personal_plan_mutate(uuid,uuid,uuid,text,integer,jsonb) to authenticated;
