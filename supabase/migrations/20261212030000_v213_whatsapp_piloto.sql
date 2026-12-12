-- v213: piloto privado da Mya no WhatsApp (Gus, 12/12/2026, thread "Pilotar a Mya no WhatsApp"). PROPOSTA: não aplicar sem o ok
-- do Gus ou do Marcel (o Gus disse no pedido: sem migração remota até ele autorizar).
-- O que guarda: só o que é do webhook (Edge Function homya-whatsapp), em private (fora do alcance do app e do PostgREST):
--   * wa_entradas: a fila das mensagens recebidas (o id da Meta e o remetente viram HMAC; o texto vai cifrado e some ao tratar);
--   * wa_desafios: o código de conexão (só o HMAC), uso único, 10 minutos;
--   * wa_vinculos: o WhatsApp ligado à pessoa (HMAC do BSUID e/ou do telefone), a casa escolhida e o token de renovação da
--     autorização delegada (OAuth do Supabase Auth, cliente "Homya no WhatsApp"), cifrado; vence com 30 dias sem uso;
--   * wa_propostas: o que a pessoa vai confirmar (uso único, 15 minutos; desfazer 10 minutos), presa ao vínculo, à pessoa, à casa e ao conteúdo;
--   * wa_contagens: limites (códigos por hora, pedidos por dia, aviso para quem não está conectado).
-- Nenhum dado da casa aqui: tarefas, compromissos, notas e compras seguem nas tabelas de sempre, gravadas com o token da pessoa (RLS).
-- As funções wa_* são SECURITY DEFINER e só a service_role executa (a mesma regra do livro de custo da IA).
-- Retenção: wa_limpar (todo dia 04:17 UTC) apaga entradas com mais de 8 dias (a Meta reenvia por 7), desafios e propostas com mais
-- de 1 dia, contagens com mais de 2 dias, e revoga vínculos parados há 30 dias (apagados 30 dias depois).

create table if not exists private.wa_entradas (
  id text primary key check (id ~ '^[0-9a-f]{64}$'),
  fila text not null check (fila ~ '^[0-9a-f]{64}$'),
  quando bigint not null,
  conteudo text,
  estado text not null default 'pendente' check (estado in ('pendente', 'tratando', 'feita', 'falhou')),
  tentativas smallint not null default 0,
  prazo timestamptz,
  criada timestamptz not null default now()
);
create index if not exists wa_entradas_fila on private.wa_entradas (fila, quando) where estado in ('pendente', 'tratando');

create table if not exists private.wa_desafios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  codigo text not null unique check (codigo ~ '^[0-9a-f]{64}$'),
  verificador_cifrado text not null,
  estado text not null default 'aberto' check (estado in ('aberto', 'recebido', 'confirmado')),
  chave_b text check (chave_b ~ '^[0-9a-f]{64}$'),
  chave_t text check (chave_t ~ '^[0-9a-f]{64}$'),
  destino_cifrado text,
  rotulo_cifrado text,
  expira timestamptz not null,
  criado timestamptz not null default now()
);
create index if not exists wa_desafios_pessoa on private.wa_desafios (user_id, criado);

create table if not exists private.wa_vinculos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  chave_b text check (chave_b ~ '^[0-9a-f]{64}$'),
  chave_t text check (chave_t ~ '^[0-9a-f]{64}$'),
  destino_cifrado text not null,
  casa_atual uuid references public.households (id) on delete set null,
  casa_padrao uuid references public.households (id) on delete set null,
  refresh_cifrado text,
  refresh_versao integer not null default 1,
  historico_cifrado text,
  historico_ate timestamptz,
  criado timestamptz not null default now(),
  ultimo_uso timestamptz not null default now(),
  revogado timestamptz,
  check (chave_b is not null or chave_t is not null)
);
-- um remetente, um vínculo ativo (de qualquer conta)
create unique index if not exists wa_vinculos_b on private.wa_vinculos (chave_b) where revogado is null and chave_b is not null;
create unique index if not exists wa_vinculos_t on private.wa_vinculos (chave_t) where revogado is null and chave_t is not null;
create index if not exists wa_vinculos_pessoa on private.wa_vinculos (user_id) where revogado is null;

