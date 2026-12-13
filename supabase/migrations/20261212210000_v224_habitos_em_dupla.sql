-- v224: fazer um hábito junto com alguém da casa (Gus 12/12/2026, prints em project-files/habitos-juntos, DEC-M-121 e DEC-M-122).
-- Cada pessoa continua dona do próprio hábito (goals, que segue Só eu); a dupla só liga os dois. O banco nunca abre os registros
-- (goal_entries) de uma pessoa para a outra: cada uma publica o próprio resumo (fez hoje, quanto falta, a evolução dela comparada
-- com ela mesma) e a outra lê só esse resumo. Tempo, peso, calorias, refeições e anotações não saem do aparelho de quem anotou.
-- 1) public.habit_duos: a dupla (convite → junto; recusado ou saiu). Só os dois da dupla, na casa aberta, leem; ninguém grava direto.
-- 2) dupla_convidar(goal, pessoa): só o dono do hábito, só alguém da mesma casa, nunca ciclo, humor ou o que não é hábito; um convite
--    aberto ou uma dupla por hábito; até 10 convites por semana por pessoa e 20 duplas abertas (freio de abuso). O limite do Grátis
--    (1 dupla) fica no app, como o dos hábitos (PLAN_LIMITS), porque a web libera o Plus para todos.
-- 3) dupla_responder(id, sim, goal): quem foi chamado aceita com o próprio hábito do mesmo tipo, ou recusa (sem aviso para o outro).
-- 4) dupla_sair(id): qualquer um dos dois sai (ou quem convidou desiste do convite). Nada é apagado.
-- 5) dupla_mostrar(id, resumo): grava o próprio resumo; só as chaves p (0 a 10), t (até 40 letras), e (até 60), d (7 dias, 0/1/-),
--    h (fez hoje, 0/1) e q (o dia em que o resumo foi feito, para o outro saber se ainda vale).
-- 6) dupla_forca(id): "Dar força", uma vez por dia por pessoa.
-- Avisos: convite, aceite e força chamam a função push (tipo "dupla"), que confere tudo de novo com a linha do banco.
-- Desfazer: drop function public.dupla_forca(uuid); drop function public.dupla_mostrar(uuid, jsonb); drop function public.dupla_sair(uuid);
--   drop function public.dupla_responder(uuid, boolean, uuid); drop function public.dupla_convidar(uuid, uuid, uuid);
--   drop function private.dupla_aviso(uuid, text); drop table public.habit_duos.

create table if not exists public.habit_duos (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  partner uuid not null references auth.users(id) on delete cascade,
  goal_a uuid not null references public.goals(id) on delete cascade,
  goal_b uuid references public.goals(id) on delete cascade,
  kind text not null check (char_length(kind) between 1 and 20),
  title text not null check (char_length(title) between 1 and 80),
  status text not null default 'open' check (status in ('open', 'active', 'no', 'left')),
  view_a jsonb check (view_a is null or pg_column_size(view_a) <= 400),
  view_b jsonb check (view_b is null or pg_column_size(view_b) <= 400),
  cheer_a date,
  cheer_b date,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  updated_at timestamptz,
  check (partner <> created_by)
);
create index if not exists habit_duos_house on public.habit_duos (household_id);
create index if not exists habit_duos_goal_a on public.habit_duos (goal_a);
create index if not exists habit_duos_goal_b on public.habit_duos (goal_b);
alter table public.habit_duos enable row level security;
drop policy if exists habit_duos_select on public.habit_duos;
create policy habit_duos_select on public.habit_duos as permissive for select to authenticated
  using (household_id = (select my_household()) and (select auth.uid()) in (created_by, partner));
revoke all on table public.habit_duos from public, anon, authenticated;
grant select on table public.habit_duos to authenticated;
grant all on table public.habit_duos to service_role;

-- a leitura por partes do app: o contador da casa sobe a cada mudança (house_revs), e o tempo real avisa o outro aparelho
drop trigger if exists rev_del on public.habit_duos;
drop trigger if exists rev_ins on public.habit_duos;
drop trigger if exists rev_upd on public.habit_duos;
create trigger rev_del after delete on public.habit_duos referencing old table as ot for each statement execute function private.bump_rev();
create trigger rev_ins after insert on public.habit_duos referencing new table as nt for each statement execute function private.bump_rev();
create trigger rev_upd after update on public.habit_duos referencing new table as nt for each statement execute function private.bump_rev();
do $$ begin
  alter publication supabase_realtime add table only public.habit_duos;
