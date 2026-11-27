-- Candidato v185, somente banco descartável.
-- A fonte continua sendo goal_entries; nunca copia valores para personal_plan_entries.
create table public.personal_plan_water_links (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,
  owner_id uuid not null,
  series_id uuid not null,
  goal_id uuid not null,
  household_id uuid not null,
  timezone text not null,
  starts_on date not null,
  ends_before date,
  created_at timestamptz not null default now(),
  foreign key (series_id,plan_id,owner_id) references public.personal_plan_series(id,plan_id,owner_id) on delete cascade,
  check (ends_before is null or ends_before>=starts_on)
);
create unique index personal_plan_water_links_open on public.personal_plan_water_links(series_id) where ends_before is null;
create index personal_plan_water_links_owner on public.personal_plan_water_links(owner_id,plan_id,series_id,starts_on);
alter table public.personal_plan_water_links enable row level security;
revoke all on public.personal_plan_water_links from public,anon,authenticated;
grant select on public.personal_plan_water_links to authenticated;
create policy personal_plan_water_links_own on public.personal_plan_water_links for select to authenticated using ((select auth.uid())=owner_id);

-- Vínculo prospectivo, inclusive o encerramento. Dia civil escolhido explicitamente,
-- sem afirmar que registros antigos do hábito carregam fuso de origem.
-- O ledger e o lock são os mesmos das operações privadas existentes.
create function private.personal_plan_water_link(p_owner uuid,p_request uuid,p_plan uuid,p_series uuid,p_goal uuid,p_expected integer,p_open uuid,p_timezone text)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  uid uuid:=auth.uid(); h bytea; old_h bytea; answer jsonb;
  root public.personal_plans%rowtype; s public.personal_plan_series%rowtype;
  r public.personal_plan_revisions%rowtype; link public.personal_plan_water_links%rowtype;
  g public.goals%rowtype; dia date; nova uuid;
begin
  if uid is null or p_owner is distinct from uid or not exists(select 1 from auth.users where id=uid) then raise exception 'Conta inválida.' using errcode='42501'; end if;
  if p_request is null or p_plan is null or p_series is null or p_expected is null or p_expected<1 or p_timezone is null or not exists(select 1 from pg_timezone_names where name=p_timezone) then raise exception 'Vínculo inválido.' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('personal-plan:'||uid::text,0));
  select * into root from public.personal_plans where id=p_plan and owner_id=uid for update;
  if not found then raise exception 'Plano não encontrado.' using errcode='42501'; end if;
  h:=sha256(convert_to(jsonb_build_array('water-link-v1',p_plan,p_series,p_goal,p_expected,p_open,p_timezone)::text,'UTF8'));
  select request_hash,response into old_h,answer from private.personal_plan_ops where owner_id=uid and request_id=p_request;
  if found then
    if old_h<>h then raise exception 'Identificador de operação já utilizado.' using errcode='22023'; end if;
    return answer;
  end if;
  if (select count(*) from private.personal_plan_ops where owner_id=uid and created_at>now()-interval '1 day')>=1000 then raise exception 'Limite temporário de operações.' using errcode='22023'; end if;
  if root.current_revision<>p_expected then raise exception 'Plano alterado. Atualize.' using errcode='40001'; end if;
  select * into s from public.personal_plan_series where id=p_series and plan_id=p_plan and owner_id=uid;
  if not found then raise exception 'Série inválida.' using errcode='22023'; end if;
  select * into link from public.personal_plan_water_links where series_id=p_series and owner_id=uid and ends_before is null for update;
  if link.id is distinct from p_open then raise exception 'Vínculo alterado. Atualize.' using errcode='40001'; end if;
  dia:=(statement_timestamp() at time zone p_timezone)::date+1;
  if p_goal is null then
    if link.id is null or p_timezone<>link.timezone then raise exception 'Vínculo inválido.' using errcode='22023'; end if;
    -- Permitir desvincular mesmo se a fonte foi excluída ou perdeu autorização.
    update public.personal_plan_water_links set ends_before=greatest(dia,starts_on) where id=link.id;
    answer:=jsonb_build_object('id',link.id,'ends_before',greatest(dia,link.starts_on));
  else
    if root.status<>'active' or link.id is not null or s.kind<>'quantity' or s.frequency<>'daily' or s.unit<>'ml' then raise exception 'Série incompatível.' using errcode='22023'; end if;
    select * into r from public.personal_plan_revisions where plan_id=p_plan and owner_id=uid and effective_on<=dia order by effective_on desc,revision desc limit 1;
    if not found or r.document->'plan'->>'timezone' is distinct from p_timezone or s.introduced_revision>r.revision or (s.retired_revision is not null and s.retired_revision<=r.revision)
      or dia<(r.document->'plan'->>'startDate')::date or dia-(r.document->'plan'->>'startDate')::date+1>(r.document->'plan'->>'durationDays')::int then raise exception 'Revisão incompatível.' using errcode='22023'; end if;
    select * into g from public.goals where id=p_goal and created_by=uid and private and kind='water' and status='active' and household_id=public.my_household();
    if not found then raise exception 'Hábito indisponível.' using errcode='42501'; end if;
    if exists(select 1 from public.personal_plan_water_links where series_id=p_series and (ends_before is null or ends_before>dia)) or exists(select 1 from public.personal_plan_entries where series_id=p_series and period_start>=dia) then raise exception 'Período já possui vínculo ou registro.' using errcode='22023'; end if;
    insert into public.personal_plan_water_links(plan_id,owner_id,series_id,goal_id,household_id,timezone,starts_on)
      values(p_plan,uid,p_series,g.id,g.household_id,p_timezone,dia) returning id into nova;
    answer:=jsonb_build_object('id',nova,'starts_on',dia);
  end if;
  insert into private.personal_plan_ops(owner_id,request_id,request_hash,response) values(uid,p_request,h,answer);
  return answer;