create table if not exists private.wa_propostas (
  id uuid primary key default gen_random_uuid(),
  vinculo_id uuid not null references private.wa_vinculos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  casa_id uuid not null references public.households (id) on delete cascade,
  itens jsonb not null check (jsonb_typeof(itens) = 'array' and jsonb_array_length(itens) between 1 and 12),
  marca text not null check (marca ~ '^[0-9a-f]{8}$'),
  estado text not null default 'aberta' check (estado in ('aberta', 'aplicando', 'feita', 'parcial', 'falhou', 'cancelada', 'desfazendo', 'desfeita')),
  expira timestamptz not null,
  desfazer jsonb check (desfazer is null or jsonb_typeof(desfazer) = 'array'),
  desfazer_ate timestamptz,
  criada timestamptz not null default now(),
  mudou timestamptz not null default now()
);
create index if not exists wa_propostas_vinculo on private.wa_propostas (vinculo_id, criada);

create table if not exists private.wa_contagens (
  chave text not null,
  janela timestamptz not null,
  n integer not null default 0,
  primary key (chave, janela)
);

alter table private.wa_entradas enable row level security;
alter table private.wa_desafios enable row level security;
alter table private.wa_vinculos enable row level security;
alter table private.wa_propostas enable row level security;
alter table private.wa_contagens enable row level security;
revoke all on private.wa_entradas, private.wa_desafios, private.wa_vinculos, private.wa_propostas, private.wa_contagens from public, anon, authenticated;

/* o vínculo como o webhook lê (os mesmos nomes do tipo Vinculo de armazem.ts) */
create or replace function private.wa_vinculo_json(v private.wa_vinculos)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', v.id, 'user_id', v.user_id, 'chave_b', v.chave_b, 'chave_t', v.chave_t, 'destino_cifrado', v.destino_cifrado,
    'casa_atual', v.casa_atual, 'casa_padrao', v.casa_padrao, 'refresh_cifrado', v.refresh_cifrado, 'refresh_versao', v.refresh_versao,
    'historico_cifrado', v.historico_cifrado, 'historico_ate', v.historico_ate, 'ultimo_uso', v.ultimo_uso)
$$;
revoke all on function private.wa_vinculo_json(private.wa_vinculos) from public, anon, authenticated;

create or replace function private.wa_ativo(v private.wa_vinculos)
returns boolean language sql stable set search_path = '' as $$
  select v.revogado is null and v.refresh_cifrado is not null and v.ultimo_uso > now() - interval '30 days'
$$;
revoke all on function private.wa_ativo(private.wa_vinculos) from public, anon, authenticated;

/* ---------- fila de entrada ---------- */