exception when duplicate_object or undefined_object then null;
end $$;

-- o aviso (convite, aceite, força): a função push confere de novo quem manda e quem recebe pela linha do banco
create or replace function private.dupla_aviso(p_id uuid, p_tipo text)
returns void language plpgsql security definer set search_path = public, vault, extensions as $$
declare v_secret text; v_url text;
begin
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'casa_hook_secret';
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'casa_push_url';
  if v_secret is null or v_url is null then return; end if;
  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-casa-secret', v_secret),
    body := jsonb_build_object('type', 'dupla', 'record', jsonb_build_object('id', p_id, 'tipo', p_tipo), 'actor', auth.uid()));
exception when others then
  return;
end $$;
revoke all on function private.dupla_aviso(uuid, text) from public, anon, authenticated;

-- os tipos que dá para fazer junto: hábitos, nunca dado de saúde (ciclo, humor) nem o que não é hábito (guardar, projeto, rotina…)
create or replace function public.dupla_convidar(p_goal uuid, p_partner uuid, p_id uuid default null)
returns public.habit_duos language plpgsql security definer set search_path = public as $$
declare h uuid := my_household(); me uuid := auth.uid(); g goals; d habit_duos;
begin
  if h is null or me is null then raise exception 'entre numa casa primeiro'; end if;
  select * into g from goals where id = p_goal and household_id = h and created_by = me and status = 'active';
  if g.id is null then raise exception 'escolha um hábito seu'; end if;
  if g.kind in ('cycle', 'mood', 'save', 'debt', 'steps', 'meta', 'rotina') then raise exception 'este hábito não dá para fazer junto'; end if;
  if p_partner is null or p_partner = me or not exists (select 1 from members where household_id = h and user_id = p_partner) then
    raise exception 'escolha alguém da casa';
  end if;
  perform 1 from goals where id = g.id for update; -- um convite por vez para o mesmo hábito
  if exists (select 1 from habit_duos where status in ('open', 'active') and (goal_a = g.id or goal_b = g.id)) then
    raise exception 'este hábito já é feito junto';
  end if;
  if (select count(*) from habit_duos where created_by = me and created_at > now() - interval '7 days') >= 10 then
    raise exception 'Muitos convites nesta semana. Tente de novo daqui a alguns dias.' using errcode = 'PT429';
  end if;
  if (select count(*) from habit_duos where status in ('open', 'active') and me in (created_by, partner)) >= 20 then
    raise exception 'Você já tem muitas duplas.' using errcode = 'PT429';
  end if;
  insert into habit_duos (id, household_id, created_by, partner, goal_a, kind, title)
  values (coalesce(p_id, gen_random_uuid()), h, me, p_partner, g.id, g.kind, left(g.title, 80)) returning * into d;
  perform private.dupla_aviso(d.id, 'convite');
  return d;
end $$;
revoke all on function public.dupla_convidar(uuid, uuid, uuid) from public, anon;
grant execute on function public.dupla_convidar(uuid, uuid, uuid) to authenticated;

create or replace function public.dupla_responder(p_id uuid, p_sim boolean, p_goal uuid default null)
returns public.habit_duos language plpgsql security definer set search_path = public as $$
declare h uuid := my_household(); me uuid := auth.uid(); d habit_duos; g goals;
begin
  select * into d from habit_duos where id = p_id and household_id = h and partner = me for update;
  if d.id is null or d.status <> 'open' then raise exception 'este convite não está mais aberto'; end if;
  if not coalesce(p_sim, false) then
    update habit_duos set status = 'no', updated_at = now() where id = d.id returning * into d;
    return d;
  end if;
  select * into g from goals where id = p_goal and household_id = h and created_by = me and status = 'active';
  if g.id is null or g.kind <> d.kind then raise exception 'escolha um hábito seu do mesmo tipo'; end if;
  if exists (select 1 from habit_duos where id <> d.id and status in ('open', 'active') and (goal_a = g.id or goal_b = g.id)) then
    raise exception 'este hábito já é feito junto';
  end if;
  update habit_duos set status = 'active', goal_b = g.id, accepted_at = now(), updated_at = now() where id = d.id returning * into d;
  perform private.dupla_aviso(d.id, 'aceite');
  return d;