end;
$$;
revoke all on function private.personal_plan_water_link(uuid,uuid,uuid,uuid,uuid,integer,uuid,text) from public,anon,authenticated;
grant execute on function private.personal_plan_water_link(uuid,uuid,uuid,uuid,uuid,integer,uuid,text) to authenticated;
create function public.personal_plan_water_link(p_owner uuid,p_request uuid,p_plan uuid,p_series uuid,p_goal uuid,p_expected integer,p_open uuid,p_timezone text)
returns jsonb language sql security invoker set search_path=pg_catalog as $$
  select private.personal_plan_water_link(p_owner,p_request,p_plan,p_series,p_goal,p_expected,p_open,p_timezone)
$$;
revoke all on function public.personal_plan_water_link(uuid,uuid,uuid,uuid,uuid,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.personal_plan_water_link(uuid,uuid,uuid,uuid,uuid,integer,uuid,text) to authenticated;

-- Bloqueia gravações manuais no intervalo, inclusive por RPC antigo.
-- A exclusão do plano continua possível: não interceptar DELETE em cascata.
create function private.personal_plan_water_guard()
returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
  if exists(select 1 from public.personal_plan_water_links l where l.series_id=new.series_id and l.plan_id=new.plan_id and l.owner_id=new.owner_id and new.period_start>=l.starts_on and (l.ends_before is null or new.period_start<l.ends_before)) then
    raise exception 'Indicador vinculado. Registre no hábito original.' using errcode='22023';
  end if;
  return new;
end;
$$;
revoke all on function private.personal_plan_water_guard() from public,anon,authenticated;
create trigger personal_plan_water_guard before insert or update on public.personal_plan_entries for each row execute function private.personal_plan_water_guard();

-- Leitura usa RLS normal da fonte, além dos filtros explícitos. Nenhum
-- nome/valor da fonte quando revogada. Até 90 datas; nenhuma escrita.
create function public.personal_plan_water_values(p_plan uuid,p_series uuid,p_inicio date,p_fim date)
returns table(dia date,estado text,valor numeric) language sql stable security invoker set search_path=pg_catalog as $$
  with dias as (
    select p_inicio+i as dia from generate_series(0,case when p_fim-p_inicio between 0 and 89 then p_fim-p_inicio else -1 end) i
  )
  select d.dia,
    case when g.id is null then 'indisponivel'
      when d.dia>(statement_timestamp() at time zone l.timezone)::date then 'futuro'
      when r.revision is null or r.document->'plan'->>'timezone' is distinct from l.timezone
        or s.introduced_revision>r.revision or (s.retired_revision is not null and s.retired_revision<=r.revision)
        or d.dia<(r.document->'plan'->>'startDate')::date or d.dia-(r.document->'plan'->>'startDate')::date+1>(r.document->'plan'->>'durationDays')::int then 'incompativel'
      when e.n=0 then 'sem-registro'
      when e.n<>1 or e.v<0 or e.v<s.min_value or e.v>s.max_value then 'incompativel'
      else 'registrado' end,
    case when g.id is not null and d.dia<=(statement_timestamp() at time zone l.timezone)::date
      and r.revision is not null and r.document->'plan'->>'timezone'=l.timezone
      and s.introduced_revision<=r.revision and (s.retired_revision is null or s.retired_revision>r.revision)
      and d.dia>=(r.document->'plan'->>'startDate')::date and (r.document->'plan'->>'durationDays' is null or d.dia-(r.document->'plan'->>'startDate')::date+1<=(r.document->'plan'->>'durationDays')::int)
      and e.n=1 and e.v>=0 and e.v>=s.min_value and (s.max_value is null or e.v<=s.max_value) then e.v else null end
  from dias d
  join public.personal_plan_water_links l on l.plan_id=p_plan and l.series_id=p_series and l.owner_id=auth.uid() and d.dia>=l.starts_on and (l.ends_before is null or d.dia<l.ends_before)
  join public.personal_plan_series s on s.id=l.series_id and s.plan_id=l.plan_id and s.owner_id=l.owner_id
  left join lateral (select rev.revision,rev.document from public.personal_plan_revisions rev where rev.plan_id=l.plan_id and rev.owner_id=l.owner_id and rev.effective_on<=d.dia order by rev.effective_on desc,rev.revision desc limit 1) r on true
  left join public.goals g on g.id=l.goal_id and g.household_id=l.household_id and g.household_id=public.my_household() and g.created_by=l.owner_id and g.private and g.kind='water' and g.status='active'
  left join lateral (select count(*) n,min(amount) v from public.goal_entries en where g.id is not null and en.goal_id=g.id and en.household_id=l.household_id and en.user_id=l.owner_id and en.on_day=d.dia) e on true
  order by d.dia
$$;
revoke all on function public.personal_plan_water_values(uuid,uuid,date,date) from public,anon,authenticated;
grant execute on function public.personal_plan_water_values(uuid,uuid,date,date) to authenticated;
