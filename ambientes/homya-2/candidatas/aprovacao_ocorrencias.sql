-- Candidata de fronteira confiável: a composição autenticada registra a escolha
-- humana exata. Não é RPC pública, nem prova de interação humana por si só.
create table homya_privado.aprovacoes_ocorrencias (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  sessao_id uuid not null,
  recorte_id uuid not null,
  ref text not null check(ref ~ '^o[1-9][0-9]{0,8}$'),
  revisao bigint not null check(revisao between 0 and 9007199254740990),
  acao text not null check(acao in ('concluir','pular','reagendar','reabrir','desfazer')),
  destino date,
  criado_em timestamptz not null default now(),
  primary key(titular_id,operacao_id),
  check ((acao='reagendar')=(destino is not null))
);
-- recorte_id é referência histórica opaca, deliberadamente sem FK: expiração
-- e futura limpeza do mapa não podem invalidar o recibo terminal.
create table homya_privado.recibos_aprovacoes_ocorrencias (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  resultado text not null check(resultado in ('confirmado','conflito','recusado')),
  revisao bigint check(revisao between 1 and 9007199254740991),
  criado_em timestamptz not null default now(),
  primary key(titular_id,operacao_id),
  -- Recusa terminal pode selar UUID antes de existir aprovação. Sucesso e
  -- conflito continuam exigindo a aprovação correspondente.
  aprovacao_id uuid generated always as (case when resultado='recusado' then null::uuid else operacao_id end) stored,
  foreign key(titular_id,aprovacao_id) references homya_privado.aprovacoes_ocorrencias(titular_id,operacao_id) on delete restrict,
  check ((resultado='confirmado')=(revisao is not null))
);
alter table homya_privado.aprovacoes_ocorrencias enable row level security;
alter table homya_privado.recibos_aprovacoes_ocorrencias enable row level security;
revoke all on homya_privado.aprovacoes_ocorrencias,homya_privado.recibos_aprovacoes_ocorrencias from public,anon,authenticated,service_role;
grant select,insert on homya_privado.aprovacoes_ocorrencias,homya_privado.recibos_aprovacoes_ocorrencias to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.aprovacoes_ocorrencias for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.aprovacoes_ocorrencias for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_leitura_titular on homya_privado.recibos_aprovacoes_ocorrencias for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.recibos_aprovacoes_ocorrencias for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);

-- Somente a futura composição confiável pode chamar esta função após a escolha
-- humana. Nenhuma ferramenta IA deve ter acesso ao registro de aprovação.
create function homya_privado.aprovar_ocorrencia_h2(
  op uuid, rec uuid, referencia text, esperada bigint, comando text, dia_destino date default null
) returns text language plpgsql security invoker set search_path='' as $$
declare u uuid; sessao uuid; a homya_privado.aprovacoes_ocorrencias%rowtype; item record;
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2(); sessao:=homya_privado.sessao_primeira_fatia();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or rec is null or referencia is null or referencia !~ '^o[1-9][0-9]{0,8}$'
    or esperada is null or esperada not between 0 and 9007199254740990
    or comando is null or comando not in ('concluir','pular','reagendar','reabrir','desfazer')
    or (comando='reagendar')<>(dia_destino is not null) then return 'recusado'; end if;
  -- Mesmo lock do executor primitivo: não permitir colisão de operação.
  perform pg_advisory_xact_lock(142701,hashtext(u::text||':'||op::text));
  if exists(select 1 from homya_privado.recibos_aprovacoes_ocorrencias x where x.titular_id=u and x.operacao_id=op and x.resultado='recusado') then return 'recusado'; end if;
  select * into a from homya_privado.aprovacoes_ocorrencias x where x.titular_id=u and x.operacao_id=op;
  if found then
    if row(a.sessao_id,a.recorte_id,a.ref,a.revisao,a.acao,a.destino)
      is not distinct from row(sessao,rec,referencia,esperada,comando,dia_destino) then return 'aprovada'; end if;
    return 'recusado';
  end if;
  if exists(select 1 from homya_privado.operacoes_ocorrencias x where x.titular_id=u and x.operacao_id=op) then return 'recusado'; end if;
  select m.*,r.inicio,r.fim into item from homya_privado.recorte_ocorrencias m
    join homya_privado.recortes_ocorrencias r on r.titular_id=m.titular_id and r.recorte_id=m.recorte_id
    join homya_privado.recortes c on c.titular_id=r.titular_id and c.id=r.recorte_id
    where m.titular_id=u and m.recorte_id=rec and m.ref=referencia and m.revisao=esperada
      and c.sessao_id=sessao and c.expira_em>clock_timestamp();
  if not found then return 'recusado'; end if;
  if not (case comando
    when 'desfazer' then item.operacao_original is not null and item.operacao_original<>op
    when 'reabrir' then item.estado in ('concluida','pulada')
    when 'reagendar' then item.estado in ('prevista','reagendada') and dia_destino between item.inicio and item.fim and dia_destino<>item.dia
    else item.estado in ('prevista','reagendada') end) then return 'recusado'; end if;
  insert into homya_privado.aprovacoes_ocorrencias(titular_id,operacao_id,sessao_id,recorte_id,ref,revisao,acao,destino)
    values(u,op,sessao,rec,referencia,esperada,comando,dia_destino);
  return 'aprovada';
end $$;

