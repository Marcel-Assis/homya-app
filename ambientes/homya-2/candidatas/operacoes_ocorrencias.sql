-- Candidata dependente de series_tarefas.sql. Sem RPC pública.
-- Recibo terminal + transição anterior/posterior, inseridos atomicamente.
-- UUID de operação tem namespace próprio de ocorrência nesta candidata.
create table homya_privado.operacoes_ocorrencias (
  titular_id uuid not null references auth.users(id) on delete restrict,
  operacao_id uuid not null,
  tipo text not null check(tipo in ('concluir','pular','reagendar','reabrir','desfazer')),
  fingerprint bytea not null check(octet_length(fingerprint)=32),
  resultado text not null check(resultado in ('confirmado','conflito','recusado')),
  serie_id uuid,
  origem date,
  revisao bigint,
  estado_anterior text,
  dia_anterior date,
  estado_novo text,
  dia_novo date,
  desfaz_operacao_id uuid,
  criado_em timestamptz not null default now(),
  primary key(titular_id,operacao_id),
  foreign key(titular_id,serie_id,origem)
    references homya_privado.excecoes_tarefas(titular_id,serie_id,origem) on delete restrict,
  unique(titular_id,serie_id,origem,revisao),
  foreign key(titular_id,desfaz_operacao_id) references homya_privado.operacoes_ocorrencias(titular_id,operacao_id) on delete restrict,
  check ((desfaz_operacao_id is not null) = (tipo='desfazer' and resultado='confirmado')),
  check (desfaz_operacao_id is distinct from operacao_id),
  check ((resultado='confirmado' and serie_id is not null and origem is not null
    and revisao is not null and revisao between 1 and 9007199254740991
    and estado_anterior is not null and estado_anterior in ('prevista','concluida','pulada')
    and estado_novo is not null and estado_novo in ('prevista','concluida','pulada')
    and dia_anterior is not null and dia_novo is not null)
    or (resultado<>'confirmado' and serie_id is null and origem is null and revisao is null
    and estado_anterior is null and estado_novo is null and dia_anterior is null and dia_novo is null))
);
alter table homya_privado.operacoes_ocorrencias enable row level security;
revoke all on homya_privado.operacoes_ocorrencias from public,anon,authenticated,service_role;
grant select,insert on homya_privado.operacoes_ocorrencias to homya_h2_executor;
grant insert(titular_id,serie_id,origem,dia_exibido,estado,revisao),
  update(dia_exibido,estado,revisao) on homya_privado.excecoes_tarefas to homya_h2_executor;
create policy h2_leitura_titular on homya_privado.operacoes_ocorrencias for select to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.operacoes_ocorrencias for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_insercao_titular on homya_privado.excecoes_tarefas for insert to homya_h2_executor
  with check ((select homya_privado.titular_h2())=titular_id);
create policy h2_atualizacao_titular on homya_privado.excecoes_tarefas for update to homya_h2_executor
  using ((select homya_privado.titular_h2())=titular_id)
  with check ((select homya_privado.titular_h2())=titular_id);

