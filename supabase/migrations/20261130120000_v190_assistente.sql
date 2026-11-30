-- v190 — Homya 2.0: base do assistente (ADR 0005 e 0006). Só ADITIVA: três tabelas novas, funções novas, nada existente muda.
-- Rollback: desligar a flag (app_metadata.homya_assistente) basta para o app; para remover, dropar as tabelas e funções desta migração.
-- Flag: só o admin muda app_metadata (o usuário não consegue); sem flag, toda função daqui recusa (deny by default).
-- O assistente executa as mudanças nos módulos pelas mesmas gravações do app (fila + RLS); aqui ficam só memória, registro de execução e custo.

create or replace function private.assistente_liberado()
returns boolean language sql stable security invoker set search_path = '' as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'homya_assistente')::boolean, false)
$$;
revoke all on function private.assistente_liberado() from public, anon;
grant execute on function private.assistente_liberado() to authenticated;

-- 1. Memória pessoal editável (F03): da pessoa, nunca da casa. Fato, preferência e inferência confirmada; nada de saúde inferida.
create table public.memory_facts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  categoria text not null check (categoria in ('rotina','preferencia','restricao','objetivo','recurso','outro')),
  chave text not null check (char_length(btrim(chave)) between 1 and 60),
  valor text not null check (char_length(btrim(valor)) between 1 and 280),
  fonte text not null default 'usuario' check (fonte in ('usuario','assistente_confirmado')),
  valido_ate date,
  versao integer not null default 1 check (versao > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, categoria, chave)
);
alter table public.memory_facts enable row level security;
revoke all on public.memory_facts from public, anon, authenticated;
grant select on public.memory_facts to authenticated;
create policy memory_facts_read_own on public.memory_facts for select to authenticated
  using ((select auth.uid()) = owner_id); -- ler e apagar a própria memória vale mesmo sem a flag (direito do titular)

-- 2. Registro das execuções (F07, F13, I01): sem texto do pedido. id = chave de idempotência gerada no aparelho.
create table public.assistant_runs (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  intencoes text[] not null check (cardinality(intencoes) between 1 and 5),
  aplicadas integer not null check (aplicadas between 0 and 50),
  falhas integer not null check (falhas between 0 and 50),
  desfeita boolean not null default false,
  resultado text check (resultado in ('resolveu','em_parte','nao')),
  motivo text check (motivo in ('errou_o_pedido','plano_ruim','faltou_algo','outro')),
  created_at timestamptz not null default now(),
  feedback_at timestamptz
);
create index assistant_runs_owner_idx on public.assistant_runs(owner_id, created_at desc);
alter table public.assistant_runs enable row level security;
revoke all on public.assistant_runs from public, anon, authenticated;
grant select on public.assistant_runs to authenticated;
create policy assistant_runs_read_own on public.assistant_runs for select to authenticated
  using ((select auth.uid()) = owner_id);

-- 3. Uso de IA (M-10): só o servidor (Edge Function com service_role) lê e grava. Sem conteúdo.
create table private.ai_usage (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  em timestamptz not null default now(),
  modelo text not null check (char_length(modelo) <= 80),
  tokens_in integer not null default 0 check (tokens_in >= 0),
  tokens_out integer not null default 0 check (tokens_out >= 0),
  custo_micro bigint not null check (custo_micro >= 0), -- microdólares (US$ 1 = 1.000.000)
  latencia_ms integer check (latencia_ms >= 0),
  resultado text not null check (resultado in ('reservado','ok','invalida','falha','limite'))
);
create index ai_usage_mes_idx on private.ai_usage(em);
create index ai_usage_owner_idx on private.ai_usage(owner_id, em);
alter table private.ai_usage enable row level security;
revoke all on private.ai_usage from public, anon, authenticated;

-- Reserva antes de chamar a IA (em public só porque o PostgREST só expõe public; executável apenas pelo service_role): o teto do mês (global e por pessoa) é conferido e reservado numa transação com trava,
-- então duas chamadas simultâneas não passam juntas do teto. A reserva vira o custo real em ia_reconciliar.
create or replace function public.assistente_ia_reservar(p_owner uuid, p_maximo bigint, p_teto_global bigint, p_teto_pessoa bigint, p_modelo text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_global bigint; v_pessoa bigint; v_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext('homya.ai_usage'));
  select coalesce(sum(custo_micro), 0) into v_global from private.ai_usage where em >= date_trunc('month', now());
  select coalesce(sum(custo_micro), 0) into v_pessoa from private.ai_usage where em >= date_trunc('month', now()) and owner_id = p_owner;
  if v_global + p_maximo > p_teto_global or v_pessoa + p_maximo > p_teto_pessoa then
    insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, 0, 'limite');
    return null;
  end if;
  insert into private.ai_usage(owner_id, modelo, custo_micro, resultado) values (p_owner, p_modelo, p_maximo, 'reservado') returning id into v_id;
  return v_id;
