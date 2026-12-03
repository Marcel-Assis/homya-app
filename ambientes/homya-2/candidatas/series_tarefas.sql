-- Candidata H2: série e exceção com identidade civil estável.
-- NÃO aplicar remotamente. Não há RPC pública ou escrita autorizada neste lote.
create function homya_privado.serie_ocorre_h2(
  primeira date, regra text, intervalo int, mascara int, mensal int, dia date
) returns boolean language sql immutable security invoker set search_path='' as $$
  select case
    when dia is null or primeira is null or dia<primeira then false
    when regra='dias' and intervalo between 1 and 90 then (dia-primeira)%intervalo=0
    when regra='semanal' and mascara between 1 and 127 then
      (mascara & (1 << extract(dow from dia)::int))<>0
    when regra='mensal' and (mensal=-1 or mensal between 1 and 31) then
      extract(day from dia)::int = case when mensal=-1 then
        extract(day from (date_trunc('month',dia::timestamp)+interval '1 month - 1 day'))::int
      else least(mensal,extract(day from (date_trunc('month',dia::timestamp)+interval '1 month - 1 day'))::int) end
    else false end
$$;
revoke all on function homya_privado.serie_ocorre_h2(date,text,int,int,int,date) from public,anon,authenticated,service_role;
grant execute on function homya_privado.serie_ocorre_h2(date,text,int,int,int,date) to homya_h2_executor;

create table homya_privado.series_tarefas (
  id uuid primary key default gen_random_uuid(),
  titular_id uuid not null references auth.users(id) on delete restrict,
  titulo text not null check (char_length(titulo) between 1 and 120 and titulo ~ '[^[:space:]]'),
  primeira date not null check (primeira between date '1001-01-01' and date '9998-12-31'),
  ate date check (ate>=primeira and ate<=date '9998-12-31'),
  hora time without time zone check (hora<time '24:00' and extract(second from hora)=0),
  fuso text not null check (char_length(fuso)<=100 and fuso ~ '^(UTC|[A-Za-z_+-]+(/[A-Za-z0-9_+-]+)+)$'),
  duracao_min integer check(duracao_min between 1 and 1440),
  prioridade text check(prioridade in ('baixa','normal','alta')),
  aviso_min integer check(aviso_min between 0 and 10080),
  regra text not null,
  intervalo int,
  mascara_semana int,
  dia_mensal int,
  revisao bigint not null default 0 check (revisao between 0 and 9007199254740991),
  criado_em timestamptz not null default now(),
  unique(titular_id,id),
  check ((regra='dias' and intervalo is not null and intervalo between 1 and 90 and mascara_semana is null and dia_mensal is null)
    or (regra='semanal' and intervalo is null and mascara_semana is not null and mascara_semana between 1 and 127 and dia_mensal is null)
    or (regra='mensal' and intervalo is null and mascara_semana is null and dia_mensal is not null and (dia_mensal=-1 or dia_mensal between 1 and 31))),
  check (homya_privado.serie_ocorre_h2(primeira,regra,intervalo,mascara_semana,dia_mensal,primeira) is true)
);
create table homya_privado.excecoes_tarefas (
  titular_id uuid not null,
  serie_id uuid not null,
  origem date not null check (origem between date '1001-01-01' and date '9998-12-31'),
  dia_exibido date not null check (dia_exibido between date '1001-01-01' and date '9998-12-31'),
  estado text not null check (estado in ('prevista','concluida','pulada')),
  revisao bigint not null check (revisao between 1 and 9007199254740991),
  primary key(titular_id,serie_id,origem),
  foreign key(titular_id,serie_id) references homya_privado.series_tarefas(titular_id,id) on delete restrict
);
create index excecoes_tarefas_destino_idx on homya_privado.excecoes_tarefas(titular_id,serie_id,dia_exibido,origem);
alter table homya_privado.series_tarefas enable row level security;
alter table homya_privado.excecoes_tarefas enable row level security;
revoke all on homya_privado.series_tarefas,homya_privado.excecoes_tarefas from public,anon,authenticated,service_role;
grant select on homya_privado.series_tarefas,homya_privado.excecoes_tarefas to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.series_tarefas for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.excecoes_tarefas for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);