-- Entrada somente UUID de operação aprovada: não aceitar troca de alvo,
-- parâmetros ou indicador de aprovação fornecido pela IA.
create function homya_privado.executar_aprovacao_ocorrencia_h2(op uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; sessao uuid; a homya_privado.aprovacoes_ocorrencias%rowtype;
  anterior homya_privado.recibos_aprovacoes_ocorrencias%rowtype; item record;
  resposta jsonb; resultado text:='recusado'; nova bigint;
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2(); sessao:=homya_privado.sessao_primeira_fatia();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null then raise exception 'Operação inválida' using errcode='22023'; end if;
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  perform pg_advisory_xact_lock(142701,hashtext(u::text||':'||op::text));
  select * into anterior from homya_privado.recibos_aprovacoes_ocorrencias x where x.titular_id=u and x.operacao_id=op;
  if found then
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',anterior.resultado);
    if anterior.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',anterior.revisao); end if;
    return resposta;
  end if;
  select * into a from homya_privado.aprovacoes_ocorrencias x where x.titular_id=u and x.operacao_id=op;
  if not found or a.sessao_id<>sessao then return resposta; end if;
  select m.*,r.inicio,r.fim into item from homya_privado.recorte_ocorrencias m
    join homya_privado.recortes_ocorrencias r on r.titular_id=m.titular_id and r.recorte_id=m.recorte_id
    join homya_privado.recortes c on c.titular_id=r.titular_id and c.id=r.recorte_id
    where m.titular_id=u and m.recorte_id=a.recorte_id and m.ref=a.ref and m.revisao=a.revisao
      and c.sessao_id=sessao and c.expira_em>clock_timestamp();
  if found and not exists(select 1 from homya_privado.operacoes_ocorrencias x where x.titular_id=u and x.operacao_id=op) then
    -- O executor primitivo verifica revisão, transição e vigência sob locks.
    if a.acao='desfazer' and item.operacao_original is not null then
      resposta:=homya_privado.desfazer_ocorrencia_h2(op,item.serie_id,item.origem,a.revisao,item.operacao_original);
    elsif a.acao<>'desfazer' and (a.destino is null or a.destino between item.inicio and item.fim) then
      resposta:=homya_privado.executar_ocorrencia_h2(op,item.serie_id,item.origem,a.revisao,a.acao,a.destino);
    end if;
    resultado:=resposta->>'estado';
    if resultado='confirmado' then nova:=(resposta->>'revisao')::bigint; end if;
  end if;
  insert into homya_privado.recibos_aprovacoes_ocorrencias(titular_id,operacao_id,resultado,revisao)
    values(u,op,resultado,nova);
  return resposta;
end $$;
revoke all on function homya_privado.aprovar_ocorrencia_h2(uuid,uuid,text,bigint,text,date),
  homya_privado.executar_aprovacao_ocorrencia_h2(uuid) from public,anon,authenticated,service_role;
grant execute on function homya_privado.aprovar_ocorrencia_h2(uuid,uuid,text,bigint,text,date),
  homya_privado.executar_aprovacao_ocorrencia_h2(uuid) to homya_h2_executor;

-- Consulta de recibo sem efeito colateral, inclusive após nova sessão viva
-- do mesmo titular. Pendente significa apenas ausência de recibo terminal.
create function homya_privado.consultar_recibo_aprovacao_ocorrencia_h2(op uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; r homya_privado.recibos_aprovacoes_ocorrencias%rowtype; resposta jsonb;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null then raise exception 'Operação inválida' using errcode='22023'; end if;
  select * into r from homya_privado.recibos_aprovacoes_ocorrencias x where x.titular_id=u and x.operacao_id=op;
  if not found then return jsonb_build_object('versao',1,'operacaoId',op,'estado','pendente'); end if;
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',r.resultado);
  if r.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',r.revisao); end if;
  return resposta;
end $$;
revoke all on function homya_privado.consultar_recibo_aprovacao_ocorrencia_h2(uuid) from public,anon,authenticated,service_role;
grant execute on function homya_privado.consultar_recibo_aprovacao_ocorrencia_h2(uuid) to homya_h2_executor;

-- Recuperação explícita após aprovação recusada: sob o MESMO lock, devolver
-- recibo existente ou selar a operação como recusada sem executar ocorrência.
-- Mesmo titular pode encerrar tentativa antiga, sem reemitir autorização.
create function homya_privado.encerrar_aprovacao_ocorrencia_h2(op uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; r jsonb;
begin
  perform homya_privado.autorizar_h2(); u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then raise exception 'Operação inválida' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(142701,hashtext(u::text||':'||op::text));
  r:=homya_privado.consultar_recibo_aprovacao_ocorrencia_h2(op);
  if r->>'estado'<>'pendente' then return r; end if;
  -- Colisão com operação primitiva sem recibo de aprovação: não inventar resultado.
  if exists(select 1 from homya_privado.operacoes_ocorrencias x where x.titular_id=u and x.operacao_id=op) then return r; end if;
  insert into homya_privado.recibos_aprovacoes_ocorrencias(titular_id,operacao_id,resultado,revisao) values(u,op,'recusado',null);
  return jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
end $$;
revoke all on function homya_privado.encerrar_aprovacao_ocorrencia_h2(uuid) from public,anon,authenticated,service_role;
grant execute on function homya_privado.encerrar_aprovacao_ocorrencia_h2(uuid) to homya_h2_executor;
