-- Candidata da primeira fatia H2. NÃO aplicar a projeto remoto.
-- Só leitura dos próprios registros pelo cliente. Escritas serão liberadas
-- exclusivamente pelo executor transacional revisado em migração posterior.
create schema homya_privado;
revoke all on schema homya_privado from public, anon, authenticated, service_role;

create table public.tarefas (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null references auth.users(id) on delete restrict,
  titulo text not null check (char_length(titulo) between 1 and 120 and titulo ~ '[^[:space:]]'),
  dia_planejado date not null check (dia_planejado between date '0001-01-01' and date '9999-12-31'),
  hora time without time zone check (hora < time '24:00' and extract(second from hora)=0),
  estado text not null default 'aberta' check (estado in ('aberta','concluida')),
  revisao bigint not null default 0 check (revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now() check (atualizado_em >= criado_em),
  unique (titular_id,id)
);
create index tarefas_titular_dia_idx on public.tarefas(titular_id,dia_planejado,hora,id);

create table public.compromissos (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null references auth.users(id) on delete restrict,
  titulo text not null check (char_length(titulo) between 1 and 120 and titulo ~ '[^[:space:]]'),
  dia date not null check (dia between date '0001-01-01' and date '9999-12-31'),
  hora time without time zone check (hora < time '24:00' and extract(second from hora)=0),
  fim time without time zone check (fim < time '24:00' and extract(second from fim)=0),
  fuso text not null check (char_length(fuso) between 1 and 100),
  revisao bigint not null default 0 check (revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now() check (atualizado_em >= criado_em),
  check (fim is null or (hora is not null and fim > hora)),
  unique (titular_id,id)
);
create index compromissos_titular_dia_idx on public.compromissos(titular_id,dia,hora,id);

-- Recortes de leitura não são autoridade por si só. Executor futuro deve conferir
-- titular, sessão viva, expiração, ambiente e permissão antes de resolver a ref.
create table homya_privado.recortes (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null references auth.users(id) on delete restrict,
  sessao_id uuid not null,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null check (expira_em > criado_em),
  unique (titular_id,id)
);
create index recortes_titular_sessao_idx on homya_privado.recortes(titular_id,sessao_id);
create index recortes_expira_idx on homya_privado.recortes(expira_em);
create table homya_privado.recorte_tarefas (
  titular_id uuid not null,
  recorte_id uuid not null,
  ref text not null check (ref ~ '^t[1-9][0-9]{0,8}$'),
  tarefa_id uuid not null,
  revisao bigint not null check (revisao between 0 and 9007199254740991),
  primary key (titular_id,recorte_id,ref),
  unique (titular_id,recorte_id,tarefa_id),
  foreign key (titular_id,recorte_id) references homya_privado.recortes(titular_id,id) on delete cascade,
  foreign key (titular_id,tarefa_id) references public.tarefas(titular_id,id) on delete restrict
);
create index recorte_tarefas_tarefa_idx on homya_privado.recorte_tarefas(titular_id,tarefa_id);

-- Recibo terminal: chave única por titular, fingerprint SHA-256 do comando
-- canônico resolvido. A sessão não integra a chave, para retry autenticado após
-- relogin; o executor ainda deve conferir identidade e autorização.
create table homya_privado.operacoes_tarefas (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  sessao_id uuid not null,
  tipo text not null check (tipo in ('criar','concluir','reabrir','reagendar')),
  fingerprint bytea not null check (octet_length(fingerprint)=32),
  resultado text not null check (resultado in ('confirmado','conflito','recusado')),
  tarefa_id uuid,
  revisao bigint check (revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  primary key (titular_id,operacao_id),
  foreign key (titular_id,tarefa_id) references public.tarefas(titular_id,id) on delete restrict,
  check ((resultado='confirmado' and tarefa_id is not null and revisao is not null)
      or (resultado in ('conflito','recusado') and tarefa_id is null and revisao is null)),
  check (resultado <> 'confirmado' or ((tipo='criar' and revisao=0) or (tipo<>'criar' and revisao>0))),
  unique (titular_id,operacao_id,tarefa_id,revisao,tipo)
);
create index operacoes_tarefas_tarefa_idx on homya_privado.operacoes_tarefas(titular_id,tarefa_id);

create table public.historico_tarefas (
  titular_id uuid not null,
  tarefa_id uuid not null,
  revisao bigint not null check (revisao between 1 and 9007199254740991),
  tipo text not null check (tipo in ('concluir','reabrir')),
  operacao_id uuid not null,
  ocorrido_em timestamptz not null default now(),
  primary key (titular_id,tarefa_id,revisao),
  unique (titular_id,operacao_id),
  foreign key (titular_id,tarefa_id) references public.tarefas(titular_id,id) on delete restrict,
  foreign key (titular_id,operacao_id,tarefa_id,revisao,tipo)
    references homya_privado.operacoes_tarefas(titular_id,operacao_id,tarefa_id,revisao,tipo) on delete restrict
);

alter table public.tarefas enable row level security;
alter table public.compromissos enable row level security;
alter table public.historico_tarefas enable row level security;
alter table homya_privado.recortes enable row level security;
alter table homya_privado.recorte_tarefas enable row level security;
alter table homya_privado.operacoes_tarefas enable row level security;

revoke all on public.tarefas,public.compromissos,public.historico_tarefas from public,anon,authenticated,service_role;
revoke all on all tables in schema homya_privado from public,anon,authenticated,service_role;
grant select on public.tarefas,public.compromissos,public.historico_tarefas to authenticated;

create policy tarefas_leitura_titular on public.tarefas for select to authenticated
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy compromissos_leitura_titular on public.compromissos for select to authenticated
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');
create policy historico_leitura_titular on public.historico_tarefas for select to authenticated
  using ((select auth.uid())=titular_id and (select auth.jwt()->>'is_anonymous')='false');

-- Sem INSERT/UPDATE/DELETE ou funções expostas nesta versão.
-- Não há política privada; nem service_role recebe acesso direto.
