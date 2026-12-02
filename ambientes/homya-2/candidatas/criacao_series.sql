-- Candidata após as provas da base de recorrências. Sem RPC pública.
-- O executor resolve e autoriza o pedido antes de chamar a função interna.
create table homya_privado.operacoes_series (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  fingerprint bytea not null check(octet_length(fingerprint)=32),
  resultado text not null check(resultado in ('confirmado','recusado')),
  serie_id uuid,
  criado_em timestamptz not null default now(),
  primary key(titular_id,operacao_id),
  foreign key(titular_id,serie_id) references homya_privado.series_tarefas(titular_id,id) on delete restrict,
  check ((resultado='confirmado')=(serie_id is not null))
);
alter table homya_privado.operacoes_series enable row level security;
revoke all on homya_privado.operacoes_series from public,anon,authenticated,service_role;
grant select,insert on homya_privado.operacoes_series to homya_h2_executor;
grant insert(titular_id,titulo,primeira,ate,hora,fuso,regra,intervalo,mascara_semana,dia_mensal)
  on homya_privado.series_tarefas to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.operacoes_series for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.operacoes_series for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.series_tarefas for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);

-- Assinatura interna tipada, sem titular, ID de série ou aprovação do cliente.
-- A validação de campos JSON/recorte e aprovação fica na futura fronteira RPC.
create function homya_privado.criar_serie_h2(
  op uuid, nome text, inicio date, limite date, horario time without time zone,
  zona text, padrao text, passo int, mascara int, mensal int
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; marca bytea; registro homya_privado.operacoes_series%rowtype;
  alvo uuid; resultado text:='recusado'; resposta jsonb;
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or nome is null or char_length(nome) not between 1 and 120 or nome !~ '[^[:space:]]'
    or nome<>btrim(regexp_replace(nome,'[[:space:]]+',' ','g'))
    or inicio is null or inicio not between date '1001-01-01' and date '9998-12-31'
    or (limite is not null and (limite<inicio or limite>date '9998-12-31'))
    or (horario is not null and (horario>=time '24:00' or extract(second from horario)<>0))
    or zona is null or char_length(zona)>100 or zona !~ '^(UTC|[A-Za-z_+-]+(/[A-Za-z0-9_+-]+)+)$'
    or not exists(select 1 from pg_catalog.pg_timezone_names z where z.name=zona)
    or not coalesce(
      (padrao='dias' and passo between 1 and 90 and mascara is null and mensal is null)
      or (padrao='semanal' and passo is null and mascara between 1 and 127 and mensal is null)
      or (padrao='mensal' and passo is null and mascara is null and (mensal=-1 or mensal between 1 and 31)),false)
    or not homya_privado.serie_ocorre_h2(inicio,padrao,passo,mascara,mensal,inicio) then
    raise exception 'Comando de série inválido' using errcode='22023';
  end if;
  marca:=sha256(convert_to(jsonb_build_array('serie-criar-v1',nome,inicio-date '2000-01-01',
    limite-date '2000-01-01',extract(epoch from horario),zona,padrao,passo,mascara,mensal)::text,'UTF8'));
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  -- Namespace separado de operações de tarefa e ocorrência.
  perform pg_advisory_xact_lock(142703,hashtext(u::text||':'||op::text));
  select * into registro from homya_privado.operacoes_series r where r.titular_id=u and r.operacao_id=op;
  if found then
    if registro.fingerprint<>marca then return resposta; end if;
    if registro.resultado='confirmado' then
      return jsonb_build_object('versao',1,'operacaoId',op,'estado','confirmado','revisao',0);
    end if;
    return resposta;
  end if;
  -- Replay terminal é resolvido antes de verificar a data mínima atual.
  if inicio>=(statement_timestamp() at time zone zona)::date then
    insert into homya_privado.series_tarefas(titular_id,titulo,primeira,ate,hora,fuso,regra,intervalo,mascara_semana,dia_mensal)
      values(u,nome,inicio,limite,horario,zona,padrao,passo,mascara,mensal)
      returning id into alvo;
    resultado:='confirmado';
  end if;
  insert into homya_privado.operacoes_series(titular_id,operacao_id,fingerprint,resultado,serie_id)
    values(u,op,marca,resultado,alvo);
  if resultado='confirmado' then
    return jsonb_build_object('versao',1,'operacaoId',op,'estado','confirmado','revisao',0);
  end if;
  return resposta;
end $$;
revoke all on function homya_privado.criar_serie_h2(uuid,text,date,date,time without time zone,text,text,int,int,int)
  from public,anon,authenticated,service_role;
grant execute on function homya_privado.criar_serie_h2(uuid,text,date,date,time without time zone,text,text,int,int,int)
  to homya_h2_executor;
