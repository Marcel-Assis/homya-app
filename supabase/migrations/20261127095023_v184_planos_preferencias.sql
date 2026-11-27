-- Candidato de migração, NÃO aplicar diretamente em produção.
-- Testar com Supabase CLI em banco descartável. Sem valores de indicadores.
create table public.personal_plan_preferences (
  plan_id uuid not null,
  owner_id uuid not null,
  version integer not null check (version > 0),
  favorite_series uuid[] not null default '{}'::uuid[],
  updated_at timestamptz not null default now(),
  primary key (plan_id, owner_id),
  foreign key (plan_id, owner_id) references public.personal_plans(id, owner_id) on delete cascade,
  check (cardinality(favorite_series) <= 128 and array_position(favorite_series, null) is null)
);
alter table public.personal_plan_preferences enable row level security;
revoke all on public.personal_plan_preferences from public, anon, authenticated;
grant select on public.personal_plan_preferences to authenticated;
create policy personal_plan_preferences_read_own on public.personal_plan_preferences
  for select to authenticated using ((select auth.uid()) = owner_id);

-- Lock e ledger da mesma faixa privada do plano: serializa com edição/exclusão.
-- ID de operação não pode ser reutilizado com payload diferente.
create function private.personal_plan_set_favorites(p_owner uuid,p_request uuid,p_plan uuid,p_expected integer,p_favorites uuid[])
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare
  uid uuid:=auth.uid(); h bytea; old_h bytea; answer jsonb;
  current_version integer; next_version integer;
begin
  if uid is null or p_owner is distinct from uid or not exists(select 1 from auth.users u where u.id=uid) then
    raise exception 'Conta inválida.' using errcode='42501';
  end if;
  if p_request is null or p_plan is null or p_expected is null or p_expected<0 or p_favorites is null
    or cardinality(p_favorites)>128 or coalesce(array_ndims(p_favorites),1)<>1
    or array_position(p_favorites,null) is not null
    or cardinality(p_favorites)<>(select count(distinct x) from unnest(p_favorites) as t(x)) then
    raise exception 'Preferências inválidas.' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('personal-plan:'||uid::text,0));
  perform 1 from public.personal_plans where id=p_plan and owner_id=uid for update;
  if not found then raise exception 'Plano não encontrado.' using errcode='42501'; end if;
  h:=sha256(convert_to(jsonb_build_array('favorites-v1',p_plan,p_expected,p_favorites)::text,'UTF8'));
  select request_hash,response into old_h,answer from private.personal_plan_ops where owner_id=uid and request_id=p_request;
  if found then
    if old_h<>h then raise exception 'Identificador de operação já utilizado.' using errcode='22023'; end if;
    return answer;
  end if;
  if (select count(*) from private.personal_plan_ops where owner_id=uid and created_at>now()-interval '1 day')>=1000 then
    raise exception 'Limite temporário de operações.' using errcode='22023';
  end if;
  if exists(select 1 from unnest(p_favorites) as t(x) where not exists(
      select 1 from public.personal_plan_series s where s.id=t.x and s.plan_id=p_plan and s.owner_id=uid)) then
    raise exception 'Série inválida para este plano.' using errcode='22023';
  end if;
  select version into current_version from public.personal_plan_preferences where plan_id=p_plan and owner_id=uid;
  current_version:=coalesce(current_version,0);
  if current_version<>p_expected then raise exception 'Preferências alteradas. Atualize.' using errcode='40001'; end if;
  next_version:=current_version+1;
  insert into public.personal_plan_preferences(plan_id,owner_id,version,favorite_series)
    values(p_plan,uid,next_version,p_favorites)
    on conflict(plan_id,owner_id) do update set version=excluded.version,favorite_series=excluded.favorite_series,updated_at=now();
  answer:=jsonb_build_object('id',p_plan,'version',next_version);
  insert into private.personal_plan_ops(owner_id,request_id,request_hash,response) values(uid,p_request,h,answer);
  return answer;
end;
$$;
revoke all on function private.personal_plan_set_favorites(uuid,uuid,uuid,integer,uuid[]) from public,anon,authenticated;
grant execute on function private.personal_plan_set_favorites(uuid,uuid,uuid,integer,uuid[]) to authenticated;
create function public.personal_plan_set_favorites(p_owner uuid,p_request uuid,p_plan uuid,p_expected integer,p_favorites uuid[])
returns jsonb language sql security invoker set search_path=pg_catalog as $$
  select private.personal_plan_set_favorites(p_owner,p_request,p_plan,p_expected,p_favorites)
$$;
revoke all on function public.personal_plan_set_favorites(uuid,uuid,uuid,integer,uuid[]) from public,anon,authenticated;
grant execute on function public.personal_plan_set_favorites(uuid,uuid,uuid,integer,uuid[]) to authenticated;