-- Encerramento append-only: a série original permanece imutável.
create table homya_privado.substituicoes_series (
  titular_id uuid not null,
  predecessora_id uuid not null,
  sucessora_id uuid not null,
  corte date not null check(corte between date '1001-01-01' and date '9998-12-31'),
  criado_em timestamptz not null default now(),
  primary key(titular_id,predecessora_id),
  unique(titular_id,sucessora_id),
  foreign key(titular_id,predecessora_id) references homya_privado.series_tarefas(titular_id,id) on delete restrict,
  foreign key(titular_id,sucessora_id) references homya_privado.series_tarefas(titular_id,id) on delete restrict,
  check(predecessora_id<>sucessora_id)
);
alter table homya_privado.substituicoes_series enable row level security;
revoke all on homya_privado.substituicoes_series from public,anon,authenticated,service_role;
grant select on homya_privado.substituicoes_series to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.substituicoes_series for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);

-- Uma mesma fronteira de serialização para substituição e operações de ocorrência.
create function homya_privado.bloquear_serie_h2(u uuid, alvo uuid)
returns void language sql volatile security invoker set search_path='' as $$
  select pg_advisory_xact_lock(142704,hashtext(u::text||':'||alvo::text))
$$;
create function homya_privado.antes_corte_serie_h2(u uuid, alvo uuid, dia date)
returns boolean language sql stable security invoker set search_path='' as $$
  select not exists(select 1 from homya_privado.substituicoes_series x
    where x.titular_id=u and x.predecessora_id=alvo and dia>=x.corte)
$$;
revoke all on function homya_privado.bloquear_serie_h2(uuid,uuid),
  homya_privado.antes_corte_serie_h2(uuid,uuid,date) from public,anon,authenticated,service_role;
grant execute on function homya_privado.bloquear_serie_h2(uuid,uuid),
  homya_privado.antes_corte_serie_h2(uuid,uuid,date) to homya_h2_executor;

-- Invariantes relacionais, não orquestração. Regra/âncora/titular são imutáveis nesta
-- candidata; edição de série futura exige versionamento e política de histórico.
create function homya_privado.validar_serie_h2() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=new.fuso) then
    raise exception 'Fuso inválido' using errcode='23514';
  end if;
  if tg_op='UPDATE' then
    if row(new.id,new.titular_id,new.titulo,new.primeira,new.ate,new.hora,new.fuso,new.regra,new.intervalo,new.mascara_semana,new.dia_mensal,new.duracao_min,new.prioridade,new.aviso_min)
      is distinct from row(old.id,old.titular_id,old.titulo,old.primeira,old.ate,old.hora,old.fuso,old.regra,old.intervalo,old.mascara_semana,old.dia_mensal,old.duracao_min,old.prioridade,old.aviso_min) then
      raise exception 'Regra da série imutável nesta versão' using errcode='23514';
    end if;
  end if;
  return new;
end $$;
create function homya_privado.validar_excecao_serie_h2() returns trigger language plpgsql security invoker set search_path='' as $$
declare s homya_privado.series_tarefas%rowtype;
begin
  perform homya_privado.bloquear_serie_h2(new.titular_id,new.serie_id);
  select * into s from homya_privado.series_tarefas t where t.titular_id=new.titular_id and t.id=new.serie_id;
  if not found then raise exception 'Série indisponível' using errcode='23503'; end if;
  if not homya_privado.serie_ocorre_h2(s.primeira,s.regra,s.intervalo,s.mascara_semana,s.dia_mensal,new.origem)
    or (s.ate is not null and new.origem>s.ate)
    or not homya_privado.antes_corte_serie_h2(new.titular_id,new.serie_id,new.origem)
    or not homya_privado.antes_corte_serie_h2(new.titular_id,new.serie_id,new.dia_exibido) then
    raise exception 'Origem não pertence à série' using errcode='23514';
  end if;
  if tg_op='UPDATE' then
    if row(new.titular_id,new.serie_id,new.origem) is distinct from row(old.titular_id,old.serie_id,old.origem)
       or new.revisao<>old.revisao+1 then
      raise exception 'Identidade ou revisão inválida' using errcode='23514';
    end if;
  end if;
  return new;
end $$;
revoke all on function homya_privado.validar_serie_h2(),homya_privado.validar_excecao_serie_h2() from public,anon,authenticated,service_role;
create trigger serie_integridade_h2 before insert or update on homya_privado.series_tarefas for each row execute function homya_privado.validar_serie_h2();
create trigger excecao_integridade_h2 before insert or update on homya_privado.excecoes_tarefas for each row execute function homya_privado.validar_excecao_serie_h2();