create or replace function public.wa_entrada_guardar(p_id text, p_fila text, p_quando bigint, p_conteudo text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into private.wa_entradas (id, fila, quando, conteudo) values (p_id, p_fila, p_quando, p_conteudo) on conflict (id) do nothing;
  get diagnostics n = row_count;
  return n = 1; -- false: a Meta mandou de novo
end $$;

-- a próxima pendente, nunca duas da mesma fila ao mesmo tempo (o trinco por fila serializa quem chega junto)
create or replace function public.wa_entrada_pegar(p_fila text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare e private.wa_entradas;
begin
  for e in
    select * from private.wa_entradas x
    where (x.estado = 'pendente' or (x.estado = 'tratando' and x.prazo < now())) and (p_fila is null or x.fila = p_fila)
    order by x.quando, x.criada limit 20
  loop
    perform pg_advisory_xact_lock(hashtext('homya.wa.' || e.fila));
    if exists (select 1 from private.wa_entradas y where y.fila = e.fila and y.estado = 'tratando' and y.prazo >= now()) then continue; end if;
    -- a mais antiga da fila primeiro (a ordem das mensagens da pessoa)
    select * into e from private.wa_entradas y where y.fila = e.fila and (y.estado = 'pendente' or (y.estado = 'tratando' and y.prazo < now()))
      order by y.quando, y.criada limit 1 for update;
    if not found then continue; end if;
    update private.wa_entradas set estado = 'tratando', prazo = now() + interval '90 seconds', tentativas = tentativas + 1 where id = e.id;
    return jsonb_build_object('id', e.id, 'fila', e.fila, 'conteudo', e.conteudo, 'tentativas', e.tentativas + 1);
  end loop;
  return null;
end $$;

create or replace function public.wa_entrada_fechar(p_id text, p_ok boolean)
returns void language sql security definer set search_path = '' as $$
  update private.wa_entradas set
    estado = case when p_ok then 'feita' when tentativas >= 3 then 'falhou' else 'pendente' end,
    conteudo = case when p_ok or tentativas >= 3 then null else conteudo end,
    prazo = null
  where id = p_id
$$;

/* ---------- conexão ---------- */

create or replace function public.wa_desafio_criar(p_user uuid, p_codigo text, p_verificador text, p_expira timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('homya.wa.desafio.' || p_user));
  if (select count(*) from private.wa_desafios where user_id = p_user and criado > now() - interval '1 hour') >= 5 then
    return jsonb_build_object('erro', 'limite');
  end if;
  insert into private.wa_desafios (user_id, codigo, verificador_cifrado, expira)
    values (p_user, p_codigo, p_verificador, least(p_expira, now() + interval '10 minutes')) returning id into v_id;
  return jsonb_build_object('id', v_id);
end $$;

-- o código chegou pelo WhatsApp: só aberto e no prazo, uma vez só
create or replace function public.wa_desafio_receber(p_codigo text, p_chave_b text, p_chave_t text, p_destino text, p_rotulo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  update private.wa_desafios set estado = 'recebido', chave_b = p_chave_b, chave_t = p_chave_t, destino_cifrado = p_destino, rotulo_cifrado = p_rotulo
    where codigo = p_codigo and estado = 'aberto' and expira > now() and (p_chave_b is not null or p_chave_t is not null)
    returning id into v_id;
  return case when v_id is null then null else jsonb_build_object('id', v_id) end;
end $$;

-- recebido vale para confirmar até 15 minutos depois do prazo do código
create or replace function public.wa_desafio_ler(p_id uuid, p_user uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select jsonb_build_object('id', d.id, 'user_id', d.user_id, 'estado', d.estado, 'rotulo_cifrado', d.rotulo_cifrado, 'verificador_cifrado', d.verificador_cifrado)
  from private.wa_desafios d
  where d.id = p_id and (p_user is null or d.user_id = p_user)
    and ((d.estado = 'aberto' and d.expira > now()) or (d.estado = 'recebido' and d.expira > now() - interval '15 minutes') or d.estado = 'confirmado')
$$;

create or replace function public.wa_vinculo_ativar(p_desafio uuid, p_user uuid, p_refresh text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare d private.wa_desafios; v_id uuid;
begin
  select * into d from private.wa_desafios where id = p_desafio and user_id = p_user and estado = 'recebido'
    and expira > now() - interval '15 minutes' for update;
  if not found then return null; end if;
  -- o mesmo remetente perde o vínculo antigo (de qualquer conta): um WhatsApp, uma conta
  update private.wa_vinculos set revogado = now(), refresh_cifrado = null, historico_cifrado = null
    where revogado is null and ((d.chave_b is not null and chave_b = d.chave_b) or (d.chave_t is not null and chave_t = d.chave_t));
  insert into private.wa_vinculos (user_id, chave_b, chave_t, destino_cifrado, refresh_cifrado)
    values (p_user, d.chave_b, d.chave_t, d.destino_cifrado, p_refresh) returning id into v_id;
  update private.wa_desafios set estado = 'confirmado', destino_cifrado = null, rotulo_cifrado = null where id = d.id;
  return jsonb_build_object('id', v_id);
end $$;

/* ---------- vínculo ---------- */

-- pelo BSUID primeiro; pelo telefone só quando o vínculo não tem BSUID ou a mensagem não traz (nunca une duas contas por suposição)
create or replace function public.wa_vinculo_achar(p_chave_b text, p_chave_t text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v private.wa_vinculos;
begin
  if p_chave_b is not null then
    select * into v from private.wa_vinculos x where x.chave_b = p_chave_b and private.wa_ativo(x) limit 1;
    if found then return private.wa_vinculo_json(v); end if;
  end if;
  if p_chave_t is not null then
    select * into v from private.wa_vinculos x where x.chave_t = p_chave_t and private.wa_ativo(x) and (x.chave_b is null or p_chave_b is null) limit 1;
    if found then return private.wa_vinculo_json(v); end if;
  end if;
  return null;
end $$;

create or replace function public.wa_vinculos_de(p_user uuid)
returns jsonb language sql security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.wa_vinculo_json(x) order by x.criado desc), '[]'::jsonb)
  from private.wa_vinculos x where x.user_id = p_user and private.wa_ativo(x)
$$;

create or replace function public.wa_vinculo_atualizar(p_id uuid, p_mudar jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update private.wa_vinculos x set
    casa_atual = case when p_mudar ? 'casa_atual' then (p_mudar->>'casa_atual')::uuid else x.casa_atual end,
    casa_padrao = case when p_mudar ? 'casa_padrao' then (p_mudar->>'casa_padrao')::uuid else x.casa_padrao end,
    -- o BSUID só entra se nenhum outro vínculo ativo já tem (o índice único seguraria; aqui não vira erro)
    chave_b = case when p_mudar ? 'chave_b' and x.chave_b is null
      and not exists (select 1 from private.wa_vinculos y where y.chave_b = p_mudar->>'chave_b' and y.revogado is null and y.id <> x.id)
      then p_mudar->>'chave_b' else x.chave_b end,
    historico_cifrado = case when p_mudar ? 'historico_cifrado' then p_mudar->>'historico_cifrado' else x.historico_cifrado end,
    historico_ate = case when p_mudar ? 'historico_ate' then (p_mudar->>'historico_ate')::timestamptz else x.historico_ate end,
    destino_cifrado = case when p_mudar ? 'destino_cifrado' and p_mudar->>'destino_cifrado' is not null then p_mudar->>'destino_cifrado' else x.destino_cifrado end,
    ultimo_uso = case when (p_mudar->>'uso')::boolean is true then now() else x.ultimo_uso end
  where x.id = p_id and x.revogado is null;
end $$;

create or replace function public.wa_vinculo_trocar_refresh(p_id uuid, p_versao integer, p_refresh text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update private.wa_vinculos set refresh_cifrado = p_refresh, refresh_versao = refresh_versao + 1
    where id = p_id and refresh_versao = p_versao and revogado is null;
  get diagnostics n = row_count;
  return n = 1;
end $$;

-- p_user: a pessoa pelo app (só o dela); null = pelo WhatsApp ou pelo sistema. Cancela as propostas abertas junto.
create or replace function public.wa_vinculo_revogar(p_id uuid, p_user uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update private.wa_vinculos set revogado = now(), refresh_cifrado = null, historico_cifrado = null, historico_ate = null
    where id = p_id and revogado is null and (p_user is null or user_id = p_user);
  get diagnostics n = row_count;
  if n = 1 then update private.wa_propostas set estado = 'cancelada', mudou = now() where vinculo_id = p_id and estado = 'aberta'; end if;
  return n = 1;
end $$;

create or replace function public.wa_contar(p_chave text, p_janela integer, p_maximo integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  insert into private.wa_contagens (chave, janela, n)
    values (left(p_chave, 200), to_timestamp(floor(extract(epoch from now()) / greatest(p_janela, 60)) * greatest(p_janela, 60)), 1)
    on conflict (chave, janela) do update set n = private.wa_contagens.n + 1
    returning n into v_n;
  return v_n <= p_maximo;
end $$;

/* ---------- propostas ---------- */

create or replace function public.wa_proposta_criar(p_vinculo uuid, p_user uuid, p_casa uuid, p_itens jsonb, p_marca text, p_expira timestamptz)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not exists (select 1 from private.wa_vinculos x where x.id = p_vinculo and x.user_id = p_user and private.wa_ativo(x)) then
    raise exception 'vínculo inválido' using errcode = '42501';
  end if;
  insert into private.wa_propostas (vinculo_id, user_id, casa_id, itens, marca, expira)
    values (p_vinculo, p_user, p_casa, p_itens, p_marca, least(p_expira, now() + interval '15 minutes')) returning id into v_id;
  return v_id;
end $$;

-- uso único: troca o estado de uma vez só, conferindo o vínculo, a marca do conteúdo, o prazo (do relógio do banco) e o estado de antes.
-- p_agora fica na assinatura para o tipo do webhook; o prazo vale pelo now() do banco.
create or replace function public.wa_proposta_tomar(p_id uuid, p_vinculo uuid, p_marca text, p_de text[], p_para text, p_agora timestamptz, p_prazo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p private.wa_propostas; v_prazo timestamptz;
begin
  select * into p from private.wa_propostas where id = p_id for update;
  if not found or p.vinculo_id <> p_vinculo or p.marca <> p_marca
     or not exists (select 1 from private.wa_vinculos x where x.id = p.vinculo_id and private.wa_ativo(x)) then
    return jsonb_build_object('ok', false, 'estado', 'nao_achada');
  end if;
  if not (p.estado = any (p_de)) then return jsonb_build_object('ok', false, 'estado', p.estado); end if;
  v_prazo := case when p_prazo = 'desfazer_ate' then p.desfazer_ate else p.expira end;
  if v_prazo is null or v_prazo < now() then return jsonb_build_object('ok', false, 'estado', 'vencida'); end if;
  update private.wa_propostas set estado = p_para, mudou = now() where id = p.id returning * into p;
  return jsonb_build_object('ok', true, 'proposta', jsonb_build_object('id', p.id, 'vinculo_id', p.vinculo_id, 'user_id', p.user_id, 'casa_id', p.casa_id,
    'itens', p.itens, 'marca', p.marca, 'estado', p.estado, 'expira', p.expira, 'desfazer', p.desfazer, 'desfazer_ate', p.desfazer_ate));
end $$;

create or replace function public.wa_proposta_fechar(p_id uuid, p_estado text, p_desfazer jsonb, p_desfazer_ate timestamptz)
returns void language sql security definer set search_path = '' as $$
  update private.wa_propostas set estado = p_estado, desfazer = p_desfazer, desfazer_ate = case when p_desfazer_ate is null then null else least(p_desfazer_ate, now() + interval '10 minutes') end, mudou = now()
  where id = p_id and estado in ('aplicando', 'desfazendo')
$$;

/* ---------- retenção mínima ---------- */

create or replace function public.wa_limpar()
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from private.wa_entradas where criada < now() - interval '8 days';
  update private.wa_entradas set conteudo = null where conteudo is not null and (estado in ('feita', 'falhou') or criada < now() - interval '1 day');
  delete from private.wa_desafios where criado < now() - interval '1 day';
  delete from private.wa_propostas where criada < now() - interval '1 day';
  delete from private.wa_contagens where janela < now() - interval '2 days';
  update private.wa_vinculos set historico_cifrado = null, historico_ate = null where historico_ate < now();
  update private.wa_vinculos set revogado = now(), refresh_cifrado = null where revogado is null and ultimo_uso < now() - interval '30 days';
  delete from private.wa_vinculos where revogado < now() - interval '30 days';
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'wa_entrada_guardar(text, text, bigint, text)', 'wa_entrada_pegar(text)', 'wa_entrada_fechar(text, boolean)',
    'wa_desafio_criar(uuid, text, text, timestamptz)', 'wa_desafio_receber(text, text, text, text, text)', 'wa_desafio_ler(uuid, uuid)',
    'wa_vinculo_ativar(uuid, uuid, text)', 'wa_vinculo_achar(text, text)', 'wa_vinculos_de(uuid)', 'wa_vinculo_atualizar(uuid, jsonb)',
    'wa_vinculo_trocar_refresh(uuid, integer, text)', 'wa_vinculo_revogar(uuid, uuid)', 'wa_contar(text, integer, integer)',
    'wa_proposta_criar(uuid, uuid, uuid, jsonb, text, timestamptz)', 'wa_proposta_tomar(uuid, uuid, text, text[], text, timestamptz, text)',
    'wa_proposta_fechar(uuid, text, jsonb, timestamptz)', 'wa_limpar()'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('homya-whatsapp-limpar', '17 4 * * *', 'select public.wa_limpar()');
  end if;
end $$;

-- Reversão (só se o piloto for abandonado; colar à mão no SQL Editor):
-- begin;
-- do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.unschedule('homya-whatsapp-limpar'); end if; end $$;
-- drop function if exists public.wa_entrada_guardar(text, text, bigint, text), public.wa_entrada_pegar(text), public.wa_entrada_fechar(text, boolean),
--   public.wa_desafio_criar(uuid, text, text, timestamptz), public.wa_desafio_receber(text, text, text, text, text), public.wa_desafio_ler(uuid, uuid),
--   public.wa_vinculo_ativar(uuid, uuid, text), public.wa_vinculo_achar(text, text), public.wa_vinculos_de(uuid), public.wa_vinculo_atualizar(uuid, jsonb),
--   public.wa_vinculo_trocar_refresh(uuid, integer, text), public.wa_vinculo_revogar(uuid, uuid), public.wa_contar(text, integer, integer),
--   public.wa_proposta_criar(uuid, uuid, uuid, jsonb, text, timestamptz), public.wa_proposta_tomar(uuid, uuid, text, text[], text, timestamptz, text),
--   public.wa_proposta_fechar(uuid, text, jsonb, timestamptz), public.wa_limpar(), private.wa_vinculo_json(private.wa_vinculos), private.wa_ativo(private.wa_vinculos);
-- drop table if exists private.wa_propostas, private.wa_contagens, private.wa_desafios, private.wa_vinculos, private.wa_entradas;
-- delete from supabase_migrations.schema_migrations where version = '20261212030000';
-- commit;