end $$;
create or replace function public.assistente_ia_reconciliar(p_id bigint, p_tokens_in integer, p_tokens_out integer, p_custo bigint, p_latencia integer, p_resultado text)
returns void language sql security definer set search_path = '' as $$
  -- custo observado acima da reserva continua contando (nunca some); sem recibo, a reserva fica como custo
  update private.ai_usage set tokens_in = p_tokens_in, tokens_out = p_tokens_out, custo_micro = p_custo,
    latencia_ms = p_latencia, resultado = p_resultado where id = p_id and resultado = 'reservado'
$$;
revoke all on function public.assistente_ia_reservar(uuid, bigint, bigint, bigint, text) from public, anon, authenticated;
revoke all on function public.assistente_ia_reconciliar(bigint, integer, integer, bigint, integer, text) from public, anon, authenticated;
grant execute on function public.assistente_ia_reservar(uuid, bigint, bigint, bigint, text) to service_role;
grant execute on function public.assistente_ia_reconciliar(bigint, integer, integer, bigint, integer, text) to service_role;

-- 4. Funções da pessoa (pela faixa privada, online): memória e registro. Todas recusam sem flag.
create or replace function public.assistente_memoria_salvar(p_id uuid, p_categoria text, p_chave text, p_valor text,
  p_valido_ate date, p_versao integer, p_fonte text default 'usuario')
returns public.memory_facts language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v public.memory_facts;
begin
  if v_uid is null or not private.assistente_liberado() then raise exception 'assistente indisponível' using errcode = '42501'; end if;
  if p_id is null then
    if (select count(*) from public.memory_facts where owner_id = v_uid) >= 300 then
      raise exception 'memória cheia: apague itens antigos' using errcode = '54000';
    end if;
    insert into public.memory_facts(owner_id, categoria, chave, valor, valido_ate, fonte)
      values (v_uid, p_categoria, btrim(p_chave), btrim(p_valor), p_valido_ate, p_fonte)
      on conflict (owner_id, categoria, chave) do nothing returning * into v;
    if v.id is null then raise exception 'já existe' using errcode = '23505'; end if;
  else
    update public.memory_facts set categoria = p_categoria, chave = btrim(p_chave), valor = btrim(p_valor),
      valido_ate = p_valido_ate, fonte = p_fonte, versao = versao + 1, updated_at = now()
      where id = p_id and owner_id = v_uid and versao = p_versao returning * into v;
    if v.id is null then raise exception 'mudou em outro aparelho' using errcode = '40001'; end if;
  end if;
  return v;
end $$;
create or replace function public.assistente_memoria_apagar(p_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sem login' using errcode = '42501'; end if;
  delete from public.memory_facts where id = p_id and owner_id = auth.uid();
  return found;
end $$;
create or replace function public.assistente_registrar(p_id uuid, p_dia date, p_intencoes text[], p_aplicadas integer, p_falhas integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.assistente_liberado() then raise exception 'assistente indisponível' using errcode = '42501'; end if;
  if not (p_intencoes <@ array['replanejar_dia','adiar_item','criar_tarefa','adicionar_compra','marcar_comprado','pausar_plano','lembrar']) then
    raise exception 'intenção desconhecida' using errcode = '22023';
  end if;
  insert into public.assistant_runs(id, owner_id, dia, intencoes, aplicadas, falhas)
    values (p_id, auth.uid(), p_dia, p_intencoes, p_aplicadas, p_falhas)
    on conflict (id) do nothing; -- repetir o mesmo envio não duplica
end $$;
create or replace function public.assistente_feedback(p_id uuid, p_resultado text, p_motivo text default null, p_desfeita boolean default false)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not private.assistente_liberado() then raise exception 'assistente indisponível' using errcode = '42501'; end if;
  update public.assistant_runs set resultado = coalesce(p_resultado, resultado), motivo = coalesce(p_motivo, motivo),
    desfeita = desfeita or p_desfeita, feedback_at = now()
    where id = p_id and owner_id = auth.uid();
  return found;
end $$;
revoke all on function public.assistente_memoria_salvar(uuid, text, text, text, date, integer, text) from public, anon;
revoke all on function public.assistente_memoria_apagar(uuid) from public, anon;
revoke all on function public.assistente_registrar(uuid, date, text[], integer, integer) from public, anon;
revoke all on function public.assistente_feedback(uuid, text, text, boolean) from public, anon;
grant execute on function public.assistente_memoria_salvar(uuid, text, text, text, date, integer, text) to authenticated;
grant execute on function public.assistente_memoria_apagar(uuid) to authenticated;
grant execute on function public.assistente_registrar(uuid, date, text[], integer, integer) to authenticated;
grant execute on function public.assistente_feedback(uuid, text, text, boolean) to authenticated;