-- Leitura interna por série. Identidade vem da sessão, não do cliente.
-- Projeção inclui saídas da janela para não perder o vínculo com a ocorrência.
create function homya_privado.projetar_serie_h2(alvo uuid,inicio date,fim date)
returns table(origem date,dia date,estado text,revisao bigint,na_janela boolean)
language plpgsql security invoker set search_path='' as $$
declare u uuid; s homya_privado.series_tarefas%rowtype;
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2();
  if inicio is null or fim is null or inicio<date '1001-01-01' or fim>date '9998-12-31' or fim-inicio not between 0 and 30 then
    raise exception 'Janela inválida' using errcode='22023';
  end if;
  select * into s from homya_privado.series_tarefas t where t.titular_id=u and t.id=alvo;
  if not found then raise exception 'Série indisponível' using errcode='42501'; end if;
  return query
    with origens(d) as (
      select inicio+n from generate_series(0,fim-inicio) n
      where homya_privado.serie_ocorre_h2(s.primeira,s.regra,s.intervalo,s.mascara_semana,s.dia_mensal,inicio+n)
        and (s.ate is null or inicio+n<=s.ate)
        and homya_privado.antes_corte_serie_h2(u,alvo,inicio+n)
      union
      select e.origem from homya_privado.excecoes_tarefas e
        where e.titular_id=u and e.serie_id=alvo and e.dia_exibido between inicio and fim
    )
    select o.d,coalesce(e.dia_exibido,o.d),
      case when e.estado='prevista' and e.dia_exibido<>e.origem then 'reagendada' else coalesce(e.estado,'prevista') end,
      coalesce(e.revisao,0::bigint),coalesce(e.dia_exibido,o.d) between inicio and fim
    from origens o left join homya_privado.excecoes_tarefas e
      on e.titular_id=u and e.serie_id=alvo and e.origem=o.d
    order by coalesce(e.dia_exibido,o.d),o.d;
end $$;
revoke all on function homya_privado.projetar_serie_h2(uuid,date,date) from public,anon,authenticated,service_role;
grant execute on function homya_privado.projetar_serie_h2(uuid,date,date) to homya_h2_executor;

-- Pré-verificação de substituição futura, somente leitura.
-- Não encerra a série, não reserva a revisão e não concede autorização.
-- A futura escrita deve repetir estas verificações sob lock da série,
-- compartilhado com operações de ocorrência, antes de criar a sucessora.
create function homya_privado.revisar_corte_serie_h2(
  alvo uuid, esperada bigint, corte date
) returns text language plpgsql security invoker set search_path='' as $$
declare u uuid; s homya_privado.series_tarefas%rowtype;
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if alvo is null or esperada is null or esperada not between 0 and 9007199254740990
    or corte is null or corte not between date '1001-01-01' and date '9998-12-31' then
    raise exception 'Corte inválido' using errcode='22023';
  end if;
  select * into s from homya_privado.series_tarefas t where t.titular_id=u and t.id=alvo;
  if not found then return 'recusado'; end if;
  if s.revisao<>esperada or exists(select 1 from homya_privado.substituicoes_series x
      where x.titular_id=u and x.predecessora_id=alvo) then return 'conflito'; end if;
  if corte<=(statement_timestamp() at time zone s.fuso)::date
    or corte<=s.primeira or (s.ate is not null and corte>s.ate) then return 'recusado'; end if;
  -- Uma ocorrência com origem futura OU movida para depois do corte
  -- exige resolução explícita: não apagar, ocultar ou transferir histórico.
  if exists(select 1 from homya_privado.excecoes_tarefas e
     where e.titular_id=u and e.serie_id=alvo and e.origem>=corte)
    or exists(select 1 from homya_privado.excecoes_tarefas e
     where e.titular_id=u and e.serie_id=alvo and e.dia_exibido>=corte) then
    return 'excecoes_futuras';
  end if;
  return 'revisavel';
end $$;
revoke all on function homya_privado.revisar_corte_serie_h2(uuid,bigint,date)
  from public,anon,authenticated,service_role;
grant execute on function homya_privado.revisar_corte_serie_h2(uuid,bigint,date) to homya_h2_executor;