-- Alvo já resolvido por componente confiável; não aceitar IDs da IA nem expor
-- esta assinatura ao cliente. Futuro adaptador deve resolver recorte e aprovação.
-- Regra da série imutável; lock da ocorrência serializa primeira inserção e edição.
create function homya_privado.executar_ocorrencia_h2(
  op uuid, alvo uuid, ancora date, esperada bigint, acao text, destino date default null
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  u uuid; marca bytea; anterior homya_privado.operacoes_ocorrencias%rowtype;
  s homya_privado.series_tarefas%rowtype; e homya_privado.excecoes_tarefas%rowtype;
  atual bigint; estado_a text; estado_n text; dia_a date; dia_n date;
  resultado text:='recusado'; nova bigint; resposta jsonb;
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or alvo is null or ancora is null or ancora not between date '1001-01-01' and date '9998-12-31'
    or esperada is null or esperada not between 0 and 9007199254740990
    or acao is null or acao not in ('concluir','pular','reagendar','reabrir')
    or (acao='reagendar' and (destino is null or destino not between date '1001-01-01' and date '9998-12-31'))
    or (acao<>'reagendar' and destino is not null) then
    raise exception 'Comando inválido' using errcode='22023';
  end if;
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  marca:=sha256(convert_to(jsonb_build_array('ocorrencia-v1',alvo,ancora-date '2000-01-01',esperada,acao,destino-date '2000-01-01')::text,'UTF8'));
  -- Ordem global: operação, série, ocorrência; replay terminal antes do lock de série.
  perform pg_advisory_xact_lock(142701,hashtext(u::text||':'||op::text));
  select * into anterior from homya_privado.operacoes_ocorrencias o
    where o.titular_id=u and o.operacao_id=op;
  if found then
    if anterior.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',anterior.resultado);
    if anterior.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',anterior.revisao); end if;
    return resposta;
  end if;
  perform homya_privado.bloquear_serie_h2(u,alvo);
  perform pg_advisory_xact_lock(142702,hashtext(u::text||':'||alvo::text||':'||(ancora-date '2000-01-01')::text));
  select * into s from homya_privado.series_tarefas t where t.titular_id=u and t.id=alvo;
  if found and homya_privado.serie_ocorre_h2(s.primeira,s.regra,s.intervalo,s.mascara_semana,s.dia_mensal,ancora)
    and (s.ate is null or ancora<=s.ate)
    and homya_privado.antes_corte_serie_h2(u,alvo,ancora)
    and (destino is null or homya_privado.antes_corte_serie_h2(u,alvo,destino)) then
    select * into e from homya_privado.excecoes_tarefas x
      where x.titular_id=u and x.serie_id=alvo and x.origem=ancora;
    atual:=coalesce(e.revisao,0); estado_a:=coalesce(e.estado,'prevista'); dia_a:=coalesce(e.dia_exibido,ancora);
    if atual<>esperada then resultado:='conflito';
    elsif (estado_a='prevista' and acao in ('concluir','pular'))
       or (estado_a='prevista' and acao='reagendar' and destino<>dia_a)
       or (estado_a in ('concluida','pulada') and acao='reabrir') then
      estado_n:=case acao when 'concluir' then 'concluida' when 'pular' then 'pulada' else 'prevista' end;
      dia_n:=case when acao='reagendar' then destino else dia_a end;
      nova:=atual+1;
      insert into homya_privado.excecoes_tarefas(titular_id,serie_id,origem,dia_exibido,estado,revisao)
        values(u,alvo,ancora,dia_n,estado_n,nova)
      on conflict(titular_id,serie_id,origem) do update
        set dia_exibido=excluded.dia_exibido,estado=excluded.estado,revisao=excluded.revisao;
      resultado:='confirmado';
    end if;
  end if;
  if resultado='confirmado' then
    insert into homya_privado.operacoes_ocorrencias(titular_id,operacao_id,tipo,fingerprint,resultado,
      serie_id,origem,revisao,estado_anterior,dia_anterior,estado_novo,dia_novo)
    values(u,op,acao,marca,resultado,alvo,ancora,nova,estado_a,dia_a,estado_n,dia_n);
  else
    insert into homya_privado.operacoes_ocorrencias(titular_id,operacao_id,tipo,fingerprint,resultado)
    values(u,op,acao,marca,resultado);
  end if;
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',resultado);
  if resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',nova); end if;
  return resposta;
end $$;
revoke all on function homya_privado.executar_ocorrencia_h2(uuid,uuid,date,bigint,text,date)
  from public,anon,authenticated,service_role;
grant execute on function homya_privado.executar_ocorrencia_h2(uuid,uuid,date,bigint,text,date) to homya_h2_executor;

-- Compensação: nunca apaga histórico, não aceita desfazer de desfazer e não
-- sobrescreve uma revisão posterior. Mesmo namespace de locks e recibos.
create function homya_privado.desfazer_ocorrencia_h2(
  op uuid, alvo uuid, ancora date, esperada bigint, original uuid
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare u uuid; marca bytea; anterior homya_privado.operacoes_ocorrencias%rowtype;
  origem_op homya_privado.operacoes_ocorrencias%rowtype; e homya_privado.excecoes_tarefas%rowtype;
  resultado text:='recusado'; nova bigint; resposta jsonb;
begin
  perform homya_privado.autorizar_h2();
  u:=homya_privado.titular_h2();
  if u is null then raise exception 'Acesso H2 não autorizado' using errcode='42501'; end if;
  if op is null or op::text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    or original is null or original=op or alvo is null or ancora is null
    or ancora not between date '1001-01-01' and date '9998-12-31'
    or esperada is null or esperada not between 1 and 9007199254740990 then
    raise exception 'Comando inválido' using errcode='22023';
  end if;
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado','recusado');
  marca:=sha256(convert_to(jsonb_build_array('desfazer-ocorrencia-v1',alvo,ancora-date '2000-01-01',esperada,original)::text,'UTF8'));
  perform pg_advisory_xact_lock(142701,hashtext(u::text||':'||op::text));
  select * into anterior from homya_privado.operacoes_ocorrencias o where o.titular_id=u and o.operacao_id=op;
  if found then
    if anterior.fingerprint<>marca then return resposta; end if;
    resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',anterior.resultado);
    if anterior.resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',anterior.revisao); end if;
    return resposta;
  end if;
  perform homya_privado.bloquear_serie_h2(u,alvo);
  perform pg_advisory_xact_lock(142702,hashtext(u::text||':'||alvo::text||':'||(ancora-date '2000-01-01')::text));
  select * into origem_op from homya_privado.operacoes_ocorrencias o
    where o.titular_id=u and o.operacao_id=original and o.resultado='confirmado'
      and o.tipo<>'desfazer' and o.serie_id=alvo and o.origem=ancora;
  if found then
    select * into e from homya_privado.excecoes_tarefas x
      where x.titular_id=u and x.serie_id=alvo and x.origem=ancora;
    if found then
      if e.revisao<>esperada or origem_op.revisao<>esperada
         or e.estado is distinct from origem_op.estado_novo or e.dia_exibido is distinct from origem_op.dia_novo then
        resultado:='conflito';
      elsif homya_privado.antes_corte_serie_h2(u,alvo,ancora)
        and homya_privado.antes_corte_serie_h2(u,alvo,origem_op.dia_anterior) then
        nova:=e.revisao+1;
        update homya_privado.excecoes_tarefas x
          set estado=origem_op.estado_anterior,dia_exibido=origem_op.dia_anterior,revisao=nova
          where x.titular_id=u and x.serie_id=alvo and x.origem=ancora;
        resultado:='confirmado';
      end if;
    end if;
  end if;
  if resultado='confirmado' then
    insert into homya_privado.operacoes_ocorrencias(titular_id,operacao_id,tipo,fingerprint,resultado,
      serie_id,origem,revisao,estado_anterior,dia_anterior,estado_novo,dia_novo,desfaz_operacao_id)
    values(u,op,'desfazer',marca,resultado,alvo,ancora,nova,e.estado,e.dia_exibido,
      origem_op.estado_anterior,origem_op.dia_anterior,original);
  else
    insert into homya_privado.operacoes_ocorrencias(titular_id,operacao_id,tipo,fingerprint,resultado)
    values(u,op,'desfazer',marca,resultado);
  end if;
  resposta:=jsonb_build_object('versao',1,'operacaoId',op,'estado',resultado);
  if resultado='confirmado' then resposta:=resposta||jsonb_build_object('revisao',nova); end if;
  return resposta;
end $$;
revoke all on function homya_privado.desfazer_ocorrencia_h2(uuid,uuid,date,bigint,uuid) from public,anon,authenticated,service_role;
grant execute on function homya_privado.desfazer_ocorrencia_h2(uuid,uuid,date,bigint,uuid) to homya_h2_executor;
