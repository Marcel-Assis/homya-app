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