end $$;
revoke all on function public.dupla_responder(uuid, boolean, uuid) from public, anon;
grant execute on function public.dupla_responder(uuid, boolean, uuid) to authenticated;

create or replace function public.dupla_sair(p_id uuid)
returns public.habit_duos language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); d habit_duos;
begin
  select * into d from habit_duos where id = p_id and me in (created_by, partner) for update;
  if d.id is null then raise exception 'dupla não encontrada'; end if;
  if d.status in ('open', 'active') then
    update habit_duos set status = case when d.status = 'open' and me = d.partner then 'no' else 'left' end, updated_at = now()
    where id = d.id returning * into d;
  end if;
  return d;
end $$;
revoke all on function public.dupla_sair(uuid) from public, anon;
grant execute on function public.dupla_sair(uuid) to authenticated;

-- o resumo que a outra pessoa vê: só números e frases curtas que o app monta, nada dos registros
create or replace function public.dupla_mostrar(p_id uuid, p_resumo jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); d habit_duos; k text;
begin
  if p_resumo is null or jsonb_typeof(p_resumo) <> 'object' then raise exception 'resumo inválido'; end if;
  for k in select jsonb_object_keys(p_resumo) loop
    if k not in ('p', 't', 'e', 'd', 'h', 'q') then raise exception 'resumo inválido'; end if;
  end loop;
  if (p_resumo ? 'p' and (jsonb_typeof(p_resumo->'p') <> 'number' or (p_resumo->>'p')::numeric not between 0 and 10))
     or (p_resumo ? 't' and (jsonb_typeof(p_resumo->'t') <> 'string' or char_length(p_resumo->>'t') > 40))
     or (p_resumo ? 'e' and (jsonb_typeof(p_resumo->'e') <> 'string' or char_length(p_resumo->>'e') > 60))
     or (p_resumo ? 'd' and (jsonb_typeof(p_resumo->'d') <> 'string' or (p_resumo->>'d') !~ '^[01-]{7}$'))
     or (p_resumo ? 'h' and (jsonb_typeof(p_resumo->'h') <> 'number' or (p_resumo->>'h') not in ('0', '1')))
     or (p_resumo ? 'q' and (jsonb_typeof(p_resumo->'q') <> 'string' or (p_resumo->>'q') !~ '^\d{4}-\d{2}-\d{2}$')) then
    raise exception 'resumo inválido';
  end if;
  select * into d from habit_duos where id = p_id and household_id = my_household() and me in (created_by, partner) and status in ('open', 'active') for update;
  if d.id is null then return; end if; -- a dupla acabou: nada a mostrar
  if me = d.created_by then
    if d.view_a is distinct from p_resumo then update habit_duos set view_a = p_resumo, updated_at = now() where id = d.id; end if;
  elsif d.view_b is distinct from p_resumo then
    update habit_duos set view_b = p_resumo, updated_at = now() where id = d.id;
  end if;
end $$;
revoke all on function public.dupla_mostrar(uuid, jsonb) from public, anon;
grant execute on function public.dupla_mostrar(uuid, jsonb) to authenticated;

create or replace function public.dupla_forca(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); d habit_duos; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select * into d from habit_duos where id = p_id and household_id = my_household() and me in (created_by, partner) and status = 'active' for update;
  if d.id is null then raise exception 'dupla não encontrada'; end if;
  if (me = d.created_by and d.cheer_a = hoje) or (me = d.partner and d.cheer_b = hoje) then return false; end if; -- uma vez por dia
  if me = d.created_by then update habit_duos set cheer_a = hoje, updated_at = now() where id = d.id;
  else update habit_duos set cheer_b = hoje, updated_at = now() where id = d.id; end if;
  perform private.dupla_aviso(d.id, 'forca');
  return true;
end $$;
revoke all on function public.dupla_forca(uuid) from public, anon;
grant execute on function public.dupla_forca(uuid) to authenticated;
